<?php

namespace Database\Seeders;

use App\Models\Admin;
use App\Models\Badge;
use App\Models\Category;
use App\Models\Certificate;
use App\Models\Commission;
use App\Models\Conversation;
use App\Models\Course;
use App\Models\Enrollment;
use App\Models\Instructor;
use App\Models\InstructorMeeting;
use App\Models\InstructorReview;
use App\Models\Lesson;
use App\Models\LessonMaterial;
use App\Models\LessonProgress;
use App\Models\Message;
use App\Models\Payment;
use App\Models\Question;
use App\Models\QuestionOption;
use App\Models\Quiz;
use App\Models\QuizAnswer;
use App\Models\QuizAttempt;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        if (app()->environment('production')) {
            throw new \RuntimeException('Development demo data cannot be seeded in production.');
        }

        $admin = Admin::query()->updateOrCreate(
            ['email' => 'admin@example.com'],
            [
                'name' => 'مدير المنصة',
                'password' => Hash::make('Admin@12345'),
                'status' => 'active',
                'preferred_locale' => 'ar',
            ]
        );

        $categoryData = [
            ['piano', 'Piano', 'بيانو', 'instrument'],
            ['guitar', 'Guitar', 'قيتار', 'instrument'],
            ['cello', 'Cello', 'تشيلو', 'instrument'],
            ['melodica', 'Melodica', 'ميلوديكا', 'instrument'],
            ['drums', 'Drums', 'طبول', 'instrument'],
            ['riq', 'Riq', 'رق', 'instrument'],
            ['flute', 'Flute', 'فلوت', 'instrument'],
            ['violin', 'Violin', 'كمان', 'instrument'],
            ['oud', 'Oud', 'عود', 'instrument'],
            ['accordion', 'Accordion', 'أكورديون', 'instrument'],
            ['qanun', 'Qanun', 'قانون', 'instrument'],
            ['rababa', 'Rababa', 'ربابة', 'instrument'],
            ['qirba', 'Qirba (Bagpipe)', 'قربة', 'instrument'],
            ['tabla', 'Tabla', 'طبلة', 'instrument'],
            ['daf', 'Daf', 'دف', 'instrument'],
            ['nay', 'Nay', 'ناي', 'instrument'],
            ['music-theory', 'Music Theory', 'النظرية الموسيقية', 'subject'],
        ];
        $categories = collect($categoryData)->map(function (array $data) {
            [$slug, $nameEn, $nameAr, $categoryType] = $data;

            return Category::query()->updateOrCreate(
                ['slug' => $slug],
                [
                    'name' => $nameEn,
                    'name_en' => $nameEn,
                    'name_ar' => $nameAr,
                    'description' => "Learn {$nameEn} from experienced instructors.",
                    'description_en' => "Learn {$nameEn} from experienced instructors.",
                    'description_ar' => "تعلّم {$nameAr} مع مدرّسين ذوي خبرة.",
                    'image' => null,
                    'status' => 'active',
                    'category_type' => $categoryType,
                ]
            );
        });

        // Keep legacy Voice catalog data intact, but remove it from the active catalog.
        Category::query()->where('slug', 'voice')->update(['status' => 'inactive']);

        $approvedInstructors = collect([
            ['name' => 'مايا روسي', 'email' => 'instructor1@example.com', 'bio' => 'عازفة بيانو كلاسيكي ومدرّسة موسيقى معتمدة.'],
            ['name' => 'دانيال لي', 'email' => 'instructor2@example.com', 'bio' => 'عازف قيتار وملحّن ومدرّس موسيقى عبر الإنترنت.'],
        ])->map(function (array $data) use ($admin) {
            return Instructor::query()->updateOrCreate(
                ['email' => $data['email']],
                [
                    'name' => $data['name'],
                    'password' => Hash::make('Instructor@12345'),
                    'phone' => fake()->phoneNumber(),
                    'profile_image' => null,
                    'bio' => $data['bio'],
                    'experience_years' => fake()->numberBetween(5, 18),
                    'qualifications' => 'بكالوريوس في الموسيقى',
                    'approval_status' => 'approved',
                    'status' => 'active',
                    'preferred_locale' => 'ar',
                    'approved_by_admin_id' => $admin->id,
                    'approved_at' => now(),
                    'rejection_reason' => null,
                ]
            );
        });

        $pendingInstructor = Instructor::query()->updateOrCreate(
            ['email' => 'instructor3@example.com'],
            [
                'name' => 'سميرة أحمد',
                'password' => Hash::make('Instructor@12345'),
                'phone' => fake()->phoneNumber(),
                'profile_image' => null,
                'bio' => 'طلب تدريس قيد المراجعة.',
                'experience_years' => 4,
                'qualifications' => 'دبلوم في الأداء الصوتي',
                'approval_status' => 'pending',
                'status' => 'active',
                'preferred_locale' => 'ar',
                'approved_by_admin_id' => null,
                'approved_at' => null,
                'rejection_reason' => null,
            ]
        );

        $approvedInstructors->each(function (Instructor $instructor) use ($categories) {
            $instructor->categories()->syncWithoutDetaching(
                $categories->random(fake()->numberBetween(1, 2))->pluck('id')->all()
            );
        });
        $pendingInstructor->categories()->syncWithoutDetaching([$categories->firstWhere('slug', 'nay')->id]);

        $users = collect([
            'student1@example.com',
            'student2@example.com',
            'student3@example.com',
            'student4@example.com',
            'student5@example.com',
        ])->map(fn (string $email, int $index) => User::query()->updateOrCreate(
            ['email' => $email],
            [
                'name' => 'طالب '.($index + 1),
                'password' => Hash::make('Student@12345'),
                'phone' => null,
                'profile_image' => null,
                'status' => 'active',
                'preferred_locale' => 'ar',
                'email_verified_at' => now(),
            ]
        ));

        $seededInterestSlugs = ['piano', 'oud', 'guitar', 'violin', 'nay'];
        $users->values()->each(function (User $student, int $index) use ($categories, $seededInterestSlugs) {
            $interest = $categories->firstWhere('slug', $seededInterestSlugs[$index]);
            $student->preferredCategories()->syncWithoutDetaching([$interest->id]);
        });

        $courseSpecs = [
            ['Piano Foundations', 'أساسيات البيانو', 'Piano', 0, 'beginner', 'published'],
            ['Piano Repertoire Workshop', 'ورشة مقطوعات البيانو', 'Piano', 49.99, 'intermediate', 'published'],
            ['Guitar for Beginners', 'القيتار للمبتدئين', 'Guitar', 0, 'beginner', 'published'],
            ['Modern Guitar Techniques', 'تقنيات القيتار الحديثة', 'Guitar', 79.99, 'advanced', 'published'],
            ['Violin Essentials', 'أساسيات الكمان', 'Violin', 29.99, 'beginner', 'published'],
            ['Music Theory Lab', 'مختبر النظرية الموسيقية', 'Music Theory', 39.99, 'intermediate', 'draft'],
            ['Oud for Beginners', 'العود للمبتدئين', 'Oud', 19.99, 'beginner', 'pending_review'],
        ];

        $courseSpecs[] = ['Drums for Beginners', 'الطبول للمبتدئين', 'Drums', 0, 'beginner', 'published'];
        $courses = collect($courseSpecs)->map(function (array $spec, int $index) use ($approvedInstructors, $categories) {
            $category = $categories->firstWhere('name_en', $spec[2]);
            $instructor = $approvedInstructors[$index % $approvedInstructors->count()];

            return Course::query()->updateOrCreate(
                ['instructor_id' => $instructor->id, 'title' => $spec[0]],
                [
                    'category_id' => $category->id,
                    'description' => "A complete {$spec[0]} learning course.",
                    'title_en' => $spec[0],
                    'title_ar' => $spec[1],
                    'description_en' => "A complete {$spec[0]} learning course.",
                    'description_ar' => "دورة تعليمية متكاملة: {$spec[1]}.",
                    'source_locale' => 'en',
                    'translation_status' => 'approved',
                    'is_featured' => $index < 2,
                    'thumbnail' => match ($category->slug) {
                        'guitar', 'oud' => 'https://images.unsplash.com/photo-1667752949481-dab4be251c95?auto=format&fit=crop&w=1200&q=80',
                        'violin' => 'https://images.unsplash.com/photo-1651634036620-e8dba87b0b45?auto=format&fit=crop&w=1200&q=80',
                        default => 'https://images.unsplash.com/photo-1555419664-9a34871410e3?auto=format&fit=crop&w=1200&q=80',
                    },
                    'price' => $spec[3],
                    'currency' => 'USD',
                    'level' => $spec[4],
                    'status' => $spec[5],
                    'submitted_at' => $spec[5] === 'pending_review' ? now()->subHour() : null,
                ]
            );
        });

        $courses->each(function (Course $course) {
            $course->loadMissing('category');
            for ($order = 1; $order <= 3; $order++) {
                $lesson = Lesson::query()->updateOrCreate(
                    ['course_id' => $course->id, 'order' => $order],
                    [
                        'title' => "{$course->title} - Lesson {$order}",
                        'title_en' => "{$course->title} - Lesson {$order}",
                        'title_ar' => "{$course->title_ar} - الدرس {$order}",
                        'description' => "Core lesson {$order} for {$course->title}.",
                        'description_en' => "Core lesson {$order} for {$course->title}.",
                        'description_ar' => "الدرس {$order} من دورة {$course->title_ar}.",
                        'content' => "Lesson {$order} learning content and step-by-step exercises.",
                        'content_type' => str_starts_with($course->title, 'Piano') ? 'piano' : 'text',
                        'content_en' => "Lesson {$order} learning content and step-by-step exercises.",
                        'content_ar' => "محتوى الدرس {$order} مع تمارين تدريجية.",
                        'video_url' => match ($course->category->slug) {
                            'guitar', 'oud' => 'https://www.youtube.com/watch?v=-X84GG06g-c',
                            'violin' => 'https://www.youtube.com/watch?v=TbfOxE3Y_H8',
                            default => 'https://www.youtube.com/watch?v=CJKfLi5YZLQ',
                        },
                        'learning_objectives_en' => ["Understand topic {$order}", "Complete practice exercise {$order}"],
                        'learning_objectives_ar' => ["فهم موضوع الدرس {$order}", "إكمال التدريب العملي {$order}"],
                        'duration' => 900 + ($order * 300),
                        'learning_objectives' => ["Understand topic {$order}", "Complete practice exercise {$order}"],
                        'translation_status' => 'approved',
                        'status' => 'published',
                        'group_notes' => GroupNotes::forLesson($course->title, $order),
                        ...InstrumentLessons::fields($course->title, $order),
                        ...($course->title === 'Piano Foundations' ? [
                            ...PianoFoundations::LESSONS[$order],
                            'content_type' => 'video',
                            'practice_piano' => true,
                        ] : []),
                    ]
                );

                if ($lesson->youtube_id) {
                    $lesson->update([
                        'title_en' => $lesson->title, 'description_en' => $lesson->description,
                        'content_en' => $lesson->content, 'video_url' => 'https://www.youtube.com/watch?v='.$lesson->youtube_id,
                    ]);
                }

                LessonMaterial::query()->updateOrCreate(
                    ['lesson_id' => $lesson->id, 'order' => 1],
                    [
                        'title' => "ورقة تدريب الدرس {$order}",
                        'material_type' => 'pdf',
                        'disk' => 'local',
                        'file_path' => "lesson-materials/course-{$course->id}-lesson-{$lesson->id}.pdf",
                        'original_filename' => "lesson-{$order}-practice.pdf",
                        'mime_type' => 'application/pdf',
                        'file_size' => 250000,
                    ]
                );

                if ($order === 1) {
                    $quiz = Quiz::query()->updateOrCreate(
                        ['lesson_id' => $lesson->id],
                        [
                            'title' => "اختبار: {$lesson->title}",
                            'description' => 'اختبار قصير للتأكد من فهم الدرس.',
                            'passing_score' => 70,
                            'total_marks' => 30,
                            'time_limit' => 20,
                            'generated_by_ai' => false,
                            'status' => 'published',
                        ]
                    );

                    for ($questionOrder = 1; $questionOrder <= 3; $questionOrder++) {
                        $question = Question::query()->updateOrCreate(
                            ['quiz_id' => $quiz->id, 'order' => $questionOrder],
                            [
                                'question_text' => "السؤال {$questionOrder}: أي العبارات الآتية صحيحة؟",
                                'question_type' => 'multiple_choice',
                                'marks' => 10,
                                'explanation' => 'راجع محتوى الدرس لمعرفة الفكرة الصحيحة.',
                            ]
                        );
                        $options = $question->options()->orderBy('id')->get();
                        for ($optionOrder = 1; $optionOrder <= 3; $optionOrder++) {
                            $option = $options->get($optionOrder - 1);
                            $optionData = ['option_text' => "الخيار {$optionOrder}", 'is_correct' => $optionOrder === 1];
                            if ($option) {
                                $option->update($optionData);
                            } else {
                                QuestionOption::query()->create(['question_id' => $question->id, ...$optionData]);
                            }
                        }
                    }
                }
            }
        });

        $courses->each(fn (Course $course) => FollowUpLessons::add($course));

        $freeCourse = $courses->firstWhere('price', 0);
        $paidActiveCourse = $courses->where('price', '>', 0)->first();
        $paidCompletedCourse = $courses->where('price', '>', 0)->skip(1)->first();
        $pendingCourse = $courses->firstWhere('title', 'Violin Essentials');

        $freeEnrollment = $this->createEnrollment($users[0], $freeCourse, 'active');
        $paidEnrollment = $this->createEnrollment($users[1], $paidActiveCourse, 'active');
        $completedEnrollment = $this->createEnrollment($users[2], $paidCompletedCourse, 'completed');
        $pendingEnrollment = $this->createEnrollment($users[3], $pendingCourse, 'pending');

        $pianoMeeting = InstructorMeeting::query()
            ->where('instructor_id', $approvedInstructors[0]->id)
            ->where('student_id', $users[0]->id)
            ->whereIn('title', ['Piano lesson', 'درس بيانو'])
            ->first() ?? new InstructorMeeting;
        $pianoMeeting->fill([
                'instructor_id' => $approvedInstructors[0]->id,
                'student_id' => $users[0]->id,
                'title' => 'درس بيانو',
                'scheduled_at' => now()->addDays(2)->setTime(16, 0),
                'duration_minutes' => 30,
                'meeting_url' => 'https://meet.jit.si/watter-demo-piano-lesson',
                'status' => 'scheduled',
            ])->save();
        $guitarMeeting = InstructorMeeting::query()
            ->where('instructor_id', $approvedInstructors[1]->id)
            ->where('student_id', $users[1]->id)
            ->whereIn('title', ['Guitar coaching', 'تدريب على القيتار'])
            ->first() ?? new InstructorMeeting;
        $guitarMeeting->fill([
                'instructor_id' => $approvedInstructors[1]->id,
                'student_id' => $users[1]->id,
                'title' => 'تدريب على القيتار',
                'scheduled_at' => now()->addDays(3)->setTime(13, 30),
                'duration_minutes' => 45,
                'meeting_url' => 'https://meet.jit.si/watter-demo-guitar-coaching',
                'status' => 'scheduled',
            ])->save();

        LessonProgress::query()->updateOrCreate(
            ['enrollment_id' => $freeEnrollment->id, 'lesson_id' => $freeCourse->lessons()->first()->id],
            ['is_completed' => true, 'completed_at' => now(), 'last_position' => 900]
        );

        $completedLessons = $paidCompletedCourse->lessons()->get();
        foreach ($completedLessons as $lesson) {
            LessonProgress::query()->updateOrCreate(
                ['enrollment_id' => $completedEnrollment->id, 'lesson_id' => $lesson->id],
                ['is_completed' => true, 'completed_at' => now()->subDay(), 'last_position' => 1200]
            );
        }

        Payment::query()->updateOrCreate(
            ['transaction_id' => 'TX-DEMO-PAID-002'],
            [
                'amount' => $completedEnrollment->price_at_enrollment,
                'enrollment_id' => $completedEnrollment->id,
                'currency' => 'USD',
                'payment_method' => 'card',
                'gateway_reference' => 'GW-DEMO-PAID-002',
                'status' => 'completed',
                'paid_at' => now()->subDays(6),
            ]
        );

        Payment::query()->updateOrCreate(
            ['transaction_id' => 'TX-DEMO-PAID-001'],
            [
                'amount' => $paidEnrollment->price_at_enrollment,
                'enrollment_id' => $paidEnrollment->id,
                'currency' => 'USD',
                'payment_method' => 'card',
                'gateway_reference' => 'GW-DEMO-PAID-001',
                'status' => 'completed',
                'paid_at' => now(),
            ]
        );

        Payment::query()->updateOrCreate(
            ['transaction_id' => 'TX-DEMO-PENDING-001'],
            [
                'amount' => $pendingEnrollment->price_at_enrollment,
                'enrollment_id' => $pendingEnrollment->id,
                'currency' => 'USD',
                'payment_method' => 'card',
                'gateway_reference' => 'GW-DEMO-PENDING-001',
                'status' => 'pending',
                'paid_at' => null,
            ]
        );

        Payment::query()->updateOrCreate(
            ['transaction_id' => 'TX-DEMO-FAILED-001'],
            [
                'amount' => $pendingEnrollment->price_at_enrollment,
                'enrollment_id' => $pendingEnrollment->id,
                'currency' => 'USD',
                'payment_method' => 'card',
                'gateway_reference' => 'GW-DEMO-FAILED-001',
                'status' => 'failed',
                'paid_at' => null,
            ]
        );

        foreach ([$paidEnrollment, $completedEnrollment] as $enrollment) {
            $hasVerifiedPayment = $enrollment->payments()->where('status', 'completed')->exists();
            if ($hasVerifiedPayment && (float) $enrollment->price_at_enrollment > 0) {
                $gross = (float) $enrollment->price_at_enrollment;
                $commissionAmount = round($gross * 0.15, 2);
                $instructorAmount = round($gross - $commissionAmount, 2);
                Commission::query()->updateOrCreate(
                    ['enrollment_id' => $enrollment->id],
                    [
                        'instructor_id' => $enrollment->course->instructor_id,
                        'gross_amount' => $gross,
                        'commission_rate' => 15,
                        'commission_amount' => $commissionAmount,
                        'instructor_amount' => $instructorAmount,
                        'currency' => 'USD',
                        'status' => 'paid',
                    ]
                );
            }
        }

        $this->call([ReviewSeeder::class, ReviewReportSeeder::class]);
        InstructorReview::query()->updateOrCreate(
            ['enrollment_id' => $completedEnrollment->id],
            ['rating' => 5, 'comment' => 'The instructor was thoughtful and encouraging.']
        );

        Certificate::query()->updateOrCreate(
            ['enrollment_id' => $completedEnrollment->id],
            [
                'certificate_number' => 'CERT-DEMO-'.$completedEnrollment->id,
                'issued_at' => now(),
                'certificate_url' => null,
            ]
        );

        $firstQuiz = $paidActiveCourse->lessons()->whereHas('quizzes')->first()?->quizzes()->first();
        if ($firstQuiz) {
            $attempt = QuizAttempt::query()->updateOrCreate(
                ['quiz_id' => $firstQuiz->id, 'user_id' => $users[1]->id, 'attempt_number' => 1],
                [
                    'score' => 20,
                    'total_marks' => $firstQuiz->total_marks,
                    'started_at' => now()->subMinutes(15),
                    'submitted_at' => now(),
                    'status' => 'graded',
                ]
            );
            foreach ($firstQuiz->questions()->orderBy('order')->get() as $question) {
                $option = $question->options()->first();
                QuizAnswer::query()->updateOrCreate(
                    ['attempt_id' => $attempt->id, 'question_id' => $question->id],
                    [
                        'selected_option_id' => $option?->id,
                        'answer_text' => null,
                        'marks_awarded' => 10,
                        'is_correct' => $option?->is_correct,
                        'ai_suggested_marks' => null,
                        'grading_feedback' => 'تم تسجيل الإجابة.',
                    ]
                );
            }
        }

        $conversation = Conversation::query()->updateOrCreate([
            'course_id' => $freeCourse->id,
            'user_id' => $users[0]->id,
            'instructor_id' => $approvedInstructors[0]->id,
        ]);
        $studentMessage = Message::query()->where('conversation_id', $conversation->id)
            ->where('sender_type', User::class)->where('sender_id', $users[0]->id)
            ->whereIn('message', ['Hello, could you recommend a practice plan?', 'مرحباً، هل يمكنك اقتراح خطة للتدريب؟'])
            ->first() ?? new Message;
        $studentMessage->fill([
            'conversation_id' => $conversation->id,
            'sender_type' => User::class,
            'sender_id' => $users[0]->id,
            'message' => 'مرحباً، هل يمكنك اقتراح خطة للتدريب؟',
            'attachment_url' => null,
            'is_read' => true,
        ])->save();
        $instructorMessage = Message::query()->where('conversation_id', $conversation->id)
            ->where('sender_type', Instructor::class)->where('sender_id', $approvedInstructors[0]->id)
            ->whereIn('message', ['Absolutely. Practice the first lesson exercises for 20 minutes daily.', 'بالتأكيد. تدرب على تمارين الدرس الأول لمدة عشرين دقيقة يومياً.'])
            ->first() ?? new Message;
        $instructorMessage->fill([
            'conversation_id' => $conversation->id,
            'sender_type' => Instructor::class,
            'sender_id' => $approvedInstructors[0]->id,
            'message' => 'بالتأكيد. تدرب على تمارين الدرس الأول لمدة عشرين دقيقة يومياً.',
            'attachment_url' => null,
            'is_read' => false,
        ])->save();

        $badges = [
            ['name' => 'الخطوات الأولى', 'description' => 'أكمل درسك الأول.', 'criteria' => 'إكمال درس واحد على الأقل.'],
            ['name' => 'بداية الاختبارات', 'description' => 'أرسل إجابتك في أول اختبار.', 'criteria' => 'إرسال محاولة اختبار واحدة على الأقل.'],
            ['name' => 'إتمام الدورة', 'description' => 'أكمل دورة تعليمية كاملة.', 'criteria' => 'إكمال جميع دروس الدورة المسجل فيها.'],
        ];
        foreach ([
            'First Steps' => 'الخطوات الأولى',
            'Quiz Starter' => 'بداية الاختبارات',
            'Course Completer' => 'إتمام الدورة',
        ] as $oldName => $arabicName) {
            Badge::query()->where('name', $oldName)->update(['name' => $arabicName]);
        }

        foreach ($badges as $badgeData) {
            Badge::query()->updateOrCreate(['name' => $badgeData['name']], $badgeData + ['image' => null]);
        }
        $firstBadge = Badge::query()->where('name', 'الخطوات الأولى')->first();
        $users[0]->badges()->syncWithoutDetaching([$firstBadge->id => ['earned_at' => now()]]);

        $this->call(DemoAccountsSeeder::class);
        $this->call(TestInstructorSeeder::class);
    }

    private function createEnrollment(User $user, Course $course, string $status): Enrollment
    {
        $completedAt = $status === 'completed' ? now() : null;

        return Enrollment::query()->updateOrCreate(
            ['user_id' => $user->id, 'course_id' => $course->id],
            [
                'price_at_enrollment' => $course->price,
                'currency' => $course->currency,
                'enrolled_at' => now()->subDays(7),
                'completed_at' => $completedAt,
                'status' => $status,
            ]
        );
    }
}
