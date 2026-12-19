<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Question extends Model
{
    use HasFactory;
    protected $fillable = ['quiz_id', 'question_text', 'question_type', 'difficulty', 'marks', 'explanation', 'order'];
    protected function casts(): array { return ['marks' => 'integer', 'order' => 'integer']; }
    public function quiz(): BelongsTo { return $this->belongsTo(Quiz::class); }
    public function options(): HasMany { return $this->hasMany(QuestionOption::class); }
    public function answers(): HasMany { return $this->hasMany(QuizAnswer::class); }
}
