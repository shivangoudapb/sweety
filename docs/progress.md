# Progress

_Last updated: 2025-12-07 (optionals O1–O7 complete on branch)_

## Done

- Phases 0–11: core app, tests, README, architecture docs, deploy
- Repo: https://github.com/shivangoudapb/sweety
- **Optional O1–O7:** Docker, pagination, charts, frontend tests, Redis report cache, BullMQ reminders (code complete; `ENABLE_JOBS` left off Render in prod), doctor role

## Core checkpoint

- [x] Required features work locally and on deployed app
- [ ] Tag `v1.0-core` on `main` (optional)
- [x] README + `.env.example` + seed (patient + doctor)
- [ ] Submission: screenshots, recording, email (Phase 13)

## Optional features

| #   | Branch                  | Feature                       | Status      |
| --- | ----------------------- | ----------------------------- | ----------- |
| O1  | `feat/docker`           | Docker Compose                | Done        |
| O2  | `feat/pagination`       | Pagination on `GET /readings` | Done        |
| O3  | `feat/charts`           | Monthly line chart            | Done        |
| O4  | `feat/frontend-tests`   | RTL reading form tests        | Done        |
| O5  | `feat/redis-cache`      | Redis report cache            | Done        |
| O6  | `feat/bullmq-reminders` | BullMQ reminder job           | Done        |
| O7  | `feat/doctor-role`      | Doctor role                   | Done (branch) |

**Next:** merge `feat/doctor-role`, redeploy (migration runs on Render `start:prod`), submission assets.

## Human-only tasks outstanding

| Task                                               | When                      |
| -------------------------------------------------- | ------------------------- |
| Screenshots in `docs/screenshots/` + README embeds | Before submit             |
| 2–3 min screen recording                           | Before submit             |
| Assignment reply email                             | Wed 9 Dec 2026            |