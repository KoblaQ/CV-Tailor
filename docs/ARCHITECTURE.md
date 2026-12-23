# CV-Tailor — System Architecture (`ARCHITECTURE.md`)

## 1. High-Level Overview
CV-Tailor is a full-stack TypeScript monorepo running inside Docker Compose:
- **Frontend (`/client`):** React + TypeScript + Vite + Tailwind CSS v4. Renders the split editor + live A4 preview, manages temporary job-tailoring session state, handles section reordering (Move Up / Move Down), live 1-page overflow detection, and CSS print-to-PDF.
- **Backend (`/server`):** Node.js + Express + TypeScript + `pg` (node-postgres). Exposes a versioned REST API with `helmet`, `100kb` JSON body limits, per-request IDs (`crypto.randomUUID()`) + lightweight structured JSON request logging, centralized Postgres error mapping, SQL migrations, and the deterministic matching engine (organized into pure, testable functions/modules: `normalize`, `matcher`, `ranker` without unnecessary class abstractions).
- **Shared Contracts (`/shared`):** Zod schemas and inferred TypeScript types shared by both `/client` and `/server` so API request/response contracts never drift.
- **Database:** PostgreSQL 16 with normalized relational tables, foreign keys, join tables, and versioned SQL migrations.

```
[ React + Vite + Tailwind v4 (/client) ]
                  │  HTTP / JSON (validated via /shared Zod)
                  ▼
[ Node.js + Express + TypeScript (/server) ]
                  │  Parameterized SQL (pg)
                  ▼
[ PostgreSQL 16 (Docker volume + SQL migrations) ]
```

---

## 2. Folder Structure
```text
CV-Tailor/
├── .github/
│   ├── workflows/
│   │   └── ci.yml                 # Typecheck, unit, Postgres integration, Playwright E2E
│   └── pull_request_template.md
├── client/                        # React + TypeScript + Vite + Tailwind CSS v4
│   ├── src/
│   │   ├── components/            # Editor panels, Variants drawer, A4Preview, FitIndicator
│   │   ├── hooks/                 # API hooks, print/fit measurement, theme
│   │   ├── styles/                # Tailwind v4 + @media print rules
│   │   └── main.tsx
│   └── Dockerfile
├── server/                        # Node.js + Express + TypeScript
│   ├── src/
│   │   ├── db/
│   │   │   ├── migrations/        # 001_initial_schema.sql, ...
│   │   │   ├── migrate.ts         # Versioned migration runner
│   │   │   ├── seed.ts            # Idempotent sample Master CV seeder
│   │   │   └── pool.ts            # pg Pool setup
│   │   ├── routes/                # Express route modules
│   │   ├── services/              # Matching engine, project ranker, CRUD services
│   │   ├── middleware/            # Zod validator, centralized error handler
│   │   └── index.ts
│   ├── tests/                     # Unit & Postgres integration tests (node:test)
│   └── Dockerfile
├── shared/                        # Shared Zod schemas & TypeScript types
│   └── src/
│       └── schemas/
├── e2e/                           # Playwright E2E test suite
├── docs/                          # PRD, Backlog, Architecture, ADRs, Testing, Runbook, Retros, Learning Log
├── docker-compose.yml             # db, server, client services
├── .env.example
├── AGENTS.md
└── README.md
```

---

## 3. Relational PostgreSQL Schema

> **v1.1 Multi-User Readiness & Security Boundary:** In v1.0, `profiles` holds a single active Master CV row. Every top-level entity references `profile_id` so adding a `users` table + `profiles.user_id` FK in v1.1 requires minimal migration work. **Important:** `profile_id` is **not** an access-control mechanism—v1.1 multi-user auth will require enforcing ownership explicitly in authentication middleware and every scoped SQL query.

### Core Tables, Constraints & Indexes

1. **`schema_migrations`**
   - `version` `TEXT PRIMARY KEY` (e.g., `001_initial_schema`)
   - `applied_at` `TIMESTAMPTZ NOT NULL DEFAULT NOW()`
   - **Concurrency Guard:** `migrate.ts` acquires a PostgreSQL advisory lock (`SELECT pg_advisory_lock(...)`) around migration execution so concurrent container startups cannot race.

2. **`profiles`**
   - `id` `UUID PRIMARY KEY DEFAULT gen_random_uuid()`
   - `full_name` `TEXT NOT NULL`
   - `headline` `TEXT NOT NULL DEFAULT ''`
   - `email` `TEXT NOT NULL DEFAULT ''`
   - `phone` `TEXT NOT NULL DEFAULT ''`
   - `location` `TEXT NOT NULL DEFAULT ''`
   - `links` `JSONB NOT NULL DEFAULT '[]'` *(array of `{ label, url }` — validated to `http://` or `https://` only)*
   - `spacing_mode` `TEXT NOT NULL DEFAULT 'normal' CHECK (spacing_mode IN ('normal', 'compact'))`
   - `section_order` `TEXT[] NOT NULL DEFAULT ARRAY['profile','experience','projects','skills','education']`
   - `section_visibility` `JSONB NOT NULL DEFAULT '{}'` *(per-section visibility overrides)*
   - `updated_at` `TIMESTAMPTZ NOT NULL DEFAULT NOW()` *(updated reliably on profile writes via `SET updated_at = NOW()`)*

3. **`profile_summaries`** *(Optional `PROFILE` Summary Variants)*
   - `id` `UUID PRIMARY KEY DEFAULT gen_random_uuid()`
   - `profile_id` `UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE`
   - `label` `TEXT NOT NULL` *(e.g., `default`, `dev`, `pm`)*
   - `content` `TEXT NOT NULL`
   - `is_active` `BOOLEAN NOT NULL DEFAULT false`
   - **Indexes:**
     - `CREATE UNIQUE INDEX idx_profile_summaries_profile_label_lower ON profile_summaries(profile_id, LOWER(label));`
     - `CREATE UNIQUE INDEX idx_one_active_summary ON profile_summaries(profile_id) WHERE is_active = true;`
     - `CREATE INDEX idx_profile_summaries_profile_id ON profile_summaries(profile_id);`

4. **`skills`**
   - `id` `UUID PRIMARY KEY DEFAULT gen_random_uuid()`
   - `profile_id` `UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE`
   - `name` `TEXT NOT NULL` *(immutable canonical display name in editor, e.g., `Node.js`)*
   - `category` `TEXT NOT NULL` *(e.g., `Languages`, `Backend`, `DevOps`)*
   - `is_visible` `BOOLEAN NOT NULL DEFAULT true`
   - `active_alias_id` `UUID` *(optional ATS wording shown on CV instead of canonical `name`, without duplicating the skill)*
   - **Constraints & Indexes:**
     - `CREATE UNIQUE INDEX idx_skills_profile_name_lower ON skills(profile_id, LOWER(name));` — prevents duplicate canonical skills regardless of case.
     - `CREATE INDEX idx_skills_profile_id ON skills(profile_id);`
     - **Composite Ownership FK (added via `ALTER TABLE` after `skill_aliases`):**
       `FOREIGN KEY (id, active_alias_id) REFERENCES skill_aliases(skill_id, id) ON DELETE SET NULL (active_alias_id)` *(PostgreSQL 15+ column-specific `ON DELETE SET NULL` guarantees a skill can never reference another skill's alias while safely clearing `active_alias_id` if the alias is deleted).*

5. **`skill_aliases`**
   - `id` `UUID PRIMARY KEY DEFAULT gen_random_uuid()`
   - `profile_id` `UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE`
   - `skill_id` `UUID NOT NULL REFERENCES skills(id) ON DELETE CASCADE`
   - `alias` `TEXT NOT NULL` *(e.g., `NODEJS`, `Node`, `Postgres`)*
   - **Constraints & Indexes:**
     - `UNIQUE (skill_id, id)` *(supports the composite FK from `skills(id, active_alias_id)`)*
     - `CREATE UNIQUE INDEX idx_skill_aliases_profile_alias_lower ON skill_aliases(profile_id, LOWER(alias));` — prevents two skills in the same profile from claiming the same alias.
     - `CREATE INDEX idx_skill_aliases_skill_id ON skill_aliases(skill_id);`
     - `CREATE INDEX idx_skill_aliases_profile_id ON skill_aliases(profile_id);`

6. **`languages`** *(Rendered at the bottom of the `SKILLS` block)*
   - `id` `UUID PRIMARY KEY DEFAULT gen_random_uuid()`
   - `profile_id` `UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE`
   - `name` `TEXT NOT NULL` *(e.g., `English`, `Finnish`)*
   - `proficiency` `TEXT NOT NULL` *(e.g., `native`, `fluent`, `intermediate`)*
   - `is_visible` `BOOLEAN NOT NULL DEFAULT true`
   - `display_order` `INTEGER NOT NULL DEFAULT 0`
   - **Indexes:**
     - `CREATE UNIQUE INDEX idx_languages_profile_name_lower ON languages(profile_id, LOWER(name));`
     - `CREATE INDEX idx_languages_profile_id ON languages(profile_id);`

7. **`experiences`**
   - `id` `UUID PRIMARY KEY DEFAULT gen_random_uuid()`
   - `profile_id` `UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE`
   - `company` `TEXT NOT NULL`
   - `role_title` `TEXT NOT NULL`
   - `location` `TEXT NOT NULL DEFAULT ''`
   - `start_month` `SMALLINT NOT NULL CHECK (start_month BETWEEN 1 AND 12)`
   - `start_year` `SMALLINT NOT NULL CHECK (start_year BETWEEN 1970 AND 2100)`
   - `end_month` `SMALLINT CHECK (end_month BETWEEN 1 AND 12)`
   - `end_year` `SMALLINT CHECK (end_year BETWEEN 1970 AND 2100)`
   - `is_present` `BOOLEAN NOT NULL DEFAULT false`
   - `is_visible` `BOOLEAN NOT NULL DEFAULT true`
   - `display_order` `INTEGER NOT NULL DEFAULT 0`
   - **Constraints & Indexes:**
     - `CHECK ((is_present = true AND end_year IS NULL AND end_month IS NULL) OR (is_present = false AND end_year IS NOT NULL AND end_month IS NOT NULL AND (end_year > start_year OR (end_year = start_year AND end_month >= start_month))))`
     - `CREATE INDEX idx_experiences_profile_id ON experiences(profile_id);`

8. **`experience_versions`**
   - `id` `UUID PRIMARY KEY DEFAULT gen_random_uuid()`
   - `experience_id` `UUID NOT NULL REFERENCES experiences(id) ON DELETE CASCADE`
   - `label` `TEXT NOT NULL` *(e.g., `dev`, `pm`, `qa`)*
   - `bullets` `TEXT[] NOT NULL DEFAULT '{}'`
   - `is_active` `BOOLEAN NOT NULL DEFAULT false`
   - **Indexes & Concurrency:**
     - `CREATE UNIQUE INDEX idx_experience_versions_exp_label_lower ON experience_versions(experience_id, LOWER(label));`
     - `CREATE UNIQUE INDEX idx_one_active_version ON experience_versions(experience_id) WHERE is_active = true;` — guarantees at most one active variant per experience at the database level.
     - `CREATE INDEX idx_experience_versions_experience_id ON experience_versions(experience_id);`
     - **Row-Level Locking:** Switching active variants or deleting a variant executes inside a transaction that locks the parent row (`SELECT id FROM experiences WHERE id = $1 FOR UPDATE`) to prevent concurrent race conditions when swapping active flags or guarding against deleting the last remaining variant.

9. **`projects`**
   - `id` `UUID PRIMARY KEY DEFAULT gen_random_uuid()`
   - `profile_id` `UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE`
   - `name` `TEXT NOT NULL`
   - `description` `TEXT NOT NULL DEFAULT ''`
   - `url` `TEXT`
   - `repo_url` `TEXT`
   - `bullets` `TEXT[] NOT NULL DEFAULT '{}'`
   - `is_visible` `BOOLEAN NOT NULL DEFAULT true`
   - `display_order` `INTEGER NOT NULL DEFAULT 0`
   - **Index:** `CREATE INDEX idx_projects_profile_id ON projects(profile_id);`

10. **`project_skills`** *(Many-to-Many Join Table)*
   - `project_id` `UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE`
   - `skill_id` `UUID NOT NULL REFERENCES skills(id) ON DELETE CASCADE`
   - **Primary Key & Index:** `PRIMARY KEY (project_id, skill_id)`, `CREATE INDEX idx_project_skills_skill_id ON project_skills(skill_id);`
   - *(Cross-profile composite FKs are intentionally omitted in single-user v1.0 to keep the join table simple; v1.1 multi-user auth will enforce profile ownership.)*

11. **`education`**
   - `id` `UUID PRIMARY KEY DEFAULT gen_random_uuid()`
   - `profile_id` `UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE`
   - `institution` `TEXT NOT NULL`
   - `degree` `TEXT NOT NULL`
   - `start_year` `SMALLINT NOT NULL`
   - `end_year` `SMALLINT`
   - `is_visible` `BOOLEAN NOT NULL DEFAULT true`
   - `display_order` `INTEGER NOT NULL DEFAULT 0`
   - **Index:** `CREATE INDEX idx_education_profile_id ON education(profile_id);`

12. **`custom_sections`**
    - `id` `UUID PRIMARY KEY DEFAULT gen_random_uuid()`
    - `profile_id` `UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE`
    - `title` `TEXT NOT NULL`
    - `items` `TEXT[] NOT NULL DEFAULT '{}'`
    - `is_visible` `BOOLEAN NOT NULL DEFAULT true`
    - `display_order` `INTEGER NOT NULL DEFAULT 0`
    - **Index:** `CREATE INDEX idx_custom_sections_profile_id ON custom_sections(profile_id);`

### Key Design Trade-offs
- **Expression Unique Indexes (`CREATE UNIQUE INDEX ... LOWER(...)`):** PostgreSQL does not allow expressions inside inline table `UNIQUE (...)` constraints; dedicated expression unique indexes enforce case-insensitive uniqueness cleanly at the DB layer.
- **Partial Unique Indexes (`experience_versions.is_active`, `profile_summaries.is_active`):** Enforces "at most one active variant" in Postgres itself, eliminating race conditions instead of relying solely on app logic.
- **Composite `skills(id, active_alias_id)` FK (`ON DELETE SET NULL (active_alias_id)`):** Guarantees a skill can only activate one of its own aliases (never another skill's alias) without mutating canonical `skills.name`; deleting an active alias automatically resets `active_alias_id` to `NULL` (falling back to `skills.name`).
- **`TEXT[]` for `bullets`:** Bullets are always loaded and saved in order with their parent variant/project. Storing `TEXT[]` avoids N+1 joins while keeping SQL simple; if per-bullet analytics are ever needed, it can be normalized later.

---

## 4. Core REST API Endpoints & Backend Safeguards

All endpoints return JSON and enforce:
- **Security & Limits:** `helmet` security headers, `express.json({ limit: '100kb' })` payload limit, and Zod input validation (including protocol-safe `http://`/`https://` URL checks blocking `javascript:`/`data:` on profile links and project URLs, plus JSONB validation).
- **Consistent Error Mapping:** One centralized Express error-handling middleware maps Zod errors (`400`), missing resources (`404`), and PostgreSQL error codes (`23505 → 409`, `23503 → 400`, `22P02 → 400`) into a consistent JSON error payload.
- **Basic Observability:** Lightweight structured JSON request logging with a per-request ID (`crypto.randomUUID()`, returned via `X-Request-Id`).
- **Staging Access Protection:** Unauthenticated staging deployments use an env-gated guard (HTTP Basic Auth or Read-Only Demo Mode) and strictly fictional seed data so public visitors cannot deface or expose personal data.

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/api/health` | Liveness + Postgres `SELECT 1` readiness check (`200` ok / `503` degraded) |
| `GET` | `/api/cv` | Fetch complete hydrated Master CV (profile, summaries, skills+aliases, languages, experiences+versions, projects+skills, education, custom sections) |
| `PATCH` | `/api/profile` | Update header, links, `spacing_mode`, `section_order`, or `section_visibility` |
| `POST` | `/api/profile-summaries` / `PATCH` / `DELETE` | Manage `PROFILE` summary role variants (`dev`, `pm`, etc.) and active selection |
| `POST` | `/api/skills` | Create a canonical skill (with optional aliases); `409` on duplicate |
| `PATCH` | `/api/skills/:id` | Update canonical name, category, `is_visible`, or `active_alias_id` |
| `DELETE` | `/api/skills/:id` | Delete skill (cascades aliases & `project_skills`) |
| `POST` | `/api/skills/:id/aliases` | Add an ATS spelling alias to a skill (`409` on duplicate) |
| `DELETE` | `/api/skills/:id/aliases/:aliasId` | Remove an alias (automatically clears `active_alias_id` if active) |
| `POST` | `/api/languages` / `PATCH` / `DELETE` | CRUD for spoken languages rendered at bottom of `SKILLS` block |
| `POST` | `/api/experiences` | Create experience + initial default variant |
| `PATCH` | `/api/experiences/:id` | Update metadata, dates, `is_present`, `is_visible`, or `display_order` |
| `DELETE` | `/api/experiences/:id` | Delete experience and its versions |
| `POST` | `/api/experiences/:id/versions` | Add a new role variant (`dev`, `pm`, `qa`) |
| `PATCH` | `/api/experiences/:id/versions/:versionId` | Edit variant bullets or set `is_active: true` (atomically deactivates siblings in a transaction) |
| `DELETE` | `/api/experiences/:id/versions/:versionId` | Delete a non-last variant |
| `POST` | `/api/projects` | Create project with `skillIds[]` |
| `PATCH` | `/api/projects/:id` | Update project details, `skillIds[]`, `is_visible`, or `display_order` |
| `DELETE` | `/api/projects/:id` | Delete project |
| `POST` | `/api/education` / `PATCH` / `DELETE` | CRUD for education entries |
| `POST` | `/api/custom-sections` / `PATCH` / `DELETE` | CRUD for custom sections & visibility |
| `POST` | `/api/match` | Scan `{ jobDescription }` → returns matched skills (with matched alias info), unmatched skills, and ranked projects |
