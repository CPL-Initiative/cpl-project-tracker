---
title: "Collection rules — checklists for every Commons area bot"
created: 2026-12-01
updated: 2026-12-02
tags: [reference, collection, commons]
kb-status: internal
---

# Collection rules

Why: stale notes, hand-kept lists, typed-in figures and over-strict rules hid data we already held and sent false
blockers to Sam (Dec 1, 2026). The rules are in CLAUDE.md "Collection rules"; this file is the checklists.
Areas: Courses, Programs, Subjects, Exhibits, Common CRs, Commons Clarity, Viz, Connect, Cobi.

## Two rules the code enforces (kept here, not in CLAUDE.md)
- **Misfiled rows are kept, not counted.** A row flagged `control_number_conflict` is left out of every loaded count. A row flagged `tenant_college_differs` counts: since December 31 (#6003) the reader files it there only where the course has the outline's code or title.
- **One course key.** Uppercase, spaces and hyphens removed, a subject's period removed (`MUS.100` is `MUS 100`; `AQUA 109.1` keeps its point), leading zeros folded where the match is one to one (`ACCT 1` is `ACCT 001`). SQL, scheduler and pages share it: `kb/course_key.py`. **A count by hand takes `COURSE_KEY_SQL` and `FOLD_SQL` from that file.** A key typed by hand kept the period and read College of San Mateo at 133 courses with neither list; 62 was right (January 1, 2027). **One outline counts once:** where an early index dropped the decimals, AQUA 109.1's outline stands under AQUA 109 too, and the whole number leaves the count (`counted_once` in `kb/_build_commons_data_status.py`, #6141).

## Before a load
- [ ] Count what is already loaded for this college and dataset (live, Active programs), and what the file holds.
- [ ] Every row gets a bare snake_case flag and a 0-100 confidence (keep a row's own). One filter on the flag removes the batch.
- [ ] Dry run first. It prints rows in, rows filed, rows skipped (with reasons), by college. A skip with no reason is a bug.
- [ ] Courses are matched with the shared course key (leading zeros folded one to one). Rows that match no program are kept and flagged.
- [ ] A row under the wrong college is kept, flagged `control_number_conflict`, and left out of every loaded count.
- [ ] An add-only load declares `-- declared-rows: <schema.table> <N> max` (Sam, Dec 1, 3:01 PM PT): 0 to N rows load, each skipped key is named on the receipt, and rows past N go to `public.load_overflow`, flagged with the load id and the reason, never the live table. Every other load (a delete, an overwrite, an update) keeps its exact count, and more rows than the PR declares is a hard stop.
- [ ] Name the apply step in the PR body: the workflow and its trigger (`supabase-migrate.yml` from a merged `kb/migrations/.apply`, or the load workflow and its trigger file) and who runs it.
- [ ] A receipt with ids, a one-line undo, and one live SELECT that shows the rows. A delete or overwrite copies the rows to a backup first.
- [ ] Fail loudly when an input exists but cannot be read: no silent `{}` or empty-list fallback.
- [ ] One dataset per PR. An area bot's PR never touches the runner, `.apply` or another area's files, and merges on its own green tests plus COBIx's "No blockers" (Sam, Dec 1, 3:30 PM PT). Sam's Commons saves go straight to the live tables, never through a PR; a load skips his keys and the receipt names them.
- [ ] Nothing typed in: any figure the load changes on a page is computed.

## Done means live
- [ ] A data PR is done when its apply step has run and the receipt records one live SELECT showing the rows, never at the merge.
- [ ] A schedule or workflow change is done when it has run once: dispatch it once and read the commit (or the run) it made.

## Reads
- [ ] Current catalog year only: name a missing year's link, never read an older edition. **Exception (Sam, Dec 2, 6:58 to 6:59 AM PT, relayed by COBIx):** Palo Verde is read from its public 2025-26 eLumen catalog under his Nov 29 eLumen guest ruling, because its 2026-27 catalog moved to Acalog and no course-page parser exists for it.
- [ ] **Before you write *nothing to read*:** count the current rows on the college's own list against the rows our index kept, and name each one it passed over. Then look on its curriculum, department and assessment pages for outlines kept as Word files and for SLO reports. At seven colleges, courses that looked empty on January 1, 2027, had one of the three (the harvest lessons).
- [ ] **A public list that serves two colleges:** take a row only where the list's own college name matches. Two loads of November 2026 filed a neighbor's outlines as the college's own: 82 courses at Crafton Hills (San Bernardino Valley's) and 250 at Santiago Canyon (Santa Ana's). The reader keeps this rule itself since #6173 (`kb/outline_colleges.py`) and refuses an index that does not say whose a row is.
- [ ] **Before a college is put down as one that shows no outline in public:** open its articulation page and ask the curriculum site it names. Compton's trial site at eLumen lists no course, and that was the only address on file until January 1, 2027; its articulation page names compton.curriqunet.com, with 717 active courses and one public outline for each.

## Hunt rows (Sam, 2026-12-02)
Nothing goes quiet (Sam, Dec 2, 3:31 AM PT, relayed by COBIx): any wait has a visible reason and a recheck date. Anything a run cannot reach, read, land or finish becomes a hunt row: a refused read (a WAF or bot challenge, robots.txt, a sign-in other than eLumen's guest sign-in, a paywall), a held item, a permission-check denial, a block, a pause line, a failed or timed-out read, and a college held under a test floor. A block is never routed around, and a floor is never lowered.
- [ ] Fields: source, what is unreachable, reason, 2 or 3 examples, date found, owner, recheck date, quick actions, pillar, rank.
- [ ] Owner and recheck: a failed or timed-out read is the queue's, rechecked the next night; a college held under a floor is Sky's until the reader or matcher fix lands; a pause line is Sam's, rechecked each firing. Never "for a person" with no owner and date.
- [ ] Where they live: the generator `kb/_collect_hunts.py` writes `kb/status/collect_hunts.json` (any run may build it; only `main` commits it, through `commons-data-main.yml`, and no PR does: Sam, 2026-12-03, 5:23 AM PT), shown at `#collect/hunts` and in the Commons sidebar (PR #4077). Until #4077 is on `main`, the handoff or night section carries a *Hunt rows* table with the same fields.
- [ ] Ranking: hunt rows are ranked Collect items in Sam's lightning round (Dec 2, 4:38 AM PT). An unreachable source is a hunt row in the Commons sidebar (4:37 AM PT).
- [ ] A PR that adds a wait or hold without a hunt row is a blocker on COBIx's check (Dec 2, 4:46 AM PT).

## At a hold
- [ ] Say what the hold protects, and check that thing exists. A hold on a college with nothing loaded protects nothing.
- [ ] Is it a hard stop (a person's save, a wrong-document page, student data) or a stale note? Stale notes never hide data: load it with the flag.
- [ ] A held row shows its date, who set it and its recheck date, and has a hunt row. No recorded outcome by that date reads "outcome not recorded".
- [ ] A person's save is terminal; a model's pick never overrides it.

## Before raising a question to Sam
- [ ] Open 2 or 3 real records or pages. Is it a stale note, a wrong source, or data we already hold?
- [ ] Put the examples in the ask: ids, file:line, live counts.
- [ ] Give your recommendation, then one or two options, then the question.
- [ ] If it is false, fix it or send it to Sky; do not queue it. If the options ran out (COR hunting), the row says so with examples.

## Weekly self-sweep
- [ ] **Applied vs approved:** for each approved change this week, check live that it landed (rows, counts, page text).
- [ ] **By-hand job freshness:** list every dispatch-only workflow or manual step a gate depends on, with its last run. Run it, or show its age.
- [ ] **Hard-coded figures:** search pages and builders for typed-in counts; replace each with a computed one or an "as of" with its source.
- [ ] **Receipts vs live coverage:** for every college a receipt calls done, compare to the live Active-program gap. List the colleges where the gap is above zero.
- [ ] **Holds and queue rows:** any with a past date and no outcome, or contradicted by loaded data.
- [ ] **Tests that pin the old answer:** any fixture or live-data test that would fail if the fix landed.
- [ ] **A hunt row on `main` is never rewritten (Sam, 2026-12-16):** a changed exit test, scope or owner is a new row (`kb/hunt_rows.py add --replaces`) or a recorded fold; `tests/hunt_rows_no_rewrite_test.py` fails a pull request that edits `leaves_when`, `frees` or `owner` in place. Recheck dates and notes change freely.
- [ ] **Quiet blockers:** any wait or hold with no hunt row, or a hunt row past its recheck date (Sam, Dec 2, 4:46 AM PT).
- [ ] Report findings only, with 2 or 3 examples each, to COBIx. No PRs from the sweep itself.
