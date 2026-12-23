# CV-Tailor — DevOps Runbook (`RUNBOOK.md`)

Quick operational reference for team tooling setup, running, verifying, and troubleshooting CV-Tailor locally and in CI.

---

## 0. Sprint 0: Lightweight Tooling Setup

Complete these two one-time setup checklists before opening the `CV-1` feature branch (keeping admin overhead under ~10%).

### A. Project Board: Jira (`CV` Scrum Project) + GitHub for Jira
- [ ] On your Jira Cloud site, create a new **Scrum** project with key **`CV`** (no duplicate GitHub Issues—**Jira** manages tickets and sprints; **GitHub** manages code, branches, PRs, and CI).
- [ ] Connect **GitHub for Jira** to `KoblaQ/CV-Tailor` so branches (`feat/cv-1-...`) and PR titles containing `CV-1` automatically link to Jira.
- [ ] Create Phase 1 tickets (`CV-1`..`CV-4`, `CV-4B`) from `docs/BACKLOG.md` and start **Sprint 1** with `CV-1` in `In Progress`.

### B. GitHub Branch Protection on `main`
- [ ] Ensure `main` has at least one commit pushed to GitHub.
- [ ] Open your GitHub repo → **Settings → Branches** (or **Rules → Rulesets**).
- [ ] Add a protection rule for **`main`**:
  - [ ] Check **Require a pull request before merging** (set required approvals to `0` for solo dev, or `1` when collaborating with a peer reviewer).
  - [ ] Check **Require status checks to pass before merging** *(once `CV-1` adds `.github/workflows/ci.yml`, select the CI job names here)*.
  - [ ] Check **Require branches to be up to date before merging** (recommended).
  - [ ] Disallow force-pushes and branch deletion on `main`.
- [ ] Save changes.

---

## 1. Environment Variables
Copy `.env.example` to `.env` before starting the stack.

| Variable | Example | Description |
|---|---|---|
| `POSTGRES_USER` | `cvtailor` | PostgreSQL username |
| `POSTGRES_PASSWORD` | `cvtailor_dev` | PostgreSQL password (dev only) |
| `POSTGRES_DB` | `cvtailor` | Database name |
| `DATABASE_URL` | `postgres://cvtailor:cvtailor_dev@db:5432/cvtailor` | Server DB connection string |
| `PORT` | `4000` | Backend Express port |
| `VITE_API_URL` | `http://localhost:4000` | Frontend API base URL |
| `STAGING_BASIC_AUTH_USER` | *(staging only)* | Optional HTTP Basic Auth username protecting unauthenticated staging |
| `STAGING_BASIC_AUTH_PASS` | *(staging only)* | Optional HTTP Basic Auth password (or set `DEMO_READ_ONLY=true`) |

---

## 2. Early HTTPS Staging Deployment (`CV-4B`)
- **Database:** Use a free-tier, **non-expiring** managed PostgreSQL provider (e.g., **Neon** or **Supabase** free tier) rather than trial databases that expire after 30–90 days.
- **Cold Starts:** Free-tier container hosts (Azure Container Apps scale-to-zero / Render Free) may take 15–45s to wake on the first request; verify `GET /api/health` before live demos.
- **Access Guard & Data Privacy:** Because v1.0 has no user accounts, protect staging with env-gated **HTTP Basic Auth** or **Read-Only Demo Mode** (`DEMO_READ_ONLY=true`), and populate staging **exclusively with fictional sample data** (never personal phone/email).

---

## 3. Common Operations

*(Exact scripts will be finalized in `CV-1` and `CV-2`.)*

```bash
# Start full stack (Postgres + Server + Client)
docker compose up --build

# Stop containers (keep DB volume)
docker compose down

# Stop containers and wipe DB volume (fresh reset)
docker compose down -v

# Run database migrations
docker compose exec server npm run db:migrate

# Run idempotent seed script
docker compose exec server npm run db:seed

# Run unit & integration tests
docker compose exec server npm test

# Run Playwright E2E tests
npm run test:e2e
```

---

## 4. Health Check Verification
Verify the backend and database connection:
```bash
curl -i http://localhost:4000/api/health
```
- **Healthy:** HTTP `200` — `{ "status": "ok", "db": "connected", "timestamp": "..." }`
- **Degraded:** HTTP `503` — Postgres is unreachable or starting up.

---

## 5. Troubleshooting & Recovery

| Symptom | Likely Cause | Fix |
|---|---|---|
| Port `5432`, `4000`, or `5173` already in use | Local Postgres or another dev server running | Stop the conflicting service or override host port in `.env`. |
| `GET /api/health` returns `503` | Postgres container still initializing or wrong `DATABASE_URL` | Check `docker compose logs db` and verify `.env` matches `docker-compose.yml`. |
| Migration fails mid-run | Syntax error or dirty dev state | Fix migration SQL; in local dev, reset with `docker compose down -v && docker compose up --build`. |
| Staging first request times out | Free-tier cold start | Wait ~30s and retry `GET /api/health`. |
