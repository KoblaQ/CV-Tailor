# CV-Tailor — Product Backlog (`BACKLOG.md`)

**Pace:** Flexible solo cadence — **~15 hrs/week**, aiming for **weekly deliverables** rather than fixed completion dates (guideline: ~70% engineering, ~20% learning/review, ~10% admin)  
**Board Split:** **Jira (`CV`)** for tickets & sprints; **GitHub** for branches, PRs, code reviews & CI  
**Branching:** One ticket at a time on `feat/cv-<n>-<short-slug>`  
**Commits:** Conventional Commits (`feat:`, `fix:`, `docs:`, `test:`, `chore:`)

---

## Release Phases & Roadmap
- **Phase 1 — Early HTTPS Staging:** `CV-1`, `CV-2`, `CV-3`, `CV-4`, and **`CV-4B`** *(deploy a useful increment early—including a minimal read-only visual CV preview—so staging is demonstrable right away)*.
- **Phase 2 — Tailoring, A4 Print, E2E & Validation:** `CV-5`, `CV-6`, `CV-7`, `CV-8`, `CV-9`, `CV-10`.

---

## Definition of Done (DoD)
A ticket is **Done** only when every box is checked:
- [ ] All Acceptance Criteria (`Given / When / Then`) pass manually and in automated tests.
- [ ] TypeScript compiles cleanly with strict mode (`tsc --noEmit`) in `/shared`, `/client`, and `/server`.
- [ ] Request/response payloads validated with shared Zod schemas; no `any` escapes.
- [ ] Unit/integration tests added or updated and passing locally and in GitHub Actions CI.
- [ ] Senior Code Review completed on `git diff` via Pull Request before merging to `main`.
- [ ] Interview Check-In / Technical Defence completed and 3-line STAR entry added to `docs/LEARNING_LOG.md`.

---

## Effort Sizing Guide
- **S (Small):** ~3–5 hrs
- **M (Medium):** ~6–8 hrs (~1 week)
- **L (Large):** ~9–12 hrs (~1.5 weeks)

---

## Phase 1: Foundation, Core Master CV & Early HTTPS Staging (Target: Late Jan 2027)

### Epic 1: Foundation, Docker & PostgreSQL

### `CV-1` — Monorepo Skeleton, Docker Compose, Postgres, Security Baseline, Observability & `/api/health`
- **Branch:** `feat/cv-1-foundation-docker-health`
- **Size:** M (6–8 hrs)
- **User Story:** As a developer, I want a containerized React + Express + PostgreSQL workspace with security headers (`helmet`), `100kb` JSON body limits, structured JSON request logging with request IDs, centralized Postgres error mapping, clean `.env` hygiene, a live `/api/health` endpoint, and baseline CI so that every future ticket builds on a reproducible, observable environment.
- **Acceptance Criteria:**
  - **Given** a fresh clone with `.env` created from `.env.example` (and `.env` ignored by `.gitignore`), **When** I run `docker compose up --build`, **Then** PostgreSQL, `/server`, and `/client` start cleanly without errors and no secrets are committed.
  - **Given** the stack is running, **When** I send `GET /api/health`, **Then** I receive HTTP `200` with `{ status: "ok", db: "connected", timestamp }` (and HTTP `503` if Postgres is unreachable) with `helmet` security headers and an `X-Request-Id` header present, and a structured JSON log line is emitted.
  - **Given** a request exceeds `100kb` or triggers a Postgres constraint/type error (`23505`, `23503`, `22P02`), **When** the centralized Express error middleware handles it, **Then** a consistent JSON error payload is returned (`413`, `409`, `400`).
  - **Given** a PR is opened against `main`, **When** GitHub Actions runs, **Then** typecheck and lint/build checks execute cleanly.

### `CV-2` — Relational Schema, Versioned Migrations, Seed Script & Shared Zod Contracts
- **Branch:** `feat/cv-2-schema-migrations-seed`
- **Size:** M (6–8 hrs)
- **User Story:** As a developer, I want versioned SQL migrations (guarded against concurrent runs), a repeatable seed script, and shared Zod schemas so that database integrity and API contracts are enforced from day one.
- **Acceptance Criteria:**
  - **Given** an empty PostgreSQL database, **When** I run the migration command, **Then** `migrate.ts` acquires `pg_advisory_lock`, creates all v1.0 tables (`profiles`, `profile_summaries`, `skills`, `skill_aliases`, `languages`, `experiences`, `experience_versions`, `projects`, `project_skills`, `education`, `custom_sections`), expression unique indexes (`LOWER(...)`), FK indexes, the composite `skills(id, active_alias_id)` FK (`ON DELETE SET NULL (active_alias_id)`), and strict `experiences` date `CHECK` constraints (`is_present` exclusivity + `end >= start`), recording the version in `schema_migrations`.
  - **Given** migrations have been applied, **When** I run the seed script twice in a row, **Then** it succeeds idempotently (no duplicate rows) and populates a realistic fictional sample Master CV with summaries, languages, aliases, and role variants (`dev`, `pm`, `qa`).
  - **Given** invalid payloads (including `javascript:`/`data:` URLs, invalid JSONB, or invalid experience date ranges via Zod `.refine()`) sent to Zod schemas in `/shared`, **When** validation runs, **Then** structured validation errors are returned and covered by unit tests.

---

### Epic 2: Master Profile CRUD & Early Staging

### `CV-3` — Profile Header, `PROFILE` Summary Variants, Languages, Education, Custom Sections & Searchable Skills Inventory
- **Branch:** `feat/cv-3-profile-skills-crud`
- **Size:** L (9–12 hrs)
- **User Story:** As a candidate, I want to edit my contact header (with safe URL validation), `PROFILE` summary variants, languages, education, custom sections, and searchable skills inventory (with aliases, optional ATS display wording, and visibility toggles) so that my Master CV stays organized in one place.
- **Acceptance Criteria:**
  - **Given** I submit a contact or profile link starting with `javascript:` or `data:`, **When** the API validates it, **Then** it rejects the request with HTTP `400` and only accepts valid `http://` or `https://` URLs.
  - **Given** I add or switch between `PROFILE` summary variants (`dev`, `pm`) or edit spoken `languages`, **When** I reload the page, **Then** the active summary and languages (rendered at the bottom of the `SKILLS` block, e.g., `English (native) · Finnish (fluent)`) persist from PostgreSQL.
  - **Given** I open the Skills panel, **When** I view the list, **Then** visible skills appear alphabetically on top, followed by a clear visual demarcation, followed by hidden skills below.
  - **Given** I type in the Skills search box or pick a category / toggle **"Show Category First"**, **When** the list updates, **Then** only matching skills are shown in the selected grouping.
  - **Given** I expand the collapsible **"+ Add Skill"** form and submit an existing skill name (different casing, e.g., `nodejs` when `Node.js` exists) or duplicate alias, **When** the API validates it, **Then** it rejects the duplicate with HTTP `409` and displays a clear error without mutating the canonical skill name.
  - **Given** I select an alias as a skill's `active_alias_id`, **When** I view the CV, **Then** the alias wording displays on the CV while `skills.name` remains unchanged in the editor (and deleting that alias cleanly falls back to `skills.name`; pointing to another skill's alias is rejected).
  - **Given** I toggle visibility on a custom section or education entry, **When** I reload the page, **Then** the updated visibility persists from PostgreSQL.

### `CV-4` — Experience Editor (Variants Drawer, Per-Bullet Editor, Date Pickers) & Projects with Skill Tags
- **Branch:** `feat/cv-4-experience-variants-projects`
- **Size:** L (9–12 hrs)
- **User Story:** As a multi-track candidate, I want to manage work experiences with aligned Month/Year date pickers, a per-bullet editor, role-specific Variants (`dev`/`pm`/`qa`), and skill-tagged projects so that I can tailor my history without duplicating jobs.
- **Acceptance Criteria:**
  - **Given** I edit an experience entry, **When** I toggle **"Present"**, **Then** the End Month/Year pickers are disabled/cleared and the preview displays `Present` (and invalid ranges where End < Start or `is_present = true` with an end date are rejected).
  - **Given** an experience has multiple variants (`dev`, `pm`, `qa`), **When** I open its collapsible **Variants drawer** and select `pm`, **Then** the switch runs inside a transaction with `SELECT id FROM experiences WHERE id = $1 FOR UPDATE` on the parent row so `pm` atomically becomes the active variant in PostgreSQL and the per-bullet editor immediately shows `pm` bullets.
  - **Given** a request attempts to delete a variant, **When** only one variant remains, **Then** the locked transaction blocks deletion with HTTP `400`.
  - **Given** I add, edit, reorder, or delete a bullet in the interactive per-bullet editor, **When** I save, **Then** the updated bullet order persists for only the active variant.
  - **Given** I create or edit a project, **When** I attach skills from my inventory, **Then** `project_skills` join rows are saved and returned with the project (with safe `http://`/`https://` URL validation on `url` and `repo_url`).

### `CV-4B` — Early HTTPS Staging Deployment & Access Guard
- **Branch:** `feat/cv-4b-staging-deploy-guard`
- **Size:** S (3–5 hrs)
- **Timing:** Target **Late Jan 2027**. Can be deployed immediately after `CV-3` and iterated once `CV-4` merges so the live HTTPS demo URL is never delayed.
- **User Story:** As a job seeker preparing for the Jan–Feb hiring window, I want CV-Tailor deployed on a €0 HTTPS staging environment backed by non-expiring managed PostgreSQL with basic access protection and fictional seed data so I can safely demo the app without public vandalism.
- **Acceptance Criteria:**
  - **Given** the backend, frontend, and a free-tier non-expiring PostgreSQL instance (e.g., Neon or Supabase) are configured, **When** migrations and the idempotent seed script run against staging, **Then** `GET /api/health` returns HTTP `200` over HTTPS and Master CV CRUD works end-to-end with strictly fictional sample data.
  - **Given** staging has no v1.0 user accounts, **When** unauthenticated traffic hits staging write endpoints (or the app), **Then** the env-gated guard (HTTP Basic Auth or Read-Only Demo Mode) prevents unauthorized public modification.

---

## Phase 2: Tailoring, A4 Print, E2E & Validation (Target: Late Feb / Mid-Mar 2027)

### Epic 3: Job Ad Scanner & Matching Engine

### `CV-5` — Boundary-Aware Keyword & ATS Alias Matching Engine (Backend + Tests)
- **Branch:** `feat/cv-5-matching-engine`
- **Size:** M (6–8 hrs)
- **User Story:** As a candidate, I want an accurate, safe rule-based skill matcher and explainable project ranker so that pasting a job ad surfaces exact skill matches and relevant projects with zero false positives across our boundary-sensitive test suite.
- **Acceptance Criteria:**
  - **Given** user-defined aliases containing regex metacharacters (e.g., `C++`, `C#`, `.NET`, `Node.js`, `CI/CD`), **When** the matcher compiles patterns, **Then** all tokens are safely escaped without throwing or misfiring.
  - **Given** a job ad containing tricky/ambiguous tokens (`C` vs `C++`, `Java` vs `JavaScript`, `.NET`, `Go` explicit language/case rule vs ordinary verb, `React` vs `React Native`, `Node` vs `Node.js`, `SQL` vs `SQL Server`, `NODEJS`, `Postgres`), **When** `POST /api/match` runs, **Then** all boundary-sensitive test cases pass with `0%` false positives and canonical skill names remain unchanged.
  - **Given** a user attempts to add an alias matching another skill's canonical name (or vice versa), **When** collision detection runs, **Then** the conflict is rejected clearly (`409`).
  - **Given** multiple projects tagged with different skills, **When** `POST /api/match` runs, **Then** projects are returned ranked by matched skill overlap with deterministic tie-breaking and an explainable `matchedSkills[]` list per project.
  - **Given** a large job ad and a full skills inventory, **When** the matching unit test executes, **Then** `matchJobAd()` completes in `< 50ms`.

### `CV-6` — Job Ad Scanner UI, Temporary Tailoring Session State & Explainable Project Ranking
- **Branch:** `feat/cv-6-job-scanner-ui`
- **Size:** M (6–8 hrs)
- **User Story:** As a candidate, I want job-ad tailoring adjustments to stay in a temporary session by default—with matched skill badges on ranked projects and explicit Reset / Save-to-Master actions—so I can tailor fast without corrupting my Master CV.
- **Acceptance Criteria:**
  - **Given** I paste a job ad and click **Scan Job Ad**, **When** results return, **Then** matched skills are highlighted (showing which alias triggered the match, if any) and ranked projects display **matched skill badges** explaining their rank.
  - **Given** I toggle skill visibility, active ATS alias, experience variant, or apply recommended project order during a scan, **When** the preview updates, **Then** changes live in **temporary frontend session state** without mutating the Master CV in PostgreSQL.
  - **Given** I have active tailoring overrides, **When** I click **"Reset to Master CV"**, **Then** all temporary overrides clear and the preview reverts cleanly to the saved Master CV.
  - **Given** I want to keep my adjustments permanently, **When** I click **"Save Changes to Master CV"**, **Then** the intentional updates persist to PostgreSQL.

---

### Epic 4: A4 Preview, Print-to-PDF, E2E, CI & Product Validation

### `CV-7` — 1-Page A4 Live Preview, Click-to-Edit, Section Reordering & Light/Dark Mode
- **Branch:** `feat/cv-7-a4-preview-reorder-theme`
- **Size:** L (9–12 hrs)
- **User Story:** As a candidate, I want an accurate live 1-page A4 preview with click-to-edit sections, persistent section reordering, an accurate printable-area overflow indicator, Normal/Compact spacing, and Light/Dark mode so that my CV always looks polished.
- **Acceptance Criteria:**
  - **Given** I view the CV preview, **When** it renders, **Then** it displays a fixed A4 preview surface with centered uppercase name, pipe-separated (`|`) contact line, blue uppercase section headers, bulleted experience tasks (`break-inside: avoid` on experience/project blocks), and bold uppercase skill categories with middle-dot (`·`) alphabetically sorted skills.
  - **Given** I click any section on the A4 preview, **When** clicked, **Then** the editor focuses/opens that exact section.
  - **Given** I click **Move Up / Move Down** controls to reorder sections, **When** I reload the page, **Then** the new section order persists from PostgreSQL.
  - **Given** content exceeds the **inner printable content box** of 1 A4 page, **When** measured live, **Then** the fit indicator switches to a warning state; toggling **Compact** spacing reduces vertical spacing and re-evaluates fit immediately.
  - **Given** my OS or toggle is set to Dark Mode, **When** the UI updates, **Then** app chrome uses dark surfaces while the A4 paper sheet remains pure white.

### `CV-8` — Distraction-Free 1-Page View & Clean Print-to-PDF Export
- **Branch:** `feat/cv-8-print-pdf-export`
- **Size:** S (3–5 hrs)
- **User Story:** As a candidate, I want a distraction-free 1-Page View and reliable Chromium-verified print-to-PDF export with clear print-dialog guidance so I can submit a recruiter-ready PDF immediately.
- **Acceptance Criteria:**
  - **Given** I toggle **1-Page View**, **When** active, **Then** all editor sidebars/toolbars hide and the A4 sheet centers cleanly for proofreading.
  - **Given** I click **Export PDF**, **When** the export runs, **Then** the app awaits `document.fonts.ready` before invoking `window.print()`, applies `@media print` + `@page { size: A4; margin: 0 }` + `break-inside: avoid`, and displays a concise recommended print-settings tip in the UI (e.g., Margins: None, disable browser Headers & Footers).
  - **Given** the exported PDF is verified in Chromium, **When** the fit indicator is green, **Then** only the A4 CV sheet renders cleanly on 1 page with no editor chrome.

### `CV-9` — Playwright E2E Suite, Full CI Pipeline & Release Polish
- **Branch:** `feat/cv-9-e2e-ci-polish`
- **Size:** M (6–8 hrs)
- **User Story:** As a DevOps-minded engineer, I want automated Playwright E2E, negative, and regression tests running against a live containerized stack in GitHub Actions so that regressions are caught before every merge.
- **Acceptance Criteria:**
  - **Given** a PR is opened or updated on `main`, **When** GitHub Actions runs, **Then** it executes typecheck, unit tests, Postgres integration tests (including negative & regression tests), and Playwright E2E tests (covering Master CV edit, job ad scan with tailoring session reset/save, variant switch, Move Up/Down section reorder, and Chromium PDF print layout check).
  - **Given** a clean checkout, **When** someone follows `README.md` and `docs/RUNBOOK.md`, **Then** the entire stack boots, seeds, and passes all test suites without manual fixes.

### `CV-10` — Product Validation, Real-User Usability Testing & Portfolio Case Study (v1.0 Closeout)
- **Branch:** `feat/cv-10-usability-validation`
- **Size:** S (4–6 hrs)
- **Timing:** Run as soon as `CV-6` (Job Ad Scanner) and `CV-8` (Print-to-PDF Export) are live on staging, and finalize as the v1.0 release closeout.
- **User Story:** As a Product Manager / Full-Stack Developer, I want to run lightweight usability tests with 3–5 real students/job seekers pasting a real job ad and exporting a 1-page CV, ship 1–2 evidence-backed improvements, and publish a concise Portfolio Case Study so that v1.0 is validated and interview-ready.
- **Acceptance Criteria:**
  - **Given** `CV-6` and `CV-8` are deployed on staging, **When** 3–5 fellow students or job seekers complete the end-to-end flow (paste a real job ad → tailor skills/projects/variants → export a 1-page PDF), **Then** each session's actual time-to-tailor, completion outcome, **matching errors**, **whether the exported PDF met expectations**, and observed friction points are recorded in `docs/USER_FEEDBACK.md`.
  - **Given** the completed sessions in `docs/USER_FEEDBACK.md`, **When** results are synthesized, **Then** the document compares actual median/average time-to-tailor against the `< 2 minutes` North Star target and ranks the top friction points observed.
  - **Given** the top observed friction points, **When** prioritized for v1.0 polish, **Then** at least 1–2 concrete product/UX improvements are implemented, verified (with regression tests where applicable), and documented in `docs/USER_FEEDBACK.md` with before/after rationale.
  - **Given** v1.0 validation is complete, **When** closing out `CV-10`, **Then** a concise **Portfolio Case Study** (synthesized from `DECISIONS.md`, `ARCHITECTURE.md`, `LEARNING_LOG.md`, and `USER_FEEDBACK.md`) is published in `README.md` (or `docs/CASE_STUDY.md`).

---

## Deferred (Post-v1.0 / v1.1+)
The following items are intentionally deferred so they never block the v1.0 release:
- **Controlled Production Incident Simulations (1–2 drills):** e.g., DB unreachable / broken `DATABASE_URL` and failed migration / CI regression, documented in `LEARNING_LOG.md`.
- **Multi-Page / 2-Page CV Support:** Optional 2-page layout for senior profiles.
- **Multi-User Auth & Cross-Profile Integrity:** Email/OAuth authentication, ownership middleware, and cross-profile FK enforcement.
- **Drag-and-Drop Section Reordering:** Optional UX enhancement over Move Up / Move Down.
- **PDF/DOCX Resume Import, LLM Bullet Rewriting & Persisted Application Snapshots.**
