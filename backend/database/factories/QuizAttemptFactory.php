<?php
namespace Database\Factories;
use App\Models\Quiz;
use App\Models\QuizAttempt;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;
/** @extends Factory<QuizAttempt> */
class QuizAttemptFactory extends Factory
{
    public function definition(): array
    {
        return ['quiz_id'=>Quiz::factory(),'user_id'=>User::factory(),'attempt_number'=>1,'score'=>null,'total_marks'=>100,'started_at'=>now(),'submitted_at'=>null,'status'=>'in_progress'];
    }
}
