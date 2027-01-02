---
title: "$50k / ESS 25-82 tab — lane state"
created: 2026-08-28
updated: 2026-12-24
tags: [reference, roadmap-lane, ess-25-82]
kb-status: internal
obsidian-folder: cpl-project-tracker/reference/lanes
related:
  - "[[CLAUDE]]"
---

# $50k / ESS 25-82 tab

**This is the one note for this workstream.** Add to it here: change a line that is no longer true, and do not open a new
section for a session. **What the lane is:** turn the three outcome marks of the 2025-2026 seed funding into where a college is,
where it should be and how to get there, so colleges award real CPL in MAP.

**Kept elsewhere:** the 2026-2028 funding is the [funding lane](implementation-funding.md)'s; the college page itself is the
[My College lane](my-college-action-page.md)'s; the student records behind the counts are the
[student detail lane](disposition-grain-student-detail.md)'s. **History, closed:** this lane as it stood before the sweep, in
[`roadmap_archive_11`](../../roadmap_archive_11.md), and the first plan, in
[`cpl_funding_lessons_archive_2`](../../cpl_funding_lessons_archive_2.md).

## Status

- ✅ **The three outcomes read as progress in a college's funding block** (`essProgress` in `college_briefing.js`; the words are Sam's mockup
  round, 2026-10-01). Each has its status in words, a line on why, and the next step; the least finished one feeds *Do this next*.
- ✅ **The 2025-26 Funding view lists every recipient** with the three marks (`grantsViewHtml` in `cpl_funding.js`). Both places
  read the same three functions, `essOutcome1` to `essOutcome3`.

| Outcome | What counts as met | Shown beside it |
|---|---|---|
| 1. JSTs | JSTs in MAP for at least 75% of enrolled veterans, the Veteran Star. The memo asks for all of them | JSTs held, veterans reported, how many more reach 75% |
| 2. Statewide recommendations | At least one adopted or adapted | Statewide credentials adopted, out of the total, and how many are open |
| 3. Proactive CPL | An eligible student identified, or CPL transcribed | Students identified and transcribed |

- 🔨 **Not built: the measure of the work itself.** No page shows a college the share of its credit recommendations it has acted
  on. Measured 2026-12-24 on `map_student_credit`: 918,934 recommendations, 75% at *Needs Action*. The median college with ten or
  more students has acted on 5.8% (4.7% in August). Six colleges hold 59% of everything acted on, so the statewide 25% describes
  almost no one.
- ⚠️ **`funding/_build_cr_backlog.py` has never run in the daily build** and its output file does not exist. It was written for a
  MAP report that arrived by another route; the same rows now land in Supabase every day.

## Decided

- **The measure is the share acted on** (Sam, 2026-08-06): any of *Applied to CPL Plan*, *Not Applicable* or *In Process*. *Not
  Applicable* is work done; a measure of applied credit alone punishes a college that reviewed everything. It was the only
  measure that agreed with the people who know the colleges
  ([note](../../kb-notes/methodology-validate-a-derived-metric-against-expert-ranking.md)).
- **Applied, not transcribed, is this phase's target** (Sam, August).
- **Outcome 2 counts credentials, and every title that includes a statewide exhibit** (Sam, 2026-11-01 and Sheet 154, *count*).
  Built daily by `funding/_build_funding_ess.py`: 149 credentials and 72 colleges on 2026-12-24.
- **NOVA reporting belongs to this funding.** The 2026-2028 funding reports on the CPL Funding Dashboard (Sam, Sheet 140,
  2026-10-29).
- **The first step is to act on every articulated opportunity on every student record** (Sam, 2026-12-17, #5030, for the page that
  explains a $0).
- **Military and other recommendations are counted apart** (Sam, 2026-08-13), and colleges are never ranked in public.

## What we learned

- **A check mark reads as the finish line.** The Veteran Star taught colleges that uploading JSTs was the job. Show a fraction and
  the next step.
- **Zero units can mean ACE deferred.** The August plan to mark 11,495 *Credit Is Not Recommended* rows *Not Applicable* in one
  pass was wrong for 5,311 of the clean-up rows: those say the college may grant credit after its own assessment, and Sam ruled
  they are offered to students as Credit by Exam (2026-08-20).
- **A median and a total can disagree by a factor of four.** Say which one a figure is.

## Next

1. **Show a college its own share acted on,** beside outcome 3 on My College: *acted on N of M recommendations*, military and
   other apart. `map_college_credit_summary` does not carry the two counts, so this starts with a change to that table's build and
   its under-10 rule, which COBIx reviews.
2. **Then retire `funding/_build_cr_backlog.py`** and its test, or point it at Supabase if step 1 wants it.
3. **Never quote the count of statewide credentials from a comment or a test.** Several still say 84.
