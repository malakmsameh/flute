<?php

namespace App\Http\Controllers;

use App\Models\Enrollment;
use App\Models\Quiz;
use App\Models\QuizAnswer;
use App\Models\QuizAttempt;
use App\Support\AccountContext;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class QuizAttemptController extends Controller
{
    public function start(Quiz $quiz): JsonResponse
    {
        $student = AccountContext::account();
        abort_unless(AccountContext::type() === 'student', 403, 'Only students can start quiz attempts.');
        abort_unless($quiz->status === 'published', 409, 'Quiz is not published.');
        $courseId = $quiz->lesson->course_id;
        $enrollment = Enrollment::where('user_id', $student->id)->where('course_id', $courseId)->whereIn('status', ['active', 'completed'])->first();
        abort_unless($enrollment, 403, 'The student must be enrolled in the course.');

        $attemptNumber = ($quiz->attempts()->where('user_id', $student->id)->max('attempt_number') ?? 0) + 1;
        $attempt = $quiz->attempts()->create([
            'user_id' => $student->id,
            'attempt_number' => $attemptNumber,
            'total_marks' => $quiz->total_marks,
            'started_at' => now(),
            'status' => 'in_progress',
        ]);

        $questions = $quiz->questions()->with(['options:id,question_id,option_text'])->orderBy('order')->get();

        return ApiResponse::success([
            'attempt' => $attempt,
            'questions' => $questions,
        ], 'Quiz attempt started successfully.', 201);
    }

    public function studentAttempts(Request $request): JsonResponse
    {
        $student = AccountContext::account();
        abort_unless(AccountContext::type() === 'student', 403, 'Only students can view their attempts.');
        $query = QuizAttempt::with(['quiz:id,title,lesson_id,total_marks'])->where('user_id', $student->id);

        return ApiResponse::paginated($query->latest('started_at')->paginate((int) $request->integer('per_page', 15)));
    }

    public function show(QuizAttempt $attempt): JsonResponse
    {
        $account = AccountContext::account();
        $isStudent = AccountContext::type() === 'student' && $account->id === $attempt->user_id;
        $isOwner = AccountContext::type() === 'instructor' && $account->id === $attempt->quiz->lesson->course->instructor_id;
        abort_unless($isStudent || $isOwner || AccountContext::type() === 'admin', 403, 'You are not authorized to view this attempt.');

        $answers = $attempt->answers()->with(['question', 'selectedOption'])->get();
        if ($attempt->status === 'in_progress') {
            $answers->makeHidden(['is_correct', 'marks_awarded', 'grading_feedback']);
        }

        return ApiResponse::success(['attempt' => $attempt->load('quiz:id,title,lesson_id,total_marks'), 'answers' => $answers]);
    }

    public function saveAnswers(Request $request, QuizAttempt $attempt): JsonResponse
    {
        $student = AccountContext::account();
        abort_unless(AccountContext::type() === 'student' && $student->id === $attempt->user_id, 403, 'You cannot submit answers for another student.');
        abort_unless($attempt->status === 'in_progress', 409, 'Submitted attempts cannot be modified.');

        $validated = $request->validate([
            'answers' => ['required', 'array', 'min:1'],
            'answers.*.question_id' => ['required', 'integer', 'exists:questions,id'],
            'answers.*.selected_option_id' => ['nullable', 'integer'],
            'answers.*.answer_text' => ['nullable', 'string'],
        ]);

        foreach ($validated['answers'] as $answer) {
            $question = $attempt->quiz->questions()->whereKey($answer['question_id'])->first();
            abort_unless($question, 422, 'The question does not belong to this quiz.');
            if (isset($answer['selected_option_id'])) {
                abort_unless($question->options()->whereKey($answer['selected_option_id'])->exists(), 422, 'The selected option does not belong to this question.');
            }
            QuizAnswer::updateOrCreate(
                ['attempt_id' => $attempt->id, 'question_id' => $question->id],
                [
                    'selected_option_id' => $answer['selected_option_id'] ?? null,
                    'answer_text' => $answer['answer_text'] ?? null,
                    'marks_awarded' => 0,
                    'is_correct' => null,
                ]
            );
        }

        return ApiResponse::success($attempt->answers()->with('question')->get(), 'Answers saved successfully.');
    }

    public function submit(QuizAttempt $attempt): JsonResponse
    {
        $student = AccountContext::account();
        abort_unless(AccountContext::type() === 'student' && $student->id === $attempt->user_id, 403, 'You cannot submit another student\'s attempt.');
        abort_unless($attempt->status === 'in_progress', 409, 'This attempt has already been submitted.');

        $score = 0;
        foreach ($attempt->answers()->with(['question', 'selectedOption'])->get() as $answer) {
            $correct = $answer->selectedOption && $answer->selectedOption->is_correct;
            $marks = $correct ? $answer->question->marks : 0;
            $answer->update(['marks_awarded' => $marks, 'is_correct' => $correct]);
            $score += $marks;
        }
        $attempt->update([
            'score' => $score,
            'submitted_at' => now(),
            'status' => 'graded',
        ]);

        $passed = $attempt->quiz->passing_score <= $score;

        return ApiResponse::success([
            'attempt' => $attempt->fresh(),
            'score' => $score,
            'passed' => $passed,
            'answers' => $attempt->answers()->with(['question', 'selectedOption'])->get(),
        ], 'Quiz attempt submitted successfully.');
    }
}
