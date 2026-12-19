<?php

namespace App\Http\Controllers;

use App\Models\Course;
use App\Models\Admin;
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
        $reviews = Review::query()
            ->with('enrollment.user:id,name,profile_image')
            ->where('is_hidden', false)
            ->whereHas('enrollment', fn ($q) => $q->where('course_id', $course->id))
            ->latest()
            ->paginate(15);

        return ApiResponse::paginated($reviews);
    }

    public function courseMine(Course $course): JsonResponse
    {
        $student = AccountContext::requireAccount();
        abort_unless(AccountContext::type() === 'student', 403, 'Only students can view their own course review.');
        $enrollment = Enrollment::query()
            ->where('user_id', $student->id)
            ->where('course_id', $course->id)
            ->whereIn('status', ['active', 'completed'])
            ->with('review')
            ->first();

        return ApiResponse::success($enrollment?->review);
    }

    public function reported(Request $request): JsonResponse
    {
        $admin = AccountContext::account();
        abort_unless(AccountContext::type() === 'admin' && $admin instanceof Admin, 403, 'Only administrators can review reported content.');
        abort_unless($admin->status === 'active', 403, 'Administrator account must be active.');
        $filters = $request->validate([
            'per_page' => ['sometimes', 'integer', 'min:1', 'max:100'],
            'search' => ['sometimes', 'string', 'max:200'],
        ]);
        $reports = Review::query()
            ->with([
                'enrollment.user:id,name,email',
                'enrollment.course:id,title,instructor_id',
                'enrollment.course.instructor:id,name',
            ])
            ->where('report_status', 'pending')
            ->when($filters['search'] ?? null, function ($query, string $term) {
                $query->where(function ($matches) use ($term) {
                    $matches->where('comment', 'like', "%{$term}%")
                        ->orWhere('report_reason', 'like', "%{$term}%")
                        ->orWhereHas('enrollment.course', fn ($course) => $course->where('title', 'like', "%{$term}%"))
                        ->orWhereHas('enrollment.user', fn ($user) => $user->where('name', 'like', "%{$term}%")
                            ->orWhere('email', 'like', "%{$term}%"));
                });
            })
            ->latest('reported_at')
            ->paginate($filters['per_page'] ?? 15);

        return ApiResponse::paginated($reports);
    }

    public function report(Request $request, Review $review): JsonResponse
    {
        $account = AccountContext::requireAccount();
        $accountType = AccountContext::type();
        abort_unless(in_array($accountType, ['student', 'instructor'], true), 403, 'Sign in with a student or instructor account to report a review.');
        if ($accountType === 'student') {
            abort_if($review->enrollment()->where('user_id', $account->id)->exists(), 403, 'You cannot report your own review.');
        }
        abort_if($review->is_hidden, 409, 'This review is no longer available.');
        abort_if($review->report_status === 'pending', 409, 'This review has already been reported.');

        $validated = $request->validate([
            'reason' => ['required', 'string', 'min:5', 'max:1000'],
        ]);
        $review->update([
            'report_reason' => trim($validated['reason']),
            'reported_at' => now(),
            'report_status' => 'pending',
            'moderated_at' => null,
            'moderated_by_admin_id' => null,
        ]);

        return ApiResponse::success($review->fresh(), 'Review report submitted.', 201);
    }

    public function moderate(Request $request, Review $review): JsonResponse
    {
        $admin = AccountContext::account();
        abort_unless(AccountContext::type() === 'admin' && $admin instanceof Admin, 403, 'Only administrators can moderate reviews.');
        abort_unless($admin->status === 'active', 403, 'Administrator account must be active.');
        abort_unless($review->report_status === 'pending', 409, 'Only pending reports can be moderated.');
        $validated = $request->validate([
            'decision' => ['required', 'in:dismiss,hide'],
        ]);

        $hidden = $validated['decision'] === 'hide';
        $review->update([
            'report_status' => $hidden ? 'hidden' : 'dismissed',
            'is_hidden' => $hidden,
            'moderated_at' => now(),
            'moderated_by_admin_id' => $admin->id,
        ]);

        return ApiResponse::success($review->fresh(), 'Review report moderated.');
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
        $review = $enrollment->review()->create($validated)->load('enrollment.user:id,name,profile_image');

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
