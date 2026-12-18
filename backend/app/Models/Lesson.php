<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Lesson extends Model
{
    use HasFactory;

    protected $fillable = [
        'course_id', 'title', 'description', 'content', 'order',
        'group_notes', 'practice_instrument', 'youtube_id', 'practice_piano', 'content_type', 'piano_octave', 'duration', 'learning_objectives', 'status',
    ];

    protected function casts(): array
    {
        return ['group_notes' => 'array', 'practice_piano' => 'boolean', 'learning_objectives' => 'array', 'order' => 'integer', 'duration' => 'integer'];
    }

    public function course(): BelongsTo
    {
        return $this->belongsTo(Course::class);
    }

    public function materials(): HasMany
    {
        return $this->hasMany(LessonMaterial::class);
    }

    public function quizzes(): HasMany
    {
        return $this->hasMany(Quiz::class);
    }

    public function progressRecords(): HasMany
    {
        return $this->hasMany(LessonProgress::class);
    }
}
