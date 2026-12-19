<?php
namespace Database\Factories;
use App\Models\Question;
use App\Models\Quiz;
use Illuminate\Database\Eloquent\Factories\Factory;
/** @extends Factory<Question> */
class QuestionFactory extends Factory
{
    public function definition(): array
    {
        return ['quiz_id'=>Quiz::factory(),'question_text'=>fake()->sentence().'?', 'question_type'=>'multiple_choice','difficulty'=>'medium','marks'=>10,'explanation'=>fake()->sentence(),'order'=>1];
    }
}
