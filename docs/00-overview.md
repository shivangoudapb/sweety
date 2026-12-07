# 00 – Overview (source of truth)

This file restates the assignment so you never need anything outside the repo. If anything elsewhere in the docs contradicts this file, **this file wins**.

## 1. The assignment

**Sweety – Blood Glucose Tracker (MERN-style, but with PostgreSQL).**
A small web app where a diabetes patient records up to 4 blood glucose readings a day and views daily and monthly reports.

- Backend: Node.js + Express API
- Database: PostgreSQL (**not MongoDB**, despite "MERN" in the title)
- Frontend: React
- Expected effort: about 10–15 hours. Designed for freshers. Finish the required parts first.
- What matters most: working features, clean and readable code, correct validation, a few meaningful tests. A simple UI is perfectly fine.
- If stuck: write the assumption in the README and move on. Clear reasoning beats a perfect result.

## 2. Required features

### 2.1 Sign up and log in

- Register with name, email and password, then log in.
- Passwords stored hashed with bcrypt, never as plain text.
- After login, a user sees only their own readings.

### 2.2 Add, view, edit, delete readings

Each reading has a **date**, a **time slot** and a **value in mg/dl**.

The 4 slots: **Morning (fasting)**, **After breakfast**, **After lunch**, **After dinner**.

Validation rules. A clear error message must be shown **in the UI** when one fails:

| Rule                                            | Exact error message                                                                        |
| ----------------------------------------------- | ------------------------------------------------------------------------------------------ |
| Value is required                               | `Please enter a glucose value.`                                                            |
| Value must be a whole number between 40 and 600 | `Value must be between 40 and 600 mg/dl.`                                                  |
| Only one reading per slot per day               | `You already have an After lunch reading for this date.` (slot name changes with the slot) |
| Maximum 4 readings per day                      | `You can add only 4 readings per day.`                                                     |
| Date cannot be in the future                    | `Date cannot be in the future.`                                                            |

### 2.3 Reports

Each report shows **highest, lowest, average (rounded to 1 decimal) and number of readings**. If there are no readings, show a friendly empty state.

| Report        | Date range                               | Example (selected date 15 Oct 2026) |
| ------------- | ---------------------------------------- | ----------------------------------- |
| Daily         | The selected date                        | 15 Oct 2026                         |
| Month-to-date | 1st of the month up to the selected date | 1 Oct – 15 Oct 2026                 |
| Monthly       | The whole **previous** month             | 1 Sep – 30 Sep 2026                 |

The daily report also lists each reading with its slot.

## 3. Optional (bonus) tasks, pick any

Only after the required parts work. All of them are planned in `04-optional-features.md`:

1. Pagination on `GET /readings` (`?page=1&limit=20`)
2. Charts: line chart of readings over the month (e.g. Recharts)
3. Docker: `docker-compose.yml` that starts PostgreSQL (and the app)
4. Frontend tests with React Testing Library for the reading form
5. Redis caching of report results, cleared when a reading changes
6. Background job with BullMQ, e.g. a daily reminder log for users with fewer than 4 readings
7. Doctor role: a doctor account that can view reports of patients assigned to them

## 4. Submission requirements

- Public GitHub repository with **regular commits, not one big commit**
- `README.md` with: how to install, how to set up the database, how to run server, client and tests
- `.env.example` listing every variable needed (no real secrets)
- A seed script that creates a demo user with sample readings
- Screenshots or a 2–3 minute screen recording of the app working
- A short **Notes** section in the README: assumptions, what you would improve with more time
- Submit by **Wednesday 9 December 2026**, replying to the assignment email with the repo link and screenshots/recording

## 5. Scope tiers

| Tier                    | What                                                                  | When                                                 |
| ----------------------- | --------------------------------------------------------------------- | ---------------------------------------------------- |
| **Tier 1 – Core**       | Everything in section 2, plus seed, tests, README, `.env.example`     | First. Must be solid before anything else            |
| **Tier 2 – Deployment** | Live app on free tiers (not required by Kenpath; chosen to stand out) | Right after the core checkpoint                      |
| **Tier 3 – Optional**   | The 7 bonus tasks, in the order given in `04-optional-features.md`    | Only after Tier 1 and Tier 2. Each on its own branch |

## 6. Decisions already made (do not reopen)

| Topic                   | Decision                                                                                                                               |
| ----------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| Language                | Plain JavaScript (ES modules), no TypeScript                                                                                           |
| Backend                 | Node.js (LTS), Express, raw `pg` with parameterised SQL, a migration tool (`node-pg-migrate` suggested)                                |
| Frontend                | React + Vite, `react-router-dom`, simple CSS (no heavy UI library, no Redux)                                                           |
| Auth                    | bcrypt-hashed passwords, JWT sent in the `Authorization: Bearer` header                                                                |
| Repo                    | Single repo named `sweety`, with `client/` and `server/` folders                                                                       |
| DB enforcement          | Rules enforced in the **service layer and in the database** (unique constraint, CHECK constraint)                                      |
| Tests                   | Real PostgreSQL test database; Vitest (preferred, works for server and client) or Jest + Supertest on the server                       |
| Deployment              | Frontend on **Vercel**, API on **Render** (free web service), PostgreSQL on **Neon** (free). Redis on **Upstash** (free) for optionals |
| Optionals in deployment | Redis cache and BullMQ run in the deployed app too, behind feature flags, with graceful fallback when Redis is absent                  |
| Bonus order             | Docker Compose → pagination → charts → frontend tests → Redis cache → BullMQ → Doctor role                                             |
| Git                     | Commit as you go; core on `main`; each optional on its own `feat/*` branch merged only when working and tested                         |

## 7. Assumptions already decided (copy into README "Notes" and extend as you go)

1. "Today" for the "date cannot be in the future" rule is computed in a configured timezone (`APP_TIMEZONE`, default `Asia/Kolkata`), because the Render server runs in UTC and a user in India would otherwise be rejected for "today" for several hours each night.
2. Report dates in the future are also rejected (same rule), and the UI date picker disallows future dates.
3. Validation order on create: required → whole number and range → valid slot/date → future date → max 4 per day → duplicate slot. When a day already has 4 readings, the "max 4" message wins over "duplicate slot".
4. The monthly report is the calendar month **before** the selected date's month.
5. If the selected date is the 1st, month-to-date is just that single day.
6. Dates are handled as plain `YYYY-MM-DD` strings end to end (no timezone conversions of date-only values).
7. Registering with an email that already exists is rejected; emails are case-insensitive.
8. JWT is stored in `localStorage` (trade-off: simple; vulnerable to XSS; httpOnly cookies would be the improvement).
9. A user's own data is protected by always filtering on the authenticated user id; accessing another user's reading returns 404.

## 8. Out of scope

Password reset, email verification, social login, units other than mg/dl, notes/meal logging, mobile app, i18n, admin panel. Do not build these.
