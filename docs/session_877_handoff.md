---
title: "Session 877 handoff (written by Sky 876)"
created: 2026-12-25
updated: 2026-12-25
tags: [handoff, session]
obsidian-folder: cpl-project-tracker/handoffs
---

# Session 877 handoff (from Sky 876, 2026-12-25 UTC)

You are Sky 877. Sam asked Sky 876 for this checkpoint: *"See waiting notes and checkpoint when ready"*. It is a **light checkpoint**: nothing was
re-minted or loaded. Skipped: the Pipeline tab, `README.md`, `kb/README.md`, a new KB note, and the live headline pair in the status file.

Spend: not available; 2026-12-24T23:21Z to 2026-12-25T01:05Z.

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
- *"Staff emails are to be kept on, not off."* *"We routinely need to show staff email so students have a college contact."*
- *"Make sure subjects and other blank details cards have numbers"*, then *"Mock looks great"* on the picture.
- *"We do periodical refreshes of Coci courses and programs on map. That's probs why stable num."*

## Next, in order
1. **Keep staff emails on.** `tests/public_pages_no_names_test.py` still treats a `cccco.edu` or `rccd.edu` address as a fault, and with
   `--scrub` the rebuild on `main` rewrites one in `kb/status/` to *a reviewer*. A Riverside district contact could lose its address
   that way. Let a contact through; keep the check on names in notes. Look for any contact already rewritten. No removal found so far.
2. **Three open pull requests.** #5422, the noncredit category picker and
   its table: post *Ready for COBIx review on <head SHA>* once `test` is green; merging applies the table. #5423, Sierra's course list
   honors two set-aside C-ID claims: the same Ready line, then read both rows back with no C-ID. #5420, the lists page: merges on green.
3. **After #5420 merges and `priority_items.json` rebuilds,** check that Unique PLOs and Program PLOs show their share on the live page.
4. **Course merge, the next answers:** homes for courses 115 to 119, then 120 to 130 (item 2 of `docs/session_876_handoff.md`).
5. **Memory sweep, seventeenth workstream:** `admin-tab-side-menu`, then `ctdl-partner-exchange`, in the shape of
   [`t5-55050-article-9`](reference/lanes/t5-55050-article-9.md). **Phase 3 stays held until Sam signs off.**

## Asked of Sam, unanswered
- May the nightly refresh of Sierra's student counts be turned on? #5419 is merged and applies nothing. It is a two-line `.apply` pull request
  naming `kb/migrations/2026-12-25_s876_credential_volume_nightly_refresh.sql`, opened after #5422's own `.apply` has run; then read AP
  Psychology back (3,173). COBIx asks that the two held exhibit ids move from the view's SQL to a hold list when Sam rules on them.
- May two general exhibits become *Generic Credit by Exam: <college>*? San Diego City's is filed under refrigeration, Mesa's under
  keyboarding (his own saves of November 9).
- May a session edit the dashboard's generator so seven project cards stop showing old notes (#5410)? COBIx cleared #5410 as it
  stands; the privacy check refused the generator edit.
- The rest of the list in `docs/session_876_handoff.md`, *Asked of Sam, unanswered*, stands from its second line on.

## What shipped
- **#5419:** the nightly refresh of Sierra's student counts, built and not turned on. **#5418:** Sky 875's handoff. **#5421** (this one): two workstreams are one note each, student detail and course alignment.
- **Six `cpl_memory` rows,** receipt `kb/receipts/cpl_memory/2026-12-25_s876_checkpoint.json`.

## Then, from the lanes' NEXT lines
- [`noncredit-cip-categories`](reference/lanes/noncredit-cip-categories.md): after #5422 merges, one real save read back.
- [`local-course-cr-alignment`](reference/lanes/local-course-cr-alignment.md): the ten C-ID claims that wait for a reading.
- [`disposition-grain-student-detail`](reference/lanes/disposition-grain-student-detail.md): the nightly refresh, then deletion, each on Sam's word.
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

## What worked
- Look at a picture of the page before calling it done. It showed the seven blank cards.
- Read what a date column means before calling data old. `synced_at` was the day a row was added.
- Run the whole of a test that reads `.apply` before opening a migration pull request.

## Safety patterns to honor
- COBI and sessions send no email; drafts only.
- A privacy or safety check that refuses a command is respected, never routed around.

Open with: *Greetings, you are Sky 877, see Sky 876's handoff —
[`docs/session_877_handoff.md`](https://github.com/CPL-Initiative/cpl-project-tracker/blob/main/docs/session_877_handoff.md) — let's keep rolling with
our queue.*
