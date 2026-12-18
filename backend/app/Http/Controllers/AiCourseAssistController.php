<?php

namespace App\Http\Controllers;

use App\Models\Category;
use App\Models\Course;
use App\Models\Lesson;
use App\Services\AiContentService;
use App\Support\AccountContext;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AiCourseAssistController extends Controller
{
    public function plan(Request $request, AiContentService $ai): JsonResponse
    {
        $this->authorizeInstructor();
        $input = $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string', 'max:5000'],
            'category_id' => ['required', 'integer', 'exists:categories,id'],
            'level' => ['required', 'in:beginner,intermediate,advanced'],
            'language' => ['required', 'in:ar,en'],
            'lesson_count' => ['sometimes', 'integer', 'min:1', 'max:30'],
            'learning_goals' => ['sometimes', 'array', 'max:10'],
            'learning_goals.*' => ['string', 'max:300'],
        ]);
        $category = Category::query()->whereKey($input['category_id'])->where('status', 'active')->first();
        abort_if($category === null, 422, 'Choose an active course category.');
        $plan = $ai->generateJson(
            'Create a practical recorded music course plan for a self-paced learner. Write in the requested language and use the category name and learning goals. Return JSON with title, description, and lessons array. Each lesson must have title, summary, learning_objectives array, and practice_activity. Do not claim there are live classes.',
            $input + ['category_name' => $category->localizedName($input['language']), 'lesson_count' => $input['lesson_count'] ?? 3]
        );
        abort_unless(is_string($plan['title'] ?? null) && is_string($plan['description'] ?? null) && is_array($plan['lessons'] ?? null), 502, 'AI response did not match the course plan format.');
        foreach ($plan['lessons'] as $lesson) {
            abort_unless(is_array($lesson) && is_string($lesson['title'] ?? null) && is_string($lesson['summary'] ?? null) && is_array($lesson['learning_objectives'] ?? null) && is_string($lesson['practice_activity'] ?? null), 502, 'AI response contained an invalid lesson plan.');
        }

        return ApiResponse::success(['plan' => $plan, 'requires_instructor_review' => true], 'AI course plan generated. Review and edit it before creating course content.');
    }

    public function translateCourse(Request $request, Course $course, AiContentService $ai): JsonResponse
    {
        $this->authorizeCourse($course);
        $input = $request->validate(['target_locale' => ['required', 'in:ar,en']]);
        $source = $course->source_locale;
        abort_if($input['target_locale'] === $source, 422, 'Choose the locale opposite the source language.');
        $translation = $ai->generateJson('Translate the supplied course title and description faithfully into the requested locale. Keep music terms accurate. Return JSON with title and description strings.', [
            'source_locale' => $source,
            'target_locale' => $input['target_locale'],
            'title' => $course->{'title_'.$source} ?: $course->title,
            'description' => $course->{'description_'.$source} ?: $course->description,
        ]);
        abort_unless(is_string($translation['title'] ?? null) && is_string($translation['description'] ?? null), 502, 'AI response did not match the course translation format.');

        return ApiResponse::success(['target_locale' => $input['target_locale'], 'translation' => $translation, 'translation_status' => 'pending_review', 'requires_instructor_review' => true], 'Translation suggestion generated; it has not been saved.');
    }

    public function translateLesson(Request $request, Lesson $lesson, AiContentService $ai): JsonResponse
    {
        $this->authorizeCourse($lesson->course);
        $input = $request->validate(['target_locale' => ['required', 'in:ar,en']]);
        $source = $lesson->source_locale;
        abort_if($input['target_locale'] === $source, 422, 'Choose the locale opposite the source language.');
        $translation = $ai->generateJson('Translate the supplied lesson fields faithfully into the requested locale. Return JSON with title, description, content, and learning_objectives array. Preserve meaning and music terminology.', [
            'source_locale' => $source,
            'target_locale' => $input['target_locale'],
            'title' => $lesson->{'title_'.$source} ?: $lesson->title,
            'description' => $lesson->{'description_'.$source} ?: $lesson->description,
            'content' => $lesson->{'content_'.$source} ?: $lesson->content,
            'learning_objectives' => $lesson->{'learning_objectives_'.$source} ?: $lesson->learning_objectives,
        ]);
        abort_unless(is_string($translation['title'] ?? null) && is_string($translation['description'] ?? null) && is_string($translation['content'] ?? null) && is_array($translation['learning_objectives'] ?? null), 502, 'AI response did not match the lesson translation format.');

        return ApiResponse::success(['target_locale' => $input['target_locale'], 'translation' => $translation, 'translation_status' => 'pending_review', 'requires_instructor_review' => true], 'Translation suggestion generated; it has not been saved.');
    }

    private function authorizeInstructor(): void
    {
        $account = AccountContext::account();
        abort_unless(AccountContext::type() === 'instructor' && $account->approval_status === 'approved' && $account->status === 'active', 403, 'Only approved active instructors can use course AI assistance.');
    }

    private function authorizeCourse(Course $course): void
    {
        $this->authorizeInstructor();
        abort_unless(AccountContext::account()->id === $course->instructor_id && $course->status !== 'published', 403, 'Only the course owner can assist with an unpublished course.');
    }
}
