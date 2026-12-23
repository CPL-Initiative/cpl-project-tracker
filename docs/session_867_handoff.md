---
title: "Session 867 handoff (written by Sky 866)"
tags: [handoff, session]
---

# Session 867 handoff (from Sky 866, 2026-12-22 to 23)

You are Sky 867. This was a PARTIAL checkpoint, run at the c1 WARN line. Written: this handoff, the `cpl_memory` rows,
the docs lint, the docs index build and the vault note. **Owed, see item 2:** the lane files, the lessons, the INDEX
history line and `kb/status/subjects.json`. Skipped as not moved: the Pipeline tab, `kb/README`, the root README, KB notes.

Spend: not available; 2026-12-23T00:08Z to 2026-12-23T02:20Z.

## Standing block
1. Restart the COBIx watcher in the background: `bash scripts/cobix_watch.sh [state dir]`; act on each new
   `<!-- cobix -->` comment. Clone with `git clone --filter=blob:none` (or `--depth=1`), never in full.
2. **Merges are the workflow's.** Low-risk: not a draft and `test` green. High-risk or labeled `cobix-review`: also the
   newest `cobi-cto` "No blockers" on the head. Never push to a cleared PR; merge `main` in only when GitHub reads it
   `dirty`; commit no generated status file and no dependency map; a load PR loads after its merge.
3. Collection comes first, and its fixes rank by the M-ID cards they unblock (`r-collection-first-sam-2026-11-20`,
   `r-collect-for-mids-work-order-sam-2026-11-20`).
4. **Merge order:** #5324 (rulings on items 80 to 99, ready), then the dashboard accessibility fix (branch
   `claude/star-table-heading-s866`; its PR opens when its generated-files check passes, so confirm it exists), then
   this checkpoint (`claude/checkpoint-s866`).

## Sam's rulings, 2026-12-22 (do not re-ask)
- **Misfiled courses, items 80 to 99:** *"Y all"* to each of the four rounds, as proposed. 99 of the 130 are ruled.
- **The Apprenticeship Sprint card:** *"Should find 4 goals for the sprint"*. Built on the four goals in the vault's
  `04-projects/cpl-initiative/20260719_Apprenticeship_Sprint_Plan.md`.

## Shown to Sam, not answered
- **Items 100 to 104,** proposed as moves of the whole course. Record them when he answers:
  - 100, CompTIA Security+ Computer Hardware Systems: Computer Service Technology, secondary Computer Information
    Systems. Note for the re-mint: it bundles A+, Network+, Security+ and Server+.
  - 101, Dietary Health Services Clinical Experience: Dietetic Technician, secondary Nutritional Science/Dietetics.
  - 102, Digital Video Post-Production: Media Production, secondary Film and Media Studies.
  - 103, Statistics EDGE: Mathematics-Basic Skills: Noncredit.
  - 104, Television Drama Production: Broadcasting Technology, secondary Media Production.
- **The apprentice goal for 2026-27:** the Sprint plan says 10,000, workplan 3.1.3 says 2,500. The card uses 10,000,
  his to revise (`d-apprenticeship-card-goal-10000-and-goal2-count-s866`).

## What shipped
- **#5323, merged and live (checked 2026-12-23T02:14Z; both HTML copies match):** Applied and Transcribed Units show the
  average per student while closed, Veteran Sprint shows JSTs uploaded, each with its 30-day and quarterly change; a new
  Apprenticeship Sprint card; the printed reports stop calling the star-college count JSTs.
- **#5324, ready:** the rulings above. A move may carry `secondary`; any row may carry a `note` for the re-mint (COUN
  M1190: Moreno Valley HMS 37 may be its own course).
- **The accessibility fix:** star table headings in order, and the trends footnote readable in dark. The dashboard tab
  passes `node scripts/a11y.js cobi:dashboard` in light and dark with it. The footnote needs a dashboard refresh.

## Next, in order
1. **Misfiled courses with Sam:** record 100 to 104, then items 105 to 130 five at a time (`misfile_held.json` order),
   each with every college's course, the move, a secondary, and COBIx's read where it differs. Then the re-mint under
   Rule 7's playbook, after adding CNMH, DSPN and UAS Technology to `kb/reference/mq_disciplines.json`.
2. **The documents this checkpoint owes.** The permission check refused the edit, so nothing below was written:
   - `docs/reference/lanes/common-subjects-reference.md`: its RULED paragraph and NEXT (a) still stop at item 79. The
     file is near its 20,000-byte budget, so retire the round-by-round text into `docs/commons_lessons.md`.
   - `docs/reference/lanes/workplan-annual-goals.md`: the 10,000 and 2,500 difference.
   - The lessons for both workstreams, the INDEX update-history line, and `kb/status/subjects.json` (session, handoff,
     next step, the change).
3. **MAP team question:** apprentice applied units rose from 12,505 to 28,766 on Dec 22 with no new apprentices, nearly
   all at Santiago Canyon College (24,706 against the college's own 18,065). The card names it
   (`p-map-apprenticeship-tag-and-santiago-applied-units-s866`).
4. **Veteran Sprint's "Course credit only for basic training" row is held:** the default-credit reading is missing or
   over two days old. Look at `map_dash_student_totals_daily`.
5. **The lanes' own NEXT lines:** [`common-subjects-reference`](reference/lanes/common-subjects-reference.md) (item 1) ·
   [`program-requirements-harvest`](reference/lanes/program-requirements-harvest.md): Thursday's rotation at 06:12Z
   Dec 25 · [`library`](reference/lanes/library.md): COBIx's scoring of the 185 unreviewed credentials ·
   [`nc-learning-partners`](reference/lanes/nc-learning-partners.md): the CAEP inventory names the partners ·
   [`repo-size`](reference/lanes/repo-size.md): the Noncredit Summit film needs a SharePoint copy from Sam ·
   [`commons`](reference/lanes/commons.md): retirement wave 3 item 10.

## What worked
- Five items a round, each saying what the session was least sure of, took one short answer each.
- The college's own outcomes settled a disagreement with COBIx's read faster than its title did.

## Safety patterns to honor
- The privacy plugin refuses a shell command that touches or names the dashboard generator, because the file holds a
  contact email. Respect a refusal; do not reword a command to get past it.
- A new file under `kb/reference/` needs a line in `.github/pages_allowlist.txt`; run `tests/pages_allowlist.test.js`.
- Check the live page for the changed element itself, not its name, which can appear elsewhere on the page.

## Watches
#5324's subscription and the COBIx watcher are dropped at sign-off. No check-ins and no artifact watch.

## Next session
Sky 867.
