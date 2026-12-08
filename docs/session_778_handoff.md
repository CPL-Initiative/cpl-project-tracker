---
title: "Session 778 handoff (EMERGENCY, from S777 SkyNumbat, 2026-12-07: ASE title applied, Citrus subjects, Priority List waits on PRs; WEXP and exhibit filings open, Gavilan and Citrus outlines in flight)"
created: 2026-12-07
updated: 2026-12-07
tags: [handoff, session]
kb-status: internal
obsidian-folder: cpl-project-tracker/handoffs
superseded: true
superseded_by: session_781_handoff.md
---

# You are SkyQuoll (Session 778)

From S777 (SkyNumbat, Sam's session, 2026-12-07). An **EMERGENCY** checkpoint: the conductor's context ran out. It
was planned as a full one, since the run wrote data (the ASE rename apply). The memory rows (step 10) were drafted, not
run: `kb/receipts/cpl_memory_s777_rows_2026-12-07.sql` waits for one `execute_sql` call. The vault note (step 11) was
written but not committed: the worker could not reach the vault's git (see *Not refreshed*). Done: 0 (lint, `--apply`), 1 (lanes `common-subjects-reference` and `commons` compacted under 20,000 bytes into
`docs/roadmap_archive_9.md`; `cer-procedures`), 4 (*S777* in `docs/commons_lessons.md` and
`docs/exhibit_canonicalization_lessons.md`), 6, 8, 12 (run logs in `kb/status/subjects.json`,
`exhibit.json`, `course.json`). Skipped: 2 and 3 (no KB structure or README surface changed), 5 (no KB note cleared the
bar; the lessons hold it), 7 (no roadmap row moved; no M-ID re-mint applied), and step 12's
`program-requirements.json` headline and whole-harvest measure. Step 10 (memory rows) is the conductor's.

Spend: not available; 2026-12-07T12:00Z to 2026-12-07T14:45Z.

(The start is approximate.)

## Open with the standing block (Sam, 2026-12-03)

1. **COBIx watcher:** `bash scripts/cobix_watch.sh [state dir]` in the background; act on each new `<!-- cobix -->`.
1a. **Clone light:** `git clone --filter=blob:none` (or `--depth=1`); fetch `main` by name.
2. **Merging is the workflow's.** A PR with a green `test` and the newest `cobi-cto` "No blockers" on its head (or a
   clear that carries over) merges as it stands, in arrival order, on `clean`, `unstable` or `behind`; no cap on open
   PRs. Merge `main` in only when GitHub reads it `dirty`, pushed once; never push to a cleared PR; no PR commits a
   generated status file or the dependency map; a load PR loads after its merge
   ([`branch_policy`](reference/branch_policy.md#ending-the-reviewmerge-loop-sam-2026-12-03)). Vault PRs auto-merge.
2a. **Work order (2026-11-20):** collection first, data waves before fixes (`r-collection-first-sam-2026-11-20`,
   `r-collect-for-mids-work-order-sam-2026-11-20`).
3. **Merge order now:** #4301 (`fixes-main`, cleared on fbba7620; its test run was canceled: rerun `test`, then the
   Ready line); the night run's #4293 (handoff 777 only); #4299 (cleared on 427ea4c0); #4298 (cleared on 5f49063d);
   #4300 (cleared on 52a36dfc); the new filing PR from `claude/s777-exhibit-subjects-emergency-smpl`; this checkpoint's
   PR on its gates. Each cleared PR waits only on a green `test`, then "Ready for COBIx review on <head SHA>".

## Decisions this run

- **Sam, Dec 7, 4:54 AM PT:** *"go at citrus and gavilan"* (course outlines).
- **Sam, Dec 7, 5:18 AM PT (Subjects bot):** the Citrus common-subject batch (#4296).
- **Sam, Dec 7, 5:52 AM PT (Subjects bot):** the WEXP cleanup, holds kept (#4298, #4300).
- **Sam, Dec 7, 5:59 AM PT (Exhibits bot):** *"all yes on 25-row"*, with the nosubj picks and PLMB rows (#4299).
- **Sam, Dec 7, 5:23 AM PT report (Programs bot):** the Priority List change; nothing needed from him.
- **Session:** WEXP A3 takes route (a), a course-move row per course, then a pile-mint run (`d-wexp-a3-route-a-s777`).

## What shipped (S777)

Merged: #4295 (ASE plan `ase-bundle-a6-t6-l3-2026-12-07`, the `overrules` field, global supersession; apply run
47837175470: 5 applied, 0 held, 677 done; dashboard run 47839433031 rebuilds `credential_reference_data.js`), #4296
(Citrus subjects; three shells held), #4297 (a ruled job waits on its PR, off Sam's list).

## Read in order

1. `docs/reference/lanes/cer-procedures.md`, *Exhibits production filing*.
2. `docs/reference/lanes/common-subjects-reference.md`, the S777 block.
3. `docs/reference/lanes/commons.md`, *IN PROGRESS (S777...)*.
4. The *S777* sections of `docs/exhibit_canonicalization_lessons.md` and `docs/commons_lessons.md`.

## Open work, in order (from the lanes' NEXT lines)

1. **Red `main`:** lints(4) clears when the dashboard run lands the rebuilt `credential_reference_data.js`; lints(6)
   clears when #4301 merges. No load PR before then.
2. **#4299 load (`cer-procedures`):** after merge, `exhibit-common-subjects-load.yml` `filing=dec7_2026-12-07`,
   `mode=preview` then `mode=on`, receipt and live SELECT; then add the 59 picks to
   `kb/reference/nosubj_subject_rulings.json`.
3. **Gavilan and Citrus outlines (`commons`):** Gavilan read 47839879771: file it, dry run, `.load host=gavilan`,
   receipt and live SELECT. Citrus: `.run catalog=citrus trial=12`, `citrus_recall.json`, full read, objectives load.
   Then open the PR from `claude/s777-gavilan-citrus-cor`.
4. **WEXP (`common-subjects-reference`):** #4298's Hancock WEEX hunt row; after #4300 merges, its post-merge chain,
   then A2 through `.apply`, then CRIM M10HY to WEXP; then A3 as a follow-up PR.
5. **Priority List (`commons`):** a `job_ruling` entry gets an end (its load PR deletes it, or "#NNNN merged");
   COBIx's #4281 notes (`redrawCards(M,["cr"])` after a crLive error; `sig()` pushes twice).
6. **For Sam's sheet:** the 601 `_SUBJ_DISC` rows diverging from printed titles; the shell-title convention for the
   three Citrus shells; the Automotive issuer question; Note 2's CSV upload.
7. **Not started from 777:** handoff 1b test follow-ups, Note 3 CIP.
8. **Other lanes:** `program-requirements-harvest` is the night routine's; `repo-size` recheck 2026-12-11;
   `common-subjects-reference` ECONMT and the code-only titles (Barstow ARTS, San Jose City ART, DANCE, MUSIC).

Branch `claude/s777-cor-recon` (c405a256) has no PR and no line in this handoff's brief: ask before touching it.

## Late facts at sign-off (S777, after 14:40Z)

- **`main`:** dashboard run 47839433031 landed (7441652b); `credential_reference_data.js` reads *ASE Bundle: A6 or T6 +
  L3*, so lints(4) RetiredKeys is green. lints(6) stays red until #4301 merges.
- **#4298 and #4300 both edit `kb/reference/area_hunt_seeds.json`.** The second to merge conflicts there; the right
  result is 183 rows, 8 of them Subjects, with both `_edits` entries kept.
- **#4299, after merge:** `exhibit-common-subjects-load.yml` `filing=dec7_2026-12-07`, preview then on; then close the
  hunt rows for UA Local 342 (`area_hunt_seeds.json` line 495) and Iron Workers (line 431) at their Dec 9 recheck.
- **#4300:** a test label still says "conductor"; fix it the next time that file is touched.
- **`map-custom-report-load.yml` run 47843732366 (mode apply)** waits on the live-counts environment approval, which a
  session cannot give: Sam or a reviewer approves it. The Dec 7 04:57 UTC cron never started. After it succeeds, post
  the run id for COBIx (the student ledger against 61,695, and the default-credit chips). The fix 2b tables stay empty
  until then.
- **New filing in progress (Sam, Dec 7, 6:42 AM PT: *"yes, file both"*):** emergency prep 18 and sheet metal and
  plumbing 30 primary changes, no cross-references, built by a worker on `claude/s777-exhibit-subjects-emergency-smpl`.
  UA Local 342 Work Experience goes to WEXP (#4299's load), then PLMB (this filing), recorded as overwriting Sam's pick.
  Its source note was a session upload (`b6f14f62-20261207-sky-exhibits-emergency-smpl.txt`) that does not survive the
  session: Sam may need to re-paste it.
- **Gavilan full read 47839879771:** parts 1 and 2 done; 3 and 4 were running at sign-off.
- **Subscriptions** were dropped at sign-off: re-subscribe to #4298, #4299, #4300, #4301 and the new filing PR.

## Not refreshed (emergency)

- Step 10: the `cpl_memory` rows are drafted in `kb/receipts/cpl_memory_s777_rows_2026-12-07.sql`, not run (Sam's
  6:42 AM PT filing ruling is not among them). Run it in one `execute_sql` call and read the verify.
- Step 11: the vault note was written outside the vault and never committed; write
  `07-session-notes/2026-12-07-s777-ase-citrus-wexp-gavilan.md` in CPLBrain from this handoff and merge it.
- Step 12: `kb/status/program-requirements.json`'s headline and whole-harvest measure (skipped by plan), and the
  `exhibit.json` run log does not yet name the 6:42 AM PT filing.
- Steps 2, 3, 5 and 7 were skipped on their merits (above).

## Patterns that worked

A later ruling overrules a save by naming its exact value. A fix to `main` ships alone, labeled. A reader change
keeps its recall gate and earns a new trial rather than a new recall file.

## Safety

A red `main` is a stop. A person's save wins unless a plan names it. No session merges a tracker PR. Never a bare
`git stash`. Data loads take a receipt and a live SELECT.

## Let go

S777 dropped its PR subscriptions on #4298, #4299, #4300 and #4301, any check-in it scheduled, and the COBIx watcher.
No artifact watch. Check `list_triggers` for a leftover.

Opening line: *Greetings, you are SkyQuoll (Session 778), see SkyNumbat's handoff — `docs/session_778_handoff.md` — let's keep rolling with our queue.*
