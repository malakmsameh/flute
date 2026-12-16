# flute

## Database setup

This project uses Laravel 12 and SQLite for local development.

```bash
cd backend
cp .env.example .env
php artisan key:generate
php artisan migrate
php artisan db:seed
php artisan test
```

The database foundation includes 25 domain tables for users, instructors, admins, marketplace, LMS, quizzes, finance, reviews, communication, gamification and certificates.

### Development-only seed accounts

Use only with local development and testing databases. Never use these credentials in production.

| Account type | Email | Password | Guard |
|---|---|---|---|
| Admin | `admin@example.com` | `admin@12345` | `admin` |
| Instructor | `test1@gmail.com`, `test2@gmail.com`, `test3@gmail.com` | `test@12345` | `instructor` |
| Student | `std1@gmail.com`, `std2@gmail.com` | `std@12345` | `web` |

Seeded account passwords are stored as Laravel hashes.

Database documentation is in [docs/database/](/mnt/c/Users/Orange/Desktop/flute/docs/database/):

- [ERD](/mnt/c/Users/Orange/Desktop/flute/docs/database/ERD.md)
- [Table reference](/mnt/c/Users/Orange/Desktop/flute/docs/database/TABLES.md)
- [Relationships](/mnt/c/Users/Orange/Desktop/flute/docs/database/RELATIONSHIPS.md)
- [Business rules](/mnt/c/Users/Orange/Desktop/flute/docs/database/BUSINESS_RULES.md)
- [Seeder instructions](/mnt/c/Users/Orange/Desktop/flute/docs/database/SEEDERS.md)