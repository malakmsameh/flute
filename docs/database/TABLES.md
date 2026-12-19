# Table Reference

All IDs are big integers unless noted. Foreign keys use cascades or restrict actions as documented in migrations.

| Table | Key columns | Important nullability / indexes |
|---|---|---|
| users | id PK; email UK; name, password, status; age | age is nullable for legacy accounts; phone/profile_image/email_verified_at nullable |
| instructors | id PK; email UK; admin FK; approval/status | approved_at/rejection_reason/profile fields nullable; approval/status indexes |
| admins | id PK; email UK | status not null |
| categories | id PK; slug UK; category_type (`instrument`, `subject`) | display name and description have Arabic/English columns; inactive legacy categories are retained |
| student_category_preferences | id PK; user_id FK; category_id FK; unique(user_id, category_id) | Student's saved instrument interests used for catalog recommendations |
| instructor_categories | id PK; instructor_id FK; category_id FK | unique(instructor_id, category_id) |
| courses | id PK; instructor/category FKs; title, price, currency, level, status (`draft`, `pending_review`, `published`, `archived`, `rejected`) | Arabic/English title and description; source_locale; translation_status; is_featured; submitted/reviewed timestamps; reviewer admin FK and feedback |
| lessons | id PK; course_id FK; title, YouTube video URL, order, duration, status | Arabic/English title, description, content and learning objectives; source_locale and translation_status; learning_objectives JSON; index(course_id, order) |
| lesson_materials | id PK; lesson_id FK; title/type/disk/path/filename/mime/size/order | all file metadata required |
| enrollments | id PK; user/course FKs; price, currency, enrolled_at/status | completed_at nullable; unique(user_id, course_id) |
| lesson_progress | id PK; enrollment/lesson FKs; is_completed/position | completed_at nullable; unique(enrollment_id, lesson_id) |
| quizzes | id PK; lesson_id FK; title/passing_score/total_marks/status | time_limit nullable; index(lesson_id,status) |
| questions | id PK; quiz_id FK; text/type/marks/order | explanation nullable |
| question_options | id PK; question_id FK; option_text/is_correct | |
| quiz_attempts | id PK; quiz/user FKs; attempt_number/total_marks/status | score/submitted_at nullable; unique(quiz_id,user_id,attempt_number) |
| quiz_answers | id PK; attempt/question FKs; option/answer/marks fields | selected option nullable; unique(attempt_id, question_id) |
| payments | id PK; enrollment FK; amount/currency/method/status | transaction_id/gateway_reference nullable unique; paid_at nullable |
| commissions | id PK; enrollment FK unique; instructor FK; amounts/rate/currency/status | one commission per enrollment |
| reviews | id PK; enrollment FK unique; rating/comment | comment nullable; report reason/status and moderation fields support review moderation |
| instructor_reviews | id PK; enrollment FK unique; rating/comment | comment nullable |
| conversations | id PK; user/instructor FKs | unique(user_id,instructor_id) |
| messages | id PK; conversation FK; sender_type/sender_id/message | polymorphic sender index; attachment nullable |
| notifications | UUID id PK; standard Laravel notification columns | notifiable morph index; data JSON |
| badges | id PK; name/criteria | description/image nullable |
| user_badges | id PK; user/badge FKs; earned_at | unique(user_id,badge_id) |
| certificates | id PK; enrollment FK unique; certificate_number UK; issued_at | certificate_url nullable |

Status and enum-like values are validated by application rules:

- Category type: `instrument`, `subject`; category status: `active`, `inactive`
- Course: `draft`, `pending_review`, `published`, `archived`, `rejected`
- Course/lesson translation status: `not_requested`, `pending_review`, `approved`, `rejected`
- Lesson/quiz: `draft`, `published`, `archived`
- Enrollment: `pending`, `active`, `completed`, `cancelled`
- Question: `multiple_choice`, `true_false`, `short_answer`
- Attempt: `in_progress`, `submitted`, `graded`
- Payment: `pending`, `completed`, `failed`, `refunded`
- Commission: `pending`, `paid`, `refunded`
