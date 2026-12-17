<?php

namespace App\Support;

use App\Models\Admin;
use App\Models\Instructor;
use App\Models\User;

class AccountContext
{
    public static function account(): User|Instructor|Admin|null
    {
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
