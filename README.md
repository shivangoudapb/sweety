# Sweety – Blood Glucose Tracker

A small web app for diabetes patients to record up to four blood glucose readings per day and view daily and monthly reports. Built for the Kenpath Junior Full Stack Developer assignment.

<!-- TODO: live demo links after deployment -->
<!-- TODO: screenshot(s) -->

## Features

### Required (core)

- User registration and login (JWT, bcrypt)
- Add, view, edit, and delete readings (four time slots per day)
- Server-side validation with exact error messages from the brief
- Daily, month-to-date, and monthly reports
- Idempotent seed data for demos

### Optional (bonus)

_None merged yet._

## Tech stack

- **Backend:** Node.js, Express, PostgreSQL (`pg`), JWT, Zod
- **Frontend:** React 19, Vite, React Router
- **Tests:** Vitest + Supertest (server, 27 tests)

## Prerequisites

- Node.js 20.19+ or 22 LTS (see `.nvmrc`)
- PostgreSQL 14+ (local install or Docker)

### Docker database (optional)

```bash
docker run -d --name sweety-postgres -e POSTGRES_PASSWORD=postgres -p 5432:5432 postgres:16-alpine
docker exec sweety-postgres psql -U postgres -c "CREATE DATABASE sweety;"
docker exec sweety-postgres psql -U postgres -c "CREATE DATABASE sweety_test;"
```

## Installation

```bash
git clone <repo-url>
cd sweety
npm run install:all
```

## Database setup

1. Create databases `sweety` and `sweety_test` (test DB name must contain `test`).
2. Copy env files:
   - Windows: `copy server\.env.example server\.env` and `copy client\.env.example client\.env`
   - macOS/Linux: `cp server/.env.example server/.env` and `cp client/.env.example client/.env`
3. Set `DATABASE_URL`, `TEST_DATABASE_URL`, and a long random `JWT_SECRET` in `server/.env`.
4. Migrate and seed:

```bash
cd server
npm run migrate
npm run seed
```

## Environment variables

| Variable            | Package | Required    | Purpose                                         | Example                                              |
| ------------------- | ------- | ----------- | ----------------------------------------------- | ---------------------------------------------------- |
| `NODE_ENV`          | server  | Yes         | Runtime mode                                    | `development`                                        |
| `PORT`              | server  | No          | API port                                        | `4000`                                               |
| `DATABASE_URL`      | server  | Yes         | Main Postgres URL                               | `postgres://postgres:postgres@localhost:5432/sweety` |
| `TEST_DATABASE_URL` | server  | Yes (tests) | Test DB (name must include `test`)              | `postgres://…/sweety_test`                           |
| `JWT_SECRET`        | server  | Yes         | Signing key; server refuses to start without it | long random string                                   |
| `JWT_EXPIRES_IN`    | server  | No          | Token lifetime                                  | `7d`                                                 |
| `BCRYPT_ROUNDS`     | server  | No          | bcrypt cost                                     | `10`                                                 |
| `CLIENT_ORIGIN`     | server  | No          | CORS allow-list                                 | `http://localhost:5173`                              |
| `APP_TIMEZONE`      | server  | No          | “Today” for date rules                          | `Asia/Kolkata`                                       |
| `VITE_API_URL`      | client  | No          | API base path/URL                               | `/api` (proxied in dev)                              |

## Running

```bash
# Terminal 1 – API
cd server && npm run dev

# Terminal 2 – client
cd client && npm run dev

# Or from repo root (both):
npm run dev
```

- API health: [http://localhost:4000/api/health](http://localhost:4000/api/health)
- App UI: [http://localhost:5173](http://localhost:5173)

## Running tests

```bash
cd server && npm test
# or from root:
npm test
```

Tests require `TEST_DATABASE_URL` and run migrations against the test database automatically.

## Demo credentials

After `npm run seed`:

- **Email:** `demo@example.com`
- **Password:** `Demo@1234`

## API overview

Base path: `/api`. Details: [docs/02-architecture.md](docs/02-architecture.md).

| Method | Path                     | Auth                           |
| ------ | ------------------------ | ------------------------------ |
| GET    | `/health`                | No                             |
| POST   | `/auth/register`         | No                             |
| POST   | `/auth/login`            | No                             |
| GET    | `/auth/me`               | Yes                            |
| POST   | `/readings`              | Yes                            |
| GET    | `/readings`              | Yes (`?date=` or `?from=&to=`) |
| PUT    | `/readings/:id`          | Yes                            |
| DELETE | `/readings/:id`          | Yes                            |
| GET    | `/reports/daily`         | Yes (`?date=`)                 |
| GET    | `/reports/month-to-date` | Yes (`?date=`)                 |
| GET    | `/reports/monthly`       | Yes (`?date=`)                 |

## Project structure

```
sweety/
├── client/          # React + Vite UI
├── server/          # Express API, migrations, tests
├── docs/            # Plan, progress, submission notes
└── package.json     # Root scripts
```

## Deployment

_Planned: Vercel (client) + Render (API) + Neon (Postgres). See [docs/05-deployment.md](docs/05-deployment.md)._

Free tiers may cold-start; the UI shows a short “server waking up” message on slow first requests.

## Notes

### Assumptions

1. “Today” uses `APP_TIMEZONE` (default `Asia/Kolkata`).
2. Dates are `YYYY-MM-DD` strings end to end.
3. Validation order on create matches the brief (max 4/day before duplicate slot when both apply).
4. Monthly report is the calendar month before the selected date’s month.
5. JWT is stored in `localStorage`.
6. Other users’ readings return `404`.
7. Client date picker max uses the same default timezone as the server for “today”.

### Deviations

_None yet._

### What I would improve with more time

- httpOnly cookie auth with refresh tokens
- Shared Zod schemas between client and server
- E2E tests with Playwright and CI
- Per-user timezone setting
