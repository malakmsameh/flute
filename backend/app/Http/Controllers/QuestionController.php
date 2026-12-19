<?php

namespace App\Http\Controllers;

use App\Models\Question;
use App\Models\Quiz;
use App\Support\ApiResponse;
use App\Support\QuizAccess;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class QuestionController extends Controller
{
    public function index(Quiz $quiz): JsonResponse
    {
        QuizAccess::read($quiz);

        return ApiResponse::success(QuizAccess::questions($quiz));
    }

    public function store(Request $request, Quiz $quiz): JsonResponse
    {
        QuizAccess::edit($quiz);
        $validated = $request->validate([
            'question_text' => ['required', 'string'],
            'question_type' => ['required', 'in:multiple_choice,true_false,short_answer'],
            'difficulty' => ['sometimes', 'in:easy,medium,hard'],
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
        QuizAccess::read($question->quiz);

        return ApiResponse::success(QuizAccess::question($question));
    }

    public function update(Request $request, Question $question): JsonResponse
    {
        QuizAccess::edit($question->quiz);
        $validated = $request->validate([
            'question_text' => ['sometimes', 'string'],
            'question_type' => ['sometimes', 'in:multiple_choice,true_false,short_answer'],
            'difficulty' => ['sometimes', 'in:easy,medium,hard'],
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
        QuizAccess::edit($question->quiz);
        abort_if($question->answers()->exists(), 409, 'Questions with answers cannot be deleted.');
        $question->delete();

        return ApiResponse::success(null, 'Question deleted successfully.');
    }

    public function reorder(Request $request, Question $question): JsonResponse
    {
        QuizAccess::edit($question->quiz);
        $validated = $request->validate(['order' => ['required', 'integer', 'min:1']]);
        abort_if($question->quiz->questions()->where('order', $validated['order'])->whereKeyNot($question->id)->exists(), 422, 'A question already uses this order.');
        $question->update($validated);

        return ApiResponse::success($question->fresh(), 'Question reordered successfully.');
    }
}
