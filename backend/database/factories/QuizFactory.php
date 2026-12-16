<?php

namespace Database\Factories;

use App\Models\Lesson;
use App\Models\Quiz;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<Quiz> */
class QuizFactory extends Factory
{
    public function definition(): array
    {
        return [
            'lesson_id' => Lesson::factory(),
            'title' => fake()->sentence(4),
            'description' => fake()->sentence(),
            'passing_score' => 70,
            'total_marks' => 100,
            'time_limit' => 30,
            'generated_by_ai' => false,
            'status' => 'draft',
        ];
    }
}
