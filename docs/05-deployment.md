# 05 – Deployment Plan (free tier, Tier 2)

Deployment is not required by Kenpath; it is a deliberate extra. **Free of cost is a hard constraint**: never add a payment card to any provider, and never upgrade a plan.

> Free-tier terms change. The facts below were checked in early December 2026. Re-check each provider's current free-plan page when you deploy. If something differs materially, tell the human before changing the approach.

## 1. Topology

```
Browser ──► Vercel (React static build)
   │
   └──────► Render free Web Service (Express API) ──► Neon free PostgreSQL
                         │
                         └──(optional bonuses)──► Upstash free Redis
```

| Piece             | Provider                | Why                                                                                                         | Free-tier facts to respect                                                                                                                                                               |
| ----------------- | ----------------------- | ----------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Frontend          | Vercel (Hobby)          | Static hosting, no sleeping, fast                                                                           | Hobby plan is for personal, non-commercial use                                                                                                                                           |
| API               | Render free Web Service | Easy Node hosting                                                                                           | Spins down after 15 minutes without traffic; waking takes about a minute; 750 free instance hours per workspace per month; filesystem is ephemeral; free background workers do not exist |
| Database          | **Neon** free           | No expiry, 1 GB, no card. Render's own free Postgres **expires after 30 days**, which is why it is not used | Compute scales to zero after 5 minutes idle (first query after idle is slower); 1 GB storage cap                                                                                         |
| Redis (optionals) | Upstash free            | Permanent free tier                                                                                         | 256 MB and about 500K commands per month. Without a card on file, usage is capped rather than billed (verify)                                                                            |

## 2. Division of work

**Agent does:** deployment config files (`client/vercel.json`, optional `render.yaml`), scripts, env var documentation, the health endpoint, CORS/SSL/timeouts handling, README deployment section, and gives the human exact copy-paste values and steps.

**Human does (agent must not attempt):** create the Neon, Render, Vercel (and later Upstash) accounts/projects, paste env vars and secrets into dashboards, generate the production `JWT_SECRET`, connect the GitHub repo.

## 3. Step-by-step

### 3.1 Neon (database)

1. Human creates a Neon project (choose a region near the Render region; Singapore or the closest available).
2. Copy the connection string (with `sslmode=require`; the pooled `-pooler` host is fine for this app).
3. Run migrations against it **from the local machine**: `DATABASE_URL=<neon-url> npm run migrate` (in `server/`).
4. Run the seed once the same way (`npm run seed`) so the demo account exists on the live site.

### 3.2 Render (API)

- New **Web Service** from the GitHub repo. Root directory `server`. Runtime Node. Region close to Neon.
- Build command: `npm install` (or `npm ci`). Start command: a script that runs migrations then starts the server (for example `npm run start:prod` = migrate then `node src/server.js`). Migrations must be idempotent. (If a pre-deploy command is unavailable on the free plan, this chaining is the fallback.)
- Environment variables: `NODE_ENV=production`, `DATABASE_URL`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `BCRYPT_ROUNDS`, `CLIENT_ORIGIN` (the Vercel production URL; add a custom domain or preview URL only if needed), `APP_TIMEZONE`. Optionals: `REDIS_URL`, `ENABLE_JOBS`, `REMINDER_CRON`.
- Health check path: `/api/health`.
- Make sure `trust proxy` is set (Render is behind a proxy) so rate limiting and logs see real IPs.
- Do not store anything on local disk.

### 3.3 Vercel (frontend)

- Import the repo. Root directory `client`. Framework preset Vite. Build `npm run build`, output `dist`.
- Env var: `VITE_API_URL=https://<render-service>.onrender.com/api`.
- `client/vercel.json` with an SPA rewrite so deep links and page reloads on `/login` etc. work:
  ```json
  { "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }] }
  ```
- After the first deploy, put the final Vercel URL into Render's `CLIENT_ORIGIN` and redeploy the API.

### 3.4 Authentication across domains

JWT in the `Authorization` header; no cookies, so no cross-site cookie problems. Only CORS needs to allow the Vercel origin (and `Authorization`, `Content-Type` headers, and preflight `OPTIONS`).

## 4. Cold start and keep-warm

- The frontend shows a "server is waking up, this can take up to a minute" message when requests take long (already required in the frontend phases), and retries the first request sensibly.
- Pool settings tolerate Neon's wake-up (generous connection timeout, handled pool errors).
- **Optional keep-warm:** a free external pinger (for example UptimeRobot or cron-job.org) calling `/api/health` every 10–14 minutes keeps the Render service awake. One always-awake free service uses about 744 hours a month, which fits inside the 750-hour allowance, but **only one** service can do this per workspace. `/api/health` does not touch the database, so Neon can still sleep.
- Decision for the human at submission time: enable the pinger while the hiring team is reviewing; mention it in the README. It is also required for BullMQ's schedule to fire reliably (see below).

## 5. Optional features in the deployed app

Applies after O5/O6 are merged. All behaviour is behind flags and degrades gracefully.

- **Redis cache (O5):** create a free Upstash Redis database, set `REDIS_URL` (the `rediss://` TLS URL) on Render. If the variable is removed, the app still works (no cache).
- **BullMQ reminders (O6):** set `ENABLE_JOBS=true` on Render only after the cache works. The worker runs inside the API process.
  - It only fires while the service is awake. Use the keep-warm pinger if the demo of the reminder logs matters.
  - **Watch Upstash command usage** for a few hours after enabling. If it trends toward the 500K/month limit, set `ENABLE_JOBS=false` and document the limitation in the README Notes. Prefer a working app to a running job.
- **Doctor role (O7):** needs only a new migration. Run it against Neon before or as part of the deploy (the start script does it), then re-run the seed so the demo doctor exists.
- **Docker (O1):** local/reviewer convenience only; nothing to deploy.

## 6. Verification checklist after every deploy

- [ ] `GET <api>/api/health` returns `ok`
- [ ] Register a new user on the live site, log in, reload the page (session restored)
- [ ] Add readings and trigger each of the five validation errors, and see the exact messages in the UI
- [ ] Edit and delete a reading
- [ ] All three reports render (and empty states render for a fresh user)
- [ ] Demo account from the seed works and shows data in all three reports
- [ ] Deep link/reload on a non-root route works (SPA rewrite)
- [ ] No CORS errors in the browser console
- [ ] After merging optionals: cache MISS/HIT behaves, jobs log (if enabled), Upstash usage looks sane

## 7. README additions for deployment

Live frontend URL, live API health URL, demo credentials, a note about the cold start (first load can take up to a minute), a short "How it is deployed" section (Vercel + Render + Neon, plus Upstash if used), and the env var table for production. Never include real secrets.

## 8. Fallbacks

- If Render's free tier is blocked or unavailable, ask the human before switching providers. Do not introduce a paid service.
- If Neon becomes unavailable, Supabase free is the alternative (smaller storage, may pause when idle); tell the human first.
- Reliability beats features: if an optional feature endangers the live app, disable it via its flag and document it.
