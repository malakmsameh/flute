<?php

namespace Tests\Feature;

use App\Models\Enrollment;
use App\Models\Payment;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;
use Symfony\Component\Process\Process;
use Tests\TestCase;

class PaymentConcurrencyTest extends TestCase
{
    public function test_two_webhook_deliveries_activate_one_enrollment(): void
    {
        $file = tempnam(sys_get_temp_dir(), 'payment-test-');
        $original = config('database.connections.sqlite');
        try {
            config(['database.connections.sqlite.database' => $file, 'database.connections.sqlite.url' => null]);
            DB::purge('sqlite');
            Artisan::call('migrate', ['--force' => true]);
            $enrollment = Enrollment::factory()->create(['status' => 'pending', 'price_at_enrollment' => 10, 'currency' => 'USD']);
            $payment = $enrollment->payments()->create(['status' => 'pending', 'amount' => 10, 'currency' => 'USD', 'payment_method' => 'stripe', 'gateway_reference' => 'cs_fixture']);
            $body = json_encode(['object' => 'event', 'type' => 'checkout.session.completed', 'livemode' => false, 'data' => ['object' => [
                'object' => 'checkout.session', 'id' => 'cs_fixture', 'client_reference_id' => (string) $payment->id, 'amount_total' => 1000, 'currency' => 'usd', 'mode' => 'payment', 'status' => 'complete', 'payment_status' => 'paid', 'payment_intent' => 'pi_fixture',
            ]]]);
            $code = <<<'PHP'
require 'vendor/autoload.php';
$app = require 'bootstrap/app.php';
$app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();
config(['database.connections.sqlite.database'=>$argv[1],'database.connections.sqlite.url'=>null,'services.stripe.webhook'=>'fixture']);
$time=time();
$signature=hash_hmac('sha256',$time.'.'.$argv[2],'fixture');
$request=Illuminate\Http\Request::create('/api/v1/stripe/webhook','POST',[],[],[],['HTTP_STRIPE_SIGNATURE'=>"t=$time,v1=$signature"],$argv[2]);
echo $app->make(Illuminate\Contracts\Http\Kernel::class)->handle($request)->getStatusCode();
PHP;
            $args = [PHP_BINARY, '-r', $code, $file, $body];
            $first = new Process($args, base_path());
            $second = new Process($args, base_path());
            $first->start();
            $second->start();
            foreach ([$first, $second] as $worker) {
                $worker->wait();
                $this->assertSame('204', $worker->getOutput(), $worker->getErrorOutput());
            }
            $this->assertSame('completed', Payment::sole()->status);
            $this->assertSame('active', Enrollment::sole()->status);
            $this->assertSame(1, DB::table('commissions')->count());
            $this->assertEquals(1.00, (float) DB::table('commissions')->value('commission_amount'));
        } finally {
            DB::purge('sqlite');
            config(['database.connections.sqlite' => $original]);
            unlink($file);
        }
    }
}
