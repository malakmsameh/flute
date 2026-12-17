<?php

namespace App\Http\Controllers;

use App\Models\Enrollment;
use App\Models\Lesson;
use App\Models\Quiz;
use App\Support\AccountContext;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class QuizController extends Controller
{
    public function index(Request $request, Lesson $lesson): JsonResponse
    {
        $account = AccountContext::account();
        $query = $lesson->quizzes()->withCount('questions')->orderBy('id');

        if (AccountContext::type() === 'instructor' && $account->id === $lesson->course->instructor_id) {
            $filters = $request->validate([
                'per_page' => ['sometimes', 'integer', 'min:1', 'max:100'],
                'page' => ['sometimes', 'integer', 'min:1'],
            ]);

            return ApiResponse::paginated($query->paginate($filters['per_page'] ?? 10));
        }

        if (AccountContext::type() !== 'admin') {
            $this->authorizeStudentEnrollment($lesson->course);
            $query->where('status', 'published');
        }

        return ApiResponse::success($query->get());
    }

    public function store(Request $request, Lesson $lesson): JsonResponse
    {
        $this->authorizeInstructor($lesson);
        $validated = $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'passing_score' => ['required', 'integer', 'min:0'],
            'total_marks' => ['required', 'integer', 'min:1'],
            'time_limit' => ['nullable', 'integer', 'min:1'],
            'status' => ['sometimes', 'in:draft,published,archived'],
        ]);
        $validated['generated_by_ai'] = false;
        $quiz = $lesson->quizzes()->create($validated);

        return ApiResponse::success($quiz, 'Quiz created successfully.', 201);
    }

    public function show(Quiz $quiz): JsonResponse
    {
        $account = AccountContext::account();
        $accountType = AccountContext::type();

        $isCourseOwner = $accountType === 'instructor' && $account->id === $quiz->lesson->course->instructor_id;
        if ($accountType !== 'admin' && ! $isCourseOwner) {
            $this->authorizeStudentEnrollment($quiz->lesson->course);
            abort_unless($quiz->status === 'published', 404, 'Resource not found.');
        }

        $quizData = $quiz->load(['questions.options']);
        if (AccountContext::type() !== 'admin' && ! (AccountContext::type() === 'instructor' && $account?->id === $quiz->lesson->course->instructor_id)) {
            $quizData->unsetRelation('questions');
            $quizData->setRelation('questions', $quiz->questions()->orderBy('order')->get()->map(function ($question) {
                $question->options->makeHidden(['is_correct']);

                return $question;
            }));
        }

        return ApiResponse::success($quizData);
    }

    public function update(Request $request, Quiz $quiz): JsonResponse
    {
        $this->authorizeInstructor($quiz->lesson);
        $validated = $request->validate([
            'title' => ['sometimes', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'passing_score' => ['sometimes', 'integer', 'min:0'],
            'total_marks' => ['sometimes', 'integer', 'min:1'],
            'time_limit' => ['nullable', 'integer', 'min:1'],
            'status' => ['sometimes', 'in:draft,published,archived'],
        ]);
        $quiz->update($validated);

        return ApiResponse::success($quiz->fresh(), 'Quiz updated successfully.');
    }

    public function destroy(Quiz $quiz): JsonResponse
    {
        $this->authorizeInstructor($quiz->lesson);
        abort_if($quiz->attempts()->exists(), 409, 'Quizzes with attempts cannot be deleted.');
        $quiz->delete();

        return ApiResponse::success(null, 'Quiz deleted successfully.');
    }

    public function publish(Quiz $quiz): JsonResponse
    {
        $this->authorizeInstructor($quiz->lesson);
        $quiz->update(['status' => 'published']);

        return ApiResponse::success($quiz->fresh(), 'Quiz published successfully.');
    }

    public function archive(Quiz $quiz): JsonResponse
    {
        $this->authorizeInstructor($quiz->lesson);
        $quiz->update(['status' => 'archived']);

        return ApiResponse::success($quiz->fresh(), 'Quiz archived successfully.');
    }

    private function authorizeInstructor(Lesson $lesson): void
    {
        $account = AccountContext::account();
        abort_unless(AccountContext::type() === 'admin' || (AccountContext::type() === 'instructor' && $account->id === $lesson->course->instructor_id), 403, 'Only the course instructor can manage this quiz.');
    }

    private function authorizeStudentEnrollment($course): void
    {
        $account = AccountContext::account();
        abort_unless(AccountContext::type() === 'student', 403, 'Quiz access is limited to enrolled students, course instructors, and administrators.');

        $enrolled = Enrollment::where('user_id', $account->id)
            ->where('course_id', $course->id)
            ->whereIn('status', ['active', 'completed'])
            ->exists();

        abort_unless($enrolled, 403, 'The student must be enrolled in the course.');
    }
}
