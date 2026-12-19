# Countdown

Django REST API (`backend/`) + Next.js app (`frontend/`). Users sign in with
email and password; each account can only manage its own countdowns.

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
| POST | `/api/auth/signup/` | Create an account with `{email, password}` |
| POST | `/api/auth/signin/` | Sign in with `{email, password}` |
| POST | `/api/auth/refresh/` | Rotate the HttpOnly refresh cookie and return a new access token |
| POST | `/api/auth/logout/` | Revoke the refresh token and clear the cookie |
| GET | `/api/countdowns/` | List the signed-in user's countdowns |
| POST | `/api/countdowns/` | Create `{title, description, target_datetime}` (ISO 8601, must be in the future) |
| GET / PUT / PATCH / DELETE | `/api/countdowns/<id>/` | Read, update, or delete an owned countdown |
| POST | `/api/countdowns/<id>/complete/` | Record the finish and run the server hook. Idempotent; `409` if not finished yet |

Countdown endpoints require `Authorization: Bearer <access-token>`. The frontend
uses Axios request/response interceptors to attach the access token and refresh
it after a `401`. Access tokens remain in memory; rotating refresh tokens are
stored in an HttpOnly cookie. New countdowns are assigned to the signed-in user,
and existing countdown rows without an owner stay inaccessible through the API.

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
- Set `DJANGO_SECRET_KEY`, `DJANGO_DEBUG=0`, `DJANGO_ALLOWED_HOSTS`,
  `CORS_ALLOWED_ORIGINS`, and `DATABASE_URL` in production. Credentialed CORS
  must include the exact frontend origin. Production refresh cookies use
  `Secure` and `SameSite=None` by default; set `AUTH_COOKIE_SECURE` or
  `AUTH_COOKIE_SAMESITE` only when your deployment requires different values.
- Run `python manage.py migrate` after deploying to create the account,
  countdown-owner, and refresh-token blacklist tables.
