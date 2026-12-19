<?php

namespace Database\Seeders;

use App\Models\Admin;
use App\Models\Category;
use App\Models\Course;
use App\Models\Enrollment;
use App\Models\Instructor;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DemoAccountsSeeder extends Seeder
{
    public function run(): void
    {
        if (app()->environment('production')) {
            throw new \RuntimeException('Demo accounts are development-only and cannot be seeded in production.');
        }

        $admin = Admin::query()->updateOrCreate(
            ['email' => 'admin@gmail.com'],
            [
                'name' => 'Demo Admin',
                'password' => Hash::make('admin@12345'),
                'status' => 'active',
                'preferred_locale' => 'ar',
            ]
        );

        $instructor = Instructor::query()->updateOrCreate(
            ['email' => 'maya@gmail.com'],
            [
                'name' => 'Maya Haddad',
                'password' => Hash::make('maya@12345'),
                'phone' => null,
                'profile_image' => null,
                'bio' => 'Piano teacher focused on clear, beginner-friendly lessons.',
                'experience_years' => 6,
                'qualifications' => 'Music teaching diploma',
                'approval_status' => 'approved',
                'status' => 'active',
                'preferred_locale' => 'ar',
                'approved_by_admin_id' => $admin->id,
                'approved_at' => now(),
                'rejection_reason' => null,
            ]
        );

        $students = collect([
            ['name' => 'Amina Saleh', 'email' => 'amina@gmail.com', 'password' => 'amina@12345'],
            ['name' => 'Sami Nasser', 'email' => 'sami@gmail.com', 'password' => 'sami@12345'],
        ])->map(fn (array $student) => User::query()->updateOrCreate(
            ['email' => $student['email']],
            [
                'name' => $student['name'],
                'password' => Hash::make($student['password']),
                'status' => 'active',
                'preferred_locale' => 'ar',
                'email_verified_at' => now(),
            ]
        ));

        $piano = Category::query()->updateOrCreate(
            ['slug' => 'piano'],
            [
                'name' => 'Piano',
                'name_en' => 'Piano',
                'name_ar' => 'بيانو',
                'description' => 'Learn to play piano.',
                'description_en' => 'Learn to play piano.',
                'description_ar' => 'تعلّم العزف على البيانو.',
                'category_type' => 'instrument',
                'status' => 'active',
            ]
        );

        $musicTheory = Category::query()->updateOrCreate(
            ['slug' => 'music-theory'],
            [
                'name' => 'Music Theory',
                'name_en' => 'Music Theory',
                'name_ar' => 'النظرية الموسيقية',
                'description' => 'Learn the foundations of music theory.',
                'description_en' => 'Learn the foundations of music theory.',
                'description_ar' => 'تعلّم أساسيات النظرية الموسيقية.',
                'category_type' => 'subject',
                'status' => 'active',
            ]
        );

        $instructor->categories()->syncWithoutDetaching([$piano->id, $musicTheory->id]);

        $courseData = [
            [
                'category' => $piano,
                'title' => 'Piano Basics with Maya',
                'title_ar' => 'أساسيات البيانو مع مايا',
                'description' => 'A beginner-friendly introduction to piano.',
                'description_ar' => 'مقدمة مناسبة للمبتدئين لتعلّم البيانو.',
                'price' => 0,
                'level' => 'beginner',
            ],
            [
                'category' => $musicTheory,
                'title' => 'Music Theory for Beginners with Maya',
                'title_ar' => 'النظرية الموسيقية للمبتدئين مع مايا',
                'description' => 'A clear introduction to rhythm, notes, and basic notation.',
                'description_ar' => 'مقدمة مبسطة للإيقاع والنغمات وقراءة النوتة.',
                'price' => 19.99,
                'level' => 'beginner',
            ],
        ];

        $courses = collect($courseData)->map(fn (array $data) => Course::query()->updateOrCreate(
            ['instructor_id' => $instructor->id, 'title' => $data['title']],
            [
                'category_id' => $data['category']->id,
                'description' => $data['description'],
                'title_en' => $data['title'],
                'title_ar' => $data['title_ar'],
                'description_en' => $data['description'],
                'description_ar' => $data['description_ar'],
                'source_locale' => 'en',
                'translation_status' => 'approved',
                'is_featured' => false,
                'price' => $data['price'],
                'currency' => 'USD',
                'level' => $data['level'],
                'status' => 'published',
                'submitted_at' => now(),
                'reviewed_at' => now(),
                'reviewed_by_admin_id' => $admin->id,
                'admin_feedback' => null,
            ]
        ));

        $freeCourse = $courses->firstWhere('price', '0.00') ?? $courses->firstWhere('price', 0);

        Enrollment::query()->updateOrCreate(
            ['user_id' => $students->first()->id, 'course_id' => $freeCourse->id],
            [
                'price_at_enrollment' => 0,
                'currency' => $freeCourse->currency,
                'enrolled_at' => now(),
                'completed_at' => null,
                'status' => 'active',
            ]
        );
    }
}
