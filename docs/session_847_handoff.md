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
