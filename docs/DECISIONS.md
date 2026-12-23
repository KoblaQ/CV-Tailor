# CV-Tailor — Architecture Decision Records (`DECISIONS.md`)

Short, practical ADRs documenting *why* we chose each approach and the trade-offs involved.

---

## ADR-001: PostgreSQL over MongoDB
- **Status:** Accepted
- **Context:** CV-Tailor models structured, interconnected entities: skills with aliases, experiences with multiple role variants, and a many-to-many relationship between projects and skills (`project_skills`). We also need strict uniqueness guarantees (no duplicate skills/aliases, only one active variant per experience).
- **Decision:** Use **PostgreSQL 16** with normalized tables, foreign keys, join tables, and versioned SQL migrations.
- **Trade-offs & Consequences:**
  - (+) Database-enforced referential integrity (`ON DELETE CASCADE`), case-insensitive uniqueness indexes, and transactional variant switching (`BEGIN ... COMMIT`).
  - (+) Easy to query and rank projects by matched skill IDs using SQL joins.
  - (-) Requires writing and maintaining SQL migrations when the schema evolves (a valuable production habit to demonstrate).
- **Alternatives Considered:** MongoDB (faster initial prototyping for nested documents, but weaker cross-collection integrity for `project_skills` and duplicate alias prevention).

---

## ADR-002: Rule-Based Boundary-Aware Matching Before LLM API
- **Status:** Accepted
- **Context:** Users paste job ads to identify matching skills and rank relevant projects. Calling an LLM on every paste introduces latency, API costs, non-deterministic output, and risk of hallucinating skills the candidate does not have.
- **Decision:** Build a **deterministic, boundary-aware keyword & alias matching engine** for v1.0 using each skill's canonical name plus its `skill_aliases` table, targeting **0% false positives across our defined boundary-sensitive test suite**.
- **Trade-offs & Consequences:**
  - (+) Instant (< 50ms), $0 runtime cost, 100% deterministic, and trivially unit-testable for tricky tokens (`Java` vs `JavaScript`, `C` vs `C++` vs `C#`, `.NET`, `Node.js` vs `NODEJS`, `React` vs `React Native`, `SQL` vs `SQL Server`).
  - (+) Never fabricates skills or overwrites canonical skill names.
  - (-) Does not infer semantic synonyms unless added as an alias (e.g., `K8s` must be registered as an alias of `Kubernetes`).
  - (-) Ambiguous ordinary words like `Go` (verb vs. Go language) require explicit handling rules (e.g., case-sensitive / alias matching such as `Golang`) and are documented as a known limitation of deterministic keyword matching rather than claiming 0% false positives on every arbitrary real-world job ad.
- **Alternatives Considered:** LLM-only extraction (deferred to v1.1+ as an optional bullet-polishing enhancement on top of the deterministic core).

---

## ADR-003: CSS `@media print` with `@page { margin: 0 }` over Puppeteer
- **Status:** Accepted
- **Context:** Candidates need a clean 1-page A4 PDF with minimal browser chrome and predictable layout.
- **Decision:** Render the A4 sheet directly in the browser and export via `window.print()` with `@media print` and `@page { size: A4; margin: 0; }`, moving visual padding inside the A4 container element, awaiting `document.fonts.ready`, applying `break-inside: avoid` to experience/project blocks, and verifying PDF output in Chromium.
- **Trade-offs & Consequences:**
  - (+) Zero server-side Chromium memory overhead (~300–500MB saved per container), instant export, and a single shared HTML/CSS layout tree between preview and print.
  - (+) Simpler Docker image and faster CI builds.
  - (-) Browser print-dialog caveats: browser-injected headers/footers cannot be reliably disabled through CSS alone in every browser (especially outside Chromium), and font rendering or print scaling can differ slightly across browsers/OSes. Mitigated via Chromium verification in Playwright and a concise recommended print-settings tip in the UI.
- **Alternatives Considered:** Server-side Puppeteer/Playwright PDF generation (heavier infra, duplicate HTML/CSS maintenance) or React-PDF (requires maintaining a separate layout tree from the interactive HTML preview).

---

## ADR-004: Docker Compose + GitHub Actions CI + Jira (Tickets) / GitHub (Code) from Sprint 1
- **Status:** Accepted
- **Context:** Many portfolio projects bolt on Docker and CI at the very end, hiding environment drift and broken migrations. At the same time, hands-on Jira practice is an explicit career goal for Product Owner / Scrum roles, while duplicating tickets across Jira and GitHub Issues (or maintaining Discord webhooks) adds pointless admin overhead.
- **Decision:** Set up Docker Compose (Postgres + Server + Client) and GitHub Actions CI in **Ticket `CV-1`**. Use **Jira** as the single source of truth for tickets and sprints, and **GitHub** strictly for code, branches, PRs, code reviews, and CI (linked via GitHub for Jira; no duplicate GitHub Issues and no Discord webhooks).
- **Trade-offs & Consequences:**
  - (+) Every PR is verified in a clean environment from day one ("works on my machine" eliminated).
  - (+) Builds real Jira Scrum/PO fluency alongside GitHub PR/CI workflows without duplicating ticket maintenance.
  - (-) Adds ~1–2 days of upfront setup before the first UI screen appears.
- **Alternatives Considered:** Local-only Postgres + manual `npm run dev` until MVP completion (faster Day 1, high risk of integration pain later); GitHub Issues only (skips Jira practice); Discord webhooks (dropped to reduce admin overhead).

---

## ADR-005: Explicit v1.0 Scope Cuts — Deferring LLM Rewriting, PDF/DOCX Import, and Multi-User Auth to v1.1+
- **Status:** Accepted
- **Context:** CV-Tailor is built on a flexible solo cadence (~15 hrs/week, targeting weekly deliverables rather than rigid fixed dates) while actively applying for jobs. Three commonly requested resume-builder features—LLM bullet rewriting, automated PDF/DOCX resume import, and multi-user authentication (OAuth/sessions)—each carry high complexity, unpredictable edge cases, or non-deterministic behavior.
- **Decision:** Explicitly defer **LLM bullet rewriting**, **PDF/DOCX resume import**, and **multi-user authentication** to **v1.1+** so v1.0 ships on time with 100% deterministic matching, strict data integrity, and verifiable 1-page A4 PDF output.
- **Rationale per Deferred Feature:**
  1. **LLM Bullet Rewriting:** Adds API latency, runtime cost, prompt-engineering drift, and hallucination risk (fabricating skills or metrics a candidate does not have). Shipping a deterministic, boundary-aware matching core (`ADR-002`) first ensures zero false positives and 100% repeatable automated QA tests; an optional LLM polish pass can layer cleanly on top in v1.1+.
  2. **PDF/DOCX Resume Import:** Parsing arbitrary real-world resume layouts (multi-column tables, text boxes, inconsistent date formats) is notoriously brittle and could easily consume 1–2 full sprints while still producing noisy data that breaks user trust. Structured Master CV entry + a realistic seed script delivers immediate value without parser debt.
  3. **Multi-User Auth & OAuth:** Adds login flows, session/token security, password/OAuth config, and tenant-isolation test overhead before core product value is validated. v1.0 runs as a single-user workspace while keeping the PostgreSQL schema forward-compatible so `user_id` scoping can be introduced cleanly in v1.1+.
- **Trade-offs & Consequences:**
  - (+) Protects the late-January staging milestone and keeps the critical path (Postgres migrations, matching engine, 1-page PDF export, Playwright E2E, and real-user usability testing) lean and shippable.
  - (+) Guarantees deterministic behavior across unit, integration, and E2E test suites.
  - (-) First-time users must populate or edit the seeded Master CV manually instead of uploading an existing PDF, and v1.0 staging is single-workspace until v1.1+ auth lands.
- **Alternatives Considered:** Building all three into v1.0 (rejected—high risk of missing the hiring-window deadline and shipping an unpolished prototype with flaky matching/parsing).

---

## ADR-006: Frontend Tailoring Session State vs. Database Application Snapshots
- **Status:** Accepted
- **Context:** When a candidate pastes a job ad and toggles skill visibility, switches an experience variant, selects an ATS alias, or reorders projects, mutating the Master CV in PostgreSQL directly would overwrite their clean defaults for future applications. However, introducing a full `tailored_applications` snapshot schema and CRUD API in v1.0 would expand scope and delay release.
- **Decision:** Keep job-specific tailoring overrides (skill visibility, project order, active experience variant, active ATS alias) in **temporary frontend React state** overlaid on the Master CV, paired with a **"Reset to Master CV"** button and an explicit **"Save Changes to Master CV"** action.
- **Trade-offs & Consequences:**
  - (+) Protects the Master CV as a clean single source of truth without adding database tables, migrations, or extra endpoints in v1.0.
  - (+) Fast, instant UX during the `< 2 minute` tailoring workflow.
  - (-) Refreshing the browser discards unsaved tailoring overrides (acceptable for v1.0; persisted application snapshots remain a v1.1+ enhancement).
- **Alternatives Considered:** Mutating the Master CV live on every scan (rejected—corrupts baseline CV across applications); adding a PostgreSQL `applications` snapshot table in v1.0 (deferred to v1.1+ to protect time-to-ship).
