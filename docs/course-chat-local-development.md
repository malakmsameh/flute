# Course chat local setup

Course chat is limited to a student's active or completed enrollment and the instructor assigned to that course. Paid courses require a completed, verified payment. Messages are stored through the API and delivered live over private Laravel Reverb channels.

## Start the services

Run each command from its indicated folder in a separate terminal:

```powershell
# Terminal 1: Laravel API (backend)
cd backend
php artisan serve
```

```powershell
# Terminal 2: queue worker for other queued jobs (backend)
cd backend
php artisan queue:work
```

```powershell
# Terminal 3: Reverb WebSocket server (backend)
cd backend
php artisan reverb:start
```

```powershell
# Terminal 4: React app (frontend)
cd frontend
npm run dev
```

Set the `REVERB_*` values in `backend/.env` for your local machine. The frontend reads the `VITE_REVERB_*` values from that file through Vite; restart Vite after changing them. Keep actual secrets in `.env`, which must not be committed.

## Apply database changes

Run `php artisan migrate` from `backend/`. The course scope migration adds a nullable `course_id` and a new uniqueness rule; it preserves existing conversation and message rows. Conversations created before course-scoped chat have no course association, so they remain stored but are not exposed by the new course chat API.

## API behavior

- `POST /api/v1/courses/{course}/conversation` creates or returns the signed-in student's course conversation.
- `GET /api/v1/conversations/{conversation}/messages` returns paginated history.
- `POST /api/v1/conversations/{conversation}/messages` stores and broadcasts a message.
- `/broadcasting/auth` authorizes the private conversation channel for eligible participants only.

The React interface remains usable for message history and sending through the API if the WebSocket cannot connect; its live status indicates whether Reverb is connected.
