<?php
namespace Database\Factories;
use App\Models\Question;
use App\Models\QuizAnswer;
use App\Models\QuizAttempt;
use Illuminate\Database\Eloquent\Factories\Factory;
/** @extends Factory<QuizAnswer> */
class QuizAnswerFactory extends Factory
{
    public function definition(): array
    {
        return ['attempt_id'=>QuizAttempt::factory(),'question_id'=>Question::factory(),'selected_option_id'=>null,'answer_text'=>null,'marks_awarded'=>null,'is_correct'=>null,'ai_suggested_marks'=>null,'grading_feedback'=>null];
    }
}
