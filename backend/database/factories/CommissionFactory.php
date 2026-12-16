<?php
namespace Database\Factories;
use App\Models\Commission;
use App\Models\Enrollment;
use App\Models\Instructor;
use Illuminate\Database\Eloquent\Factories\Factory;
/** @extends Factory<Commission> */
class CommissionFactory extends Factory
{
    public function definition(): array
    {
        return ['enrollment_id'=>Enrollment::factory(),'instructor_id'=>Instructor::factory(),'gross_amount'=>49.99,'commission_rate'=>15,'commission_amount'=>7.50,'instructor_amount'=>42.49,'currency'=>'USD','status'=>'pending'];
    }
}
