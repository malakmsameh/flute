<?php

namespace App\Http\Controllers;

use App\Models\Enrollment;
use App\Models\Question;
use App\Models\Quiz;
use App\Support\AccountContext;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class QuestionController extends Controller
{
    public function index(Quiz $quiz): JsonResponse
    {
        $this->authorizeRead($quiz);
        $questions = $quiz->questions()->with('options')->orderBy('order')->get();
        $account = AccountContext::account();
        $isInstructor = AccountContext::type() === 'instructor' && $account?->id === $quiz->lesson->course->instructor_id;
        if (! $isInstructor && AccountContext::type() !== 'admin') {
            $questions->each(fn ($q) => $q->options->makeHidden(['is_correct']));
        }

        return ApiResponse::success($questions);
    }

    public function store(Request $request, Quiz $quiz): JsonResponse
    {
        $this->authorize($quiz);
        $validated = $request->validate([
            'question_text' => ['required', 'string'],
            'question_type' => ['required', 'in:multiple_choice,true_false,short_answer'],
            'marks' => ['sometimes', 'integer', 'min:1'],
            'explanation' => ['nullable', 'string'],
            'order' => ['required', 'integer', 'min:1'],
        ]);
        abort_if($quiz->questions()->where('order', $validated['order'])->exists(), 422, 'A question already uses this order.');
        $question = $quiz->questions()->create($validated);

        return ApiResponse::success($question, 'Question created successfully.', 201);
    }

    public function show(Question $question): JsonResponse
    {
        $this->authorizeRead($question->quiz);
        $account = AccountContext::account();
        $isInstructor = AccountContext::type() === 'instructor' && $account?->id === $question->quiz->lesson->course->instructor_id;
        $question->load('options');
        if (! $isInstructor && AccountContext::type() !== 'admin') {
            $question->options->makeHidden(['is_correct']);
        }

        return ApiResponse::success($question);
    }

    public function update(Request $request, Question $question): JsonResponse
    {
        $this->authorize($question->quiz);
        $validated = $request->validate([
            'question_text' => ['sometimes', 'string'],
            'question_type' => ['sometimes', 'in:multiple_choice,true_false,short_answer'],
            'marks' => ['sometimes', 'integer', 'min:1'],
            'explanation' => ['nullable', 'string'],
            'order' => ['sometimes', 'integer', 'min:1'],
        ]);
        if (isset($validated['order'])) {
            abort_if($question->quiz->questions()->where('order', $validated['order'])->whereKeyNot($question->id)->exists(), 422, 'A question already uses this order.');
        }
        $question->update($validated);

        return ApiResponse::success($question->fresh('options'), 'Question updated successfully.');
    }

    public function destroy(Question $question): JsonResponse
    {
        $this->authorize($question->quiz);
        abort_if($question->answers()->exists(), 409, 'Questions with answers cannot be deleted.');
        $question->delete();

        return ApiResponse::success(null, 'Question deleted successfully.');
    }

    public function reorder(Request $request, Question $question): JsonResponse
    {
        $this->authorize($question->quiz);
        $validated = $request->validate(['order' => ['required', 'integer', 'min:1']]);
        abort_if($question->quiz->questions()->where('order', $validated['order'])->whereKeyNot($question->id)->exists(), 422, 'A question already uses this order.');
        $question->update($validated);

        return ApiResponse::success($question->fresh(), 'Question reordered successfully.');
    }

    private function authorize(Quiz $quiz): void
    {
        $account = AccountContext::account();
        abort_unless(AccountContext::type() === 'admin' || (AccountContext::type() === 'instructor' && $account->id === $quiz->lesson->course->instructor_id), 403, 'Only the course instructor can manage this quiz.');
    }

    private function authorizeRead(Quiz $quiz): void
    {
        $account = AccountContext::account();
        $accountType = AccountContext::type();
        if ($accountType === 'admin') {
            return;
        }
        if ($accountType === 'instructor' && $account->id === $quiz->lesson->course->instructor_id) {
            return;
        }
        abort_unless($accountType === 'student', 403, 'Quiz access is limited to enrolled students, course instructors, and administrators.');
        $enrolled = Enrollment::where('user_id', $account->id)
            ->where('course_id', $quiz->lesson->course_id)
            ->whereIn('status', ['active', 'completed'])
            ->exists();
        abort_unless($enrolled, 403, 'The student must be enrolled in the course.');
        abort_unless($quiz->status === 'published', 404, 'Resource not found.');
    }
}
