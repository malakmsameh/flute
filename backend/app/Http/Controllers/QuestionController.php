<?php

namespace App\Http\Controllers;

use App\Models\Question;
use App\Models\Quiz;
use App\Support\ApiResponse;
use App\Support\QuizAccess;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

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
            'options' => ['sometimes', 'array', 'min:1', 'max:6'],
            'options.*' => ['required_with:options', 'array:option_text,is_correct'],
            'options.*.option_text' => ['required_with:options', 'string', 'max:1000'],
            'options.*.is_correct' => ['required_with:options', 'boolean'],
        ]);
        if (isset($validated['options'])) {
            $this->validateOptions($validated);
        }
        abort_if($quiz->questions()->where('order', $validated['order'])->exists(), 422, 'A question already uses this order.');
        $question = DB::transaction(function () use ($quiz, $validated) {
            $options = $validated['options'] ?? null;
            unset($validated['options']);
            $question = $quiz->questions()->create($validated);
            if (isset($options)) {
                $question->options()->createMany($options);
            }

            return $question->load('options');
        });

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
            'options' => ['sometimes', 'array', 'min:1', 'max:6'],
            'options.*' => ['required_with:options', 'array:option_text,is_correct'],
            'options.*.option_text' => ['required_with:options', 'string', 'max:1000'],
            'options.*.is_correct' => ['required_with:options', 'boolean'],
        ]);
        if (isset($validated['options'])) {
            $this->validateOptions(['question_type' => $validated['question_type'] ?? $question->question_type, 'options' => $validated['options']]);
        }
        if (isset($validated['order'])) {
            abort_if($question->quiz->questions()->where('order', $validated['order'])->whereKeyNot($question->id)->exists(), 422, 'A question already uses this order.');
        }
        DB::transaction(function () use ($question, $validated) {
            $options = $validated['options'] ?? null;
            unset($validated['options']);
            $question->update($validated);
            if ($options !== null) {
                $question->options()->delete();
                $question->options()->createMany($options);
            }
        });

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

    private function validateOptions(array $data): void
    {
        $options = collect($data['options']);
        $validCount = match ($data['question_type']) {
            'multiple_choice' => $options->count() >= 2,
            'true_false' => $options->count() === 2,
            'short_answer' => $options->count() === 1,
        };
        $distinct = $options->map(fn ($option) => mb_strtolower(trim($option['option_text'])))->unique();
        abort_unless($validCount && $distinct->count() === $options->count()
            && $options->where('is_correct', true)->count() === 1, 422, 'Question answer options are invalid. Add the correct number of distinct answers and mark exactly one correct answer.');
    }
}
