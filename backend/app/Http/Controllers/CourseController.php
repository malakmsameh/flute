<?php

namespace App\Http\Controllers;

use App\Models\Category;
use App\Models\Course;
use App\Models\Instructor;
use App\Support\AccountContext;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class CourseController extends Controller
{
    private const STATUSES = ['draft', 'pending_review', 'published', 'archived', 'rejected'];

    public function index(Request $request): JsonResponse
    {
        $filters = $request->validate([
            'search' => ['sometimes', 'string', 'max:200'],
            'category_id' => ['sometimes', 'integer', 'min:1', 'exists:categories,id', 'prohibits:category_ids'],
            'category_ids' => ['sometimes', 'array', 'min:1', 'prohibits:category_id'],
            'category_ids.*' => ['integer', 'distinct', 'exists:categories,id'],
            'category_type' => ['sometimes', 'in:instrument,subject'],
            'instructor_id' => ['sometimes', 'integer', 'min:1'],
            'level' => ['sometimes', 'in:beginner,intermediate,advanced'],
            'min_price' => ['sometimes', 'numeric', 'min:0'],
            'max_price' => ['sometimes', 'numeric', 'min:0'],
            'currency' => ['sometimes', 'string', 'size:3'],
            'status' => ['sometimes', 'in:'.implode(',', self::STATUSES)],
            'featured' => ['sometimes', 'boolean'],
            'public_only' => ['sometimes', 'boolean'],
            'sort' => ['sometimes', 'in:date,price,title,popularity,featured'],
            'direction' => ['sometimes', 'in:asc,desc'],
            'per_page' => ['sometimes', 'integer', 'min:1', 'max:100'],
        ]);

        $query = Course::query()
            ->with(['instructor:id,name,profile_image', 'category:id,name,name_ar,name_en,slug,category_type'])
            ->withCount('lessons')
            ->withCount('enrollments')
            ->withAvg('reviews', 'rating');
        $account = AccountContext::account();
        $accountType = AccountContext::type();

        if (! empty($filters['search'])) {
            $term = $filters['search'];
            $query->where(function ($builder) use ($term) {
                $builder->where('title', 'like', "%{$term}%")
                    ->orWhere('title_ar', 'like', "%{$term}%")
                    ->orWhere('title_en', 'like', "%{$term}%")
                    ->orWhere('description', 'like', "%{$term}%")
                    ->orWhere('description_ar', 'like', "%{$term}%")
                    ->orWhere('description_en', 'like', "%{$term}%")
                    ->orWhereHas('instructor', fn ($instructor) => $instructor->where('name', 'like', "%{$term}%"))
                    ->orWhereHas('category', fn ($category) => $category
                        ->where('name', 'like', "%{$term}%")
                        ->orWhere('name_ar', 'like', "%{$term}%")
                        ->orWhere('name_en', 'like', "%{$term}%"));
            });
        }

        if (isset($filters['category_ids'])) {
            $query->whereIn('category_id', $filters['category_ids']);
        } elseif (isset($filters['category_id'])) {
            $query->where('category_id', $filters['category_id']);
        }
        if (isset($filters['category_type'])) {
            $query->whereHas('category', fn ($category) => $category->where('category_type', $filters['category_type']));
        }
        if (isset($filters['instructor_id'])) {
            $query->where('instructor_id', $filters['instructor_id']);
        }
        if (isset($filters['level'])) {
            $query->where('level', $filters['level']);
        }
        if (isset($filters['min_price'])) {
            $query->where('price', '>=', $filters['min_price']);
        }
        if (isset($filters['max_price'])) {
            $query->where('price', '<=', $filters['max_price']);
        }
        if (isset($filters['currency'])) {
            $query->where('currency', strtoupper($filters['currency']));
        }
        if (isset($filters['featured'])) {
            $query->where('is_featured', $filters['featured']);
        }

        if ($filters['public_only'] ?? false) {
            $query->where('status', 'published');
        } elseif ($accountType === 'instructor') {
            abort_unless($account->approval_status === 'approved' && $account->status === 'active', 403, 'Instructor account must be approved and active.');
            $query->where('instructor_id', $account->id);
            if (isset($filters['status'])) {
                $query->where('status', $filters['status']);
            }
        } elseif ($accountType === 'admin') {
            if (isset($filters['status'])) {
                $query->where('status', $filters['status']);
            }
        } else {
            $query->where('status', 'published');
        }

        if (($filters['public_only'] ?? false) || in_array($accountType, [null, 'student'], true)) {
            $query->whereNotNull('title_ar')->where('title_ar', '!=', '')
                ->whereNotNull('description_ar')->where('description_ar', '!=', '');
        }

        $direction = $filters['direction'] ?? 'desc';
        match ($filters['sort'] ?? 'date') {
            'price' => $query->orderBy('price', $direction)->orderBy('id', $direction),
            'title' => $query->orderBy('title', $direction)->orderBy('id', $direction),
            'popularity' => $query->withCount([
                'enrollments as popularity_count' => fn ($enrollments) => $enrollments->whereIn('status', ['active', 'completed']),
            ])->orderBy('popularity_count', $direction)->orderBy('id', $direction),
            'featured' => $query->orderByDesc('is_featured')->orderByDesc('created_at')->orderByDesc('id'),
            default => $query->orderBy('created_at', $direction)->orderBy('id', $direction),
        };

        $paginator = $query->paginate($filters['per_page'] ?? 10);
        $paginator->getCollection()->transform(fn (Course $course) => $this->localizeCourse($course));

        return ApiResponse::paginated($paginator);
    }

    public function featured(Request $request): JsonResponse
    {
        $request->merge(['featured' => true, 'sort' => 'featured', 'public_only' => true]);

        return $this->index($request);
    }

    public function popular(Request $request): JsonResponse
    {
        $request->merge(['sort' => 'popularity', 'public_only' => true]);

        return $this->index($request);
    }

    public function store(Request $request): JsonResponse
    {
        $instructor = AccountContext::account();
        abort_unless($instructor instanceof Instructor, 403, 'Only instructors can create courses.');
        abort_unless($instructor->approval_status === 'approved' && $instructor->status === 'active', 403, 'Instructor account must be approved and active.');

        $validated = $request->validate([
            'category_id' => ['required', 'integer', 'exists:categories,id'],
            'title' => ['required', 'string', 'max:255', 'regex:/\p{Arabic}/u'],
            'description' => ['required', 'string', 'max:20000', 'regex:/\p{Arabic}/u'],
            'thumbnail' => ['nullable', 'url', 'max:2048'],
            'price' => ['required', 'numeric', 'min:0'],
            'currency' => ['required', 'string', 'size:3'],
            'level' => ['required', 'in:beginner,intermediate,advanced'],
            'content_locale' => ['sometimes', 'in:ar'],
            'status' => ['prohibited'],
        ]);
        $category = Category::query()->whereKey($validated['category_id'])->where('status', 'active')->first();
        abort_if($category === null, 422, 'Choose an active course category.');

        $sourceLocale = $validated['content_locale'] ?? app()->getLocale();
        unset($validated['content_locale']);
        $course = Course::create([
            ...$validated,
            'source_locale' => $sourceLocale,
            'title_'.$sourceLocale => $validated['title'],
            'description_'.$sourceLocale => $validated['description'],
            'instructor_id' => $instructor->id,
            'status' => 'draft',
        ]);

        return ApiResponse::success($this->localizeCourse($course->load(['instructor:id,name', 'category'])), 'Course created successfully.', 201);
    }

    public function show(Course $course): JsonResponse
    {
        $account = AccountContext::account();
        $ownerOrAdmin = $account && (AccountContext::type() === 'admin'
            || (AccountContext::type() === 'instructor' && $account->id === $course->instructor_id));
        abort_if($course->status !== 'published' && ! $ownerOrAdmin, 404, 'Resource not found.');
        $hasArabicCourseCopy = filled($course->title_ar) && filled($course->description_ar)
            && preg_match('/\p{Arabic}/u', $course->title_ar)
            && preg_match('/\p{Arabic}/u', $course->description_ar);
        abort_if(! $ownerOrAdmin && ! $hasArabicCourseCopy, 404, 'Resource not found.');

        $course->load(['instructor:id,name,profile_image,bio', 'category'])
            ->loadCount('lessons')
            ->loadAvg('reviews', 'rating');
        $course->setRelation('lessons', $course->lessons()
            ->select(['id', 'course_id', 'title', 'title_ar', 'title_en', 'source_locale', 'translation_status', 'order', 'duration', 'status'])
            ->when(! $ownerOrAdmin, fn ($lessons) => $lessons->where('status', 'published'))
            ->orderBy('order')->get()
            ->map(fn ($lesson) => tap($lesson, fn ($item) => $item->setAttribute('title', $item->localizedTitle()))));

        return ApiResponse::success($this->localizeCourse($course));
    }

    public function update(Request $request, Course $course): JsonResponse
    {
        $account = AccountContext::account();
        $isAdmin = AccountContext::type() === 'admin';
        $isOwner = AccountContext::type() === 'instructor' && $account->id === $course->instructor_id;
        abort_unless($isAdmin || $isOwner, 403, 'You can only manage your own courses.');
        abort_if($isOwner && $course->status === 'pending_review', 409, 'A course in review cannot be edited.');
        abort_if($isOwner && $course->status === 'published', 409, 'Unpublish the course before editing it.');

        $validated = $request->validate([
            'category_id' => ['sometimes', 'integer', 'exists:categories,id'],
            'title' => ['sometimes', 'required', 'string', 'max:255', 'regex:/\p{Arabic}/u'],
            'description' => ['sometimes', 'required', 'string', 'max:20000', 'regex:/\p{Arabic}/u'],
            'title_ar' => ['sometimes', 'nullable', 'string', 'max:255'],
            'title_en' => ['sometimes', 'nullable', 'string', 'max:255'],
            'description_ar' => ['sometimes', 'nullable', 'string', 'max:20000'],
            'description_en' => ['sometimes', 'nullable', 'string', 'max:20000'],
            'content_locale' => ['sometimes', 'in:ar'],
            'translation_status' => ['sometimes', 'in:not_requested,pending_review,approved,rejected'],
            'price' => ['sometimes', 'numeric', 'min:0'],
            'currency' => ['sometimes', 'string', 'size:3'],
            'level' => ['sometimes', 'in:beginner,intermediate,advanced'],
            'is_featured' => [$isAdmin ? 'sometimes' : 'prohibited', 'boolean'],
            'status' => ['prohibited'],
        ]);

        if (isset($validated['category_id'])) {
            abort_if(! Category::query()->whereKey($validated['category_id'])->where('status', 'active')->exists(), 422, 'Choose an active course category.');
        }
        $contentLocale = $validated['content_locale'] ?? $course->source_locale;
        unset($validated['content_locale']);
        $sourceChanged = $contentLocale === $course->source_locale
            && ((isset($validated['title']) && $validated['title'] !== $course->title)
                || (isset($validated['description']) && $validated['description'] !== $course->description));
        if (isset($validated['title'])) {
            $validated['title_'.$contentLocale] = $validated['title'];
            if ($contentLocale !== $course->source_locale) {
                unset($validated['title']);
            }
        }
        if (isset($validated['description'])) {
            $validated['description_'.$contentLocale] = $validated['description'];
            if ($contentLocale !== $course->source_locale) {
                unset($validated['description']);
            }
        }
        if ($sourceChanged && ! isset($validated['translation_status'])) {
            $validated['translation_status'] = 'not_requested';
        }
        if (($validated['translation_status'] ?? null) === 'approved') {
            $translated = array_merge($course->getAttributes(), $validated);
            foreach (['title_ar', 'title_en', 'description_ar', 'description_en'] as $field) {
                abort_if(blank($translated[$field] ?? null), 422, 'Approve a translation only after both course titles and descriptions are available.');
            }
        }
        if (! $isAdmin && in_array($course->status, ['rejected'], true)) {
            $validated['status'] = 'draft';
            $validated['admin_feedback'] = null;
            $validated['submitted_at'] = null;
        }
        $course->update($validated);

        return ApiResponse::success($this->localizeCourse($course->fresh(['instructor:id,name', 'category'])), 'Course updated successfully.');
    }

    public function submit(Course $course): JsonResponse
    {
        $instructor = AccountContext::account();
        abort_unless($instructor instanceof Instructor && $instructor->id === $course->instructor_id, 403, 'You can only submit your own courses.');
        abort_unless($instructor->approval_status === 'approved' && $instructor->status === 'active', 403, 'Instructor account must be approved and active.');
        abort_unless(in_array($course->status, ['draft', 'rejected'], true), 409, 'Only draft or rejected courses can be submitted for review.');
        abort_unless($course->lessons()->where('status', 'published')->exists(), 422, 'Mark at least one lesson ready before submitting this course.');

        $course->update([
            'status' => 'pending_review',
            'submitted_at' => now(),
            'reviewed_at' => null,
            'reviewed_by_admin_id' => null,
            'admin_feedback' => null,
        ]);

        return ApiResponse::success($this->localizeCourse($course->fresh()), 'Course submitted for review.');
    }

    public function review(Request $request, Course $course): JsonResponse
    {
        abort_unless(AccountContext::type() === 'admin', 403, 'Only administrators can review courses.');
        abort_unless($course->status === 'pending_review', 409, 'Only courses awaiting review can be reviewed.');
        $validated = $request->validate([
            'decision' => ['required', 'in:approve,reject'],
            'feedback' => ['required_if:decision,reject', 'nullable', 'string', 'max:2000'],
        ]);
        if ($validated['decision'] === 'approve') {
            abort_unless($course->lessons()->where('status', 'published')->exists(), 422, 'Mark at least one lesson ready before publishing this course.');
        }
        $admin = AccountContext::account();

        $course->update([
            'status' => $validated['decision'] === 'approve' ? 'published' : 'rejected',
            'reviewed_at' => now(),
            'reviewed_by_admin_id' => $admin->id,
            'admin_feedback' => $validated['feedback'] ?? null,
        ]);

        return ApiResponse::success($this->localizeCourse($course->fresh()), 'Course review saved.');
    }

    public function destroy(Course $course): JsonResponse
    {
        $account = AccountContext::account();
        abort_unless(AccountContext::type() === 'admin' || (AccountContext::type() === 'instructor' && $account->id === $course->instructor_id), 403, 'You can only manage your own courses.');
        abort_if($course->enrollments()->exists(), 409, 'Courses with enrollment history must be archived instead of deleted.');
        $course->delete();

        return ApiResponse::success(null, 'Course deleted successfully.');
    }

    public function publish(Course $course): JsonResponse
    {
        abort_unless(AccountContext::type() === 'admin', 403, 'Only administrators can approve and publish courses.');
        abort_unless($course->status === 'pending_review', 409, 'Only courses awaiting review can be published.');
        abort_unless($course->lessons()->where('status', 'published')->exists(), 422, 'Mark at least one lesson ready before publishing this course.');
        $course->update([
            'status' => 'published',
            'reviewed_at' => now(),
            'reviewed_by_admin_id' => AccountContext::account()->id,
            'admin_feedback' => null,
        ]);

        return ApiResponse::success($this->localizeCourse($course->fresh()), 'Course approved and published.');
    }

    public function unpublish(Course $course): JsonResponse
    {
        $account = AccountContext::account();
        abort_unless(AccountContext::type() === 'admin' || (AccountContext::type() === 'instructor' && $account->id === $course->instructor_id), 403, 'You can only manage your own courses.');
        abort_unless($course->status === 'published', 409, 'Only published courses can be unpublished.');
        $course->update(['status' => 'draft']);

        return ApiResponse::success($this->localizeCourse($course->fresh()), 'Course unpublished successfully.');
    }

    public function archive(Course $course): JsonResponse
    {
        $account = AccountContext::account();
        abort_unless(AccountContext::type() === 'admin' || (AccountContext::type() === 'instructor' && $account->id === $course->instructor_id), 403, 'You can only manage your own courses.');
        abort_if($course->status === 'pending_review', 409, 'Withdraw the course from review before archiving it.');
        $course->update(['status' => 'archived']);

        return ApiResponse::success($this->localizeCourse($course->fresh()), 'Course archived successfully.');
    }

    public function uploadThumbnail(Request $request, Course $course): JsonResponse
    {
        $account = AccountContext::account();
        abort_unless(AccountContext::type() === 'admin' || (AccountContext::type() === 'instructor' && $account->id === $course->instructor_id), 403, 'You can only manage your own courses.');
        $validated = $request->validate([
            'thumbnail' => ['required', 'image', 'mimes:jpg,jpeg,png,webp', 'max:5120'],
        ]);

        if ($course->thumbnail && str_starts_with($course->thumbnail, 'course-thumbnails/')) {
            Storage::disk('public')->delete($course->thumbnail);
        }
        $path = $validated['thumbnail']->store('course-thumbnails/'.$course->id, 'public');
        $course->update(['thumbnail' => $path]);

        return ApiResponse::success([
            'path' => $path,
            'url' => Storage::disk('public')->url($path),
        ], 'Course thumbnail uploaded successfully.', 201);
    }

    private function localizeCourse(Course $course): Course
    {
        $course->setAttribute('title', $course->localizedTitle());
        $course->setAttribute('description', $course->localizedDescription());
        if ($course->relationLoaded('category') && $course->category) {
            $course->category->setAttribute('name', $course->category->localizedName());
            $course->category->setAttribute('description', $course->category->localizedDescription());
        }
        if ($course->thumbnail && str_starts_with($course->thumbnail, 'course-thumbnails/')) {
            $course->setAttribute('thumbnail', Storage::disk('public')->url($course->thumbnail));
        }

        return $course;
    }
}
