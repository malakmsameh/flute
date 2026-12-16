<?php

namespace Database\Factories;

use App\Models\Course;
use App\Models\Enrollment;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<Enrollment> */
class EnrollmentFactory extends Factory
{
    public function definition(): array
    {
        return [
            'user_id' => User::factory(),
            'course_id' => Course::factory(),
            'price_at_enrollment' => fake()->randomElement([0, 29.99, 49.99]),
            'currency' => 'USD',
            'enrolled_at' => now(),
            'completed_at' => null,
            'status' => 'pending',
        ];
    }
}
