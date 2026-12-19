<?php

namespace Tests\Feature;

use App\Models\Course;
use App\Models\Enrollment;
use App\Models\Payment;
use App\Models\Admin;
use App\Models\User;
use App\Support\Learning;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Stripe\ApiRequestor;
use Stripe\HttpClient\ClientInterface;
use Tests\TestCase;

class StripePaymentTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        config(['services.stripe.secret' => 'sk_test_fixture', 'services.stripe.webhook' => 'fixture']);
    }

    protected function tearDown(): void
    {
        ApiRequestor::setHttpClient(null);
        parent::tearDown();
    }

    public function test_checkout_reuses_attempt_and_uses_catalog_price(): void
    {
        $course = Course::factory()->create(['price' => '29.95', 'currency' => 'USD', 'status' => 'published']);
        $url = "/api/v1/courses/{$course->id}/checkout";
        $this->postJson($url)->assertUnauthorized();
        $this->actingAs($student = User::factory()->create(), 'web');
        $client = $this->createMock(ClientInterface::class);
        $client->expects($this->exactly(2))->method('request')->willReturnCallback(function ($method, $url, $headers, $params) {
            if ($method === 'post') {
                $this->assertSame(2995, $params['line_items'][0]['price_data']['unit_amount']);
            }

            return [json_encode(['id' => 'cs_test_sample', 'object' => 'checkout.session', 'status' => 'open', 'url' => 'https://checkout.stripe.com/test']), 200, []];
        });
        ApiRequestor::setHttpClient($client);
        $this->postJson($url, ['amount' => 1, 'student_id' => 999])->assertOk();
        $this->postJson($url)->assertOk();
        $this->assertDatabaseCount('payments', 1);
        $this->assertDatabaseHas('enrollments', ['user_id' => $student->id, 'course_id' => $course->id, 'status' => 'pending']);
        $this->assertFalse(Learning::entitled(Enrollment::first()));
        $this->getJson('/api/v1/payments')->assertOk()->assertJsonMissingPath('data.0.gateway_reference');
        $this->actingAs(User::factory()->create(), 'web');
        $this->getJson('/api/v1/payments')->assertJsonCount(0, 'data');
        $this->getJson('/api/v1/payments/'.Payment::first()->id)->assertForbidden();
    }

    public function test_unavailable_free_owned_and_unconfigured_courses(): void
    {
        $this->actingAs($student = User::factory()->create(), 'web');
        $course = Course::factory()->create(['price' => 0, 'status' => 'published', 'currency' => 'USD']);
        $url = "/api/v1/courses/{$course->id}/checkout";
        $this->postJson($url)->assertUnprocessable();
        $course->update(['price' => 20, 'status' => 'draft']);
        $this->postJson($url)->assertUnprocessable();
        $course->update(['status' => 'published']);
        Enrollment::factory()->create(['course_id' => $course->id, 'user_id' => $student->id, 'status' => 'active']);
        $this->postJson($url)->assertConflict();
        config(['services.stripe.secret' => '']);
        $this->postJson($url)->assertStatus(503);
        $this->assertDatabaseCount('payments', 0);
    }

    public function test_stripe_failure_and_safe_retry(): void
    {
        $this->actingAs(User::factory()->create(), 'web');
        $course = Course::factory()->create(['price' => 10, 'currency' => 'USD', 'status' => 'published']);
        $url = "/api/v1/courses/{$course->id}/checkout";
        $client = $this->createMock(ClientInterface::class);
        $client->method('request')->willReturnOnConsecutiveCalls(
            ['{"error":{"type":"api_error","message":"unavailable"}}', 503, []],
            ['{"error":{"type":"invalid_request_error","message":"invalid amount"}}', 400, []],
            ['{"id":"cs_retry","object":"checkout.session","status":"open","url":"https://checkout.stripe.com/test"}', 200, []]
        );
        ApiRequestor::setHttpClient($client);
        $this->postJson($url)->assertStatus(503);
        $this->assertSame('pending', Payment::sole()->status);
        $this->postJson($url)->assertUnprocessable();
        $this->assertSame('failed', Payment::sole()->status);
        $this->postJson($url)->assertOk();
        $this->assertDatabaseCount('payments', 2);
        $this->assertFalse(Learning::entitled(Enrollment::sole()));
    }

    private function deliver(array $session, string $type = 'checkout.session.completed', string $secret = 'fixture')
    {
        $body = json_encode(['id' => 'evt_test', 'object' => 'event', 'livemode' => false, 'type' => $type, 'data' => ['object' => $session]]);
        $time = time();
        $signature = hash_hmac('sha256', $time.'.'.$body, $secret);

        return $this->call('POST', '/api/v1/stripe/webhook', [], [], [], ['HTTP_STRIPE_SIGNATURE' => "t=$time,v1=$signature", 'CONTENT_TYPE' => 'application/json'], $body);
    }

    public function test_signed_confirmation_and_stale_events(): void
    {
        $enrollment = Enrollment::factory()->create(['status' => 'pending', 'currency' => 'USD', 'price_at_enrollment' => 20]);
        $payment = $enrollment->payments()->create(['status' => 'pending', 'currency' => 'USD', 'amount' => 20, 'payment_method' => 'stripe', 'gateway_reference' => 'cs_sample']);
        $session = ['object' => 'checkout.session', 'id' => 'cs_sample', 'client_reference_id' => (string) $payment->id, 'mode' => 'payment', 'currency' => 'usd', 'amount_total' => 2000, 'status' => 'complete', 'payment_status' => 'paid', 'payment_intent' => 'pi_sample'];
        $this->postJson('/api/v1/stripe/webhook')->assertBadRequest();
        $this->deliver($session, secret: 'wrong')->assertBadRequest();
        foreach ([['amount_total' => 1], ['currency' => 'eur'], ['payment_status' => 'unpaid'], ['id' => 'cs_unknown']] as $change) {
            $this->deliver(array_merge($session, $change))->assertNoContent();
            $this->assertFalse(Learning::entitled($enrollment->fresh()));
        }
        $this->deliver($session, 'checkout.session.expired')->assertNoContent();
        $this->assertSame('expired', $payment->fresh()->status);
        $this->assertFalse(Learning::entitled($enrollment->fresh()));
        $this->deliver($session)->assertNoContent();
        $this->deliver($session)->assertNoContent();
        $this->deliver($session, 'checkout.session.expired')->assertNoContent();
        $this->assertTrue(Learning::entitled($enrollment->fresh()));
        $this->assertDatabaseCount('enrollments', 1);
        $this->assertDatabaseCount('payments', 1);
        $this->assertDatabaseHas('commissions', [
            'enrollment_id' => $enrollment->id,
            'gross_amount' => '20.00',
            'commission_rate' => '10.00',
            'commission_amount' => '2.00',
            'instructor_amount' => '18.00',
        ]);
        $enrollment->course->update(['status' => 'published', 'price' => 20, 'currency' => 'USD']);
        $this->actingAs($enrollment->user, 'web')
            ->postJson('/api/v1/courses/'.$enrollment->course_id.'/checkout')
            ->assertConflict();
        $this->actingAs(Admin::factory()->create(), 'admin')
            ->getJson('/api/v1/payments')
            ->assertOk()
            ->assertJsonPath('data.0.enrollment.commission.commission_rate', '10.00');
    }
}
