# Developer 3 · WATTAR lessons

## Local integration

Use the existing Laravel setup with a configured backend/.env, APP_KEY and DB_CONNECTION=mysql. Set DB_HOST, DB_PORT, DB_DATABASE, DB_USERNAME and DB_PASSWORD for the intended development database. Run php artisan migrate in backend. For an empty development database, php artisan db:seed provides Piano Foundations. Existing lessons default to text and can be changed in the editor.

Run php artisan serve --port=8001 in backend and npm ci followed by npm run dev in frontend. The Vite proxy handles /api. Use the actual course ID.

| React route | Purpose |
| --- | --- |
| /courses/{id}/learn | Resume at the first incomplete published lesson, or review the last one |
| /courses/{id}/learn?lesson={lessonId} | Open a specific lesson |
| /courses/{id}/lessons/edit | Create a draft and select existing lessons |
| /courses/{id}/lessons/edit?lesson={lessonId} | Edit, upload or remove resources |

Developer 2 can link course cards to the learn route. The editor uses the instructor session or existing admin override. Progress requires a student web session. The lesson player consumes the existing Laravel session. The account team owns sign-in and sign-out. Sign-in is required for all lesson content and attachments. The first three published lessons by order then ID are free for signed-in students. Lesson four onward requires an active or completed enrollment and a verified positive payment. A zero-price enrollment does not unlock premium lessons. Paid courses start Stripe Checkout from the course page; after a successful payment, the server verifies the Checkout session, activates the enrollment, and returns the student to My Courses. The signed webhook applies the same settlement when it arrives first. Reordering or publishing changes which lessons are included in the free preview. Inserting at an occupied position shifts later lessons. Editing to an occupied position swaps lessons.

## Player API

All paths below use /api/v1. Send session cookies and the decoded XSRF-TOKEN cookie as X-XSRF-TOKEN on writes. Fetch the learning overview first.

- GET courses/{id}/learning returns the ordered outline, preview and locked flags, enrollment ID if entitled, completion counts, percentage and resume_id.
- GET lessons/{id} returns authorized notes, navigation, materials, content_type and piano_octave. Locked content responds with 404.
- POST courses/{id}/lessons and PATCH lessons/{id} accept title, description, content, order, status, content_type (text, video or piano) and piano_octave (1–6). Set youtube_url to an HTTPS YouTube watch or youtu.be link, or null to clear. Only the validated youtube_id is stored. Set practice_instrument to none, piano, guitar or drums. Existing practice_piano inputs remain supported. The platform restricts access to the lesson page and its video ID. Public YouTube videos remain available outside WATTAR.
- POST lessons/{id}/materials accepts multipart title, file and material_type. MP4/WebM use video, PDF uses pdf, PNG/JPEG use image, MP3/WAV use audio and TXT uses document. The limit is 50 MiB per file, subject to PHP and server limits. Set upload_max_filesize and post_max_size accordingly. Save a draft, upload, then publish.
- GET materials/{id}/file checks access on each request. New uploads use private local storage. If deploying over older public uploads, transfer those files to private storage, update their disk records and retire public copies before exposing premium lessons. No public uploads existed in this checkout.
- POST courses/{id}/learning/progress accepts lesson_id and is_completed. The first saved preview creates a pending enrollment if needed. Stripe checkout reuses it and confirms the course price before settlement.
- PUT enrollments/{id}/progress accepts lesson_id and is_completed. GET on the same path returns progress. Paid enrollment requires a completed payment matching enrollment price and currency with paid_at and a transaction or gateway reference. The payment integration owns settlement verification.

## Piano

Embed Piano from frontend/src/learning/Piano.jsx with initialOctave set from lesson.piano_octave. The player mounts it when the learner opens practice on an enabled lesson or a legacy piano lesson. Closing practice stops the audio. Use one keyboard per page because react-piano listens to window events. Practice is unscored. Only explicit lesson completion is saved.

| Computer key | A | W | S | E | D | F | T | G | Y | H | U | J | K |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Note | C | C♯ | D | D♯ | E | F | F♯ | G | G♯ | A | A♯ | B | next C |

Hold and release keys, click or touch. Starting octave defaults to 4. Volume is local to the player. Web Audio generates the sound without MIDI.

## Verification

Use php vendor/bin/phpunit in backend with a test APP_KEY and isolated test database. RefreshDatabase resets the test database. In frontend run npm run lint and npm run test:learning with Chrome installed. Playwright uses fixture responses for the React build and serves the original discovery and reviews HTML locally. Chrome desktop and mobile emulation check layout, oscillator frequency, visual release, touch, mouse, keyboard and navigation. Physical mobile devices and Safari remain unverified.

## Guitar and drums

Guitar for Beginners and Modern Guitar Techniques use six strings. Keys 1–6 run from high E to low E. Choose Open, D or A, then pick strings or strum. The technique menu demonstrates hammer-ons, bends and vibrato with synthesized pitches.

Drums for Beginners maps A to kick, S and D to the left and right snare pads, F to hi-hat and G to tom. Use touch, mouse or keyboard. Practice stays optional and does not affect completion.

## Learning groups

The course player supports mode=kids (5–12), mode=teen (13–18) and mode=adult (19+). It shares the original wattar.mode browser preference, where advanced means adult. The selector changes exercise notes only. Video, enrollment, access and progress remain shared. This is a learning preference, not age verification. Set group_notes to an object keyed by kids, teen and adult in lesson writes. Missing or blank entries fall back to content.
