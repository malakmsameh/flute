<?php

namespace App\Models;

use Illuminate\Contracts\Translation\HasLocalePreference;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

class Admin extends Authenticatable implements HasLocalePreference
{
    use HasFactory, HasApiTokens, Notifiable;

    protected $fillable = ['name', 'email', 'password', 'status', 'preferred_locale'];

    protected $hidden = ['password', 'remember_token'];

    protected function casts(): array
    {
        return ['password' => 'hashed'];
    }

    public function preferredLocale(): string
    {
        return in_array($this->preferred_locale, ['ar', 'en'], true) ? $this->preferred_locale : 'ar';
    }

    public function approvedInstructors(): HasMany
    {
        return $this->hasMany(Instructor::class, 'approved_by_admin_id');
    }

    public function reviewedCourses(): HasMany
    {
        return $this->hasMany(Course::class, 'reviewed_by_admin_id');
    }
}
