<?php
namespace Database\Factories;
use App\Models\Enrollment;
use App\Models\Payment;
use Illuminate\Database\Eloquent\Factories\Factory;
/** @extends Factory<Payment> */
class PaymentFactory extends Factory
{
    public function definition(): array
    {
        return ['enrollment_id'=>Enrollment::factory(),'amount'=>49.99,'currency'=>'USD','payment_method'=>'card','transaction_id'=>fake()->unique()->uuid(),'gateway_reference'=>fake()->unique()->uuid(),'status'=>'pending','paid_at'=>null];
    }
}
