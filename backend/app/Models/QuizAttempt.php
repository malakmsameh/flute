<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class QuizAttempt extends Model
{
    use HasFactory;

    protected $fillable = [
        'quiz_id', 'user_id', 'attempt_number', 'score', 'total_marks',
        'started_at', 'submitted_at', 'status',
    ];

    protected function casts(): array
    {
        return [
            'attempt_number' => 'integer', 'score' => 'integer', 'total_marks' => 'integer',
            'started_at' => 'datetime', 'submitted_at' => 'datetime',
        ];
    }

    public function quiz(): BelongsTo
    {
        return $this->belongsTo(Quiz::class);
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function answers(): HasMany
    {
        return $this->hasMany(QuizAnswer::class, 'attempt_id');
    }

    public function deadline()
    {
        return $this->quiz->time_limit
            ? $this->started_at->copy()->addMinutes($this->quiz->time_limit)
            : null;
    }

    public function expireIfDue(): void
    {
        if ($this->status === 'in_progress' && ($deadline = $this->deadline()) && now()->gte($deadline)) {
            self::whereKey($this->id)->where('status', 'in_progress')->update(['status' => 'expired']);
            $this->refresh();
        }
    }

    public function summary(): array
    {
        $this->expireIfDue();
        $graded = $this->status === 'graded' && $this->total_marks > 0;
        $quiz = $this->quiz;

        return $this->only(['id', 'quiz_id', 'user_id', 'attempt_number', 'score', 'total_marks',
            'started_at', 'submitted_at', 'status', 'created_at', 'updated_at']) + [
                'quiz' => $quiz->only(['id', 'title', 'lesson_id', 'total_marks', 'passing_score', 'max_attempts', 'time_limit']),
                'expires_at' => $this->deadline(),
                'percentage' => $graded ? round(100 * $this->score / $this->total_marks, 2) : null,
                'passed' => $graded ? 100 * $this->score >= $quiz->passing_score * $this->total_marks : null,
            ];
    }
}
