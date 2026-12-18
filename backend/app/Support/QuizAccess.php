<?php

namespace App\Support;

use App\Models\Enrollment;
use App\Models\Lesson;
use App\Models\Question;
use App\Models\Quiz;
use App\Models\User;

class QuizAccess
{
    public static function student(): User
    {
        $account = AccountContext::requireAccount();
        abort_unless($account instanceof User && $account->status === 'active', 403, __('quiz.denied'));

        return $account;
    }

    public static function manage(Lesson $lesson): void
    {
        $account = AccountContext::requireAccount();
        $allowed = AccountContext::type() === 'admin'
            || (AccountContext::type() === 'instructor' && $account->approval_status === 'approved'
                && $account->id === $lesson->course->instructor_id);
        abort_unless($allowed && $account->status === 'active', 403, __('quiz.denied'));
    }

    public static function edit(Quiz $quiz): void
    {
        self::manage($quiz->lesson);
        abort_if($quiz->attempts()->exists(), 409, __('quiz.locked'));
        abort_unless($quiz->status === 'draft', 409, __('quiz.draft'));
    }

    public static function enrolled(Lesson $lesson): void
    {
        $student = self::student();
        abort_unless($lesson->status === 'published' && $lesson->course->status === 'published', 404);
        abort_unless(Enrollment::where('user_id', $student->id)->where('course_id', $lesson->course_id)
            ->whereIn('status', ['active', 'completed'])->exists(), 403, __('quiz.denied'));
    }

    public static function read(Quiz $quiz): void
    {
        if (AccountContext::type() !== 'student') {
            self::manage($quiz->lesson);

            return;
        }

        self::enrolled($quiz->lesson);
        abort_unless($quiz->status === 'published', 404);
    }

    public static function question(Question $question): array
    {
        if (AccountContext::type() !== 'student') {
            return $question->loadMissing('options')->toArray();
        }

        return $question->only(['id', 'quiz_id', 'question_text', 'question_type', 'order', 'marks']) + [
            'options' => $question->question_type === 'short_answer' ? [] : $question->options
                ->map(fn ($option) => $option->only(['id', 'question_id', 'option_text']))->all(),
        ];
    }

    public static function questions(Quiz $quiz)
    {
        return $quiz->questions()->with('options')->orderBy('order')->get()->map(self::question(...));
    }
}
