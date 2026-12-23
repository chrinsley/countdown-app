# Countdown

Django REST API with JWT authentication (`backend/`) + Next.js app (`frontend/`).

## Run it

**Backend** (http://localhost:8000)
```bash
cd backend
python -m venv .venv && source .venv/bin/activate   # Windows: .venv\Scripts\activate
pip install -r requirements.txt
python manage.py migrate
python manage.py runserver
```

**Frontend** (http://localhost:3000)
```bash
cd frontend
cp .env.local.example .env.local
npm install
npm run dev
```

## API

| Method | Path | What it does |
|---|---|---|
| POST | `/api/auth/register/` | Create an account with `{username, email, password}` |
| GET | `/api/countdowns/` | List countdowns |
| POST | `/api/countdowns/` | Create `{title, description, target_datetime}` (ISO 8601, must be in the future) |
| GET / PUT / PATCH / DELETE | `/api/countdowns/<id>/` | Read, update, delete |
| POST | `/api/countdowns/<id>/complete/` | Record the finish and run the server hook. Idempotent; `409` if not finished yet |

## Where to add your "countdown finished" code

1. **`backend/countdowns/actions.py` → `on_countdown_complete(countdown)`**
   Runs exactly once per countdown (emails, webhooks, etc.). Triggered when a
   browser reaches zero, or by `python manage.py process_countdowns`. Schedule
   that command with cron every minute if the action must fire even when
   nobody has the page open.
2. **`frontend/lib/onComplete.ts` → `onCountdownComplete(countdown)`**
   Runs in the visitor's browser when they watch the timer hit zero
   (confetti, sound, redirect).

## Notes

- Times are stored in UTC and shown in each visitor's local time. The browser
  corrects for a wrong local clock using the server's time.
- With no auth, anyone with API access can list and delete every countdown.
  Fine for local use; add auth or restrict the list/delete endpoints before
  putting it on the public internet.
- Set `DJANGO_SECRET_KEY`, `DJANGO_DEBUG=0`, `DJANGO_ALLOWED_HOSTS` and
  `CORS_ALLOWED_ORIGINS` in production, and switch SQLite for Postgres.
- Countdown completion emails are plain text. Configure `EMAIL_HOST`,
  `EMAIL_PORT`, `EMAIL_USE_TLS` or `EMAIL_USE_SSL`, `EMAIL_HOST_USER`,
  `EMAIL_HOST_PASSWORD`, and optionally `DEFAULT_FROM_EMAIL` in the backend
  environment. For local development, set `EMAIL_BACKEND` to
  `django.core.mail.backends.console.EmailBackend` to print emails instead of
  sending them.
