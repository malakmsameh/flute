# Watter (وتر)

Watter is a Laravel and React foundation for a music-learning marketplace. The current work establishes the domain database, account guards, seed data, and Arabic/English interface localization.

## Design

- [Open the Watter Figma project](https://stitch.google.com/projects/3871846714944316413)
- [Open the Watter Trello board](https://trello.com/b/6b22cce9404cf19a7d990680)

## Current features

### Database and learning foundation

- Separate student, instructor, and admin account tables and authentication guards.
- Course marketplace schema for categories, instructors, courses, lessons, and lesson materials.
- Bilingual course and lesson content, instrument/subject categories, featured and popular course catalog endpoints, thumbnail uploads, and an instructor-to-admin course review lifecycle.
- Learning records for enrollments, lesson progress, lesson-based quizzes, questions, options, attempts, and answers.
- Financial records for payment attempts and 10% enrollment commissions.
- Course and instructor reviews, private conversation/message records, notifications, badges, and certificates.
- Eloquent models, relationships, factories, seed data, and database documentation.

### Arabic and English

- Arabic is the default for first-time visitors; English is available from the responsive, keyboard-accessible header switcher.
- React translations use i18next resources in `frontend/src/locales/`.
- The chosen language is managed by Redux and synchronized through `/api/preferences/locale`; guest preference is held in the Laravel session.
- Authenticated account preference is loaded from and saved to `preferred_locale` on the active account guard.
- Laravel applies request locale to localized responses and notification delivery. User-generated text is not translated.
- The locale API is `GET` and `PUT /api/preferences/locale`.

### Current implementation boundaries

- The React app includes separate instructor and admin sign-in pages, an instructor course workspace, and admin review/catalog/account pages. Instructor tools cover course and lesson management, YouTube lesson URLs, lesson material uploads, quizzes and answers, and course enrollment management.
- Instructor and admin sign-in use their Laravel session guards. Students register with an age-based theme, browse and purchase courses, access My Courses, and message instructors through private Reverb channels. Student password-reset screens remain outside the implemented screens.
- AI course and quiz generation integrations are not implemented. Unconfirmed AI output is not persisted.
- Business rules that require cross-record authorization or workflow checks must be enforced by future application services/controllers; see the database business rules documentation.

## API endpoints

The Laravel REST API base URL is `/api/v1`. Locale preferences use `/api/preferences/locale`.
Every endpoint returns JSON and uses the existing `web`, `instructor`, or `admin` session guard.
Instructor/admin sign-in uses `POST /api/v1/auth/{instructor|admin}/login`; the dashboards load the authenticated role from `GET /api/v1/session`.

The full request and response reference is in [API_ENDPOINTS.md](docs/api/API_ENDPOINTS.md).

### Locale

- `GET /api/preferences/locale`
- `PUT /api/preferences/locale`

### Categories

- `GET /api/v1/categories`
- `POST /api/v1/categories`
- `GET /api/v1/categories/{category}`
- `PUT /api/v1/categories/{category}`
- `PATCH /api/v1/categories/{category}`
- `DELETE /api/v1/categories/{category}`

### Instructor categories

- `GET /api/v1/instructors/{instructor}/categories`
- `POST /api/v1/instructors/{instructor}/categories`
- `PUT /api/v1/instructors/{instructor}/categories/{category}`
- `DELETE /api/v1/instructors/{instructor}/categories/{category}`

### Accounts

- `GET /api/v1/students`
- `GET /api/v1/students/{user}`
- `PATCH /api/v1/students/{user}`
- `DELETE /api/v1/students/{user}`
- `GET /api/v1/instructors`
- `GET /api/v1/instructors/{instructor}`
- `PATCH /api/v1/instructors/{instructor}`
- `DELETE /api/v1/instructors/{instructor}`
- `GET /api/v1/admins`

### Courses

- `GET /api/v1/courses`
- `GET /api/v1/courses/featured`
- `GET /api/v1/courses/popular`
- `POST /api/v1/courses`
- `GET /api/v1/courses/{course}`
- `PUT /api/v1/courses/{course}`
- `PATCH /api/v1/courses/{course}`
- `DELETE /api/v1/courses/{course}`
- `POST /api/v1/courses/{course}/publish`
- `POST /api/v1/courses/{course}/submit`
- `POST /api/v1/courses/{course}/review`
- `POST /api/v1/courses/{course}/thumbnail`
- `POST /api/v1/courses/{course}/unpublish`
- `POST /api/v1/courses/{course}/archive`

### Lessons and materials

- `GET /api/v1/courses/{course}/lessons`
- `POST /api/v1/courses/{course}/lessons`
- `GET /api/v1/lessons/{lesson}`
- `PUT /api/v1/lessons/{lesson}`
- `PATCH /api/v1/lessons/{lesson}`
- `DELETE /api/v1/lessons/{lesson}`
- `POST /api/v1/lessons/{lesson}/reorder`
- `GET /api/v1/lessons/{lesson}/materials`
- `POST /api/v1/lessons/{lesson}/materials`
- `GET /api/v1/materials/{material}`
- `PUT /api/v1/materials/{material}`
- `PATCH /api/v1/materials/{material}`
- `DELETE /api/v1/materials/{material}`

### Enrollments and progress

- `GET /api/v1/enrollments`
- `POST /api/v1/enrollments`
- `GET /api/v1/enrollments/{enrollment}`
- `POST /api/v1/enrollments/{enrollment}/cancel`
- `GET /api/v1/students/{student}/enrollments`
- `GET /api/v1/enrollments/{enrollment}/progress`
- `POST /api/v1/enrollments/{enrollment}/progress`
- `PUT /api/v1/enrollments/{enrollment}/progress`

### Quizzes and questions

- `GET /api/v1/lessons/{lesson}/quizzes`
- `POST /api/v1/lessons/{lesson}/quizzes`
- `GET /api/v1/quizzes/{quiz}`
- `PUT /api/v1/quizzes/{quiz}`
- `PATCH /api/v1/quizzes/{quiz}`
- `DELETE /api/v1/quizzes/{quiz}`
- `POST /api/v1/quizzes/{quiz}/publish`
- `POST /api/v1/quizzes/{quiz}/archive`
- `GET /api/v1/quizzes/{quiz}/questions`
- `POST /api/v1/quizzes/{quiz}/questions`
- `GET /api/v1/questions/{question}`
- `PUT /api/v1/questions/{question}`
- `PATCH /api/v1/questions/{question}`
- `DELETE /api/v1/questions/{question}`
- `POST /api/v1/questions/{question}/reorder`
- `GET /api/v1/questions/{question}/options`
- `POST /api/v1/questions/{question}/options`
- `PUT /api/v1/options/{option}`
- `PATCH /api/v1/options/{option}`
- `DELETE /api/v1/options/{option}`

### Quiz attempts

- `POST /api/v1/quizzes/{quiz}/attempts`
- `GET /api/v1/quiz-attempts`
- `GET /api/v1/quiz-attempts/{attempt}`
- `PUT /api/v1/quiz-attempts/{attempt}/answers`
- `POST /api/v1/quiz-attempts/{attempt}/submit`

### Payments and commissions

- `GET /api/v1/payments`
- `GET /api/v1/payments/{payment}`
- `GET /api/v1/students/{student}/payments`
- `GET /api/v1/commissions`
- `GET /api/v1/commissions/{commission}`
- `GET /api/v1/instructors/{instructor}/commissions`

### Reviews

- `GET /api/v1/courses/{course}/reviews`
- `POST /api/v1/courses/{course}/reviews`
- `PUT /api/v1/reviews/{review}`
- `PATCH /api/v1/reviews/{review}`
- `DELETE /api/v1/reviews/{review}`
- `GET /api/v1/courses/{course}/instructor-reviews`
- `POST /api/v1/courses/{course}/instructor-reviews`
- `PUT /api/v1/instructor-reviews/{review}`
- `PATCH /api/v1/instructor-reviews/{review}`
- `DELETE /api/v1/instructor-reviews/{review}`

### Conversations and messages

- `GET /api/v1/conversations`
- `POST /api/v1/conversations`
- `GET /api/v1/conversations/{conversation}`
- `GET /api/v1/conversations/{conversation}/messages`
- `POST /api/v1/conversations/{conversation}/messages`
- `DELETE /api/v1/messages/{message}`

### Notifications

- `GET /api/v1/notifications`
- `GET /api/v1/notifications/{notification}`
- `POST /api/v1/notifications/{notification}/read`
- `POST /api/v1/notifications/read-all`
- `DELETE /api/v1/notifications/{notification}`

### Badges

- `GET /api/v1/badges`
- `POST /api/v1/badges`
- `GET /api/v1/badges/{badge}`
- `PUT /api/v1/badges/{badge}`
- `PATCH /api/v1/badges/{badge}`
- `DELETE /api/v1/badges/{badge}`
- `GET /api/v1/students/{student}/badges`
- `POST /api/v1/students/{student}/badges`
- `DELETE /api/v1/students/{student}/badges/{badge}`

### Certificates

- `GET /api/v1/students/{student}/certificates`
- `GET /api/v1/certificates/{certificate}`
- `GET /api/v1/instructors/{instructor}/certificates`
- `POST /api/v1/certificates`

## Project structure

- `backend/routes/api.php` contains every API URL.
- `backend/app/Http/Controllers/` receives requests and performs simple Laravel actions.
- `backend/app/Models/` represents database tables and their relationships.
- `backend/app/Support/AccountContext.php` finds the current student, instructor, or admin from the session guard.
- `backend/app/Support/ApiResponse.php` creates the common success and paginated JSON formats.
- `backend/config/cors.php` allows only the configured React development origin.
- `backend/database/migrations/` defines the database tables.
- `backend/database/seeders/` creates repeatable development accounts and sample data.
- `backend/tests/Feature/` tests API behavior.
- `docs/api/API_ENDPOINTS.md` documents request bodies, responses, and errors.
- `frontend/src/` is the separate React application and uses a shared fetch client for the Laravel API.

## Request flow

1. React uses Axios later to send a JSON or multipart request to a URL beginning with `/api/v1`.
2. Vite can proxy `/api` to Laravel during development.
3. `routes/api.php` sends the URL to the matching controller method.
4. The controller validates the request and reads the active session guard.
5. The controller checks ownership and account permissions.
6. Eloquent models read or change the database and load only the relationships needed.
7. `ApiResponse` returns one consistent JSON response.

## Requirements

- PHP 8.2+
- Composer
- Node.js and npm
- A database configured in `backend/.env` (SQLite is the default in `.env.example`; use the project’s configured connection)

## Local development

### 1. Configure and start Laravel

```bash
cd backend
cp .env.example .env  # only if backend/.env does not already exist
php artisan key:generate
```

Set the database connection details in `backend/.env`, then run:

```bash
php artisan migrate
php artisan db:seed
php artisan storage:link
php artisan serve --port=8001
```

The locale migration adds `preferred_locale` to the three account tables without resetting existing data.

### 2. Start the React app

In another terminal:

```bash
cd frontend
npm install
npm run dev
```

Vite runs on its default port and proxies `/api` requests to `http://127.0.0.1:8001`. Set `VITE_BACKEND_URL` if Laravel is running elsewhere.

### 3. Tests and checks

```bash
cd backend
php artisan test
./vendor/bin/pint --test
```

```bash
cd frontend
npm run lint
npm run build
```

## Development-only seed accounts

These credentials are for local development and testing only. **Never use them in production.**

| Account | Email | Password | Guard |
|---|---|---|---|
| Admin | `admin@example.com` | `Admin@12345` | `admin` |
| Instructor | `instructor1@example.com` through `instructor3@example.com` | `Instructor@12345` | `instructor` |
| Student | `student1@example.com` through `student5@example.com` | `Student@12345` | `web` |

Seeded passwords are stored as Laravel hashes. The seeder also creates additional student fixture records to support the sample dataset.

## Language integration

The public app restores the account’s saved locale on load and when the window regains focus. If a future authentication flow logs a user in without a page reload, notify the app after authentication:

```js
window.dispatchEvent(new Event('watter:authenticated'))
```

The existing authentication flow should continue to use its active `web`, `instructor`, or `admin` guard. The locale endpoint derives the account from that authenticated guard; it does not accept an account ID from the client.

## Database documentation

- [Entity relationship diagram](docs/database/ERD.md)
- [Tables, columns, and indexes](docs/database/TABLES.md)
- [Eloquent relationships](docs/database/RELATIONSHIPS.md)
- [Business rules and application-level constraints](docs/database/BUSINESS_RULES.md)
- [Seeder instructions and development accounts](docs/database/SEEDERS.md)
