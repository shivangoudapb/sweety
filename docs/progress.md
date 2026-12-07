# Progress

_Last updated: 2025-12-07 (Phase 11 complete — core checkpoint)_

## Done

- Phases 0–10: core app, tests (27), README, architecture docs
- **Phase 11 – Deploy:** Neon + Render (`sweety-api-3ct1`) + Vercel (`sweety-mocha`); health OK; demo user on production
- Repo: https://github.com/shivangoudapb/sweety

## Core checkpoint

- [x] Required features work locally and on deployed app (user verified through step 3)
- [ ] Tag `v1.0-core` on `main` after final live smoke test + screenshots planned
- [x] README + `.env.example` + seed
- [ ] Submission: screenshots, recording, email (Phase 13)

## Optional features (order from `04-optional-features.md`)

Work on `feat/*` branches; merge when tested; redeploy; update README.

| #   | Branch                  | Feature                       | Status      |
| --- | ----------------------- | ----------------------------- | ----------- |
| O1  | `feat/docker`           | Docker Compose                | Not started |
| O2  | `feat/pagination`       | Pagination on `GET /readings` | Not started |
| O3  | `feat/charts`           | Monthly line chart            | Not started |
| O4  | `feat/frontend-tests`   | RTL reading form tests        | Not started |
| O5  | `feat/redis-cache`      | Redis report cache            | Not started |
| O6  | `feat/bullmq-reminders` | BullMQ reminder job           | Not started |
| O7  | `feat/doctor-role`      | Doctor role                   | Not started |

**Next optional:** O1 Docker Compose (unless time is short — drop from O7 upward).

## Human-only tasks outstanding

| Task                                               | When                      |
| -------------------------------------------------- | ------------------------- |
| Screenshots in `docs/screenshots/` + README embeds | Before submit             |
| 2–3 min screen recording                           | Before submit             |
| `git tag v1.0-core` (optional but in plan)         | After final core sign-off |
| Assignment reply email                             | Wed 9 Dec 2026            |
| UptimeRobot / keep-warm (optional)                 | During review window      |
