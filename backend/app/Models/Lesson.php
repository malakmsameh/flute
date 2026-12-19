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
        'group_notes', 'practice_instrument', 'youtube_id', 'practice_piano', 'content_type', 'piano_octave',
        'course_id', 'title', 'description', 'content', 'video_url', 'order',
        'duration', 'learning_objectives', 'status', 'title_ar', 'title_en',
        'description_ar', 'description_en', 'content_ar', 'content_en',
        'learning_objectives_ar', 'learning_objectives_en', 'translation_status', 'source_locale',
    ];

    protected function casts(): array
    {
        return [
            'group_notes' => 'array', 'practice_piano' => 'boolean',
            'learning_objectives' => 'array', 'learning_objectives_ar' => 'array',
            'learning_objectives_en' => 'array', 'order' => 'integer', 'duration' => 'integer',
        ];
    }

    public function localizedTitle(?string $locale = null): string
    {
        $locale ??= app()->getLocale();
        if ($locale === 'ar') {
            $title = $this->title_ar ?: $this->title;
            return is_string($title) && preg_match('/\p{Arabic}/u', $title) ? $title : 'درس موسيقي';
        }
        if ($locale !== $this->source_locale && $this->translation_status !== 'approved') {
            return $this->{'title_'.$this->source_locale} ?: $this->title;
        }

        return $this->{'title_'.$locale} ?: $this->title;
    }

    public function localizedDescription(?string $locale = null): ?string
    {
        $locale ??= app()->getLocale();
        if ($locale === 'ar') {
            $description = $this->description_ar ?: $this->description;
            return is_string($description) && preg_match('/\p{Arabic}/u', $description) ? $description : null;
        }
        if ($locale !== $this->source_locale && $this->translation_status !== 'approved') {
            return $this->{'description_'.$this->source_locale} ?: $this->description;
        }

        return $this->{'description_'.$locale} ?: $this->description;
    }

    public function localizedContent(?string $locale = null): ?string
    {
        $locale ??= app()->getLocale();
        if ($locale === 'ar') {
            $content = $this->content_ar ?: $this->content;
            return is_string($content) && preg_match('/\p{Arabic}/u', $content) ? $content : null;
        }
        if ($locale !== $this->source_locale && $this->translation_status !== 'approved') {
            return $this->{'content_'.$this->source_locale} ?: $this->content;
        }

        return $this->{'content_'.$locale} ?: $this->content;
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
