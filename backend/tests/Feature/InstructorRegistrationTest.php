<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class InstructorRegistrationTest extends TestCase
{
    use RefreshDatabase;

    public function test_instructor_registration_saves_profile_fields_and_waits_for_review(): void
    {
        $this->postJson('/api/v1/auth/register', [
            'account_type' => 'instructor',
            'name' => 'Nadia Faris',
            'email' => 'nadia@example.com',
            'phone' => '+962700000000',
            'qualifications' => 'Classical piano teacher',
            'experience_years' => 8,
            'password' => 'Instructor@123',
            'password_confirmation' => 'Instructor@123',
        ])
            ->assertCreated()
            ->assertJsonPath('account_type', 'instructor')
            ->assertJsonPath('account.approval_status', 'pending');

        $this->assertDatabaseHas('instructors', [
            'email' => 'nadia@example.com',
            'phone' => '+962700000000',
            'qualifications' => 'Classical piano teacher',
            'experience_years' => 8,
            'approval_status' => 'pending',
        ]);
    }
}
