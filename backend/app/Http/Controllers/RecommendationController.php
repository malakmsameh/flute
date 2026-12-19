<?php

namespace App\Http\Controllers;

use App\Models\Category;
use App\Models\Course;
use App\Models\User;
use App\Support\AccountContext;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class RecommendationController extends Controller
{
    public function preferences(): JsonResponse
    {
        $student = $this->student();

        return ApiResponse::success($student->preferredCategories()->orderBy('name_en')->get());
    }

    public function updatePreferences(Request $request): JsonResponse
    {
        $student = $this->student();
        $validated = $request->validate([
            'category_ids' => ['required', 'array', 'max:10'],
            'category_ids.*' => ['required', 'integer', 'distinct', 'exists:categories,id'],
        ]);
        $categories = Category::query()->whereIn('id', $validated['category_ids'])
            ->where('status', 'active')->where('category_type', 'instrument')->pluck('id');
        abort_if($categories->count() !== count($validated['category_ids']), 422, 'Preferences must contain active instrument categories only.');
        $student->preferredCategories()->sync($categories);

        return ApiResponse::success($student->preferredCategories()->orderBy('name_en')->get(), 'Instrument preferences saved.');
    }

    public function index(Request $request): JsonResponse
    {
        $student = $this->student();
        $preferredIds = $student->preferredCategories()->pluck('categories.id');
        $enrolledIds = $student->enrollments()->pluck('course_id');
        $query = Course::query()->where('status', 'published')->whereNotIn('id', $enrolledIds)
            ->whereNotNull('title_ar')->where('title_ar', '!=', '')
            ->whereNotNull('description_ar')->where('description_ar', '!=', '')
            ->with(['instructor:id,name,profile_image', 'category:id,name,name_ar,name_en,slug,category_type'])
            ->withCount(['lessons', 'enrollments as popularity_count' => fn ($enrollments) => $enrollments->whereIn('status', ['active', 'completed'])])
            ->withAvg('reviews', 'rating');

        if ($preferredIds->isNotEmpty()) {
            $query->orderByRaw('CASE WHEN category_id IN ('.implode(',', $preferredIds->map(fn ($id) => (int) $id)->all()).') THEN 0 ELSE 1 END')
                ->orderByDesc('popularity_count')->orderByDesc('created_at')->orderBy('id');
        } else {
            $query->orderByDesc('popularity_count')->orderByDesc('created_at')->orderBy('id');
        }

        $paginator = $query->paginate(min(max($request->integer('per_page', 12), 1), 100));
        $paginator->getCollection()->transform(function (Course $course) {
            $course->setAttribute('title', $course->localizedTitle());
            $course->setAttribute('description', $course->localizedDescription());

            return $course;
        });

        return ApiResponse::paginated($paginator);
    }

    private function student(): User
    {
        $student = AccountContext::account();
        abort_unless($student instanceof User, 403, 'Student account required.');

        return $student;
    }
}
