---
title: "Disposition grain / student detail — lane state"
created: 2026-08-28
updated: 2026-12-26
tags: [reference, roadmap-lane, student-detail, privacy]
kb-status: internal
obsidian-folder: cpl-project-tracker/reference/lanes
related:
  - "[[CLAUDE]]"
---

# Disposition grain / student detail

**This is the one note for this workstream.** Add to it here: change a line that is no longer true, and do not open a new
section for a session. **What the lane is:** what colleges have acted on, and not only what credit exists. MAP's student-level rows come in
each night and become counts. The rows stay, locked to approved reviewers (Sam, 2026-12-26).

**Kept elsewhere:** the load, its gates and its schedule are the [MAP custom reports lane](map-custom-reports.md)'s. How Sierra reads the
counts is the [Sierra retrieval lane](sierra-retrieval-corpus.md)'s, and the colleges' clean-up list is
[`cpl-cleanup-worklist`](cpl-cleanup-worklist.md)'s. The privacy rules are
[`adr-student-detail-aggregate-disclosure-control`](../../kb-notes/adr-student-detail-aggregate-disclosure-control.md). Reloading by hand:
[`map_student_credit_reload`](../../map_student_credit_reload.md). The deletion plan, retired 2026-12-26, is
[#2919](https://github.com/CPL-Initiative/cpl-project-tracker/issues/2919), comment 6723544749. **History, closed:**
[`student_detail_load_lessons`](../../student_detail_load_lessons.md), and this lane as it stood before the sweep, in
[`roadmap_archive_11`](../../roadmap_archive_11.md).

## Status

- ✅ **The counts are live** on the Course Credit tab, in My College, on CPL Analytics and in Sierra, rebuilt inside the nightly load.
- ✅ **The rows stay (Sam, 2026-12-26):** *"Keep rows, add counts."* No student row is deleted, main table or working copy. What the November
  plan already did stands: outside writes closed (#2920), two unused copies dropped (#2922), the sample of hashed keys cut to one pull (#2932).
- ✅ **Daily counts are kept already.** Statewide: `kpi_history.json`, one entry a day since April 14 (256 days, no gaps on 2026-12-26), behind the
  30-day and quarterly changes. By college: `map_dashboard_feed_daily`, `map_credit_distribution_daily` and `map_dash_student_totals_daily`, since
  December 6 and 7. No table keeps a daily count by credential.
- **What is held.** Read live 2026-12-26: `map_student_credit` holds 919,015 rows (745,606 on November 8), the latest load only.
  `map_student_aggregated_values`, 67,095 rows with one per student, was added December 6 (#4271). Each has a full copy in its `stg_` table until
  the next load. No name, birth date or MAP student ID is in any of them. Reviewers alone read the two live tables; no one signed in reads staging.
- 🔨 **Step 4a is built and waits:** #5419 refreshes the three students-per-credential views inside the load. They were refreshed by hand
  and stood still from August, so Sierra answered 356 students for AP Psychology.

## Decided (Sam)

- **COBI keeps the student-level rows, locked, and deletes none** (2026-12-26): *"I don't want to lose any student data so advise"*, then *"Keep
  rows, add counts"*, then *"should be already keeping daily counts."* It replaces the November 8 ruling to summarize and then delete.
- **No legal or datashare review involves COBI** (2026-11-08). The General Counsel's two datashare matters are separate.
- **The Exhibits ranking may lag a regrouping by one day** (2026-11-08), once its counts are built in the load.
- **Real totals for everyone, and *<10* wherever a total at any level is below 10** (2026-09-30), with no Governance gate.
- **Publish both applied measures and name the gap; transcribed means units, never the tick** (2026-08-19).
- **Split military from non-military before totaling** (2026-08-13)
  ([note](../../kb-notes/methodology-bucket-military-and-non-military-credit-recommendations.md)).

## What we learned

- **Lead with credit that is already articulated and waiting.** The larger Needs Action total is a ceiling, since some of it is
  correctly Not Applicable.
- **Never rank colleges on transcribed credit.** It measures who uploads in batches
  ([note](../../kb-notes/reference-batch-uploaded-transcribed-credit.md)).
- **`applied_credits` above zero does not mean credit was awarded.** On Needs Action rows it repeats the articulated amount. Scope it to
  *Applied to CPL Plan*.
- **`student_key` is a number for counting within one pull.** It is not stable across pulls and joins to nothing.
- **A view refreshed by hand is a snapshot nobody dated.** It read as live for four months. Refresh inside the load, or show the date.
- **A catch-all exhibit is not a credential.** *Credit By Exam San Diego City College* holds 18 different courses. Filed under one of them, it
  would have shown 1,484 students for a refrigeration lab. Read the largest matches before publishing a count.

## Next

1. **Apply #5419** (merged; Sam said yes, 2026-12-25), after #5422's own `.apply` has run: one line in `kb/migrations/.apply`. Then read AP Psychology back in Sierra.
2. **Rename the two catch-all exhibits,** San Diego City's and Mesa's (Sam said yes, 2026-12-25), before-values on a receipt. Miramar's is named *Generic Credit by Exam: San Diego Miramar
   College*; the same name for these two lets their students count again. Then take the two ids out of the view.
3. **Save students per credential every night** (Sam, 2026-12-26: *"yes, let's save students by credential daily"*). One statewide row per credential with at least
   one student, written inside the load right after the views of step 1 refresh, in the pattern of `map_dash_student_totals_daily`: reviewers read it,
   jobs alone write it, and a page shows *<10* for a small count. It goes through Governance first (Rule 10 a3).
