# Progress

_Last updated: 2025-12-07 (Phase 1 in progress)_

## Done

- Planning docs in `docs/` (overview, rules, architecture, implementation plan)
- Phase 0: git init, `.gitignore`, `.nvmrc`, root tooling (ESLint, Prettier, scripts)
- Root `README.md` skeleton
- `server/` and `client/` package scaffolds
- **Local DB:** Docker container `sweety-postgres` (Postgres 16) with `sweety` + `sweety_test`
- `server/.env` created locally (gitignored) — not on GitHub
- Phase 1: env config, pool, migration 001, Express app, `GET /api/health`, Vitest + Supertest
- Phase 2: register, login, `/auth/me`, JWT middleware, rate limiting
- Phase 3: readings CRUD, five validation rules, user isolation (16 tests total)

## Next

- Phase 4 – Reports

## Open assumptions

- Using Node 22 LTS and plain JavaScript (ES modules) per `docs/00-overview.md`

## Human-only tasks outstanding

| Task | When |
|------|------|
| ~~Create empty GitHub repo~~ | Done |
| ~~Local PostgreSQL~~ | Done via Docker (`sweety-postgres`) |
| Neon / Render / Vercel accounts | Phase 11 |
| Screenshots and demo recording | Phase 13 |
| Submission email | Deadline Wed 9 Dec 2026 |