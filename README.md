# Sweety – Blood Glucose Tracker

A small web app for diabetes patients to record up to four blood glucose readings per day and view daily and monthly reports. Built as part of the Kenpath Junior Full Stack Developer assignment.

<!-- TODO: live demo links after deployment -->
<!-- TODO: screenshot(s) -->

## Features

### Required (core)

- User registration and login (JWT, bcrypt)
- Add, view, edit, and delete readings (four time slots per day)
- Server-side validation with exact error messages from the brief
- Daily, month-to-date, and monthly reports

### Optional (bonus)

_Completed optionals will be listed here as they are merged._

## Tech stack

- **Backend:** Node.js, Express, PostgreSQL (`pg`), JWT
- **Frontend:** React, Vite, React Router
- **Tests:** Vitest, Supertest (server)

## Prerequisites

- Node.js 20.19+ or 22 LTS (see `.nvmrc`)
- PostgreSQL 14+ (local, Docker, or Neon for development)

## Installation

```bash
git clone <repo-url>
cd sweety
npm run install:all
```

## Database setup

1. Create databases: `sweety` (development) and `sweety_test` (tests; name must contain `test`).
2. Copy environment files:
   - `copy server\.env.example server\.env` (Windows) or `cp server/.env.example server/.env`
   - `copy client\.env.example client\.env`
3. Edit `server/.env` with your `DATABASE_URL`, `TEST_DATABASE_URL`, and a strong `JWT_SECRET`.
4. Run migrations and seed:

```bash
cd server
npm run migrate
npm run seed
```

## Environment variables

| Variable | Package | Required | Purpose | Example |
|----------|---------|----------|---------|---------|
| _See `server/.env.example` and `client/.env.example`; table to be completed as features land._ |

## Running

```bash
# From repo root – API + client together
npm run dev
```

- API: `http://localhost:4000` (health: `GET /api/health`)
- Client: `http://localhost:5173`

## Running tests

```bash
npm test
# or
cd server && npm test
```

Configure `TEST_DATABASE_URL` in `server/.env` before running server tests.

## Demo credentials

After running the seed:

- **Email:** `demo@example.com`
- **Password:** `Demo@1234`

## API overview

Base path: `/api`. Full contract: [docs/02-architecture.md](docs/02-architecture.md).

| Method | Path | Auth |
|--------|------|------|
| GET | `/health` | No |
| POST | `/auth/register` | No |
| POST | `/auth/login` | No |
| GET | `/auth/me` | Yes |
| _Readings and reports endpoints – to be documented in Phase 5._ |

## Project structure

```
sweety/
├── client/          # React + Vite
├── server/          # Express API
├── docs/            # Planning and progress
└── package.json     # Root scripts (dev, test, lint)
```

## Deployment

_To be completed in Phase 11 (Vercel + Render + Neon)._

## Notes

### Assumptions

1. "Today" for date validation uses `APP_TIMEZONE` (default `Asia/Kolkata`).
2. Report and reading dates cannot be in the future; UI date picker disallows future dates.
3. Validation order on create: required → range → slot/date → future → max 4/day → duplicate slot.
4. Monthly report is the calendar month before the selected date's month.
5. If the selected date is the 1st, month-to-date is that single day only.
6. Dates are `YYYY-MM-DD` strings end to end.
7. Emails are case-insensitive; duplicate registration is rejected.
8. JWT is stored in `localStorage`.
9. Other users' readings return 404.

### Deviations

_None yet._

### What I would improve with more time

- httpOnly cookie auth with refresh tokens
- Per-user timezone for "today"
- E2E tests (Playwright) and CI pipeline