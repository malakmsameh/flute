<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class QuizAnswer extends Model
{
    use HasFactory;
    protected $fillable = [
        'attempt_id', 'question_id', 'selected_option_id', 'answer_text',
        'marks_awarded', 'is_correct', 'ai_suggested_marks', 'grading_feedback',
    ];
    protected function casts(): array
    {
        return [
            'marks_awarded' => 'integer', 'is_correct' => 'boolean',
            'ai_suggested_marks' => 'integer',
        ];
    }
    public function attempt(): BelongsTo { return $this->belongsTo(QuizAttempt::class, 'attempt_id'); }
    public function question(): BelongsTo { return $this->belongsTo(Question::class); }
    public function selectedOption(): BelongsTo { return $this->belongsTo(QuestionOption::class, 'selected_option_id'); }
}
