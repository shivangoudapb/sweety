# 01 – Working Rules (binding)

## 1. Git and commits

- Run `git init` in Phase 0 if the repo does not exist yet. The human adds the remote and pushes.
- **Commit as you go.** After every finished task or logical unit of work, once the app still runs and tests still pass, make a commit. A commit is small and does one thing. Never wait until the end of a phase, and never make one big commit.
- Use **Conventional Commit** messages: `feat:`, `fix:`, `test:`, `docs:`, `chore:`, `refactor:`, `style:`. Example: `feat(readings): validate max 4 readings per day`.
- Do not commit `.env`, `node_modules`, build output, logs or any secret. Create `.gitignore` in Phase 0 before the first real commit.
- `main` must always run. Core work happens on `main`.
- Each optional feature gets its own branch `feat/<name>` (for example `feat/pagination`). Merge into `main` only when it works and tests pass. Do **not** squash; keep the commit history.
- Tag the core checkpoint `v1.0-core` once the checkpoint criteria in `03-implementation-plan.md` pass.
- If a remote exists, push after each phase. If not, tell the human at the end of the phase.

## 2. Scope and order

- Follow `03-implementation-plan.md` in order. Finish the required scope before touching anything optional.
- Do not add features that are not in the brief. No password reset, no admin panel, and so on (see `00-overview.md`, section 8).
- If time runs short, drop optionals in **reverse** order of the bonus list (Doctor role first, Docker Compose last). Never sacrifice core quality, tests or README for an optional.

## 3. Code quality

- ES modules everywhere (`"type": "module"`). Node LTS. Set `engines` in each `package.json` and add `.nvmrc`.
- Add ESLint and Prettier with a shared, simple config. Code should pass lint before committing.
- Keep the server layered but light: `routes → controllers → services → db queries`. No extra abstraction layers.
- Small functions, clear names, no dead code, no commented-out code, no leftover `console.log` debugging (a tiny logger or `morgan`/`pino-http` is fine).
- Comments explain **why**, not what. A short header comment on non-obvious logic (date ranges, report SQL) is welcome.
- No unnecessary dependencies. Prefer the standard library and small, popular packages.
- Frontend: function components and hooks, small components, no global state library. Plain CSS (or CSS modules) with a clean, responsive layout.

## 4. Security

- **Parameterised SQL only.** Never build SQL with string concatenation of user input.
- Passwords hashed with bcrypt (`bcryptjs` is fine and avoids native build issues on Render). Never log or return `password_hash`.
- `JWT_SECRET` is required. The server must **refuse to start** if it is missing (in every environment except tests, which set their own).
- Every readings and reports query is scoped by the authenticated user's id. Another user's reading id returns `404`.
- Use `helmet`, a `cors` allow-list driven by `CLIENT_ORIGIN`, and `express-rate-limit` on the auth routes. Set `trust proxy` appropriately for Render.
- Login failures return a generic message ("Invalid email or password.") that does not reveal whether the email exists.
- Limit JSON body size. Trim and normalise inputs (lower-case emails).

## 5. Validation and errors

- **Server-side validation is the authority.** The client also validates for good UX, but never replaces the server.
- Use the **exact messages** from `00-overview.md` section 2.2 for the five reading rules.
- One consistent error shape (see `02-architecture.md`). The UI must show the server's `message` clearly (next to the field or in a visible banner), not a generic "Something went wrong".
- Map database unique-violation (`23505`) on `(user_id, reading_date, slot)` to the friendly duplicate-slot message. The DB constraint is the safety net when two requests race.
- Unknown errors return a safe generic 500 message and log details server-side only.

## 6. Dates

- Date-only values are strings `YYYY-MM-DD` from the browser, through the API, to PostgreSQL `DATE`, and back. Configure `pg` so `DATE` columns (OID 1082) come back as strings, not JS `Date` objects.
- Other `pg` gotchas: `COUNT()` returns a string (cast to `int`), `AVG()` returns `numeric` (a string). Convert deliberately.
- "Today" comes from one helper that uses `APP_TIMEZONE` (for example via `Intl.DateTimeFormat('en-CA', { timeZone })`). It must be easy to mock in tests.
- Date helpers (month start, previous month range, last day of month, leap years, year rollover from January to December) live in one small, well-tested module.

## 7. Testing

- Write tests **alongside** each backend feature, not at the end. A phase is not finished until its tests pass.
- Tests are few but meaningful: validation rules, report maths and ranges, auth, and user isolation. Do not chase coverage numbers.
- Tests use a **separate test database**. Refuse to run if the database name does not contain `test` (so tests can never wipe a real or deployed database).
- Tests must be runnable with a single documented command per package (`npm test`).

## 8. Environment and config

- Every environment variable is added to the relevant `.env.example` **and** to the README variables table **in the same commit** that introduces it.
- Config is read in one place (`server/src/config/env.js`) and validated at startup. No `process.env` scattered through the code.
- Never hard-code URLs, secrets or ports. Defaults for local development are fine.

## 9. Docs and assumptions

- The README is part of the deliverable, not an afterthought. Update it as you go (see `06-testing-and-submission.md`).
- Whenever you make a judgement call, add one line to the README **Notes → Assumptions**. If you deviate from these docs, add it under **Notes → Deviations** with the reason in one sentence.
- Keep a short list of "improvements with more time" under **Notes** as ideas occur to you.

## 10. Progress and communication

- Create `docs/progress.md` in Phase 0 and update it at the end of every phase: what is done, what is next, open assumptions, and any human-only tasks outstanding. Commit it. This is how work resumes in a fresh session.
- At the end of each phase give the human a short summary (what changed, how to run it, what is next). Ask questions only when truly blocked.
- **Human-only tasks** (never attempt these, just list them clearly when they come up): creating GitHub, Neon, Render, Vercel and Upstash accounts and projects; pasting secrets into dashboards; recording screenshots or the screen recording; sending the submission email.

## 11. Definition of done (for any task)

1. It works when run locally.
2. Relevant tests exist and pass.
3. Lint passes.
4. README or `.env.example` updated if setup or config changed.
5. It is committed with a clear message.

## 12. Flexibility

These docs describe the intended design but you are expected to think. If a better, simpler or necessary alternative appears (library choice, file naming, small API shape tweaks), use it, as long as it respects `00-overview.md` (assignment and decisions) and rules 1–11. Record any meaningful deviation in the README Notes. Do not over-engineer, and do not under-deliver.
