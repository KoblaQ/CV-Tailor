# CV-Tailor — Engineering & Repository Guide

CV-Tailor is a full-stack job-tailored CV builder built around a single structured Master CV, deterministic skill/alias matching, role-specific experience variants, and clean 1-page A4 print-to-PDF export.

## Tech Stack & Workspace Layout
- **Frontend (`/client`):** React, TypeScript, Vite, Tailwind CSS v4
- **Backend (`/server`):** Node.js, Express, TypeScript, Zod, `helmet`
- **Shared Contracts (`/shared`):** Zod schemas and inferred TypeScript types shared across client and server
- **Database:** PostgreSQL 16 (normalized relational schema, join tables, versioned SQL migrations, repeatable seed script)
- **DevOps & QA:** Docker + Docker Compose, GitHub Actions CI/CD, Node unit & Postgres integration tests (`node:test`), Playwright E2E (`/e2e`)

## Documentation First
Before proposing or implementing architectural, schema, or UX changes, review the project documentation in `/docs`:
- `docs/PRODUCT.md` — Product scope, v1.0 requirements, and guardrails
- `docs/ARCHITECTURE.md` — Folder structure, PostgreSQL schema, and REST API contracts
- `docs/BACKLOG.md` — Definition of Done, Epics, and tickets (`CV-1`..`CV-10`, plus `CV-4B`)
- `docs/DECISIONS.md` — Architecture Decision Records (`ADR-001`..`ADR-006`)
- `docs/TESTING.md` — 3-layer testing strategy and edge cases
- `docs/RUNBOOK.md` — Environment setup, operations, and troubleshooting

## Coding & Data Integrity Standards
1. **Strict TypeScript:** All packages (`/shared`, `/server`, `/client`) must pass `tsc --noEmit` with strict mode enabled. Avoid `any`.
2. **Single Responsibility Principle (SRP) & Modularity:** Keep React components, custom hooks, and backend service functions cohesive and focused on clear responsibility boundaries. Judge decomposition by cohesion, readability, complexity, testability, and maintainability rather than arbitrary line-count rules; avoid creating extra hooks or abstractions without clear value.
3. **Strict Layered Architecture (SoC):** Enforce `routes → services → db` on the backend. Route handlers must stay thin (validate input, call a service, return response) with zero raw `pool.query` calls inside `routes/`. Use one centralized Express error-handling middleware rather than duplicating Zod/error handlers per router.
4. **DRY & Single Source of Truth:** Keep all shared types, Zod schemas, and validation helpers in `/shared` so client and server never duplicate or drift.
5. **Frontend Styling & Error-Handling Consistency:** Use Tailwind CSS v4 utility classes consistently across the UI (avoid mixing inline `style={{ ... }}` objects with custom CSS classes; keep custom CSS isolated to `@media print` / `@page`). Ensure all async frontend API mutations handle errors cleanly and surface them to the user rather than failing silently.
6. **Shared Validation & Security:** Validate all API inputs and outputs with shared Zod schemas. Apply `helmet` security headers, enforce protocol-safe URL validation (`http://` and `https://` only; reject `javascript:` and `data:`), and never commit `.env` files or secrets.
7. **Database Hygiene:** All schema changes must be delivered as forward-only, versioned SQL migrations tracked in `schema_migrations`. Keep seed scripts idempotent. Use parameterized SQL queries exclusively.
8. **Canonical Data Protection:** Job-ad matching must remain deterministic and never overwrite canonical `skills.name` values or create duplicate skills/aliases.
9. **Testing:** Every feature or bug fix must include corresponding unit, Postgres integration, or Playwright E2E coverage as defined in `docs/TESTING.md`.

## Git & Pull Request Workflow
- **Branching:** One ticket per feature branch following `feat/cv-<n>-<short-slug>` (or `fix/...`, `docs/...`). Never commit directly to `main`.
- **Commits:** Use [Conventional Commits](https://www.conventionalcommits.org/) (`feat:`, `fix:`, `docs:`, `test:`, `chore:`, `refactor:`).
- **Pull Requests:** Complete `.github/pull_request_template.md`, ensure all CI checks pass, and verify all Acceptance Criteria and Definition of Done items in `docs/BACKLOG.md` before merging.

## AI Mentor & Learning Rules
- **Attempt Before Assistance:** Before asking the AI to solve a problem, explain what was expected, what actually happened, what was investigated, and a working hypothesis.
- **No Blind Approval & Evidence-Based Reviews:** Always review actual diffs, tests, error handling, security, and architecture; every finding must state the specific problem, impact, how to verify/reproduce it, and a suggested fix direction.
- **Lightweight Investigations:** Write a brief 5–10 bullet design note on the GitHub Issue before large tickets (`CV-2`, `CV-5`, `CV-7`) only—no ceremonial investigation docs for routine tasks.
- **Independent Exercises & Technical Defence:** Periodically complete small ticket-relevant pieces solo, and run a brief unassisted Technical Defence after major milestones (`CV-2`, `CV-4`, `CV-5`, `CV-8`) covering data flow, alternatives, and limitations.
- **Challenge Unnecessary Complexity:** Push back on over-engineered abstractions or extra tooling when a simpler solution fits v1.0 cleanly.
- **Human Peer Review & Honest Reporting:** Seek at least 1–2 human peer PR reviews to complement AI review, and accurately distinguish independent, guided, and AI-assisted work in `docs/LEARNING_LOG.md` and portfolio write-ups.
