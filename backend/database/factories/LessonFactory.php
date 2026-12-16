<?php

namespace Database\Factories;

use App\Models\Course;
use App\Models\Lesson;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<Lesson> */
class LessonFactory extends Factory
{
    public function definition(): array
    {
        return [
            'course_id' => Course::factory(),
            'title' => fake()->sentence(5),
            'description' => fake()->paragraph(),
            'content' => fake()->paragraphs(3, true),
            'order' => 1,
            'duration' => fake()->numberBetween(300, 3600),
            'learning_objectives' => [fake()->sentence(), fake()->sentence()],
            'status' => 'draft',
        ];
    }
}
