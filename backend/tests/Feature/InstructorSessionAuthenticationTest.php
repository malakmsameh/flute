<?php

namespace Tests\Feature;

use App\Models\Instructor;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class InstructorSessionAuthenticationTest extends TestCase
{
    use RefreshDatabase;

    public function test_instructor_session_can_access_protected_profile_routes(): void
    {
        $student = User::factory()->create();
        $instructor = Instructor::factory()->approved()->create();

        $this->actingAs($student, 'web')
            ->postJson('/api/v1/auth/instructor/login', [
                'email' => $instructor->email,
                'password' => 'password',
            ])
            ->assertOk()
            ->assertJsonPath('data.role', 'instructor');

        $this->assertGuest('web');

        $this->getJson('/api/v1/session')
            ->assertOk()
            ->assertJsonPath('data.role', 'instructor');

        $this->getJson('/api/v1/profile')
            ->assertOk()
            ->assertJsonPath('account_type', 'instructor')
            ->assertJsonPath('profile.id', $instructor->id);
    }
}
