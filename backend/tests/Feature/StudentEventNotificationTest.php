<?php

namespace Tests\Feature;

use App\Models\Course;
use App\Models\Enrollment;
use App\Models\Instructor;
use App\Models\Lesson;
use App\Models\Question;
use App\Models\Quiz;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class StudentEventNotificationTest extends TestCase
{
    use RefreshDatabase;

    public function test_publishing_a_quiz_and_scheduling_a_meeting_notify_the_enrolled_student(): void
    {
        $instructor = Instructor::factory()->approved()->create();
        $student = User::factory()->create(['status' => 'active']);
        $course = Course::factory()->create([
            'instructor_id' => $instructor->id,
            'status' => 'published',
            'price' => 0,
        ]);
        $lesson = Lesson::factory()->create(['course_id' => $course->id, 'status' => 'published']);
        $quiz = Quiz::factory()->create(['lesson_id' => $lesson->id, 'total_marks' => 1]);
        $question = Question::create([
            'quiz_id' => $quiz->id,
            'question_text' => 'Which note is the tonic?',
            'question_type' => 'multiple_choice',
            'difficulty' => 'easy',
            'marks' => 1,
            'order' => 1,
        ]);
        $question->options()->createMany([
            ['option_text' => 'C', 'is_correct' => true],
            ['option_text' => 'G', 'is_correct' => false],
        ]);
        Enrollment::factory()->create([
            'user_id' => $student->id,
            'course_id' => $course->id,
            'price_at_enrollment' => 0,
            'status' => 'active',
        ]);

        $this->actingAs($instructor, 'instructor')
            ->postJson("/api/v1/quizzes/{$quiz->id}/publish")
            ->assertOk();

        $quizNotice = DB::table('notifications')
            ->where('notifiable_type', User::class)
            ->where('notifiable_id', $student->id)
            ->orderBy('created_at')
            ->first();
        $this->assertNotNull($quizNotice);
        $quizPayload = json_decode($quizNotice->data, true);
        $this->assertSame('quiz_published', $quizPayload['type']);
        $this->assertSame('/student/quizzes/'.$quiz->id, $quizPayload['url']);

        $this->postJson('/api/v1/meetings', [
            'student_id' => $student->id,
            'title' => 'Piano progress check-in',
            'scheduled_at' => now()->addDay()->toIso8601String(),
            'duration_minutes' => 30,
        ])->assertCreated();

        $notices = DB::table('notifications')
            ->where('notifiable_type', User::class)
            ->where('notifiable_id', $student->id)
            ->orderBy('created_at')
            ->get();
        $this->assertCount(2, $notices);
        $meetingPayload = json_decode($notices[1]->data, true);
        $this->assertSame('meeting_scheduled', $meetingPayload['type']);
        $this->assertStringStartsWith('https://meet.jit.si/', $meetingPayload['url']);

        $this->actingAs($student, 'web')
            ->getJson('/api/v1/notifications')
            ->assertOk()
            ->assertJsonCount(2, 'data');
    }
}
