<?php

namespace App\Http\Controllers;

use App\Models\Course;
use App\Models\Enrollment;
use App\Models\Lesson;
use App\Support\AccountContext;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class LessonController extends Controller
{
    public function index(Request $request, Course $course): JsonResponse
    {
        $this->authorizeCourseRead($course);
        $query = $course->lessons()->withCount('materials')->orderBy('order');
        if (AccountContext::type() === 'student') {
            $query->where('status', 'published');
        } elseif ($request->filled('status')) {
            $query->where('status', $request->string('status')->toString());
        }

        $paginator = $query->paginate((int) $request->integer('per_page', 10));
        $paginator->getCollection()->transform(fn (Lesson $lesson) => $this->localizeLesson($lesson));

        return ApiResponse::paginated($paginator);
    }

    public function store(Request $request, Course $course): JsonResponse
    {
        $this->authorizeCourseManage($course);
        $validated = $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'content' => ['nullable', 'string'],
            'video_url' => ['required_if:status,published', 'nullable', 'url', 'max:2048', 'regex:~^https?://(www\\.)?(youtube\\.com|youtu\\.be)/~i'],
            'order' => ['required', 'integer', 'min:1'],
            'duration' => ['sometimes', 'integer', 'min:0'],
            'learning_objectives' => ['nullable', 'array'],
            'content_locale' => ['sometimes', 'in:ar,en'],
            'title_ar' => ['nullable', 'string', 'max:255'],
            'title_en' => ['nullable', 'string', 'max:255'],
            'description_ar' => ['nullable', 'string'],
            'description_en' => ['nullable', 'string'],
            'content_ar' => ['nullable', 'string'],
            'content_en' => ['nullable', 'string'],
            'learning_objectives_ar' => ['nullable', 'array'],
            'learning_objectives_en' => ['nullable', 'array'],
            'translation_status' => ['sometimes', 'in:not_requested,pending_review,approved,rejected'],
            'status' => ['sometimes', 'in:draft,published,archived'],
        ]);
        abort_if($course->lessons()->where('order', $validated['order'])->exists(), 422, 'A lesson already uses this order.');
        $sourceLocale = $validated['content_locale'] ?? $course->source_locale;
        unset($validated['content_locale']);
        $validated['source_locale'] = $sourceLocale;
        $validated['title_'.$sourceLocale] = $validated['title'];
        $validated['description_'.$sourceLocale] = $validated['description'] ?? null;
        $validated['content_'.$sourceLocale] = $validated['content'] ?? null;
        $validated['learning_objectives_'.$sourceLocale] = $validated['learning_objectives'] ?? null;
        $lesson = $course->lessons()->create($validated);

        return ApiResponse::success($this->localizeLesson($lesson), 'Lesson created successfully.', 201);
    }

    public function show(Lesson $lesson): JsonResponse
    {
        $this->authorizeCourseRead($lesson->course);
        abort_if(AccountContext::type() === 'student' && $lesson->status !== 'published', 404, 'Resource not found.');

        $lesson->load(['materials', 'quizzes' => function ($query) {
            if (AccountContext::type() === 'student') {
                $query->where('status', 'published');
            }
        }]);

        return ApiResponse::success($this->localizeLesson($lesson));
    }

    public function update(Request $request, Lesson $lesson): JsonResponse
    {
        $this->authorizeCourseManage($lesson->course);
        $validated = $request->validate([
            'title' => ['sometimes', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'content' => ['nullable', 'string'],
            'video_url' => ['sometimes', 'nullable', 'url', 'max:2048', 'regex:~^https?://(www\\.)?(youtube\\.com|youtu\\.be)/~i'],
            'order' => ['sometimes', 'integer', 'min:1'],
            'duration' => ['sometimes', 'integer', 'min:0'],
            'learning_objectives' => ['nullable', 'array'],
            'content_locale' => ['sometimes', 'in:ar,en'],
            'title_ar' => ['sometimes', 'nullable', 'string', 'max:255'],
            'title_en' => ['sometimes', 'nullable', 'string', 'max:255'],
            'description_ar' => ['sometimes', 'nullable', 'string'],
            'description_en' => ['sometimes', 'nullable', 'string'],
            'content_ar' => ['sometimes', 'nullable', 'string'],
            'content_en' => ['sometimes', 'nullable', 'string'],
            'learning_objectives_ar' => ['sometimes', 'nullable', 'array'],
            'learning_objectives_en' => ['sometimes', 'nullable', 'array'],
            'translation_status' => ['sometimes', 'in:not_requested,pending_review,approved,rejected'],
            'status' => ['sometimes', 'in:draft,published,archived'],
        ]);
        $nextStatus = $validated['status'] ?? $lesson->status;
        $nextVideo = array_key_exists('video_url', $validated) ? $validated['video_url'] : $lesson->video_url;
        abort_if($nextStatus === 'published' && blank($nextVideo), 422, 'Add a YouTube URL before marking this lesson ready.');
        if (isset($validated['order'])) {
            abort_if($lesson->course->lessons()->where('order', $validated['order'])->whereKeyNot($lesson->id)->exists(), 422, 'A lesson already uses this order.');
        }
        $contentLocale = $validated['content_locale'] ?? $lesson->source_locale;
        unset($validated['content_locale']);
        foreach (['title', 'description', 'content', 'learning_objectives'] as $field) {
            if (array_key_exists($field, $validated)) {
                $validated[$field.'_'.$contentLocale] = $validated[$field];
                if ($contentLocale !== $lesson->source_locale) {
                    unset($validated[$field]);
                }
            }
        }
        if ($contentLocale === $lesson->source_locale
            && array_intersect(['title', 'description', 'content', 'learning_objectives'], array_keys($validated)) !== []
            && ! isset($validated['translation_status'])) {
            $validated['translation_status'] = 'not_requested';
        }
        if (($validated['translation_status'] ?? null) === 'approved') {
            $translated = array_merge($lesson->getAttributes(), $validated);
            foreach (['title_ar', 'title_en', 'content_ar', 'content_en'] as $field) {
                abort_if(blank($translated[$field] ?? null), 422, 'Approve lesson translation only after both lesson titles and contents are available.');
            }
        }
        $lesson->update($validated);

        return ApiResponse::success($this->localizeLesson($lesson->fresh()), 'Lesson updated successfully.');
    }

    public function destroy(Lesson $lesson): JsonResponse
    {
        $this->authorizeCourseManage($lesson->course);
        abort_if($lesson->quizzes()->has('attempts')->exists(), 409, __('quiz.locked'));
        $lesson->delete();

        return ApiResponse::success(null, 'Lesson deleted successfully.');
    }

    public function reorder(Request $request, Lesson $lesson): JsonResponse
    {
        $this->authorizeCourseManage($lesson->course);
        $validated = $request->validate(['order' => ['required', 'integer', 'min:1']]);
        abort_if($lesson->course->lessons()->where('order', $validated['order'])->whereKeyNot($lesson->id)->exists(), 422, 'A lesson already uses this order.');
        $lesson->update($validated);

        return ApiResponse::success($lesson->fresh(), 'Lesson reordered successfully.');
    }

    private function authorizeCourseManage(Course $course): void
    {
        $account = AccountContext::account();
        abort_unless(AccountContext::type() === 'admin' || (AccountContext::type() === 'instructor' && $account->id === $course->instructor_id), 403, 'You can only manage your own courses.');
    }

    private function authorizeCourseRead(Course $course): void
    {
        $account = AccountContext::account();
        $accountType = AccountContext::type();

        if ($accountType === 'admin') {
            return;
        }

        if ($accountType === 'instructor' && $account->id === $course->instructor_id) {
            return;
        }

        if ($accountType === 'student' && $account->status === 'active' && $course->status === 'published') {
            $enrolled = Enrollment::where('user_id', $account->id)
                ->where('course_id', $course->id)
                ->whereIn('status', ['active', 'completed'])
                ->exists();

            if ($enrolled) {
                return;
            }
        }

        abort(404, 'Resource not found.');
    }

    private function localizeLesson(Lesson $lesson): Lesson
    {
        $lesson->setAttribute('title', $lesson->localizedTitle());
        $lesson->setAttribute('description', $lesson->localizedDescription());
        $lesson->setAttribute('content', $lesson->localizedContent());
        $objectives = $lesson->{'learning_objectives_'.app()->getLocale()};
        if (($lesson->translation_status === 'approved' || app()->getLocale() === $lesson->source_locale)
            && is_array($objectives) && $objectives !== []) {
            $lesson->setAttribute('learning_objectives', $objectives);
        }

        return $lesson;
    }
}
