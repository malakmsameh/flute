<?php

namespace Tests\Feature;

use App\Models\Admin;
use App\Models\Course;
use App\Models\Enrollment;
use App\Models\Instructor;
use App\Models\Lesson;
use App\Models\Payment;
use App\Models\Quiz;
use App\Models\QuizAttempt;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class CertificateTest extends TestCase
{
    use RefreshDatabase;

    private Enrollment $enrollment;

    private Lesson $lesson;

    private User $student;

    protected function setUp(): void
    {
        parent::setUp();
        $this->student = User::factory()->create(['name' => 'Student Example']);
        $course = Course::factory()->create(['status' => 'published', 'price' => 30, 'title' => 'Music Course',
            'instructor_id' => Instructor::factory()->approved()]);
        $this->enrollment = Enrollment::factory()->create(['user_id' => $this->student->id,
            'course_id' => $course->id, 'status' => 'active', 'price_at_enrollment' => 30]);
        Payment::factory()->create(['enrollment_id' => $this->enrollment->id, 'status' => 'completed', 'amount' => 30, 'paid_at' => now()]);
        $this->lesson = Lesson::factory()->create(['course_id' => $course->id, 'status' => 'published']);
    }

    private function finishLesson(?Lesson $lesson = null): void
    {
        $this->actingAs($this->student, 'web')->putJson('/api/v1/enrollments/'.$this->enrollment->id.'/progress', [
            'lesson_id' => ($lesson ?? $this->lesson)->id, 'is_completed' => true,
        ])->assertOk();
    }

    private function quiz(): Quiz
    {
        $quiz = Quiz::factory()->create(['lesson_id' => $this->lesson->id, 'status' => 'published', 'total_marks' => 10]);
        $question = $quiz->questions()->create(['question_text' => 'Choose A', 'question_type' => 'multiple_choice', 'order' => 1, 'marks' => 10]);
        $question->options()->create(['option_text' => 'A', 'is_correct' => true]);
        $question->options()->create(['option_text' => 'B', 'is_correct' => false]);

        return $quiz;
    }

    private function submitQuiz(Quiz $quiz, bool $correct): void
    {
        $this->app['auth']->forgetGuards();
        $this->actingAs($this->student, 'web');
        $start = $this->postJson('/api/v1/quizzes/'.$quiz->id.'/attempts')->assertCreated();
        $url = '/api/v1/quiz-attempts/'.$start->json('data.attempt.id');
        $question = $quiz->questions()->first();
        $this->putJson($url.'/answers', ['answers' => [[
            'question_id' => $question->id, 'selected_option_id' => $question->options()->where('is_correct', $correct)->first()->id,
        ]]])->assertOk();
        $this->postJson($url.'/submit')->assertOk()->assertJsonPath('data.passed', $correct);
    }

    private function issue()
    {
        $this->app['auth']->forgetGuards();
        $this->actingAs($this->enrollment->course->instructor, 'instructor');

        return $this->postJson('/api/v1/certificates', ['enrollment_id' => $this->enrollment->id]);
    }

    public function test_last_lesson_makes_student_eligible_for_manual_issue(): void
    {
        $other = Lesson::factory()->create(['course_id' => $this->enrollment->course_id, 'status' => 'published', 'order' => 2]);
        Lesson::factory()->create(['course_id' => $this->enrollment->course_id, 'status' => 'draft', 'order' => 3]);
        Quiz::factory()->create(['lesson_id' => $this->lesson->id, 'status' => 'draft']);
        $this->finishLesson();
        $this->assertDatabaseCount('certificates', 0);
        $this->finishLesson($other);
        $this->assertDatabaseCount('certificates', 0);
        $this->assertSame('completed', $this->enrollment->fresh()->status);
        $this->assertNotNull($this->enrollment->fresh()->completed_at);
        $this->postJson('/api/v1/certificates', ['enrollment_id' => $this->enrollment->id])->assertForbidden();
        $this->app['auth']->forgetGuards();
        $this->actingAs(Instructor::factory()->approved()->create(), 'instructor');
        $this->postJson('/api/v1/certificates', ['enrollment_id' => $this->enrollment->id])->assertForbidden();
        $this->app['auth']->forgetGuards();
        $this->actingAs($this->enrollment->course->instructor, 'instructor');
        $this->getJson('/api/v1/enrollments?certificates=1&course_id='.$this->enrollment->course_id)
            ->assertOk()->assertJsonPath('data.0.certificate_eligible', true);
        $this->issue()->assertCreated();
        $certificate = $this->enrollment->certificate()->firstOrFail();
        $notice = DB::table('notifications')->where('notifiable_type', User::class)
            ->where('notifiable_id', $this->student->id)->first();
        $this->assertNotNull($notice);
        $this->assertSame('certificate_issued', json_decode($notice->data, true)['type']);
        $this->app['auth']->forgetGuards();
        $this->actingAs($this->student, 'web')->getJson('/api/v1/notifications')
            ->assertOk()->assertJsonPath('data.0.data.type', 'certificate_issued');
        $this->app['auth']->forgetGuards();
        $this->issue()->assertOk()->assertJsonPath('data.id', $certificate->id);
        $this->assertDatabaseCount('certificates', 1);
    }

    public function test_failing_and_missing_quizzes_block_certificate_until_all_pass(): void
    {
        $quiz = $this->quiz();
        $second = $this->quiz();
        $this->finishLesson();
        $this->assertSame('active', $this->enrollment->fresh()->status);
        $this->issue()->assertUnprocessable();
        $this->submitQuiz($quiz, false);
        $this->assertDatabaseCount('certificates', 0);
        $this->submitQuiz($quiz, true);
        $this->assertDatabaseCount('certificates', 0);
        $this->submitQuiz($second, true);
        $this->assertDatabaseCount('certificates', 0);
        $this->issue()->assertCreated();
        $this->assertSame('completed', $this->enrollment->fresh()->status);
    }

    public function test_passing_quiz_before_last_lesson_and_ignore_other_students(): void
    {
        $quiz = $this->quiz();
        QuizAttempt::factory()->create(['quiz_id' => $quiz->id, 'status' => 'graded', 'score' => 10, 'total_marks' => 10, 'submitted_at' => now()]);
        $this->assertFalse($this->enrollment->meetsCertificateRequirements());
        $this->submitQuiz($quiz, true);
        $this->assertDatabaseCount('certificates', 0);
        $this->finishLesson();
        $this->assertDatabaseCount('certificates', 0);
        $this->issue()->assertCreated();
    }

    public function test_pending_unpaid_and_expired_attempts_are_not_eligible(): void
    {
        $quiz = $this->quiz();
        $this->enrollment->update(['status' => 'pending']);
        $this->finishLesson();
        $this->assertDatabaseCount('certificates', 0);
        $this->enrollment->update(['status' => 'active']);
        $this->enrollment->payments()->update(['status' => 'refunded']);
        QuizAttempt::factory()->create(['quiz_id' => $quiz->id, 'user_id' => $this->student->id, 'status' => 'expired', 'score' => 10, 'total_marks' => 10, 'submitted_at' => now()]);
        $this->issue()->assertUnprocessable();
        $this->enrollment->payments()->update(['status' => 'completed']);
        $this->issue()->assertUnprocessable();
        $this->assertDatabaseCount('certificates', 0);
    }

    public function test_document_access_and_public_verification(): void
    {
        $this->getJson('/api/v1/students/'.$this->student->id.'/certificates')->assertUnauthorized();
        $this->finishLesson();
        $this->issue()->assertCreated();
        $this->app['auth']->forgetGuards();
        $this->actingAs($this->student, 'web');
        $certificate = $this->enrollment->certificate()->firstOrFail();
        $certificate->update(['certificate_url' => 'private-legacy-file']);
        $url = '/api/v1/certificates/'.$certificate->id;
        $this->getJson('/api/v1/students/'.$this->student->id.'/certificates')->assertOk()->assertJsonPath('data.0.id', $certificate->id);
        $this->getJson($url)->assertOk()->assertJsonMissingPath('data.certificate_url');
        $this->get($url.'/document?lang=en')->assertOk()->assertSee('Certificate of achievement')
            ->assertSee($this->student->name)->assertSee($this->enrollment->course->title)
            ->assertSee($this->enrollment->course->instructor->name)
            ->assertSee($this->enrollment->fresh()->completed_at->format('Y-m-d'))
            ->assertSee($certificate->certificate_number);
        $this->get($url.'/document?lang=ar&download=1')->assertOk()->assertSee('dir="rtl"', false)->assertHeader('Content-Disposition', 'attachment; filename="certificate-'.$certificate->id.'.html"');
        $this->app['auth']->forgetGuards();
        $this->actingAs(User::factory()->create(), 'web');
        $this->getJson($url)->assertForbidden();
        $this->getJson($url.'/document')->assertForbidden();
        $this->postJson('/api/v1/certificates', ['enrollment_id' => $this->enrollment->id])->assertForbidden();
        $this->app['auth']->forgetGuards();
        $this->actingAs($this->enrollment->course->instructor, 'instructor');
        $this->getJson($url.'/document')->assertForbidden();
        $this->app['auth']->forgetGuards();
        $this->actingAs(Admin::factory()->create(['status' => 'active']), 'admin');
        $this->getJson($url)->assertOk();
        $this->get($url.'/document')->assertOk();
        $this->app['auth']->forgetGuards();
        $this->getJson($url.'/document')->assertUnauthorized();
        $this->get($url.'/document')->assertUnauthorized();
        $this->getJson('/api/v1/certificates/verify/'.$certificate->certificate_number)->assertOk()
            ->assertJsonPath('data.valid', true)->assertJsonPath('data.course_title', 'Music Course')
            ->assertDontSee($this->student->name)->assertDontSee($this->student->email)->assertJsonMissingPath('data.enrollment_id');
        $this->getJson('/api/v1/certificates/verify/INVALID')->assertNotFound();
    }

    public function test_existing_certificate_is_not_replaced_and_instructor_can_issue_for_legacy_completed_enrollment(): void
    {
        $this->enrollment->update(['status' => 'completed', 'completed_at' => now()->subDay()]);
        $this->enrollment->progress()->create(['lesson_id' => $this->lesson->id, 'is_completed' => true, 'completed_at' => now()->subDay()]);
        $this->actingAs($this->student, 'web');
        $result = $this->issue()->assertCreated();
        $this->quiz();
        $this->issue()->assertOk()->assertJsonPath('data.id', $result->json('data.id'));
        $this->assertDatabaseCount('certificates', 1);
    }
}
