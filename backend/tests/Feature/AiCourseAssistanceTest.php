<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Course;
use App\Models\Enrollment;
use App\Models\Instructor;
use App\Models\Lesson;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class AiCourseAssistanceTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        config(['services.ai.api_key' => 'test-key', 'services.ai.endpoint' => 'https://ai.test/v1', 'services.ai.model' => 'test-model']);
    }

    public function test_instructor_can_generate_a_reviewable_course_plan_without_persisting_it(): void
    {
        $content = json_encode([
            'title' => 'Oud Foundations', 'description' => 'Learn the basics.',
            'lessons' => [['title' => 'Holding the Oud', 'summary' => 'Posture and setup.', 'learning_objectives' => ['Hold the oud safely'], 'practice_activity' => 'Practice posture']],
        ]);
        Http::fake(['ai.test/*' => Http::response(['choices' => [['message' => ['content' => $content]]]], 200)]);
        $instructor = Instructor::factory()->approved()->create();
        $category = Category::factory()->create();

        $this->actingAs($instructor, 'instructor')->postJson('/api/v1/courses/ai/plan', [
            'title' => 'Oud foundations', 'category_id' => $category->id, 'level' => 'beginner', 'language' => 'en',
        ])->assertOk()->assertJsonPath('data.requires_instructor_review', true)
            ->assertJsonPath('data.plan.lessons.0.title', 'Holding the Oud');

        $this->assertDatabaseCount('courses', 0);
        Http::assertSent(fn ($request) => $request->url() === 'https://ai.test/v1/chat/completions');
    }

    public function test_ai_translation_is_returned_as_a_suggestion_and_not_saved(): void
    {
        Http::fake(['ai.test/*' => Http::response(['choices' => [['message' => ['content' => '{"title":"مقدمة","description":"وصف مترجم"}']]]], 200)]);
        $instructor = Instructor::factory()->approved()->create();
        $category = Category::factory()->create();
        $course = Course::factory()->create([
            'instructor_id' => $instructor->id, 'category_id' => $category->id,
            'status' => 'draft', 'source_locale' => 'en', 'title_en' => 'Introduction', 'description_en' => 'A course.',
        ]);

        $this->actingAs($instructor, 'instructor')->postJson("/api/v1/courses/{$course->id}/ai/translate", ['target_locale' => 'ar'])
            ->assertOk()->assertJsonPath('data.translation_status', 'pending_review')
            ->assertJsonPath('data.translation.title', 'مقدمة');
        $this->assertDatabaseMissing('courses', ['id' => $course->id, 'title_ar' => 'مقدمة']);
    }

    public function test_student_preferences_rank_recommendations_and_enrolled_courses_are_excluded(): void
    {
        $student = User::factory()->create();
        $preferred = Category::factory()->create(['category_type' => 'instrument']);
        $other = Category::factory()->create(['category_type' => 'instrument']);
        $instructor = Instructor::factory()->approved()->create();
        $recommended = Course::factory()->create(['instructor_id' => $instructor->id, 'category_id' => $preferred->id, 'status' => 'published']);
        Course::factory()->create(['instructor_id' => $instructor->id, 'category_id' => $other->id, 'status' => 'published']);
        $enrolled = Course::factory()->create(['instructor_id' => $instructor->id, 'category_id' => $preferred->id, 'status' => 'published']);
        $student->preferredCategories()->attach($preferred->id);
        Enrollment::factory()->create(['user_id' => $student->id, 'course_id' => $enrolled->id, 'status' => 'active', 'price_at_enrollment' => 0]);

        $this->actingAs($student, 'web')->getJson('/api/v1/courses/recommended')
            ->assertOk()->assertJsonPath('data.0.id', $recommended->id)->assertJsonMissing(['id' => $enrolled->id]);

        $this->putJson('/api/v1/students/me/category-preferences', ['category_ids' => [$other->id]])
            ->assertOk()->assertJsonPath('data.0.id', $other->id);
    }

    public function test_lesson_translation_is_owner_only_and_requires_a_course_instructor(): void
    {
        Http::fake(['ai.test/*' => Http::response(['choices' => [['message' => ['content' => '{"title":"درس","description":"وصف","content":"محتوى","learning_objectives":[]}']]]], 200)]);
        $owner = Instructor::factory()->approved()->create();
        $other = Instructor::factory()->approved()->create();
        $course = Course::factory()->create(['instructor_id' => $owner->id, 'status' => 'draft']);
        $lesson = Lesson::factory()->create(['course_id' => $course->id, 'source_locale' => 'en']);

        $this->actingAs($other, 'instructor')->postJson("/api/v1/lessons/{$lesson->id}/ai/translate", ['target_locale' => 'ar'])->assertForbidden();
        $this->actingAs($owner, 'instructor')->postJson("/api/v1/lessons/{$lesson->id}/ai/translate", ['target_locale' => 'ar'])
            ->assertOk()->assertJsonPath('data.requires_instructor_review', true);
    }
}
