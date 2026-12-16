# Seeders

Run from `backend/`:

```bash
php artisan migrate
php artisan db:seed
```

The repeatable seeder creates:

- one development admin
- six categories
- two approved instructors and one pending instructor
- five students
- six courses with published/draft states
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
  - Password: `admin@12345`
- Instructors (authenticate with the `instructor` guard):
  - `test1@gmail.com`
  - `test2@gmail.com`
  - `test3@gmail.com`
  - Password for all: `test@12345`
- Students (authenticate with the `web` guard):
  - `std1@gmail.com`
  - `std2@gmail.com`
  - Password for both: `std@12345`

The seeder also keeps three additional student fixture accounts so the sample dataset has at least five students. All account passwords are stored as Laravel hashes.
