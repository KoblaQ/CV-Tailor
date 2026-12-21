# CV-Tailor — QA & Testing Plan (`TESTING.md`)

## 1. 3-Layer Test Strategy

| Layer | Tooling | Scope | Runs In |
|---|---|---|---|
| **1. Unit Tests** | Node built-in `node:test` + `assert` | Boundary-aware skill matcher, alias normalization, project ranker, date validation, Zod schemas | Local & CI (fast, < 2s) |
| **2. Integration Tests** | `node:test` + `supertest` (or `fetch`) against real Postgres test DB | REST API routes, SQL migrations, uniqueness constraints (`409`), transactional variant switching, `/api/health` | Local & CI (Docker Postgres service) |
| **3. End-to-End (E2E)** | Playwright (Chromium) | Full user journeys: Master CV edit, job ad scan, variant switch, drag-and-drop reorder, 1-page fit indicator, print-to-PDF check | Local & CI (full stack) |

---

## 2. Key User Flows to Verify
1. **Master CV CRUD:** Edit contact header, add a skill with aliases, toggle visibility, reload page, confirm persistence.
2. **Experience & Variants:** Add an experience with "Present" checked, create `dev` and `pm` variants, edit bullets in `pm`, switch between `dev` and `pm`, confirm preview updates immediately and persists.
3. **Job Ad Scan & Tailoring:** Paste a job ad → verify matched skills highlight (including alias matches), toggle a hidden matched skill to visible, apply recommended project ranking, confirm preview reflects updates.
4. **Preview Layout & Reordering:** Click a section on the A4 preview to jump to its editor; drag-and-drop sections to reorder; reload and verify order persists.
5. **1-Page Fit & Print Export:** Trigger overflow with extra bullets → verify fit indicator warns → toggle Compact mode → enter 1-Page View → verify `@media print` hides editor chrome and preserves pure white A4 layout.

---

## 3. Critical Edge Cases Matrix

| Category | Test Case | Expected Behavior |
|---|---|---|
| **Token Boundaries** | Job ad contains `"JavaScript"` only; profile has `Java` and `JavaScript` | Matches `JavaScript` only; **never** matches `Java`. |
| **Special Characters** | Skills like `C`, `C++`, `C#`, `.NET`, `Node.js`, `CI/CD` | Boundary matcher handles punctuation tokens cleanly without regex crashes or partial false matches. |
| **ATS Aliases** | Job ad contains `"NODEJS"` and `"Postgres"`; profile has `Node.js` (alias `NODEJS`) and `PostgreSQL` (alias `Postgres`) | Matches canonical `Node.js` and `PostgreSQL`; canonical names remain untouched; optional `active_alias_id` displays alias wording without duplicates and falls back to `skills.name` if the alias is deleted. |
| **Safe URLs** | User submits `javascript:alert(1)` or `data:text/html,...` in LinkedIn, GitHub, or project URL | Zod validation rejects with HTTP `400`; only `http://` and `https://` URLs are accepted. |
| **Duplicate Prevention** | User adds `"node.js"` when `"Node.js"` exists, or adds alias `"Postgres"` to another skill | API returns HTTP `409 Conflict`; DB rejects duplicate via case-insensitive unique index. |
| **Date Validation** | End date earlier than Start date; or `is_present = true` with end date provided | Zod + DB constraints reject invalid ranges; toggling `Present` clears/disables end date pickers. |
| **Variant Integrity** | Switching active variant or trying to delete the only remaining variant | Active switch is atomic (exactly one `is_active = true`); deleting the last variant is blocked (`400`). |
| **1-Page A4 Overflow** | Content height exceeds 297mm (1 A4 page) | Live fit indicator turns warning/red; Compact spacing toggle re-measures height immediately. |
| **Empty States** | Fresh profile with 0 experiences, 0 projects, or 0 visible skills; empty job ad scan | UI renders clean empty states without crashing; empty sections are omitted cleanly from A4 preview. |
| **Dark Mode Paper** | OS/app Dark Mode enabled | App chrome switches to dark theme; A4 preview paper remains white (`#ffffff`) with dark ink. |

---

## 4. CI Quality Gates
Every Pull Request to `main` must pass:
1. `tsc --noEmit` (strict TypeScript check across `/shared`, `/server`, `/client`).
2. Unit tests (`server` + `shared`).
3. Integration tests against a fresh PostgreSQL container (migrations + seed idempotency + API tests).
4. Playwright E2E suite against the built app.
