# Watter API v1 Endpoints

Base URL: `/api/v1`

All endpoints return JSON. Successful mutations use:

```json
{"success":true,"message":"Operation completed successfully.","data":{}}
```

Paginated endpoints include `data`, `current_page`, `last_page`, `per_page`, and `total`.
The existing session guards are preserved: `web` for students, `instructor` for instructors, and `admin` for administrators.
Send `Accept: application/json`. The versioned API uses the existing session guards and web session middleware; browser mutations must include the `X-XSRF-TOKEN` cookie value in the `X-XSRF-TOKEN` header. Upload endpoints require `multipart/form-data`; all other request bodies use JSON.

## Authentication and locale

| Method | URL | Purpose | Authentication / account | Parameters and body | Success | Errors |
|---|---|---|---|---|---|---|
| GET | `/api/preferences/locale` | Get locale preference | Optional | No body | `{"locale":"ar","authenticated":false}` | 401 |
| PUT | `/api/preferences/locale` | Set locale preference | Optional | `{"locale":"ar\|en"}` | Locale response | 422 |
| GET | `/api/v1/session` | Get the current account role and dashboard access state | Any authenticated account | No body | Account ID, name, role, and instructor approval state when applicable | 401 |
| POST | `/api/v1/auth/register` | Register a student or submit an instructor application | Public (CSRF required) | `account_type,name,email,password,password_confirmation`; instructor also requires `qualifications,experience_years,certificate` and optionally `phone` | Student account or pending instructor application | 422,503 |
| POST | `/api/v1/auth/student/register` | Register a student account | Public (CSRF required) | `name,email,password,password_confirmation`, optional `phone` | Student account | 422 |
| POST | `/api/v1/auth/student/login` | Sign in an active student using the `web` session guard | Public (CSRF required) | `email,password` | Student session with `role: student` | 403,422,429 |
| POST | `/api/v1/auth/student/logout` | Sign out student | Student | No body | Session invalidated | 401,403 |
| POST | `/api/v1/auth/instructor/login` | Sign in an approved active instructor | Public | `email,password` | Instructor session | 403,422 |
| POST | `/api/v1/auth/admin/login` | Sign in an active admin | Public | `email,password` | Admin session | 403,422 |
| POST | `/api/v1/auth/instructor/logout` | Sign out instructor | Instructor | No body | Session invalidated | 200 |
| POST | `/api/v1/auth/admin/logout` | Sign out admin | Admin | No body | Session invalidated | 200 |
| POST | `/api/v1/auth/forgot-password` | Send a reset link through the selected account broker; emailed URL carries `account_type` | Public | `account_type` (`student`, `instructor`, `admin`), `email` | Generic success message (does not reveal whether email exists) | 422 |
| POST | `/api/v1/auth/reset-password` | Reset a password through the selected account broker | Public | `account_type,email,token,password,password_confirmation` | Password reset confirmation | 422 |

## Categories and instructor categories

| Method | URL | Purpose | Authentication / account | Parameters and body | Success | Errors |
|---|---|---|---|---|---|---|
| GET | `/api/v1/categories` | List/search active categories; admins may filter status | Public/Admin | `search,category_type,status,sort,per_page` | Paginated localized categories (`name_ar`,`name_en`) | 422 |
| POST | `/api/v1/categories` | Create category | Admin | `name`, optional `name_ar,name_en,category_type,slug,description,image,status` | 201 category | 403,422 |
| GET | `/api/v1/categories/{category}` | Category details | Public | Path ID | Category with counts | 404 |
| PUT/PATCH | `/api/v1/categories/{category}` | Update category | Admin | `name,slug,description,image,status` | Updated category | 403,404,422 |
| DELETE | `/api/v1/categories/{category}` | Delete unused category | Admin | Path ID | 200 success | 403,409,404 |
| GET | `/api/v1/instructors/{instructor}/categories` | View instructor categories | Auth | Path instructor ID | Category array | 404 |
| POST | `/api/v1/instructors/{instructor}/categories` | Assign category | Admin | `{"category_id":1}` | 201 category array | 403,422 |
| PUT | `/api/v1/instructors/{instructor}/categories/{category}` | Replace assignment | Admin | `{"category_id":2}` | Updated array | 403,422 |
| DELETE | `/api/v1/instructors/{instructor}/categories/{category}` | Remove assignment | Admin | Path IDs | Success | 403,404 |

## Accounts

| Method | URL | Purpose | Authentication / account | Parameters and body | Success | Errors |
|---|---|---|---|---|---|---|
| GET | `/api/v1/students` | List students | Admin | `search,status,per_page,page` | Paginated students | 403 |
| GET | `/api/v1/students/{user}` | Student details | Admin | Path ID | Student | 403,404 |
| PATCH | `/api/v1/students/{user}` | Update student | Admin | `name,phone,profile_image,status` | Updated student | 403,422 |
| DELETE | `/api/v1/students/{user}` | Delete student | Admin | Path ID | Success | 403,409 |
| GET | `/api/v1/instructors` | List instructors | Admin | `search,status,approval_status,per_page,page` | Paginated instructors | 403 |
| GET | `/api/v1/instructors/{instructor}` | Instructor details | Admin | Path ID | Instructor | 403,404 |
| PATCH | `/api/v1/instructors/{instructor}` | Update/approve/suspend instructor | Admin | Profile fields, `approval_status,status,rejection_reason` | Updated instructor | 403,422 |
| DELETE | `/api/v1/instructors/{instructor}` | Delete instructor | Admin | Path ID | Success | 403,409 |
| GET | `/api/v1/admins` | List admins | Admin | `status,per_page,page` | Paginated admins | 403 |

Role-specific instructor and admin login/logout use the session guards documented above. Registration creates students immediately; instructor applications require an uploaded certificate and remain pending until admin approval. Admin self-registration is not supported. Password recovery uses account-specific brokers; the frontend reset URL includes the same account type.
Frontend-read-only fields: IDs, passwords, approved_by_admin_id, approved_at, and ownership IDs.

## Courses and lessons

| Method | URL | Purpose | Authentication / account | Parameters and body | Success | Errors |
|---|---|---|---|---|---|---|
| GET | `/api/v1/courses` | Search/paginate courses | Public sees published courses; instructors see only their own; admins can see all. Use `public_only=1` for the published catalog regardless of account type. | `search,category_id` (one category) or repeated `category_ids[]` (multiple categories), `category_type,instructor_id,level,min_price,max_price,currency,status,featured,public_only,sort(date/price/title/popularity/featured),direction,per_page` | Paginated localized courses with ratings and counts | 422 |
| GET | `/api/v1/courses/featured` | List featured courses | Public sees published courses | Same filters as catalog | Paginated featured courses | 422 |
| GET | `/api/v1/courses/popular` | List courses by active/completed enrollment count | Public sees published courses | Same filters as catalog | Paginated popular courses | 422 |
| GET | `/api/v1/courses/recommended` | Student recommendations, excluding courses already enrolled in; preferred instrument categories rank first, then popularity | Student | `per_page` | Paginated localized courses | 403,422 |
| GET | `/api/v1/students/me/category-preferences` | Read saved instrument interests | Student | None | Category array | 403 |
| PUT | `/api/v1/students/me/category-preferences` | Replace saved instrument interests (empty array clears preferences) | Student | `{"category_ids":[1,2]}` | Category array | 403,422 |
| POST | `/api/v1/courses` | Create course draft | Approved active instructor | `category_id,title,description,content_locale,price,currency,level`, optional thumbnail URL | 201 draft course | 403,422 |
| POST | `/api/v1/courses/ai/plan` | Generate an unpersisted course outline and lesson suggestions | Approved active instructor | `title,description,category_id,level,language`, optional `lesson_count,learning_goals` | Suggested plan; instructor review required | 403,422,502,503 |
| POST | `/api/v1/courses/{course}/ai/translate` | Suggest a course title and description translation; does not save it | Owner of unpublished course | `target_locale:ar\|en` | Translation suggestion; instructor review required | 403,422,502,503 |
| POST | `/api/v1/lessons/{lesson}/ai/translate` | Suggest lesson translation; does not save it | Owner of unpublished course | `target_locale:ar\|en` | Translation suggestion; instructor review required | 403,422,502,503 |

AI assistance defaults to the local Ollama OpenAI-compatible endpoint (`http://127.0.0.1:11434/v1`) and `qwen3.5:4b`. Install Ollama, start it with `ollama serve` if it is not already running, and run `ollama pull qwen3.5:4b` on machines that do not have the model. Ollama ignores the placeholder `AI_API_KEY=ollama`; no hosted API key is needed. Set `AI_ENDPOINT`, `AI_MODEL`, and `AI_API_KEY` in the backend environment to use another OpenAI-compatible provider. AI output is a suggestion only; the client should let the instructor review/edit it and then save through the existing course or lesson update endpoint.
| GET | `/api/v1/courses/{course}` | Course details and published lesson outline without protected lesson content | Public when published; owner/admin otherwise | Path ID | Course | 404 |
| PUT/PATCH | `/api/v1/courses/{course}` | Update course metadata/translations | Owner instructor or admin | Metadata, `content_locale`, translated fields, translation review status; admins may manage `is_featured` | Updated course | 403,404,409,422 |
| POST | `/api/v1/courses/{course}/submit` | Submit a draft for admin review | Approved active owner instructor | Path ID; course requires at least one lesson marked ready (`published`) | `pending_review` course | 403,409,422 |
| POST | `/api/v1/courses/{course}/review` | Approve/publish or reject a submitted course | Admin | `decision:approve\|reject`, required `feedback` when rejecting | Reviewed course with admin/timestamp | 403,409,422 |
| POST | `/api/v1/courses/{course}/thumbnail` | Upload course thumbnail | Owner instructor or admin | Multipart image `thumbnail`; JPG/PNG/WebP, max 5 MB | Stored public thumbnail URL | 403,422 |
| DELETE | `/api/v1/courses/{course}` | Delete course without enrollments | Owner instructor or admin | Path ID | Success | 403,409 |
| POST | `/api/v1/courses/{course}/publish` | Admin approval/publish shortcut for a submitted course | Admin | Path ID | Updated course | 403,409 |
| POST | `/api/v1/courses/{course}/unpublish` | Return course to draft | Owner or admin | Path ID | Updated course | 403 |
| POST | `/api/v1/courses/{course}/archive` | Archive while preserving course history | Owner or admin | Path ID | Updated course | 403,409 |
| GET | `/api/v1/courses/{course}/lessons` | List lessons | Enrolled student; course owner/admin otherwise | `status,per_page,page` | Students receive published lessons only; owner/admin may filter status | 404 |
| POST | `/api/v1/courses/{course}/lessons` | Create a lesson with a source locale | Owner instructor or admin | `title,description,content,content_locale,order,duration,learning_objectives,status`; `video_url` is required when published | 201 lesson | 403,422 |
| POST | `/api/v1/courses/{course}/students` | Add an existing active student to a course | Course owner instructor or admin | `{"email":"student@example.com"}` | 201 enrollment | 403,409,422 |
| GET | `/api/v1/lessons/{lesson}` | Lesson details | Enforced by course status/ownership | Path ID | Lesson, materials, quizzes | 404 |
| PUT/PATCH | `/api/v1/lessons/{lesson}` | Update lesson | Owner or admin | Editable lesson fields | Updated lesson | 403,422 |
| DELETE | `/api/v1/lessons/{lesson}` | Delete lesson | Owner or admin | Path ID | Success | 403 |
| POST | `/api/v1/lessons/{lesson}/reorder` | Reorder lesson | Owner or admin | `{"order":2}` | Updated lesson | 403,422 |

## Lesson materials

| Method | URL | Purpose | Authentication / account | Parameters and body | Success | Errors |
|---|---|---|---|---|---|---|
| GET | `/api/v1/lessons/{lesson}/materials` | List lesson materials | Published course/public rules; owner/admin draft rules | Path lesson ID | Material array | 404 |
| POST | `/api/v1/lessons/{lesson}/materials` | Upload material | Owner instructor or admin | Multipart: `title`, `material_type`, `file`, optional `order`. Max 50 MB. | 201 material | 403,422 |
| GET | `/api/v1/materials/{material}` | Material details | Course authorization | Path ID | Material | 404 |
| GET | `/api/v1/materials/{material}/download` | Download material through course authorization | Enrolled student, course owner, or admin | Path ID | File response | 404 |
| PUT/PATCH | `/api/v1/materials/{material}` | Update title/type/order | Owner or admin | JSON fields | Updated material | 403,422 |
| DELETE | `/api/v1/materials/{material}` | Delete uploaded material | Owner or admin | Path ID | Success | 403 |

Allowed material types: `video`, `pdf`, `audio`, `document`, `image`.
Stored file metadata is read-only to clients; `disk`, `file_path`, `mime_type`, `file_size`, and `original_filename` are server-generated. New uploads use private local storage and are streamed through the authorized download endpoint.

## Enrollments and progress

| Method | URL | Purpose | Authentication / account | Parameters and body | Success | Errors |
|---|---|---|---|---|---|---|
| GET | `/api/v1/enrollments` | Authorized enrollment list | Student/instructor/admin | `status,course_id,per_page,page` | Paginated enrollments | 401,403 |
| POST | `/api/v1/enrollments` | Enroll authenticated student | Student | `{"course_id":1}` | 201 enrollment | 403,422 |
| GET | `/api/v1/enrollments/{enrollment}` | Enrollment details | Student owner, course instructor, or admin | Path ID | Enrollment and payments | 403,404 |
| POST | `/api/v1/enrollments/{enrollment}/cancel` | Cancel eligible enrollment | Student owner | Path ID | Updated enrollment | 403,409 |
| POST | `/api/v1/enrollments/{enrollment}/block` | Block a student from a course | Owning instructor or admin | Path ID | Enrollment with `blocked` status | 403,409 |
| GET | `/api/v1/students/{student}/enrollments` | Student enrollment list | Student owner or admin | `status,per_page,page` | Paginated enrollments | 403 |
| GET | `/api/v1/enrollments/{enrollment}/progress` | Overall and lesson progress | Student owner, course instructor, or admin | Path ID | Progress summary | 403 |
| POST/PUT | `/api/v1/enrollments/{enrollment}/progress` | Create/update lesson progress | Student owner | `lesson_id,is_completed,last_position` | Progress record | 403,422 |

Free courses become `active`; paid courses become `pending`. Clients cannot set `price_at_enrollment`, `status`, or `completed_at`.

## Quizzes and questions

Quiz managers are active admins or active, approved instructors owning the lesson's course. Student reads require an active student, active/completed enrollment, and a published course, lesson and quiz. Quiz endpoints require authentication (401 for guests, 403 for denied roles/ownership/enrollment, 404 for missing/unavailable resources). Browser mutations require the existing session cookie and CSRF header.

| Method | URL | Role | Body/query | Successful data | Additional errors |
|---|---|---|---|---|---|
| GET | `/api/v1/lessons/{lesson}/quizzes` | Manager or eligible student | Instructor: `per_page` (1–100, default 10), `page` (min 1) | Paginated quizzes for instructor; array for student/admin; `questions_count` included | 422 |
| POST | `/api/v1/lessons/{lesson}/quizzes` | Manager | Quiz create fields below | 201 quiz | 422 |
| POST | `/api/v1/lessons/{lesson}/quizzes/ai/generate` | Active, approved instructor owning the lesson course | `scope`, optional `lesson_ids`, optional `title`, `question_count` (1–15), `difficulty` (`easy,medium,hard`), `question_types[]`, `locale` (`ar,en`), optional `instructions` (max 1000) | Unpersisted `preview` plus `requires_instructor_review:true` | 401,403,422,502,429 |
| POST | `/api/v1/lessons/{lesson}/quizzes/ai/save` | Active, approved instructor owning the target lesson course | Reviewed `title`, `description`, optional `passing_score` and `time_limit`, plus `questions[]` with text, type, difficulty, marks, explanation and answer options | 201 AI-marked quiz saved as `draft` | 401,403,422 |
| GET | `/api/v1/quizzes/{quiz}` | Manager or eligible student | None | Quiz with ordered questions/options | |
| PUT/PATCH | `/api/v1/quizzes/{quiz}` | Manager | Editable quiz fields below | Updated quiz | 409,422 |
| DELETE | `/api/v1/quizzes/{quiz}` | Manager | None | `null` | 409 |
| POST | `/api/v1/quizzes/{quiz}/publish` | Manager | None | Published quiz | 422 |
| POST | `/api/v1/quizzes/{quiz}/archive` | Manager | None | Archived quiz | |
| GET | `/api/v1/quizzes/{quiz}/questions` | Manager or eligible student | None | Ordered questions with options | |
| POST | `/api/v1/quizzes/{quiz}/questions` | Manager | Question fields below | 201 question | 409,422 |
| GET | `/api/v1/questions/{question}` | Manager or eligible student | None | Question with options | |
| PUT/PATCH | `/api/v1/questions/{question}` | Manager | Editable question fields | Updated question with options | 409,422 |
| DELETE | `/api/v1/questions/{question}` | Manager | None | `null` | 409 |
| POST | `/api/v1/questions/{question}/reorder` | Manager | `{"order":2}` | Updated question | 409,422 |
| GET | `/api/v1/questions/{question}/options` | Manager or eligible student | None | Option array | |
| POST | `/api/v1/questions/{question}/options` | Manager | `{"option_text":"Option","is_correct":true}` | 201 option | 409,422 |
| PUT/PATCH | `/api/v1/options/{option}` | Manager | `option_text,is_correct` | Updated option | 409,422 |
| DELETE | `/api/v1/options/{option}` | Manager | None | `null` | 409 |

Quiz create body: `title` (required string, max 255), `description` (nullable string), `passing_score` (required integer 0–100, percentage), `total_marks` (required integer ≥1), `time_limit` (nullable integer 1–525600, minutes), `max_attempts` (nullable integer 1–100000), `status` (optional `draft` or `archived`, defaults to draft). Manual creation sets `generated_by_ai` to false. On update these fields are optional and `published` is also permitted. Null limits mean unlimited. Once any attempt exists only status may be changed; quiz/lesson deletion and question/option mutations are blocked (409).

AI generation uses the configured `services.ai.model` (development default `qwen3.5:4b`) through the existing Ollama-compatible AI service. `scope` is `current_lesson`, `selected_lessons` (1–10 `lesson_ids` from the same course), or `course` (up to 20 lessons). The endpoint uses lesson descriptions, content, objectives, and attached-material names/types as source context. It returns an editable preview and does not write to the database. The frontend may request a single question when regenerating one; saved quizzes require 2–15 questions. The reviewed save route validates every option and exactly one correct answer, totals marks, then stores the quiz and questions atomically as a draft. Instructors publish it through the existing `/api/v1/quizzes/{quiz}/publish` endpoint.

Question body: required `question_text` (string), `question_type` (`multiple_choice`, `true_false`, `short_answer`), `order` (positive integer unique within quiz); optional `difficulty` (`easy,medium,hard`, defaults to `medium`), `marks` (positive integer, default 1), `explanation` (nullable string). Update fields are optional. Reorder does not swap occupied positions. Option body: `option_text` (required string, max 1000 on create), `is_correct` (optional boolean, default false); update accepts either field. Questions/options are editable only in draft quizzes without attempts.

Publication checks: at least one question; sum of marks equals total marks; exactly one correct option per question; normalized option texts distinct; ≥2 multiple-choice options, exactly 2 true/false options, exactly 1 short-answer key option. Invalid configurations return 422. Student questions contain only `id`, `quiz_id`, `question_text`, `question_type`, `order`, `marks`, `options`. Student option fields: `id`, `question_id`, `option_text`; short-answer options are empty. Correct flags and explanations are never included in student question payloads.

## Quiz attempts

| Method | URL | Role | Body/query | Successful data | Additional errors |
|---|---|---|---|---|---|
| POST | `/api/v1/quizzes/{quiz}/attempts` | Eligible student | None | 201 new or 200 resumed: `{attempt,questions}` | 409,422 |
| GET | `/api/v1/quiz-attempts` | Active student | `quiz_id` (optional positive integer), `per_page` (1–100, default 15), `page` | Paginated accessible personal attempts | 422 |
| GET | `/api/v1/quiz-attempts/{attempt}` | Attempt student or manager | None | `{attempt,answers}` | |
| PUT | `/api/v1/quiz-attempts/{attempt}/answers` | Eligible attempt student | `{"answers":[{"question_id":1,"selected_option_id":2},{"question_id":3,"answer_text":"C Major"}]}` | Saved answers array | 409,422 |
| POST | `/api/v1/quiz-attempts/{attempt}/submit` | Eligible attempt student | None | `{attempt,score,percentage,passed,answers}` | 409,422 |
| GET | `/api/v1/quizzes/{quiz}/grades` | Manager | `per_page` (1–100, default 15), `page` | Paginated summaries plus `student:{id,name}` | 422 |

Attempt summary fields: `id`, `quiz_id`, `user_id`, `attempt_number`, `score`, `total_marks`, `started_at`, `submitted_at`, `status`, `created_at`, `updated_at`, `quiz` (id, title, lesson_id, total_marks, passing_score, max_attempts, time_limit), `expires_at`, `percentage`, `passed`. Dates are serialized timestamps; `expires_at` is null for unlimited time; percentage and passed are null until graded. Current statuses: `in_progress`, `graded`, `expired` (legacy records may be `submitted`). Resume returns the same attempt and questions; use attempt detail to restore saved answers.

Save answers accepts a nonempty list of distinct `question_id` values. Questions must belong to the attempt quiz. Choice questions require a matching `selected_option_id` and null/omitted `answer_text`; short answers require nonblank `answer_text` (max 1000) and null/omitted `selected_option_id`. Save upserts answers; invalid batches roll back. Saved answer data includes IDs, selected option, answer text, and safe question metadata. Only graded results additionally include `marks_awarded`, `is_correct`, `grading_feedback`, and the question explanation. Submission requires every question answered, grades server-side, and rejects duplicate/closed submissions with 409. Expired attempts consume the configured limit. Short-answer grading is case-insensitive and trim-normalized, without AI.

## Payments and commissions

| Method | URL | Purpose | Authentication / account | Parameters and body | Success | Errors |
|---|---|---|---|---|---|---|
| GET | `/api/v1/payments` | Authorized payment list | Student, course instructor, or admin | `status,per_page,page` | Paginated payments | 401,403 |
| GET | `/api/v1/payments/{payment}` | Payment details | Student owner, course instructor, or admin | Path ID | Payment | 403,404 |
| GET | `/api/v1/students/{student}/payments` | Student payment history | Student owner or admin | Path ID | Payment array | 403 |
| GET | `/api/v1/commissions` | Commission list | Instructor or admin | `status,per_page,page` | Paginated commissions | 403 |
| GET | `/api/v1/commissions/{commission}` | Commission details | Commission instructor or admin | Path ID | Commission | 403,404 |
| GET | `/api/v1/instructors/{instructor}/commissions` | Instructor commissions | Instructor owner or admin | Path ID | Commission array | 403 |

No payment create, status update, or commission amount/rate endpoints are implemented. Successful enrollments generate one 15% commission only through trusted server-side workflows.

## Reviews

| Method | URL | Purpose | Authentication / account | Parameters and body | Success | Errors |
|---|---|---|---|---|---|---|
| GET | `/api/v1/courses/{course}/reviews` | Course reviews | Public | `page,per_page` | Paginated course reviews | 404 |
| GET | `/api/v1/courses/{course}/my-review` | Fetch the signed-in student's review for this course | Eligible student | No body | Review or `null` | 401,403 |
| POST | `/api/v1/courses/{course}/reviews` | Create course review | Eligible student | `{"rating":5,"comment":"..."}` | 201 review | 403,422 |
| PUT/PATCH | `/api/v1/reviews/{review}` | Update course review | Review owner or admin | `rating,comment` | Updated review | 403,422 |
| DELETE | `/api/v1/reviews/{review}` | Delete course review | Review owner or admin | Path ID | Success | 403 |
| POST | `/api/v1/reviews/{review}/report` | Report a course review | Signed-in student or instructor, excluding its author | `{"reason":"..."}` | 201 report | 403,409,422 |
| GET | `/api/v1/admin/reported-reviews` | List pending review reports | Admin | `page,per_page` | Paginated reports | 403,422 |
| POST | `/api/v1/reviews/{review}/moderate` | Dismiss a report or hide the review | Admin | `{"decision":"dismiss"}` or `{"decision":"hide"}` | Updated report | 403,409,422 |
| GET | `/api/v1/courses/{course}/instructor-reviews` | Instructor reviews | Public | `page,per_page` | Paginated instructor reviews | 404 |
| POST | `/api/v1/courses/{course}/instructor-reviews` | Create instructor review | Eligible student | `rating,comment` | 201 review | 403,422 |
| PUT/PATCH | `/api/v1/instructor-reviews/{review}` | Update instructor review | Review owner or admin | `rating,comment` | Updated review | 403,422 |
| DELETE | `/api/v1/instructor-reviews/{review}` | Delete instructor review | Review owner or admin | Path ID | Success | 403 |

## Conversations and messages

| Method | URL | Purpose | Authentication / account | Parameters and body | Success | Errors |
|---|---|---|---|---|---|---|
| GET | `/api/v1/conversations` | List accessible course conversations | Enrolled student or assigned instructor | `page,per_page` | Paginated conversations | 401,403 |
| POST | `/api/v1/courses/{course}/conversation` | Get or create the student's conversation for a course | Enrolled student; paid enrollment must be verified | Course ID in path | Conversation | 401,403,404; 10 requests/minute |
| GET | `/api/v1/conversations/{conversation}` | Conversation details | Eligible course participant | Path ID | Conversation | 401,403,404 |
| GET | `/api/v1/conversations/{conversation}/messages` | List messages and mark unread as read | Eligible course participant | `page,per_page` | Paginated messages | 401,403,404 |
| POST | `/api/v1/conversations/{conversation}/messages` | Send a message | Eligible course participant | JSON `message`, or multipart `message` and `attachment` | 201 message | 401,403,404,422; 30 requests/minute |
| DELETE | `/api/v1/messages/{message}` | Delete sender-owned message | Message sender, if still an eligible participant | Path ID | Success | 401,403,404 |
| POST | `/broadcasting/auth` | Authorize `private-conversations.{conversationId}` for live message events | Eligible course participant | `socket_id,channel_name` | Broadcast authorization | 401,403 |

Conversations are unique per student and course. Active or completed enrollments qualify; paid courses require a completed payment with a matching amount and currency and a provider reference. Message attachments are limited to 10 MB. Sender identity is derived from the authenticated account. Existing unscoped legacy conversations remain stored but are not returned by the course chat API.

## Notifications

| Method | URL | Purpose | Authentication / account | Parameters and body | Success | Errors |
|---|---|---|---|---|---|---|
| GET | `/api/v1/notifications` | Authenticated account notifications | Any active account guard | `page,per_page` | Paginated notifications | 401 |
| GET | `/api/v1/notifications/{notification}` | Notification details | Notifiable account owner | Path UUID | Notification | 404 |
| POST | `/api/v1/notifications/{notification}/read` | Mark read | Notifiable account owner | Path UUID | Updated notification | 404 |
| POST | `/api/v1/notifications/read-all` | Mark all read | Authenticated account | No body | Success | 401 |
| DELETE | `/api/v1/notifications/{notification}` | Delete notification | Notifiable account owner | Path UUID | Success | 404 |

## Badges and certificates

| Method | URL | Purpose | Authentication / account | Parameters and body | Success | Errors |
|---|---|---|---|---|---|---|
| GET | `/api/v1/badges` | List badges | Public | `search,per_page,page` | Paginated badges | 422 |
| POST | `/api/v1/badges` | Create badge | Admin | `name,description,image,criteria` | 201 badge | 403,422 |
| GET | `/api/v1/badges/{badge}` | Badge details | Public | Path ID | Badge | 404 |
| PUT/PATCH | `/api/v1/badges/{badge}` | Update badge | Admin | Editable fields | Updated badge | 403,422 |
| DELETE | `/api/v1/badges/{badge}` | Delete unused badge | Admin | Path ID | 403,409 |
| GET | `/api/v1/students/{student}/badges` | Student badges | Student owner or admin | Path ID | Badge array | 403 |
| POST | `/api/v1/students/{student}/badges` | Award badge | Admin | `{"badge_id":1,"earned_at":"2026-12-17 10:00:00"}` | 201 award | 403,422 |
| DELETE | `/api/v1/students/{student}/badges/{badge}` | Remove badge award | Admin | Path IDs | Success | 403 |
| GET | `/api/v1/students/{student}/certificates` | Student certificates | Student owner or admin | Path ID | Certificate array | 401,403,404 |
| GET | `/api/v1/certificates/{certificate}` | Private certificate details | Student owner or admin | Path ID | Certificate | 401,403,404 |
| GET | `/api/v1/certificates/{certificate}/document` | View or download printable HTML certificate | Student owner or admin | Optional `lang=ar/en`, `download=1` | HTML document | 401,403,404 |
| GET | `/api/v1/instructors/{instructor}/certificates` | Course certificate records | Approved instructor owner or admin | Path ID | Certificate array | 401,403,404 |
| POST | `/api/v1/certificates` | Issue an eligible certificate | Approved course owner instructor | `{"enrollment_id":1}` | 201 new certificate or 200 existing certificate | 401,403,404,422 |
| GET | `/api/v1/certificates/verify/{certificateNumber}` | Verify authenticity | Public (rate limited) | Unique certificate number | `valid`, certificate number, course title, completion and issue dates | 404,429 |

Certificates are issued manually by the approved instructor who owns the course. Lesson or quiz completion only updates enrollment completion. An active or completed enrollment must have completed every published lesson (at least one) and passed every published quiz belonging to a published lesson, using a graded attempt and the existing quiz passing rule. Paid enrollments must have a verified completed payment; active zero-price enrollments do not need a payment. Draft or archived content is not required. An existing certificate is returned unchanged on retry. The unique enrollment constraint and transaction prevent duplicates. The document is rendered privately from stored records; no public storage file URL is returned. Public verification never returns student identity or the private document.

## Common response and error behavior

- `200` success; `201` created; `204` is not currently used because mutations return success JSON.
- `400` bad request; `401` unauthenticated; `403` forbidden; `404` resource not found; `409` relationship/state conflict; `422` validation error.
- Validation failures use `{"success":false,"message":"The given data was invalid.","errors":{"field":["message"]}}`.
- Internal exceptions and database details are not exposed.
Students must have an active or completed enrollment to read published course lessons or protected lesson materials.

### Stripe test checkout (USD card payments)

- POST `/api/v1/courses/{course}/checkout` starts or resumes the signed-in student's checkout. Send no amount or student ID. Redirect to `data.url`.
- POST `/api/v1/stripe/webhook` accepts signed Stripe snapshot events. A paid completed session activates the pending enrollment. A declined card can be retried within Checkout. Closing Checkout leaves the payment pending until Stripe confirms completion or expiration.
- GET `/api/v1/payments` lists the current account's payments with pagination. GET `/api/v1/payments/{payment}` reads an authorized result. GET `/api/v1/students/{student}/payments` supports the existing student history workflow.
- Set STRIPE_SECRET_KEY to a test secret in backend/.env and FRONTEND_URL to the exact Vite origin used to log in. Run `stripe login` then `stripe listen --events checkout.session.completed,checkout.session.expired --forward-to http://127.0.0.1:8001/api/v1/stripe/webhook`. Set STRIPE_WEBHOOK_SECRET to that listener's signing secret and keep it running.
- Test only with Stripe test cards. Use 4242 4242 4242 4242 for success. Laravel stores the session ID as gateway_reference and a confirmed payment intent as transaction_id. An uncertain session creation older than 23 hours needs provider reconciliation before creating a different attempt.
