<?php

namespace Tests\Feature;

use App\Models\Admin;
use App\Models\Category;
use App\Models\Course;
use App\Models\Enrollment;
use App\Models\Instructor;
use App\Models\Payment;
use App\Models\Review;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AdminDashboardAndReviewReportsTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_dashboard_summarizes_existing_platform_records_and_is_admin_only(): void
    {
        $admin = Admin::factory()->create();
        $instructor = Instructor::factory()->approved()->create();
        $student = User::factory()->create(['status' => 'active']);
        $course = Course::factory()->create(['instructor_id' => $instructor->id, 'status' => 'published']);
        $enrollment = Enrollment::factory()->create([
            'user_id' => $student->id,
            'course_id' => $course->id,
            'status' => 'active',
            'price_at_enrollment' => 25,
            'currency' => 'JOD',
        ]);
        Payment::factory()->create([
            'enrollment_id' => $enrollment->id,
            'amount' => 25,
            'currency' => 'JOD',
            'status' => 'completed',
        ]);

        $this->getJson('/api/v1/admin/dashboard-summary')->assertForbidden();

        $this->actingAs($admin, 'admin')
            ->getJson('/api/v1/admin/dashboard-summary')
            ->assertOk()
            ->assertJsonPath('data.users.total', 1)
            ->assertJsonPath('data.users.active', 1)
            ->assertJsonPath('data.instructors.approved', 1)
            ->assertJsonPath('data.courses.published', 1)
            ->assertJsonPath('data.enrollments.active', 1)
            ->assertJsonPath('data.payments.completed', 1)
            ->assertJsonPath('data.payments.revenue_by_currency.0.currency', 'JOD')
            ->assertJsonPath('data.payments.revenue_by_currency.0.total', 25);
    }

    public function test_student_can_report_another_review_and_admin_can_hide_it(): void
    {
        $author = User::factory()->create();
        $reporter = User::factory()->create();
        $instructor = Instructor::factory()->approved()->create();
        $course = Course::factory()->create(['instructor_id' => $instructor->id]);
        $enrollment = Enrollment::factory()->create([
            'user_id' => $author->id,
            'course_id' => $course->id,
            'status' => 'active',
        ]);
        $review = Review::query()->create([
            'enrollment_id' => $enrollment->id,
            'rating' => 2,
            'comment' => 'An inappropriate comment.',
        ]);
        $admin = Admin::factory()->create();

        $this->actingAs($author, 'web')
            ->postJson("/api/v1/reviews/{$review->id}/report", ['reason' => 'I wrote this review.'])
            ->assertForbidden();

        // Each actor starts a separate request session, including the Sanctum guard.
        $this->app['auth']->forgetGuards();
        $this->actingAs($reporter, 'web')
            ->postJson("/api/v1/reviews/{$review->id}/report", ['reason' => 'This review contains abuse.'])
            ->assertCreated()
            ->assertJsonPath('data.report_status', 'pending');

        $this->app['auth']->forgetGuards();
        $this->actingAs($admin, 'admin')
            ->getJson('/api/v1/admin/reported-reviews')
            ->assertOk()
            ->assertJsonPath('total', 1)
            ->assertJsonPath('data.0.report_reason', 'This review contains abuse.');

        $this->postJson("/api/v1/reviews/{$review->id}/moderate", ['decision' => 'hide'])
            ->assertOk()
            ->assertJsonPath('data.report_status', 'hidden')
            ->assertJsonPath('data.is_hidden', true);

        $this->assertDatabaseHas('reviews', [
            'id' => $review->id,
            'report_status' => 'hidden',
            'is_hidden' => true,
            'moderated_by_admin_id' => $admin->id,
        ]);

        $this->app['auth']->forgetGuards();
        $this->actingAs($reporter, 'web')
            ->getJson("/api/v1/courses/{$course->id}/reviews")
            ->assertOk()
            ->assertJsonPath('total', 0);
    }

    public function test_non_admin_cannot_list_or_moderate_reported_reviews(): void
    {
        $student = User::factory()->create();
        $instructor = Instructor::factory()->approved()->create();
        $course = Course::factory()->create(['instructor_id' => $instructor->id]);
        $enrollment = Enrollment::factory()->create(['course_id' => $course->id]);
        $review = Review::query()->create([
            'enrollment_id' => $enrollment->id,
            'rating' => 4,
            'report_status' => 'pending',
        ]);

        $this->actingAs($student, 'web')
            ->getJson('/api/v1/admin/reported-reviews')
            ->assertForbidden();

        $this->postJson("/api/v1/reviews/{$review->id}/moderate", ['decision' => 'hide'])
            ->assertForbidden();
    }
}
