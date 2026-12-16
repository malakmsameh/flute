<?php
namespace Database\Factories;
use App\Models\Certificate;
use App\Models\Enrollment;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;
/** @extends Factory<Certificate> */
class CertificateFactory extends Factory
{
    public function definition(): array
    {
        return ['enrollment_id'=>Enrollment::factory(),'certificate_number'=>'CERT-'.Str::upper(Str::random(10)),'issued_at'=>now(),'certificate_url'=>null];
    }
}
