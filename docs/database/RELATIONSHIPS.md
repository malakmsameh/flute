# Eloquent Relationships

## Account and marketplace
- `User`: enrollments, quiz attempts, conversations; belongs to many badges
- `Instructor`: courses, commissions, conversations; belongs to one approving admin and many categories
- `Admin`: approved instructors; reviewed courses through `reviewed_by_admin_id`
- `Course`: belongs to the reviewing admin through `reviewedByAdmin`
- `Category`: courses; belongs to many instructors
- `Course`: instructor/category; lessons/enrollments; reviews through enrollments

## LMS
- `Lesson`: course; materials/quizzes/progress records
- `LessonMaterial`: lesson
- `Enrollment`: user/course; payments/progress; has one commission, review, instructor review and certificate
- `LessonProgress`: enrollment/lesson

## Quizzes
- `Quiz`: lesson; questions/attempts
- `Question`: quiz; options/answers
- `QuestionOption`: question
- `QuizAttempt`: quiz/user; answers
- `QuizAnswer`: attempt/question/selected option

## Financial and reviews
- `Payment`: enrollment
- `Commission`: enrollment/instructor
- `Review`: enrollment
- `InstructorReview`: enrollment

## Communication and gamification
- `Conversation`: user/instructor; messages
- `Message`: conversation; polymorphic sender
- `Badge`: belongs to many users
- `UserBadge`: user/badge
- `Certificate`: enrollment
