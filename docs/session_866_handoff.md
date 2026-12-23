---
title: "Session 866 handoff (written by Sky 865)"
tags: [handoff, session]
superseded: true
superseded_by: session_867_handoff.md
---

# Session 866 handoff (from Sky 865, 2026-12-22 to 23)

You are Sky 866. This was a FULL checkpoint, run at the c1 WARN line (about 105,000 tokens left). Skipped as not
moved: the Pipeline tab (the pipeline did not move), `kb/README` and the root README (nothing they describe changed).
No conductor settings block (`checkpoint.md` step 8).

Spend: $20.55 (Opus 5.5 $20.55); curation $6.00, infrastructure $14.55; 2026-12-22T21:09Z to 2026-12-23T00:30Z.

## Standing block
1. Restart the COBIx watcher in the background: `bash scripts/cobix_watch.sh [state dir]`; act on each new
   `<!-- cobix -->` comment. Clone with `git clone --filter=blob:none` (or `--depth=1`), never in full.
2. **Merges are the workflow's.** Low-risk: not a draft and `test` green. High-risk or labeled `cobix-review`: also the
   newest `cobi-cto` "No blockers" on the head. Never push to a cleared PR; merge `main` in only when GitHub reads it
   `dirty`; commit no generated status file and no dependency map; a load PR loads after its merge.
3. Collection comes first, and its fixes rank by the M-ID cards they unblock (`r-collection-first-sam-2026-11-20`,
   `r-collect-for-mids-work-order-sam-2026-11-20`).
4. **Merge order:** the checkpoint PR for this handoff (`claude/s866-handoff`). No other tracker PR from S865 is open.

## Sam's rulings, 2026-12-22 (do not re-ask)
- **AI Assist (3:02 PM PT):** put it at the top of the Details card for any uncurated row and of each Curate card, as
  *"a standard primary button with Chancellor's Office blue background (`#002F6D`) and white lettering"*. Done, #5317.
- **Misfile splits, items 60 to 74,** each approved as recommended: round 1 *"All y. Feel free to put secondaries on
  any of these at your discretion"*; round 2 *"Y all. You're cooking!"*; round 3 *"Y all but what's atch 147?"*.
- **Item 73 and round 4 (4:38 PM PT):** *"Go as proposed"*. AUTO M1304 stands as recorded (auto keeps the number,
  CTCH 247 to Construction Technology), and items 75 to 79 are ruled as proposed (79 rulings in all).
- **Side ask, the COBI dashboard (4:38 PM PT), verbatim:** *"add average applied and transcribed units to the COBI dash
  kpi cards along with the 30 day and quarterly increase or change. Add those above the collapsed level, so headline
  level. Add the total JSTs uploaded above the fold for vet sprint card as well. Add an apprenticeship sprint kpi card
  as well...similar to vet sprint"* (he corrected "bone" to "above"), then *"Next sess:)"*.

## What shipped (all merged)
- **#5314:** the Adult Ed CPL Starting Points page (the Library and COBI Share open the same page) opens on one
  unfiltered *All credentials (68)*, led by what the most adult schools and noncredit colleges teach, with one line
  saying that order; *Show all N credentials* also clears every filter. Source CPLBrain#1090. Told COBIx on #3055.
- **#5315 (`fixes-main`):** `tests/commons_sidebar_acted.test.js` reads the Courses card's newest act from its data.
- **#5316:** keep-better keeps a tied filed record that carries later work and restores a record a test pins; it
  prints the tests to run. Both hunt rows closed.
- **#5317:** AI Assist is a filled `--seal-blue` button with white words at the top of Details and Curate.
- **#5318, #5319:** the rulings on items 60 to 74 in `kb/reference/misfile_rulings.json` (74 in all); a split carries
  `parts` (`subject`, `keeps_number`, `courses`, `secondary`).
- Item 3 of the 865 handoff (S862n's owed work on #3358) was already done by #5299.

## Docs to read, in order
1. [`common-subjects-reference`](reference/lanes/common-subjects-reference.md), the misfile section and its NEXT.
2. [`commons`](reference/lanes/commons.md), [`program-requirements-harvest`](reference/lanes/program-requirements-harvest.md),
   [`library`](reference/lanes/library.md) (all four compacted this checkpoint; moved text in `docs/roadmap_archive_10.md`).
3. `docs/commons_lessons.md`, its 2026-12-22 section (how the splits are offered).

## Next, in order
0. **Sam's COBI dashboard ask, first (his words under his rulings above; "Next sess").** On the dashboard's KPI cards,
   at the headline level (shown without expanding): average applied units and average transcribed units, each with
   its 30-day and quarterly change; the total JSTs uploaded on the Veteran Sprint card, above the fold; and a new
   Apprenticeship Sprint KPI card built like the Veteran Sprint card. Rule 1: `excel_to_dashboard.py` regenerates the
   KPI section, so change the generator, never the HTML, and keep `CPL_Dashboard.html` and `index.html` identical
   (Rule 4). Read the live sources first (`live_metrics.json`, the CCCCO API, `kpi_history.json` for the 30-day and
   quarterly changes); no typed-in figures, and a change with too little history reads TBA. Show Sam a mock early.
1. **The misfile splits with Sam: items 80 to 91** (60 to 79 are ruled, #5321), five at a time, each with every
   college's course, the subject each belongs in, which part keeps the number, and secondaries at the session's
   discretion (Sam's standing word). Then the 39
   to look at (items 92 to 130), then the re-mint under Rule 7's playbook, after adding CNMH, DSPN and UAS Technology to
   `kb/reference/mq_disciplines.json` (none is there).
2. **The lanes' own NEXT lines:**
   [`common-subjects-reference`](reference/lanes/common-subjects-reference.md) (item 1) ·
   [`program-requirements-harvest`](reference/lanes/program-requirements-harvest.md): Thursday's rotation at 06:12Z
   Dec 25 (American River, Diablo Valley, Los Medanos; Southwestern once more) ·
   [`library`](reference/lanes/library.md): COBIx's scoring of the 185 unreviewed credentials; the adult ed page's a11y
   report on the next `library-publish.yml` run ·
   [`nc-learning-partners`](reference/lanes/nc-learning-partners.md): the CAEP inventory names the partners beside each
   credential · [`repo-size`](reference/lanes/repo-size.md): the Noncredit Summit film needs a SharePoint copy from Sam
   before the history rewrite · [`commons`](reference/lanes/commons.md): retirement wave 3 item 10 (CCR, the courses
   handoff's step 3, then step 4).

## What worked
- Five splits a round, each with every member course and the part that keeps the number, took one short answer each.
- The part that keeps the number is the one whose codes match the card's prefix, or whose title the card carries.
- A question inside an approval holds only its item: record the default, mark it his to revise, ask once.

## Safety patterns to honor
- A ruling moves nothing until the re-mint; the re-mint follows `docs/coursecontrolnumber_remint.md`.
- Never type in "the latest" date in a test; read it from the data (#5315).
- Check each subject name against the MQ lists, 20th edition included, before saving a ruling.

## Watches
None held: no PR subscriptions and no check-ins (the 4:06 PM PT check-in was deleted). No artifact watch.

## Next session
Sky 866.
