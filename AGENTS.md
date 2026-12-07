# Sweety – Agent Entry Point

Sweety is a blood glucose tracker (Node.js + Express + PostgreSQL + React), built as a hiring assignment for **Kenpath – Junior Full Stack Developer (JavaScript & AI)**.

- **Hard deadline: Wednesday 9 December 2026.** Plan for finishing earlier, not at the last minute.
- **Quality bar:** working features, clean and readable code, correct validation, a few meaningful tests. A simple UI is fine.
- You are the implementer. These docs are the plan. They are a guide, not a straitjacket (see `docs/01-rules.md`, section 12).

## Start of every session

1. If `docs/progress.md` exists, read it first. It says what is done and what is next.
2. Otherwise read the docs below in order.

## Read in this order

| #   | File                                | What it is                                                              |
| --- | ----------------------------------- | ----------------------------------------------------------------------- |
| 1   | `docs/00-overview.md`               | The assignment (source of truth), scope tiers, decisions already made   |
| 2   | `docs/01-rules.md`                  | Binding working rules: git, scope, code, security, tests                |
| 3   | `docs/02-architecture.md`           | Stack, folder layout, DB schema, API contract, frontend layout          |
| 4   | `docs/03-implementation-plan.md`    | Phased plan for the **required** scope. Follow in order                 |
| 5   | `docs/04-optional-features.md`      | Bonus tasks. **Do not start before the core checkpoint**                |
| 6   | `docs/05-deployment.md`             | Free-tier deployment plan (Vercel + Render + Neon, optional Upstash)    |
| 7   | `docs/06-testing-and-submission.md` | Test plan, README requirements, seed, screenshots, submission checklist |

## The rules that matter most (full list in `docs/01-rules.md`)

1. **Commit as you go.** Small, meaningful commits after each finished task. Never one big commit.
2. **Core first.** Required features working, tested and deployed before any optional feature is started.
3. **Server-side validation is the authority**, with the exact error messages from the brief.
4. **Never commit secrets.** Every env var goes into `.env.example` and the README table.
5. **Write down assumptions** in the README "Notes" section as you make them. Don't stop to ask; make a reasonable choice and move on.
6. **Keep `docs/progress.md` updated** at the end of each phase.
7. Ask the human only when blocked or when a task is human-only (accounts, secrets, screenshots, submission).
