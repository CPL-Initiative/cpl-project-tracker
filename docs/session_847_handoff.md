---
title: Session 847 handoff (Sky 847)
created: 2026-12-20
updated: 2026-12-20
tags: [handoff, session]
kb-status: internal
superseded_by: none
---

# You are Sky 847

Sky 846 wrote this at its full checkpoint (c1, about 140,000 tokens left). An earlier version of this file called itself an emergency checkpoint: that alarm came from a stale context reading taken just after the first compact. This version replaces it.

Spend: not available; 2026-12-19T21:30Z to 2026-12-20T01:10Z.

## Standing block

1. Restart the COBIx watcher: `bash scripts/cobix_watch.sh` in the background, and act on each new `<!-- cobix -->` comment.
1a. Clone `cpl-project-tracker` with `git clone --filter=blob:none`, never a full clone.
2. Merge rules (Sam, 2026-12-03): the COBIx merge workflow merges; sessions do not. A high-risk PR needs `test` green and COBIx's "No blockers" naming its head; a low-risk PR needs `test` green and no draft. Never push to a cleared PR (a follow-up is a new small PR), and no PR commits a generated status file.
2a. Work order (Sam, 2026-11-20): collection first; data waves before fixes.
3. Merge order now: #5156 (this handoff), #5157 (Commons lane and two memory rows), #5158 (the docs index Start here block), #5159 (Accept the rest waits on its AI Assist note), #5161 (a Confirm or Edit on a held lists row clears its hold). All low-risk. #5159 and #5161 touch different parts of `commons_canonical_lists.js`; if the second goes dirty, merge `main` in once.

## What shipped (S846)

- #5147: `#commons/lists` saves Subjects and CRs through `commons_save.js` (P0.3).
- #5150: fixed a red `main` (the publish line for `commons_save.js`; floors for 300 more test files in `tests/check_floor.json`).
- #5151: Commons lane catch-up and two memory rows. #5153: salvaged the S842 and S843 checkpoint docs (#5133 and #5135 closed).
- #5152: `commons_assist.js`, the AI Assist grouping rules (P0.4a), and `kb/title_abbreviations.json`, shared with the CR build.
- #5154: the AI Assist lightning round in the lists sidebar (P0.4b), COBIx No blockers on `7eda5770`.
- The #5145 live policy check is posted on #5145. #5148 (the S845 handoff) merged.

## Read first

1. `docs/reference/lanes/commons.md` (the retirement plan P0 lines) and `docs/reference/commons_views_retirement_plan.md`.
2. `docs/reference/lanes/common-subjects-reference.md`, *The misfiled-subject re-mint*.

## Open work, from the lanes' NEXT lines

1. **Commons (P0.4c):** Copy prompt and grouping on the lists tabs that have no save adapter yet. Then the remaining retirement PRs in the plan's order.
2. **Common subjects, the misfiled-subject re-mint:** step 1 is done (the re-key and migration ran at 19:53Z on Dec 19; S844 recorded the live SELECT in `kb/misfile_remint_out/2026-12-19/apply/live_select.json`). Next: (2) the pile-mint guard in `kb/_pile_mint_dryrun.py`; (3) `course_discipline` in `kb/_content_remint_apply.py` files a split member by its local code alone (S846 read it: `res.of(college, subject)` with no title check; the SLPA M1042/M1043 Cerritos case); (4) the split list for Sam. These are re-mint tools: the playbook in `docs/coursecontrolnumber_remint.md` is mandatory.
3. **Memory Phase 1:** the INDEX Start here block is #5158. The `docs/memory/cpl_memory.md` digest is not built. S846 found why it is more than a script: the tracker repo is public, the table holds 4,617 rows (1,499 verified), all marked internal, so a full export is a disclosure decision; the docs lints (`american_spelling`, `house_voice`) would read every row's wording; and a fresh export needs a database-secret workflow, which is high-risk. Pick a scope (for example verified decisions and pitfalls, titles and slugs, with an email and phone scrub) and record it as a decision before building. Rulings parity (299 of 372 rulings lack a row) is not started.
4. **Program requirements harvest:** Monday Dec 21's rotation, as the lane's NEXT names it.
5. **Library:** the hero still sizes from the window when the Ask Sierra sidebar is open.

## Lessons from this run

- Record test floors under Node 20 (the CI version) with `CPLBrain` and `cpl-knowledge-base` moved out of the way; otherwise floors read high and CI fails the ledger (`p-ledger-floors-node20-no-siblings-s846`).
- The context meter can read the pre-compact transcript right after a compact. Measure again with `kb/_context_budget.py` before acting on an emergency.
- A handoff PR needs `python3 kb/_build_docs_index.py` like any doc.

## Checkpoint steps skipped

The Pipeline tab (no re-mint or auditor count moved this run), `kb/README.md` and `README.md` (no structure or surface change), a new kb-note (the lessons went to `docs/commons_lessons.md`), and the `kb/status/*.json` run logs (the harvest and the references' status files were not touched this run; the Commons tab reads an old one as stale, which is true).

## Relay to Sam

- Revoke the GitHub token that sits in a remote URL on his machine (still open from S845).

## Let go

S846 drops its PR subscriptions and its check-in at sign-off, naming them here: #5156 to #5161 and the 01:30Z check-in `trig_017HcDPzo2x7oRmpfv14aAKg`.

## Night run (S847n), 2026-12-20

**The 06:12Z firing** (the night's first; lock `S847n 2026-12-20T06:12Z`, taken fresh and released at the end). No session was live at 06:13Z: the newest open PR (#5165) last moved at 04:15Z and no run was in flight. Sky 847 had merged #5160, #5163 and #5166 since this handoff, so the firing ran as S847n. Dashboard: `daily-dashboard.yml` dispatched at 06:13Z (run 50589949187), since Dec 20 UTC had no run. That run failed at its push to `main` (a second rebase conflict: this firing's merges landed on `main` while it rebuilt; nothing was pushed). A fresh run was dispatched at 06:52Z (run 50593312536); the next firing reads its result and dispatches once more if Dec 20 UTC still has no good run.

Mode: one session, tail mode. Programs ready to read 3 (floor 25; 30 more wait on a reader change), so no capture and no paid read; no outline host with 400 pages due; Saturday in Pacific, so no rotation. 167 of 229 hunt rows were past their recheck date.

Open PRs, each disposed:
- #5165 (COBIx's 15 rulings of Dec 19; its `fast` job failed on a stale docs index): ported as **#5168** with the index rebuilt, merged; #5165 closed with a pointer.
- #5131 (S842's Canonical Lists look, Sam's approved mock; `test` failed a day on two missing publish lines): ported as **#5169** onto `main` with the publish lines and one test stand-in fixed, merged; #5131 closed with a pointer.
- #4726 (S803n's sibling-page split, a draft since Dec 13): closed with a pointer to `hunt-programs-job4-item4-shared-pages`; the code stays on its branch.

Work, in order:
- **Outlines (step 11).** City College of San Francisco's new-only reread, as the helper printed it: read 50590147000 (8 asked, 8 answered 200, 7 print SLOs, ENGL 1B prints an empty section), load 50590691793 inserted 7 and kept 1,419. Live at 06:28Z: 1,428 SLO rows for the college (1,421 before); 140,750 in the table. **#5167**, merged. Undo: the receipt's delete of ids 154845 to 154851. Then Glendale's full eLumen guest read, which S841n's hunt row named as today's first outline run: run 50590492013 on `claude/s847n-glendale-guest-read`, in flight at 06:50Z; the next firing loads it. Two reads on two hosts in one UTC day: the first asked for 8 pages.
- **Contacts (step 8).** Today is a UTC Sunday and the weekly read had not run since Nov 15. Read 50590981964 (15 colleges), records written from the page windows, apply 50592210285: 4 new (Feather River), 36 seen again, 0 gone. Live at 06:41Z: 305 people at 77 colleges. Antelope Valley and Foothill were held out so nobody was marked gone on an unread page. **#5171**, merged.
- **Credentials (step 10).** Microsoft, Cisco, NVIDIA, Databricks, CompTIA, ISC2 and ISACA read. Five Cisco certifications added (three AppDynamics, Customer Success Manager, Renewals Manager); the other six unchanged; catalog 7,506 to 7,511. No material event. **#5170**, merged.
- **Steps 6, 7 and 9, read live at 06:27Z.** Library: six requested rows, none newer than Dec 16; S841n read each as waiting on its requester's press, and that was not read again. Exhibits rules: the one request is built (#4293). Re-analysis: both requests are done.

Hunt rows:

| Row | What | Owner | Recheck |
|---|---|---|---|
| `hunt-contacts-weekly-read-missed-five-sundays-s847n` (new) | The weekly contacts read missed five Sundays, cause not traced; seven colleges owed a reread | The CPL queue | Dec 27 |
| `hunt-hunt-rows-167-past-their-recheck-date-s847n` (new) | 167 of 229 hunt rows are past their recheck date | Sky (Programs) | Dec 21 |
| `hunt-courses-ccsf-248-no-slo-split` | Tonight's reread result; in #5167 | Sky (Courses) | Dec 27 |
| `hunt-courses-elumen-guest-glendale` | Read 50590492013 in flight; load owed | Sky, as Sam's eLumen delegate | Dec 20, next firing |
| `hunt-programs-job4-item4-shared-pages` | #4726 closed with a pointer; the shared-list record not sized | Sky (Programs) | Dec 27 |
| `hunt-programs-job4-item2-filed-not-live` | Read, not worked: robots hold and COBIx's hold unchanged | The CPL queue | Dec 27 |

For the next firing: load Glendale (pull the branch, standing test, dry run, PR, `.load`); read the dashboard run; merge or fix #5172 (this section) if `test` has not cleared it; work the Dec 20 hunt rows owned by Sky (Programs), oldest first. Monday's rotation is the first firing of Dec 21 Pacific, as the harvest lane's NEXT names it.

Checkpoint, light: no vault note (a night firing writes none; the vault's rule of Dec 19), and `kb/README.md`, the Pipeline tab and the roadmap rows were not touched. Let go: this firing held no PR subscription, no check-in and no artifact watch.

Mode: single (3 programs ready, floor 25; 0 outline hosts at 400 pages; 167 hunt rows past date). Serving model: not measured: no get_session; configured: claude-fable-5-2. Cost: ~$ not measured + $0 paid reads; 06:12-07:05 UTC. Collected: 0/0 program rows; outline rows 7; contacts 4 new. Substantive PRs merged: 5 (#5168, #5169, #5167, #5170, #5171); this section's #5172 was in CI at the end. Waiting on COBIx: none. Hunt rows added: 2.
