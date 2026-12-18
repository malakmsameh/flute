<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Quiz extends Model
{
    use HasFactory;

    protected $fillable = [
        'lesson_id', 'title', 'description', 'passing_score', 'total_marks',
        'time_limit', 'max_attempts', 'generated_by_ai', 'status',
    ];

    protected function casts(): array
    {
        return [
            'passing_score' => 'integer',
            'total_marks' => 'integer',
            'max_attempts' => 'integer',
            'time_limit' => 'integer',
            'generated_by_ai' => 'boolean',
        ];
    }

    public function lesson(): BelongsTo
    {
        return $this->belongsTo(Lesson::class);
    }

    public function questions(): HasMany
    {
        return $this->hasMany(Question::class);
    }

    public function attempts(): HasMany
    {
        return $this->hasMany(QuizAttempt::class);
    }

    public function checkReady(): void
    {
        $questions = $this->questions()->with('options')->get();
        abort_if($questions->isEmpty() || $questions->sum('marks') !== $this->total_marks
            || $this->passing_score > 100 || $this->total_marks < 1, 422, __('quiz.total'));

        foreach ($questions as $question) {
            $count = $question->options->count();
            $valid = match ($question->question_type) {
                'multiple_choice' => $count >= 2,
                'true_false' => $count === 2,
                'short_answer' => $count === 1,
                default => false,
            };
            $distinct = $question->options->map(fn ($o) => mb_strtolower(trim($o->option_text)))->uniqueStrict();
            abort_unless($valid && $question->marks > 0 && $distinct->count() === $count
                && $question->options->where('is_correct', true)->count() === 1, 422, __('quiz.options'));
        }
    }
}
