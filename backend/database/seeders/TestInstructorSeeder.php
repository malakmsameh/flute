<?php

namespace Database\Seeders;

use App\Models\Admin;
use App\Models\Category;
use App\Models\Course;
use App\Models\Enrollment;
use App\Models\Instructor;
use App\Models\Lesson;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class TestInstructorSeeder extends Seeder
{
    public function run(): void
    {
        if (app()->environment('production')) {
            throw new \RuntimeException('Test instructor accounts are development-only.');
        }

        $admin = Admin::query()->where('email', 'admin@gmail.com')->first();

        if (! $admin) {
            throw new \RuntimeException('Run the development demo admin seeder before seeding the test instructor.');
        }

        $instructor = Instructor::query()->updateOrCreate(
            ['email' => 'test@gmail.com'],
            [
                'name' => 'المدرّس التجريبي',
                'password' => Hash::make('test@12345'),
                'phone' => null,
                'profile_image' => null,
                'bio' => 'حساب تجريبي للتحقق من مهام التدريس وإدارة الدورات.',
                'experience_years' => 1,
                'qualifications' => 'حساب تجريبي',
                'approval_status' => 'approved',
                'status' => 'active',
                'preferred_locale' => 'ar',
                'approved_by_admin_id' => $admin->id,
                'approved_at' => now(),
                'rejection_reason' => null,
            ]
        );

        $students = collect([
            ['name' => 'الطالب التجريبي الأول', 'email' => 'student.test1@gmail.com', 'password' => 'student.test1@12345'],
            ['name' => 'الطالب التجريبي الثاني', 'email' => 'student.test2@gmail.com', 'password' => 'student.test2@12345'],
        ])->map(fn (array $student) => User::query()->updateOrCreate(
            ['email' => $student['email']],
            [
                'name' => $student['name'],
                'password' => Hash::make($student['password']),
                'phone' => null,
                'profile_image' => null,
                'status' => 'active',
                'preferred_locale' => 'ar',
                'email_verified_at' => now(),
            ]
        ));

        $courses = collect([
            [
                'slug' => 'piano',
                'title' => 'Piano Foundations with Test Instructor',
                'title_ar' => 'أساسيات البيانو مع المدرّس التجريبي',
                'description' => 'A practical beginner course covering posture, notes, rhythm, and simple pieces.',
                'description_ar' => 'دورة عملية للمبتدئين تشمل الجلسة الصحيحة والنغمات والإيقاع والمقطوعات البسيطة.',
                'level' => 'beginner',
            ],
            [
                'slug' => 'oud',
                'title' => 'Oud Practice and Technique',
                'title_ar' => 'تقنيات العزف والتدريب على العود',
                'description' => 'Build a daily practice routine and learn core oud techniques step by step.',
                'description_ar' => 'أنشئ روتين تدريب يومي وتعلّم تقنيات العود الأساسية خطوة بخطوة.',
                'level' => 'intermediate',
            ],
            [
                'slug' => 'music-theory',
                'title' => 'Essential Music Theory',
                'title_ar' => 'أساسيات النظرية الموسيقية',
                'description' => 'Understand scales, intervals, rhythm, and how they apply to playing music.',
                'description_ar' => 'تعرّف إلى السلالم والفواصل والإيقاع وتطبيقها في العزف.',
                'level' => 'beginner',
            ],
        ])->map(function (array $data) use ($instructor, $admin) {
            $category = Category::query()->where('slug', $data['slug'])->firstOrFail();

            return Course::query()->updateOrCreate(
                ['instructor_id' => $instructor->id, 'title' => $data['title']],
                [
                    'category_id' => $category->id,
                    'description' => $data['description'],
                    'title_en' => $data['title'],
                    'title_ar' => $data['title_ar'],
                    'description_en' => $data['description'],
                    'description_ar' => $data['description_ar'],
                    'source_locale' => 'en',
                    'translation_status' => 'approved',
                    'is_featured' => false,
                    'price' => 0,
                    'currency' => 'JOD',
                    'level' => $data['level'],
                    'status' => 'published',
                    'submitted_at' => now(),
                    'reviewed_at' => now(),
                    'reviewed_by_admin_id' => $admin->id,
                    'admin_feedback' => null,
                ]
            );
        });

        $lessonPlans = [
            'piano' => [
                ['التعرّف إلى لوحة المفاتيح', 'تعرّف إلى ترتيب المفاتيح البيضاء والسوداء ومواقع النغمات الأساسية.', 'ابدأ بتحديد مجموعات المفاتيح السوداء. اعثر على نغمة دو في كل مجموعة، ثم اعزف دو وري ومي ببطء باستخدام اليد اليمنى.', ['تمييز مجموعات المفاتيح السوداء', 'تحديد نغمات دو وري ومي']],
                ['الجلوس ووضع اليدين', 'تعلّم وضعية مريحة تساعدك على العزف والتحكم بالأصابع.', 'اجلس باعتدال واجعل الساعدين مستويين تقريباً مع لوحة المفاتيح. ضع الأصابع بشكل منحني، ثم اعزف خمس نغمات متتالية ببطء مع الحفاظ على استرخاء الكتفين.', ['اتخاذ وضعية جلوس مريحة', 'العزف بأصابع مسترخية']],
                ['إيقاع بسيط ولحن قصير', 'اجمع بين النغمات والإيقاع في تمرين موسيقي قصير.', 'عدّ إلى أربعة بانتظام، ثم اعزف دو وري ومي وفا صعوداً وهبوطاً. كرر التمرين ببطء، وحاول الحفاظ على تساوي زمن كل نغمة.', ['الحفاظ على نبض ثابت', 'أداء تمرين لحني قصير']],
            ],
            'oud' => [
                ['التعرّف إلى العود وريشته', 'تعرّف إلى أجزاء العود وطريقة إمساك الريشة بأمان وراحة.', 'أمسك العود بحيث يستقر على الفخذ، وثبّت الرقبة بيدك اليسرى من دون ضغط. أمسك الريشة براحة، وجرّب ضربات هادئة إلى الأسفل ثم إلى الأعلى على وتر مفتوح.', ['معرفة أجزاء العود الأساسية', 'إمساك الريشة بوضع مريح']],
                ['الأوتار المفتوحة والضربات', 'تدرّب على إخراج صوت واضح ومتوازن من الأوتار المفتوحة.', 'اعزف كل وتر مفتوح على حدة، واستمع إلى اختلاف طبقته. كرر الضربات إلى الأسفل والأعلى ببطء، ثم بدّل بين وترين مع إبقاء الإيقاع ثابتاً.', ['العزف على الأوتار المفتوحة', 'تنظيم الضربات إلى الأعلى والأسفل']],
                ['تمرين إيقاعي أول', 'طبّق نمطاً إيقاعياً بسيطاً على وتر واحد ثم على وترين.', 'استخدم نمط ضربة طويلة تتبعها ضربتان قصيرتان. كرر النمط مع العد بصوت مسموع، ثم طبّقه على وترين مع الحفاظ على وضوح كل ضربة.', ['تكرار نمط إيقاعي بسيط', 'تبديل الأوتار مع ثبات الإيقاع']],
            ],
            'music-theory' => [
                ['النغمة والدرجة الموسيقية', 'افهم الفرق بين النغمة والدرجة وتعرّف إلى أسماء النغمات الأساسية.', 'اقرأ أسماء دو وري ومي وفا وصل ولا وسي بالترتيب. استمع إلى نغمتين مختلفتين، ولاحظ أن تغيير الدرجة يغيّر إحساس اللحن.', ['ترتيب أسماء النغمات الأساسية', 'تمييز اختلاف درجات النغمات']],
                ['الإيقاع والنبض', 'تعرّف إلى النبض المنتظم والقيم الزمنية للنغمات.', 'انقر بيدك نبضاً منتظماً وعدّ إلى أربعة. صفّق مرة على كل نبضة، ثم صفّق مرة كل نبضتين مع استمرار العد.', ['الحفاظ على نبض منتظم', 'تمييز النبضات الطويلة والقصيرة']],
                ['السلم الموسيقي الأول', 'اكتشف كيف تنتظم النغمات في سلم موسيقي بسيط.', 'اعزف أو أنشد نغمات سلم دو الكبير صعوداً من دو إلى دو، ثم عُد هبوطاً. انتبه إلى ترتيب النغمات واستمع إلى اكتمال السلم عند العودة إلى دو.', ['ترتيب نغمات سلم دو الكبير', 'أداء السلم صعوداً وهبوطاً']],
            ],
        ];

        foreach ($courses as $course) {
            $course->loadMissing('category');

            foreach ($lessonPlans[$course->category->slug] ?? [] as $index => [$title, $description, $content, $objectives]) {
                Lesson::query()->updateOrCreate(
                    ['course_id' => $course->id, 'order' => $index + 1],
                    [
                        'title' => $title,
                        'title_ar' => $title,
                        'title_en' => null,
                        'description' => $description,
                        'description_ar' => $description,
                        'description_en' => null,
                        'content' => $content,
                        'content_ar' => $content,
                        'content_en' => null,
                        'learning_objectives' => $objectives,
                        'learning_objectives_ar' => $objectives,
                        'learning_objectives_en' => null,
                        'duration' => 600 + ($index * 180),
                        'source_locale' => 'ar',
                        'translation_status' => 'approved',
                        'status' => 'published',
                    ]
                );
            }
        }

        // Free courses are immediately active; this gives both students real access
        // to course content and provides a working instructor enrollment roster.
        foreach ($courses as $index => $course) {
            $student = $students[$index % $students->count()];
            Enrollment::query()->updateOrCreate(
                ['user_id' => $student->id, 'course_id' => $course->id],
                [
                    'price_at_enrollment' => 0,
                    'currency' => $course->currency,
                    'enrolled_at' => now(),
                    'completed_at' => null,
                    'status' => 'active',
                ]
            );
        }
    }
}
