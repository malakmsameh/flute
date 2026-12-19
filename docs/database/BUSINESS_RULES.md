# Business Rules

## Course discovery, review and ownership
- Categories are typed as `instrument` or `subject`; Music Theory is a subject category. Arabic and English category names are seeded for both interface locales.
- The course lifecycle is `draft` → `pending_review` → `published`, or `rejected` after admin review. Rejected courses may be edited and resubmitted. Published courses can be unpublished or archived without deleting enrollment history.
- Only approved, active instructors may create and submit courses. Only an admin may approve and publish a course after it is submitted.
- Course metadata changes are restricted to the course owner or an admin. A course awaiting review cannot be edited.
- Featured status is admin-managed; popular ordering counts active and completed enrollments, excluding pending and cancelled records.
- Course and lesson source text is retained in its original language. Arabic and English content fields keep translations separate; translations are suggestions until the instructor marks them reviewed. The API returns the best available content for the request locale and falls back to the source text if a translation is missing.
- AI-generated plans should remain in frontend state until instructor confirmation. Confirmed course and lesson data can then be saved as drafts. AI provider calls and automatic translation are owned by the AI feature implementation, not this database/API foundation.
- Course enrollment and lesson access require an active enrollment. Completed enrollments may also receive read-only access.
- Draft lessons can be saved without a video. Marking a lesson ready requires a YouTube URL. Uploaded lesson files are stored privately and downloaded through course authorization.

## Enrollment and payment
- Free courses may be activated without a payment.
- Paid courses remain pending until a completed and verified payment exists.
- `enrollments` is unique per student/course.
- Instructors may add existing active students to their own courses and block incomplete enrollments; blocked enrollments do not grant lesson access.
- Payment callbacks must use transaction/gateway identifiers and record only one verified success for activation.
- A successful paid enrollment creates at most one commission using 10% of `price_at_enrollment`.
- Refunded payments update payment status and commission status consistently.

## Progress and quizzes
- Lesson progress must belong to a lesson in the enrollment's course.
- Quiz answers must reference a question in the attempt's quiz.
- Selected options must belong to the selected answer's question.
- Correct option flags remain server-side and must be omitted from student quiz payloads until submission/results.
- AI marks are suggestions only and are never final until instructor approval.

## AI workflows
- AI course plans and lesson quizzes are not persisted until instructor confirmation.
- Confirmed AI course plans create course and lesson records with `draft` status.
- Confirmed AI quizzes create only quiz, question and option records with `draft` status.
- No AI API calls or temporary AI tables are implemented in this foundation.

## Reviews, chat and certificates
- Course and instructor reviews require an enrollment and one row per enrollment.
- Signed-in students and instructors may report another visible course review. Admin moderation keeps the report decision on the existing `reviews` row and hides reviews marked for removal from public lists and course rating aggregates.
- Conversations are unique per user/instructor pair.
- Messages may be sent only by the conversation's user or instructor; sender polymorphism alone does not enforce this.
- A certificate requires a completed enrollment and all course completion criteria; it is unique per enrollment.
