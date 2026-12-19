<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasManyThrough;

class Course extends Model
{
    use HasFactory;

    protected $fillable = [
        'instructor_id', 'category_id', 'title', 'description', 'thumbnail',
        'price', 'currency', 'level', 'status', 'title_ar', 'title_en',
        'description_ar', 'description_en', 'source_locale', 'translation_status',
        'is_featured', 'submitted_at', 'reviewed_at', 'reviewed_by_admin_id', 'admin_feedback',
    ];

    protected function casts(): array
    {
        return [
            'price' => 'decimal:2',
            'is_featured' => 'boolean',
            'submitted_at' => 'datetime',
            'reviewed_at' => 'datetime',
        ];
    }

    public function localizedTitle(?string $locale = null): string
    {
        $locale ??= app()->getLocale();
        if ($locale === 'ar') {
            $title = $this->title_ar ?: $this->title;
            return is_string($title) && preg_match('/\p{Arabic}/u', $title) ? $title : 'دورة موسيقية';
        }
        if ($locale !== $this->source_locale && $this->translation_status !== 'approved') {
            return $this->{'title_'.$this->source_locale} ?: $this->title;
        }

        return $this->{'title_'.$locale} ?: $this->title;
    }

    public function localizedDescription(?string $locale = null): string
    {
        $locale ??= app()->getLocale();
        if ($locale === 'ar') {
            $description = $this->description_ar ?: $this->description;
            return is_string($description) && preg_match('/\p{Arabic}/u', $description) ? $description : 'لا يتوفر وصف عربي لهذه الدورة حالياً.';
        }
        if ($locale !== $this->source_locale && $this->translation_status !== 'approved') {
            return $this->{'description_'.$this->source_locale} ?: $this->description;
        }

        return $this->{'description_'.$locale} ?: $this->description;
    }

    public function instructor(): BelongsTo
    {
        return $this->belongsTo(Instructor::class);
    }

    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class);
    }

    public function reviewedByAdmin(): BelongsTo
    {
        return $this->belongsTo(Admin::class, 'reviewed_by_admin_id');
    }

    public function lessons(): HasMany
    {
        return $this->hasMany(Lesson::class);
    }

    public function enrollments(): HasMany
    {
        return $this->hasMany(Enrollment::class);
    }

    public function conversations(): HasMany
    {
        return $this->hasMany(Conversation::class);
    }

    public function reviews(): HasManyThrough
    {
        return $this->hasManyThrough(Review::class, Enrollment::class, 'course_id', 'enrollment_id')
            ->where('reviews.is_hidden', false);
    }
}
