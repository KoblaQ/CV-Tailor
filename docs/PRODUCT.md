# CV-Tailor — Mini-PRD (`PRODUCT.md`)

**Version:** v1.0 (MVP)  
**Owner:** Solo Full-Stack Developer / PM  
**Status:** Planning

---

## 1. Problem Statement
Job seekers applying across adjacent roles (e.g., Software Developer, DevOps Engineer, Product Manager) maintain multiple messy Word/Google Docs copies of their CV. Every application requires manually rewriting bullet points, checking whether ATS keywords match the job description, swapping relevant projects in and out, and fighting formatting to keep the CV strictly on 1 page.

**CV-Tailor** solves this by letting a candidate maintain **one structured Master CV** and tailor it to any pasted job advertisement in under 2 minutes—with deterministic skill/alias matching, role-specific experience variants, automatic project ranking, and a clean 1-page A4 print-to-PDF layout.

---

## 2. Target Personas
1. **Multi-Track Early-Career Candidate (Primary):** Applies to SWE, DevOps, QA, and Junior PM roles. Needs to emphasize different bullets for the same job title and surface the right projects for each stack without maintaining 6 separate files.
2. **Detail-Oriented Applicant:** Wants strict 1-page A4 formatting, clean typography, and ATS-friendly phrasing without fighting margins, broken page breaks, or browser print headers/footers.

---

## 3. Core v1.0 MVP Features

### 3.1 Master CV Management (Single Source of Truth)
- **Header & Contact:** Name, role headline, email, phone, location, LinkedIn/GitHub/portfolio links (protocol-safe `http://`/`https://` URLs only).
- **`PROFILE` Summary (Role Variants):** Optional short professional summary supporting role-specific variants (e.g., `dev`, `pm`) so the candidate can switch summaries per target track.
- **Searchable Skills Inventory & Languages:**
  - Live search bar to filter skills quickly.
  - Layout shows **visible skills alphabetically on top → clear visual demarcation → hidden inventory** below.
  - Category filter and **"Show Category First"** toggle for scanning/grouping.
  - Collapsible **"+ Add Skill"** form (with category and optional ATS aliases).
  - **Optional ATS Display Wording:** Canonical skill names (`skills.name`) stay immutable in the editor; users can optionally select a specific alias to display on the CV (e.g., `NODEJS` for `Node.js`) without creating duplicates.
  - **Languages:** Spoken languages with proficiency levels, rendered cleanly at the bottom of the `SKILLS` block (e.g., `LANGUAGES: English (native) · Finnish (fluent)`).
- **Work Experience & Variants:**
  - Aligned **Month / Year** date pickers with a **"Present"** toggle (disables/hides end date when active).
  - Interactive **per-bullet task editor** (add, edit, reorder, delete individual bullets).
  - **Collapsible Variants drawer** per experience to switch between role-specific bullet sets (e.g., `dev`, `pm`, `qa`) for the same role without duplicating the employer entry.
- **Projects:** Title, description, links, bullets, and associated skill tags (`project_skills`) used for ranking.
- **Education & Custom Sections:** Standard education entries plus user-defined custom sections (e.g., Certifications, Volunteering, Awards) with per-section **visibility toggles**.

### 3.2 Job Ad Scanner & Tailoring Engine
- **Paste Job Ad:** Text area to paste any job description and trigger a scan.
- **Temporary Tailoring Session State (Protects Master CV):**
  - Job-ad tailoring adjustments (skill visibility, project order, active experience variant, active ATS alias) live in **temporary frontend session state** by default rather than permanently overwriting the Master CV.
  - Provides a **"Reset to Master CV"** action to discard temporary overrides and an explicit **"Save Changes to Master CV"** option to persist intentional updates.
- **Boundary-Aware Keyword & ATS Alias Matching:**
  - Matches canonical skills and their spelling aliases (e.g., `Node.js` ↔ `NODEJS`, `PostgreSQL` ↔ `Postgres`, `React.js` ↔ `React`) using token-boundary rules so `Java` never falsely matches `JavaScript`.
  - Highlights matched vs. unmatched skills and lets the user toggle visibility **without creating duplicate skills or overwriting canonical skill names**.
- **Explainable Automatic Project Ranking:** Scores and orders projects by overlap with the job ad's detected tech stack (e.g., prioritizing Python projects for Python roles), **displaying the matched skills that determined each project's rank** with deterministic tie-breaking.

### 3.3 1-Page A4 Preview, Editor UX & PDF Export
- **A4 Typography & Layout:**
  - Centered uppercase name + pipe-separated (`|`) contact line.
  - Blue uppercase section headers.
  - Bulleted experience tasks.
  - Bold uppercase skill categories with middle-dot (`·`) alphabetically sorted skills.
- **Direct Manipulation:**
  - **Click-to-edit** sections directly on the preview (focuses/opens the corresponding editor panel).
  - **Section reordering** persisted to PostgreSQL via simple **Move Up / Move Down** buttons as the v1.0 baseline *(drag-and-drop reordering is an optional stretch enhancement)*.
- **1-Page Fit Control:**
  - **Live 1-page A4 fit indicator** (warns when content overflows the inner printable A4 area).
  - **Normal / Compact spacing toggle** to tighten vertical rhythm cleanly when near the limit.
  - **Distraction-free 1-Page View** (hides editor chrome for final proofreading).
- **Clean Print-to-PDF Export:** Uses CSS `@media print` with `@page { size: A4; margin: 0 }`, `break-inside: avoid` on experience/project blocks, and `document.fonts.ready` before printing, paired with a concise recommended print-settings tip in the UI. Verified in Chromium print preview / Playwright *(acknowledging that browser-injected headers/footers and font rendering can vary across browsers and OSes)*.
- **Theme:** OS-aware **Light / Dark mode** for the app chrome while always keeping the **A4 paper surface crisp white**.

---

## 4. Explicitly Out of Scope for v1.0 (Planned v1.1+)
*(See `docs/DECISIONS.md` → **ADR-005** & **ADR-006** for the full prioritization and scope-cut rationale protecting time-to-ship and deterministic accuracy.)*
- Multi-user authentication & Google OAuth (v1.0 runs as a single-user local/self-hosted workspace, with schema designed to add `user_id` cleanly later).
- Importing existing PDF/DOCX resumes via parser.
- Optional LLM rewrite / bullet-polishing pass.
- Multi-page / 2-page CV support (1-page A4 remains the v1.0 default tailored for early-career / junior candidates; 2-page support is a v1.1+ consideration for senior profiles).
- Native mobile app or mobile-first editing layout (desktop-first for v1.0).
- Persisted job-tailored snapshots / applications tracker in PostgreSQL (v1.0 uses temporary frontend tailoring session state with explicit **Reset** or **Save Changes to Master CV** actions).

---

## 5. Success Metrics & Guardrails

| Type | Metric | Target (v1.0) | Validation Method |
|---|---|---|---|
| **North Star** | Time to tailor a CV for a new job ad and export a 1-page PDF | **< 2 minutes** end-to-end | Timed across 3–5 real usability tests on staging (`CV-10`, logged in `docs/USER_FEEDBACK.md`) |
| **Product Validation** | Real-user usability tests completed with concrete feedback incorporated | **3–5 users** + **1–2 shipped improvements** | Moderated sessions with fellow students/job seekers (`docs/USER_FEEDBACK.md`) |
| **Accuracy** | False-positive rate on the defined boundary-sensitive test suite (`Java`/`JavaScript`, `C`/`C++`, `React`/`React Native`, `SQL`/`SQL Server`, `Go`) | **0%** across defined test suite *(not a blanket guarantee for every arbitrary real-world job ad)* | Automated unit & integration tests (`CV-5`) |
| **Guardrail (Reliability)** | Exported PDF fits cleanly on 1 A4 page with no browser chrome when fit indicator is green and recommended print settings are used | **100%** verified in Chromium print preview / Playwright *(cross-browser headers/fonts may vary)* | Playwright E2E Chromium print-layout check (`CV-8`, `CV-9`) |
| **Guardrail (Data Integrity)** | Duplicate skills created or canonical names mutated during job-ad scans | **0** occurrences | PostgreSQL constraints + integration tests (`CV-2`, `CV-5`) |
