<?php

namespace App\Support;

use App\Models\Admin;
use App\Models\Instructor;
use App\Models\User;
use Illuminate\Support\Facades\Auth;

class LocalePreference
{
    public const SUPPORTED = ['ar', 'en'];

    public static function account(): User|Instructor|Admin|null
    {
        foreach ([
            'admin' => Admin::class,
            'instructor' => Instructor::class,
            'web' => User::class,
        ] as $guard => $model) {
            $account = Auth::guard($guard)->user();

            if ($account instanceof $model) {
                return $account;
            }
        }

        return null;
    }

    public static function isSupported(mixed $locale): bool
    {
        return is_string($locale) && in_array($locale, self::SUPPORTED, true);
    }
}
