# CV-Tailor

A job-tailored CV builder where you maintain **one structured Master CV** and paste any job advertisement to match skills (with ATS spelling aliases), switch role-specific experience variants (`dev`, `pm`, `qa`), rank relevant projects automatically, and export a clean **1-page A4 PDF**.

## Tech Stack
- **Frontend (`/client`):** React, TypeScript, Vite, Tailwind CSS v4
- **Backend (`/server`):** Node.js, Express, TypeScript, Zod
- **Database:** PostgreSQL (relational schema, versioned migrations, repeatable seed script)
- **DevOps & QA:** Docker Compose, GitHub Actions CI, Node unit/integration tests, Playwright E2E

## Project Documentation (`/docs`)
| Document | Purpose |
|---|---|
| [Product Requirements (PRD)](./docs/PRODUCT.md) | Problem statement, personas, v1.0 scope, out-of-scope, metrics |
| [Product Backlog](./docs/BACKLOG.md) | Definition of Done, Phases, Epics, and tickets (`CV-1`..`CV-10`, `CV-4B`) |
| [System Architecture](./docs/ARCHITECTURE.md) | Folder structure, PostgreSQL schema, and REST API endpoints |
| [Architecture Decisions (ADRs)](./docs/DECISIONS.md) | Key technical trade-offs (`ADR-001`..`ADR-006`) |
| [QA & Testing Plan](./docs/TESTING.md) | 3-layer test strategy, user flows, and edge cases |
| [DevOps Runbook](./docs/RUNBOOK.md) | GitHub Projects setup, Docker commands, staging guard, troubleshooting |
| [Usability Validation](./docs/USER_FEEDBACK.md) | Real-user usability test protocol, metrics, and shipped fixes (`CV-10`) |
| [Sprint Retrospectives](./docs/RETROS.md) | Weekly 5-minute retro log |
| [Interview Learning Log](./docs/LEARNING_LOG.md) | STAR stories, contribution tags, and Technical Defence Q&A |

## Quick Start
*(Coming in Ticket `CV-1` — see [docs/RUNBOOK.md](./docs/RUNBOOK.md) for planned setup commands.)*
