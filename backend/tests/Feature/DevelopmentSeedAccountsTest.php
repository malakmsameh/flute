<?php

namespace Tests\Feature;

use App\Models\Admin;
use App\Models\Instructor;
use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class DevelopmentSeedAccountsTest extends TestCase
{
    use RefreshDatabase;

    public function test_development_accounts_are_repeatable_hashed_and_authenticate_on_their_guards(): void
    {
        $this->seed(DatabaseSeeder::class);
        $this->seed(DatabaseSeeder::class);

        $this->assertSame(1, Admin::query()->where('email', 'admin@example.com')->count());
        $this->assertSame(3, Instructor::query()->whereIn('email', [
            'test1@gmail.com',
            'test2@gmail.com',
            'test3@gmail.com',
        ])->count());
        $this->assertSame(2, User::query()->whereIn('email', [
            'std1@gmail.com',
            'std2@gmail.com',
        ])->count());

        $this->assertTrue(Hash::check('admin@12345', Admin::query()->where('email', 'admin@example.com')->firstOrFail()->password));
        $this->assertTrue(Hash::check('test@12345', Instructor::query()->where('email', 'test1@gmail.com')->firstOrFail()->password));
        $this->assertTrue(Hash::check('std@12345', User::query()->where('email', 'std1@gmail.com')->firstOrFail()->password));

        $this->assertTrue(Auth::guard('admin')->attempt(['email' => 'admin@example.com', 'password' => 'admin@12345']));
        Auth::guard('admin')->logout();
        $this->assertTrue(Auth::guard('instructor')->attempt(['email' => 'test1@gmail.com', 'password' => 'test@12345']));
        Auth::guard('instructor')->logout();
        $this->assertTrue(Auth::guard('web')->attempt(['email' => 'std1@gmail.com', 'password' => 'std@12345']));
    }
}
