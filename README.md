# Sweety – Blood Glucose Tracker

A small web app for diabetes patients to record up to four blood glucose readings per day and view daily and monthly reports. Built for the **Kenpath Junior Full Stack Developer** assignment.

|                  |                                                                                                    |
| ---------------- | -------------------------------------------------------------------------------------------------- |
| **Live app**     | [https://sweety-mocha.vercel.app](https://sweety-mocha.vercel.app)                                 |
| **API (Render)** | [https://sweety-api-3ct1.onrender.com](https://sweety-api-3ct1.onrender.com)                       |
| **API health**   | [https://sweety-api-3ct1.onrender.com/api/health](https://sweety-api-3ct1.onrender.com/api/health) |
| **Source**       | [https://github.com/shivangoudapb/sweety](https://github.com/shivangoudapb/sweety)                 |
| **Walkthrough**  | [2–3 min screen recording (Loom)](https://www.loom.com/share/ab11aac77e7b4cef8e4340beae05c8fc)     |

**Demo logins (seeded on production):** patient `demo@example.com` / `Demo@1234`; doctor `doctor@example.com` / `Doctor@1234` (linked to the demo patient). Dev-only — change if you fork this repo.

The API runs on Render’s **free tier**: the first request after idle can take **up to about a minute**; the UI shows a short “server waking up” message.

Screenshots and optional features are shown in [Screenshots](#screenshots) below.

## Features

### Required (core) — implemented and deployed

- User registration and login (JWT + bcrypt)
- Add, view, edit, and delete readings (four time slots per day)
- Server-side validation with the brief’s exact error messages (shown in the UI)
- Daily, month-to-date, and monthly reports
- Idempotent seed script with demo data
- **47 server tests** (auth, readings, reports, pagination, cache, reminders, doctor role, date helpers)

### Optional (bonus)

- **O1 – Docker Compose** — see [Docker Compose](#docker-compose)
- **O2 – Pagination** on `GET /api/readings` (`page`, `limit`, max 200); UI at [/readings](https://sweety-mocha.vercel.app/readings) (after deploy)
- **O3 – Monthly chart** — Recharts line chart on the dashboard for the month of the selected date (four lines, one per slot)
- **O4 – Frontend tests** — Vitest + React Testing Library for the reading form (`cd client && npm test`)
- **O5 – Redis report cache** — optional `REDIS_URL`; report APIs send `X-Cache: HIT|MISS` when enabled; invalidated on reading changes
- **O6 – Reminder job** — optional BullMQ scan logs users under 4 readings for today (`ENABLE_JOBS=true` + `REDIS_URL`); manual `npm run job:reminders` in `server/`
- **O7 – Doctor role** — self-declared doctor/patient at registration; patients link a doctor by email; doctors view linked patients’ reports (read-only)

## Tech stack

| Layer      | Technology                                              |
| ---------- | ------------------------------------------------------- |
| API        | Node.js (ES modules), Express 4                         |
| Database   | PostgreSQL (`pg`, parameterised SQL, `node-pg-migrate`) |
| Auth       | bcryptjs, JWT (`Authorization: Bearer`)                 |
| Validation | Zod (auth); custom rules (readings)                     |
| Frontend   | React 19, Vite, React Router, Recharts (O3 chart)       |
| Tests      | Vitest + Supertest (server); Vitest + RTL (client)         |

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

### Production deployment (live)

```mermaid
flowchart LR
  User[Browser] --> Vercel[sweety-mocha.vercel.app]
  User --> Render[sweety-api-3ct1.onrender.com]
  Render --> Neon[Neon PostgreSQL]
```

| Piece    | Provider                                       | Role                                                      |
| -------- | ---------------------------------------------- | --------------------------------------------------------- |
| Frontend | [Vercel](https://sweety-mocha.vercel.app)      | Static React build (`client/`, `vercel.json` SPA rewrite) |
| API      | [Render](https://sweety-api-3ct1.onrender.com) | Node service (`server/`, `npm run start:prod`)            |
| Database | Neon                                           | Postgres; migrations + seed on API start                  |

Full deploy notes: [docs/05-deployment.md](docs/05-deployment.md).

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
git clone https://github.com/shivangoudapb/sweety.git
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

| Variable            | Package | Required    | Purpose                                         | Example                                                                     |
| ------------------- | ------- | ----------- | ----------------------------------------------- | --------------------------------------------------------------------------- |
| `NODE_ENV`          | server  | Yes         | Runtime mode                                    | `development`                                                               |
| `PORT`              | server  | No          | API port                                        | `4000`                                                                      |
| `DATABASE_URL`      | server  | Yes         | Main Postgres URL                               | `postgres://postgres:postgres@localhost:5432/sweety`                        |
| `TEST_DATABASE_URL` | server  | Yes (tests) | Test DB (name must include `test`)              | `postgres://…/sweety_test`                                                  |
| `JWT_SECRET`        | server  | Yes         | Signing key; server refuses to start without it | long random string                                                          |
| `JWT_EXPIRES_IN`    | server  | No          | Token lifetime                                  | `7d`                                                                        |
| `BCRYPT_ROUNDS`     | server  | No          | bcrypt cost                                     | `10`                                                                        |
| `CLIENT_ORIGIN`     | server  | No          | CORS allow-list (comma-separated)               | `http://localhost:5173` (local) or `https://sweety-mocha.vercel.app` (prod) |
| `APP_TIMEZONE`      | server  | No          | IANA zone for “today”                           | `Asia/Kolkata`                                                              |
| `REDIS_URL`         | server  | No          | Report cache (O5) and jobs (O6)                 | `redis://localhost:6379` or Upstash `rediss://…`                            |
| `ENABLE_JOBS`       | server  | No          | BullMQ reminder worker (needs `REDIS_URL`)      | `true` / omit (default off)                                                 |
| `REMINDER_CRON`     | server  | No          | Cron for daily reminder scan (`APP_TIMEZONE`) | `0 20 * * *` (8:00 PM daily)                                                |
| `VITE_API_URL`      | client  | No          | API base                                        | `/api` (local) or `https://sweety-api-3ct1.onrender.com/api` (prod)         |

**Production (Render):** set `NODE_ENV=production`, `DATABASE_URL` (Neon), `JWT_SECRET`, and the rows above — **do not** set `TEST_DATABASE_URL` (local tests only).

## Scripts

| Command               | Where  | Description                                 |
| --------------------- | ------ | ------------------------------------------- |
| `npm run install:all` | root   | Install root + server + client dependencies |
| `npm run dev`         | root   | API + client together (`concurrently`)      |
| `npm test`            | root   | Server + client tests                       |
| `npm run lint`        | root   | ESLint + Prettier check both packages       |
| `npm run migrate`     | server | Apply Postgres migrations                   |
| `npm run seed`        | server | Demo user + sample readings (idempotent)    |
| `npm run job:reminders` | server | Run one reminder scan (no Redis required)   |
| `npm test`            | server | Vitest integration suite                    |
| `npm run dev`         | server | API with `--watch`                          |
| `npm run start:prod`  | server | Migrate + seed + listen (used on Render)    |
| `npm test`            | client | Vitest (reading form RTL + chart helper)    |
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

## Docker Compose

Run the **entire app** without installing PostgreSQL locally (requires [Docker Desktop](https://www.docker.com/products/docker-desktop/)).

1. Copy root env defaults:

```bash
# Windows
copy .env.example .env

# macOS / Linux
cp .env.example .env
```

2. Build and start API + UI + database:

```bash
docker compose up --build
```

3. Open **http://localhost:8080** (nginx serves the React app and proxies `/api` to the server).

| URL                              | Purpose                                                          |
| -------------------------------- | ---------------------------------------------------------------- |
| http://localhost:8080            | Web app                                                          |
| http://localhost:4000/api/health | API directly                                                     |
| localhost:**5433**               | Postgres on the host (optional; DB user/password/db from `.env`) |

Demo login after first start (seed runs automatically): `demo@example.com` / `Demo@1234`.

**Database only** (e.g. with `npm run dev` on the host):

```bash
docker compose up db
```

Point `server/.env` at `DATABASE_URL=postgres://postgres:postgres@localhost:5433/sweety`.

**Re-seed demo data** without restarting everything:

```bash
docker compose run --rm server npm run seed
```

**Optional Redis** (report cache O5; BullMQ O6):

```bash
docker compose --profile redis up -d redis
```

Add to `server/.env`: `REDIS_URL=redis://localhost:6379`. Without `REDIS_URL`, reports always come from Postgres (same behaviour as production until you set Upstash on Render).

**Reminder job (O6)** — same Redis; add `ENABLE_JOBS=true`. Optional `REMINDER_CRON` (default `0 20 * * *` in `APP_TIMEZONE`). Run once manually: `cd server && npm run job:reminders`. Log line shape: `{"event":"reminder_log","userId":1,"date":"2025-12-07","readings":"2/4"}`. On Render free tier the cron only runs while the service is awake; watch Upstash command usage and disable jobs if needed.

**Stop and remove containers:**

```bash
docker compose down
```

**Stop and delete the database volume** (full reset):

```bash
docker compose down -v
```

Production deploy (Vercel/Render/Neon) does **not** use Compose.

## Running tests

```bash
cd server && npm test
```

Requires `TEST_DATABASE_URL` in `server/.env`. The suite runs migrations on the test DB and truncates tables between tests.

## Demo credentials

After `npm run seed`:

| Role    | Email                | Password       |
| ------- | -------------------- | -------------- |
| Patient | `demo@example.com`   | `Demo@1234`    |
| Doctor  | `doctor@example.com` | `Doctor@1234`  |

The seed links the demo doctor to the demo patient so you can log in as the doctor and open the patient’s reports immediately.

## API overview

Base path: `/api`. Full contract: [docs/02-architecture.md](docs/02-architecture.md).

| Method | Path                     | Auth                           |
| ------ | ------------------------ | ------------------------------ |
| GET    | `/health`                | No                             |
| POST   | `/auth/register`         | No                             |
| POST   | `/auth/login`            | No                             |
| GET    | `/auth/me`               | Yes                            |
| POST   | `/readings`              | Yes                            |
| GET    | `/readings`              | Yes (`?date=` or `?from=&to=`; `page` default 1, `limit` default 20 max 200). Response includes `pagination` |
| PUT    | `/readings/:id`          | Yes                            |
| DELETE | `/readings/:id`          | Yes                            |
| GET    | `/reports/daily`         | Yes (`?date=`)                 |
| GET    | `/reports/month-to-date` | Yes (`?date=`)                 |
| GET    | `/reports/monthly`       | Yes (`?date=`)                 |
| GET    | `/me/doctor`             | Yes (patient)                  |
| PUT    | `/me/doctor`             | Yes (patient; body `doctorEmail`) |
| DELETE | `/me/doctor`             | Yes (patient)                  |
| GET    | `/doctor/patients`       | Yes (doctor)                   |
| GET    | `/doctor/patients/:id/reports/daily` | Yes (doctor; `?date=`) |
| GET    | `/doctor/patients/:id/reports/month-to-date` | Yes (doctor)   |
| GET    | `/doctor/patients/:id/reports/monthly` | Yes (doctor)       |

Successful JSON uses a `{ "data": … }` envelope. Errors use `{ "error": { "code", "message", "field?" } }`.

## Project structure

```
sweety/
├── docker-compose.yml      # O1: db + server + client (+ redis profile)
├── .env.example            # Compose Postgres + JWT for local Docker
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
- [ ] Log in as demo patient; seeded reports are non-empty
- [ ] Log in as demo doctor; open linked patient reports (O7)
- [ ] Optional: `/readings` pagination, month chart, Docker `compose up`, `npm run job:reminders` locally
- [ ] `npm test` (server + client) and `npm run lint` pass

## Deployment

Stack: **Vercel** (frontend) + **Render** (API) + **Neon** (Postgres).

### Live URLs

| Service      | URL                                             |
| ------------ | ----------------------------------------------- |
| Web app      | https://sweety-mocha.vercel.app                 |
| API          | https://sweety-api-3ct1.onrender.com            |
| Health check | https://sweety-api-3ct1.onrender.com/api/health |

### How it is deployed

| Where          | Setting                                                                                                                                                                   |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Vercel**     | Root `client`, build `npm run build`, output `dist`, env `VITE_API_URL=https://sweety-api-3ct1.onrender.com/api`                                                          |
| **Render**     | Root `server`, build `npm install`, start **`npm run start:prod`** (migrations → seed → server), health path `/api/health`                                                |
| **Render env** | `DATABASE_URL` (Neon pooled URL), `JWT_SECRET`, `JWT_EXPIRES_IN`, `BCRYPT_ROUNDS`, `APP_TIMEZONE`, `CLIENT_ORIGIN=https://sweety-mocha.vercel.app`, `NODE_ENV=production` |
| **Neon**       | Postgres; schema created by `start:prod` migrations (or `docs/neon-bootstrap.sql` via SQL Editor if migrate cannot run locally)                                           |

Cold starts: see note at top of README. Optional: ping `/api/health` every 10–14 minutes (e.g. UptimeRobot) during reviewer access so the API stays warm.

Redeploy after merging to `main`: Vercel and Render auto-deploy from GitHub when connected.

## Screenshots

Live app captures (paths in `docs/screenshots/`).

### Auth

![Login](docs/screenshots/login.png)

![Register (patient / doctor role)](docs/screenshots/register.png)

### Dashboard & validation

![Dashboard with readings, chart, and reports](docs/screenshots/dashboard.png)

![Server validation message in the form](docs/screenshots/validation.png)

![Empty report state](docs/screenshots/reports-empty.png)

### Optional features

![Monthly readings chart (O3)](docs/screenshots/chart.png)

![Paginated all readings (O2)](docs/screenshots/readings-pagination.png)

![Doctor view — patient reports (O7)](docs/screenshots/doctor-patient.png)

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
9. **Doctor role (O7):** roles are self-declared at registration; there is no verification. Patients choose which doctor email to link (one doctor at a time).

### Deviations

1. **Neon migrate from my PC:** local DNS could not resolve the Neon host (`ENOTFOUND`); schema/seed run on Render via `npm run start:prod` instead of `npm run migrate` on the laptop.
2. **`TEST_DATABASE_URL` on Render:** was briefly required by mistake; fixed so production only needs `DATABASE_URL` (see commit `fix(server): do not require TEST_DATABASE_URL in production`).
3. **`ENABLE_JOBS` on Render:** left unset in production after a failed deploy when enabled; O6 is demonstrated locally via `npm run job:reminders`.

### What I would improve with more time

- httpOnly cookie auth with refresh tokens
- Shared validation schemas (Zod) between client and server
- E2E tests (Playwright) and GitHub Actions CI
- Per-user timezone preference
- Run seed only once on deploy (not on every Render restart)
