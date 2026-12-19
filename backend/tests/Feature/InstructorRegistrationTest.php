<?php

namespace Tests\Feature;

use App\Models\Admin;
use App\Models\Instructor;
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

        $instructor = Instructor::query()->where('email', 'nadia@example.com')->firstOrFail();
        $this->actingAs(Admin::factory()->create(), 'admin')
            ->getJson('/api/v1/instructors?approval_status=pending')
            ->assertOk()
            ->assertJsonPath('data.0.certificate_available', true);

        $response = $this->get("/api/v1/instructors/{$instructor->id}/certificate");

        $response->assertOk();
        $this->assertStringContainsString('inline', $response->headers->get('Content-Disposition'));
    }

    public function test_instructor_registration_rejects_a_non_jordanian_phone_number(): void
    {
        Storage::fake('local');

        $this->post('/api/v1/auth/register', [
            'account_type' => 'instructor',
            'name' => 'Nadia Faris',
            'email' => 'nadia@example.com',
            'phone' => '12345',
            'qualifications' => 'Classical piano teacher',
            'experience_years' => 8,
            'password' => 'Instructor@123',
            'password_confirmation' => 'Instructor@123',
            'certificate' => UploadedFile::fake()->create('certificate.pdf', 100, 'application/pdf'),
        ])->assertUnprocessable()->assertJsonValidationErrors('phone');
    }
}
