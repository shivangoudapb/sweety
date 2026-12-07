# 02 – Architecture

Design guidance for the **required scope**. Optional features add to this in `04-optional-features.md`. Names and small details are yours to adjust (see rule 12).

## 1. Stack

| Layer          | Choice                                   | Notes                                                                           |
| -------------- | ---------------------------------------- | ------------------------------------------------------------------------------- |
| Runtime        | Node.js LTS (22, or 20.19+)              | Set `engines`, add `.nvmrc`                                                     |
| API            | Express (4 or 5)                         | In Express 4, wrap async handlers; Express 5 handles rejected promises natively |
| DB access      | `pg` (Pool) + parameterised SQL          | No ORM                                                                          |
| Migrations     | `node-pg-migrate` (or equivalent)        | Plain SQL or JS migrations, idempotent, run via `npm run migrate`               |
| Validation     | `zod` (or hand-written)                  | Server is the authority                                                         |
| Auth           | `bcryptjs`, `jsonwebtoken`               |                                                                                 |
| Security       | `helmet`, `cors`, `express-rate-limit`   |                                                                                 |
| Server tests   | Vitest + Supertest (or Jest if CommonJS) | Real Postgres test DB                                                           |
| Frontend       | React + Vite + `react-router-dom`        | Plain CSS                                                                       |
| Frontend tests | Vitest + React Testing Library           | Bonus (see optional doc)                                                        |
| Lint/format    | ESLint + Prettier                        | Root config shared by both packages                                             |

## 2. Repository layout

```
sweety/
├── AGENTS.md
├── README.md                  # written by you (see 06-testing-and-submission.md)
├── .gitignore
├── .nvmrc
├── package.json               # root: convenience scripts only (dev, test, lint, install:all)
├── docs/                      # these planning docs + progress.md + screenshots/
├── server/
│   ├── package.json
│   ├── .env.example
│   ├── migrations/            # numbered migration files
│   ├── src/
│   │   ├── server.js          # starts the HTTP server (listen)
│   │   ├── app.js             # builds and exports the Express app (no listen; used by tests)
│   │   ├── config/env.js      # reads + validates env, single source of config
│   │   ├── db/pool.js         # pg Pool, type parsers, graceful error handling
│   │   ├── db/seed.js         # seed script (see 06 doc)
│   │   ├── middleware/        # auth, errorHandler, notFound, validate, rateLimit
│   │   ├── routes/            # auth.routes.js, readings.routes.js, reports.routes.js, health.routes.js
│   │   ├── controllers/
│   │   ├── services/          # business rules (validation order, report building)
│   │   ├── queries/           # SQL functions per table (users, readings, reports)
│   │   ├── utils/             # dates.js, errors.js (AppError), slots.js, logger
│   │   └── validation/        # schemas
│   └── tests/                 # unit + integration tests, setup helpers
└── client/
    ├── package.json
    ├── .env.example
    ├── vercel.json            # SPA rewrite (see 05-deployment.md)
    ├── index.html
    └── src/
        ├── main.jsx, App.jsx
        ├── api/               # fetch wrapper + per-resource functions
        ├── context/           # AuthContext
        ├── pages/             # Login, Register, Dashboard
        ├── components/        # ReadingForm, ReadingList, ReportCard, DatePicker, ProtectedRoute, ErrorBanner...
        ├── utils/             # date helpers, slot labels
        └── styles/
```

Root `package.json` scripts (npm workspaces optional): `install:all`, `dev` (server + client together, e.g. with `concurrently`), `test`, `lint`.

## 3. Environment variables

Provide `server/.env.example` and `client/.env.example`. (A root `.env.example` is added in the Docker bonus for the compose variables.) Mirror everything in the README table.

**Server**

| Variable            | Example / default                                 | Notes                                                  |
| ------------------- | ------------------------------------------------- | ------------------------------------------------------ |
| `NODE_ENV`          | `development`                                     | `test` in tests, `production` on Render                |
| `PORT`              | `4000`                                            | Render injects its own                                 |
| `DATABASE_URL`      | `postgres://user:pass@localhost:5432/sweety`      | Neon string in production (includes `sslmode=require`) |
| `TEST_DATABASE_URL` | `postgres://user:pass@localhost:5432/sweety_test` | Name must contain `test`                               |
| `JWT_SECRET`        | `change-me`                                       | Required. Long random value in production              |
| `JWT_EXPIRES_IN`    | `7d`                                              |                                                        |
| `BCRYPT_ROUNDS`     | `10`                                              | Use a low value in tests for speed                     |
| `CLIENT_ORIGIN`     | `http://localhost:5173`                           | CORS allow-list (comma-separated allowed)              |
| `APP_TIMEZONE`      | `Asia/Kolkata`                                    | IANA zone used for "today"                             |
| `REDIS_URL`         | _(optional)_                                      | Added by the Redis bonus                               |
| `ENABLE_JOBS`       | `false`                                           | Added by the BullMQ bonus                              |
| `REMINDER_CRON`     | `0 20 * * *`                                      | Added by the BullMQ bonus                              |

**Client**

| Variable       | Example / default | Notes                                                                                                    |
| -------------- | ----------------- | -------------------------------------------------------------------------------------------------------- |
| `VITE_API_URL` | `/api`            | In dev, Vite proxies `/api` to `http://localhost:4000`. In production set to the Render API URL + `/api` |

## 4. Database schema (migration 001)

```sql
CREATE TABLE users (
  id            INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name          VARCHAR(100) NOT NULL,
  email         VARCHAR(255) NOT NULL,
  password_hash VARCHAR(100) NOT NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX users_email_lower_unique ON users (lower(email));

CREATE TABLE readings (
  id            INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id       INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  reading_date  DATE NOT NULL,
  slot          VARCHAR(20) NOT NULL
                CHECK (slot IN ('morning','after_breakfast','after_lunch','after_dinner')),
  value         INTEGER NOT NULL CHECK (value BETWEEN 40 AND 600),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT readings_user_date_slot_unique UNIQUE (user_id, reading_date, slot)
);
```

- The unique constraint's index also serves lookups by `(user_id, reading_date)`. Add another index only if you find a real need.
- The "max 4 per day" rule is implicit in the schema (4 slots + unique), but it still gets its own explicit check and message in the service layer.
- **No `role` column and no doctor tables in the core.** The Doctor bonus adds them in its own migration.
- Slot keys and labels (keep in `utils/slots.js` on the server and mirrored in the client):

| Key               | Label             |
| ----------------- | ----------------- |
| `morning`         | Morning (fasting) |
| `after_breakfast` | After breakfast   |
| `after_lunch`     | After lunch       |
| `after_dinner`    | After dinner      |

Slots are always displayed and sorted in this order.

## 5. API contract

Base path `/api`. JSON in and out. JSON keys are camelCase; DB columns are snake_case. All routes except `auth/register`, `auth/login` and `health` require `Authorization: Bearer <token>`.

### Health

- `GET /api/health` → `200 { "status": "ok" }`. No DB access (so it can be used as a keep-warm ping without waking the database).

### Auth

- `POST /api/auth/register` `{ name, email, password }` → `201 { data: { user: { id, name, email }, token } }`
- `POST /api/auth/login` `{ email, password }` → `200` same shape
- `GET /api/auth/me` → `200 { data: { user } }`

Rules: name 1–100 chars (trimmed); valid email; password 8–72 characters (bcrypt limit). Duplicate email → `409`. Wrong credentials → `401` with a generic message.

### Readings

Reading object: `{ id, date: "YYYY-MM-DD", slot, slotLabel, value, createdAt, updatedAt }`.

- `POST /api/readings` `{ date, slot, value }` → `201 { data: reading }`
- `GET /api/readings?date=YYYY-MM-DD` (single day) or `?from=...&to=...` (inclusive range); with no filters returns all of the user's readings, newest date first, slots in slot order → `200 { data: [reading, ...] }`
- `PUT /api/readings/:id` `{ date, slot, value }` (full replace of the three fields) → `200 { data: reading }`
- `DELETE /api/readings/:id` → `204`

Always return a `{ data: ... }` envelope so the pagination bonus can later add a `pagination` key without a breaking change.

### Reports

All take `?date=YYYY-MM-DD` (defaults to today in `APP_TIMEZONE`; future dates rejected with the standard future-date message).

- `GET /api/reports/daily`
- `GET /api/reports/month-to-date`
- `GET /api/reports/monthly`

```json
{
  "data": {
    "type": "month-to-date",
    "selectedDate": "2026-10-15",
    "range": { "from": "2026-10-01", "to": "2026-10-15" },
    "stats": { "count": 23, "highest": 188, "lowest": 82, "average": 121.4 },
    "readings": []
  }
}
```

- `readings` is populated only for the **daily** report (each with slot label); other types may return `[]` or omit it.
- **Empty state:** `count: 0` and `highest`, `lowest`, `average` are `null`. The API still returns 200.
- The frontend formats ranges for display (`1 Oct – 15 Oct 2026`).

### Status codes

`400` validation or bad input · `401` missing/invalid token or bad credentials · `404` not found (including other users' readings) · `409` conflict (duplicate email, duplicate slot, daily limit) · `429` rate limited · `500` unexpected.

## 6. Error format

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Value must be between 40 and 600 mg/dl.",
    "field": "value"
  }
}
```

`field` is optional (`value`, `date`, `slot`, `email`, `password`, `name`). Suggested codes: `VALIDATION_ERROR`, `DUPLICATE_SLOT`, `DAILY_LIMIT`, `EMAIL_TAKEN`, `UNAUTHORIZED`, `NOT_FOUND`, `RATE_LIMITED`, `INTERNAL`. The frontend shows `message` and uses `field` to highlight the right input.

## 7. Reading validation order

For **create** (and for **update**, except steps 5 and 6a change as noted):

1. `value` present → else `Please enter a glucose value.`
2. `value` is a whole number 40–600 → else `Value must be between 40 and 600 mg/dl.` (non-integers like `100.5` and non-numeric strings fail here too)
3. `slot` is one of the 4 keys and `date` is a valid `YYYY-MM-DD` → else a clear `VALIDATION_ERROR`
4. `date` is not after today (`APP_TIMEZONE`) → else `Date cannot be in the future.`
5. Daily limit (create only): the user already has 4 readings on that date → `You can add only 4 readings per day.`
6. Duplicate slot: another reading (excluding the one being edited) for the same user, date and slot → `You already have an {Slot label} reading for this date.` (choose "a"/"an" sensibly or keep the brief's wording; do not agonise over it)

Do steps 5 and 6 inside one transaction, and treat the DB unique violation as the final safety net. For update: when the date changes, the daily limit also applies to the **new** date if it holds 4 readings already (the edited reading is not counted on the new date yet). Handle this and document it.

## 8. Report computation

Range helpers (pure functions, unit tested):

| Type          | from                                   | to                             |
| ------------- | -------------------------------------- | ------------------------------ |
| daily         | selected date                          | selected date                  |
| month-to-date | first day of the selected date's month | selected date                  |
| monthly       | first day of the **previous** month    | last day of the previous month |

Edge cases to test: selected date is the 1st; January → previous month is December of the previous year; February in leap and non-leap years; month lengths of 30/31 days.

Stats in one SQL query, scoped by `user_id` and `reading_date BETWEEN $from AND $to`:
`COUNT(*)::int`, `MAX(value)`, `MIN(value)`, `ROUND(AVG(value), 1)`. Convert the average to a JS number. Return `null`s when `count` is 0. The daily report additionally selects the readings ordered by slot order.

## 9. Authentication flow

- Register/login return a JWT (payload: user id; expiry from env). The client stores it (localStorage), sends it on every request, and clears it on a `401`.
- Auth middleware verifies the token, loads (or trusts) the user id, and attaches `req.user`.
- `GET /auth/me` lets the client restore the session after a page reload.

## 10. Server details

- `pool.js`: set the `DATE` type parser to return strings; add a pool `error` handler; use a generous `connectionTimeoutMillis` (about 10 s) because Neon may need a moment to wake from scale-to-zero; keep the pool small (for example `max: 5`).
- `app.js` exports the app without listening, so tests can use Supertest.
- Central error handler converts `AppError` to the error format and hides internals for unknown errors.
- Request logging (`morgan` or `pino-http`) in non-test environments.
- Graceful shutdown on `SIGTERM` (close server and pool).

## 11. Frontend design

**Routes**

- `/login`, `/register`: public
- `/`: protected dashboard (redirect to `/login` if not authenticated; redirect away from login/register if authenticated)

**Dashboard (single page, simple layout)**

1. Header: app name "Sweety", user name, logout.
2. **Date selector** (max = today). It drives everything below. Default is today.
3. **Readings for the selected date:** list with slot label, value, edit and delete (delete asks for confirmation using an in-page confirm, not `window.confirm` if it hurts testability; either is acceptable). Shows how many of 4 slots are filled.
4. **Add / edit reading form:** date, slot (dropdown of 4), value (number input). Client-side checks for required, range/whole number and future date; server errors (duplicate slot, max 4, etc.) are shown clearly. After success: refresh list and reports, reset form.
5. **Reports section** for the selected date: three cards (Daily, Month-to-date, Monthly), each showing the formatted date range, count, highest, lowest, average. Daily card also lists readings with slots. Friendly empty state per card, such as "No readings for this period yet. Add one above."

**UX requirements:** loading state, error state with retry, empty states, disabled submit while saving, labelled inputs, keyboard-friendly, responsive on a phone width, and a clear "server is waking up, this can take up to a minute" message if the first request is slow (Render cold start). Colour is never the only indicator.

**Frontend plumbing:** one `apiFetch` wrapper that adds the token, parses `{ error: { message } }` into a thrown error carrying `message` and `field`, and triggers logout on `401`. Keep components small; keep pure helpers (date formatting, range label formatting, slot labels) in `utils/` with unit tests where cheap.

## 12. What is deliberately left to you

Exact file names, validation library details, CSS approach, folder naming inside `components/`, whether `PUT` uses a transaction helper, logging library, and small response-field additions. Stay consistent and keep it simple.
