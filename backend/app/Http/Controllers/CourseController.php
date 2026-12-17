<?php

namespace App\Http\Controllers;

use App\Models\Course;
use App\Models\Instructor;
use App\Support\AccountContext;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CourseController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = Course::query()->with(['instructor:id,name,profile_image', 'category:id,name,slug'])->withCount('lessons');
        $account = AccountContext::account();

        if ($search = $request->string('search')->toString()) {
            $query->where('title', 'like', "%{$search}%");
        }
        if ($category = $request->integer('category_id')) {
            $query->where('category_id', $category);
        }
        if ($instructor = $request->integer('instructor_id')) {
            $query->where('instructor_id', $instructor);
        }
        if ($level = $request->string('level')->toString()) {
            $query->where('level', $level);
        }
        if ($request->has('min_price')) {
            $query->where('price', '>=', $request->float('min_price'));
        }
        if ($request->has('max_price')) {
            $query->where('price', '<=', $request->float('max_price'));
        }

        if ($request->filled('status')) {
            $query->where('status', $request->string('status')->toString());
        }

        $accountType = AccountContext::type();
        if ($accountType === 'instructor') {
            abort_unless($account->approval_status === 'approved' && $account->status === 'active', 403, 'Instructor account must be approved and active.');
            $query->where('instructor_id', $account->id);
        } elseif ($accountType === null || $accountType === 'student') {
            $query->where('status', 'published');
        }

        $sort = $request->string('sort', 'date')->toString();
        $direction = $request->string('direction', 'desc')->toString() === 'asc' ? 'asc' : 'desc';
        if ($sort === 'price') {
            $query->orderBy('price', $direction);
        } elseif ($sort === 'title') {
            $query->orderBy('title', $direction);
        } elseif ($sort === 'popularity') {
            $query->withCount('enrollments')->orderBy('enrollments_count', $direction);
        } else {
            $query->orderBy('created_at', $direction);
        }

        return ApiResponse::paginated($query->paginate((int) $request->integer('per_page', 15)));
    }

    public function store(Request $request): JsonResponse
    {
        $instructor = AccountContext::account();
        abort_unless($instructor instanceof Instructor, 403, 'Only instructors can create courses.');
        abort_unless($instructor->approval_status === 'approved' && $instructor->status === 'active', 403, 'Instructor account must be approved and active.');

        $validated = $request->validate([
            'category_id' => ['required', 'integer', 'exists:categories,id'],
            'title' => ['required', 'string', 'max:255'],
            'description' => ['required', 'string'],
            'thumbnail' => ['nullable', 'string', 'max:2048'],
            'price' => ['required', 'numeric', 'min:0'],
            'currency' => ['required', 'string', 'size:3'],
            'level' => ['required', 'in:beginner,intermediate,advanced'],
            'status' => ['sometimes', 'in:draft,published,archived'],
        ]);
        $validated['instructor_id'] = $instructor->id;
        $course = Course::create($validated);

        return ApiResponse::success($course->load(['instructor:id,name', 'category:id,name']), 'Course created successfully.', 201);
    }

    public function show(Course $course): JsonResponse
    {
        $account = AccountContext::account();
        abort_if($course->status !== 'published' && ! ($account && (AccountContext::type() === 'admin' || (AccountContext::type() === 'instructor' && $account->id === $course->instructor_id))), 404, 'Resource not found.');

        return ApiResponse::success($course->load(['instructor:id,name,profile_image,bio', 'category:id,name,slug'])->loadCount('lessons'));
    }

    public function update(Request $request, Course $course): JsonResponse
    {
        $account = AccountContext::account();
        abort_unless(AccountContext::type() === 'admin' || (AccountContext::type() === 'instructor' && $account->id === $course->instructor_id), 403, 'You can only manage your own courses.');
        $validated = $request->validate([
            'category_id' => ['sometimes', 'integer', 'exists:categories,id'],
            'title' => ['sometimes', 'string', 'max:255'],
            'description' => ['sometimes', 'string'],
            'thumbnail' => ['nullable', 'string', 'max:2048'],
            'price' => ['sometimes', 'numeric', 'min:0'],
            'currency' => ['sometimes', 'string', 'size:3'],
            'level' => ['sometimes', 'in:beginner,intermediate,advanced'],
            'status' => ['sometimes', 'in:draft,published,archived,rejected'],
        ]);
        if (($validated['status'] ?? null) === 'rejected') {
            abort_unless(AccountContext::type() === 'admin', 403, 'Only administrators can reject courses.');
        }
        if (($validated['status'] ?? null) === 'published' && AccountContext::type() === 'instructor') {
            abort_unless($account->approval_status === 'approved' && $account->status === 'active', 403, 'Instructor account must be approved and active.');
        }
        $course->update($validated);

        return ApiResponse::success($course->fresh(['instructor:id,name', 'category:id,name']), 'Course updated successfully.');
    }

    public function destroy(Course $course): JsonResponse
    {
        $account = AccountContext::account();
        abort_unless(AccountContext::type() === 'admin' || (AccountContext::type() === 'instructor' && $account->id === $course->instructor_id), 403, 'You can only manage your own courses.');
        abort_if($course->enrollments()->exists(), 409, 'Published courses with enrollments must be archived instead of deleted.');
        $course->delete();

        return ApiResponse::success(null, 'Course deleted successfully.');
    }

    public function publish(Course $course): JsonResponse
    {
        $account = AccountContext::account();
        abort_unless(AccountContext::type() === 'admin' || (AccountContext::type() === 'instructor' && $account->id === $course->instructor_id), 403, 'You can only manage your own courses.');
        if (AccountContext::type() === 'instructor') {
            abort_unless($account->approval_status === 'approved' && $account->status === 'active', 403, 'Instructor account must be approved and active.');
        }
        $course->update(['status' => 'published']);

        return ApiResponse::success($course->fresh(), 'Course published successfully.');
    }

    public function unpublish(Course $course): JsonResponse
    {
        $account = AccountContext::account();
        abort_unless(AccountContext::type() === 'admin' || (AccountContext::type() === 'instructor' && $account->id === $course->instructor_id), 403, 'You can only manage your own courses.');
        $course->update(['status' => 'draft']);

        return ApiResponse::success($course->fresh(), 'Course unpublished successfully.');
    }
}
