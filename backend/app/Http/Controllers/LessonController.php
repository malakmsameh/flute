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

        return ApiResponse::paginated($query->paginate((int) $request->integer('per_page', 15)));
    }

    public function store(Request $request, Course $course): JsonResponse
    {
        $this->authorizeCourseManage($course);
        $validated = $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'content' => ['nullable', 'string'],
            'order' => ['required', 'integer', 'min:1'],
            'duration' => ['sometimes', 'integer', 'min:0'],
            'learning_objectives' => ['nullable', 'array'],
            'status' => ['sometimes', 'in:draft,published,archived'],
        ]);
        abort_if($course->lessons()->where('order', $validated['order'])->exists(), 422, 'A lesson already uses this order.');
        $lesson = $course->lessons()->create($validated);

        return ApiResponse::success($lesson, 'Lesson created successfully.', 201);
    }

    public function show(Lesson $lesson): JsonResponse
    {
        $this->authorizeCourseRead($lesson->course);

        if (AccountContext::type() === 'student') {
            abort_unless($lesson->status === 'published', 404);

            return ApiResponse::success($lesson->load(['materials', 'quizzes' => fn ($q) => $q->where('status', 'published')]));
        }

        return ApiResponse::success($lesson->load(['materials', 'quizzes']));
    }

    public function update(Request $request, Lesson $lesson): JsonResponse
    {
        $this->authorizeCourseManage($lesson->course);
        $validated = $request->validate([
            'title' => ['sometimes', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'content' => ['nullable', 'string'],
            'order' => ['sometimes', 'integer', 'min:1'],
            'duration' => ['sometimes', 'integer', 'min:0'],
            'learning_objectives' => ['nullable', 'array'],
            'status' => ['sometimes', 'in:draft,published,archived'],
        ]);
        if (isset($validated['order'])) {
            abort_if($lesson->course->lessons()->where('order', $validated['order'])->whereKeyNot($lesson->id)->exists(), 422, 'A lesson already uses this order.');
        }
        $lesson->update($validated);

        return ApiResponse::success($lesson->fresh(), 'Lesson updated successfully.');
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
}
