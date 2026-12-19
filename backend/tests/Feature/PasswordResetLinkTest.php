<?php

namespace Tests\Feature;

use App\Models\Admin;
use App\Models\Instructor;
use App\Models\User;
use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Notification;
use Tests\TestCase;

class PasswordResetLinkTest extends TestCase
{
    use RefreshDatabase;

    public function test_reset_email_links_keep_the_selected_account_type(): void
    {
        Notification::fake();

        $accounts = [
            'student' => User::factory()->create(),
            'instructor' => Instructor::factory()->create(),
            'admin' => Admin::factory()->create(),
        ];

        foreach ($accounts as $accountType => $account) {
            $this->postJson('/api/v1/auth/forgot-password', [
                'account_type' => $accountType,
                'email' => $account->email,
            ])->assertOk();

            Notification::assertSentTo($account, ResetPassword::class, function (ResetPassword $notification) use ($account, $accountType): bool {
                parse_str((string) parse_url($notification->toMail($account)->actionUrl, PHP_URL_QUERY), $query);

                return ($query['email'] ?? null) === $account->email
                    && ($query['account_type'] ?? null) === $accountType
                    && isset($query['token']);
            });
        }
    }
}
