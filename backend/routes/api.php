<?php

use App\Http\Controllers\AccountController;
use App\Http\Controllers\AdminDashboardController;
use App\Http\Controllers\AiCourseAssistController;
use App\Http\Controllers\AiQuizController;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\BadgeController;
use App\Http\Controllers\CategoryController;
use App\Http\Controllers\CertificateController;
use App\Http\Controllers\CommissionController;
use App\Http\Controllers\ConversationController;
use App\Http\Controllers\CourseController;
use App\Http\Controllers\EnrollmentController;
use App\Http\Controllers\InstructorCategoryController;
use App\Http\Controllers\InstructorDashboardController;
use App\Http\Controllers\InstructorMeetingController;
use App\Http\Controllers\LessonController;
use App\Http\Controllers\LessonMaterialController;
use App\Http\Controllers\LocalePreferenceController;
use App\Http\Controllers\NotificationController;
use App\Http\Controllers\PaymentController;
use App\Http\Controllers\ProfileController;
use App\Http\Controllers\QuestionController;
use App\Http\Controllers\QuestionOptionController;
use App\Http\Controllers\QuizAttemptController;
use App\Http\Controllers\QuizController;
use App\Http\Controllers\RecommendationController;
use App\Http\Controllers\ReviewController;
use App\Http\Controllers\StripeCheckoutController;
use App\Http\Controllers\StudentPreferenceController;
use Illuminate\Support\Facades\Route;

Route::post('v1/stripe/webhook', [StripeCheckoutController::class, 'webhook']);

Route::middleware('web')->prefix('preferences')->group(function () {
    Route::get('/locale', [LocalePreferenceController::class, 'show']);
    Route::put('/locale', [LocalePreferenceController::class, 'update']);
});

Route::middleware('web')->prefix('v1')->group(function () {
    Route::post('auth/register', [AuthController::class, 'register']);
    Route::post('auth/student/register', [AuthController::class, 'register'])->name('student.session.register');
    Route::post('auth/student/login', [AuthController::class, 'studentLogin'])->middleware('throttle:10,1');
    Route::post('auth/student/logout', [AuthController::class, 'studentLogout']);
    Route::post('auth/instructor/login', [AuthController::class, 'instructorLogin']);
    Route::post('auth/admin/login', [AuthController::class, 'adminLogin']);
    Route::post('auth/instructor/logout', [AuthController::class, 'instructorLogout']);
    Route::post('auth/admin/logout', [AuthController::class, 'adminLogout']);
    // Public marketplace and account categories
    Route::apiResource('categories', CategoryController::class);
    Route::get('courses', [CourseController::class, 'index']);
    Route::get('courses/featured', [CourseController::class, 'featured']);
    Route::get('courses/popular', [CourseController::class, 'popular']);
    Route::get('courses/recommended', [RecommendationController::class, 'index'])->middleware('account.auth');
    Route::get('courses/{course}', [CourseController::class, 'show']);
    Route::get('courses/{course}/lessons', [LessonController::class, 'index']);
    Route::get('lessons/{lesson}', [LessonController::class, 'show']);
    Route::get('courses/{course}/reviews', [ReviewController::class, 'courseIndex']);
    Route::get('courses/{course}/my-review', [ReviewController::class, 'courseMine'])->middleware('account.auth');
    Route::get('courses/{course}/instructor-reviews', [ReviewController::class, 'instructorIndex']);
    Route::get('badges', [BadgeController::class, 'index']);
    Route::get('badges/{badge}', [BadgeController::class, 'show']);

    // Admin-only account management
    Route::middleware('account.auth')->group(function () {
        Route::get('students', [AccountController::class, 'users']);
        Route::get('students/{user}', [AccountController::class, 'showUser']);
        Route::patch('students/{user}', [AccountController::class, 'updateUser']);
        Route::delete('students/{user}', [AccountController::class, 'destroyUser']);

        Route::get('instructors', [AccountController::class, 'instructors']);
        Route::get('instructors/{instructor}', [AccountController::class, 'showInstructor']);
        Route::patch('instructors/{instructor}', [AccountController::class, 'updateInstructor']);
        Route::delete('instructors/{instructor}', [AccountController::class, 'destroyInstructor']);

        Route::get('admins', [AccountController::class, 'admins']);

        Route::get('instructors/{instructor}/categories', [InstructorCategoryController::class, 'index']);
        Route::post('instructors/{instructor}/categories', [InstructorCategoryController::class, 'store']);
        Route::put('instructors/{instructor}/categories/{category}', [InstructorCategoryController::class, 'update']);
        Route::delete('instructors/{instructor}/categories/{category}', [InstructorCategoryController::class, 'destroy']);
    });

    // Account and instructor routes from main
    Route::get('session', [AccountController::class, 'session']);
    Route::middleware('account.auth')->group(function () {
        Route::get('admin/dashboard-summary', [AdminDashboardController::class, 'show']);
        Route::get('admin/reported-reviews', [ReviewController::class, 'reported']);
        Route::get('instructor/dashboard-summary', [InstructorDashboardController::class, 'show']);
        Route::get('meetings', [InstructorMeetingController::class, 'index']);
        Route::get('meetings/students', [InstructorMeetingController::class, 'students']);
        Route::post('meetings', [InstructorMeetingController::class, 'store']);
        Route::post('meetings/{meeting}/cancel', [InstructorMeetingController::class, 'cancel']);
    });

    Route::get('courses/{course}/learning', [LessonController::class, 'learning']);
    Route::get('materials/{material}/file', [LessonMaterialController::class, 'file']);
    Route::post('courses/{course}/learning/progress', [EnrollmentController::class, 'saveLessonProgress']);

    // Courses and lessons
    Route::middleware('account.auth')->group(function () {
        Route::post('courses', [CourseController::class, 'store']);
        Route::post('courses/ai/plan', [AiCourseAssistController::class, 'plan']);
        Route::post('courses/{course}/ai/translate', [AiCourseAssistController::class, 'translateCourse']);
        Route::get('students/me/category-preferences', [RecommendationController::class, 'preferences']);
        Route::put('students/me/category-preferences', [RecommendationController::class, 'updatePreferences']);
        Route::post('courses/{course}/submit', [CourseController::class, 'submit']);
        Route::post('courses/{course}/review', [CourseController::class, 'review']);
        Route::post('courses/{course}/thumbnail', [CourseController::class, 'uploadThumbnail']);
        Route::put('courses/{course}', [CourseController::class, 'update']);
        Route::patch('courses/{course}', [CourseController::class, 'update']);
        Route::delete('courses/{course}', [CourseController::class, 'destroy']);
        Route::post('courses/{course}/publish', [CourseController::class, 'publish']);
        Route::post('courses/{course}/unpublish', [CourseController::class, 'unpublish']);
        Route::post('courses/{course}/archive', [CourseController::class, 'archive']);
        Route::post('courses/{course}/lessons', [LessonController::class, 'store']);
    });
    // Lesson translation belongs to the translation workflow maintained separately.
    Route::middleware('account.auth')->group(function () {
        Route::post('lessons/{lesson}/ai/translate', [AiCourseAssistController::class, 'translateLesson']);
        Route::post('courses/{course}/students', [EnrollmentController::class, 'storeForInstructor']);
        Route::post('enrollments/{enrollment}/block', [EnrollmentController::class, 'blockStudent']);
        Route::put('lessons/{lesson}', [LessonController::class, 'update']);
        Route::patch('lessons/{lesson}', [LessonController::class, 'update']);
        Route::delete('lessons/{lesson}', [LessonController::class, 'destroy']);
        Route::post('lessons/{lesson}/reorder', [LessonController::class, 'reorder']);
    });

    Route::get('lessons/{lesson}/materials', [LessonMaterialController::class, 'index']);
    Route::post('lessons/{lesson}/materials', [LessonMaterialController::class, 'store'])->middleware('account.auth');
    Route::get('materials/{material}', [LessonMaterialController::class, 'show']);
    Route::get('materials/{material}/download', [LessonMaterialController::class, 'download']);
    Route::patch('materials/{material}', [LessonMaterialController::class, 'update'])->middleware('account.auth');
    Route::put('materials/{material}', [LessonMaterialController::class, 'update'])->middleware('account.auth');
    Route::delete('materials/{material}', [LessonMaterialController::class, 'destroy'])->middleware('account.auth');

    // Enrollments and progress
    // Route::get('enrollments', [EnrollmentController::class, 'index']);
    // Route::post('enrollments', [EnrollmentController::class, 'store']);
    // Route::get('enrollments/{enrollment}', [EnrollmentController::class, 'show']);
    // Route::post('enrollments/{enrollment}/cancel', [EnrollmentController::class, 'cancel']);
    // Route::get('students/{student}/enrollments', [EnrollmentController::class, 'studentIndex']);
    // Route::get('enrollments/{enrollment}/progress', [EnrollmentController::class, 'progress']);
    // Route::put('enrollments/{enrollment}/progress', [EnrollmentController::class, 'updateProgress']);
    // Route::post('enrollments/{enrollment}/progress', [EnrollmentController::class, 'updateProgress']);

    // Enrollments and progress
    Route::middleware('account.auth')->group(function () {
        Route::get('enrollments', [EnrollmentController::class, 'index']);
        Route::post('enrollments', [EnrollmentController::class, 'store']);
        Route::get('enrollments/{enrollment}', [EnrollmentController::class, 'show']);
        Route::post('enrollments/{enrollment}/cancel', [EnrollmentController::class, 'cancel']);
        Route::get('students/{student}/enrollments', [EnrollmentController::class, 'studentIndex']);
        Route::get('enrollments/{enrollment}/progress', [EnrollmentController::class, 'progress']);
        Route::put('enrollments/{enrollment}/progress', [EnrollmentController::class, 'updateProgress']);
        Route::post('enrollments/{enrollment}/progress', [EnrollmentController::class, 'updateProgress']);
    });

    // Quizzes and questions
    Route::post('lessons/{lesson}/quizzes/ai/generate', [AiQuizController::class, 'generate'])->middleware(['account.auth', 'throttle:5,1']);
    Route::post('lessons/{lesson}/quizzes/ai/save', [AiQuizController::class, 'save'])->middleware('account.auth');
    Route::get('lessons/{lesson}/quizzes', [QuizController::class, 'index']);
    Route::post('lessons/{lesson}/quizzes', [QuizController::class, 'store'])->middleware('account.auth');
    Route::get('quizzes/{quiz}', [QuizController::class, 'show']);
    Route::put('quizzes/{quiz}', [QuizController::class, 'update'])->middleware('account.auth');
    Route::patch('quizzes/{quiz}', [QuizController::class, 'update'])->middleware('account.auth');
    Route::delete('quizzes/{quiz}', [QuizController::class, 'destroy'])->middleware('account.auth');
    Route::post('quizzes/{quiz}/publish', [QuizController::class, 'publish'])->middleware('account.auth');
    Route::post('quizzes/{quiz}/archive', [QuizController::class, 'archive'])->middleware('account.auth');
    Route::get('quizzes/{quiz}/questions', [QuestionController::class, 'index']);
    Route::post('quizzes/{quiz}/questions', [QuestionController::class, 'store'])->middleware('account.auth');
    Route::get('questions/{question}', [QuestionController::class, 'show']);
    Route::put('questions/{question}', [QuestionController::class, 'update'])->middleware('account.auth');
    Route::patch('questions/{question}', [QuestionController::class, 'update'])->middleware('account.auth');
    Route::delete('questions/{question}', [QuestionController::class, 'destroy'])->middleware('account.auth');
    Route::post('questions/{question}/reorder', [QuestionController::class, 'reorder'])->middleware('account.auth');
    Route::get('questions/{question}/options', [QuestionOptionController::class, 'index']);
    Route::post('questions/{question}/options', [QuestionOptionController::class, 'store'])->middleware('account.auth');
    Route::patch('options/{option}', [QuestionOptionController::class, 'update'])->middleware('account.auth');
    Route::put('options/{option}', [QuestionOptionController::class, 'update'])->middleware('account.auth');
    Route::delete('options/{option}', [QuestionOptionController::class, 'destroy'])->middleware('account.auth');

    // Quiz attempts require a signed-in account.
    Route::middleware('account.auth')->group(function () {
        Route::post('quizzes/{quiz}/attempts', [QuizAttemptController::class, 'start']);
        Route::get('quizzes/{quiz}/grades', [QuizAttemptController::class, 'grades']);
        Route::get('quiz-attempts', [QuizAttemptController::class, 'studentAttempts']);
        Route::get('quiz-attempts/{attempt}', [QuizAttemptController::class, 'show']);
        Route::put('quiz-attempts/{attempt}/answers', [QuizAttemptController::class, 'saveAnswers']);
        Route::post('quiz-attempts/{attempt}/submit', [QuizAttemptController::class, 'submit']);
    });

    // Payments and commissions
    Route::post('courses/{course}/checkout', [StripeCheckoutController::class, 'checkout'])->middleware('account.auth');
    Route::middleware('account.auth')->group(function () {
        Route::get('payments', [PaymentController::class, 'index']);
        Route::get('payments/{payment}', [PaymentController::class, 'show']);
        Route::get('students/{student}/payments', [PaymentController::class, 'studentHistory']);
        Route::get('commissions', [CommissionController::class, 'index']);
        Route::get('commissions/{commission}', [CommissionController::class, 'show']);
        Route::get('instructors/{instructor}/commissions', [CommissionController::class, 'instructorIndex']);
    });

    // Reviews
    Route::post('courses/{course}/reviews', [ReviewController::class, 'courseStore'])->middleware('account.auth');
    Route::put('reviews/{review}', [ReviewController::class, 'courseUpdate'])->middleware('account.auth');
    Route::patch('reviews/{review}', [ReviewController::class, 'courseUpdate'])->middleware('account.auth');
    Route::delete('reviews/{review}', [ReviewController::class, 'courseDestroy'])->middleware('account.auth');
    Route::post('reviews/{review}/report', [ReviewController::class, 'report'])->middleware('account.auth');
    Route::post('reviews/{review}/moderate', [ReviewController::class, 'moderate'])->middleware('account.auth');
    Route::post('courses/{course}/instructor-reviews', [ReviewController::class, 'instructorStore'])->middleware('account.auth');
    Route::put('instructor-reviews/{review}', [ReviewController::class, 'instructorUpdate'])->middleware('account.auth');
    Route::patch('instructor-reviews/{review}', [ReviewController::class, 'instructorUpdate'])->middleware('account.auth');
    Route::delete('instructor-reviews/{review}', [ReviewController::class, 'instructorDestroy'])->middleware('account.auth');

    // Course conversations are private and require an authenticated participant.
    Route::middleware('account.auth')->group(function () {
        Route::get('conversations', [ConversationController::class, 'index']);
        Route::post('courses/{course}/conversation', [ConversationController::class, 'store'])->middleware('throttle:10,1');
        Route::get('conversations/{conversation}', [ConversationController::class, 'show']);
        Route::get('conversations/{conversation}/messages', [ConversationController::class, 'messages']);
        Route::post('conversations/{conversation}/messages', [ConversationController::class, 'sendMessage'])->middleware('throttle:30,1');
        Route::delete('messages/{message}', [ConversationController::class, 'destroyMessage']);
    });

    // Notifications
    Route::middleware('account.auth')->group(function () {
        Route::get('notifications', [NotificationController::class, 'index']);
        Route::get('notifications/{notification}', [NotificationController::class, 'show']);
        Route::post('notifications/{notification}/read', [NotificationController::class, 'markRead']);
        Route::post('notifications/read-all', [NotificationController::class, 'markAllRead']);
        Route::delete('notifications/{notification}', [NotificationController::class, 'destroy']);
    });

    // Badges
    Route::post('badges', [BadgeController::class, 'store'])->middleware('account.auth');
    Route::put('badges/{badge}', [BadgeController::class, 'update'])->middleware('account.auth');
    Route::patch('badges/{badge}', [BadgeController::class, 'update'])->middleware('account.auth');
    Route::delete('badges/{badge}', [BadgeController::class, 'destroy'])->middleware('account.auth');
    Route::get('students/{student}/badges', [BadgeController::class, 'studentBadges'])->middleware('account.auth');
    Route::post('students/{student}/badges', [BadgeController::class, 'award'])->middleware('account.auth');
    Route::delete('students/{student}/badges/{badge}', [BadgeController::class, 'removeAward'])->middleware('account.auth');

    // Certificates
    Route::get('certificates/verify/{certificateNumber}', [CertificateController::class, 'verify'])->middleware('throttle:60,1')->name('certificates.verify');
    Route::middleware('account.auth')->group(function () {
        Route::get('students/{student}/certificates', [CertificateController::class, 'studentIndex']);
        Route::get('certificates/{certificate}/document', [CertificateController::class, 'document']);
        Route::get('certificates/{certificate}', [CertificateController::class, 'show']);
        Route::get('instructors/{instructor}/certificates', [CertificateController::class, 'instructorIndex']);
        Route::post('certificates', [CertificateController::class, 'store']);
    });
});

// auth

Route::prefix('v1/auth')->group(function () {
    Route::post('register', [AuthController::class, 'register']);
    Route::post('login', [AuthController::class, 'login']);
    Route::post('forgot-password', [AuthController::class, 'forgotPassword']);
    Route::post('reset-password', [AuthController::class, 'resetPassword']);

    Route::middleware('account.auth')->group(function () {
        Route::get('me', [AuthController::class, 'me']);
        Route::post('logout', [AuthController::class, 'logout']);
    });

});

// Protected routes for signed-in accounts
    Route::middleware(['web', 'account.auth'])->prefix('v1')->group(function () {
    Route::get('profile', [ProfileController::class, 'show']);
    Route::patch('profile', [ProfileController::class, 'update']);

    // StudentPreference routes
    Route::prefix('student')->group(function () {
        Route::get('preferences', [StudentPreferenceController::class, 'show']);
        Route::put('preferences', [StudentPreferenceController::class, 'update']);

        // recomended courses
        Route::get('recommended-courses', [
            StudentPreferenceController::class,
            'recommendedCourses',
        ])->middleware('onboarding.complete');
    });
});
