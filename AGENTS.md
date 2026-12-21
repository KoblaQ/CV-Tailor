# CV-Tailor — Engineering & Repository Guide

CV-Tailor is a full-stack job-tailored CV builder built around a single structured Master CV, deterministic skill/alias matching, role-specific experience variants, and clean 1-page A4 print-to-PDF export.

## Tech Stack & Workspace Layout
- **Frontend (`/client`):** React, TypeScript, Vite, Tailwind CSS v4
- **Backend (`/server`):** Node.js, Express, TypeScript, Zod, `helmet`
- **Shared Contracts (`/shared`):** Zod schemas and inferred TypeScript types shared across client and server
- **Database:** PostgreSQL 16 (normalized relational schema, join tables, versioned SQL migrations, repeatable seed script)
- **DevOps & QA:** Docker + Docker Compose, GitHub Actions CI/CD, Node unit & Postgres integration tests (`node:test`), Playwright E2E (`/e2e`), Discord webhooks for CI/PR notifications

## Documentation First
Before proposing or implementing architectural, schema, or UX changes, review the project documentation in `/docs`:
- `docs/PRODUCT.md` — Product scope, v1.0 requirements, and guardrails
- `docs/ARCHITECTURE.md` — Folder structure, PostgreSQL schema, and REST API contracts
- `docs/BACKLOG.md` — Definition of Done, Epics, and tickets (`CV-1`..`CV-9`)
- `docs/DECISIONS.md` — Architecture Decision Records (ADRs)
- `docs/TESTING.md` — 3-layer testing strategy and edge cases
- `docs/RUNBOOK.md` — Environment setup, operations, and troubleshooting

## Coding & Data Integrity Standards
1. **Strict TypeScript:** All packages (`/shared`, `/server`, `/client`) must pass `tsc --noEmit` with strict mode enabled. Avoid `any`.
2. **Shared Validation & Security:** Validate all API inputs and outputs with shared Zod schemas. Apply `helmet` security headers, enforce protocol-safe URL validation (`http://` and `https://` only; reject `javascript:` and `data:`), and never commit `.env` files or secrets.
3. **Database Hygiene:** All schema changes must be delivered as forward-only, versioned SQL migrations tracked in `schema_migrations`. Keep seed scripts idempotent. Use parameterized SQL queries exclusively.
4. **Canonical Data Protection:** Job-ad matching must remain deterministic and never overwrite canonical `skills.name` values or create duplicate skills/aliases.
5. **Testing:** Every feature or bug fix must include corresponding unit, Postgres integration, or Playwright E2E coverage as defined in `docs/TESTING.md`.

## Git & Pull Request Workflow
- **Branching:** One ticket per feature branch following `feat/cv-<n>-<short-slug>` (or `fix/...`, `docs/...`). Never commit directly to `main`.
- **Commits:** Use [Conventional Commits](https://www.conventionalcommits.org/) (`feat:`, `fix:`, `docs:`, `test:`, `chore:`, `refactor:`).
- **Pull Requests:** Complete `.github/pull_request_template.md`, ensure all CI checks pass, and verify all Acceptance Criteria and Definition of Done items in `docs/BACKLOG.md` before merging.
