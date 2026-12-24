---
title: "Session 871 handoff (written by Sky 870)"
tags: [handoff, session]
superseded: true
superseded_by: session_872_handoff.md
---

# Session 871 handoff (from Sky 870, 2026-12-23)

You are Sky 871. This was a FULL checkpoint, run at the c1 WARN line. Not moved, so not touched: the Pipeline tab, both
READMEs, the Roadmap rows, `kb/status/program-requirements.json` (no Program Requirements work). No KB note was added;
the lessons are in `docs/commons_lessons.md`, *S870*.

Spend: not available; 2026-12-23T18:50Z to the checkpoint.

## Standing block
1. Restart the COBIx watcher in the background: `bash scripts/cobix_watch.sh [state dir]`; act on each new
   `<!-- cobix -->` comment. Clone with `git clone --filter=blob:none` (or `--depth=1`), never in full. In a shallow
   clone fetch branches by name; a bare `git fetch` starts pulling the whole history.
2. **Merges are the workflow's.** Low-risk: not a draft and `test` green. High-risk or labeled `cobix-review`: also the
   newest `cobi-cto` "No blockers" on the head. Never push to a cleared PR; merge `main` in only when GitHub reads it
   `dirty`; commit no generated status file and no dependency map; a load PR loads after its merge.
3. Collection comes first, and its fixes rank by the M-ID cards they unblock (`r-collection-first-sam-2026-11-20`,
   `r-collect-for-mids-work-order-sam-2026-11-20`).
4. **Merge order:** #5355, #5360 and this checkpoint all touch `docs/`. A later one may read `dirty`: merge
   `main` in once, run `python3 kb/_build_docs_index.py`, and push.
5. **Open every reply with the first line of `python3 kb/_context_budget.py`, word for word.**

## Sam's words
None new. He pasted the item 10 go from himself and COBIx again (`r-commons-retirement-wave-3-item-10-go-sam-2026-12-23`);
every point in it is done, except the two generated files below.

## What shipped
- **#5357, merged:** the old Common Course Reference tab is deleted. Checked on the live site: `#unified-courses` and
  `#unified-courses/list` open the Courses List, and the old script is gone. The follow-up that was to stop writing
  `unified_courses_standalone.js` and `unified_courses_suggestions.js` can't happen yet: four builders read them (the
  plan, item 10). The hidden `cobi_nav` row `unified-courses` is left; its guarded delete is under the plan's **Last**.
- **#5358, merged:** the public memory digest and Sky 869's checkpoint.
- **#5351, merged and loaded:** the approved FTECH 304 title is saved, 2 rows live
  (`kb/cer_decisions_out/2026-12-23-2/live_select.json`).
- **#5359, merged (COBIx: No blockers):** item 11, first PR. The Exhibits list saves titles and issuers for the titles waiting
  (11) and *Another look* (45).
- **#5360, open:** SkyView shows Cañada College's name clean everywhere; the SkyView lane records #5354 as done.
- **#5355, open:** Sky 868's checkpoint, with `main` merged in.

## Next, in order
1. **Land #5360, #5355 and this one (#5361).** Then open `#commons/lists/exhibits/titles` and `/look` on the live site:
   both filters should show their counts.
2. **Item 11, second PR: Review and *Another look* leave the Exhibits tab,** in two steps, the ways in first
   (`d-exhibits-review-retires-in-two-steps-s870`). Scoped:
   - **COBIx's note on #5359, to tighten here:** Undo on a *conflict* card writes its old title back with a new
     `reviewed_at`, so after a reload `settleExhibits` reads the card as decided until the next nightly build. The fold
     stays right. No conflict card waits today. (`commons_canonical_lists.js`, `undo` and `settleExhibits`.)
   - **The ways in:** `commons_front.js` `#exhibits/held` near lines 538 (a history key), 1504 (its name) and 1976 (the
     lightning round job); `kb/_build_commons_status.py` `row_exhibit` (`/held`, `/conflict`, `/renamed`, near line 304)
     and the batch at 1514 (`#exhibits/another-look/batch`). A changed address needs an `OPEN_BEFORE` entry (near line
     1036), so a stall keeps its first day.
   - **The redirects:** `held` and `conflict` to `#commons/lists/exhibits/titles`, `another-look` to `/look`, in
     `tabs.js` beside the `unified-courses` one (line 85). The tab then opens on List instead of Review.
   - **Two things live only in Review and need a home before the delete:** the 22 renamed titles (`#exhibits/renamed`,
     0 unacknowledged) and the ASE rename batch (`#exhibits/rename-batch`, 23 rows, 4 with a proposal).
   - **Also only there:** the Related titles panel, Course details, the side-by-side check and the possible-duplicate
     words. Decide which the list's Details card takes.
   - About 20 test files name these addresses. The overrides and `foldWrite` are item 12.
3. **Items 12 to 15 of `docs/reference/commons_views_retirement_plan.md`,** in order, which leaves one course editor.
4. **Then the matching view:** a mockup for Sam with real records (a Claude artifact, First Light), before any build.
   The brief is item 4 of `docs/session_869_handoff.md` (on #5355).
5. **Misfiled courses with Sam:** items 110 to 130, five at a time (`misfile_held.json` order), then the re-mint under
   Rule 7's playbook after adding CNMH, DSPN and UAS Technology to `kb/reference/mq_disciplines.json`.
6. **Thirteen old vault pull requests wait on Sam** (recheck Dec 30).
7. **Check the five exhibit titles after tonight's fold** (California Water, College Algebra, Communications in Criminal
   Justice, Dairy Management, Diesel Engine Principles), and FTECH 304 with them.
8. **Not before 00:00Z Dec 24 (night runs):** City College of San Francisco's fresh index and new-only reread, then
   Golden West's reread, with the loader's `--dry` first.
9. **The lanes' own NEXT lines:** [`memory-tab`](reference/lanes/memory-tab.md): reread the open rows at a full
   checkpoint, not done here · [`common-subjects-reference`](reference/lanes/common-subjects-reference.md) (item 5) ·
   [`discipline-crosslist`](reference/lanes/discipline-crosslist.md): the two moved cards ·
   [`cer-procedures`](reference/lanes/cer-procedures.md): #3524 and #3522 in a plain session ·
   [`program-requirements-harvest`](reference/lanes/program-requirements-harvest.md): Thursday's rotation at 06:12Z
   Dec 25 · [`library`](reference/lanes/library.md): COBIx's scoring of the 185 unreviewed credentials ·
   [`nc-learning-partners`](reference/lanes/nc-learning-partners.md) ·
   [`repo-size`](reference/lanes/repo-size.md): the Noncredit Summit film needs a SharePoint copy from Sam ·
   [`skyview-ccr-interface`](reference/lanes/skyview-ccr-interface.md): a credentials view, Sam's next round ·
   [`commons`](reference/lanes/commons.md) (items 2 and 3) ·
   [`workplan-annual-goals`](reference/lanes/workplan-annual-goals.md).

## What worked
- The browser scripts need `PLAYWRIGHT_CHROMIUM=/opt/pw-browsers/chromium`. A new worktree has no `node_modules`: run
  `npm install --no-package-lock` in the main clone once and link it in.
- The full `npm test` takes over 20 minutes here. Run the files that name what you changed, and let CI run the rest.
- Look at a screenshot before you trust a passing accessibility run: the first one here measured the wrong card.

## Safety patterns to honor
- COBI and sessions send no email; drafts only.
- The privacy plugin refuses a shell command that touches or names the dashboard generator, because the file holds a
  contact email. Respect a refusal; do not reword a command to get past it. Ask COBIx or Sam for the edit.
- `kb/_fold_unclassified.py` with no flag still rewrites the day's report; restore it before committing.

## Watches
The COBIx watcher and the subscription on #5359 were dropped at sign-off. No check-in or artifact watch remains.

## Next session
Sky 871.
