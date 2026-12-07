# Sweety – Blood Glucose Tracker

A small web app for diabetes patients to record up to four blood glucose readings per day and view daily and monthly reports. Built for the **Kenpath Junior Full Stack Developer** assignment.

|                |                                    |
| -------------- | ---------------------------------- |
| **Live app**   | _Add URL after Phase 11 deploy_    |
| **Repository** | _Your public GitHub `sweety` repo_ |

<!-- After deploy: embed screenshots from docs/screenshots/ -->

## Features

### Required (core) — complete locally

- User registration and login (JWT + bcrypt)
- Add, view, edit, and delete readings (four time slots per day)
- Server-side validation with the brief’s exact error messages (shown in the UI)
- Daily, month-to-date, and monthly reports
- Idempotent seed script with demo data
- **27 server tests** (auth, readings, reports, date helpers)

### Optional (bonus)

_None merged to `main` yet._

## Tech stack

| Layer      | Technology                                              |
| ---------- | ------------------------------------------------------- |
| API        | Node.js (ES modules), Express 4                         |
| Database   | PostgreSQL (`pg`, parameterised SQL, `node-pg-migrate`) |
| Auth       | bcryptjs, JWT (`Authorization: Bearer`)                 |
| Validation | Zod (auth); custom rules (readings)                     |
| Frontend   | React 19, Vite, React Router                            |
| Tests      | Vitest + Supertest                                      |

---

## Architecture

### Overall system

```mermaid
flowchart TB
  subgraph client [Browser]
    UI[React SPA<br/>Vite build]
  end

  subgraph vercel [Vercel - production]
    Static[Static assets + vercel.json SPA rewrite]
  end

  subgraph render [Render - production]
    API[Express API<br/>/api/*]
  end

  subgraph data [Data]
    PG[(PostgreSQL<br/>Neon or local Docker)]
  end

  UI -->|HTTPS JSON| Static
  UI -->|VITE_API_URL /api| API
  API -->|pg Pool, SSL in prod| PG
```

**Local development:** the Vite dev server proxies `/api` to `http://localhost:4000`, so the client uses the same `/api` paths as production.

### Backend layers (server)

```mermaid
flowchart LR
  R[routes] --> C[controllers]
  C --> S[services<br/>business rules]
  S --> Q[queries<br/>SQL]
  Q --> DB[(PostgreSQL)]

  M1[auth middleware] --> R
  M2[validate / rate limit] --> R
  EH[error handler] --> R
```

- **Routes** wire HTTP paths; **controllers** map request/response; **services** enforce validation order and transactions; **queries** run parameterised SQL only.
- Reading rules and report ranges are documented in [docs/02-architecture.md](docs/02-architecture.md).

### Security model

```mermaid
sequenceDiagram
  participant B as Browser
  participant A as Express API
  participant D as PostgreSQL

  Note over B,D: Registration / login
  B->>A: POST /auth/register or /login
  A->>A: Rate limit, Zod validation
  A->>A: bcrypt hash (never store plain password)
  A->>D: INSERT / SELECT user
  A-->>B: JWT + public user (no password_hash)

  Note over B,D: Authenticated request
  B->>A: Authorization Bearer JWT
  A->>A: helmet, CORS allow-list, verify JWT
  A->>D: Queries scoped by user_id from token
  A-->>B: JSON data envelope or safe error

  Note over B,A: Wrong / missing token → 401<br/>Other user's reading id → 404
```

| Control             | Implementation                                                     |
| ------------------- | ------------------------------------------------------------------ |
| Passwords           | bcrypt; never returned or logged                                   |
| SQL injection       | Parameterised queries only                                         |
| Auth                | JWT required on readings/reports; `JWT_SECRET` required at startup |
| Brute force         | `express-rate-limit` on `/auth/register` and `/auth/login`         |
| Transport / headers | `helmet`, JSON body size limit                                     |
| Cross-origin        | `CLIENT_ORIGIN` allow-list + credentials for the SPA               |
| Multi-tenant data   | Every reading/report query filters by authenticated `user_id`      |
| Proxy (Render)      | `trust proxy` in non-test environments                             |

**Trade-off (documented):** JWT in `localStorage` is simple but XSS-sensitive; httpOnly cookies would be the production hardening step.

### Reading validation flow (create)

```mermaid
flowchart TD
  start([POST /readings]) --> v1{Value present?}
  v1 -->|no| e1[Please enter a glucose value.]
  v1 -->|yes| v2{Integer 40–600?}
  v2 -->|no| e2[Value must be between 40 and 600 mg/dl.]
  v2 -->|yes| v3{Valid date + slot?}
  v3 -->|no| e3[Validation error]
  v3 -->|yes| v4{Date after today?}
  v4 -->|yes| e4[Date cannot be in the future.]
  v4 -->|no| v5{Already 4 readings<br/>that day?}
  v5 -->|yes| e5[You can add only 4 readings per day.]
  v5 -->|no| v6{Slot taken?}
  v6 -->|yes| e6[Duplicate slot message]
  v6 -->|no| ok[INSERT + unique constraint safety net]
```

The client validates for UX; **the server message is authoritative** and is shown in the form.

### Database (core schema)

```mermaid
erDiagram
  users ||--o{ readings : owns
  users {
    int id PK
    string name
    string email UK "lower(email) unique"
    string password_hash
    timestamptz created_at
  }
  readings {
    int id PK
    int user_id FK
    date reading_date
    string slot "CHECK 4 slots"
    int value "CHECK 40-600"
    timestamptz created_at
    timestamptz updated_at
  }
```

Unique `(user_id, reading_date, slot)` enforces one reading per slot per day at the database level.

### Production deployment (planned — Phase 11)

```mermaid
flowchart LR
  User[Reviewer browser] --> Vercel[Vercel Hobby]
  User --> Render[Render free web service]
  Render --> Neon[Neon PostgreSQL]
```

Details: [docs/05-deployment.md](docs/05-deployment.md).

---

## Prerequisites

- **Node.js** 20.19+ or 22 LTS (see `.nvmrc`)
- **PostgreSQL** 14+ (local install or Docker)

### Docker database (optional)

```bash
docker run -d --name sweety-postgres -e POSTGRES_PASSWORD=postgres -p 5432:5432 --restart unless-stopped postgres:16-alpine
docker exec sweety-postgres psql -U postgres -c "CREATE DATABASE sweety;"
docker exec sweety-postgres psql -U postgres -c "CREATE DATABASE sweety_test;"
```

---

## Installation

```bash
git clone <your-repo-url>
cd sweety
npm run install:all
```

## Database setup

1. Create databases `sweety` and `sweety_test` (test DB name must contain `test`).
2. Copy env files:
   - **Windows:** `copy server\.env.example server\.env` and `copy client\.env.example client\.env`
   - **macOS/Linux:** `cp server/.env.example server/.env` and `cp client/.env.example client/.env`
3. Edit `server\.env`: set `DATABASE_URL`, `TEST_DATABASE_URL`, and a long random `JWT_SECRET`.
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
| `CLIENT_ORIGIN`     | server  | No          | CORS allow-list (comma-separated)               | `http://localhost:5173`                              |
| `APP_TIMEZONE`      | server  | No          | IANA zone for “today”                           | `Asia/Kolkata`                                       |
| `VITE_API_URL`      | client  | No          | API base                                        | `/api` (dev proxy) or `https://…onrender.com/api`    |

## Scripts

| Command               | Where  | Description                                 |
| --------------------- | ------ | ------------------------------------------- |
| `npm run install:all` | root   | Install root + server + client dependencies |
| `npm run dev`         | root   | API + client together (`concurrently`)      |
| `npm test`            | root   | Server tests (client tests optional)        |
| `npm run lint`        | root   | ESLint + Prettier check both packages       |
| `npm run migrate`     | server | Apply Postgres migrations                   |
| `npm run seed`        | server | Demo user + sample readings (idempotent)    |
| `npm test`            | server | Vitest integration suite                    |
| `npm run dev`         | server | API with `--watch`                          |
| `npm run build`       | client | Production build to `client/dist`           |

## Running locally

```bash
# Ensure Postgres is running (e.g. docker start sweety-postgres)
npm run dev
```

| Service    | URL                              |
| ---------- | -------------------------------- |
| App UI     | http://localhost:5173            |
| API health | http://localhost:4000/api/health |

## Running tests

```bash
cd server && npm test
```

Requires `TEST_DATABASE_URL` in `server/.env`. The suite runs migrations on the test DB and truncates tables between tests.

## Demo credentials

After `npm run seed`:

| Field    | Value              |
| -------- | ------------------ |
| Email    | `demo@example.com` |
| Password | `Demo@1234`        |

## API overview

Base path: `/api`. Full contract: [docs/02-architecture.md](docs/02-architecture.md).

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

Successful JSON uses a `{ "data": … }` envelope. Errors use `{ "error": { "code", "message", "field?" } }`.

## Project structure

```
sweety/
├── client/                 # React + Vite SPA
│   ├── src/api/              # apiFetch + resource clients
│   ├── src/components/       # forms, lists, reports
│   ├── src/context/          # AuthContext
│   ├── src/pages/            # Login, Register, Dashboard
│   └── vercel.json           # SPA rewrite for production
├── server/
│   ├── migrations/           # node-pg-migrate
│   ├── src/
│   │   ├── config/           # env validation
│   │   ├── controllers/      # thin HTTP handlers
│   │   ├── services/         # business rules
│   │   ├── queries/          # SQL
│   │   ├── middleware/       # auth, errors, rate limit
│   │   └── utils/            # dates, slots, errors
│   └── tests/                # Vitest + Supertest
├── docs/                     # plan, deployment, screenshots/
└── package.json              # root convenience scripts
```

## Manual verification (Phase 10 checklist)

Use this on a **clean DB** after migrate + seed, or register a **new user** for empty-state checks.

- [ ] Register and log in; log out and log in again
- [ ] Add readings for today; confirm “x of 4 slots filled” updates
- [ ] Trigger each validation in the UI (server messages):
  - [ ] Empty value → `Please enter a glucose value.`
  - [ ] `39` / `601` / decimal → `Value must be between 40 and 600 mg/dl.`
  - [ ] Future date → `Date cannot be in the future.`
  - [ ] Duplicate slot → `You already have an … reading for this date.`
  - [ ] Fifth reading same day → `You can add only 4 readings per day.`
- [ ] Edit a reading (including save without slot conflict)
- [ ] Delete with confirmation; re-add same slot
- [ ] Three report cards show correct ranges and stats; daily lists slots in order
- [ ] Empty reports show friendly copy when count is 0
- [ ] Log in as demo user; seeded reports are non-empty
- [ ] `cd server && npm test` and `npm run lint` pass

## Deployment

_Planned: **Vercel** (frontend) + **Render** (API) + **Neon** (Postgres). Step-by-step: [docs/05-deployment.md](docs/05-deployment.md)._

- First request after idle on free Render can take **up to ~1 minute**; the UI shows a short waking-up message.
- After deploy, set `VITE_API_URL` on Vercel and `CLIENT_ORIGIN` on Render to each other’s production URLs.
- **Render:** set `DATABASE_URL`, `JWT_SECRET`, and the other production vars only — **do not** set `TEST_DATABASE_URL` (tests run locally, not on Render).

## Screenshots

Add PNGs under `docs/screenshots/` (login, dashboard, validation errors, reports, empty state) and link them here before submission.

---

## Notes

### Assumptions

1. “Today” uses `APP_TIMEZONE` (default `Asia/Kolkata`) on the server; the client date `max` uses the same default for consistency.
2. Dates are `YYYY-MM-DD` strings end to end (no timezone shifting of date-only values).
3. On create, when a day already has four readings, the **max 4** message wins over duplicate slot.
4. Monthly report = full calendar month **before** the selected date’s month.
5. If the selected date is the 1st, month-to-date is that day only.
6. Emails are case-insensitive; duplicate registration returns 409.
7. JWT is stored in `localStorage`.
8. Accessing another user’s reading by id returns **404** (not 403).

### Deviations

_None._

### What I would improve with more time

- httpOnly cookie auth with refresh tokens
- Shared validation schemas (Zod) between client and server
- E2E tests (Playwright) and GitHub Actions CI
- Per-user timezone preference
- `start:prod` script on Render (migrate + listen) — to be added in Phase 11 deploy commit
