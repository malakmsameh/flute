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

### Language preferences

Arabic is the default (`ar`), with English (`en`) available in the header language switcher. The choice is stored in browser `localStorage`; the Laravel locale preference endpoint stores it in the current session for visitors or on the authenticated account. User-generated content is not translated.

The backend locale endpoint is `GET/PUT /api/preferences/locale`. Existing authentication guards are used when present; a login flow is not included in this project foundation. After an existing frontend authentication flow logs a user in without a page reload, dispatch `window.dispatchEvent(new Event('flute:authenticated'))` so the app refreshes the account's saved locale.

For local development, run Laravel on port `8001` (`php artisan serve --port=8001`) and Vite on its default port (`npm run dev`). Vite proxies `/api` to `http://127.0.0.1:8001`; override this with `VITE_BACKEND_URL` if needed.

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