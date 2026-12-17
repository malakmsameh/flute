<?php

namespace Tests\Feature;

use App\Models\Admin;
use App\Models\Instructor;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Auth;
use Tests\TestCase;

class LocalePreferenceTest extends TestCase
{
    use RefreshDatabase;

    public function test_a_new_visitor_defaults_to_arabic_and_can_switch_before_login(): void
    {
        $this->getJson('/api/preferences/locale')
            ->assertOk()
            ->assertJson(['locale' => 'ar', 'authenticated' => false])
            ->assertHeader('Content-Language', 'ar');

        $this->getJson('/api/preferences/locale', ['X-Locale' => 'en'])
            ->assertOk()
            ->assertJson(['locale' => 'en', 'authenticated' => false])
            ->assertHeader('Content-Language', 'en');

        $this->putJson('/api/preferences/locale', ['locale' => 'en'])
            ->assertOk()
            ->assertJson(['locale' => 'en', 'authenticated' => false])
            ->assertHeader('Content-Language', 'en');

        $this->getJson('/api/preferences/locale')
            ->assertOk()
            ->assertJson(['locale' => 'en', 'authenticated' => false]);
    }

    public function test_authenticated_account_locale_is_restored_and_updated_for_each_guard(): void
    {
        $accounts = [
            ['admin', Admin::factory()->create(['preferred_locale' => 'en'])],
            ['instructor', Instructor::factory()->create(['preferred_locale' => 'en'])],
            ['web', User::factory()->create(['preferred_locale' => 'en'])],
        ];

        foreach ($accounts as [$guard, $account]) {
            foreach (['admin', 'instructor', 'web'] as $candidateGuard) {
                Auth::guard($candidateGuard)->logout();
            }

            $this->actingAs($account, $guard)
                ->getJson('/api/preferences/locale')
                ->assertOk()
                ->assertJson(['locale' => 'en', 'authenticated' => true])
                ->assertHeader('Content-Language', 'en');

            $this->putJson('/api/preferences/locale', ['locale' => 'ar'])
                ->assertOk()
                ->assertJson(['locale' => 'ar', 'authenticated' => true])
                ->assertHeader('Content-Language', 'ar');

            $this->assertDatabaseHas($account->getTable(), [
                'id' => $account->id,
                'preferred_locale' => 'ar',
                'name' => $account->name,
            ]);
        }
    }

    public function test_guest_keeps_selected_locale_after_account_logout(): void
    {
        $user = User::factory()->create(['preferred_locale' => 'en']);

        $this->actingAs($user, 'web')
            ->getJson('/api/preferences/locale')
            ->assertJson(['locale' => 'en', 'authenticated' => true]);

        $this->putJson('/api/preferences/locale', ['locale' => 'en'])
            ->assertJson(['locale' => 'en', 'authenticated' => true]);

        auth()->guard('web')->logout();

        $this->getJson('/api/preferences/locale')
            ->assertOk()
            ->assertJson(['locale' => 'en', 'authenticated' => false]);
    }

    public function test_invalid_locale_is_rejected(): void
    {
        $this->putJson('/api/preferences/locale', ['locale' => 'fr'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('locale')
            ->assertJsonPath('errors.locale.0', 'القيمة المحددة لـ اللغة غير صالحة.');
    }
}
