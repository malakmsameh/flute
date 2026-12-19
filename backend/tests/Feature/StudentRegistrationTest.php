<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class StudentRegistrationTest extends TestCase
{
    use RefreshDatabase;

    public function test_student_registration_requires_and_saves_an_age(): void
    {
        $registration = [
            'account_type' => 'student',
            'name' => 'Lina Nassar',
            'email' => 'lina@example.com',
            'password' => 'Student@123',
            'password_confirmation' => 'Student@123',
        ];

        $this->postJson('/api/v1/auth/student/register', $registration)
            ->assertUnprocessable()
            ->assertJsonValidationErrors('age');
        $this->postJson('/api/v1/auth/student/register', $registration + ['age' => 4])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('age');
        $this->postJson('/api/v1/auth/student/register', $registration + ['age' => 12])
            ->assertCreated()
            ->assertJsonPath('account.age', 12);

        $this->getJson('/api/v1/session')
            ->assertOk()
            ->assertJsonPath('data.age', 12);

        $this->assertDatabaseHas('users', ['email' => 'lina@example.com', 'age' => 12]);
        $this->assertSame(12, User::where('email', 'lina@example.com')->firstOrFail()->age);
    }
}
