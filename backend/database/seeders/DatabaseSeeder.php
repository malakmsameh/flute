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
use App\Models\Review;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $admin = Admin::query()->updateOrCreate(
            ['email' => 'admin@example.com'],
            [
                'name' => 'Development Admin',
                'password' => Hash::make('admin@12345'),
                'status' => 'active',
                'preferred_locale' => 'ar',
            ]
        );

        $categoryNames = [
            'Piano', 'Guitar', 'Violin', 'Voice', 'Drums', 'Music Theory',
        ];
        $categories = collect($categoryNames)->map(function (string $name) {
            return Category::query()->updateOrCreate(
                ['slug' => Str::slug($name)],
                [
                    'name' => $name,
                    'description' => "Learn {$name} from experienced instructors.",
                    'image' => null,
                    'status' => 'active',
                ]
            );
        });

        $approvedInstructors = collect([
            ['name' => 'Maya Rossi', 'email' => 'test1@gmail.com', 'bio' => 'Classical pianist and certified music educator.'],
            ['name' => 'Daniel Lee', 'email' => 'test2@gmail.com', 'bio' => 'Guitarist, composer, and online instructor.'],
        ])->map(function (array $data) use ($admin) {
            return Instructor::query()->updateOrCreate(
                ['email' => $data['email']],
                [
                    'name' => $data['name'],
                    'password' => Hash::make('test@12345'),
                    'phone' => fake()->phoneNumber(),
                    'profile_image' => null,
                    'bio' => $data['bio'],
                    'experience_years' => fake()->numberBetween(5, 18),
                    'qualifications' => 'Bachelor of Music',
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
            ['email' => 'test3@gmail.com'],
            [
                'name' => 'Samira Ahmed',
                'password' => Hash::make('test@12345'),
                'phone' => fake()->phoneNumber(),
                'profile_image' => null,
                'bio' => 'Pending voice instructor application.',
                'experience_years' => 4,
                'qualifications' => 'Vocal performance diploma',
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
        $pendingInstructor->categories()->syncWithoutDetaching([$categories->firstWhere('slug', 'voice')->id]);

        $users = collect([
            'std1@gmail.com',
            'std2@gmail.com',
            'student3@flute.test',
            'student4@flute.test',
            'student5@flute.test',
        ])->map(fn (string $email, int $index) => User::query()->updateOrCreate(
            ['email' => $email],
            [
                'name' => 'Student '.($index + 1),
                'password' => Hash::make('std@12345'),
                'phone' => null,
                'profile_image' => null,
                'status' => 'active',
                'preferred_locale' => 'ar',
                'email_verified_at' => now(),
            ]
        ));

        $courseSpecs = [
            ['Piano Foundations', 'Piano', 0, 'beginner', 'published'],
            ['Piano Repertoire Workshop', 'Piano', 49.99, 'intermediate', 'published'],
            ['Guitar for Beginners', 'Guitar', 0, 'beginner', 'published'],
            ['Modern Guitar Techniques', 'Guitar', 79.99, 'advanced', 'published'],
            ['Violin Essentials', 'Violin', 29.99, 'beginner', 'published'],
            ['Music Theory Lab', 'Music Theory', 39.99, 'intermediate', 'draft'],
        ];

        $courseSpecs[] = ['Drums for Beginners', 'Drums', 0, 'beginner', 'published'];
        $courses = collect($courseSpecs)->map(function (array $spec, int $index) use ($approvedInstructors, $categories) {
            $category = $categories->firstWhere('name', $spec[1]);
            $instructor = $approvedInstructors[$index % $approvedInstructors->count()];

            return Course::query()->updateOrCreate(
                ['instructor_id' => $instructor->id, 'title' => $spec[0]],
                [
                    'category_id' => $category->id,
                    'description' => "A complete {$spec[0]} learning course.",
                    'thumbnail' => null,
                    'price' => $spec[2],
                    'currency' => 'USD',
                    'level' => $spec[3],
                    'status' => $spec[4],
                ]
            );
        });

        $courses->each(function (Course $course) {
            for ($order = 1; $order <= 3; $order++) {
                $lesson = Lesson::query()->updateOrCreate(
                    ['course_id' => $course->id, 'order' => $order],
                    [
                        'title' => "{$course->title} - Lesson {$order}",
                        'description' => "Core lesson {$order} for {$course->title}.",
                        'content' => "Lesson {$order} learning content and step-by-step exercises.",
                        'content_type' => str_starts_with($course->title, 'Piano') ? 'piano' : 'text',
                        'duration' => 900 + ($order * 300),
                        'learning_objectives' => ["Understand topic {$order}", "Complete practice exercise {$order}"],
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

                LessonMaterial::query()->updateOrCreate(
                    ['lesson_id' => $lesson->id, 'order' => 1],
                    [
                        'title' => "Lesson {$order} practice sheet",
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
                            'title' => "{$lesson->title} Checkpoint",
                            'description' => 'Lesson knowledge check.',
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
                                'question_text' => "Question {$questionOrder}: Which statement is correct?",
                                'question_type' => 'multiple_choice',
                                'marks' => 10,
                                'explanation' => 'Review the lesson material for the correct concept.',
                            ]
                        );
                        for ($optionOrder = 1; $optionOrder <= 3; $optionOrder++) {
                            QuestionOption::query()->updateOrCreate(
                                ['question_id' => $question->id, 'option_text' => "Option {$optionOrder}"],
                                ['is_correct' => $optionOrder === 1]
                            );
                        }
                    }
                }
            }
        });

        $courses->each(fn (Course $course) => FollowUpLessons::add($course));

        $freeCourse = $courses->firstWhere('price', 0);
        $paidActiveCourse = $courses->where('price', '>', 0)->first();
        $paidCompletedCourse = $courses->where('price', '>', 0)->skip(1)->first();
        $pendingCourse = $courses->skip(2)->first();

        $freeEnrollment = $this->createEnrollment($users[0], $freeCourse, 'active');
        $paidEnrollment = $this->createEnrollment($users[1], $paidActiveCourse, 'active');
        $completedEnrollment = $this->createEnrollment($users[2], $paidCompletedCourse, 'completed');
        $pendingEnrollment = $this->createEnrollment($users[3], $pendingCourse, 'pending');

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
            ['enrollment_id' => $paidEnrollment->id, 'transaction_id' => 'TX-DEMO-PAID-001'],
            [
                'amount' => $paidEnrollment->price_at_enrollment,
                'currency' => 'USD',
                'payment_method' => 'card',
                'gateway_reference' => 'GW-DEMO-PAID-001',
                'status' => 'completed',
                'paid_at' => now(),
            ]
        );

        Payment::query()->updateOrCreate(
            ['enrollment_id' => $pendingEnrollment->id, 'transaction_id' => 'TX-DEMO-PENDING-001'],
            [
                'amount' => $pendingEnrollment->price_at_enrollment,
                'currency' => 'USD',
                'payment_method' => 'card',
                'gateway_reference' => 'GW-DEMO-PENDING-001',
                'status' => 'pending',
                'paid_at' => null,
            ]
        );

        Payment::query()->updateOrCreate(
            ['enrollment_id' => $pendingEnrollment->id, 'transaction_id' => 'TX-DEMO-FAILED-001'],
            [
                'amount' => $pendingEnrollment->price_at_enrollment,
                'currency' => 'USD',
                'payment_method' => 'card',
                'gateway_reference' => 'GW-DEMO-FAILED-001',
                'status' => 'failed',
                'paid_at' => null,
            ]
        );

        foreach ([$paidEnrollment, $completedEnrollment] as $enrollment) {
            if (! $enrollment->commission()->exists() && (float) $enrollment->price_at_enrollment > 0) {
                $gross = (float) $enrollment->price_at_enrollment;
                $commissionAmount = round($gross * 0.15, 2);
                $instructorAmount = round($gross - $commissionAmount, 2);
                Commission::query()->create([
                    'enrollment_id' => $enrollment->id,
                    'instructor_id' => $enrollment->course->instructor_id,
                    'gross_amount' => $gross,
                    'commission_rate' => 15,
                    'commission_amount' => $commissionAmount,
                    'instructor_amount' => $instructorAmount,
                    'currency' => 'USD',
                    'status' => 'paid',
                ]);
            }
        }

        Review::query()->updateOrCreate(
            ['enrollment_id' => $completedEnrollment->id],
            ['rating' => 5, 'comment' => 'Clear lessons and excellent practice material.']
        );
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
                        'grading_feedback' => 'Answer recorded.',
                    ]
                );
            }
        }

        $conversation = Conversation::query()->updateOrCreate([
            'user_id' => $users[0]->id,
            'instructor_id' => $approvedInstructors[0]->id,
        ]);
        Message::query()->updateOrCreate(
            [
                'conversation_id' => $conversation->id,
                'sender_type' => User::class,
                'sender_id' => $users[0]->id,
                'message' => 'Hello, could you recommend a practice plan?',
            ],
            ['attachment_url' => null, 'is_read' => true]
        );
        Message::query()->updateOrCreate(
            [
                'conversation_id' => $conversation->id,
                'sender_type' => Instructor::class,
                'sender_id' => $approvedInstructors[0]->id,
                'message' => 'Absolutely. Practice the first lesson exercises for 20 minutes daily.',
            ],
            ['attachment_url' => null, 'is_read' => false]
        );

        $badges = [
            ['name' => 'First Steps', 'description' => 'Complete your first lesson.', 'criteria' => 'Complete at least one lesson.'],
            ['name' => 'Quiz Starter', 'description' => 'Submit your first quiz.', 'criteria' => 'Submit at least one quiz attempt.'],
            ['name' => 'Course Completer', 'description' => 'Complete a full course.', 'criteria' => 'Complete every lesson in an enrollment.'],
        ];
        foreach ($badges as $badgeData) {
            Badge::query()->updateOrCreate(['name' => $badgeData['name']], $badgeData + ['image' => null]);
        }
        $firstBadge = Badge::query()->where('name', 'First Steps')->first();
        $users[0]->badges()->syncWithoutDetaching([$firstBadge->id => ['earned_at' => now()]]);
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
