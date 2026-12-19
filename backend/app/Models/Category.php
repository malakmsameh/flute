<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Category extends Model
{
    use HasFactory;

    protected $fillable = [
        'name', 'slug', 'description', 'image', 'status', 'category_type',
        'name_ar', 'name_en', 'description_ar', 'description_en',
    ];

    public function localizedName(?string $locale = null): string
    {
        $locale ??= app()->getLocale();
        if ($locale === 'ar') {
            return $this->name_ar ?: 'تصنيف موسيقي';
        }

        return $this->{'name_'.$locale} ?: $this->name;
    }

    public function localizedDescription(?string $locale = null): ?string
    {
        $locale ??= app()->getLocale();
        if ($locale === 'ar') {
            return $this->description_ar;
        }

        return $this->{'description_'.$locale} ?: $this->description;
    }

    public function courses(): HasMany
    {
        return $this->hasMany(Course::class);
    }

    public function instructors(): BelongsToMany
    {
        return $this->belongsToMany(Instructor::class, 'instructor_categories')->withTimestamps();
    }
}
