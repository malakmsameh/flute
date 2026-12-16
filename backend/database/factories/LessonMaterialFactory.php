<?php

namespace Database\Factories;

use App\Models\Lesson;
use App\Models\LessonMaterial;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<LessonMaterial> */
class LessonMaterialFactory extends Factory
{
    public function definition(): array
    {
        return [
            'lesson_id' => Lesson::factory(),
            'title' => fake()->sentence(3),
            'material_type' => 'document',
            'disk' => 'public',
            'file_path' => 'lesson-materials/example.pdf',
            'original_filename' => 'example.pdf',
            'mime_type' => 'application/pdf',
            'file_size' => fake()->numberBetween(1000, 500000),
            'order' => 1,
        ];
    }
}
