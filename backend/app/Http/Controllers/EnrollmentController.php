<?php

namespace App\Http\Controllers;

use App\Models\Course;
use App\Models\Enrollment;
use App\Models\LessonProgress;
use App\Models\User;
use App\Support\AccountContext;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class EnrollmentController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $account = AccountContext::account();
        abort_if($account === null, 401, 'Unauthenticated.');
        $query = Enrollment::query()->with(['user:id,name,email', 'course:id,title,instructor_id,price,currency']);

        if (AccountContext::type() === 'student') {
            $query->where('user_id', $account->id);
        } elseif (AccountContext::type() === 'instructor') {
            $query->whereHas('course', fn ($q) => $q->where('instructor_id', $account->id));
        }
        if ($request->filled('status')) {
            $query->where('status', $request->string('status')->toString());
        }
        if ($request->filled('course_id')) {
            $query->where('course_id', $request->integer('course_id'));
        }

        return ApiResponse::paginated($query->latest('enrolled_at')->paginate((int) $request->integer('per_page', 10)));
    }

    public function studentIndex(User $student, Request $request): JsonResponse
    {
        $account = AccountContext::account();
        abort_unless(AccountContext::type() === 'admin' || (AccountContext::type() === 'student' && $account->id === $student->id), 403, 'You can only access your own enrollments.');
        $query = $student->enrollments()->with('course:id,title,instructor_id,price,currency');
        if ($request->filled('status')) {
            $query->where('status', $request->string('status')->toString());
        }

        return ApiResponse::paginated($query->latest('enrolled_at')->paginate((int) $request->integer('per_page', 10)));
    }

    public function store(Request $request): JsonResponse
    {
        $student = AccountContext::account();
        abort_unless(AccountContext::type() === 'student', 403, 'Only students can create enrollments.');
        $validated = $request->validate([
            'course_id' => ['required', 'integer', 'exists:courses,id'],
        ]);
        $course = Course::with('instructor')->findOrFail($validated['course_id']);
        abort_unless($course->status === 'published', 422, 'Only published courses can be enrolled in.');
        abort_if(Enrollment::where('user_id', $student->id)->where('course_id', $course->id)->exists(), 422, 'The student is already enrolled in this course.');

        $status = (float) $course->price === 0.0 ? 'active' : 'pending';
        $enrollment = Enrollment::create([
            'user_id' => $student->id,
            'course_id' => $course->id,
            'price_at_enrollment' => $course->price,
            'currency' => $course->currency,
            'enrolled_at' => now(),
            'status' => $status,
        ]);

        return ApiResponse::success($enrollment->load('course:id,title,price,currency'), 'Enrollment created successfully.', 201);
    }

    public function storeForInstructor(Request $request, Course $course): JsonResponse
    {
        $instructor = AccountContext::account();
        abort_unless(AccountContext::type() === 'admin' || (AccountContext::type() === 'instructor' && $instructor->id === $course->instructor_id), 403, 'You can only add students to your own courses.');
        if (AccountContext::type() === 'instructor') {
            abort_unless($instructor->approval_status === 'approved' && $instructor->status === 'active', 403, 'Instructor account must be approved and active.');
        }
        $validated = $request->validate(['email' => ['required', 'email', 'exists:users,email']]);
        $student = User::query()->where('email', $validated['email'])->where('status', 'active')->first();
        abort_if($student === null, 422, 'An active student account with that email was not found.');
        abort_if(Enrollment::query()->where('user_id', $student->id)->where('course_id', $course->id)->exists(), 409, 'The student already has an enrollment for this course.');

        $enrollment = $course->enrollments()->create([
            'user_id' => $student->id,
            'price_at_enrollment' => $course->price,
            'currency' => $course->currency,
            'enrolled_at' => now(),
            'status' => (float) $course->price === 0.0 ? 'active' : 'pending',
        ]);

        return ApiResponse::success($enrollment->load(['user:id,name,email', 'course:id,title']), 'Student added to the course.', 201);
    }

    public function blockStudent(Enrollment $enrollment): JsonResponse
    {
        $instructor = AccountContext::account();
        abort_unless(AccountContext::type() === 'admin' || (AccountContext::type() === 'instructor' && $instructor->id === $enrollment->course->instructor_id), 403, 'You can only manage students in your own courses.');
        abort_if($enrollment->status === 'completed', 409, 'A completed enrollment cannot be blocked.');
        $enrollment->update(['status' => 'blocked']);

        return ApiResponse::success($enrollment->fresh(['user:id,name,email', 'course:id,title']), 'Student blocked from the course.');
    }

    public function show(Enrollment $enrollment): JsonResponse
    {
        $this->authorizeEnrollmentRead($enrollment);

        return ApiResponse::success($enrollment->load(['user:id,name,email', 'course:id,title,instructor_id', 'payments']));
    }

    public function cancel(Enrollment $enrollment): JsonResponse
    {
        $account = AccountContext::account();
        abort_unless(AccountContext::type() === 'student' && $account->id === $enrollment->user_id, 403, 'Only the enrolled student can cancel this enrollment.');
        abort_if($enrollment->status === 'completed', 409, 'Completed enrollments cannot be cancelled.');
        $enrollment->update(['status' => 'cancelled']);

        return ApiResponse::success($enrollment->fresh(), 'Enrollment cancelled successfully.');
    }

    public function progress(Enrollment $enrollment): JsonResponse
    {
        $this->authorizeEnrollmentRead($enrollment);
        $progress = $enrollment->progress()->with('lesson:id,title,course_id,order')->orderBy('lesson_id')->get();
        $total = $enrollment->course->lessons()->count();
        $completed = $progress->where('is_completed', true)->count();

        return ApiResponse::success([
            'progress' => $progress,
            'total_lessons' => $total,
            'completed_lessons' => $completed,
            'completion_percentage' => $total > 0 ? round(($completed / $total) * 100, 2) : 0,
        ]);
    }

    public function updateProgress(Request $request, Enrollment $enrollment): JsonResponse
    {
        $account = AccountContext::account();
        abort_unless(AccountContext::type() === 'student' && $account->id === $enrollment->user_id, 403, 'Only the enrolled student can update progress.');
        abort_unless(in_array($enrollment->status, ['active', 'completed'], true), 403, 'Progress is available only for active or completed enrollments.');
        $validated = $request->validate([
            'lesson_id' => ['required', 'integer', 'exists:lessons,id'],
            'is_completed' => ['sometimes', 'boolean'],
            'last_position' => ['sometimes', 'integer', 'min:0'],
        ]);
        abort_unless($enrollment->course->lessons()->whereKey($validated['lesson_id'])->exists(), 422, 'The lesson does not belong to this enrollment course.');

        $progress = LessonProgress::updateOrCreate(
            ['enrollment_id' => $enrollment->id, 'lesson_id' => $validated['lesson_id']],
            [
                'is_completed' => $validated['is_completed'] ?? false,
                'completed_at' => ($validated['is_completed'] ?? false) ? now() : null,
                'last_position' => $validated['last_position'] ?? 0,
            ]
        );

        $total = $enrollment->course->lessons()->count();
        $completed = $enrollment->progress()->where('is_completed', true)->count();
        if ($total > 0 && $completed === $total && $enrollment->status !== 'completed') {
            $enrollment->update(['status' => 'completed', 'completed_at' => now()]);
        }

        return ApiResponse::success($progress->fresh('lesson'), 'Lesson progress updated successfully.');
    }

    private function authorizeEnrollmentRead(Enrollment $enrollment): void
    {
        $account = AccountContext::account();
        abort_if($account === null, 401, 'Unauthenticated.');
        $allowed = AccountContext::type() === 'admin'
            || (AccountContext::type() === 'student' && $account->id === $enrollment->user_id)
            || (AccountContext::type() === 'instructor' && $account->id === $enrollment->course->instructor_id);
        abort_unless($allowed, 403, 'You are not authorized to access this enrollment.');
    }
}
