<?php
namespace Database\Factories;
use App\Models\Enrollment;
use App\Models\InstructorReview;
use Illuminate\Database\Eloquent\Factories\Factory;
/** @extends Factory<InstructorReview> */
class InstructorReviewFactory extends Factory
{
    public function definition(): array
    {
        return ['enrollment_id'=>Enrollment::factory(),'rating'=>fake()->numberBetween(1,5),'comment'=>fake()->optional()->sentence()];
    }
}
