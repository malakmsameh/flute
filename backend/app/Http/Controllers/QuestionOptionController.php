<?php

namespace App\Http\Controllers;

use App\Models\Enrollment;
use App\Models\Question;
use App\Models\QuestionOption;
use App\Support\AccountContext;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class QuestionOptionController extends Controller
{
    public function index(Question $question): JsonResponse
    {
        $this->authorizeRead($question);
        $options = $question->options()->get();
        $account = AccountContext::account();
        $isOwner = AccountContext::type() === 'instructor' && $account?->id === $question->quiz->lesson->course->instructor_id;
        if (! $isOwner && AccountContext::type() !== 'admin') {
            $options->makeHidden(['is_correct']);
        }

        return ApiResponse::success($options);
    }

    public function store(Request $request, Question $question): JsonResponse
    {
        $this->authorize($question);
        $validated = $request->validate([
            'option_text' => ['required', 'string', 'max:1000'],
            'is_correct' => ['sometimes', 'boolean'],
        ]);
        $option = $question->options()->create($validated);

        return ApiResponse::success($option, 'Option created successfully.', 201);
    }

    public function update(Request $request, QuestionOption $option): JsonResponse
    {
        $this->authorize($option->question);
        $validated = $request->validate([
            'option_text' => ['sometimes', 'string', 'max:1000'],
            'is_correct' => ['sometimes', 'boolean'],
        ]);
        $option->update($validated);

        return ApiResponse::success($option->fresh(), 'Option updated successfully.');
    }

    public function destroy(QuestionOption $option): JsonResponse
    {
        $this->authorize($option->question);
        $option->delete();

        return ApiResponse::success(null, 'Option deleted successfully.');
    }

    private function authorize(Question $question): void
    {
        $account = AccountContext::account();
        abort_unless(AccountContext::type() === 'admin' || (AccountContext::type() === 'instructor' && $account->id === $question->quiz->lesson->course->instructor_id), 403, 'Only the course instructor can manage options.');
    }

    private function authorizeRead(Question $question): void
    {
        $account = AccountContext::account();
        $accountType = AccountContext::type();
        if ($accountType === 'admin') {
            return;
        }
        if ($accountType === 'instructor' && $account->id === $question->quiz->lesson->course->instructor_id) {
            return;
        }
        abort_unless($accountType === 'student', 403, 'Quiz access is limited to enrolled students, course instructors, and administrators.');
        $enrolled = Enrollment::where('user_id', $account->id)
            ->where('course_id', $question->quiz->lesson->course_id)
            ->whereIn('status', ['active', 'completed'])
            ->exists();
        abort_unless($enrolled, 403, 'The student must be enrolled in the course.');
        abort_unless($question->quiz->status === 'published', 404, 'Resource not found.');
    }
}
