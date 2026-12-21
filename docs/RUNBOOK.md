# CV-Tailor — DevOps Runbook (`RUNBOOK.md`)

Quick operational reference for team tooling setup, running, verifying, and troubleshooting CV-Tailor locally and in CI.

---

## 0. Sprint 0: Team Tooling Setup

Complete these three one-time setup checklists before opening the `CV-1` feature branch.

### A. Project Board: Jira (`CV-1`..`CV-9`) + GitHub Link *(or GitHub Projects)*
- [ ] Create a free Atlassian Jira Cloud site → **Create project** → **Scrum** (or **Kanban**) → set Project Key to **`CV`**.
- [ ] Create 4 Epics matching `docs/BACKLOG.md` and issues `CV-1` through `CV-9` with their User Stories and `Given / When / Then` Acceptance Criteria.
- [ ] Connect GitHub: in Jira, go to **Apps → Explore more apps → GitHub for Jira** → install and authorize your `CV-Tailor` repository.
- [ ] Verify: any branch (`feat/cv-1-...`) or PR title containing `CV-1` automatically links to the Jira ticket.
- *(Alternative: If using **GitHub Projects**, create a Board project in your repo, add issues `CV-1`..`CV-9` with labels `epic-1`..`epic-4`, and enable auto-close on PR merge.)*

### B. GitHub Branch Protection on `main`
- [ ] Ensure `main` has at least one commit pushed to GitHub.
- [ ] Open your GitHub repo → **Settings → Branches** (or **Rules → Rulesets**).
- [ ] Add a protection rule for **`main`**:
  - [ ] Check **Require a pull request before merging** (set required approvals to `0` for solo dev, or `1` if reviewing with a second account).
  - [ ] Check **Require status checks to pass before merging** *(once `CV-1` adds `.github/workflows/ci.yml`, select the CI job names here)*.
  - [ ] Check **Require branches to be up to date before merging** (recommended).
  - [ ] Disallow force-pushes and branch deletion on `main`.
- [ ] Save changes.

### C. Private Discord Server + GitHub Repo Webhook + Actions Secret
- [ ] Create a private Discord server (e.g., `CV-Tailor Ops`) with a channel `#ci-and-prs` (or `#github-alerts`).
- [ ] In Discord: **Channel Settings (gear) → Integrations → Webhooks → New Webhook** → name it `GitHub & CI` → **Copy Webhook URL**.
- [ ] **Connect GitHub Repo Events (PRs/Pushes):**
  - Open GitHub repo → **Settings → Webhooks → Add webhook**.
  - **Payload URL:** paste your Discord Webhook URL and **append `/github`** at the end (`https://discord.com/api/webhooks/.../github`).
  - **Content type:** `application/json`.
  - **Events:** select *Let me select individual events* → check **Pull requests**, **Pushes**, and **Workflow runs** → **Add webhook**.
- [ ] **Add Secret for GitHub Actions CI Alerts:**
  - Open GitHub repo → **Settings → Secrets and variables → Actions → New repository secret**.
  - **Name:** `DISCORD_WEBHOOK_URL`
  - **Secret:** paste the **raw** Discord Webhook URL *(without `/github`)* → **Add secret**.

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
| `DISCORD_WEBHOOK_URL` | *(GitHub Secret)* | Webhook for CI/PR notifications |

---

## 2. Common Operations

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

## 3. Health Check Verification
Verify the backend and database connection:
```bash
curl -i http://localhost:4000/api/health
```
- **Healthy:** HTTP `200` — `{ "status": "ok", "db": "connected", "timestamp": "..." }`
- **Degraded:** HTTP `503` — Postgres is unreachable or starting up.

---

## 4. Troubleshooting & Recovery

| Symptom | Likely Cause | Fix |
|---|---|---|
| Port `5432`, `4000`, or `5173` already in use | Local Postgres or another dev server running | Stop the conflicting service or override host port in `.env`. |
| `GET /api/health` returns `503` | Postgres container still initializing or wrong `DATABASE_URL` | Check `docker compose logs db` and verify `.env` matches `docker-compose.yml`. |
| Migration fails mid-run | Syntax error or dirty dev state | Fix migration SQL; in local dev, reset with `docker compose down -v && docker compose up --build`. |
| Discord CI alert missing | `DISCORD_WEBHOOK_URL` secret not set in GitHub repo settings | Add secret under **Settings → Secrets and variables → Actions** and re-run workflow. |
