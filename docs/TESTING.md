# CV-Tailor — QA & Testing Plan (`TESTING.md`)

## 1. 3-Layer Test Strategy

| Layer | Tooling | Scope | Runs In |
|---|---|---|---|
| **1. Unit Tests** | Node built-in `node:test` + `assert` | Boundary-aware skill matcher, alias normalization, project ranker, date validation, Zod schemas | Local & CI (fast, < 2s) |
| **2. Integration Tests** | `node:test` + `supertest` (or `fetch`) against real Postgres test DB | REST API routes, SQL migrations, uniqueness constraints (`409`), transactional variant switching, `/api/health` | Local & CI (Docker Postgres service) |
| **3. End-to-End (E2E)** | Playwright (Chromium) | Full user journeys: Master CV edit, job ad scan (temporary session + reset/save), variant switch, Move Up/Down section reorder, 1-page fit indicator, Chromium PDF print check | Local & CI (full stack) |

> **Practical QA Discipline (No Extra Tooling):** Alongside the 3 layers above, practice **negative testing** (invalid payloads, `400`/`409`/`413` responses, broken URLs), add a **regression test** whenever a real bug is discovered, assert `< 50ms` matcher latency in a unit test, and write structured bug reports (repro steps + expected vs. actual) on GitHub Issues—without introducing separate load-testing tools.

---

## 2. Key User Flows to Verify
1. **Master CV CRUD:** Edit contact header, add a skill with aliases, toggle visibility, reload page, confirm persistence.
2. **Experience & Variants:** Add an experience with "Present" checked, create `dev` and `pm` variants, edit bullets in `pm`, switch between `dev` and `pm`, confirm preview updates immediately and persists.
3. **Job Ad Scan & Tailoring Session:** Paste a job ad → verify matched skills highlight (including alias matches) and ranked projects display matched skill badges → toggle a hidden matched skill to visible and apply recommended project ranking in temporary session state → verify **Reset to Master CV** restores baseline and **Save Changes to Master CV** persists.
4. **Preview Layout & Reordering:** Click a section on the A4 preview to jump to its editor; use **Move Up / Move Down** controls to reorder sections; reload and verify order persists.
5. **1-Page Fit & Print Export:** Trigger overflow beyond the inner printable content box → verify fit indicator warns → toggle Compact mode → enter 1-Page View → verify `@media print` and Chromium PDF output hide editor chrome and preserve pure white A4 layout.

---

## 3. Critical Edge Cases Matrix

| Category | Test Case | Expected Behavior |
|---|---|---|
| **Token Boundaries** | Job ad contains `"JavaScript"` only; profile has `Java` and `JavaScript` | Matches `JavaScript` only; **never** matches `Java`. |
| **Special Characters & Regex Escaping** | User-defined skills/aliases like `C`, `C++`, `C#`, `.NET`, `Node.js`, `CI/CD` | All regex metacharacters are safely escaped; boundary matcher handles punctuation tokens cleanly without crashes or partial false matches. |
| **Overlapping / Ambiguous Tokens** | `Go` (verb *"go to market"* vs. Go language), `React` vs. `React Native`, `Node` vs. `Node.js`, `SQL` vs. `SQL Server` | Explicit handling rule for `Go` (case-sensitive / `Golang` alias); overlapping tokens do not cause unintended partial matches or duplicate hits. |
| **ATS Aliases & Collision Checks** | Job ad contains `"NODEJS"` and `"Postgres"`; user tries to add alias matching another skill's canonical name | Matches canonical `Node.js` and `PostgreSQL`; canonical names remain untouched; `active_alias_id` cannot reference another skill's alias and falls back to `skills.name` on delete; canonical-vs-alias collisions are rejected (`409`). |
| **Safe URLs** | User submits `javascript:alert(1)` or `data:text/html,...` in LinkedIn, GitHub, or project `url`/`repo_url` | Zod validation rejects with HTTP `400`; only `http://` and `https://` URLs are accepted. |
| **Duplicate Prevention** | User adds `"node.js"` when `"Node.js"` exists, or adds alias `"Postgres"` to another skill | API returns HTTP `409 Conflict`; DB rejects duplicate via case-insensitive expression unique index. |
| **Date Validation** | End date earlier than Start date; or `is_present = true` with end date provided | Zod `.refine()` + DB `CHECK` constraints reject invalid ranges; toggling `Present` clears/disables end date pickers. |
| **Variant Integrity** | Switching active variant or trying to delete the only remaining variant concurrently | Parent `experiences` row locked with `FOR UPDATE`; active switch is atomic (exactly one `is_active = true`); deleting the last variant is blocked (`400`). |
| **1-Page A4 Overflow** | Content height exceeds the inner printable A4 content area | Live fit indicator turns warning/red; Compact spacing toggle re-measures height immediately. |
| **Empty States** | Fresh profile with 0 experiences, 0 projects, or 0 visible skills; empty job ad scan | UI renders clean empty states without crashing; empty sections are omitted cleanly from A4 preview. |
| **Dark Mode Paper** | OS/app Dark Mode enabled | App chrome switches to dark theme; A4 preview paper remains white (`#ffffff`) with dark ink. |

---

## 4. CI Quality Gates
Every Pull Request to `main` must pass:
1. `tsc --noEmit` (strict TypeScript check across `/shared`, `/server`, `/client`).
2. Unit tests (`server` + `shared`).
3. Integration tests against a fresh PostgreSQL container (migrations + seed idempotency + API tests).
4. Playwright E2E suite against the built app.
