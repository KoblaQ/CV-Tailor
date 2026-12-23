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
- **Decision:** Build a **deterministic, boundary-aware keyword & alias matching engine** for v1.0 using each skill's canonical name plus its `skill_aliases` table.
- **Trade-offs & Consequences:**
  - (+) Instant (< 10ms), $0 runtime cost, 100% deterministic, and trivially unit-testable for tricky tokens (`Java` vs `JavaScript`, `C` vs `C++` vs `C#`, `.NET`, `Node.js` vs `NODEJS`).
  - (+) Never fabricates skills or overwrites canonical skill names.
  - (-) Does not infer semantic synonyms unless added as an alias (e.g., `K8s` must be registered as an alias of `Kubernetes`).
- **Alternatives Considered:** LLM-only extraction (deferred to v1.1+ as an optional bullet-polishing enhancement on top of the deterministic core).

---

## ADR-003: CSS `@media print` with `@page { margin: 0 }` over Puppeteer
- **Status:** Accepted
- **Context:** Candidates need a pixel-accurate 1-page A4 PDF with no browser-injected date, title, or URL headers/footers.
- **Decision:** Render the A4 sheet directly in the browser and export via `window.print()` with `@media print` and `@page { size: A4; margin: 0; }`, moving visual padding inside the A4 container element.
- **Trade-offs & Consequences:**
  - (+) Zero server-side Chromium memory overhead (~300–500MB saved per container), instant export, and guaranteed 1:1 fidelity between the live preview and the exported PDF.
  - (+) Simpler Docker image and faster CI builds.
  - (-) Relies on the user's browser print dialog ("Save as PDF"), with minor font-rendering differences across OSes (mitigated by clean web/system font stacks and Playwright Chromium print verification).
- **Alternatives Considered:** Server-side Puppeteer/Playwright PDF generation (heavier infra, duplicate HTML/CSS maintenance) or React-PDF (requires maintaining a separate layout tree from the interactive HTML preview).

---

## ADR-004: Docker Compose + GitHub Actions CI from Sprint 1 (Discord Webhooks Optional)
- **Status:** Accepted
- **Context:** Many portfolio projects bolt on Docker and CI at the very end, hiding environment drift and broken migrations until submission week.
- **Decision:** Set up Docker Compose (Postgres + Server + Client) and GitHub Actions CI in **Ticket `CV-1`** before building product features. Treat Discord PR/CI webhook notifications as an **optional stretch enhancement** so alerting polish never delays core CI or staging milestones.
- **Trade-offs & Consequences:**
  - (+) Every PR is verified in a clean environment from day one ("works on my machine" eliminated).
  - (+) Mirrors real production DevOps practices: health checks, repeatable migrations, and automated test gates.
  - (-) Adds ~1–2 days of upfront setup before the first UI screen appears.
- **Alternatives Considered:** Local-only Postgres + manual `npm run dev` until MVP completion (faster Day 1, high risk of integration pain later).

---

## ADR-005: Explicit v1.0 Scope Cuts — Deferring LLM Rewriting, PDF/DOCX Import, and Multi-User Auth to v1.1+
- **Status:** Accepted
- **Context:** CV-Tailor is built on a focused solo cadence (~10–12.5 hrs/week) targeting a live staging URL in late January for the Jan–Feb hiring window. Three commonly requested resume-builder features—LLM bullet rewriting, automated PDF/DOCX resume import, and multi-user authentication (OAuth/sessions)—each carry high complexity, unpredictable edge cases, or non-deterministic behavior.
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
