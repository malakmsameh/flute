<?php
namespace Database\Factories;
use App\Models\Badge;
use Illuminate\Database\Eloquent\Factories\Factory;
/** @extends Factory<Badge> */
class BadgeFactory extends Factory
{
    public function definition(): array
    {
        return ['name'=>fake()->unique()->words(2,true),'description'=>fake()->sentence(),'image'=>null,'criteria'=>fake()->sentence()];
    }
}
