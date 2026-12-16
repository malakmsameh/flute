<?php

namespace Database\Factories;

use App\Models\Instructor;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Facades\Hash;

/** @extends Factory<Instructor> */
class InstructorFactory extends Factory
{
    protected static ?string $password;

    public function definition(): array
    {
        return [
            'name' => fake()->name(),
            'email' => fake()->unique()->safeEmail(),
            'password' => static::$password ??= Hash::make('password'),
            'phone' => fake()->phoneNumber(),
            'profile_image' => null,
            'bio' => fake()->paragraph(),
            'experience_years' => fake()->numberBetween(1, 25),
            'qualifications' => fake()->sentence(),
            'approval_status' => 'pending',
            'status' => 'active',
            'preferred_locale' => 'ar',
            'approved_by_admin_id' => null,
            'approved_at' => null,
            'rejection_reason' => null,
        ];
    }

    public function approved(): static
    {
        return $this->state(fn () => [
            'approval_status' => 'approved',
            'approved_at' => now(),
        ]);
    }

    public function english(): static
    {
        return $this->state(fn () => ['preferred_locale' => 'en']);
    }
}
