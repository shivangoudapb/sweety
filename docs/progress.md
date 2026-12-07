# Progress

_Last updated: 2025-12-08 — core/optionals on `main`; UI polish in progress (local)_

## Done (agent / code)

- Phases 0–11: core app, deploy, README, tests
- **Optionals O1–O7** merged to `main`: Docker, pagination, charts, frontend tests, Redis report cache, BullMQ reminders, doctor role
- **47 server + 16 client tests**; `npm test` and `npm run lint` from repo root
- **UI refresh (local):** DM Sans + Fraunces, warm cream/teal theme, auth split layout, sticky header + bottom nav, page heroes — no API/behavior changes
- Live: [app](https://sweety-mocha.vercel.app) · [API](https://sweety-api-3ct1.onrender.com) · [repo](https://github.com/shivangoudapb/sweety)
- Prod: `REDIS_URL` for report cache; **`ENABLE_JOBS` left unset** on Render (see README Notes)

## Core checkpoint

- [x] Required features (local + deployed)
- [x] README, `.env.example`, seed (patient + doctor)
- [ ] Tag `v1.0-core` (optional; not required for submit)

## Phase 13 — human-only (remaining)

| Task | Details |
| ---- | ------- |
| **Screenshots** | `docs/screenshots/*.png` + embed in README [Screenshots](https://github.com/shivangoudapb/sweety#screenshots) |
| **Recording** | 2–3 min walkthrough; script in `docs/06-testing-and-submission.md` §4 |
| **Live smoke test** | After last deploy: demo patient/doctor, validations, optional features you want to show |
| **Keep-warm** | Optional UptimeRobot on `/api/health` during review week |
| **Submit email** | Reply to Kenpath by **Wed 9 Dec 2026** with repo, live URL, recording/screenshots, list of optionals completed |

### Optionals to mention in the email

All seven: O1 Docker · O2 pagination · O3 chart · O4 RTL tests · O5 Redis cache · O6 reminder job (demo locally / code on `main`; jobs off in prod) · O7 doctor role.

### Recording script (short)

1. Live app + stack one-liner  
2. Register/login, add readings, show validation errors, edit/delete  
3. Three reports + empty state  
4. Demo patient login (seeded data)  
5. Demo doctor → patient reports (O7)  
6. Repo: tests (`npm test`), README  
7. Optionals you want to highlight (chart, pagination, etc.)