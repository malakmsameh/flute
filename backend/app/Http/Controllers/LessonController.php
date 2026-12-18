<?php

namespace App\Http\Controllers;

use App\Models\Course;
use App\Support\Learning;
use Illuminate\Support\Facades\DB;
use App\Models\Lesson;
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
        if ($request->filled('status')) {
            $query->where('status', $request->string('status')->toString());
        }

        return ApiResponse::paginated($query->paginate((int) $request->integer('per_page', 15)));
    }

    public function store(Request $request, Course $course): JsonResponse
    {
        $this->authorizeCourseManage($course);
        $validated = $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'youtube_url' => ['nullable', 'string', 'max:2048', 'url:https'],
            'group_notes' => ['sometimes', 'nullable', 'array:kids,teen,adult'],
            'group_notes.*' => ['nullable', 'string', 'max:10000'],
            'practice_instrument' => ['sometimes', 'in:none,piano,guitar,drums'],
            'practice_piano' => ['sometimes', 'boolean'],
            'content_type' => ['sometimes', 'in:text,video,piano'],
            'piano_octave' => ['sometimes', 'integer', 'between:1,6'],
            'description' => ['nullable', 'string'],
            'content' => ['nullable', 'string'],
            'order' => ['required', 'integer', 'min:1', 'max:2147483647'],
            'duration' => ['sometimes', 'integer', 'min:0'],
            'learning_objectives' => ['nullable', 'array'],
            'status' => ['sometimes', 'in:draft,published,archived'],
        ]);
        $lesson = $this->saveLesson($course, new Lesson, $validated);

        return ApiResponse::success($lesson, 'Lesson created successfully.', 201);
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

        return ApiResponse::success($lesson);
    }

    public function learning(Course $course): JsonResponse
    {
        return ApiResponse::success(Learning::overview($course));
    }

    public function update(Request $request, Lesson $lesson): JsonResponse
    {
        $this->authorizeCourseManage($lesson->course);
        $validated = $request->validate([
            'title' => ['sometimes', 'string', 'max:255'],
            'youtube_url' => ['nullable', 'string', 'max:2048', 'url:https'],
            'group_notes' => ['sometimes', 'nullable', 'array:kids,teen,adult'],
            'group_notes.*' => ['nullable', 'string', 'max:10000'],
            'practice_instrument' => ['sometimes', 'in:none,piano,guitar,drums'],
            'practice_piano' => ['sometimes', 'boolean'],
            'content_type' => ['sometimes', 'in:text,video,piano'],
            'piano_octave' => ['sometimes', 'integer', 'between:1,6'],
            'description' => ['nullable', 'string'],
            'content' => ['nullable', 'string'],
            'order' => ['sometimes', 'integer', 'min:1', 'max:2147483647'],
            'duration' => ['sometimes', 'integer', 'min:0'],
            'learning_objectives' => ['nullable', 'array'],
            'status' => ['sometimes', 'in:draft,published,archived'],
        ]);
        $this->saveLesson($lesson->course, $lesson, $validated);

        return ApiResponse::success($lesson->fresh(), 'Lesson updated successfully.');
    }

    public function destroy(Lesson $lesson): JsonResponse
    {
        $this->authorizeCourseManage($lesson->course);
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
            unset($fields['youtube_url']);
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
}
