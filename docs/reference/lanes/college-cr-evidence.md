---
title: "College CR evidence — lane state"
created: 2026-08-28
updated: 2026-12-24
tags: [reference, roadmap-lane, college-cr-evidence]
kb-status: internal
obsidian-folder: cpl-project-tracker/reference/lanes
related:
  - "[[CLAUDE]]"
---

# College CR evidence

**This is the one note for this workstream.** Add to it here: change a line that is no longer true, and do not open a new
section for a session. **What the lane is:** a college has approved courses for CPL and holds no credit recommendation to attach them
to, and MAP needs one first. Given the college's course list, the matcher finds the recommendations that fit. Jessica, 2026-08-27:
*"This is a common problem we have with colleges."*

**Kept elsewhere:** what each ACE exhibit is belongs to the [military reference lane](military-ace-cr-reference.md). **History,
closed:** [`college_cr_evidence_lessons`](../../college_cr_evidence_lessons.md), and this lane as it stood before the sweep, in
[`roadmap_archive_11`](../../roadmap_archive_11.md).

## Status

- ✅ **Built, and run once:** Los Angeles Trade-Technical College's 139 military CPL courses, 2026-08-27 (#1365). The matcher is
  `kb/_match_courses_to_ace_recs.py`; the worklist is in `kb/college_cr_evidence/`. No other college has been run since.
- **What that run found:** 87 courses have a recommendation another college already attached to such a course, 46 have one ACE
  publishes and no college has attached, and 6 have neither. For 111 of the 139, the college's own veterans already hold one.
- **Not recorded:** whether the college has worked the list. Ask Jessica before running anything more for it.

## Decided

- **Two kinds of evidence, never blended.** *ACE publishes it* is a proposal; *a named college attached it to a named course* is a
  fact. Each card says which it has.
- **Hours more than one unit from the course are not listed; exactly one apart is listed with a lower score** (Jessica, 2026-08-27).
  The cut applies only where COCI gives the units; a course without them is left unfiltered.
- **A recommendation may serve several courses, and a course several recommendations** (Jessica).

## What we learned

- **Peers are few where trade colleges teach.** In August 2.7% of ACE rows named a local course, and 15 colleges supplied every trade
  example. The recommendations themselves are plentiful, so the 46 are ready to adopt.
- **Ranking by how widely a recommendation is held starves small courses.** The common ones carry three hours. Each card therefore
  shows the top five and up to five more whose hours equal the course's units.
- **Joining on units also checks identity.** Five of the college's course numbers name a different course in COCI; they are flagged.
- **What peers rarely do is not a rule against doing it.** An early build read it as one, and Jessica corrected it.

## Next

1. **Ask Jessica two things:** has the college's faculty worked the 87, and what are the five course numbers that disagree with COCI?
2. **Run the matcher for the next college that asks.** Read the peer rows fresh from `map_college_cr_unit`; August's shares are old.
3. **Offer the 46 as a list to adopt,** once the 87 are worked.
