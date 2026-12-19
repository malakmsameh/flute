<?php

namespace App\Http\Controllers;

use App\Models\Course;
use App\Support\Learning;
use Illuminate\Support\Facades\DB;
use App\Models\Lesson;
use App\Support\AccountContext;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class LessonController extends Controller
{
    public function index(Request $request, Course $course): JsonResponse
    {
        if (! Learning::manages($course)) {
            $items = Learning::overview($course)['lessons'];
            $size = max(1, min(100, $request->integer('per_page', 15)));
            $page = max(1, $request->integer('page', 1));

            return ApiResponse::paginated(new \Illuminate\Pagination\LengthAwarePaginator(
                $items->forPage($page, $size)->values(), $items->count(), $size, $page
            ));
        }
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
            'title' => ['required', 'string', 'max:255', 'regex:/\p{Arabic}/u'],
            'youtube_url' => ['nullable', 'string', 'max:2048', 'url:https'],
            'group_notes' => ['sometimes', 'nullable', 'array:kids,teen,adult'],
            'group_notes.*' => ['nullable', 'string', 'max:10000'],
            'practice_instrument' => ['sometimes', 'in:none,piano,guitar,drums'],
            'practice_piano' => ['sometimes', 'boolean'],
            'content_type' => ['sometimes', 'in:text,video,piano'],
            'piano_octave' => ['sometimes', 'integer', 'between:1,6'],
            'description' => ['nullable', 'string'],
            'content' => ['nullable', 'string'],
            'video_url' => ['nullable', 'url', 'max:2048', 'regex:~^https?://(www\\.)?(youtube\\.com|youtu\\.be)/~i'],
            'order' => ['required', 'integer', 'min:1'],
            'duration' => ['sometimes', 'integer', 'min:0'],
            'learning_objectives' => ['nullable', 'array'],
            'content_locale' => ['sometimes', 'in:ar'],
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
        $sourceLocale = $validated['content_locale'] ?? $course->source_locale;
        unset($validated['content_locale']);
        $validated['source_locale'] = $sourceLocale;
        $validated['title_'.$sourceLocale] = $validated['title'];
        $validated['description_'.$sourceLocale] = $validated['description'] ?? null;
        $validated['content_'.$sourceLocale] = $validated['content'] ?? null;
        $validated['learning_objectives_'.$sourceLocale] = $validated['learning_objectives'] ?? null;
        $lesson = $this->saveLesson($course, new Lesson, $validated);

        return ApiResponse::success($this->localizeLesson($lesson), 'Lesson created successfully.', 201);
    }

    public function show(Lesson $lesson): JsonResponse
    {
        $overview = Learning::authorize($lesson);
        $lesson->load(['materials' => fn ($query) => $query->orderBy('order')->orderBy('id')]);
        $lesson->setRelation('materials', $lesson->materials->filter(
            fn ($item) => \Illuminate\Support\Facades\Storage::disk($item->disk)->exists($item->file_path)
        )->values());
        $lesson->navigation = $overview['lessons'];
        $lesson->can_manage = $overview['can_manage'];

        $lesson->load(['quizzes' => function ($query) use ($lesson) {
            if (! Learning::manages($lesson->course)) {
                $query->where('status', 'published');
            }
        }]);

        return ApiResponse::success($this->localizeLesson($lesson));
    }

    public function learning(Course $course): JsonResponse
    {
        return ApiResponse::success(Learning::overview($course));
    }

    public function update(Request $request, Lesson $lesson): JsonResponse
    {
        $this->authorizeCourseManage($lesson->course);
        $validated = $request->validate([
            'title' => ['sometimes', 'string', 'max:255', 'regex:/\p{Arabic}/u'],
            'youtube_url' => ['nullable', 'string', 'max:2048', 'url:https'],
            'group_notes' => ['sometimes', 'nullable', 'array:kids,teen,adult'],
            'group_notes.*' => ['nullable', 'string', 'max:10000'],
            'practice_instrument' => ['sometimes', 'in:none,piano,guitar,drums'],
            'practice_piano' => ['sometimes', 'boolean'],
            'content_type' => ['sometimes', 'in:text,video,piano'],
            'piano_octave' => ['sometimes', 'integer', 'between:1,6'],
            'description' => ['nullable', 'string'],
            'content' => ['nullable', 'string'],
            'video_url' => ['sometimes', 'nullable', 'url', 'max:2048', 'regex:~^https?://(www\\.)?(youtube\\.com|youtu\\.be)/~i'],
            'order' => ['sometimes', 'integer', 'min:1'],
            'duration' => ['sometimes', 'integer', 'min:0'],
            'learning_objectives' => ['nullable', 'array'],
            'content_locale' => ['sometimes', 'in:ar'],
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
        $this->saveLesson($lesson->course, $lesson, $validated);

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
        $validated = $request->validate(['order' => ['required', 'integer', 'min:1', 'max:2147483647']]);
        $this->saveLesson($lesson->course, $lesson, $validated);

        return ApiResponse::success($lesson->fresh(), 'Lesson reordered successfully.');
    }

    private function authorizeCourseManage(Course $course): void
    {
        abort_unless(Learning::manages($course), 403, 'You can only manage your own courses.');
    }

    private function youtubeId(string $url): string
    {
        $parts = parse_url($url);
        $host = strtolower($parts['host'] ?? '');
        $path = $parts['path'] ?? '';
        $id = null;
        if ($host === 'youtu.be') {
            $id = substr($path, 1);
        } elseif (in_array($host, ['youtube.com', 'www.youtube.com', 'm.youtube.com', 'music.youtube.com'], true)) {
            if ($path === '/watch') {
                parse_str($parts['query'] ?? '', $query);
                $id = $query['v'] ?? null;
            } elseif (preg_match('~^/(?:embed|shorts|live)/([^/]+)$~D', $path, $matches)) {
                $id = $matches[1];
            }
        }
        if (isset($parts['user']) || isset($parts['port']) || ! is_string($id) || ! preg_match('/^[a-zA-Z0-9_-]{11}$/D', $id)) {
            throw \Illuminate\Validation\ValidationException::withMessages([
                'youtube_url' => 'Enter a valid HTTPS YouTube video link.',
            ]);
        }

        return $id;
    }

    private function saveLesson(Course $course, Lesson $lesson, array $fields): Lesson
    {
        if (isset($fields['practice_instrument'])) {
            $fields['practice_piano'] = $fields['practice_instrument'] === 'piano';
        } elseif (isset($fields['practice_piano'])) {
            $fields['practice_instrument'] = $fields['practice_piano'] ? 'piano' : 'none';
        }
        if (array_key_exists('youtube_url', $fields)) {
            $fields['youtube_id'] = $fields['youtube_url'] ? $this->youtubeId($fields['youtube_url']) : null;
            $fields['video_url'] = $fields['youtube_id'] ? 'https://www.youtube.com/watch?v='.$fields['youtube_id'] : null;
            unset($fields['youtube_url']);
        } elseif (array_key_exists('video_url', $fields)) {
            $fields['youtube_id'] = $this->videoIdentifier($fields['video_url']);
        }
        // The instructor dashboard publishes video lessons. The lesson editor also supports text and uploaded media.
        if (($fields['status'] ?? null) === 'published' && ! isset($fields['content_type'])) {
            $video = array_key_exists('video_url', $fields) ? $fields['video_url'] : ($lesson->video_url ?? $lesson->youtube_id);
            abort_if(blank($video) && ! $lesson->materials()->where('material_type', 'video')->exists(), 422, 'Add a video before marking this lesson ready.');
        }

        return DB::transaction(function () use ($course, $lesson, $fields) {
            Course::lockForUpdate()->findOrFail($course->id);
            if ($lesson->exists) {
                $lesson->refresh();
            }
            // Swap occupied slots on edit. Insertions shift the following lessons.
            if (isset($fields['order'])) {
                $target = $course->lessons()->where('order', $fields['order'])->first();
                if ($target && ! $target->is($lesson)) {
                    if ($lesson->exists) {
                        $target->update(['order' => $lesson->order]);
                    } else {
                        $course->lessons()->where('order', '>=', $fields['order'])->increment('order');
                    }
                }
            }
            $lesson->fill($fields);
            $course->lessons()->save($lesson);

            return $lesson->refresh();
        });
    }

    private function videoIdentifier(?string $url): ?string
    {
        if (! $url) {
            return null;
        }
        try {
            return $this->youtubeId($url);
        } catch (\Illuminate\Validation\ValidationException) {
            return null;
        }
    }

    private function localizeLesson(Lesson $lesson): Lesson
    {
        $lesson->youtube_id ??= $this->videoIdentifier($lesson->video_url);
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
