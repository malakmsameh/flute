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
        'time_limit', 'generated_by_ai', 'status',
    ];
    protected function casts(): array
    {
        return [
            'passing_score' => 'integer',
            'total_marks' => 'integer',
            'time_limit' => 'integer',
            'generated_by_ai' => 'boolean',
        ];
    }
    public function lesson(): BelongsTo { return $this->belongsTo(Lesson::class); }
    public function questions(): HasMany { return $this->hasMany(Question::class); }
    public function attempts(): HasMany { return $this->hasMany(QuizAttempt::class); }
}
