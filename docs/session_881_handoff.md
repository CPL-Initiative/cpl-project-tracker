---
title: "Session 881 handoff (from Sky 880)"
created: 2026-12-27
updated: 2026-12-27
tags: [handoff, session]
obsidian-folder: cpl-project-tracker/handoffs
---

# Session 881 handoff (from Sky 880, 2026-12-27 UTC)

Spend: not available; 2026-12-27T12:54Z to 2026-12-27T20:42Z.

You are Sky 881. **This checkpoint saves: Sky 880 was still working when it was written** (12:42 PM PT, December 27), and it refreshes this file at its close. A full one; skipped: the Pipeline tab (no re-mint), both READMEs and a new KB note (one rule joined an existing note); the vault note comes at the close. Friction: [#5599](https://github.com/CPL-Initiative/cpl-project-tracker/issues/5599), a worktree takes 1.8 GB. The running notes, newest first, are on `claude/s881-notes`.

**Read in order:** this file · [`commons`](reference/lanes/commons.md) · [`my-college-action-page`](reference/lanes/my-college-action-page.md) · [`program-requirements-harvest`](reference/lanes/program-requirements-harvest.md) · [`common-subjects-reference`](reference/lanes/common-subjects-reference.md) · [the missing pieces plan](plans/missing_pieces_run_plan.md) · the December 27 rows of [`sam_rulings`](reference/sam_rulings.md) · COBIx's newest comments on the open pull requests and [#3358](https://github.com/CPL-Initiative/cpl-project-tracker/issues/3358).

## Standing block
1. Restart the COBIx watcher in the background: `bash scripts/cobix_watch.sh <state dir>`. Clone with `--filter=blob:none`, never whole, and make a small work copy (`--no-checkout`, then sparse).
2. The COBIx merge workflow merges; sessions do not. A high-risk or `cobix-review` pull request takes *Ready for COBIx review on <head SHA>* once `test` passes. Merge `main` in only on a real conflict, once. Never push to a cleared one, never commit `commons_data.json`, `priority_items.json` or `collect_hunts.json`.
3. Collection comes first (`r-collection-first-sam-2026-11-20`), ranked by the M-ID cards it unblocks (`r-collect-for-mids-work-order-sam-2026-11-20`).
4. **`main` is mended** (#5615, 21:06Z): two tests of the Commons priority list read a live status file, and the day's outline loads met the goal they expected to be unmet; each now gives its own figures. **Merge order now:** #5614 (the slide on the life of an M-ID), cleared by COBIx · #5616 (receipts for what went live today), which takes its Ready line once `test` is green · #5618 (three narrow holds in the exhibit name check) · then the links without underlines (`claude/public-links-s880`).

## Sam's words, December 27
- **Newest, about 12:30 PM PT, on a private page:** *"the private page looks great. put it in the team library ..."* (the end is left out, because this repository is public). The record is in, for the team only, and its link never enters this repository.
- **Just after noon PT:** *"can you add a slide to illustrate the lifecycle of a MID, bot how it takes shape currently and is used and how in the future it is envisioned as the model curricula reference to submit a new CIDx application."* On its picture: *"lifecycle looks great!"*
- **About noon PT, on the reworded slide:** *"mock looks better. for the MID usage, add in if there is approved CPL at one or more colleges, which strengthens the case for it's use as a common course reference..."*
- **11:36 AM PT, on the slides:** *"just one thing has me a bit confused--your slide on 131 or 132 CIDs with descriptions and the whole description of how faculty approve and comparisons are made. I don't understand what you are referring to with the faculty approvals of CID since they have already been through an approval process and don't need another one. i'm probs just unclear what you are referring to so clarify."* A course with an approved C-ID counts with no new review. **On the pictures, the same message:** *"all the mocks with new headers looks wonderful!"* Sky 880 reads that as his yes to Sierra's blue header and to the live CPL Pathways pages following the updated mock, and told him so.
- **9:11 AM:** *"Move the 40 courses"*. **8:51 AM:** *"on the course descriptions, any time there is a CID or CCN, we just go with the official text. We only need to draft descriptions for MIDs and standalones."* **8:21 AM:** *"yes on the courses"*.
- **7:58 AM:** *"looks beautiful! yes, matching the mock is good. I think we can take off the underlines on the links and just rely on the blue to indicate clickable. will make things look cleaner"*. The morning's others are in [`sam_rulings`](reference/sam_rulings.md).

## What shipped
- **Courses:** Sam's rulings are live, 2,685 rows (#5598) and 499 (#5606), after #5600 took out the 451 he had saved himself that morning. His 40 moves are live too (#5607 filed them, #5612 wrote them): 51,189 rows in the table. #5580 filed the last two batches. **Official course text** (#5605): all 539 courses with a C-ID or a common course number show the official description word for word, in the course list from the next daily build.
- **Course outlines live at eleven colleges, 8,305 outlines:** Mendocino, Barstow, Woodland and Palo Verde (#5587 read them, #5601 their receipts), Imperial Valley and Madera (#5591, #5602), Yuba and College of the Canyons (#5608), Ventura, Moorpark and Oxnard (#5603). #5590 lets a course outside every program stand on its own state number.
- **The College Collections header** is live on the funding page (#5595) and 25 more public pages (#5609); Sierra's ridgeline logo is on every *Ask Sierra* button (#5597).
- **The slides:** courses joined to credentials (#5582), the interactive database schema (#5589), one shared course list and the three doors to it (#5604), an approved C-ID that counts with no new review (#5611), and approved CPL as evidence for an M-ID (#5613).
- **Find and replace across exhibit titles** (#5610), on the Exhibits list: every change shows before it is saved, 200 at a time, and its Undo goes title by title.
- **CPL Pathways mends:** a CPL chip keeps the reader's place (#5585), a pathway has an address to share (#5586), the front page shows its figures in 6 seconds, from 27 (#5588), and the first press on a program counts (#5592).
- **Also:** more exhibit names pass on evidence (#5583), a daily limit on the rows the public forms add (#5584), the note on why M-IDs exist (#5581), `main` mended (#5593), the first saving checkpoint (#5596).

## Next, in order
1. **The slides** ([`commons`](reference/lanes/commons.md)): #5614, the life of an M-ID: how it takes shape, how it is used, and one day the model curriculum for a new C-IDx application, marked *Envisioned* until the Academic Senate agrees ([strategy](kb-notes/mid-strategy-cpl-equivalency.md)). Then see it and #5613 on the live site. A small one after it: its first line says *one course descriptor*, the Senate's word, and the drawing stops at about 60 dots.
2. **After the 40 moves:** refresh the fold list with `kb/fold_rulings.py`, then `kb/_build_cid_pattern_folds.py --refresh`; #5616 carries their receipt ([`common-subjects-reference`](reference/lanes/common-subjects-reference.md)).
3. **The old Exhibits list and its side panel leave the tab,** now that find and replace is live. A small one with it: *Undo this replace* reads every title once, and says *taken back in part* when only some went back.
4. **The outline loads are done,** and #5616 carries the last five receipts with their live counts ([`program-requirements-harvest`](reference/lanes/program-requirements-harvest.md)).
5. **Program outcomes:** found at 22 of 25 colleges for 2,606 of 2,826 empty records (`claude/program-outcomes-s880`). The first three colleges up to the load, a second reader, then the load.
6. **The live CPL Pathways pages** ([`my-college-action-page`](reference/lanes/my-college-action-page.md)): first the mend of two claims the records do not prove (`claude/pathway-rule-s880`), then the front page and Sierra's guide (`claude/pathways-live-front-s880`), then the other seven views by the plan (`claude/pathways-build-plan-s880`). Sierra's own header, and the links without underlines, built and tested on `claude/public-links-s880`.
7. **Exhibit names:** after the nightly the *Not curated* filter should read about 207, from 235. Tell Sam then. The stricter check is built (#5618): six names wait for a person, and the plain reorder of Sam's July rule (*Floral Design Advanced*) still passes.
8. **Descriptions:** the writer skips the 539 courses with an official text, then a cheaper way before its cost goes to Sam (`claude/synth-descriptions-s880`).
9. **CPL Pathways' parts the walk never pressed,** then the walk's own pull request.
10. **A fresh count of the missing pieces,** then the missing catalog records by reason.

## Waiting on Sam
- **Nothing blocks.** If he corrects the reading of his 11:36 words, Sierra's page stays white with no header row, as he ruled October 24 and 27, and no new CPL Pathways view goes live.
- **To ask him, when it fits:** the schema as a stand-alone page with a button too? The *Adopt* chip on the bridge slide? An *Introduction to* title for ITIS M1050? May Monterey Peninsula's catalog leave our list of blocked hosts? May pay show beyond the ironworkers' pathway? The cost of the drafted descriptions.
- **To tell him:** the outline loads met the Courses goal the next renumbering waited on (19.8 percent of its pool is below the text bar, from 22.0, against 20). The renumbering itself still needs his go. Madera, San Jose City and Las Positas print their own CPL standing beside each course.
- **On hold until he says go:** the 83 retirements and the re-mint of the 130.

## Carried over, untouched
The deck's two figures to square · 47 training modules known only by a number · six titles that lose *(Industry Certification)* · the unique outcome lists, plan first · the fold list's nightly refresh · a guard on Undo · 1,345 courses on codes with no title · 22 lane files to sweep. Each as it stood: [`session_880_handoff`](session_880_handoff.md). The Library's own list is in [`library`](reference/lanes/library.md): Sam's look at the published Module 4.1, the human accessibility review, one live *Revise* on a piece never published, and My CPL Story's two buttons one pixel wide. Lanes that wait: `common-cr-reference`, `org-phrase-scope-auth`, `cer-procedures`, `sierra-false-absences`, `map-users-student-contact`.

## What worked, what to keep safe
- Before a write, join its keys to the whole table and read every field it outranks: 451 of the filed rulings were already saved ([note](kb-notes/methodology-live-curation-concurrency.md)).
- Open our own files, then one page, before a trial: that answered San Diego Continuing Education in a minute ([lessons](program_requirements_harvest_lessons.md)).
- A live write needs a named ruling, Sam's typed yes and a receipt. A host that is listed or refuses is never routed around. Credit from another college is named on the public slides alone; its papers stay in the vault.

**Held by Sky 880 at this save, by its notes:** a check-in at 21:24Z; the subscription its notes named was on #5610, which has merged; no artifact watch. The COBIx watcher has ended. The closing save names them again.

*Greetings, you are Sky 881, see Sky 880's handoff — [`docs/session_881_handoff.md`](https://github.com/CPL-Initiative/cpl-project-tracker/blob/main/docs/session_881_handoff.md) — let's keep rolling with our queue.*
