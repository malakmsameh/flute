<?php
namespace Database\Factories;
use App\Models\Question;
use App\Models\QuestionOption;
use Illuminate\Database\Eloquent\Factories\Factory;
/** @extends Factory<QuestionOption> */
class QuestionOptionFactory extends Factory
{
    public function definition(): array
    {
        return ['question_id'=>Question::factory(),'option_text'=>fake()->word(),'is_correct'=>false];
    }
}
