<?php

namespace App\Http\Controllers;

use App\Models\Enrollment;
use App\Models\Quiz;
use App\Models\QuizAnswer;
use App\Models\QuizAttempt;
use App\Support\AccountContext;
use App\Support\ApiResponse;
use App\Support\QuizAccess;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class QuizAttemptController extends Controller
{
    public function start(Quiz $quiz): JsonResponse
    {
        $student = QuizAccess::student();

        return DB::transaction(function () use ($quiz, $student) {
            $this->lockSqliteRow('quizzes', $quiz->id);
            $quiz = Quiz::lockForUpdate()->findOrFail($quiz->id);
            QuizAccess::read($quiz);
            $quiz->checkReady();
            $last = $quiz->attempts()->where('user_id', $student->id)->latest('attempt_number')->first();
            $last?->expireIfDue();

            // Retry a lost start response without consuming a second attempt.
            $resume = $last?->status === 'in_progress';
            if (! $resume && $quiz->max_attempts && ($last?->attempt_number ?? 0) >= $quiz->max_attempts) {
                return null;
            }
            $attempt = $resume ? $last : $quiz->attempts()->create([
                'user_id' => $student->id,
                'attempt_number' => ($last?->attempt_number ?? 0) + 1,
                'total_marks' => $quiz->total_marks,
                'started_at' => now()->startOfSecond(),
                'status' => 'in_progress',
            ]);

            return ApiResponse::success([
                'attempt' => $attempt->summary(),
                'questions' => QuizAccess::questions($quiz),
            ], $resume ? 'Attempt resumed.' : 'Quiz attempt started successfully.', $resume ? 200 : 201);
        }, 3) ?? abort(409, __('quiz.limit'));
    }

    public function studentAttempts(Request $request): JsonResponse
    {
        $student = QuizAccess::student();
        $request->validate(['quiz_id' => ['sometimes', 'integer', 'min:1']]);
        $query = $student->quizAttempts()->with('quiz')
            ->whereHas('quiz.lesson.course.enrollments', fn ($q) => $q
                ->where('user_id', $student->id)->whereIn('status', ['active', 'completed']))
            ->whereHas('quiz', fn ($q) => $q->where('status', 'published'))
            ->whereHas('quiz.lesson', fn ($q) => $q->where('status', 'published'))
            ->whereHas('quiz.lesson.course', fn ($q) => $q->where('status', 'published'));

        if ($request->filled('quiz_id')) {
            $query->where('quiz_id', $request->integer('quiz_id'));
        }

        return ApiResponse::paginated($query->latest('id')->paginate($this->pageSize($request))
            ->through(fn ($attempt) => $attempt->summary()));
    }

    public function grades(Request $request, Quiz $quiz): JsonResponse
    {
        QuizAccess::manage($quiz->lesson);
        $attempts = $quiz->attempts()->with(['user:id,name', 'quiz'])->latest('id')
            ->paginate($this->pageSize($request));

        return ApiResponse::paginated($attempts->through(fn ($attempt) => $attempt->summary() + ['student' => $attempt->user->only(['id', 'name'])]));
    }

    private function pageSize(Request $request): int
    {
        $request->validate(['per_page' => ['sometimes', 'integer', 'between:1,100']]);

        return $request->integer('per_page', 15);
    }

    public function show(QuizAttempt $attempt): JsonResponse
    {
        if (AccountContext::type() === 'student') {
            $this->authorizeStudent($attempt);
        } else {
            QuizAccess::manage($attempt->quiz->lesson);
        }

        return ApiResponse::success(['attempt' => $attempt->summary(), 'answers' => $this->answers($attempt)]);
    }

    private function authorizeStudent(QuizAttempt $attempt): void
    {
        abort_unless(QuizAccess::student()->id === $attempt->user_id, 403, __('quiz.denied'));
        QuizAccess::read($attempt->quiz);
    }

    private function answers(QuizAttempt $attempt)
    {
        $graded = $attempt->status === 'graded';

        return $attempt->answers()->with(['question', 'selectedOption'])->get()->map(function ($answer) use ($graded) {
            $data = $answer->only(['id', 'attempt_id', 'question_id', 'selected_option_id', 'answer_text']);
            $data['question'] = $answer->question->only(['id', 'question_text', 'question_type', 'marks', 'order']);
            $data['selected_option'] = $answer->selectedOption?->only(['id', 'option_text']);
            if ($graded) {
                $data += $answer->only(['marks_awarded', 'is_correct', 'grading_feedback']);
                $data['question']['explanation'] = $answer->question->explanation;
            }

            return $data;
        });
    }

    // Reload inside the transaction so a simultaneous save cannot overwrite a grade.
    private function write(QuizAttempt $attempt, callable $action): JsonResponse
    {
        return DB::transaction(function () use ($attempt, $action) {
            $this->lockSqliteRow('quiz_attempts', $attempt->id);
            $current = QuizAttempt::lockForUpdate()->findOrFail($attempt->id);
            $this->authorizeStudent($current);
            $current->expireIfDue();

            return $current->status === 'in_progress' ? $action($current) : null;
        }, 3) ?? abort(409, __('quiz.closed'));
    }

    // SQLite ignores SELECT FOR UPDATE. Acquire its write lock before reading
    // the attempt state, avoiding a deferred read-to-write transaction upgrade.
    private function lockSqliteRow(string $table, int $id): void
    {
        if (DB::connection()->getDriverName() === 'sqlite') {
            DB::table($table)->where('id', $id)->update(['id' => DB::raw('id')]);
        }
    }

    public function saveAnswers(Request $request, QuizAttempt $attempt): JsonResponse
    {
        return $this->write($attempt, function ($current) use ($request) {
            $data = $request->validate([
                'answers' => ['required', 'array', 'list', 'min:1'],
                'answers.*' => ['array:question_id,selected_option_id,answer_text'],
                'answers.*.question_id' => ['required', 'integer', 'distinct'],
                'answers.*.selected_option_id' => ['nullable', 'integer'],
                'answers.*.answer_text' => ['nullable', 'string', 'max:1000'],
            ]);
            $questions = $current->quiz->questions()->with('options')->get()->keyBy('id');
            foreach ($data['answers'] as $answer) {
                $question = $questions->get((int) $answer['question_id']);
                abort_unless($question, 422, __('quiz.answer'));
                $option = $answer['selected_option_id'] ?? null;
                $text = $answer['answer_text'] ?? null;
                $valid = $question->question_type === 'short_answer'
                    ? $option === null && filled($text)
                    : $text === null && $option !== null && $question->options->contains((int) $option);
                abort_unless($valid, 422, __('quiz.answer'));

                QuizAnswer::updateOrCreate(
                    ['attempt_id' => $current->id, 'question_id' => $question->id],
                    ['selected_option_id' => $option, 'answer_text' => $text]
                );
            }

            return ApiResponse::success($this->answers($current), 'Answers saved successfully.');
        });
    }

    public function submit(QuizAttempt $attempt): JsonResponse
    {
        $response = $this->write($attempt, function ($current) {
            $questions = $current->quiz->questions()->with('options')->get();
            $answers = $current->answers()->get()->keyBy('question_id');
            $score = 0;
            foreach ($questions as $question) {
                $answer = $answers->get($question->id);
                abort_unless($answer, 422, __('quiz.missing'));
                $key = $question->options->firstWhere('is_correct', true);
                $correct = $question->question_type === 'short_answer'
                    ? mb_strtolower(trim($answer->answer_text)) === mb_strtolower(trim($key->option_text))
                    : $answer->selected_option_id === $key->id;
                $marks = $correct ? $question->marks : 0;
                $answer->update(['marks_awarded' => $marks, 'is_correct' => $correct]);
                $score += $marks;
            }

            $current->update(['score' => $score, 'submitted_at' => now(), 'status' => 'graded']);
            $summary = $current->summary();

            return ApiResponse::success([
                'attempt' => $summary,
                'score' => $score,
                'percentage' => $summary['percentage'],
                'passed' => $summary['passed'],
                'answers' => $this->answers($current),
            ], 'Quiz attempt submitted successfully.');
        });

        // Check course completion after the grade has been committed.
        $enrollment = Enrollment::where('user_id', $attempt->user_id)
            ->where('course_id', $attempt->quiz->lesson->course_id)->first();
        $enrollment?->markCompletedIfEligible();

        return $response;
    }
}
