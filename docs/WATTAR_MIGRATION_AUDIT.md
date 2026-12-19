# WATTAR to React/Laravel migration audit

Generated from the WATTAR HTML directory and current route/backend inspection. WATTAR contains **97 HTML files** (its README calls 95 the design set; files also include directory/component utilities and duplicates for mobile/result states). A PARTIAL status means the app has a related real workflow, not that it is pixel-matched or fully verified.

## Current architecture snapshot

- React: `frontend/src/App.jsx` plus student routing in `frontend/src/student/StudentApp.jsx`; 74 JSX files.
- Laravel: 30 controllers, 45 migrations, and feature tests covering courses, auth, learning, quizzes, chat, locale, certificates, and payment.
- Existing API coverage includes courses/search/recommendations, categories, enrollment/progress, lesson materials, quiz authoring/attempts, private conversations, notifications, profile/preferences, badges, certificates, payments, admin resources, and instructor summaries.
- Payment checkout API and Stripe-related code already exist in this branch. No Stripe implementation was added in this pass. A checkout review page exists; discount/PayPal-specific views remain outside the payment scope.
- Newly mapped pages: `/student/rewards` (real badge API), `/student/practice` (browser-generated piano, guitar, and drum practice tools), `/student/checkout/:courseId` (course/price review only; no payment is started), `/forgot-password`, and `/reset-password`.

## Page-by-page mapping

| WATTAR HTML | Current React route / status | Status detail |
|---|---|---|
| `admin-courses.html` | /admin and /admin/:resource | PARTIAL | Admin dashboards/resources/review moderation exist. |
| `admin-payments.html` | /student/payments or /admin/payments | PARTIAL | Laravel payment history/admin records exist; design correspondence needs visual QA. |
| `admin-reports.html` | /admin and /admin/:resource | PARTIAL | Admin dashboards/resources/review moderation exist. |
| `admin-rewards.html` | /admin and /admin/:resource | PARTIAL | Admin dashboards/resources/review moderation exist. |
| `admin-updated.html` | /admin and /admin/:resource | PARTIAL | Admin dashboards/resources/review moderation exist. |
| `admin-users.html` | /admin and /admin/:resource | PARTIAL | Admin dashboards/resources/review moderation exist. |
| `admin.html` | /admin and /admin/:resource | PARTIAL | Admin dashboards/resources/review moderation exist. |
| `adult-preferences.html` | /onboarding | PARTIAL | Student onboarding/preferences exist; age-specific WATTAR modes are not separate product flows. |
| `agenda.html` | No V1 route | OUT OF SCOPE | Live events/scheduling are excluded by the existing Version 1 scope. |
| `approval.html` | /instructor, /instructor/students, /instructor/pending, /admin/approvals | PARTIAL | Instructor/admin dashboard and review APIs exist. |
| `approved.html` | /instructor, /instructor/students, /instructor/pending, /admin/approvals | PARTIAL | Instructor/admin dashboard and review APIs exist. |
| `beatmaking-course.html` | /courses/:id | PARTIAL | Real course details/curriculum/enrollment exist; WATTAR sample pages are not individual seeded product routes. |
| `certificate.html` | /student/certificates and /certificates/verify | PARTIAL | Certificate listing/issue/verify APIs exist. |
| `checkout.html` | `/student/checkout/:courseId` | UI ONLY | Course and price review page is present; the payment CTA stays disabled. |
| `classical-preferences.html` | /onboarding | PARTIAL | Student onboarding/preferences exist; age-specific WATTAR modes are not separate product flows. |
| `coach.html` | No matching React/API route | MISSING | WATTAR AI coach is documented as a static AI mockup; no coach API exists. |
| `component-kit.html` | Reference utility; no product route | OUT OF SCOPE | Directory/component showcase, not a learner workflow. |
| `confidence-preferences.html` | /onboarding | PARTIAL | Student onboarding/preferences exist; age-specific WATTAR modes are not separate product flows. |
| `course-editor.html` | /instructor/courses | PARTIAL | Course create/edit/review workflow exists in React/Laravel. |
| `course-saved.html` | /instructor/courses | PARTIAL | Course create/edit/review workflow exists in React/Laravel. |
| `course.html` | /courses/:id | PARTIAL | Compared with the live React detail route; real course/instructor/lesson data and guest enrollment handling render. Paid checkout remains review-only. |
| `create-event.html` | No V1 route | OUT OF SCOPE | Live events/scheduling are excluded by the existing Version 1 scope. |
| `directory.html` | Reference utility; no product route | OUT OF SCOPE | Directory/component showcase, not a learner workflow. |
| `discount-checkout.html` | `/student/checkout/:courseId` | UI ONLY | Shared checkout review page; discount pricing is not implemented. |
| `discount-confirmed.html` | No separate route | MISSING | No discount workflow exists. |
| `discount-history.html` | /student/payments or /admin/payments | PARTIAL | Laravel payment history/admin records exist; design correspondence needs visual QA. |
| `drum-pad-pressed.html` | /student/practice and /courses/:id/learn | PARTIAL | Browser piano/guitar/drum practice available; game-state variants are not all reproduced. |
| `drum-preferences.html` | /onboarding | PARTIAL | Student onboarding/preferences exist; age-specific WATTAR modes are not separate product flows. |
| `drums-lab.html` | /student/practice and /courses/:id/learn | PARTIAL | Browser piano/guitar/drum practice available; game-state variants are not all reproduced. |
| `ear-training.html` | /student/practice and /courses/:id/learn | PARTIAL | Browser piano/guitar/drum practice available; game-state variants are not all reproduced. |
| `event-details.html` | No V1 route | OUT OF SCOPE | Live events/scheduling are excluded by the existing Version 1 scope. |
| `event-registered.html` | No V1 route | OUT OF SCOPE | Live events/scheduling are excluded by the existing Version 1 scope. |
| `explore-piano.html` | /courses and /courses?category_ids[]=… | PARTIAL | Search, category filters, paging and real courses exist; mobile variants use responsive route. |
| `explore.html` | /courses and /courses?category_ids[]=… | PARTIAL | Compared with WATTAR desktop reference. Live search, multi-instrument filters, advanced filters, pagination and course details work; visual parity is partial. |
| `follow-up-requested.html` | No matching product route | MISSING | No backend follow-up workflow found. |
| `free-lesson-2.html` | /courses/:id/learn?lesson=:id | PARTIAL | Real protected lesson/progress flow exists; standalone sample states map to dynamic lesson states. |
| `free-lesson.html` | /courses/:id/learn?lesson=:id | PARTIAL | Real protected lesson/progress flow exists; standalone sample states map to dynamic lesson states. |
| `free-preview-playing.html` | /courses/:id/learn?lesson=:id | PARTIAL | Real protected lesson/progress flow exists; standalone sample states map to dynamic lesson states. |
| `generated-quiz.html` | /student/quizzes, /student/attempts/:id, /student/results/:id | PARTIAL | Quiz generation, attempts and results exist; visual state parity needs QA. |
| `guitar-chord-pressed.html` | /student/practice and /courses/:id/learn | PARTIAL | Browser piano/guitar/drum practice available; game-state variants are not all reproduced. |
| `guitar-course.html` | /courses/:id | PARTIAL | Real course details/curriculum/enrollment exist; WATTAR sample pages are not individual seeded product routes. |
| `guitar-lab.html` | /student/practice and /courses/:id/learn | PARTIAL | Browser piano/guitar/drum practice available; game-state variants are not all reproduced. |
| `guitar-preferences.html` | /onboarding | PARTIAL | Student onboarding/preferences exist; age-specific WATTAR modes are not separate product flows. |
| `history.html` | /student/payments or /admin/payments | PARTIAL | Laravel payment history/admin records exist; design correspondence needs visual QA. |
| `index.html` | `/student/login` | PARTIAL | WATTAR sign-in structure is implemented through the shared React auth layout. Arabic/English text and the RTL poster were checked, and seeded student/instructor/admin logins reached their expected role routes; new students still require onboarding before the student home route. Full responsive parity remains unverified. |
| `instructor-analytics.html` | /instructor, /instructor/students, /instructor/pending, /admin/approvals | PARTIAL | Instructor/admin dashboard and review APIs exist. |
| `instructor-events.html` | No V1 route | OUT OF SCOPE | Live events/scheduling are excluded by the existing Version 1 scope. |
| `instructor-pending.html` | /instructor, /instructor/students, /instructor/pending, /admin/approvals | PARTIAL | Instructor/admin dashboard and review APIs exist. |
| `instructor-students.html` | /instructor, /instructor/students, /instructor/pending, /admin/approvals | PARTIAL | Instructor/admin dashboard and review APIs exist. |
| `instructor.html` | /instructor, /instructor/students, /instructor/pending, /admin/approvals | PARTIAL | Instructor/admin dashboard and review APIs exist. |
| `intermediate-preferences.html` | /onboarding | PARTIAL | Student onboarding/preferences exist; age-specific WATTAR modes are not separate product flows. |
| `interval-feedback.html` | /student/practice and /courses/:id/learn | PARTIAL | Browser piano/guitar/drum practice available; game-state variants are not all reproduced. |
| `interval-retry.html` | /student/practice and /courses/:id/learn | PARTIAL | Browser piano/guitar/drum practice available; game-state variants are not all reproduced. |
| `junior-preferences.html` | /onboarding | PARTIAL | Student onboarding/preferences exist; age-specific WATTAR modes are not separate product flows. |
| `junior-studio.html` | /student/home | PARTIAL | Student home exists; special WATTAR mode variants are not separate routes. |
| `lesson-editor.html` | /courses/:id/lessons/edit | PARTIAL | Lesson editor exists in Learning route. |
| `lesson-playing.html` | /courses/:id/learn?lesson=:id | PARTIAL | Real protected lesson/progress flow exists; standalone sample states map to dynamic lesson states. |
| `lesson.html` | /courses/:id/learn?lesson=:id | PARTIAL | Real protected lesson/progress flow exists; standalone sample states map to dynamic lesson states. |
| `mobile-agenda.html` | No V1 route | OUT OF SCOPE | Live events/scheduling are excluded by the existing Version 1 scope. |
| `mobile-course.html` | /courses/:id | PARTIAL | Real course details/curriculum/enrollment exist; WATTAR sample pages are not individual seeded product routes. |
| `mobile-event-registered.html` | No V1 route | OUT OF SCOPE | Live events/scheduling are excluded by the existing Version 1 scope. |
| `mobile-explore.html` | /courses and /courses?category_ids[]=… | PARTIAL | Compared at mobile width. Responsive catalog and WATTAR-style bottom quick navigation exist; React retains additional live filters and a top hamburger instead of the reference's curated mock cards. |
| `mobile-lesson.html` | /courses/:id/learn?lesson=:id | PARTIAL | Real protected lesson/progress flow exists; standalone sample states map to dynamic lesson states. |
| `mobile-practice.html` | /student/practice and /courses/:id/learn | PARTIAL | Browser piano/guitar/drum practice available; game-state variants are not all reproduced. |
| `moderation-item.html` | /admin and /admin/:resource | PARTIAL | Admin dashboards/resources/review moderation exist. |
| `moderation-resolved.html` | /admin and /admin/:resource | PARTIAL | Admin dashboards/resources/review moderation exist. |
| `moderation.html` | /admin and /admin/:resource | PARTIAL | Admin dashboards/resources/review moderation exist. |
| `onboarding-junior.html` | /onboarding | PARTIAL | Student onboarding/preferences exist; age-specific WATTAR modes are not separate product flows. |
| `onboarding-teen.html` | /onboarding | PARTIAL | Student onboarding/preferences exist; age-specific WATTAR modes are not separate product flows. |
| `onboarding.html` | /onboarding | PARTIAL | Student onboarding/preferences exist; age-specific WATTAR modes are not separate product flows. |
| `order-confirmed.html` | `/student/payments/:paymentId` | PARTIAL | Uses actual payment status from Laravel; no success is fabricated. |
| `paypal-checkout.html` | `/student/checkout/:courseId` | UI ONLY | Shared checkout review page; PayPal is not integrated. |
| `paypal-confirmed.html` | No separate route | MISSING | PayPal is not integrated. |
| `paypal-history.html` | /student/payments or /admin/payments | PARTIAL | Laravel payment history/admin records exist; design correspondence needs visual QA. |
| `piano-chords.html` | /student/practice and /courses/:id/learn | PARTIAL | Browser piano/guitar/drum practice available; game-state variants are not all reproduced. |
| `piano-key-pressed.html` | /student/practice and /courses/:id/learn | PARTIAL | Browser piano/guitar/drum practice available; game-state variants are not all reproduced. |
| `practice-notes.html` | /student/practice and /courses/:id/learn | PARTIAL | Browser piano/guitar/drum practice available; game-state variants are not all reproduced. |
| `practice.html` | /student/practice and /courses/:id/learn | PARTIAL | Browser piano/guitar/drum practice available; game-state variants are not all reproduced. |
| `profile-saved.html` | /student/profile | PARTIAL | Profile flow exists with real account API. |
| `profile.html` | /student/profile | PARTIAL | Profile flow exists with real account API. |
| `quiz-editor.html` | /instructor/quizzes | PARTIAL | Quiz authoring and AI review flow exists. |
| `quiz.html` | /student/quizzes, /student/attempts/:id, /student/results/:id | PARTIAL | Quiz generation, attempts and results exist; visual state parity needs QA. |
| `register-instructor.html` | /register/instructor | PARTIAL | Instructor application flow exists; visual/language QA remains. |
| `register.html` | /register | PARTIAL | Registration flow exists; visual/language QA remains. |
| `reset-password.html` | `/reset-password` | PARTIAL | Reset link builder now includes the account type for student, instructor, and admin; automated tests cover generated links and browser inspection confirmed an admin link preselects Admin. Email delivery and token redemption still need verification. |
| `reset-sent.html` | `/forgot-password` | PARTIAL | Uses existing Laravel forgot-password endpoint with generic success response. |
| `results.html` | /student/quizzes, /student/attempts/:id, /student/results/:id | PARTIAL | Quiz generation, attempts and results exist; visual state parity needs QA. |
| `rewards.html` | /student/rewards | PARTIAL — ADDED IN THIS PASS | Loads the signed-in student’s awarded badges from Laravel. |
| `rhythm-feedback.html` | /student/practice and /courses/:id/learn | PARTIAL | Browser piano/guitar/drum practice available; game-state variants are not all reproduced. |
| `rhythm-lab.html` | /student/practice and /courses/:id/learn | PARTIAL | Browser piano/guitar/drum practice available; game-state variants are not all reproduced. |
| `sign-in.html` | `/student/login` | PARTIAL | Shares the sign-in workflow; account login and full reference-state parity are not fully verified. |
| `studio-light.html` | /student/home | PARTIAL | Student home exists; special WATTAR mode variants are not separate routes. |
| `studio-mobile.html` | /student/home | PARTIAL | Student home exists; special WATTAR mode variants are not separate routes. |
| `studio.html` | /student/home | PARTIAL | Guest access was verified to resolve to student sign-in. The authenticated dashboard itself was not inspected because no test account was used. |
| `teen-preferences.html` | /onboarding | PARTIAL | Student onboarding/preferences exist; age-specific WATTAR modes are not separate product flows. |
| `try-again.html` | /student/quizzes, /student/attempts/:id, /student/results/:id | PARTIAL | Quiz generation, attempts and results exist; visual state parity needs QA. |
| `verify.html` | /student/certificates and /certificates/verify | PARTIAL | Certificate listing/issue/verify APIs exist. |

## Audited status and limitations

This table accounts for all **97 WATTAR HTML files**. “Mapped” means a plausible route/workflow was identified; it does not mean the reference screen has a one-to-one React page or has passed visual and interaction QA. The page table is therefore a migration inventory, not a claim that every screen was tested individually. The count below classifies each reference file once:

| Status | Files | Meaning |
|---|---:|---|
| COMPLETE | 0 | No page has full visual, responsive, interaction, API, and role verification. |
| PARTIAL | 81 | A related application route/workflow exists, but parity, interactions, or end-to-end behavior is incomplete or not fully verified. |
| UI ONLY | 3 | Checkout variants display review UI; payment provider integration is not part of this UI pass. |
| MISSING | 4 | Coach, follow-up request, discount confirmation, and PayPal confirmation have no corresponding feature/page. |
| BROKEN | 0 | The password-reset link account-type defect was fixed; the recovery journey still needs end-to-end email and token verification. |
| OUT OF SCOPE | 9 | Seven event/calendar files excluded by the V1 no-scheduling rule, plus directory and component-kit reference utilities. |
| NOT VERIFIED | 0 | Routes are mapped as partial where there is a related flow, with unverified dimensions called out in the notes below. |

**Totals: 97.** Checkout variants are classified as UI ONLY, and `directory.html` plus `component-kit.html` are reference utilities. There are nine OUT OF SCOPE files, so all status counts sum to 97.

### React component and route families

The existing mapping is at workflow-family granularity where WATTAR contains many sample states for one dynamic React feature. Relevant implementation entry points are:

- Public landing, catalog and course detail: `frontend/src/App.jsx`, `frontend/src/courses/CourseCatalogPage.jsx`, `CourseDetailsPage.jsx`, `CourseCard.jsx`, and `CatalogFilters.jsx`.
- Student application routing: `frontend/src/student/StudentApp.jsx`; shared learner layout in `frontend/src/courses/StudentCourseLayout.jsx`.
- Sign-in, registration, recovery: `frontend/src/App.jsx`, `frontend/src/auth/` including `PasswordRecoveryPage.jsx`.
- Instructor/admin layouts: `frontend/src/instructor/components/InstructorSidebar.jsx`, `frontend/src/admin/components/AdminSidebar.jsx`, and workspace screens under `frontend/src/workspace/`.
- Practice instruments: `frontend/src/student/pages/PracticeLabPage.jsx` and `frontend/src/learning/PracticeKit.jsx`.
- Rewards: `frontend/src/student/pages/StudentRewardsPage.jsx`.
- Checkout review: `frontend/src/payments/PaymentCheckoutPage.jsx`.

These are not a verified one-to-one list for all 97 source files. Several WATTAR files are state examples (for example, success, retry, pressed, mobile, and preference variants) rather than independent application routes. Exact visual parity and full interaction coverage remain NOT VERIFIED for most inventory rows; PARTIAL should not be read as a visual sign-off.

## Verification performed in this audit

### Source and API review

- Confirmed current branch is `malak`, ahead of `origin/malak` by 11 commits. Existing modified and untracked migration files were preserved. No branch change, commit, push, backend edit, or payment edit was made during this audit.
- Reviewed React route entry points, the mapped page components, Laravel API route/controller coverage, and the password reset URL builder. Course discovery, course details, account, learning, quiz, profile, badge, and checkout-review flows have corresponding API or route integrations. This does not prove every API call succeeds under every role/state.
- Student rewards calls the student badge endpoint with the authenticated account ID; backend access is scoped to the requesting student or an admin. The screen was not independently API-tested in this audit.
- Practice uses browser audio/Web Audio interactions for the available instrument tools. Existing learning browser test exercises practice interaction; the new standalone practice page was not separately exercised.
- Checkout displays fetched course/pricing information and keeps payment disabled; no payment operation was tested or introduced.
- Password recovery uses Laravel forgot/reset endpoints and passes account type in the request. `AppServiceProvider` now includes `account_type` in emailed URLs, and `PasswordResetLinkTest` confirms correct account type/email/token for all three account models. Browser inspection of `/reset-password?account_type=admin...` showed Admin selected and the back link targeting `/admin/login`. No real reset email was sent and no token was redeemed.

### Browser and responsive results

- Compared WATTAR `index.html` sign-in with React `/student/login`. Updated the React form to localize labels, heading, role switch, reset link, submit state and account action. At the checked desktop size, Arabic poster text no longer collides with the record; at 390px the page had no horizontal overflow. English was also checked at 390px. The actual login request was not submitted, and this does not change the page status from PARTIAL.

- Inspected the live React `/courses` catalog against WATTAR `explore.html` and `mobile-explore.html`. The browser showed 18 API-backed courses. Search for “guitar” returned 6; selecting Guitar and Piano together returned 13; opening page 2 showed the next 6 records. Advanced filters opened/collapsed without changing the page width. These are browser-observed results; exhaustive browser console/network logs were not available through the in-chat browser API.
- Catalog `/courses` was checked at 320, 375, 390, 430, 768, 1024, 1366, 1440 and 1920px in both Arabic RTL and English LTR. Document width matched the usable viewport at each checked size. The horizontal instrument strip remained internally scrollable. At 320px, the WATTAR bottom quick-navigation bar fit and linked to Home, Explore, My learning and Practice; the top hamburger remains available. Agenda was not added because it is out of Version 1 scope.
- React `/courses/17` was inspected against WATTAR `course.html` at desktop and 390px, and measured at the same nine widths in Arabic. The page displayed real instructor/course data and three lesson rows without page overflow. React `/courses/21` showed its empty curriculum state and the guest “sign in with a student account” response after the free-enrollment action. The paid enrollment action was not activated.
- The student homepage route `/student/home` was opened as a guest and redirected to `/student/login`; its authenticated dashboard was not inspected. WATTAR `studio.html` was visually inspected as the reference.
- The public landing `/` was visually checked at 320, 390 and 768px. At 768px, the desktop header had overflowed by 50px; moving the compact navigation breakpoint to 850px resolved it. The page was then checked at 320, 375, 390, 430, 768, 1024, 1366, 1440 and 1920px in Arabic and English with no document overflow. The hamburger menu opened at 320 and 768px and exposed all seven links. The public marketing landing does not have a direct WATTAR page equivalent, so it remains a product-specific design rather than a claimed page match.
- Student and instructor registration screens were inspected in Arabic and English at 390px. Their text is localized, instructor copy correctly describes recorded courses rather than live sessions, and neither page showed horizontal overflow. Instructor pending submission screen has not been exercised.
- Seeded student login (`student1@example.com`) succeeded and routed to `/onboarding`; its learning level was empty, so the student home did not open. The onboarding screen was checked in Arabic and English: localized steps, level choices, and labels rendered, and HTML direction changed between `rtl` and `ltr`. No preference was submitted, preserving the seeded record.
- Seeded instructor login (`maya@gmail.com`) succeeded and `/instructor` loaded real summary data (2 courses, 1 active learner). `/instructor/courses` loaded both courses; opening and closing “Create course” exposed the draft form without submitting it. The dashboard still displays agenda/scheduling navigation that conflicts with V1 scope; this was not changed because it is outside this course/auth UI change.
- Seeded admin login (`admin@gmail.com`) succeeded and `/admin` loaded real API totals (14 students, 18 published courses, 3 instructor applications pending, among the dashboard counts). Login and dashboard screen were Arabic/RTL. No moderation or account mutations were made.
- Recovery/reset forms were inspected at 390px in Arabic; the admin reset URL selected Admin and linked back to admin login. Laravel tests confirm links for all three account types. No real reset email was sent and no token was redeemed.
- The Codex browser exposes the rendered accessibility tree and screenshots but did not expose a console/network panel in this run. API success is evidenced by populated dashboard and catalog data; exhaustive request-by-request statuses and console errors remain unverified.

### Build, lint, and automated tests

- `frontend`: `npm run build` passed. Vite emitted the existing large-chunk warning (current minified main chunk about 801 kB; threshold 500 kB).
- `frontend`: `npm run lint` passed.
- `frontend`: `npm run test:learning` passes after the test explicitly sets English on its mock origin; desktop and mobile learning, discovery, reviews, practice and layout assertions pass with no page errors. The product default remains Arabic, and Arabic RTL layout is checked separately in the browser width matrix.
- Backend: `php artisan test` result was **65 passed, 5 failed, 1 skipped (716 assertions)**. Failures are in existing payment tests: payment concurrency expected 204 but returned 500; a Stripe test cannot resolve `Stripe\HttpClient\ClientInterface`; three later Stripe tests fail with SQLite “cannot start a transaction within a transaction.” No payment code was changed. These results match the previously reported payment-related failures; no non-payment failing test was observed.

The focused `php artisan test --filter=PasswordResetLinkTest` regression passed (1 test, 6 assertions) after the earlier full-suite run.

## Remaining work and recommended order

1. Exercise real password-reset email delivery, validation errors, and successful token redemption for each account type; regression coverage now verifies generated links.
2. Decide whether demo student seeds should also populate `learning_level`; the tested student account had category preferences but was routed to onboarding because its level was null.
3. Run authenticated browser checks for student home/rewards/practice/checkout and instructor/admin pages, including authorization failures, empty/loading/error states, and API persistence.
4. Complete side-by-side WATTAR screenshots for each applicable role/page family at desktop/tablet/mobile. Keep event/calendar flows out of scope unless product scope changes.
5. Split the frontend bundle if desired to remove the build warning.
6. Keep the four missing items (coach, follow-up, discount confirmation, PayPal confirmation) visible as product decisions/gaps. Discount/PayPal/Stripe processing is explicitly outside this UI audit.
7. Investigate the payment test failures separately with authorization; they were intentionally not changed here.

## Honest completion assessment

No WATTAR screen is marked COMPLETE. The implementation has broad route and API coverage, and the build/lint pass, but the migration is still partial: visual parity is not verified across the 97-file inventory, only the landing/catalog/detail pages received the nine-width checks in this cycle, authenticated role pages need deeper browser checks, and reset email delivery/token redemption remain untested. Continue authenticated visual/functionality QA before claiming migration completion.

