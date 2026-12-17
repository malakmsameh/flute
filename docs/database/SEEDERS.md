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
