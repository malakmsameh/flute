<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Course;
use App\Models\Instructor;
use App\Models\Lesson;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ApiCrudTest extends TestCase
{
    use RefreshDatabase;

    public function test_category_list_and_detail_use_consistent_json(): void
    {
        $category = Category::factory()->create([
            'name' => 'Piano',
            'slug' => 'piano',
            'status' => 'active',
        ]);

        $this->getJson('/api/v1/categories')
            ->assertOk()
            ->assertJson([
                'success' => true,
            ])
            ->assertJsonStructure([
                'data',
                'current_page',
                'last_page',
                'per_page',
                'total',
            ]);

        $this->getJson("/api/v1/categories/{$category->id}")
            ->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.id', $category->id);
    }

    public function test_category_mutation_requires_admin_guard(): void
    {
        $student = User::factory()->create(['status' => 'active']);

        $this->actingAs($student, 'web')
            ->postJson('/api/v1/categories', [
                'name' => 'Voice',
                'status' => 'active',
            ])
            ->assertForbidden();
    }

    public function test_guest_cannot_open_lesson_without_login(): void
    {
        $instructor = Instructor::factory()->approved()->create();
        $category = Category::factory()->create();
        $course = Course::factory()->create([
            'instructor_id' => $instructor->id,
            'category_id' => $category->id,
            'status' => 'published',
        ]);
        foreach ([1, 2] as $order) {
            Lesson::factory()->create(['course_id' => $course->id, 'status' => 'published', 'order' => $order]);
        }
        $lesson = Lesson::factory()->create([
            'order' => 3,
            'course_id' => $course->id,
            'status' => 'published',
        ]);

        $this->getJson("/api/v1/lessons/{$lesson->id}")
            ->assertUnauthorized();
    }
}
