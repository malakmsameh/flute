<?php

namespace Tests\Feature;

use App\Models\Admin;
use App\Models\Category;
use App\Models\Commission;
use App\Models\Course;
use App\Models\Enrollment;
use App\Models\Instructor;
use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class DevelopmentSeedAccountsTest extends TestCase
{
    use RefreshDatabase;

    public function test_development_accounts_are_repeatable_hashed_and_authenticate_on_their_guards(): void
    {
        $this->seed(DatabaseSeeder::class);
        $this->seed(DatabaseSeeder::class);

        $this->assertSame(1, Admin::query()->where('email', 'admin@example.com')->count());
        $this->assertSame(3, Instructor::query()->whereIn('email', [
            'instructor1@example.com',
            'instructor2@example.com',
            'instructor3@example.com',
        ])->count());
        $this->assertSame(5, User::query()->where('email', 'like', 'student%@example.com')->count());
        $this->assertSame(17, Category::query()->where('status', 'active')->count());
        $this->assertSame(1, Course::query()->where('status', 'pending_review')->count());
        $this->assertSame(16, Category::query()->where('category_type', 'instrument')->count());
        $this->assertDatabaseHas('categories', ['slug' => 'accordion', 'name_ar' => 'أكورديون']);

        foreach (Commission::query()->with('enrollment.payments')->get() as $commission) {
            $this->assertTrue($commission->enrollment->payments->contains('status', 'completed'));
        }
        $pendingPaymentEnrollment = Enrollment::query()->where('status', 'pending')->firstOrFail();
        $this->assertGreaterThan(0, (float) $pendingPaymentEnrollment->price_at_enrollment);
        $this->assertTrue($pendingPaymentEnrollment->payments()->whereIn('status', ['pending', 'failed'])->exists());

        $this->assertTrue(Hash::check('Admin@12345', Admin::query()->where('email', 'admin@example.com')->firstOrFail()->password));
        $this->assertTrue(Hash::check('Instructor@12345', Instructor::query()->where('email', 'instructor1@example.com')->firstOrFail()->password));
        $this->assertTrue(Hash::check('Student@12345', User::query()->where('email', 'student1@example.com')->firstOrFail()->password));

        $this->assertTrue(Auth::guard('admin')->attempt(['email' => 'admin@example.com', 'password' => 'Admin@12345']));
        Auth::guard('admin')->logout();
        $this->assertTrue(Auth::guard('instructor')->attempt(['email' => 'instructor1@example.com', 'password' => 'Instructor@12345']));
        Auth::guard('instructor')->logout();
        $this->assertTrue(Auth::guard('web')->attempt(['email' => 'student1@example.com', 'password' => 'Student@12345']));
    }

    public function test_seeded_test_student_can_see_the_test_instructors_published_lessons(): void
    {
        $this->seed(DatabaseSeeder::class);
        $student = User::query()->where('email', 'student.test1@gmail.com')->firstOrFail();
        $course = Course::query()->where('title', 'Essential Music Theory')->firstOrFail();

        $this->actingAs($student, 'web')
            ->getJson('/api/v1/courses/'.$course->id.'/lessons')
            ->assertOk()
            ->assertJsonCount(3, 'data');
    }
}
