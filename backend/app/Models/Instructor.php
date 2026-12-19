<?php

namespace App\Models;

use Illuminate\Contracts\Translation\HasLocalePreference;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

class Instructor extends Authenticatable implements HasLocalePreference
{
    use HasFactory, HasApiTokens, Notifiable;

    protected $fillable = [
        'name', 'email', 'password', 'phone', 'profile_image', 'bio',
        'experience_years', 'qualifications', 'certificate_path', 'approval_status', 'status',
        'approved_by_admin_id', 'approved_at', 'rejection_reason',
        'preferred_locale',
    ];

    protected $hidden = ['password', 'remember_token', 'certificate_path'];

    protected function casts(): array
    {
        return [
            'experience_years' => 'integer',
            'approved_at' => 'datetime',
            'password' => 'hashed',
        ];
    }

    public function preferredLocale(): string
    {
        return in_array($this->preferred_locale, ['ar', 'en'], true) ? $this->preferred_locale : 'ar';
    }

    public function approvedBy(): BelongsTo
    {
        return $this->belongsTo(Admin::class, 'approved_by_admin_id');
    }

    public function courses(): HasMany
    {
        return $this->hasMany(Course::class);
    }

    public function commissions(): HasMany
    {
        return $this->hasMany(Commission::class);
    }

    public function conversations(): HasMany
    {
        return $this->hasMany(Conversation::class);
    }

    public function categories(): BelongsToMany
    {
        return $this->belongsToMany(Category::class, 'instructor_categories')->withTimestamps();
    }
}
