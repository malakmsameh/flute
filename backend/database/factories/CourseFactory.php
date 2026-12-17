<?php

namespace Database\Factories;

use App\Models\Category;
use App\Models\Course;
use App\Models\Instructor;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<Course> */
class CourseFactory extends Factory
{
    public function definition(): array
    {
        return [
            'instructor_id' => Instructor::factory(),
            'category_id' => Category::factory(),
            'title' => fake()->sentence(4),
            'description' => fake()->paragraph(),
            'source_locale' => 'en',
            'translation_status' => 'not_requested',
            'is_featured' => false,
            'thumbnail' => null,
            'price' => fake()->randomElement([0, 29.99, 49.99, 79.99]),
            'currency' => 'USD',
            'level' => fake()->randomElement(['beginner', 'intermediate', 'advanced']),
            'status' => 'draft',
        ];
    }
}
