# Countdown

Django REST API (`backend/`) + Next.js app (`frontend/`) with account-based countdowns.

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
| POST | `/api/push/subscribe/` | Save the authenticated user's browser push subscription |
| GET | `/api/countdowns/` | List countdowns |
| POST | `/api/countdowns/` | Create `{title, description, target_datetime}` (ISO 8601, must be in the future) |
| GET / PUT / PATCH / DELETE | `/api/countdowns/<id>/` | Read, update, delete |
| POST | `/api/countdowns/<id>/complete/` | Record the finish and run the server hook. Idempotent; `409` if not finished yet |

## Where to add your "countdown finished" code

1. **`backend/countdowns/actions.py` → `on_countdown_complete(countdown)`**
   Runs exactly once per countdown (push notifications, emails, webhooks, etc.). Triggered when a
   browser reaches zero, or by `python manage.py process_countdowns`. Schedule
   that command with cron every minute if the action must fire even when
   nobody has the page open.
2. **`frontend/lib/onComplete.ts` → `onCountdownComplete(countdown)`**
   Runs in the visitor's browser when they watch the timer hit zero
   (confetti, sound, redirect).

## Notes

- Times are stored in UTC and shown in each visitor's local time. The browser
  corrects for a wrong local clock using the server's time.
- Set `DJANGO_SECRET_KEY`, `DJANGO_DEBUG=0`, `DJANGO_ALLOWED_HOSTS` and
  `CORS_ALLOWED_ORIGINS` in production, and switch SQLite for Postgres.
- Browser push requires a VAPID key pair. Set `VAPID_PRIVATE_KEY` and
  `VAPID_SUBJECT` (a `mailto:` contact or HTTPS URL) in the backend environment,
  and set the matching `NEXT_PUBLIC_VAPID_PUBLIC_KEY` in
  `frontend/.env.local` and the frontend deployment environment. Keep the
  private key secret. Users can opt in from the signed-in navigation; the
  browser subscription is stored per user and push delivery runs from the
  countdown completion hook. Push notifications require HTTPS in production
  (localhost is allowed for development).
- Countdown completion emails are plain text. Configure `EMAIL_HOST`,
  `EMAIL_PORT`, `EMAIL_USE_TLS` or `EMAIL_USE_SSL`, `EMAIL_HOST_USER`,
  `EMAIL_HOST_PASSWORD`, and optionally `DEFAULT_FROM_EMAIL` in the backend
  environment. For local development, set `EMAIL_BACKEND` to
  `django.core.mail.backends.console.EmailBackend` to print emails instead of
  sending them.
