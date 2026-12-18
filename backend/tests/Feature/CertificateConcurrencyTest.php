<?php

namespace Tests\Feature;

use App\Models\Certificate;
use App\Models\Course;
use App\Models\Enrollment;
use App\Models\Lesson;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;
use Symfony\Component\Process\Process;
use Tests\TestCase;

class CertificateConcurrencyTest extends TestCase
{
    public function test_two_processes_issue_only_one_certificate(): void
    {
        // Use a separate temporary SQLite database, never the development database.
        $file = tempnam(sys_get_temp_dir(), 'watter-cert-');
        $original = config('database.connections.sqlite');
        $default = config('database.default');
        try {
            config(['database.default' => 'sqlite', 'database.connections.sqlite.database' => $file, 'database.connections.sqlite.url' => null]);
            DB::purge('sqlite');
            $this->assertSame(0, Artisan::call('migrate', ['--database' => 'sqlite', '--force' => true]));
            $course = Course::factory()->create(['status' => 'published', 'price' => 0]);
            $lesson = Lesson::factory()->create(['course_id' => $course->id, 'status' => 'published']);
            $enrollment = Enrollment::factory()->create(['course_id' => $course->id, 'status' => 'active', 'price_at_enrollment' => 0]);
            $enrollment->progress()->create(['lesson_id' => $lesson->id, 'is_completed' => true, 'completed_at' => now()]);

            $code = <<<'PHP'
require 'vendor/autoload.php';
$app = require 'bootstrap/app.php';
$app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();
config(['database.default' => 'sqlite', 'database.connections.sqlite.database' => $argv[1], 'database.connections.sqlite.url' => null]);
Illuminate\Support\Facades\DB::purge('sqlite');
echo App\Models\Enrollment::findOrFail($argv[2])->completeIfEligible()->certificate_number;
PHP;
            $command = [PHP_BINARY, '-r', $code, $file, (string) $enrollment->id];
            $first = new Process($command, base_path());
            $second = new Process($command, base_path());
            $first->start();
            $second->start();
            $first->wait();
            $second->wait();
            $this->assertTrue($first->isSuccessful(), $first->getErrorOutput());
            $this->assertTrue($second->isSuccessful(), $second->getErrorOutput());
            $this->assertSame($first->getOutput(), $second->getOutput());
            $this->assertDatabaseCount('certificates', 1);
            $this->assertSame(Certificate::first()->certificate_number, $first->getOutput());
        } finally {
            DB::purge('sqlite');
            config(['database.default' => $default, 'database.connections.sqlite' => $original]);
            unlink($file);
        }
    }
}
