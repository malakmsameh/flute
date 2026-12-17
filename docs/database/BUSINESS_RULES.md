# Business Rules

## Publishing and ownership
- Only instructors with `approval_status=approved` and `status=active` may publish courses.
- Course updates must verify that the authenticated instructor owns `course.instructor_id`.
- Course enrollment and lesson access require an active enrollment. Completed enrollments may also receive read-only access.
- New lessons require a YouTube URL; uploaded lesson files are stored privately and downloaded through course authorization.

## Enrollment and payment
- Free courses may be activated without a payment.
- Paid courses remain pending until a completed and verified payment exists.
- `enrollments` is unique per student/course.
- Instructors may add existing active students to their own courses and block incomplete enrollments; blocked enrollments do not grant lesson access.
- Payment callbacks must use transaction/gateway identifiers and record only one verified success for activation.
- A successful paid enrollment creates at most one commission using 15% of `price_at_enrollment`.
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
- Conversations are unique per user/instructor pair.
- Messages may be sent only by the conversation's user or instructor; sender polymorphism alone does not enforce this.
- A certificate requires a completed enrollment and all course completion criteria; it is unique per enrollment.
