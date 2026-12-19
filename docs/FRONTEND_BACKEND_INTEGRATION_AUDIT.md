# Frontend–Backend Functionality Integration Audit

Audit date: 2026-12-19  
Branch: `malak` (ahead of `origin/malak` by 11 commits)  
Scope: incremental React/WATTAR implementation, browser QA for landing/catalog/course details and localized auth screens, API integration review, and build/lint. No database schema or payment code was modified. Laravel reset-link generation was corrected and covered by a focused feature test.

## Executive status

This LMS has broad integration coverage, but it is **not verified as fully integrated end to end**. Browser checks now cover public landing/catalog/course details, including real course data, filters, pagination, guest access behavior, and responsive navigation. Authenticated user journeys and admin/instructor workflows still need browser verification, so persistence and per-role update behavior remain unverified outside automated tests.

The most actionable findings are:

1. **Password reset link account type is now preserved:** generated URLs include the matching student, instructor, or admin account type. Focused Laravel test passes; actual email delivery and password redemption remain unverified.
2. **Unprotected-by-route middleware routes:** several endpoints rely on controller/helper authorization instead of route middleware. Code review confirms some checks (such as `NotificationController`, `PaymentController`, `QuizAccess`, `AccountContext`), but every such action still needs focused unauthorized-request tests; do not mistake absent route middleware alone as proof of exploitability.
3. **Version 1 scope mismatch:** instructor agenda components call `/api/v1/meetings*`, despite Version 1 explicitly excluding live classes, appointments, and scheduling. Mark this NOT REQUIRED for V1 pending product scope, not a missing API.
4. **Backend-only course AI assistance:** Laravel exposes planning and translation endpoints, but no React source references `/api/v1/courses/ai/plan`, `/api/v1/courses/{course}/ai/translate`, or `/api/v1/lessons/{lesson}/ai/translate`. Those endpoints are not available to users through the present React UI.
5. **Payment checkout is review-only:** a React checkout page exists and payment APIs exist, but the page intentionally does not call checkout or process a charge. Do not represent it as an integrated payment journey.
6. Build and lint pass. Backend suite has 65 passed, 5 failed, 1 skipped; all five are payment-related and unchanged from the prior WATTAR audit.

## Audit boundary and counts

- Laravel `route:list --path=api/v1 --json`: **166 method/route entries**, representing **114 unique route URIs** (multiple HTTP methods count separately). This includes authentication and utility routes, not 166 distinct product features.
- Frontend static scan: **48 literal API path patterns**. Dynamic interpolations and helpers mean this is a source-level pattern count, not an endpoint coverage percentage.
- Laravel: 30 controller files, 23 model classes, 45 migration files.
- Frontend lint: passed. Production build: passed with a large JavaScript chunk warning (~801 kB minified).
- Existing tests: 65 passed, 5 failed, 1 skipped (716 assertions).
- Public live API smoke check: `GET /api/v1/courses?public_only=1&per_page=2` returned HTTP 200, `success=true`, 2 records, `total=18`.
- Unauthenticated API smoke checks: admin dashboard returned 403; notifications and payments returned 401; a student badge URL returned 403; `GET` on the POST-only course AI plan route returned 405. These spot checks confirm denial for these exact requests only, not every endpoint/role combination.
- Not performed: exhaustive API payload capture for every route, authenticated browser journeys for all roles, database-diff verification after each UI mutation, all API negative/authorization cases, or screenshot comparison for all pages.

## Status definitions

- **FULLY INTEGRATED**: UI operation, API contract, database/business rule, error/success behavior, and user-visible result verified in an end-to-end workflow.
- **PARTIALLY INTEGRATED**: frontend and backend path exist, but one or more paths or verification criteria remain incomplete.
- **FRONTEND ONLY**: a UI interaction exists without a relevant backend/persistence requirement or endpoint (practice tools are local browser audio).
- **BACKEND ONLY**: relevant API/service exists but no corresponding user-facing React feature was found.
- **BROKEN**: verified code-level defect blocks or misroutes a workflow.
- **MISSING**: required feature absent from both sides or missing a required side entirely.
- **NOT REQUIRED**: intentionally outside Version 1 product scope.
- **NOT VERIFIED**: code suggests support, but required runtime/role/database evidence was not collected.

## Report A — Frontend to backend

| Feature / role | React implementation | API contract and data | Status and evidence |
|---|---|---|---|
| Public landing and discovery (guest/student) | `App.jsx`, `HomeDiscovery`, `homeSlice` | `GET /api/v1/courses/featured`, `/popular`, `/categories`; recommendation uses `/courses/recommended` when authenticated; `courses`, `categories` tables | PARTIALLY INTEGRATED. Live featured/popular cards appeared in the browser; responsive landing passed the nine required widths in Arabic and English. Student home is protected and redirected a guest to sign-in; personalized recommendations were not browser-tested. |
| Catalog search, multi-category/difficulty/price filters and paging (guest/student) | `CourseCatalogPage`, `CatalogFilters`, `catalogSlice` | `GET /api/v1/courses` with `search`, `category_ids[]`, `level`, price/currency, sort, page; categories endpoint | PARTIALLY INTEGRATED. Live search, combined Guitar+Piano filters (13 results), advanced-filter open/close and page 2 were verified. `/courses` passed the nine required widths in Arabic and English; instrument pills scroll within their own strip. |
| Course detail, reviews, enrollment CTA (guest/student) | `CourseDetailsPage`, `coursePageSlice`, `CourseActions` | `GET /courses/{course}`, `/reviews`; protected `/my-review`; `POST /reviews`, `/enrollments`; course/review/enrollment records | PARTIALLY INTEGRATED. Live `/courses/17` returned instructor data and three lessons; `/courses/21` showed an empty curriculum and a sign-in prompt after guest enrollment. The paid CTA remains a review-only checkout and was not activated. Course details passed nine widths in Arabic; no authenticated enrollment or database mutation was attempted. |
| Student registration/login/logout/session (student) | `RegisterPage`, `AccountLoginPage`, `authSlice`, `StudentApp` | `/auth/student/register`, `/auth/{role}/login`, `/auth/{role}/logout`, `/session`; role-specific guards and account tables | PARTIALLY INTEGRATED. Seeded student login succeeded and routed to onboarding because learning level was empty. Arabic/English onboarding copy and RTL/LTR direction were verified. Logout returned to student login. Registration submission and student home remain unverified; seeded preferences were not modified. `logoutStudent` Redux thunk itself targets student logout; shared `SignOutButton` selects the role endpoint. |
| Instructor registration/profile (guest/instructor) | `InstructorRegisterPage`, instructor settings/profile | `/auth/register`, `/profile`, session and instructor endpoints | PARTIALLY INTEGRATED. Seeded approved instructor login succeeded; `/instructor` rendered two courses and one active learner from API data. `/instructor/courses` and the create-draft dialog opened; no mutation was submitted. Registration submission and profile persistence not performed. |
| Password recovery/reset (guest) | `PasswordRecoveryPage` | `POST /api/v1/auth/forgot-password`, `reset-password`; account-specific brokers | PARTIALLY VERIFIED. Reset URL builder now includes `account_type`; automated feature test confirms student, instructor, and admin links include type, token, and email. React reset form was opened with an admin reset URL and selected the Admin broker/login route. Real email delivery and token redemption remain untested. |
| Instructor course create/edit/delete, thumbnail, submit/publish/archive (instructor/admin) | `InstructorDashboard`, `CourseForm`, `CourseManagement`, `CourseActions` | `/courses` CRUD, `/thumbnail`, `/submit`, `/review`, `/publish`, `/unpublish`, `/archive`; `courses`, `categories` | PARTIALLY INTEGRATED. Browser showed two seeded courses and opened the create-draft form with instrument, level, locale, price/currency, thumbnail and description fields. No mutation was submitted. Backend workflow tests verify drafts, submission/review/publishing, ownership, thumbnail validation and archive/delete rules. |
| Instructor lessons and materials (instructor/student) | `CourseManagement`, `LessonForm`, `MaterialManager`, learning components | `/courses/{course}/lessons`, `/lessons/{lesson}`, `/materials`; `lessons`, `lesson_materials`; learning access and private files | PARTIALLY INTEGRATED. Learning/owner-editor tests pass. File upload/download success, rejection and browser visibility were not exercised in this audit. |
| Instructor quiz authoring and AI generation (instructor) | `QuizManager` | `/lessons/{lesson}/quizzes`, `/ai/generate`, `/ai/save`, `/quizzes/{quiz}`, question/option CRUD, publish/archive; quiz/question/option tables | PARTIALLY INTEGRATED. Automated tests cover AI format handling, review/save/publish, ownership, question authoring and student access. Actual local Ollama call is skipped unless integration env is enabled. Browser edit/publish journey not run. |
| Student quiz attempts/results/history (student) | `QuizLibrary`, `QuizDetails`, `QuizAttempt`, `QuizResults`, `AttemptHistory` | `/quizzes`, `/quizzes/{id}/attempts`, `/quiz-attempts`, answers/submit/grades; attempt/answer data | PARTIALLY INTEGRATED. Quiz workflow and authorization tests pass. No real browser attempt with a seeded account was run in this audit. |
| Private course messaging (student/instructor) | `CourseChat`, `ChatWindow` | `/courses/{course}/conversation`, `/conversations`, messages; conversations/messages | PARTIALLY INTEGRATED. Automated tests verify eligibility, participant-only access and message persistence. Browser chat round trip not run here. |
| Notifications (signed-in roles) | `InstructorHeaderTools` | `/notifications`, read/read-all/delete; Laravel notification rows scoped to authenticated account | PARTIALLY INTEGRATED. UI exists for instructor header. Controller calls `AccountContext::requireAccount()` and scopes every record to that account. Student/admin UI coverage and browser delivery/read updates remain unverified. |
| Student profile/preferences/locale (student, guest) | `StudentProfilePage`, onboarding, locale switchers | `/profile`, `/student/preferences`, `/students/me/category-preferences`, `/preferences/locale`; account preference columns/tables/session | PARTIALLY INTEGRATED. Locale and preference automated tests pass; no full browser profile/preference persistence journey executed. |
| Student rewards (student/admin) | `StudentRewardsPage` | `GET /students/{student}/badges`; badge awards | PARTIALLY INTEGRATED. API/controller scopes student to self or admin; route does not carry `auth:sanctum`, so authorization depends on controller checks. Page uses authenticated student ID, but no browser/API run as a real account here. |
| Student practice piano/guitar/drums (student) | `PracticeLabPage`, `PracticeKit` | Browser Web Audio; no persistent API required by current feature design | FRONTEND ONLY by design. Existing learning browser test exercised practice interactions; standalone practice route was not separately verified in this pass. |
| Student certificates (student/instructor/admin) | `MyCertificatesPage`, `VerifyCertificatePage`, instructor certificate actions | `/students/{id}/certificates`, `/certificates`, `/certificates/{id}`, verify/document; `certificates`, enrollment/progress/quiz results | PARTIALLY INTEGRATED. Eligibility, idempotency, access and public verification tests pass. Browser issue/download/display journey not performed. |
| Student payment history/status (student/instructor/admin) | `PaymentsPage` | `/payments`, `/payments/{id}`, `/students/{id}/payments`; `payments`, enrollments | PARTIALLY INTEGRATED. Controller scopes payment visibility by role; payment test suite has known failures. UI/API live round-trip not performed. |
| Checkout review / paid enrollment (student) | `PaymentCheckoutPage` | `GET /courses/{course}` only; page’s payment control stays disabled | NOT REQUIRED for payment processing in this task. The review UI fetches course pricing, but no charge endpoint is called and no purchase workflow is claimed. |
| Instructor agenda/meeting scheduling (instructor) | `InstructorAgenda`, workspace `/instructor/agenda` | `/meetings*`, meeting records | NOT REQUIRED in Version 1. The component still exposes the route and API requests; this is a scope inconsistency that should be resolved against product requirements, not categorized as missing backend integration. |
| Course AI plan and course/lesson translation (instructor) | No matching API caller found in `frontend/src` | `POST /courses/ai/plan`, `/courses/{course}/ai/translate`, `/lessons/{lesson}/ai/translate`; AI service config | BACKEND ONLY. The backend feature is not reachable from the React course/lesson editors. |
| Instructor category assignment (admin/instructor) | No dedicated assignment interface found in `frontend/src` | Instructor-category relationship and `/instructors/{id}/categories` management routes | BACKEND ONLY unless the team confirms this is not a user-facing workflow. Course category selection is a different operation. |

## Report B — Backend to frontend

Route inventory was enumerated from Laravel’s actual route registry (166 method entries / 114 unique URIs). Code review sampled controllers, middleware and matching React callers. The table groups related endpoints so repeated `PUT`/`PATCH` aliases are not misrepresented as distinct product features.

| Backend feature / endpoint family | React surface | Database support | Status |
|---|---|---|---|
| Auth, session, account registration and locale preferences | Auth pages, session-aware layouts, language switch controls | `users`, `instructors`, `admins` and locale fields/session | PARTIALLY INTEGRATED; reset-link account type fixed and tested, but registration/login submissions and authenticated browser journeys remain unverified. |
| Public categories and course discovery | Home, catalog, filters and course detail | `categories`, `courses`, `instructors` | PARTIALLY INTEGRATED; public API smoke check passed. |
| Instructor course management/review workflow | Course dashboard/form/actions; admin approvals/resources | `courses`, categories, instructor/admin keys | PARTIALLY INTEGRATED; backend feature coverage exists; browser mutation verification missing. |
| Lesson, material, protected learning and progress | Instructor editor and student learning pages | `lessons`, `lesson_materials`, enrollments/progress | PARTIALLY INTEGRATED; test coverage exists. |
| Quiz authoring, AI quiz preview/save, attempt, grade | Instructor QuizManager and student quiz routes | `quizzes`, questions/options, attempts/answers | PARTIALLY INTEGRATED; local AI model integration skipped without opt-in env. |
| Chat and notifications | Chat UI and instructor notification tools | conversation/message tables; Laravel notification table | PARTIALLY INTEGRATED; controller-level identity/ownership checks reviewed. |
| Student preferences, recommendations, rewards, certificates | Student home, preferences, rewards and certificate pages | preference tables/columns, badge pivots, certificates | PARTIALLY INTEGRATED; browser persistence not verified in this pass. |
| Payments, checkout, commissions | Payment status/history UI; checkout review page has no payment action | payments, commissions, enrollments | PARTIALLY INTEGRATED at history/status API level; checkout purchase journey UI ONLY. Payment suite failures remain. |
| AI course plan/course translation/lesson translation | No React caller identified | Course/lesson translation fields; AI config/services | BACKEND ONLY. Instructor cannot invoke these APIs in current frontend. |
| Instructor category assignment | No dedicated matching React interface found in source scan | Instructor-category relationship | BACKEND ONLY unless existing course-category selection is deemed the intended workflow; that does not manage instructor category assignments. |
| Meetings/calendar | `InstructorAgenda` exists and calls the endpoints | `instructor_meetings` data | NOT REQUIRED for V1; exposed UI/API conflicts with the project’s no-scheduling rule. |
| Admin account/category/review moderation endpoints | Admin dashboard, approvals, resource pages | account/category/review tables | PARTIALLY INTEGRATED; no full admin mutation journey verified. |

### API contract and data consistency notes

- API responses are generally wrapped by `ApiResponse` (`success`, `message`, `data`) with paginated responses carrying pagination fields. React’s `apiData()` unwraps `data`; catalog and quizzes consume pagination fields directly. These contracts align in inspected paths.
- Axios `apiClient` sends cookies, XSRF header support, `Accept: application/json`, and `X-Locale`; its error interceptor preserves HTTP status and validation errors. File uploads use `FormData` via the same client; no explicit multipart content type is forced, allowing the browser boundary.
- One inconsistency in account approach remains: most auth uses cookie-backed session endpoints while some discovery thunks optionally use a Redux bearer `token` and `/auth/me`. Current page code falls back to `/session`, but the state/token lifecycle should be reviewed to prevent stale or absent token assumptions.
- Multiple generic auth routes exist alongside role-specific session routes (`/api/v1/auth/login|logout` and `/auth/{student,instructor,admin}/...`). React primarily uses role-specific paths. The generic aliases are not evidence of a broken workflow, but are duplicate API surface to document or consolidate separately.
- Laravel pagination and query names align in the inspected catalog and quiz code; a full automated contract comparison of all 114 URI templates was not performed.

## Authorization and security review

- Many routes lack `auth:sanctum` at the route declaration and instead rely on `AccountContext`, `QuizAccess`, `ConversationAccess`, controller checks, or role ownership. Examples inspected: notification operations require an account and filter by that account; payment endpoints require an account and scope by student/instructor; quiz/question methods call `QuizAccess`; category mutations require admin. This pattern can be valid, but every route needs negative tests for guest, wrong role, and wrong owner.
- Several operations are explicitly protected by route middleware (`auth:sanctum` or `account.auth`). Public endpoints such as published catalog/course reads and certificate verification are expected.
- No blanket claim of authorization safety is made from route declarations alone. Automated tests already cover course ownership, quiz ownership, student enrollment, private chat participants, certificates, seed login, and admin reports; uncovered controller-only routes should be tested.
- File access should continue to be checked through `Learning`/material authorization. No adversarial private-file request was sent in this audit.
- Route changes should move authorization into route middleware/policies only where it preserves existing multi-guard `AccountContext` behavior. Do not add Sanctum blindly: the app supports student/instructor/admin guards and uses `EnsureAccountAuthenticated` for cross-guard chat.

## Report C — Complete integration status by family

The integration statuses below cover 21 feature families, not counts of every button or endpoint. A complete exhaustive feature-by-feature count is not meaningful until every individual React control and route has been manually exercised; this audit does not invent a completion percentage.

| Status | Feature families | Summary |
|---|---:|---|
| FULLY INTEGRATED | 0 | No complete user journey was independently run in a browser with request, persisted database result, and updated UI during this audit. Automated tests prove parts of several families. |
| PARTIALLY INTEGRATED | 15 | Both UI and backend exist; tests or code review support them, but end-to-end proof is incomplete. |
| FRONTEND ONLY | 1 | Local browser-audio practice tools; current scope requires no persistence. |
| BACKEND ONLY | 2 | Course/lesson AI assist; instructor category assignment interface. |
| BROKEN | 0 | The account-type reset-link defect was corrected. |
| MISSING | 0 newly proven | No additional missing full-stack feature was proven in this static/runtime pass; WATTAR’s separate missing coach/follow-up/discount/PayPal-confirmation entries remain in its migration inventory. |
| NOT REQUIRED | 2 | Paid checkout execution in this task; live meeting/agenda scheduling under current V1 rule. |
| NOT VERIFIED | Many individual controls/endpoints | Full browser journeys for all roles, full route payload comparison and DB diffs remain outstanding. |

Status family count is a practical summary of the rows in Reports A/B and intentionally does not treat API availability as end-to-end proof.

## Tests and observed results

- `frontend`: `npm run lint` — PASS.
- `frontend`: `npm run build` — PASS; warning for the ~801 kB minified JS chunk (>500 kB).
- `frontend`: `npm run test:learning` — PASS after the browser test explicitly selects English on its mock origin; desktop and mobile learning, practice and WATTAR discovery checks pass with no page errors.
- `backend`: `php artisan test --filter=CourseDiscoveryWorkflowTest` — 12 passed (60 assertions); `--filter=AiCourseAssistanceTest` — 4 passed (17 assertions). A broader `--filter=Course` also matched a Stripe payment test, which fails because this local install lacks `Stripe\\ApiRequestor`; the isolated course suites pass.
- `backend`: `php artisan test --filter=PasswordResetLinkTest` — PASS (1 test, 6 assertions), verifying correct account type/email/token in reset links for student, instructor, and admin.
- `backend`: `php artisan test` — **65 passed, 5 failed, 1 skipped (716 assertions)**.
  - `PaymentConcurrencyTest`: webhook race expected HTTP 204, received 500.
  - `StripePaymentTest`: missing `Stripe\\HttpClient\\ClientInterface`; three subsequent Stripe cases fail from SQLite “cannot start a transaction within a transaction”.
  - The failures are all payment-related; payment implementation was not changed.
- Local API smoke: `GET /api/v1/courses?public_only=1&per_page=2` — HTTP 200, success true, two returned records, total 18.
- Existing relevant automated coverage passed for course discovery/ownership, enrollment and protected lessons, AI quiz review/publish, chat participant checks, account sessions, locale restoration, certificates, and seed account hashing/authentication. This is test coverage, not browser proof for all UI paths.

## WATTAR migration coordination

The latest `docs/WATTAR_MIGRATION_AUDIT.md` inventory remains at 97 HTML files: 81 PARTIAL, 3 UI ONLY, 4 MISSING, 0 BROKEN, 9 OUT OF SCOPE, 0 COMPLETE. This cycle browser-checked the landing/catalog/detail routes and responsive layouts, but those rows remain PARTIAL because authenticated workflows and full visual parity are not yet verified. It adds clarifying cross-audit findings:

- `reset-password.html` is now PARTIAL: reset links carry the correct account type and React selected the admin account type in browser; delivery/redemption are not tested.
- Checkout variants stay UI ONLY; backend checkout API presence does not mean the React review screen processes payment.
- AI course plan/translation is backend-only integration and does not change whether a WATTAR screen has visual parity.
- Meetings are outside V1 and should not be reported as missing integration.

## Prioritized follow-up

1. Exercise real password-reset email delivery and successful token redemption for each account type; keep the new link test as regression coverage.
2. Complete security tests for endpoints without route auth middleware (guest, wrong account type, non-owner), then add route middleware/policies where safe.
3. Resolve V1 agenda/meeting contradiction with the team; hide/remove the UI and stop using meeting endpoints in V1, or explicitly revise scope.
4. Connect instructor course/lesson AI assistance to React only if it is still an agreed feature; implement editable suggestions and explicit instructor acceptance before persistence.
5. Add instructor category assignment UI if that operation is part of admin or instructor product requirements.
6. Run student, instructor, and admin browser journeys with seeded accounts; capture network payload/response, database before/after, and UI state for each mutation.
7. Re-run the WATTAR viewport matrix and English LTR tests after any UI changes; retain separate visual, responsive, functionality, and API status fields.
8. Investigate existing payment test failures separately; do not conflate these with the review-only checkout page.
9. Add a contract test or generated endpoint map to detect drift in route names, request fields, response wrapping, enum values, and pagination fields.

## Completion statement

The frontend and backend are connected across most core LMS feature families, and meaningful backend tests pass. The application is not yet proven fully integrated: course AI assistance is inaccessible from React, meeting/scheduling UI conflicts with V1 scope, payment tests have environment/dependency failures, and authenticated browser/database journeys have not been exercised exhaustively. Password reset link account-type generation is fixed, but actual email delivery and token redemption remain unverified. This document records findings; the WATTAR migration pass made the frontend changes described there.

