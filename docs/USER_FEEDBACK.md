# CV-Tailor — Usability Testing & Product Validation (`USER_FEEDBACK.md`)

**Ticket:** `CV-10` (v1.0 Release Validation Milestone)  
**Target Sample:** 3–5 fellow students or active job seekers  
**Environment:** Live Staging HTTPS URL (after `CV-6` + `CV-8` are deployed)  
**North Star Benchmark:** Time to tailor a CV for a real job ad and export a clean 1-page A4 PDF **< 2 minutes**

---

## 1. Test Protocol (10–15 min per participant)
1. **Context (1 min):** Ask the participant to bring a real job ad they are interested in applying for (SWE, QA, DevOps, or PM).
2. **Task (timed):** Starting from the seeded Master CV on staging, ask them to:
   - Paste the real job ad and run the scanner.
   - Review matched skills, adjust visibility/variants/project order as needed.
   - Verify the 1-page A4 fit indicator and export a 1-page PDF.
3. **Observe, Don't Rescue:** Record total elapsed time (paste → PDF exported), where they hesitate or misclick, and whether the exported PDF fits cleanly on 1 A4 page.
4. **Debrief (3 min):** Ask what felt fastest, what felt confusing, and what one change would make them use it for their next real application.

---

## 2. Summary Metrics vs. North Star Target

| Metric | Target (v1.0) | Actual (n = 0/5) | Status |
|---|---|---|---|
| **Median Time-to-Tailor (paste → PDF)** | `< 2 min` (120s) | _TBD_ | Pending |
| **Mean Time-to-Tailor** | `< 2 min` (120s) | _TBD_ | Pending |
| **End-to-End Task Completion Rate** | `100%` without intervention | _TBD_ | Pending |
| **1-Page A4 Export Fit Pass Rate** | `100%` clean 1-page PDF | _TBD_ | Pending |

---

## 3. Session Log

*(Copy this block for each of the 3–5 participants.)*

```markdown
### Session #X — [YYYY-MM-DD]
- **Participant Profile:** [e.g., CS student applying for Junior SWE & QA roles]
- **Real Job Ad Used:** [Role title / company type, e.g., "Junior Full-Stack Developer — SaaS"]
- **Time-to-Tailor (Paste → PDF Export):** [e.g., 1m 42s] *(vs. < 2m target)*
- **Completed Without Help?** [Yes / With hint]
- **Matching Errors Observed?** [None / List any false positives or missed matches]
- **1-Page PDF Clean & Met Expectations?** [Yes / Overflow / Browser header issue / Layout feedback]
- **Observed Friction Points:**
  - 
- **Notable Quote / Takeaway:**
  - ""
```

---

## 4. Top Friction Points Observed

| Rank | Friction Point | Frequency (e.g., 3/5) | Severity | Root Cause / Hypothesis |
|---|---|---|---|---|
| 1 | _TBD_ | _0/5_ | _High / Med / Low_ | _TBD_ |
| 2 | _TBD_ | _0/5_ | _High / Med / Low_ | _TBD_ |
| 3 | _TBD_ | _0/5_ | _High / Med / Low_ | _TBD_ |

---

## 5. Concrete Product Changes Made from Feedback

*(Ship and document 1–2 high-impact improvements directly motivated by the sessions above.)*

### Change 1 — [Short Title]
- **Feedback Trigger:** [Which friction point / how many users hit it]
- **Change Shipped:** [Exact UI/UX or matching tweak + PR/commit link]
- **Before → After Impact:** [How it reduced friction or improved time-to-tailor]

### Change 2 — [Short Title]
- **Feedback Trigger:** [Which friction point / how many users hit it]
- **Change Shipped:** [Exact UI/UX or matching tweak + PR/commit link]
- **Before → After Impact:** [How it reduced friction or improved time-to-tailor]
