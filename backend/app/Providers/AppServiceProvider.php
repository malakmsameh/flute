<?php

namespace App\Providers;

use App\Models\Admin;
use App\Models\Instructor;
use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        //
    }

    public function boot(): void
    {
        ResetPassword::createUrlUsing(function (object $notifiable, string $token): string {
            $frontendUrl = rtrim(env('FRONTEND_URL', 'http://localhost:5173'), '/');
            $accountType = match (true) {
                $notifiable instanceof Instructor => 'instructor',
                $notifiable instanceof Admin => 'admin',
                default => 'student',
            };
            $query = http_build_query([
                'token' => $token,
                'email' => $notifiable->getEmailForPasswordReset(),
                'account_type' => $accountType,
            ]);

            return $frontendUrl.'/reset-password?'.$query;
        });
    }
}
