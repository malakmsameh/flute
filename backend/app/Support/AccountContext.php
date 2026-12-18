<?php

namespace App\Support;

use App\Models\Admin;
use App\Models\Instructor;
use App\Models\User;

class AccountContext
{
    public static function account(): User|Instructor|Admin|null
    {
        // Sanctum puts the signed-in account on the current request.
        $account = request()->user();

        if ($account instanceof User || $account instanceof Instructor || $account instanceof Admin) {
            return $account;
        }

        // Keep the old guards working for routes that still use sessions.
        return LocalePreference::account();
    }

    public static function type(): ?string
    {
        $account = self::account();

        return $account instanceof Admin ? 'admin'
            : ($account instanceof Instructor ? 'instructor'
            : ($account instanceof User ? 'student' : null));
    }

    public static function requireAccount(): User|Instructor|Admin
    {
        $account = self::account();

        abort_if($account === null, 401, 'Unauthenticated.');

        return $account;
    }
}