<?php

namespace Tests\Feature;

use App\Models\Admin;
use App\Models\Course;
use App\Models\Enrollment;
use App\Models\Instructor;
use App\Models\Lesson;
use App\Models\Quiz;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class QuizGradesTest extends TestCase
{
    use RefreshDatabase;

    private Instructor $owner;

    private User $student;

    private Enrollment $enrollment;

    private Lesson $lesson;

    private Quiz $quiz;

    private string $url;

    private array $correct = [];

    private array $wrong = [];

    protected function setUp(): void
    {
        parent::setUp();
        $this->owner = Instructor::factory()->approved()->create();
        $this->student = User::factory()->create(['status' => 'active']);
        $course = Course::factory()->create(['instructor_id' => $this->owner->id, 'status' => 'published']);
        $this->enrollment = Enrollment::factory()->create([
            'user_id' => $this->student->id, 'course_id' => $course->id, 'status' => 'active',
        ]);
        $this->lesson = Lesson::factory()->create(['course_id' => $course->id, 'status' => 'published']);
        $this->quiz = $this->lesson->quizzes()->create([
            'title' => 'Listening', 'total_marks' => 30, 'passing_score' => 70,
            'status' => 'published', 'time_limit' => 5, 'max_attempts' => 3,
        ]);
        $this->url = '/api/v1/quizzes/'.$this->quiz->id;

        foreach (range(1, 3) as $order) {
            $question = $this->quiz->questions()->create([
                'question_text' => 'Note '.$order, 'order' => $order, 'marks' => 10,
                'question_type' => 'multiple_choice', 'explanation' => 'Private explanation',
            ]);
            foreach (['correct' => 'A', 'wrong' => 'B'] as $type => $label) {
                $option = $question->options()->create(['option_text' => $label, 'is_correct' => $type === 'correct']);
                $this->{$type}[] = ['question_id' => $question->id, 'selected_option_id' => $option->id];
            }
        }
    }

    private function signIn($user): void
    {
        $this->app['auth']->forgetGuards();
        $this->actingAs($user, match (true) {
            $user instanceof Admin => 'admin',
            $user instanceof Instructor => 'instructor',
            default => 'web',
        });
    }

    private function start(): string
    {
        $this->signIn($this->student);
        $result = $this->postJson($this->url.'/attempts')->assertCreated();
        $result->assertJsonMissingPath('data.questions.0.options.0.is_correct')
            ->assertJsonMissingPath('data.questions.0.explanation');

        return '/api/v1/quiz-attempts/'.$result->json('data.attempt.id');
    }

    public function test_student_login_session_and_quiz_workflow_without_acting_as(): void
    {
        $this->getJson($this->url)->assertUnauthorized();
        $this->postJson('/api/v1/auth/student/login', [
            'email' => $this->student->email,
            'password' => 'password',
        ])->assertOk()->assertJsonPath('data.role', 'student')->assertJsonPath('data.id', $this->student->id);

        $this->app['auth']->forgetGuards();
        $this->getJson('/api/v1/session')->assertOk()->assertJsonPath('data.role', 'student');
        $this->getJson('/api/v1/lessons/'.$this->lesson->id.'/quizzes')->assertOk()
            ->assertJsonPath('data.0.id', $this->quiz->id);
        $start = $this->postJson($this->url.'/attempts')->assertCreated()
            ->assertJsonMissingPath('data.questions.0.options.0.is_correct');
        $attempt = '/api/v1/quiz-attempts/'.$start->json('data.attempt.id');
        $this->putJson($attempt.'/answers', ['answers' => $this->correct])->assertOk();
        $this->postJson($this->url.'/attempts')->assertOk()->assertJsonPath('data.attempt.id', $start->json('data.attempt.id'));
        $this->postJson($attempt.'/submit')->assertOk()->assertJsonPath('data.percentage', 100)->assertJsonPath('data.passed', true);
        $this->postJson($attempt.'/submit')->assertConflict();
        $this->getJson('/api/v1/quiz-attempts?quiz_id='.$this->quiz->id)->assertOk()->assertJsonPath('total', 1);
        $this->getJson($attempt)->assertOk()->assertJsonPath('data.attempt.status', 'graded');
        $this->postJson('/api/v1/auth/student/logout')->assertOk();
        $this->app['auth']->forgetGuards();
        $this->getJson('/api/v1/session')->assertUnauthorized();
        $this->getJson($attempt)->assertUnauthorized();
    }

    public function test_student_login_rejects_invalid_and_inactive_accounts_and_switches_staff_session(): void
    {
        $login = '/api/v1/auth/student/login';
        $credentials = ['email' => $this->student->email, 'password' => 'password'];
        $this->postJson($login, [])->assertUnprocessable()->assertJsonValidationErrors(['email', 'password']);
        $this->postJson($login, array_replace($credentials, ['password' => 'incorrect']))->assertUnprocessable();
        foreach (['inactive', 'suspended'] as $status) {
            $this->student->update(['status' => $status]);
            $this->postJson($login, $credentials)->assertForbidden();
            $this->getJson('/api/v1/session')->assertUnauthorized();
        }
        $this->student->update(['status' => 'active']);
        $this->signIn($this->owner);
        $this->postJson('/api/v1/auth/student/logout')->assertForbidden();
        $this->getJson('/api/v1/session')->assertJsonPath('data.role', 'instructor');
        $this->postJson($login, $credentials)->assertOk()->assertJsonPath('data.role', 'student');
        $this->getJson('/api/v1/session')->assertJsonPath('data.role', 'student');
        $this->assertGuest('instructor');
        $this->getJson($this->url.'/grades')->assertForbidden();
    }

    public function test_authoring_ownership_and_publication(): void
    {
        $this->signIn($this->owner);
        $path = '/api/v1/lessons/'.$this->lesson->id.'/quizzes';
        $id = $this->postJson($path, ['title' => 'New', 'passing_score' => 50, 'total_marks' => 2])
            ->assertCreated()->assertJsonPath('data.lesson_id', $this->lesson->id)->json('data.id');
        $quiz = '/api/v1/quizzes/'.$id;
        $this->patchJson($quiz, ['status' => 'published'])->assertUnprocessable();
        $this->patchJson($quiz, ['passing_score' => 101])->assertUnprocessable();
        $question = '/api/v1/questions/'.$this->postJson($quiz.'/questions', [
            'question_text' => 'Major?', 'question_type' => 'true_false', 'order' => 1,
        ])->assertCreated()->json('data.id');
        $this->patchJson($question, ['marks' => 2])->assertOk()->assertJsonPath('data.marks', 2);
        $this->postJson($question.'/options', ['option_text' => 'Yes'])->assertCreated();
        $option = '/api/v1/options/'.$this->postJson($question.'/options', ['option_text' => 'No'])
            ->assertCreated()->json('data.id');
        $this->postJson($quiz.'/publish')->assertUnprocessable();
        $this->signIn(Instructor::factory()->approved()->create());
        $this->deleteJson($question)->assertForbidden();
        $this->patchJson($option, ['is_correct' => true])->assertForbidden();
        $this->postJson($path)->assertForbidden();
        $this->getJson($quiz.'/grades')->assertForbidden();
        $this->signIn($this->owner);
        $this->patchJson($option, ['is_correct' => true])->assertOk();
        $this->postJson($quiz.'/publish')->assertOk();
        $this->deleteJson($option)->assertConflict();
        $this->patchJson($quiz, ['status' => 'draft'])->assertOk();
        $this->deleteJson($option)->assertOk();
        $this->deleteJson($question)->assertOk();
        $this->deleteJson($quiz)->assertOk();
    }

    public function test_access_and_publication_checks(): void
    {
        $this->getJson($this->url)->assertUnauthorized();
        $this->signIn(User::factory()->create(['status' => 'active']));
        $this->getJson($this->url)->assertForbidden();
        $this->signIn($this->student);
        $this->getJson($this->url)->assertOk();
        foreach (['blocked', 'cancelled', 'pending'] as $status) {
            $this->enrollment->update(['status' => $status]);
            $this->postJson($this->url.'/attempts')->assertForbidden();
        }
        $this->enrollment->update(['status' => 'active']);
        foreach ([$this->quiz, $this->lesson, $this->lesson->course] as $model) {
            $model->update(['status' => 'draft']);
            $this->getJson($this->url.'/questions')->assertNotFound();
            $this->postJson($this->url.'/attempts')->assertNotFound();
            $model->update(['status' => 'published']);
        }
        $this->student->update(['status' => 'suspended']);
        $this->getJson($this->url)->assertForbidden();
        $this->owner->update(['approval_status' => 'pending']);
        $this->signIn($this->owner);
        $this->getJson($this->url.'/grades')->assertForbidden();
    }

    public function test_grading_results_history_and_limits(): void
    {
        foreach ([3 => 100, 0 => 0, 2 => 66.67] as $count => $percent) {
            $path = $this->start();
            $answers = array_merge(array_slice($this->correct, 0, $count), array_slice($this->wrong, $count));
            $this->putJson($path.'/answers', compact('answers'))->assertOk();
            $this->postJson($path.'/submit')->assertOk()->assertJsonPath('data.score', $count * 10)
                ->assertJsonPath('data.percentage', $percent)->assertJsonPath('data.passed', $count === 3)
                ->assertJsonPath('data.attempt.status', 'graded')->assertJsonStructure(['data' => ['attempt' => ['submitted_at']]]);
            $this->getJson($path)->assertOk()->assertJsonPath('data.attempt.percentage', $percent)
                ->assertJsonPath('data.answers.0.question.explanation', 'Private explanation');
            $this->postJson($path.'/submit')->assertConflict();
            $this->putJson($path.'/answers', compact('answers'))->assertConflict();
        }
        $this->postJson($this->url.'/attempts')->assertConflict();
        $this->getJson('/api/v1/quiz-attempts')->assertOk()->assertJsonPath('total', 3);
        $this->signIn(User::factory()->create(['status' => 'active']));
        $this->getJson($path)->assertForbidden();
        $this->signIn($this->owner);
        $this->getJson($path)->assertOk();
        $this->getJson($this->url.'/grades')->assertOk()->assertJsonPath('total', 3)
            ->assertJsonPath('data.0.student.id', $this->student->id);
        $this->patchJson($this->url, ['passing_score' => 1])->assertConflict();
        $this->deleteJson('/api/v1/options/'.$this->correct[0]['selected_option_id'])->assertConflict();
    }

    public function test_atomic_saves_and_no_early_feedback(): void
    {
        $path = $this->start();
        $this->postJson($path.'/submit')->assertUnprocessable();
        $bad = $this->correct[1];
        $bad['selected_option_id'] = $this->correct[0]['selected_option_id'];
        $this->putJson($path.'/answers', ['answers' => [$this->correct[0], $bad]])->assertUnprocessable();
        $this->assertDatabaseCount('quiz_answers', 0);
        $save = $this->putJson($path.'/answers', ['answers' => $this->correct])->assertOk();
        $question = '/api/v1/questions/'.$this->correct[0]['question_id'];
        foreach ([$save, $this->getJson($path), $this->getJson($this->url), $this->getJson($question),
            $this->getJson($question.'/options'), $this->getJson($this->url.'/questions')] as $response) {
            $response->assertOk();
            foreach (['is_correct', 'explanation', 'marks_awarded', 'grading_feedback'] as $key) {
                $this->assertStringNotContainsString($key, $response->getContent());
            }
        }
        $this->enrollment->update(['status' => 'blocked']);
        $this->postJson($path.'/submit')->assertForbidden();
        $this->putJson($path.'/answers', ['answers' => $this->wrong])->assertForbidden();
        $this->getJson($path)->assertForbidden();
        $this->getJson('/api/v1/quiz-attempts')->assertJsonPath('total', 0);
    }

    public function test_expiry_and_resume(): void
    {
        $path = $this->start();
        $this->postJson($this->url.'/attempts')->assertOk()->assertJsonPath('data.attempt.attempt_number', 1);
        $this->travel(5)->minutes();
        $this->putJson($path.'/answers', ['answers' => $this->correct])->assertConflict();
        $this->postJson($path.'/submit')->assertConflict();
        $this->getJson($path)->assertJsonPath('data.attempt.status', 'expired');
        $this->postJson($this->url.'/attempts')->assertCreated()->assertJsonPath('data.attempt.attempt_number', 2);
    }

    public function test_short_answer_key_is_private_and_text_is_normalized(): void
    {
        $this->signIn($this->owner);
        $path = '/api/v1/lessons/'.$this->lesson->id.'/quizzes';
        $id = $this->postJson($path, ['title' => 'Text', 'total_marks' => 1, 'passing_score' => 100])
            ->assertCreated()->json('data.id');
        $url = '/api/v1/quizzes/'.$id;
        $qid = $this->postJson($url.'/questions', [
            'question_text' => 'Key?', 'question_type' => 'short_answer', 'order' => 1,
        ])->assertCreated()->json('data.id');
        $options = '/api/v1/questions/'.$qid.'/options';
        $this->postJson($options, ['option_text' => 'C Major', 'is_correct' => true])->assertCreated();
        $this->postJson($url.'/publish')->assertOk();
        $this->signIn($this->student);
        $this->getJson($options)->assertExactJson([
            'success' => true, 'message' => 'Operation completed successfully.', 'data' => [],
        ]);
        $this->getJson($url)->assertOk()->assertDontSee('C Major');
        $start = $this->postJson($url.'/attempts')->assertCreated()->assertDontSee('C Major');
        $attempt = '/api/v1/quiz-attempts/'.$start->json('data.attempt.id');
        $this->putJson($attempt.'/answers', ['answers' => $this->correct])->assertUnprocessable();
        $this->putJson($attempt.'/answers', ['answers' => [
            ['question_id' => $qid, 'answer_text' => ' c MAJOR '],
        ]])->assertOk();
        $this->postJson($attempt.'/submit')->assertOk()->assertJsonPath('data.passed', true);
    }

    public function test_changed_access_and_hidden_quiz_metadata(): void
    {
        $path = $this->start();
        $this->quiz->update(['status' => 'archived']);
        $this->getJson('/api/v1/lessons/'.$this->lesson->id)->assertOk()->assertJsonCount(0, 'data.quizzes');
        $this->postJson($path.'/submit')->assertNotFound();
        $this->quiz->update(['status' => 'published']);
        $this->lesson->update(['status' => 'draft']);
        $this->getJson('/api/v1/lessons/'.$this->lesson->id)->assertNotFound();
        $this->getJson('/api/v1/courses/'.$this->lesson->course_id.'/lessons')->assertJsonPath('total', 0);
        $this->putJson($path.'/answers', ['answers' => $this->correct])->assertNotFound();
        $this->signIn($this->owner);
        $this->deleteJson('/api/v1/lessons/'.$this->lesson->id)->assertConflict();
    }

    public function test_expired_attempt_counts_and_invalid_answer_types_are_rejected(): void
    {
        $this->quiz->update(['max_attempts' => 1]);
        $path = $this->start();
        $this->putJson($path.'/answers', ['answers' => [$this->correct[0], $this->correct[0]]])->assertUnprocessable();
        $this->putJson($path.'/answers', ['answers' => [
            ['question_id' => $this->correct[0]['question_id'], 'answer_text' => 'A'],
        ]])->assertUnprocessable();
        $this->putJson($path.'/answers', ['answers' => $this->correct])->assertOk();
        $this->travel(6)->minutes();
        $this->postJson($path.'/submit')->assertConflict();
        $this->postJson($this->url.'/attempts')->assertConflict();
        $this->assertDatabaseHas('quiz_attempts', ['status' => 'expired', 'score' => null, 'submitted_at' => null]);
    }

    public function test_instructor_pagination_admin_permissions_and_question_order(): void
    {
        $path = '/api/v1/lessons/'.$this->lesson->id.'/quizzes';
        $this->getJson($path)->assertUnauthorized();
        $this->signIn($this->owner);
        $draft = $this->postJson($path, ['title' => 'Draft', 'passing_score' => 50, 'total_marks' => 2])
            ->assertCreated()->json('data.id');
        $this->getJson($path.'?per_page=1&page=2')->assertOk()->assertJsonPath('data.0.id', $draft)
            ->assertJsonPath('current_page', 2)->assertJsonPath('last_page', 2)->assertJsonPath('total', 2);
        $this->getJson($path.'?per_page=0')->assertUnprocessable();
        $this->signIn(Instructor::factory()->approved()->create());
        $this->getJson($path)->assertForbidden();
        $this->signIn($this->student);
        $this->getJson($path)->assertOk()->assertJsonCount(1, 'data')->assertJsonPath('data.0.id', $this->quiz->id);
        $this->postJson($path)->assertForbidden();

        $this->signIn(Admin::factory()->create());
        $this->getJson($path)->assertOk()->assertJsonCount(2, 'data');
        $this->getJson($this->url.'/grades')->assertOk()->assertJsonPath('total', 0);
        $url = '/api/v1/quizzes/'.$draft.'/questions';
        $first = $this->postJson($url, ['question_text' => 'First', 'question_type' => 'true_false', 'order' => 1])
            ->assertCreated()->json('data.id');
        $second = $this->postJson($url, ['question_text' => 'Second', 'question_type' => 'true_false', 'order' => 2])
            ->assertCreated()->json('data.id');
        $this->postJson('/api/v1/questions/'.$first.'/reorder', ['order' => 2])->assertUnprocessable();
        $this->postJson('/api/v1/questions/'.$first.'/reorder', ['order' => 3])->assertOk();
        $this->getJson($url)->assertOk()->assertJsonPath('data.0.id', $second)->assertJsonPath('data.1.id', $first);
        $this->signIn(Admin::factory()->create(['status' => 'inactive']));
        $this->getJson($this->url.'/grades')->assertForbidden();
    }

    public function test_unlimited_attempts_and_restoring_saved_answers(): void
    {
        $this->quiz->update(['max_attempts' => null, 'time_limit' => null]);
        $path = $this->start();
        $this->putJson($path.'/answers', ['answers' => [$this->correct[0]]])->assertOk();
        $this->travel(60)->minutes();
        $this->postJson($this->url.'/attempts')->assertOk()->assertJsonPath('data.attempt.attempt_number', 1)
            ->assertJsonPath('data.attempt.expires_at', null);
        $this->getJson($path)->assertOk()->assertJsonCount(1, 'data.answers')
            ->assertJsonPath('data.answers.0.selected_option_id', $this->correct[0]['selected_option_id']);
        foreach (range(1, 4) as $number) {
            if ($number > 1) {
                $path = $this->start();
            }
            $this->putJson($path.'/answers', ['answers' => $this->correct])->assertOk();
            $this->postJson($path.'/submit')->assertOk()->assertJsonPath('data.attempt.attempt_number', $number)
                ->assertJsonPath('data.passed', true);
        }
        $this->getJson('/api/v1/quiz-attempts?quiz_id='.$this->quiz->id.'&per_page=2&page=2')
            ->assertOk()->assertJsonPath('total', 4)->assertJsonPath('current_page', 2)->assertJsonCount(2, 'data');
    }

    public function test_mixed_question_types_grade_updated_answers_and_weighted_marks(): void
    {
        $this->quiz->update(['status' => 'draft', 'total_marks' => 30]);
        $questions = $this->quiz->questions()->orderBy('order')->get();
        $questions[1]->update(['question_type' => 'true_false', 'marks' => 5]);
        $questions[2]->update(['question_type' => 'short_answer', 'marks' => 15]);
        $questions[2]->options()->delete();
        $questions[2]->options()->create(['option_text' => 'C Major', 'is_correct' => true]);
        $this->signIn($this->owner);
        $this->postJson($this->url.'/publish')->assertOk();

        $path = $this->start();
        $this->putJson($path.'/answers', ['answers' => [$this->wrong[0]]])->assertOk();
        $this->putJson($path.'/answers', ['answers' => [
            $this->correct[0],
            $this->wrong[1],
            ['question_id' => $questions[2]->id, 'answer_text' => ' c MAJOR '],
        ]])->assertOk();
        $this->getJson($path)->assertOk()->assertJsonCount(3, 'data.answers');
        $this->assertDatabaseCount('quiz_answers', 3);
        $this->postJson($path.'/submit')->assertOk()
            ->assertJsonPath('data.score', 25)
            ->assertJsonPath('data.percentage', 83.33)
            ->assertJsonPath('data.passed', true);
        $this->signIn($this->owner);
        $this->getJson($this->url.'/grades')->assertOk()
            ->assertJsonPath('data.0.student.id', $this->student->id)
            ->assertJsonPath('data.0.score', 25);
    }
}
