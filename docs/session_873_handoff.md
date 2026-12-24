---
title: "Session 873 handoff (written by Sky 872)"
tags: [handoff, session]
---

# Session 873 handoff (from Sky 872, 2026-12-24)

You are Sky 873. This was a FULL checkpoint, run at the c1 WARN line. Not moved, so not touched: the Pipeline tab, both
READMEs, the Roadmap rows, `kb/status/program-requirements.json` (no Program Requirements work). No KB note was added;
the lessons are in `docs/commons_lessons.md`, *Sky 872*.

Spend: not available; 2026-12-23T23:00Z to the checkpoint.

## Standing block
1. Restart the COBIx watcher in the background: `bash scripts/cobix_watch.sh [state dir]`; act on each new
   `<!-- cobix -->` comment. Clone with `git clone --filter=blob:none` (or `--depth=1`), never in full. In a shallow
   clone fetch branches by name.
2. **Merges are the workflow's.** Low-risk: not a draft and `test` green. High-risk or labeled `cobix-review`: also the
   newest `cobi-cto` "No blockers" on the head. Never push to a cleared PR; merge `main` in only when GitHub reads it
   `dirty`; commit no generated status file and no dependency map; a load PR loads after its merge.
3. Collection comes first, and its fixes rank by the M-ID cards they unblock (`r-collection-first-sam-2026-11-20`,
   `r-collect-for-mids-work-order-sam-2026-11-20`).
4. **Merge order:** #5364, then this checkpoint, then the three branches below, each opened only after the one before it
   merges.
5. **Open every reply with the first line of `python3 kb/_context_budget.py`, word for word.**

## Sam's words
None new this session; COBIx's message of 4:03 PM PT on the three pull requests was already done when it arrived. **Items 110 to 114 were shown to Sam in S871 and wait on their answer:** 110 ELEC M9018 to Industrial Safety
(also Health and Safety: Noncredit) · 111 PUBS M1021 to Court Interpreting (also Foreign Languages) · 112 AUTB M1068 stays
Auto Body Technology (also Insurance) · 113 CDEV M1196 to Psychology (also Education, and Child Development/Early
Childhood Education) · 114 EMST M1078 to Fire Technology (also Environmental Technologies). The answer goes in
`kb/reference/misfile_rulings.json` in the shape of its last row, with a `cpl_memory` row. 109 of 130 are ruled.

## What shipped
- **#5355 and #5361, merged:** the Sky 868 and Sky 870 checkpoints. Both conflicted with `main`; `main` was merged in, both
  sides' content was kept, and the generated files were rebuilt.
- **#5364, open, COBIx's No blockers on `310058ea`:** item 11, second PR. Two fixes: its progress test named the old
  addresses, and two test files ran one check under their recorded count. `fast` was still running at 00:35Z.
- **Three branches, pushed, no PR yet** because each holds the commits of the one before it:

| Order | Branch | Head | What it does |
|---|---|---|---|
| 1 | `claude/exhibits-renames-to-list-s871` | `aff4e88c` | *Waiting for a rename* and *Renamed titles* on the Commons Exhibits list |
| 2 | `claude/exhibits-details-fields-s872` | `539b6be9` | A waiting title's Details shows its courses, MAP exhibits and a possible duplicate; Teach a rule is in the Rules view |
| 3 | `claude/exhibits-review-code-out-s872` | `372ec713` | The old Review code leaves `exhibits.js` (about 6,900 lines to 4,060), with the six test files that covered only it |

  Checked: the affected JS tests on branches 1 and 3 (63 and 57 files, no failure, none under its recorded count), the four
  test files branch 2 changes, and the List, Queue, Progress and Rules views in the accessibility run on branch 3.
  Branch 3 also passes on rebuilt status figures (57 files, and 200 of 200 builder checks).
  **Not checked:** the Details card in the accessibility run. A target for it did not finish: the seeded page reads its files before the seed answers them, so the waiting title never opened.
  Screenshots of Details with real data looked right.

## Next, in order
1. **Land #5364.** If `test` fails, fix it on its branch. If the workflow holds it, post "Ready for COBIx review on
   <head SHA>". Then open `#commons/lists/exhibits/titles`, `/look` and an old `#exhibits/held` link on the live site:
   `/titles` should open on the waiting titles with their count, not on every title.
2. **Open branch 1.** `git rebase --onto origin/main 310058ea claude/exhibits-renames-to-list-s871`, run
   `tests/canonical_lists_exhibits.test.js`, `tests/exhibits.test.js`, `tests/exhibit_progress.test.js` and
   `tests/commons_status_build_test.py`, push with a lease, open it. It changes `kb/_build_commons_status.py`, so it is
   high-risk: post the Ready line once `test` passes.
3. **Then branch 2** (`git rebase --onto origin/main aff4e88c`), **then branch 3** (`--onto origin/main 539b6be9`), the
   same way. Add the Details accessibility target on branch 2 if the seed can answer the files before the page loads.
4. **Items 12 to 15 of `docs/reference/commons_views_retirement_plan.md`,** in order, which leaves one course editor.
5. **Then the matching view:** a mockup for Sam with real records (a Claude artifact, First Light), before any build.
   The brief is item 4 of `docs/session_869_handoff.md`.
6. **Misfiled courses with Sam:** items 110 to 130, five at a time (`misfile_held.json` order; 115 is ITIS M1272), then the
   re-mint under Rule 7's playbook after adding CNMH, DSPN and UAS Technology to `kb/reference/mq_disciplines.json`.
7. **Thirteen old vault pull requests wait on Sam** (recheck Dec 30).
8. **Check the five exhibit titles after tonight's fold** (California Water, College Algebra, Communications in Criminal
   Justice, Dairy Management, Diesel Engine Principles), and FTECH 304 with them.
9. **The night runs, open since 00:00Z Dec 24 and not started:** City College of San Francisco's fresh index and new-only reread, then
   Golden West's reread, with the loader's `--dry` first.
10. **The lanes' own NEXT lines:** [`memory-tab`](reference/lanes/memory-tab.md): reread the open rows at a full
   checkpoint, not done in S871 or S872 · [`common-subjects-reference`](reference/lanes/common-subjects-reference.md) (item 6) ·
   [`discipline-crosslist`](reference/lanes/discipline-crosslist.md): the two moved cards ·
   [`cer-procedures`](reference/lanes/cer-procedures.md): #3524 and #3522 in a plain session ·
   [`program-requirements-harvest`](reference/lanes/program-requirements-harvest.md): Thursday's rotation at 06:12Z
   Dec 25 · [`library`](reference/lanes/library.md): COBIx's scoring of the 185 unreviewed credentials ·
   [`nc-learning-partners`](reference/lanes/nc-learning-partners.md) ·
   [`repo-size`](reference/lanes/repo-size.md): the Noncredit Summit film needs a SharePoint copy from Sam ·
   [`skyview-ccr-interface`](reference/lanes/skyview-ccr-interface.md): a credentials view, Sam's next round ·
   [`commons`](reference/lanes/commons.md) (items 1 to 5) ·
   [`workplan-annual-goals`](reference/lanes/workplan-annual-goals.md).

11. **`kb/exhibits_review_courses.json` loses its last page reader with branch 3.** Confirm no other reader, then stop
   building it and drop its publish line.

## What worked
- Reachability by script: list what nothing calls, cut it, list again until it reads zero, then read every added line.
- Run affected test files in parallel, three to six at a time, on two branches at once. Compare each count with
  `tests/check_floor.json` in the same pass.
- Look twice at a failing test before editing it: one of eleven was a real break.

## Safety patterns to honor
- COBI and sessions send no email; drafts only.
- The privacy plugin refuses a shell command that touches or names the dashboard generator, because the file holds a
  contact email. Respect a refusal; do not reword a command to get past it. Ask COBIx or Sam for the edit.
- `kb/_fold_unclassified.py` with no flag still rewrites the day's report; restore it before committing.

## Watches
Dropped at sign-off: the COBIx watcher and the subscription on #5364. No check-in or artifact watch remains.

## Next session
Sky 873.
