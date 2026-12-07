# 06 – Testing, Documentation and Submission

## 1. Test strategy

**Principle:** a few meaningful tests that prove the rules, not coverage theatre.

### Server (required)

- Runner: Vitest (preferred) or Jest, plus Supertest, against a **real PostgreSQL test database** (`TEST_DATABASE_URL`).
- Safety guard: refuse to run if the database name does not contain `test` or if `NODE_ENV` is not `test`.
- Setup: run migrations once before the suite, clean tables between tests (truncate with restart identity), use a low `BCRYPT_ROUNDS`.
- "Today" must be injectable/mockable so the future-date and range tests are deterministic.
- Folders: unit tests for pure helpers (dates, ranges, slots), integration tests through Supertest for auth, readings and reports.

Must-have test list (also in the plan phases):

1. Auth: register, duplicate email, invalid input, password stored hashed, login success/failure, 401 without token, no `password_hash` leakage
2. Readings validation: exact message for each of the five rules, boundaries (39/40/600/601), non-integer, today OK / tomorrow rejected
3. Readings behaviour: CRUD, edit does not conflict with itself, edit into an occupied slot rejected, 5th reading rejected, delete frees the slot
4. Isolation: user A cannot read, edit, delete or see user B's data (404 / not in lists / not in reports)
5. Reports: range helpers (including the brief's 15 Oct 2026 example, 1st-of-month, January rollover, leap February), stats and 1-decimal rounding, empty state, slot ordering in the daily report

### Client

- Required scope: none mandatory (a simple, manually verified UI is acceptable).
- Optional O4 adds React Testing Library tests for the reading form.

### Commands (document exactly these or equivalents in the README)

- Server: `cd server && npm test`
- Client (after O4): `cd client && npm test`
- Root: `npm test` runs everything available

## 2. Seed script

`server/src/db/seed.js`, run with `cd server && npm run seed` (also works against Neon with `DATABASE_URL` set).

- Creates (or updates) the demo user: **`demo@example.com` / `Demo@1234`**, name "Demo Patient". Dev/demo credentials only; state this in the README.
- Creates realistic sample readings relative to **today** (`APP_TIMEZONE`), so the three reports are never empty:
  - every day of the **previous month** (some days with all 4 slots, some with fewer)
  - every day of the **current month up to today**, including **today** with fewer than 4 readings (useful for the reminder job and the "x of 4 slots" UI)
  - a few days with all 4 slots; realistic values (roughly 80–110 fasting, 110–180 after meals), plus a couple of higher readings so highest/lowest are interesting; always within 40–600; never in the future
- **Idempotent:** re-running removes only the demo user's readings and recreates them. It never touches other users' data.
- Prints a clear summary (user, number of readings created).
- After the Doctor bonus: also creates `doctor@example.com` / `Doctor@1234` linked to the demo patient.
- Never print secrets; do not run automatically in production on every start.

## 3. README requirements

The README must let a stranger run the project with no questions. Required sections:

1. **Title and one-paragraph description**, live demo links (after deployment), screenshot(s)
2. **Features** (required features, and which optionals were completed, listed separately)
3. **Tech stack**
4. **Prerequisites** (Node version, PostgreSQL or Docker)
5. **Installation** (clone, install server and client)
6. **Database setup** (create `sweety` and `sweety_test`, copy env files, run migrations, run seed)
7. **Environment variables**: a table of every variable: name, purpose, example, required/optional, which package
8. **Running** the server, the client, both together
9. **Running tests** (server, client if present), including how the test database is configured
10. **Demo credentials** (from the seed)
11. **API overview** (short endpoint table; link to `docs/02-architecture.md`)
12. **Project structure** (short tree)
13. **Deployment** (how it is deployed, free-tier cold start note)
14. **Optional features** (one short subsection each for those completed: what it does and how to enable/run it)
15. **Notes** (required by the assignment):
    - **Assumptions** (start from `00-overview.md` section 7; add as you go)
    - **Deviations** from the plan, if any, with one-line reasons
    - **What I would improve with more time** (ideas to include if true: per-user timezone, httpOnly cookie auth with refresh tokens, patient consent flow for the doctor feature, stricter rate limits, request validation shared between client and server, E2E tests with Playwright, CI pipeline, accessibility audit, observability/log aggregation, DB-level row-level security)

Keep it clear and honest; do not claim features that are not finished.

## 4. Screenshots and the demo recording (human tasks)

Create `docs/screenshots/` and embed the best images in the README.

Suggested screenshots: login/register; dashboard with readings; each validation error (at least the duplicate slot and the future date); the three reports with data; an empty-state report for a fresh user; (optionals) chart, paginated list, doctor view, Docker running.

**Suggested 2–3 minute recording script** (agent should hand this to the human at the end):

1. (10 s) Land on the live app; mention the stack in one sentence
2. (20 s) Register a new user and log in
3. (40 s) Add readings; show the validation errors: missing value, 39 and 601, future date, duplicate slot, fifth reading
4. (20 s) Edit and delete a reading
5. (40 s) Show the three reports for a date with data; point out the ranges, then switch to a user/date with an empty state
6. (20 s) Log in as the demo user to show the seeded data
7. (30 s) Briefly show the repo: commit history, tests running (`npm test`), README
8. (20 s) Mention the optionals completed and the deployed stack (Vercel + Render + Neon)

## 5. Final submission checklist

**Repo**

- [ ] Public GitHub repository named `sweety`, regular commit history on `main` (and merged feature branches)
- [ ] No secrets or `.env` files committed (check history too)
- [ ] `.env.example` files complete; every variable is in the README table
- [ ] README complete, with Notes (assumptions, improvements), demo credentials, live links
- [ ] Seed works on a clean database
- [ ] `npm test` passes on a clean clone following only the README
- [ ] Lint passes; no debug leftovers; no unused dependencies

**App**

- [ ] All required features work, locally and on the deployed app
- [ ] All five validation messages appear in the UI
- [ ] Live deployment verified with the checklist in `05-deployment.md` after the final merge
- [ ] Optional features that are merged are documented and work; unfinished ones are **not** on `main`

**Deliverables**

- [ ] Screenshots and/or 2–3 minute recording ready (upload somewhere shareable, or attach if small)
- [ ] Keep-warm pinger decision made for the review period

**Send (human):** reply to the assignment email before the deadline (Wednesday 9 December 2026), aiming for earlier than the last hour.

Suggested email text:

> Hello Kenpath team,
>
> Please find my submission for the Sweety assignment.
>
> - GitHub repository: <link>
> - Live app: <link> (demo login in the README; the first load can take up to a minute because it runs on free hosting)
> - Screen recording / screenshots: <link or attached>
>
> The README covers setup, tests, assumptions and what I would improve. I completed the required features plus these optional ones: <list>.
>
> Thank you for the opportunity.
> Shivangouda

## 6. What the agent hands the human at the very end

A short message with: what was built, how to run and test it, the live URLs, a list of any assumptions/deviations, the remaining **human-only** tasks (screenshots, recording, keep-warm decision, sending the email), and anything unfinished.
