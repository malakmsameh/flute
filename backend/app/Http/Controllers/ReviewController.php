<?php

namespace App\Http\Controllers;

use App\Models\Course;
use App\Models\Enrollment;
use App\Models\InstructorReview;
use App\Models\Review;
use App\Support\AccountContext;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ReviewController extends Controller
{
    public function courseIndex(Course $course): JsonResponse
    {
        $reviews = Review::with('enrollment.user:id,name,profile_image')->whereHas('enrollment', fn ($q) => $q->where('course_id', $course->id))->latest()->paginate(15);

        return ApiResponse::paginated($reviews);
    }

    public function courseStore(Request $request, Course $course): JsonResponse
    {
        $student = AccountContext::account();
        abort_unless(AccountContext::type() === 'student', 403, 'Only students can create course reviews.');
        $validated = $request->validate([
            'rating' => ['required', 'integer', 'between:1,5'],
            'comment' => ['nullable', 'string', 'max:2000'],
        ]);
        $enrollment = Enrollment::where('user_id', $student->id)->where('course_id', $course->id)->whereIn('status', ['active', 'completed'])->first();
        abort_unless($enrollment, 403, 'The student must have an eligible enrollment.');
        abort_if($enrollment->review()->exists(), 422, 'A course review already exists for this enrollment.');
        $review = $enrollment->review()->create($validated);

        return ApiResponse::success($review, 'Course review created successfully.', 201);
    }

    public function courseUpdate(Request $request, Review $review): JsonResponse
    {
        $student = AccountContext::account();
        abort_unless(AccountContext::type() === 'admin' || (AccountContext::type() === 'student' && $student->id === $review->enrollment->user_id), 403, 'You cannot modify this review.');
        $validated = $request->validate(['rating' => ['sometimes', 'integer', 'between:1,5'], 'comment' => ['nullable', 'string', 'max:2000']]);
        $review->update($validated);

        return ApiResponse::success($review->fresh(), 'Course review updated successfully.');
    }

    public function courseDestroy(Review $review): JsonResponse
    {
        $student = AccountContext::account();
        abort_unless(AccountContext::type() === 'admin' || (AccountContext::type() === 'student' && $student->id === $review->enrollment->user_id), 403, 'You cannot delete this review.');
        $review->delete();

        return ApiResponse::success(null, 'Course review deleted successfully.');
    }

    public function instructorIndex(Course $course): JsonResponse
    {
        $reviews = InstructorReview::with('enrollment.user:id,name,profile_image')->whereHas('enrollment', fn ($q) => $q->whereHas('course', fn ($c) => $c->where('instructor_id', $course->instructor_id)))->latest()->paginate(15);

        return ApiResponse::paginated($reviews);
    }

    public function instructorStore(Request $request, Course $course): JsonResponse
    {
        $student = AccountContext::account();
        abort_unless(AccountContext::type() === 'student', 403, 'Only students can create instructor reviews.');
        $validated = $request->validate(['rating' => ['required', 'integer', 'between:1,5'], 'comment' => ['nullable', 'string', 'max:2000']]);
        $enrollment = Enrollment::where('user_id', $student->id)->where('course_id', $course->id)->whereIn('status', ['active', 'completed'])->first();
        abort_unless($enrollment, 403, 'The student must have an eligible enrollment.');
        abort_if($enrollment->instructorReview()->exists(), 422, 'An instructor review already exists for this enrollment.');
        $review = $enrollment->instructorReview()->create($validated);

        return ApiResponse::success($review, 'Instructor review created successfully.', 201);
    }

    public function instructorUpdate(Request $request, InstructorReview $review): JsonResponse
    {
        $student = AccountContext::account();
        abort_unless(AccountContext::type() === 'admin' || (AccountContext::type() === 'student' && $student->id === $review->enrollment->user_id), 403, 'You cannot modify this review.');
        $validated = $request->validate(['rating' => ['sometimes', 'integer', 'between:1,5'], 'comment' => ['nullable', 'string', 'max:2000']]);
        $review->update($validated);

        return ApiResponse::success($review->fresh(), 'Instructor review updated successfully.');
    }

    public function instructorDestroy(InstructorReview $review): JsonResponse
    {
        $student = AccountContext::account();
        abort_unless(AccountContext::type() === 'admin' || (AccountContext::type() === 'student' && $student->id === $review->enrollment->user_id), 403, 'You cannot delete this review.');
        $review->delete();

        return ApiResponse::success(null, 'Instructor review deleted successfully.');
    }
}
