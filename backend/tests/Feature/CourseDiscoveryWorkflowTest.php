<?php

namespace Tests\Feature;

use App\Models\Admin;
use App\Models\Category;
use App\Models\Course;
use App\Models\Enrollment;
use App\Models\Instructor;
use App\Models\Lesson;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Auth;
use Tests\TestCase;

class CourseDiscoveryWorkflowTest extends TestCase
{
    use RefreshDatabase;

    public function test_course_changes_and_personal_recommendations_require_authentication(): void
    {
        $this->postJson('/api/v1/courses', [])->assertUnauthorized();
        $this->getJson('/api/v1/courses/recommended')->assertUnauthorized();
        $this->getJson('/api/v1/courses/1/my-review')->assertUnauthorized();
        $this->postJson('/api/v1/courses/1/reviews', [])->assertUnauthorized();
    }

    public function test_instructor_can_unpublish_archive_and_delete_a_course_without_enrollments(): void
    {
        $instructor = Instructor::factory()->approved()->create();
        $course = Course::factory()->create([
            'instructor_id' => $instructor->id,
            'status' => 'published',
        ]);

        $this->actingAs($instructor, 'instructor')
            ->postJson("/api/v1/courses/{$course->id}/unpublish")
            ->assertOk()->assertJsonPath('data.status', 'draft');
        $this->postJson("/api/v1/courses/{$course->id}/archive")
            ->assertOk()->assertJsonPath('data.status', 'archived');
        $this->deleteJson("/api/v1/courses/{$course->id}")
            ->assertOk();
        $this->assertDatabaseMissing('courses', ['id' => $course->id]);
    }

    public function test_public_discovery_uses_published_courses_even_for_instructors(): void
    {
        $instructor = Instructor::factory()->approved()->create();
        $otherInstructor = Instructor::factory()->approved()->create();
        Course::factory()->create([
            'instructor_id' => $instructor->id, 'status' => 'draft', 'is_featured' => true,
        ]);
        $published = Course::factory()->create([
            'instructor_id' => $otherInstructor->id, 'status' => 'published', 'is_featured' => true,
        ]);

        $this->actingAs($instructor, 'instructor')
            ->getJson('/api/v1/courses?public_only=1')
            ->assertOk()->assertJsonPath('total', 1)->assertJsonPath('data.0.id', $published->id);
        $this->getJson('/api/v1/courses/featured')
            ->assertOk()->assertJsonPath('total', 1)->assertJsonPath('data.0.id', $published->id);
        $this->getJson('/api/v1/courses/popular')
            ->assertOk()->assertJsonPath('total', 1)->assertJsonPath('data.0.id', $published->id);
    }

    public function test_catalog_accepts_multiple_categories_and_combines_them_with_other_filters(): void
    {
        $instructor = Instructor::factory()->approved()->create();
        $oud = Category::factory()->create();
        $piano = Category::factory()->create();
        $flute = Category::factory()->create();

        foreach ([
            [$oud, 'beginner'],
            [$piano, 'beginner'],
            [$flute, 'beginner'],
            [$oud, 'advanced'],
        ] as [$category, $level]) {
            Course::factory()->create([
                'instructor_id' => $instructor->id,
                'category_id' => $category->id,
                'status' => 'published',
                'level' => $level,
            ]);
        }

        $this->getJson('/api/v1/courses?category_ids[]='.$oud->id.'&category_ids[]='.$piano->id.'&level=beginner')
            ->assertOk()
            ->assertJsonPath('total', 2);

        $this->getJson('/api/v1/courses?category_ids[]='.$oud->id.'&category_ids[]='.$oud->id)
            ->assertUnprocessable()
            ->assertJsonValidationErrors('category_ids.1');

        $this->getJson('/api/v1/courses?category_id='.$oud->id.'&category_ids[]='.$piano->id)
            ->assertUnprocessable();
    }

    public function test_catalog_can_filter_price_ranges_within_a_selected_currency(): void
    {
        $instructor = Instructor::factory()->approved()->create();
        $category = Category::factory()->create();
        $jodCourse = Course::factory()->create([
            'instructor_id' => $instructor->id, 'category_id' => $category->id,
            'status' => 'published', 'price' => 15, 'currency' => 'JOD',
        ]);
        Course::factory()->create([
            'instructor_id' => $instructor->id, 'category_id' => $category->id,
            'status' => 'published', 'price' => 15, 'currency' => 'USD',
        ]);
        Course::factory()->create([
            'instructor_id' => $instructor->id, 'category_id' => $category->id,
            'status' => 'published', 'price' => 30, 'currency' => 'JOD',
        ]);

        $this->getJson('/api/v1/courses?public_only=1&min_price=10&max_price=20&currency=JOD')
            ->assertOk()
            ->assertJsonPath('total', 1)
            ->assertJsonPath('data.0.id', $jodCourse->id);
    }

    public function test_catalog_search_filters_featured_popular_and_localized_content(): void
    {
        $category = Category::factory()->create([
            'name' => 'Oud', 'name_ar' => 'عود', 'name_en' => 'Oud',
            'slug' => 'oud', 'category_type' => 'instrument',
        ]);
        $instructor = Instructor::factory()->approved()->create();
        $course = Course::factory()->create([
            'instructor_id' => $instructor->id,
            'category_id' => $category->id,
            'title' => 'Oud Basics', 'title_ar' => 'أساسيات العود', 'title_en' => 'Oud Basics',
            'description' => 'Beginner oud course.', 'description_ar' => 'دورة عود للمبتدئين.',
            'description_en' => 'Beginner oud course.', 'source_locale' => 'en',
            'translation_status' => 'approved', 'status' => 'published', 'is_featured' => true, 'level' => 'beginner', 'price' => 10,
        ]);
        Enrollment::factory()->create([
            'course_id' => $course->id,
            'status' => 'active',
            'price_at_enrollment' => 10,
        ]);

        $this->getJson('/api/v1/courses/featured?category_type=instrument&level=beginner&search=عود', ['X-Locale' => 'ar'])
            ->assertOk()
            ->assertJsonPath('total', 1)
            ->assertJsonPath('data.0.title', 'أساسيات العود')
            ->assertJsonPath('data.0.category.name', 'عود');

        $this->getJson('/api/v1/courses/popular?featured=1&category_type=instrument&level=beginner&search=عود', ['X-Locale' => 'ar'])
            ->assertOk()
            ->assertJsonPath('data.0.popularity_count', 1);
    }

    public function test_instructor_submits_course_for_admin_review_before_publication(): void
    {
        $instructor = Instructor::factory()->approved()->create();
        $category = Category::factory()->create();
        $course = Course::factory()->create([
            'instructor_id' => $instructor->id,
            'category_id' => $category->id,
            'status' => 'draft',
        ]);
        Lesson::factory()->create(['course_id' => $course->id, 'order' => 1, 'status' => 'published']);

        $this->actingAs($instructor, 'instructor')
            ->postJson("/api/v1/courses/{$course->id}/submit")
            ->assertOk()
            ->assertJsonPath('data.status', 'pending_review');

        $admin = Admin::factory()->create();
        Auth::forgetGuards();
        $this->actingAs($admin, 'admin')
            ->postJson("/api/v1/courses/{$course->id}/review", ['decision' => 'approve'])
            ->assertOk()
            ->assertJsonPath('data.status', 'published');

        $this->assertDatabaseHas('courses', [
            'id' => $course->id,
            'status' => 'published',
            'reviewed_by_admin_id' => $admin->id,
        ]);
    }

    public function test_lesson_drafts_can_be_saved_without_video_but_need_it_to_be_ready(): void
    {
        $instructor = Instructor::factory()->approved()->create();
        $course = Course::factory()->create(['instructor_id' => $instructor->id]);

        $lesson = $this->actingAs($instructor, 'instructor')
            ->postJson("/api/v1/courses/{$course->id}/lessons", [
                'title' => 'First lesson', 'order' => 1, 'status' => 'draft',
            ])->assertCreated()->json('data');

        $this->patchJson("/api/v1/lessons/{$lesson['id']}", ['status' => 'published'])
            ->assertUnprocessable();

        $this->patchJson("/api/v1/lessons/{$lesson['id']}", [
            'status' => 'published', 'video_url' => 'https://www.youtube.com/watch?v=example',
        ])->assertOk()->assertJsonPath('data.status', 'published');
    }

    public function test_course_creation_is_always_a_draft_and_saves_original_locale(): void
    {
        $instructor = Instructor::factory()->approved()->create();
        $category = Category::factory()->create();

        $this->actingAs($instructor, 'instructor')
            ->postJson('/api/v1/courses', [
                'category_id' => $category->id,
                'title' => 'Piano basics',
                'description' => 'A beginner piano course.',
                'price' => 0,
                'currency' => 'JOD',
                'level' => 'beginner',
                'content_locale' => 'en',
                'status' => 'published',
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('status');

        $this->actingAs($instructor, 'instructor')
            ->postJson('/api/v1/courses', [
                'category_id' => $category->id,
                'title' => 'Piano basics',
                'description' => 'A beginner piano course.',
                'price' => 0,
                'currency' => 'JOD',
                'level' => 'beginner',
                'content_locale' => 'en',
            ])
            ->assertCreated()
            ->assertJsonPath('data.status', 'draft');

        $this->assertDatabaseHas('courses', [
            'instructor_id' => $instructor->id,
            'source_locale' => 'en',
            'title_en' => 'Piano basics',
            'status' => 'draft',
        ]);
    }

    public function test_editing_price_preserves_approved_translation_when_source_text_is_unchanged(): void
    {
        $instructor = Instructor::factory()->approved()->create();
        $course = Course::factory()->create([
            'instructor_id' => $instructor->id,
            'status' => 'draft',
            'source_locale' => 'en',
            'title' => 'Piano basics',
            'description' => 'Learn piano.',
            'title_en' => 'Piano basics',
            'description_en' => 'Learn piano.',
            'title_ar' => 'أساسيات البيانو',
            'description_ar' => 'تعلم البيانو.',
            'translation_status' => 'approved',
        ]);

        $this->actingAs($instructor, 'instructor')
            ->patchJson("/api/v1/courses/{$course->id}", [
                'title' => 'Piano basics',
                'description' => 'Learn piano.',
                'content_locale' => 'en',
                'price' => 12,
            ])->assertOk()->assertJsonPath('data.translation_status', 'approved');

        $this->patchJson("/api/v1/courses/{$course->id}", [
            'title' => 'Piano foundations',
            'content_locale' => 'en',
        ])->assertOk()->assertJsonPath('data.translation_status', 'not_requested');
    }

    public function test_course_thumbnail_is_validated_and_stored_publicly(): void
    {
        Storage::fake('public');
        $instructor = Instructor::factory()->approved()->create();
        $category = Category::factory()->create();
        $course = Course::factory()->create([
            'instructor_id' => $instructor->id,
            'category_id' => $category->id,
        ]);

        $this->actingAs($instructor, 'instructor')
            ->postJson("/api/v1/courses/{$course->id}/thumbnail", [
                'thumbnail' => UploadedFile::fake()->image('course.png'),
            ])
            ->assertCreated()
            ->assertJsonPath('success', true);

        $path = $course->fresh()->thumbnail;
        $this->assertStringStartsWith('course-thumbnails/'.$course->id.'/', $path);
        Storage::disk('public')->assertExists($path);
    }

    public function test_enrolled_students_cannot_list_or_open_unpublished_lessons(): void
    {
        $instructor = Instructor::factory()->approved()->create();
        $category = Category::factory()->create();
        $course = Course::factory()->create([
            'instructor_id' => $instructor->id,
            'category_id' => $category->id,
            'status' => 'published',
        ]);
        $student = User::factory()->create();
        Enrollment::factory()->create([
            'user_id' => $student->id,
            'course_id' => $course->id,
            'status' => 'active',
        ]);
        $draftLesson = Lesson::factory()->create([
            'course_id' => $course->id,
            'status' => 'draft',
            'order' => 1,
        ]);

        $this->actingAs($student, 'web')
            ->getJson("/api/v1/courses/{$course->id}/lessons?status=draft")
            ->assertOk()
            ->assertJsonPath('total', 0);

        $this->getJson("/api/v1/lessons/{$draftLesson->id}")->assertNotFound();
    }
}
