<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Course;
use App\Models\Instructor;
use App\Models\Lesson;
use App\Models\Quiz;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class AiQuizGenerationTest extends TestCase
{
    use RefreshDatabase;

    private Instructor $instructor;

    private Course $course;

    private Lesson $lesson;

    protected function setUp(): void
    {
        parent::setUp();
        config(['services.ai.api_key' => 'test-key', 'services.ai.endpoint' => 'http://ollama.test/v1', 'services.ai.model' => 'qwen3.5:4b']);
        $this->instructor = Instructor::factory()->approved()->create();
        $this->course = Course::factory()->create([
            'instructor_id' => $this->instructor->id,
            'category_id' => Category::factory()->create()->id,
            'status' => 'draft',
            'title' => 'Music theory basics',
        ]);
        $this->lesson = Lesson::factory()->create([
            'course_id' => $this->course->id,
            'title' => 'Quarter notes',
            'description' => 'A quarter note receives one beat in common time.',
            'content' => 'Count four steady quarter notes in each 4/4 bar.',
            'learning_objectives' => ['Recognize a quarter note', 'Count four beats in 4/4'],
        ]);
    }

    public function test_instructor_can_get_a_real_ai_quiz_preview_without_saving_it(): void
    {
        Http::fake(['ollama.test/*' => Http::response(['choices' => [['message' => ['content' => $this->validResponse()]]]], 200)]);

        $this->actingAs($this->instructor, 'instructor')
            ->postJson($this->generateUrl(), $this->generationPayload())
            ->assertOk()
            ->assertJsonPath('data.requires_instructor_review', true)
            ->assertJsonPath('data.preview.title', 'Quarter note review')
            ->assertJsonPath('data.preview.questions.0.question_type', 'multiple_choice')
            ->assertJsonPath('data.preview.questions.0.options.0.is_correct', true);

        $this->assertDatabaseCount('quizzes', 0);
        Http::assertSent(function ($request) {
            $body = $request->data();

            return $request->url() === 'http://ollama.test/v1/chat/completions'
                && $body['model'] === 'qwen3.5:4b'
                && str_contains($body['messages'][1]['content'], 'Count four steady quarter notes');
        });
    }

    public function test_model_response_with_json_fence_is_parsed_and_invalid_questions_are_rejected(): void
    {
        Http::fake(['ollama.test/*' => Http::sequence()
            ->push(['choices' => [['message' => ['content' => "```json\n".$this->validResponse()."\n```"]]]], 200)
            ->push(['choices' => [['message' => ['content' => '{"title":"Bad","description":"","questions":[]}']]]], 200)
            ->push(['choices' => [['message' => ['content' => '{"title":"Still bad","description":"","questions":[]}']]]], 200)]);

        $this->actingAs($this->instructor, 'instructor')
            ->postJson($this->generateUrl(), $this->generationPayload())
            ->assertOk();

        $this->actingAs($this->instructor, 'instructor')
            ->postJson($this->generateUrl(), $this->generationPayload())
            ->assertStatus(502);

        $this->assertDatabaseCount('quizzes', 0);
    }

    public function test_invalid_qwen_response_is_retried_with_a_specific_format_correction(): void
    {
        Http::fake(['ollama.test/*' => Http::sequence()
            ->push(['choices' => [['message' => ['content' => '{"title":"Bad","description":"","questions":[]}']]]], 200)
            ->push(['choices' => [['message' => ['content' => $this->validResponse()]]]], 200)]);

        $this->actingAs($this->instructor, 'instructor')
            ->postJson($this->generateUrl(), $this->generationPayload())
            ->assertOk()
            ->assertJsonPath('data.preview.title', 'Quarter note review');

        $requests = Http::recorded()->map(fn ($pair) => $pair[0]);
        $this->assertCount(2, $requests);
        $this->assertStringContainsString('number of questions did not match', $requests[1]->data()['messages'][0]['content']);
        $this->assertDatabaseCount('quizzes', 0);
    }

    public function test_instructor_can_save_reviewed_ai_quiz_as_draft_then_publish_it(): void
    {
        $payload = [
            'title' => 'Quarter note review',
            'description' => 'Review the lesson.',
            'passing_score' => 70,
            'time_limit' => 15,
            'questions' => [
                [
                    'question_text' => 'How many beats does a quarter note receive?',
                    'question_type' => 'multiple_choice', 'difficulty' => 'easy', 'marks' => 2,
                    'explanation' => 'The lesson states that a quarter note receives one beat.',
                    'options' => [
                        ['option_text' => 'One beat', 'is_correct' => true],
                        ['option_text' => 'Two beats', 'is_correct' => false],
                        ['option_text' => 'Three beats', 'is_correct' => false],
                        ['option_text' => 'Four beats', 'is_correct' => false],
                    ],
                ],
                [
                    'question_text' => 'How many steady quarter notes fit in a 4/4 bar?',
                    'question_type' => 'short_answer', 'difficulty' => 'medium', 'marks' => 1,
                    'explanation' => 'There are four beats in a 4/4 bar.',
                    'options' => [['option_text' => 'Four', 'is_correct' => true]],
                ],
            ],
        ];

        $response = $this->actingAs($this->instructor, 'instructor')
            ->postJson($this->saveUrl(), $payload)
            ->assertCreated()
            ->assertJsonPath('data.status', 'draft')
            ->assertJsonPath('data.generated_by_ai', true)
            ->assertJsonPath('data.total_marks', 3)
            ->assertJsonPath('data.questions.0.difficulty', 'easy');

        $quizId = $response->json('data.id');
        $this->assertDatabaseHas('quizzes', ['id' => $quizId, 'status' => 'draft', 'generated_by_ai' => true]);
        $this->assertDatabaseHas('questions', ['quiz_id' => $quizId, 'difficulty' => 'easy']);

        $this->postJson('/api/v1/quizzes/'.$quizId.'/publish')->assertOk()->assertJsonPath('data.status', 'published');
    }

    public function test_students_and_non_owning_instructors_cannot_generate_quizzes(): void
    {
        Http::fake();
        $this->actingAs(User::factory()->create(), 'web')
            ->postJson($this->generateUrl(), $this->generationPayload())
            ->assertForbidden();

        $other = Instructor::factory()->approved()->create();
        $this->actingAs($other, 'instructor')
            ->postJson($this->generateUrl(), $this->generationPayload())
            ->assertForbidden();

        $this->assertDatabaseCount('quizzes', 0);
        Http::assertNothingSent();
    }

    public function test_selected_lesson_must_belong_to_the_target_course(): void
    {
        $otherCourse = Course::factory()->create([
            'instructor_id' => $this->instructor->id,
            'category_id' => $this->course->category_id,
        ]);
        $foreignLesson = Lesson::factory()->create(['course_id' => $otherCourse->id, 'content' => 'A note is a musical sound.']);

        $this->actingAs($this->instructor, 'instructor')
            ->postJson($this->generateUrl(), $this->generationPayload([
                'scope' => 'selected_lessons', 'lesson_ids' => [$foreignLesson->id],
            ]))
            ->assertUnprocessable();
    }

    public function test_local_qwen_model_can_generate_review_save_and_publish_a_quiz(): void
    {
        if (env('RUN_OLLAMA_INTEGRATION_TEST') !== '1') {
            $this->markTestSkipped('Set RUN_OLLAMA_INTEGRATION_TEST=1 to make a real local Ollama request.');
        }

        config([
            'services.ai.api_key' => env('AI_API_KEY', 'ollama'),
            'services.ai.endpoint' => env('AI_ENDPOINT', 'http://127.0.0.1:11434/v1'),
            'services.ai.model' => env('AI_MODEL', 'qwen3.5:4b'),
        ]);
        $this->assertSame('qwen3.5:4b', config('services.ai.model'));

        $response = $this->actingAs($this->instructor, 'instructor')
            ->postJson($this->generateUrl(), $this->generationPayload([
                'title' => 'Live Qwen integration check',
                'question_count' => 2,
                'difficulty' => 'easy',
                'question_types' => ['multiple_choice'],
                'locale' => 'en',
            ]))
            ->assertOk()
            ->assertJsonPath('data.requires_instructor_review', true);

        $preview = $response->json('data.preview');
        $this->assertCount(2, $preview['questions']);
        $this->assertDatabaseCount('quizzes', 0);

        // Simulate instructor edits in the review screen before saving.
        $preview['title'] = 'Reviewed Qwen integration quiz';
        $preview['questions'][0]['question_text'] .= ' (reviewed by instructor)';
        $saved = $this->postJson($this->saveUrl(), $preview)
            ->assertCreated()
            ->assertJsonPath('data.status', 'draft')
            ->assertJsonPath('data.generated_by_ai', true)
            ->assertJsonPath('data.title', 'Reviewed Qwen integration quiz');

        $quizId = $saved->json('data.id');
        $this->postJson('/api/v1/quizzes/'.$quizId.'/publish')
            ->assertOk()
            ->assertJsonPath('data.status', 'published');
    }

    private function generateUrl(): string
    {
        return '/api/v1/lessons/'.$this->lesson->id.'/quizzes/ai/generate';
    }

    private function saveUrl(): string
    {
        return '/api/v1/lessons/'.$this->lesson->id.'/quizzes/ai/save';
    }

    private function generationPayload(array $override = []): array
    {
        return array_merge([
            'scope' => 'current_lesson',
            'question_count' => 2,
            'difficulty' => 'medium',
            'question_types' => ['multiple_choice'],
            'locale' => 'en',
        ], $override);
    }

    private function validResponse(): string
    {
        return json_encode([
            'title' => 'Quarter note review',
            'description' => 'Questions about the lesson.',
            'questions' => [
                [
                    'question_text' => 'How many beats does a quarter note receive?',
                    'question_type' => 'multiple_choice',
                    'options' => ['One beat', 'Two beats', 'Three beats', 'Four beats'],
                    'correct_answer' => 'One beat',
                    'explanation' => 'The lesson says that a quarter note receives one beat.',
                    'difficulty' => 'medium',
                    'points' => 1,
                ],
                [
                    'question_text' => 'How many steady quarter notes fit in a 4/4 bar?',
                    'question_type' => 'multiple_choice',
                    'options' => ['One', 'Two', 'Three', 'Four'],
                    'correct_answer' => 'Four',
                    'explanation' => 'The lesson says to count four quarter notes per 4/4 bar.',
                    'difficulty' => 'medium',
                    'points' => 1,
                ],
            ],
        ], JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR);
    }
}
