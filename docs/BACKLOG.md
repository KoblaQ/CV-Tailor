# CV-Tailor — Product Backlog (`BACKLOG.md`)

**Pace:** 1-week sprints (~2–2.5 hrs/day, 5 days/week = ~10–12.5 hrs/sprint)  
**Branching:** One ticket at a time on `feat/cv-<n>-<short-slug>`  
**Commits:** Conventional Commits (`feat:`, `fix:`, `docs:`, `test:`, `chore:`)

---

## Definition of Done (DoD)
A ticket is **Done** only when every box is checked:
- [ ] All Acceptance Criteria (`Given / When / Then`) pass manually and in automated tests.
- [ ] TypeScript compiles cleanly with strict mode (`tsc --noEmit`) in both `/client` and `/server`.
- [ ] Request/response payloads validated with shared Zod schemas; no `any` escapes.
- [ ] Unit/integration tests added or updated and passing locally and in GitHub Actions CI.
- [ ] Senior Code Review completed on `git diff` via Pull Request before merging to `main`.
- [ ] Interview Check-In completed and 3-line STAR entry added to `docs/LEARNING_LOG.md`.

---

## Effort Sizing Guide
- **S (Small):** ~1 day (2–2.5 hrs)
- **M (Medium):** ~2–3 days (4–7 hrs)
- **L (Large):** ~3–4 days (7–10 hrs)

---

## Epic 1: Foundation, Docker & PostgreSQL

### `CV-1` — Monorepo Skeleton, Docker Compose, Postgres, Security Baseline & `/api/health`
- **Branch:** `feat/cv-1-foundation-docker-health`
- **Size:** M (2 days)
- **User Story:** As a developer, I want a containerized React + Express + PostgreSQL workspace with security headers (`helmet`), clean `.env` hygiene, a live `/api/health` endpoint, and baseline CI so that every future ticket builds on a reproducible, secure environment.
- **Acceptance Criteria:**
  - **Given** a fresh clone with `.env` created from `.env.example` (and `.env` ignored by `.gitignore`), **When** I run `docker compose up --build`, **Then** PostgreSQL, `/server`, and `/client` start cleanly without errors and no secrets are committed.
  - **Given** the stack is running, **When** I send `GET /api/health`, **Then** I receive HTTP `200` with `{ status: "ok", db: "connected", timestamp }` (and HTTP `503` if Postgres is unreachable) with `helmet` security headers present.
  - **Given** a PR is opened against `main`, **When** GitHub Actions runs, **Then** typecheck and lint/build checks execute cleanly.
  - *(Optional / Stretch — never blocks core delivery)* **Given** a Discord webhook URL is configured, **When** GitHub Actions completes, **Then** CI posts pass/fail status to Discord.

### `CV-2` — Relational Schema, Versioned Migrations, Seed Script & Shared Zod Contracts
- **Branch:** `feat/cv-2-schema-migrations-seed`
- **Size:** M (2–3 days)
- **User Story:** As a developer, I want versioned SQL migrations, a repeatable seed script, and shared Zod schemas so that database integrity and API contracts are enforced from day one.
- **Acceptance Criteria:**
  - **Given** an empty PostgreSQL database, **When** I run the migration command, **Then** all v1.0 tables (`profiles`, `profile_summaries`, `skills` with `active_alias_id`, `skill_aliases`, `languages`, `experiences`, `experience_versions`, `projects`, `project_skills`, `education`, `custom_sections`) and constraints are created in order and recorded in `schema_migrations`.
  - **Given** migrations have been applied, **When** I run the seed script twice in a row, **Then** it succeeds idempotently (no duplicate rows) and populates a realistic sample Master CV with summaries, languages, aliases, and role variants (`dev`, `pm`, `qa`).
  - **Given** invalid payloads (including `javascript:`/`data:` URLs) sent to Zod schemas in `/shared`, **When** validation runs, **Then** structured validation errors are returned and covered by unit tests.

---

## Epic 2: Master Profile CRUD

### `CV-3` — Profile Header, `PROFILE` Summary Variants, Languages, Education, Custom Sections & Searchable Skills Inventory
- **Branch:** `feat/cv-3-profile-skills-crud`
- **Size:** L (3 days)
- **User Story:** As a candidate, I want to edit my contact header (with safe URL validation), `PROFILE` summary variants, languages, education, custom sections, and searchable skills inventory (with aliases, optional ATS display wording, and visibility toggles) so that my Master CV stays organized in one place.
- **Acceptance Criteria:**
  - **Given** I submit a contact or profile link starting with `javascript:` or `data:`, **When** the API validates it, **Then** it rejects the request with HTTP `400` and only accepts valid `http://` or `https://` URLs.
  - **Given** I add or switch between `PROFILE` summary variants (`dev`, `pm`) or edit spoken `languages`, **When** I reload the page, **Then** the active summary and languages (rendered at the bottom of the `SKILLS` block, e.g., `English (native) · Finnish (fluent)`) persist from PostgreSQL.
  - **Given** I open the Skills panel, **When** I view the list, **Then** visible skills appear alphabetically on top, followed by a clear visual demarcation, followed by hidden skills below.
  - **Given** I type in the Skills search box or pick a category / toggle **"Show Category First"**, **When** the list updates, **Then** only matching skills are shown in the selected grouping.
  - **Given** I expand the collapsible **"+ Add Skill"** form and submit an existing skill name (different casing, e.g., `nodejs` when `Node.js` exists) or duplicate alias, **When** the API validates it, **Then** it rejects the duplicate with HTTP `409` and displays a clear error without mutating the canonical skill name.
  - **Given** I select an alias as a skill's `active_alias_id`, **When** I view the CV, **Then** the alias wording displays on the CV while `skills.name` remains unchanged in the editor (and deleting that alias cleanly falls back to `skills.name`).
  - **Given** I toggle visibility on a custom section or education entry, **When** I reload the page, **Then** the updated visibility persists from PostgreSQL.

### `CV-4` — Experience Editor (Variants Drawer, Per-Bullet Editor, Date Pickers) & Projects with Skill Tags
- **Branch:** `feat/cv-4-experience-variants-projects`
- **Size:** L (3–4 days)
- **User Story:** As a multi-track candidate, I want to manage work experiences with aligned Month/Year date pickers, a per-bullet editor, role-specific Variants (`dev`/`pm`/`qa`), and skill-tagged projects so that I can tailor my history without duplicating jobs.
- **Acceptance Criteria:**
  - **Given** I edit an experience entry, **When** I toggle **"Present"**, **Then** the End Month/Year pickers are disabled/cleared and the preview displays `Present` (and invalid ranges where End < Start are rejected).
  - **Given** an experience has multiple variants (`dev`, `pm`, `qa`), **When** I open its collapsible **Variants drawer** and select `pm`, **Then** `pm` becomes the active variant in PostgreSQL and the per-bullet editor immediately shows and edits the `pm` bullets.
  - **Given** I add, edit, reorder, or delete a bullet in the interactive per-bullet editor, **When** I save, **Then** the updated bullet order persists for only the active variant.
  - **Given** I create or edit a project, **When** I attach skills from my inventory, **Then** `project_skills` join rows are saved and returned with the project.

> **Hard Priority Milestone — Early Staging Deploy (Target: Late January, right after `CV-3`/`CV-4`):** Deploy the backend, frontend, and managed PostgreSQL to a free staging environment (e.g., Render / Railway / Fly.io), run migrations + seed against staging, and verify `GET /api/health` and Master CV CRUD over HTTPS before starting Epic 3. Having a live HTTPS URL ready for the **Jan–Feb hiring window** is a non-negotiable priority; do not delay this milestone for optional polish items.
>
> **Core v1.0 Critical Path (Protected Scope):** Live staging deploy → Postgres migrations (`CV-2`) → `CV-5` matching engine → `CV-8` print-to-PDF → `CV-9` Playwright E2E + GitHub Actions CI → `CV-10` usability validation. Optional/stretch polish (Discord webhooks, drag-and-drop reordering) must never block any item on this critical path.

---

## Epic 3: Job Ad Scanner & Matching Engine

### `CV-5` — Boundary-Aware Keyword & ATS Alias Matching Engine (Backend + Tests)
- **Branch:** `feat/cv-5-matching-engine`
- **Size:** M (2–3 days)
- **User Story:** As a candidate, I want an accurate rule-based skill matcher and project ranker so that pasting a job ad surfaces exact skill matches and relevant projects with zero false positives.
- **Acceptance Criteria:**
  - **Given** a job ad containing `"JavaScript, NODEJS, Postgres, and C++"`, **When** `POST /api/match` runs against a profile containing `Java`, `JavaScript`, `Node.js` (alias `NODEJS`), `PostgreSQL` (alias `Postgres`), `C`, and `C++`, **Then** it matches `JavaScript`, `Node.js`, `PostgreSQL`, and `C++`, and does **not** match `Java` or `C`.
  - **Given** a job ad matches an alias (`NODEJS`), **When** results are returned, **Then** the canonical skill name (`Node.js`) is preserved unchanged and no duplicate skill is created.
  - **Given** multiple projects tagged with different skills, **When** `POST /api/match` runs against a Python-heavy job ad, **Then** projects are returned ranked by matched skill overlap (with deterministic tie-breaking).

### `CV-6` — Job Ad Scanner UI, Match Highlights & Automatic Project Ranking
- **Branch:** `feat/cv-6-job-scanner-ui`
- **Size:** M (2–3 days)
- **User Story:** As a candidate, I want to paste a job ad in the UI, see matched skills and recommended projects immediately, and one-click apply visibility/order changes so that tailoring takes under 2 minutes.
- **Acceptance Criteria:**
  - **Given** I paste a job ad and click **Scan Job Ad**, **When** results return, **Then** matched skills are highlighted (showing which alias triggered the match, if any) and I can toggle hidden matched skills to visible in one click.
  - **Given** projects are ranked by the scan, **When** I click **Apply Recommended Order** (or toggle individual projects), **Then** the project order/visibility updates in the live CV preview.
  - **Given** I clear the job ad input, **When** I reset the scan, **Then** match highlights clear without losing my saved Master CV data.

---

## Epic 4: A4 Preview, Print-to-PDF, E2E, CI & Product Validation

### `CV-7` — 1-Page A4 Live Preview, Click-to-Edit, Section Reordering & Light/Dark Mode
- **Branch:** `feat/cv-7-a4-preview-reorder-theme`
- **Size:** L (3–4 days)
- **User Story:** As a candidate, I want an accurate live 1-page A4 preview with click-to-edit sections, persistent section reordering, a 1-page fit indicator, Normal/Compact spacing, and Light/Dark mode so that my CV always looks polished.
- **Acceptance Criteria:**
  - **Given** I view the CV preview, **When** it renders, **Then** it displays a centered uppercase name, pipe-separated (`|`) contact line, blue uppercase section headers, bulleted experience tasks, and bold uppercase skill categories with middle-dot (`·`) alphabetically sorted skills.
  - **Given** I click any section on the A4 preview, **When** clicked, **Then** the editor focuses/opens that exact section.
  - **Given** I click **Move Up / Move Down** controls to reorder sections *(v1.0 baseline)*, **When** I reload the page, **Then** the new section order persists from PostgreSQL.
  - **Given** content exceeds 1 A4 page (297mm), **When** measured live, **Then** the fit indicator switches to a warning state; toggling **Compact** spacing reduces vertical spacing and re-evaluates fit immediately.
  - **Given** my OS or toggle is set to Dark Mode, **When** the UI updates, **Then** app chrome uses dark surfaces while the A4 paper sheet remains pure white.
  - *(Optional / Stretch — never blocks `CV-8` or staging)* **Given** I drag and drop a section header to reorder sections, **When** I reload the page, **Then** the new section order persists from PostgreSQL.

### `CV-8` — Distraction-Free 1-Page View & Clean Print-to-PDF Export
- **Branch:** `feat/cv-8-print-pdf-export`
- **Size:** S (1–2 days)
- **User Story:** As a candidate, I want a distraction-free 1-Page View and a clean print-to-PDF export with zero browser headers/footers so that I can submit a recruiter-ready PDF immediately.
- **Acceptance Criteria:**
  - **Given** I toggle **1-Page View**, **When** active, **Then** all editor sidebars/toolbars hide and the A4 sheet centers cleanly for proofreading.
  - **Given** I click **Export PDF** (`window.print()`), **When** print styles apply (`@media print` + `@page { margin: 0 }`), **Then** only the A4 CV sheet renders at exact A4 dimensions with no UI buttons, shadows, or browser date/title/URL headers/footers.

### `CV-9` — Playwright E2E Suite, Full CI Pipeline & Release Polish
- **Branch:** `feat/cv-9-e2e-ci-polish`
- **Size:** M (2–3 days)
- **User Story:** As a DevOps-minded engineer, I want automated Playwright E2E tests running against a live containerized stack in GitHub Actions so that regressions are caught before every merge.
- **Acceptance Criteria:**
  - **Given** a PR is opened or updated on `main`, **When** GitHub Actions runs, **Then** it executes typecheck, unit tests, Postgres integration tests, and Playwright E2E tests (covering Master CV edit, job ad scan, variant switch, section reorder, and PDF print layout check).
  - **Given** a clean checkout, **When** someone follows `README.md` and `docs/RUNBOOK.md`, **Then** the entire stack boots, seeds, and passes all test suites without manual fixes.
  - *(Optional / Stretch — never blocks release)* **Given** CI finishes (pass or fail) or a PR is opened/merged, **When** the workflow completes, **Then** a concise notification is sent to the configured Discord webhook.

### `CV-10` — Product Validation & Real-User Usability Testing (v1.0 Release Milestone)
- **Branch:** `feat/cv-10-usability-validation`
- **Size:** S (1–2 days)
- **Timing:** Run as soon as `CV-6` (Job Ad Scanner) and `CV-8` (Print-to-PDF Export) are live on staging, and finalize as part of the v1.0 release milestone.
- **User Story:** As a Product Manager / Product Owner, I want to run lightweight usability tests with 3–5 real students/job seekers pasting a real job ad and exporting a 1-page CV so that I can validate the `< 2 minutes` North Star target and ship evidence-backed UX improvements.
- **Acceptance Criteria:**
  - **Given** `CV-6` and `CV-8` are deployed on staging, **When** 3–5 fellow students or job seekers complete the end-to-end flow (paste a real job ad → tailor skills/projects/variants → export a 1-page PDF), **Then** each session's actual time-to-tailor, completion outcome, and observed friction points are recorded in `docs/USER_FEEDBACK.md`.
  - **Given** the completed sessions in `docs/USER_FEEDBACK.md`, **When** results are synthesized, **Then** the document compares actual median/average time-to-tailor against the `< 2 minutes` North Star target and ranks the top friction points observed.
  - **Given** the top observed friction points, **When** prioritized for v1.0 polish, **Then** at least 1–2 concrete product/UX improvements are implemented, verified (with tests where applicable), and documented in `docs/USER_FEEDBACK.md` with before/after rationale.
