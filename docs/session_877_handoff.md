---
title: "Session 877 handoff (written by Sky 876)"
created: 2026-12-25
updated: 2026-12-25
tags: [handoff, session]
obsidian-folder: cpl-project-tracker/handoffs
superseded: true
superseded_by: session_881_handoff.md
---

# Session 877 handoff (from Sky 876, 2026-12-25 UTC)

You are Sky 877. Sam asked Sky 876 for this checkpoint: *"See waiting notes and checkpoint when ready"*. It is a **light checkpoint**: nothing was
re-minted or loaded. Skipped: the Pipeline tab, `README.md`, `kb/README.md`, a new KB note, and the live headline pair in the status file.

Spend: not available; 2026-12-24T23:21Z to 2026-12-25T01:28Z.

## Standing block
1. Start the COBIx watcher in the background: `bash scripts/cobix_watch.sh [state dir]`. It stops itself after two hours. Clone with
   `git clone --filter=blob:none` (or `--depth=1`). In a shallow clone fetch branches by name.
2. **Merges are the workflow's.** Low-risk: not a draft and `test` green. High-risk or labeled `cobix-review`: also the newest
   `cobi-cto` "No blockers" on the head. Never push to a cleared PR; merge `main` in only when GitHub reads it `dirty`; commit no
   generated status file and no dependency map; a load PR loads after its merge.
3. Collection comes first, and its fixes rank by the M-ID cards they unblock (`r-collection-first-sam-2026-11-20`,
   `r-collect-for-mids-work-order-sam-2026-11-20`).
4. A compact never ends a session. Open every reply with the meter's first line (`python3 kb/_context_budget.py`).
5. **Merge order now:** only this checkpoint's pull request. #5410 is a draft and waits (below).

## Sam's words this session
- *"1,2,3 Yes"*: the nightly student counts, the two exhibit names, the generator edit.
- *"Yes to all generics as long as your are renaming the commune exhibit title and always leaving the local title as is."*
- *"Staff emails are to be kept on, not off."* *"We routinely need to show staff email so students have a college contact."*
- *"Make sure subjects and other blank details cards have numbers"*, then *"Mock looks great"* on the picture.
- *"We do periodical refreshes of Coci courses and programs on map. That's probs why stable num."*

## Next, in order
1. **Finish what Sam approved** (*"1,2,3 Yes"*, Dec 25), one database change at a time. #5422's table applied 01:25Z, so the file is free.
   - **#5426 turns on the nightly student counts.** Post *Ready for COBIx review on <head SHA>* once `test` is green; merging applies it.
     Then read AP Psychology back in `map_credential_volume`: 356 before, about 3,173 after.
   - **#5424 (draft) renames two general exhibits,** San Diego City's and Mesa's. Add Saddleback's before it is marked ready (Sam: *"Yes to
     all generics as long as your are renaming the commune exhibit title and always leaving the local title as is"*): *Credit By Exam at
     Saddleback College*, filed under Plant Propagation, 99 courses, becomes *Generic Credit by Exam: Saddleback College*. Look for any
     other general one. Only the common title changes, never the local title. After #5426 has applied, name the file in `.apply`, mark it
     ready and post the Ready line. Once the nightly fold has run, let the student counts include them: COBIx asks for a small hold list
     in place of the two ids in the view's SQL.
   - **#5410 gives seven project cards their own old notes back.** The generator edit is in it, 68 related tests pass. Post the Ready line on
     green if the merge workflow asks for one; look at cards 4.1 to 4.5 after the next daily build.
2. **#5425 keeps staff emails on** published pages and out of the nightly cleanup. It merges itself on green.
3. **#5420, the lists page:** its fast tests failed on three checks. The fix is pushed (a count label, and two tests that read the dots).
   Confirm `test` is green on the new head; then it merges itself. Once `priority_items.json` rebuilds, Unique PLOs and Program PLOs show
   their share.
   **Merged and still to read back:** #5423, both courses (CCC000520534, CCC000585241) with no C-ID after the next nightly load; #5422, one
   real save in `nc_cip_category_decisions`.
4. **Course merge, the next answers:** homes for courses 115 to 119, then 120 to 130 (item 2 of `docs/session_876_handoff.md`).
5. **Memory sweep, seventeenth workstream:** `admin-tab-side-menu`, then `ctdl-partner-exchange`, in the shape of
   [`t5-55050-article-9`](reference/lanes/t5-55050-article-9.md). **Phase 3 stays held until Sam signs off.**

## Asked of Sam, unanswered
- The list in `docs/session_876_handoff.md`, *Asked of Sam, unanswered*, stands from its second line on.

## What shipped
- **#5419:** the nightly refresh of Sierra's student counts, built and not turned on. **#5418:** Sky 875's handoff. **#5421** (this one): two workstreams are one note each, student detail and course alignment.
- **#5422** and **#5423** merged; #5422's table is live.
- **Eight `cpl_memory` rows,** receipt `kb/receipts/cpl_memory/2026-12-25_s876_checkpoint.json`.

## Then, from the lanes' NEXT lines
- [`noncredit-cip-categories`](reference/lanes/noncredit-cip-categories.md): one real save read back.
- [`local-course-cr-alignment`](reference/lanes/local-course-cr-alignment.md): the ten C-ID claims that wait for a reading.
- [`disposition-grain-student-detail`](reference/lanes/disposition-grain-student-detail.md): the nightly refresh is approved; deletion still waits on Sam's word.
- [`military-ace-cr-reference`](reference/lanes/military-ace-cr-reference.md): the three recommendations that name no subject, ruled twice.
- [`cpl-cleanup-worklist`](reference/lanes/cpl-cleanup-worklist.md): a repaired upload for Los Angeles Pierce and Merced clears 12,971
  rows; draft the Credit by Exam offer for a person to send.
- [`audit-rules`](reference/lanes/audit-rules.md): read the 31 mixed courses it lists.
- [`excel-to-supabase`](reference/lanes/excel-to-supabase.md): #5410 first; taking the old workbook, which lists salaries by job title, out of the
  public repository is its last step. [`ess-25-82-tab`](reference/lanes/ess-25-82-tab.md),
  [`public-private-repo-split`](reference/lanes/public-private-repo-split.md) and
  [`college-cr-evidence`](reference/lanes/college-cr-evidence.md): as their Next lists read.
- [`repo-size`](reference/lanes/repo-size.md): Next 2, move the videos and the spreadsheet export out of the tree.
- [`commons`](reference/lanes/commons.md): items 12 to 15 of `docs/reference/commons_views_retirement_plan.md`, in order; the matching
  view as a mockup for Sam with real records (brief: item 4 of `docs/session_869_handoff.md`).
- [`program-requirements-harvest`](reference/lanes/program-requirements-harvest.md): the night runs hold it; the next is 06:12Z Dec 25.
- [`memory-tab`](reference/lanes/memory-tab.md), [`governance-team-enablement`](reference/lanes/governance-team-enablement.md),
  [`common-subjects-reference`](reference/lanes/common-subjects-reference.md), [`nc-learning-partners`](reference/lanes/nc-learning-partners.md),
  [`my-cpl-stories`](reference/lanes/my-cpl-stories.md), [`library`](reference/lanes/library.md),
  [`skyview-ccr-interface`](reference/lanes/skyview-ccr-interface.md) and [`workplan-annual-goals`](reference/lanes/workplan-annual-goals.md): as
  their Next lines read.
- **Carried, not looked at:** thirteen old vault pull requests (recheck Dec 30) · the five exhibit titles after the nightly fold, and
  FTECH 304 · confirm `kb/exhibits_review_courses.json` has no reader, then stop building it.

## Let go at the close
Pull request watches on #5410, #5420, #5421, #5424, #5425 and #5426, one scheduled check-in, and the COBIx comment watcher. Restart the watcher.

## What worked
- Run every test that names a changed file, not a chosen few. Three on the lists page were missed that way.
- Look at a picture of the page before calling it done. It showed the seven blank cards.
- Read what a date column means before calling data old. `synced_at` was the day a row was added.
- Run the whole of a test that reads `.apply` before opening a migration pull request.

## Safety patterns to honor
- COBI and sessions send no email; drafts only.
- A privacy or safety check that refuses a command is respected, never routed around.

Open with: *Greetings, you are Sky 877, see Sky 876's handoff —
[`docs/session_877_handoff.md`](https://github.com/CPL-Initiative/cpl-project-tracker/blob/main/docs/session_877_handoff.md) — let's keep rolling with
our queue.*
