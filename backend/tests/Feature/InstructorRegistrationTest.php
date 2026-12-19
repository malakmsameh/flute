<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class InstructorRegistrationTest extends TestCase
{
    use RefreshDatabase;

    public function test_instructor_registration_saves_profile_fields_and_waits_for_review(): void
    {
        Storage::fake('local');

        $certificate = UploadedFile::fake()->create('certificate.pdf', 100, 'application/pdf');

        $this->post('/api/v1/auth/register', [
            'account_type' => 'instructor',
            'name' => 'Nadia Faris',
            'email' => 'nadia@example.com',
            'phone' => '+962700000000',
            'qualifications' => 'Classical piano teacher',
            'experience_years' => 8,
            'password' => 'Instructor@123',
            'password_confirmation' => 'Instructor@123',
            'certificate' => $certificate,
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
