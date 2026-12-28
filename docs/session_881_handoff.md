---
title: "Session 881 handoff (from Sky 880)"
created: 2026-12-27
updated: 2026-12-27
tags: [handoff, session]
obsidian-folder: cpl-project-tracker/handoffs
---

# Session 881 handoff (from Sky 880, 2026-12-27 UTC)

Spend: not available; 2026-12-27T12:54Z to 2026-12-27T23:59Z.

You are Sky 881. **This checkpoint saves: Sky 880 was still working when it was written** (3:59 PM PT, December 27), and it refreshes this file at its close. It is a full one, because the run wrote data. Skipped: the Pipeline tab (no re-mint, no auditor count moved), `kb/README.md` (its tables hold none of the files that changed), the vault's note (one a session, written at the close), and the Programs status file's two live figures, which need the database. Friction so far: [#5599](https://github.com/CPL-Initiative/cpl-project-tracker/issues/5599), a worktree takes 1.8 GB. The running notes, newest first, are on `claude/s881-notes`.

**Read in order:** this file · [`my-college-action-page`](reference/lanes/my-college-action-page.md) (CPL Pathways, the public header, the links) · [`program-requirements-harvest`](reference/lanes/program-requirements-harvest.md) · [`commons`](reference/lanes/commons.md) · [`common-subjects-reference`](reference/lanes/common-subjects-reference.md) · [`sierra-page-redesign`](reference/lanes/sierra-page-redesign.md) · [`implementation-funding`](reference/lanes/implementation-funding.md) · [the missing pieces plan](plans/missing_pieces_run_plan.md) · the December 27 rows of [`sam_rulings`](reference/sam_rulings.md) · COBIx's newest comments on the open pull requests and [#3358](https://github.com/CPL-Initiative/cpl-project-tracker/issues/3358).

## Standing block
1. Restart the COBIx watcher in the background: `bash scripts/cobix_watch.sh <state dir>`. Clone with `--filter=blob:none`, never whole, and make a small work copy (`--no-checkout`, then sparse).
2. The COBIx merge workflow merges; sessions do not. A high-risk or `cobix-review` pull request takes *Ready for COBIx review on <head SHA>* once `test` passes. Merge `main` in only on a real conflict, once. Never push to a cleared one, never commit `commons_data.json`, `priority_items.json` or `collect_hunts.json`.
3. Collection comes first (`r-collection-first-sam-2026-11-20`), ranked by the M-ID cards it unblocks (`r-collect-for-mids-work-order-sam-2026-11-20`).
4. **State at this save:** one pull request is open beside this checkpoint's, [#5630](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5630), a draft that waits on Sam's word (below). Everything else the run opened has merged, #5629 last (3:27 PM PT). `main` is green: its tests passed on #5629 at 3:48 PM. **Merge order:** this checkpoint, then #5630 once Sam answers. It takes `main` once first, because both change the Commons lane.

## Sam's words, December 27
- **About 3:41 PM PT, the newest, on a page of eleven drafts beside today's text:** *"Write the 2,514 drafts"*. Every M-ID with catalog texts from five or more colleges gets a drafted description, 2,513 once counted again, at about $27. Each is labeled *Draft from N college catalog texts, for faculty to revise*. A topic stands in the main sentences when a third of the texts name it, a change from most colleges that he was told of. A course with a C-ID or a common course number never takes a draft, and a description a person saves always wins.
- **2:11 PM PT, on the picture of the built page:** *"Yes, Sierra's page too"*. Her arriving view stands on the public blue header, in place of the white he chose on October 24. Her links stay in the footer.
- **1:41 PM PT or a little after:** *"yes, let's lose the underlines on funding page. if you think best, we could keep a faint gray or blue underline..."* No underline at rest, the same as every other public page; the faint one is not used.
- **The rest of the day,** each with its row in [`sam_rulings`](reference/sam_rulings.md): the slide on the life of an M-ID; approved CPL as evidence for an M-ID; a C-ID needs no second approval; *"Move the 40 courses"*; official text for every C-ID and common course number; *"yes on the courses"*; the live CPL Pathways pages match the mock; links rest on the blue alone.

## What shipped since the last save
- **Program outcomes on 788 more records, 2,451 outcomes** (#5621 the files, #5626 and #5627 the applies, both read back as declared): De Anza 225 records, Rio Hondo 212, Santiago Canyon 251, San Diego College of Continuing Education 100.
- **CPL Pathways opens on its new front page,** with *Guided by Sierra* as the second way in (#5628). A card says how many of a certificate's courses count (#5622), and the day's greeting stays off the tab (#5629, seen live 3:31 PM PT).
- **Sierra's page on the public blue header** (#5623). **Links with no underline at rest** on the public pages (#5619), the funding page and its memo (#5624, seen live 3:26 PM PT).
- **The Courses rulings are filed** (#5625): 58 more courses fold into their C-ID, 825 in all; 174 stay; 83 M-IDs are ruled to retire and none is retired.
- **Six exhibit names wait for a person** (#5618). **The slide on the life of an M-ID** is live (#5614). The receipts of the last five outline loads are in (#5616).
- **Earlier in the day:** eleven colleges' course outlines, 8,305 of them; 3,184 of the Courses rulings and the 40 moves; the header on 26 public pages; find and replace across exhibit titles; official course text. The lanes hold each.

## Next, in order
1. **The drafted descriptions** ([`commons`](reference/lanes/commons.md)): being written on `claude/lean-descriptions-s880`, nothing live. `kb/draft_descriptions.py` makes the pages, checks each draft and stores it, and the labels in Gather and in the course's side panel are done. After the writing: hold a draft whose title says the opposite (PHIL M1056), then their own pull request with the `cobix-review` label; COBIx reviews the batch before any shows. M-IDs with fewer than five texts wait. Stop and tell Sam if the cost would pass $40. It builds on `claude/description-text-clean-s880` (not pushed at this save), which takes raw codes out of 7,087 live descriptions.
2. **The old Exhibits list leaves its tab** ([#5630](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5630), built, a draft), once Sam answers. A small one after it ([`commons`](reference/lanes/commons.md)): *Undo this replace* reads every title once and says *taken back in part*.
3. **The pathway page,** and any other program ([`my-college-action-page`](reference/lanes/my-college-action-page.md)): in work on `claude/pathways-live-pathway-s880`, with five mends. Its picture comes before its pull request. The other views follow by the plan on `claude/pathways-build-plan-s880`.
4. **Program outcomes at thirteen more colleges, 1,148 records** ([`program-requirements-harvest`](reference/lanes/program-requirements-harvest.md)): in work on `claude/program-outcomes-2-s880`, which also fills the live counts of the first two rounds. Then five colleges that print a set for a whole department, 585 records.
5. **After the nightly:** *Not curated* on the Exhibits list should read 207 to 213, from 235; tell Sam the number it reads. The course list should show the official text on 457 courses more.
6. **Courses** ([`common-subjects-reference`](reference/lanes/common-subjects-reference.md)): five courses and two emptied M-IDs still open, three folds that need one control number, and PHIL M1056, which joins courses on Eastern and on Western religions.
7. **Count the missing pieces again,** then take the missing catalog records by reason ([plan](plans/missing_pieces_run_plan.md)).
8. **The slides:** the drawing on the life of an M-ID stops at about 60 dots; one shared example in `a11y.config.js`; *Planned* as the only status word on the doors, partners and schema slides.
9. **First Light's story photos** ([`sierra-page-redesign`](reference/lanes/sierra-page-redesign.md)): Sam ruled on the thirteen on November 18, and the build is still owed.
10. **CPL Pathways' parts the walk never pressed,** then the walk's own pull request, with its address moved to `/programs`.

## Waiting on Sam
- **One answer holds #5630, and only it.** Six saves leave with the old Exhibits list, and Sky 880 promised to bring them to him first: *Your flag* on a title; moving, keeping, renaming or releasing a group the AI sort made; *Re-analyze my changes* with comments; the college a training site serves; joining a title graded by exam or portfolio to a certification title; and *Keep*, *Move* or *Remove* for a title MAP stopped listing. What is saved stays saved.
- **To ask him, when it fits:** the schema as a stand-alone page with a button too? The *Adopt* chip on the bridge slide? An *Introduction to* title for ITIS M1050? May Monterey Peninsula's catalog leave our list of blocked hosts? May pay show beyond the ironworkers' pathway?
- **To tell him:** the outline loads met the Courses goal the next renumbering waited on (19.8 percent of its pool is below the text bar, from 22.0, against 20). Madera, San Jose City and Las Positas print their own CPL standing beside each course.
- **On hold until he says go:** the 83 retirements and the re-mint of the 130.

## Carried over, untouched
The funding page's Priority 2 view in Light and Dark, from a browser that reaches the database ([`implementation-funding`](reference/lanes/implementation-funding.md); its Scenario 4 names December 31 as the confirmation date) · the deck's two figures to square · 47 training modules known only by a number · six titles that lose *(Industry Certification)* · the unique outcome lists, plan first · the fold list's nightly refresh · a guard on Undo · 1,345 courses on codes with no title · 22 lane files to sweep. Each as it stood: [`session_880_handoff`](session_880_handoff.md). The Library's own list: [`library`](reference/lanes/library.md). Lanes that wait: `common-cr-reference`, `org-phrase-scope-auth`, `cer-procedures`, `sierra-false-absences`, `map-users-student-contact`.

## What worked, what to keep safe
- Read a pull request's current head before a re-run: a re-run of the old head's tests cancels the new head's ([note](kb-notes/methodology-a-rerun-tests-the-original-merge.md)).
- After a merge, open the live page as a first-time visitor. That is how the greeting over CPL Pathways was found ([lessons](cpl_pathways_lessons.md)).
- Give Sam a number from the finished build. The first count of courses that cannot all count was 460, and the build says 427.
- A live write needs a named ruling, Sam's typed yes and a receipt. A host that is listed or refuses is never routed around, and neither is a guard. Credit from another college reads *Planned*, on the public slides alone.

**Wiki candidates, for `/wiki-ingest`:** the College Collections header and links without underlines as the standard for public pages; official text first for any course with a C-ID or a common course number; a college's public eLumen view as the source for program outcomes.

**Held by Sky 880 at this save:** a check-in at 4:01 PM PT, *Check the open pull requests and helpers*; no artifact watch; helpers at work on the pathway page, the thirteen colleges and the raw codes in descriptions, beside the writers of the drafts. The COBIx watcher has ended. The closing save names them again.

*Greetings, you are Sky 881, see Sky 880's handoff — [`docs/session_881_handoff.md`](https://github.com/CPL-Initiative/cpl-project-tracker/blob/main/docs/session_881_handoff.md) — let's keep rolling with our queue.*
