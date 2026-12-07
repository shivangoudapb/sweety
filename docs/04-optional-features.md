# 04 – Optional Features (bonus tasks)

**Gate:** do not start anything here until the **core checkpoint** in `03-implementation-plan.md` is met and `v1.0-core` is tagged.

## Ground rules for every optional feature

- Work on its own branch `feat/<name>`; merge to `main` only when it works and its tests pass (no squash).
- Keep the core behaviour unchanged. Optional features must not break core tests.
- Update in the same branch: README (what it is, how to run/test it), `.env.example` files, tests, and `docs/progress.md`.
- Redis and BullMQ are **feature-flagged and optional at runtime**: the app must run normally without them.
- After merging, redeploy and verify the live app (see `05-deployment.md`) before starting the next one.
- If time runs short, drop from the **bottom** of the list. Never leave a half-finished feature on `main`.

## Order

| #   | Branch                  | Feature                                          | Rough effort |
| --- | ----------------------- | ------------------------------------------------ | ------------ |
| O1  | `feat/docker`           | Docker Compose                                   | small        |
| O2  | `feat/pagination`       | Pagination on `GET /readings`                    | small        |
| O3  | `feat/charts`           | Monthly line chart                               | small–medium |
| O4  | `feat/frontend-tests`   | React Testing Library tests for the reading form | small        |
| O5  | `feat/redis-cache`      | Redis report caching                             | medium       |
| O6  | `feat/bullmq-reminders` | BullMQ daily reminder job                        | medium       |
| O7  | `feat/doctor-role`      | Doctor role                                      | largest      |

---

## O1 – Docker Compose

**Goal:** `docker compose up` starts PostgreSQL (and the app) so a reviewer can run everything without installing Postgres.

- `docker-compose.yml` at the repo root:
  - `db`: `postgres:16-alpine`, named volume, healthcheck (`pg_isready`), env from a root `.env.example` (`POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB`)
  - `server`: built from `server/Dockerfile`, depends on healthy `db`, runs migrations on start, exposes the API port
  - `client`: built from `client/Dockerfile` (multi-stage build; serve static files with nginx, or run the Vite dev server) and exposes a port. Handle the API URL sensibly (build-time `VITE_API_URL`, or nginx proxy for `/api`)
  - `redis`: `redis:7-alpine` under a compose **profile** (for example `--profile redis`), so the default `up` stays light. The Redis and BullMQ features use it later
  - Optionally a one-off `seed` command documented in the README (`docker compose run --rm server npm run seed`)
- Add `.dockerignore` files. Do not bake secrets into images.
- README: Docker section with the exact commands, ports, how to stop and reset (`down -v`).
- A `db`-only mode is useful for local development (`docker compose up db`). Document it.
- **Acceptance:** from a clean clone, `cp` the env examples, `docker compose up --build`, and the app works at the documented URL, with migrations applied.
- **Deployment impact:** none (Render/Vercel do not use compose).

## O2 – Pagination on `GET /api/readings`

- Query params `page` (default 1) and `limit` (default 20, max 200; max is high enough for the chart to load one month, which is at most about 124 readings).
- Keep the existing filters (`date`, `from`, `to`). Validate params; invalid values → 400 with a clear message.
- Response keeps the `{ data: [...] }` envelope and adds `pagination: { page, limit, total, totalPages }`.
- Stable ordering (date desc, then slot order) so pages do not shuffle. Run the count and the page query consistently.
- When no `page`/`limit` is sent, apply the defaults (document this behaviour change in the README).
- Frontend: add a simple "All readings" list/page with Previous/Next controls and a page indicator, reusing the list component. The dashboard's per-date list keeps working (it uses `date`).
- Tests: default page size, second page contents, `total`/`totalPages`, out-of-range page returns an empty `data`, invalid params rejected, user isolation still holds.

## O3 – Charts (line chart of readings over the month)

- Use Recharts (`ResponsiveContainer`, `LineChart`).
- Chart for the month of the selected date: x = date, y = value, one line per slot (4 series) or a single series with slot in the tooltip. Choose what reads best. Gaps (missing days) must not break the chart.
- Optional: reference lines at sensible thresholds. Only add if they are clearly labelled and **not** presented as medical advice. If unsure, skip.
- Data: fetch with `GET /api/readings?from=<first of month>&to=<last of month>&limit=200` (or a small dedicated endpoint if that is cleaner).
- Include a friendly empty state, accessible title/description, and a responsive size.
- Lazy-load the chart code if it noticeably increases the bundle.
- Tests: a small test for the data-shaping helper (readings → chart points).

## O4 – Frontend tests (React Testing Library)

Tests for the **reading form** (Vitest + RTL + `@testing-library/user-event`, jsdom). Mock the API layer.

- Renders all fields and the 4 slots with correct labels
- Shows `Please enter a glucose value.` when submitted empty
- Shows `Value must be between 40 and 600 mg/dl.` for 39, 601 and a non-whole number; accepts 40 and 600
- Shows `Date cannot be in the future.` for a future date
- Displays a server error (for example duplicate slot) returned by the mocked API next to or above the form
- Calls the submit handler with the correct payload on valid input; disables the button while saving; resets after success
- Edit mode pre-fills values
- Add `npm test` for the client and document it in the README.

## O5 – Redis caching of report results

**Goal:** cache the three report responses; clear them when a reading changes.

- Client: `ioredis` (works with Upstash over TLS using a `rediss://` URL).
- Enabled only when `REDIS_URL` is set. If it is missing, or Redis errors/times out, **skip the cache silently (log a warning) and serve from the database**. Reports must never fail because of Redis. Use short command timeouts and no endless reconnect storms.
- Key design: `report:<userId>:<type>:<selectedDate>`; TTL as a safety net (for example 1 hour).
- **Invalidation** on create, update and delete of a reading (including the old date when a date changes): delete **all** of that user's report keys. Simple and always correct: either keep a per-user version counter in the key (`report:<userId>:v<version>:...`, `INCR` the version on change), or delete by a user-scoped key pattern/set. Prefer the version counter or a per-user set over `KEYS`.
- Keep the cache logic in one small module (get-or-set, invalidate). Controllers/services should not know Redis details.
- Optionally expose whether a response was served from cache in a response header (`X-Cache: HIT|MISS`) to make demos and tests easy.
- Tests: with Redis available (or a mock/in-memory fake of the cache interface): second call is a HIT; creating/updating/deleting a reading causes the next call to be a MISS with fresh numbers; the app works when `REDIS_URL` is unset; the app works when Redis is unreachable.
- **Free-tier note:** Upstash free is 256 MB and 500K commands/month. Caching uses very few commands. Do not poll Redis. Do not store anything large.
- README: how to enable locally (`docker compose --profile redis up`), env var, how it behaves when disabled.

## O6 – BullMQ daily reminder job

**Goal:** a repeatable background job logs which users have fewer than 4 readings for the day (a "reminder log", no real notifications).

- Library: `bullmq` + `ioredis` (BullMQ workers need `maxRetriesPerRequest: null` on their connection).
- Enabled only when `ENABLE_JOBS=true` **and** `REDIS_URL` is set. Otherwise the app runs normally and logs that jobs are disabled.
- Queue `reminders` with one repeatable job on `REMINDER_CRON` (default `0 20 * * *`) in `APP_TIMEZONE`. Use a fixed job id so restarts do not create duplicate schedules.
- Processor: find users with fewer than 4 readings for "today" (`APP_TIMEZONE`) and write one structured log line per user (user id, date, count/4). Do not log emails or other personal data beyond what is necessary. Users with zero readings count too.
- Run the worker **in the same Node process** as the API (the free Render plan has no free background worker). Structure the code so the worker could be moved to its own entry file later (`src/jobs/`).
- For demos and tests: add a manual trigger (`npm run job:reminders` that runs the processor once), and make the processor a plain function that is unit-testable without Redis.
- **Upstash free-tier care:** BullMQ talks to Redis continuously even when idle. Tune the worker to reduce polling (look up the current BullMQ options such as `drainDelay` and `stalledInterval`), keep concurrency at 1, and after deploying **check the Upstash usage dashboard** over a few hours. If usage trends toward the monthly command limit, set `ENABLE_JOBS=false` in production and document it as a limitation. Do not add a payment card to Upstash.
- Limitation to document: if the free Render service sleeps, the schedule does not fire until it wakes.
- Tests: processor logic (users with 0, 2, 3 and 4 readings; other days ignored); app boots with jobs disabled.
- README: how to enable, the cron variable, how to trigger once, what the log looks like.

## O7 – Doctor role

**Goal:** a doctor account can view reports of patients assigned to them. This is the largest optional feature; do it last.

Design (adjust if something simpler works, keeping the consent idea):

- Migration 00X: `users.role` (`patient` default, `doctor`), and `doctor_patients (doctor_id, patient_id, created_at, PRIMARY KEY (doctor_id, patient_id))`, both foreign keys cascading.
- Registration: role selection (`patient` or `doctor`). Assumption to record in the README: roles are self-declared; no doctor verification.
- **Assignment is patient-initiated (consent):** a patient enters their doctor's email in a small "My doctor" section to grant access, and can revoke it. This avoids any doctor being able to read arbitrary patients. A doctor sees only linked patients. (If time is very short, a seed-only assignment is an acceptable fallback; record it in the README.)
- Endpoints (names are suggestions):
  - `PUT /api/me/doctor` `{ doctorEmail }` and `DELETE /api/me/doctor`; `GET /api/me/doctor`
  - `GET /api/doctor/patients` → linked patients (id, name)
  - `GET /api/doctor/patients/:patientId/reports/daily|month-to-date|monthly?date=` reusing the existing report service with the patient's id
- Authorisation middleware `requireRole('doctor')` plus a link check on every patient route. Doctors are **read-only**; unlinked patient id → 404. Doctors do not log their own readings.
- Frontend: after login, doctors see a patient list and, on selecting one, the same three report cards (reuse components) with a date selector. Patients see the "My doctor" section. Role-based redirects.
- Seed: add a demo doctor linked to the demo patient (document credentials in the README).
- Tests: a doctor can see a linked patient's reports; cannot see an unlinked patient's (404); a patient cannot call doctor routes (403); a doctor cannot create readings through patient routes; revoke removes access; role cannot be escalated after registration.
- Interaction with O5: if Redis caching is in place, cache keys use the **patient's** user id, so invalidation on the patient's changes already covers the doctor view.

## Extras (only if everything above is done and time remains)

- A GitHub Actions workflow that runs lint and tests with a Postgres service container (adds a nice badge to the README).
- Small accessibility and UX polish items noted during manual testing.
  Do not start any other new feature.
