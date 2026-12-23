# Countdown

Django REST API (`backend/`) + Next.js app (`frontend/`). No authentication.

## Run it

**Backend** (http://localhost:8000)
```bash
cd backend
python -m venv .venv && source .venv/bin/activate   # Windows: .venv\Scripts\activate
pip install -r requirements.txt
python manage.py migrate
python manage.py runserver
```
Sign-up requires a username, email address, and password. In development,
completion emails are sent through Gmail SMTP (not printed to the backend
console). Set `EMAIL_HOST_USER` to the sending Gmail address and
`EMAIL_HOST_PASSWORD` to a Google App Password in the backend environment;
Google requires 2-Step Verification to create an App Password. Optionally set
`DEFAULT_FROM_EMAIL`; otherwise the sending Gmail address is used. SMTP defaults
are `smtp.gmail.com`, port `587`, and TLS enabled. Never use your regular Gmail
password or commit an App Password.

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
| GET | `/api/countdowns/` | List countdowns |
| POST | `/api/countdowns/` | Create `{title, description, target_datetime}` (ISO 8601, must be in the future) |
| GET / PUT / PATCH / DELETE | `/api/countdowns/<id>/` | Read, update, delete |
| POST | `/api/countdowns/<id>/complete/` | Record the finish and run the server hook. Idempotent; `409` if not finished yet |

## Countdown completion notifications

1. **`backend/countdowns/actions.py` → `on_countdown_complete(countdown)`**
   Sends a plain-text email to the countdown owner's registered email address.
   The email greets the owner by name and uses copy matched to the countdown's
   theme. Runs exactly once per countdown. Triggered when a
   browser reaches zero, or by `python manage.py process_countdowns`. Schedule
   that command with cron every minute if countdowns should complete even when
   nobody has the page open.

## Notes

- Times are stored in UTC and shown in each visitor's local time. The browser
  corrects for a wrong local clock using the server's time.
- With no auth, anyone with API access can list and delete every countdown.
  Fine for local use; add auth or restrict the list/delete endpoints before
  putting it on the public internet.
- Set `DJANGO_SECRET_KEY`, `DJANGO_DEBUG=0`, `DJANGO_ALLOWED_HOSTS` and
  `CORS_ALLOWED_ORIGINS` in production, and switch SQLite for Postgres.
