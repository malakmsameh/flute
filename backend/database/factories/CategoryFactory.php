<?php

namespace Database\Factories;

use App\Models\Category;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/** @extends Factory<Category> */
class CategoryFactory extends Factory
{
    public function definition(): array
    {
        $name = fake()->unique()->words(2, true);
        return [
            'name' => ucwords($name),
            'slug' => Str::slug($name),
            'description' => fake()->sentence(),
            'category_type' => 'instrument',
            'name_ar' => null,
            'name_en' => ucwords($name),
            'description_ar' => null,
            'description_en' => fake()->sentence(),
            'image' => null,
            'status' => 'active',
        ];
    }
}
