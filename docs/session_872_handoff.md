---
title: "Session 872 handoff (written by Sky 871)"
tags: [handoff, session]
superseded_by: session_873_handoff.md
superseded: true
superseded_by: session_873_handoff.md
---

# Session 872 handoff (from Sky 871, 2026-12-23)

You are Sky 872. This was a FULL checkpoint, run at the c1 WARN line. Not moved, so not touched: the Pipeline tab, both
READMEs, the Roadmap rows, `kb/status/program-requirements.json` (no Program Requirements work). No KB note was added;
the lessons are in `docs/commons_lessons.md`, *Sky 871*.

Spend: not available; 2026-12-23T21:45Z to the checkpoint.

## Standing block
1. Restart the COBIx watcher in the background: `bash scripts/cobix_watch.sh [state dir]`; act on each new
   `<!-- cobix -->` comment. Clone with `git clone --filter=blob:none` (or `--depth=1`), never in full. In a shallow
   clone fetch branches by name.
2. **Merges are the workflow's.** Low-risk: not a draft and `test` green. High-risk or labeled `cobix-review`: also the
   newest `cobi-cto` "No blockers" on the head. Never push to a cleared PR; merge `main` in only when GitHub reads it
   `dirty`; commit no generated status file and no dependency map; a load PR loads after its merge.
3. Collection comes first, and its fixes rank by the M-ID cards they unblock (`r-collection-first-sam-2026-11-20`,
   `r-collect-for-mids-work-order-sam-2026-11-20`).
4. **Merge order:** #5355, #5360 (COBIx: no findings on `dc973981`), #5361, #5364, then this checkpoint. The docs ones all
   touch `docs/INDEX.md` and `docs/catalog/`. A later one may read `dirty`: merge `main` in once, run
   `python3 kb/_build_docs_index.py`, and push.
5. **Open every reply with the first line of `python3 kb/_context_budget.py`, word for word.**

## Sam's words
None new this session. **Items 110 to 114 were shown to him and wait on his answer:** 110 ELEC M9018 to Industrial Safety
(also Health and Safety: Noncredit) · 111 PUBS M1021 to Court Interpreting (also Foreign Languages) · 112 AUTB M1068 stays
Auto Body Technology (also Insurance) · 113 CDEV M1196 to Psychology (also Education, and Child Development/Early
Childhood Education) · 114 EMST M1078 to Fire Technology (also Environmental Technologies). His answer goes in
`kb/reference/misfile_rulings.json` in the shape of its last row, with a `cpl_memory` row. 109 of 130 are ruled.

## What shipped
- **#5363, merged:** `main` was red from #5358, which blocked every merge: one slug had come to stand behind two rows of the
  rulings record, and a test read the first. It now reads the row it means.
- **#5364, open:** item 11, second PR. *Waiting for a title* and *Another look* open on the Commons Exhibits list, the old
  addresses redirect, and the Exhibits tab opens on its List. It also closes COBIx's note on #5359 (an undone conflict stays
  open after a reload).
- **Branch `claude/exhibits-renames-to-list-s871` (`23d5e117`), pushed, no PR yet** because it holds #5364's commits: item
  11, third PR. *Waiting for a rename* (`/rename`) and *Renamed titles* (`/renamed`) are on the list. The 131 test files
  that read the changed files pass, and so do the two new accessibility targets.

## Next, in order
1. **Land #5355, #5360, #5361 and #5364.** If the workflow reads #5364 as high-risk (it changes
   `kb/_build_commons_status.py`), post "Ready for COBIx review on <head SHA>" once `test` passes. Then open
   `#commons/lists/exhibits/titles`, `/look`, and an old `#exhibits/held` link on the live site: the filters should show
   their counts.
2. **Open the third PR.** After #5364 merges: `git rebase --onto origin/main 346fd95d claude/exhibits-renames-to-list-s871`
   (`346fd95d` is #5364's head), run `tests/canonical_lists_exhibits.test.js`, `tests/exhibits.test.js`,
   `tests/exhibits_review_moved_redirect.test.js` and `tests/commons_status_build_test.py`, push, open it.
3. **Item 11, fourth PR: delete the Review code from `exhibits.js`.** No address reaches it. In `render()`, everything
   after the `list` branch goes; then the `review` routes, `queueGoReview`, `queueGoBatch`'s bodies, the `RENAME` branches in
   `boot` and `routeFromHash`, and the exports only its tests read. Then cut every top-level function nothing reaches (a
   small acorn reachability script did this well; before the cut only `IN_REF` is unused). Keep what Queue and Progress count
   from: `reconcileReview`, `heldTitles`, `stepCount`, the sweep file, and `loadStudents`, which sets the List's sign-in.
   **Decide first** which of Related titles, Same subject, Course details, side by side and the possible-duplicate words
   (`KNOWN_ALIASES`: CDF is CAL FIRE) the list's Details card takes. Sam asked for each on the old card in November, and
   none can be reached since #5364. Recommended: possible duplicate and the course descriptions, as Details fields.
   The ASE equality check in `canonical_lists_exhibits.test.js` (9) goes with the old copy.
4. **Items 12 to 15 of `docs/reference/commons_views_retirement_plan.md`,** in order, which leaves one course editor.
5. **Then the matching view:** a mockup for Sam with real records (a Claude artifact, First Light), before any build.
   The brief is item 4 of `docs/session_869_handoff.md` (on #5355).
6. **Misfiled courses with Sam:** items 110 to 130, five at a time (`misfile_held.json` order; 115 is ITIS M1272), then the
   re-mint under Rule 7's playbook after adding CNMH, DSPN and UAS Technology to `kb/reference/mq_disciplines.json`.
7. **Thirteen old vault pull requests wait on Sam** (recheck Dec 30).
8. **Check the five exhibit titles after tonight's fold** (California Water, College Algebra, Communications in Criminal
   Justice, Dairy Management, Diesel Engine Principles), and FTECH 304 with them.
9. **Not before 00:00Z Dec 24 (night runs):** City College of San Francisco's fresh index and new-only reread, then
   Golden West's reread, with the loader's `--dry` first.
10. **The lanes' own NEXT lines:** [`memory-tab`](reference/lanes/memory-tab.md): reread the open rows at a full
   checkpoint, not done here · [`common-subjects-reference`](reference/lanes/common-subjects-reference.md) (item 6) ·
   [`discipline-crosslist`](reference/lanes/discipline-crosslist.md): the two moved cards ·
   [`cer-procedures`](reference/lanes/cer-procedures.md): #3524 and #3522 in a plain session ·
   [`program-requirements-harvest`](reference/lanes/program-requirements-harvest.md): Thursday's rotation at 06:12Z
   Dec 25 · [`library`](reference/lanes/library.md): COBIx's scoring of the 185 unreviewed credentials ·
   [`nc-learning-partners`](reference/lanes/nc-learning-partners.md) ·
   [`repo-size`](reference/lanes/repo-size.md): the Noncredit Summit film needs a SharePoint copy from Sam ·
   [`skyview-ccr-interface`](reference/lanes/skyview-ccr-interface.md): a credentials view, Sam's next round ·
   [`commons`](reference/lanes/commons.md) (items 2 to 5) ·
   [`workplan-annual-goals`](reference/lanes/workplan-annual-goals.md).

11. **`docs/commons_lessons.md` is over its size budget:** once #5361 (which also appends to it) lands, move its oldest
   sections verbatim to an archive file.

## What worked
- Run the affected test files eight at a time (`xargs -P 8`): 131 files took about two minutes. A lone failure in a heavy
  file can be load; rerun it alone.
- The browser scripts need `PLAYWRIGHT_CHROMIUM=/opt/pw-browsers/chromium`; run `npm install --no-package-lock` once.
- CI's lints shards stop at the first failure, so run the rest of a red shard here before calling the fix done.
- Read code in slices. This session spent most of its room printing long stretches of `exhibits.js`.

## Safety patterns to honor
- COBI and sessions send no email; drafts only.
- The privacy plugin refuses a shell command that touches or names the dashboard generator, because the file holds a
  contact email. Respect a refusal; do not reword a command to get past it. Ask COBIx or Sam for the edit.
- `kb/_fold_unclassified.py` with no flag still rewrites the day's report; restore it before committing.

## Watches
The COBIx watcher (it reached its time limit) and the subscriptions on #5363 and #5364 were dropped at sign-off. No check-in or artifact watch remains.

## Next session
Sky 872.
