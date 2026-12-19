# Seeders

Run from `backend/`:

```bash
php artisan migrate
php artisan db:seed
```

The repeatable seeder creates:

- one development admin
- seventeen active categories: sixteen instruments and Music Theory
- two approved instructors and one pending instructor
- five students
- seven courses with published, draft, and pending-review states
- lessons, materials and published lesson quizzes
- active, completed and pending enrollments
- lesson progress
- quiz attempts and answers
- completed, pending and failed payment examples
- 15% commissions for successful paid enrollments
- course/instructor reviews
- a private conversation and two messages
- badges and badge assignments
- an eligible completed certificate

## Development-only accounts

These credentials are for local development and testing only. Never use them in production.

- Admin:
  - Email: `admin@example.com`
  - Password: `Admin@12345`
- Instructors (authenticate with the `instructor` guard):
  - `instructor1@example.com`
  - `instructor2@example.com`
  - `instructor3@example.com`
  - Password for all: `Instructor@12345`
- Students (authenticate with the `web` guard): `student1@example.com` through `student5@example.com`
  - Password for all: `Student@12345`

All account passwords are stored as Laravel hashes. These accounts are development-only; never use them in production.

Instrument categories seeded from the team list: Guitar, Cello, Piano, Melodica, Drums, Riq, Flute, Violin, Oud, Accordion, Qanun, Rababa, Qirba (Bagpipe), Tabla, Daf, and Nay. Music Theory is seeded separately as a subject category. Each has Arabic and English display names.

Each development student is assigned one seeded instrument interest through `student_category_preferences`, so the recommendations endpoint returns personalized results immediately in the development database. Students can replace or clear interests through `PUT /api/v1/students/me/category-preferences`.

## Additional demo accounts

`DatabaseSeeder` also runs `DemoAccountsSeeder`, which creates two additional students, an approved instructor with two published courses, one free-course enrollment for the first student, and a demo admin. The second student is intentionally not enrolled in those courses. These credentials are development-only and must never be used in production.

`DatabaseSeeder` also runs `TestInstructorSeeder`. It creates or updates the approved `test@gmail.com` instructor, three published free courses, and two test students enrolled across those courses. All records are idempotent and safe to seed repeatedly.

| Account | Email | Password | Login type |
| --- | --- | --- | --- |
| Test admin | `admin@gmail.com` | `admin@12345` | Admin |
| Test instructor | `test@gmail.com` | `test@12345` | Instructor |
| Test student 1 | `student.test1@gmail.com` | `student.test1@12345` | Student |
| Test student 2 | `student.test2@gmail.com` | `student.test2@12345` | Student |

These accounts and passwords are development-only. Never use them in production.

| Account | Email | Password | Login guard |
|---|---|---|---|
| Student 1 (enrolled in Piano Basics with Maya) | `amina@gmail.com` | `amina@12345` | `web` |
| Student 2 (not enrolled) | `sami@gmail.com` | `sami@12345` | `web` |
| Instructor (owns two published courses) | `maya@gmail.com` | `maya@12345` | `instructor` |
| Admin | `admin@gmail.com` | `admin@12345` | `admin` |

The seeder uses `updateOrCreate()` and Laravel password hashing, so rerunning it does not create duplicate accounts, courses, or enrollments.
