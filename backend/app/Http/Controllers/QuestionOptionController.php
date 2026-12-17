<?php

namespace App\Http\Controllers;

use App\Models\Question;
use App\Models\QuestionOption;
use App\Support\ApiResponse;
use App\Support\QuizAccess;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class QuestionOptionController extends Controller
{
    public function index(Question $question): JsonResponse
    {
        QuizAccess::read($question->quiz);
        $question->load('options');

        return ApiResponse::success(QuizAccess::question($question)['options']);
    }

    public function store(Request $request, Question $question): JsonResponse
    {
        QuizAccess::edit($question->quiz);
        $validated = $request->validate([
            'option_text' => ['required', 'string', 'max:1000'],
            'is_correct' => ['sometimes', 'boolean'],
        ]);
        $option = $question->options()->create($validated);

        return ApiResponse::success($option, 'Option created successfully.', 201);
    }

    public function update(Request $request, QuestionOption $option): JsonResponse
    {
        QuizAccess::edit($option->question->quiz);
        $validated = $request->validate([
            'option_text' => ['sometimes', 'string', 'max:1000'],
            'is_correct' => ['sometimes', 'boolean'],
        ]);
        $option->update($validated);

        return ApiResponse::success($option->fresh(), 'Option updated successfully.');
    }

    public function destroy(QuestionOption $option): JsonResponse
    {
        QuizAccess::edit($option->question->quiz);
        $option->delete();

        return ApiResponse::success(null, 'Option deleted successfully.');
    }
}
