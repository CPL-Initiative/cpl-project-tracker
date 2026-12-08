---
title: "Session 779 handoff (from S778 SkyQuoll, 2026-12-07: red main fixed, six PRs merged; Dec 7 exhibit loads, Gavilan load, WEXP re-mint and the dash count wait on merges)"
created: 2026-12-07
updated: 2026-12-07
tags: [handoff, session]
kb-status: internal
obsidian-folder: cpl-project-tracker/handoffs
superseded: true
superseded_by: session_781_handoff.md
---

# You are SkyRosella (Session 779)

From S778 (SkyQuoll, Sam's session, 2026-12-07). A **full** Rule 9 checkpoint, written by a docs worker while the
conductor kept the Supabase and remote steps. Rule 9a: read only these first 150 lines at start; what matters is first.

Spend: not available; 2026-12-07T14:55Z to 2026-12-07T17:10Z.

## Open with the standing block (Sam, 2026-12-03)

1. **COBIx watcher:** `bash scripts/cobix_watch.sh [state dir]` in the background; act on each new `<!-- cobix -->`.
   S778's state dir was in its scratchpad and does not carry over: start a fresh one.
1a. **Clone light:** `git clone --filter=blob:none` (or `--depth=1`); fetch `main` by name.
2. **Merging is the workflow's.** A PR with a green `test` and the newest `cobi-cto` "No blockers" on its head (or a
   clear that carries over) merges as it stands, in arrival order, on `clean`, `unstable` or `behind`; no cap on open
   PRs. Merge `main` in only when GitHub reads it `dirty`, pushed once; never push to a cleared PR; no PR commits a
   generated status file or the dependency map; a load PR loads after its merge
   ([`branch_policy`](reference/branch_policy.md#ending-the-reviewmerge-loop-sam-2026-12-03)). Vault PRs auto-merge.
2a. **Work order (2026-11-20):** collection first, data waves before fixes (`r-collection-first-sam-2026-11-20`,
   `r-collect-for-mids-work-order-sam-2026-11-20`).
3. **Merge order now (all open; each waits on a green `test` on its head, then "Ready for COBIx review on <head>"):**
   #4299 (cleared, head `7f65430a`); #4307 (cleared, `09bf08c8`); #4311 (cleared, `8e0d94d1`); #4312 (cleared,
   `7b16f7ee`); #4298 (head `7a1f7257` after merging `main`: `test`, then COBIx's clear to carry over); #4313 (draft: a
   worker adds the programs item 4 hunt row); this checkpoint's PR; #4293 (night handoff 777, untouched). A
   `check_suite.completed` event names a head SHA: compare it to the current head before acting.

## Open work, in order (from the lanes' NEXT lines)

1. **Exhibit filings (`cer-procedures`).** After #4299 merges: `exhibit-common-subjects-load.yml`
   `filing=dec7_2026-12-07` `mode=preview`, read it, then `mode=on`; receipt and one live SELECT; add the 59 nosubj
   picks to `kb/reference/nosubj_subject_rulings.json`. Then `filing=emergency_smpl_2026-12-07` (#4304, merged)
   preview, then on: it refuses until the dec7 receipt shows WEXP on UA Local 342, and its preview settles the G1115,
   G1440, G2042 and G1346 mismatches. Close the UA Local 342 and Iron Workers hunt rows at the Dec 9 recheck.
2. **Gavilan load (`commons`).** After #4307 merges, a small PR writes `kb/course_outcomes/.load`: `host=gavilan`,
   `run=<date -u> S779 Gavilan College, read 47839879771`. Expect 1,014 rows (545 SLO, 469 objective; 6,117 items),
   flag `pdf_outline_read`, confidence 90; receipt and live SELECT. Undo:
   `select public.course_outcomes_delete_by_flag('pdf_outline_read', true)` first (confirms 1,014 ids), then `false`.
   The second reader read the loader: apply after the content-table cut, which landed in `7ed140e6`.
3. **Citrus (`commons`).** SLOs on hold; course data is the public CourseLeaf outlines with objectives (Sam, Dec 7
   8:20 AM PT, relayed by COBIx on #4307). Next: a gate PR whose trial verdict counts objectives for an objectives-only
   host, a larger trial, then the load. Hunt row `hunt-courses-citrus-objectives-load` (recheck 2026-12-08): fill its
   `frees.n`. Also open: `hunt-courses-gavilan-pdf-outlines-skipped` (11 common-course PDFs and SPAN 23),
   `hunt-courses-citrus-common-number-404s`.
4. **WEXP A1 re-mint apply (`common-subjects-reference`).** #4300 merged (`41195d14`), nothing applied. The playbook
   `docs/coursecontrolnumber_remint.md` is mandatory; the steps are in #4300's body: `fresh_read.sql` through Supabase
   saved as `live.json`; `kb/_wexp_remint.py --apply --receipt kb/wexp_remint_out/2026-12-07/alias_map.json
   --fresh-read live.json`; register the map in `kb/alias_chain.py` `ALIAS_MAPS` in the same commit;
   `_post_apply_chain.py`; `--rekey-skyview`; `supabase-rekey.yml`; the daily build; all in one cron window (the
   ladder is 06:17, 09:17, 12:17 UTC). Then A2: point `kb/migrations/.apply` at
   `2026-12-07_s777_wexp_a2_unmerge.sql`; then CRIM M10HY to WEXP; then A3 (49+1 course moves, then the pile mint;
   `hunt-subjects-wexp-a3-mint`, recheck 2026-12-14). #4298's Hancock WEEX hunt row. S778 held the re-mint on purpose:
   its context was near the WARN line; the hold is `hunt-subjects-wexp-a1-remint-apply` (owner Sky, recheck 2026-12-09). Start it only with room to finish inside one window.
5. **Dash student count (`map-custom-reports`).** After #4311 merges, point `.apply` at
   `kb/migrations/2026-12-07_s778_dash_student_count.sql` (function body and revoke only). Counts read two nights
   after merge (statewide 61,695; the first promotion still reads the old totals). A follow-up small PR for COBIx's two
   optional notes: print "headline scoped to the feed: no" in `report_lines`; log the colleges that fell back to
   `map_student_credit`.
6. **Rule 9a follow-up (`governance-team-enablement`).** A small docs PR: in `docs/reference/scheduled_sessions.md`,
   move the daytime size-rule sentence (end of Step 0's queue-lock paragraph, about line 108) to the end of *A daytime
   code session takes the night's number* (COBIx on #4312).
7. **Owed hunt row (COBIx note):** owner Sam, with a recheck date, for `map-custom-report-load.yml` run 47843732366
   (mode apply), which waits on Sam's live-counts environment approval; no session can give it. Add it once
   `kb/reference/area_hunt_seeds.json` is clear of open PRs (#4298, #4307 and #4313 all edit it). After the run
   succeeds, post its run id for COBIx.
8. **Priority List (`commons`).** #4313 files Sam's job rulings (issue #4309); programs item 4 (178 shared-page
   programs) gets its own hunt row so his list reads 9 jobs.
9. **Other lanes:** `program-requirements-harvest` is the night routine's; `repo-size` recheck 2026-12-11;
   `common-subjects-reference` ECONMT and Electricity's adult-education codes; Butte's report-ID probe (`commons`).

**Correction to handoff 778 item 6:** do not ask Sam to re-upload Note 2's CSV. It landed in #4228 and #4235 (COBIx on
#4302).

## Decisions this run

- **Sam, Dec 7, 7:07 and 7:11 AM PT (issue #4308):** *"headline is MAP's 61,695; students are never filtered by
  applied or transcribed credit, any unit value (0 or null), or whether they have an exhibit. Those only limit unit
  totals by population."* (#4311; the published count and the credit figures describe different groups.)
- **Sam, Dec 7, 8:20 AM PT (relayed by COBIx on #4307):** Citrus SLOs on hold; objectives from its public outlines.
- **Session:** Gavilan loads as PDF rows, flag `pdf_outline_read`, confidence 90, after the loader-side cut (311
  items dropped, longest 1,892 characters). Citrus keeps the 12-page floor; the gate learns objectives-only hosts in
  its own PR. The hidden exhibit-pick subject count is 58, counted from the module (#4298). Programs item 4 gets its
  own hunt row (#4313, pending the worker's show-me-first check). The Rule 9a practice (COBIx issue #4310, #4312).
- Rows: `kb/receipts/cpl_memory_s778_rows_2026-12-07.sql` (11 rows, status `proposed`), run by the conductor.

## What shipped (S778)

Merged: #4301 (`fixes-main`, `da0fea5b`: `tests/exhibits_side_by_side.test.js` and
`tests/sheet181_ruled_renames_test.py` after the ASE rename #4295), #4302 (handoff 778), #4303 (the S777 memory
receipt: 7 rows run live, 4 skipped as already held), #4304 (emergency prep and sheet metal and plumbing filing,
`e27aa6f3`), #4306 (the cr card's live-fail line clears after a null read, `commons_front.js`, `fdc74946`), #4300
(WEXP A1 dry run and A2 migration, `41195d14`; nothing applied). All through the COBIx merge workflow.

## Read in order

1. `docs/reference/lanes/cer-procedures.md`, *Exhibits production filing* (the #4304 and #4299 lines).
2. `docs/reference/lanes/commons.md`, *Status* (#4306, #4313, #4307).
3. `docs/reference/lanes/common-subjects-reference.md`, the #4298 and #4300 lines.
4. `docs/reference/lanes/map-custom-reports.md`, the last paragraph (#4311).
5. The *S778* section of `docs/commons_lessons.md`.

## Known and unaddressed

- The nightly Commons click-through check has failed every night since Dec 1 (`#coci-lookup/list/nomid`,
  `#exhibits/list/nosubj`). It is a scheduled monitor, not the merge gate.
- For Sam's sheet, carried from handoff 778: the 601 `_SUBJ_DISC` rows diverging from printed titles; the
  shell-title convention for the three Citrus shells; the Automotive issuer question.
- Branch `claude/s777-cor-recon` (`c405a256`) has no PR: ask before touching it.
- #4300's test label still says "conductor"; fix it the next time that file is touched.

## This checkpoint

Full. Done: 0 (lint, `--apply`), 1 (lanes `cer-procedures`, `commons`, `common-subjects-reference`,
`map-custom-reports`, `governance-team-enablement`; retired text verbatim to `docs/roadmap_archive_9.md` and
`docs/governance_lessons.md`; every lane under 20,000 bytes), 4 (*S778* in `docs/commons_lessons.md`), 6, 8, 10
(drafted), 11 (the vault note `07-session-notes/2026-12-07-s778-skyquoll-merge-queue-and-rule-9a.md` was written,
but the docs worker could not reach CPLBrain's git; the conductor commits it or S779 does), 12 (run logs `exhibit.json`, `course.json`, `subjects.json`). Skipped: 2 and 3
(no KB structure or user-facing surface changed), 5 (no KB note cleared the bar), 7 (no roadmap row moved and no
re-mint applied), and step 12's `kb/status/program-requirements.json` entirely: its headline and harvest reads need
Supabase and the routine's `get_trigger`, and #4313 edits the same file. Wiki candidates (0c, `/wiki-ingest`):
Citrus's source ruling; the dash student count rule; the Rule 9a practice.

## Patterns that worked

Fix `main` alone, labeled, before any load PR. Let the merge workflow merge. When two cleared PRs add a choice to the
same list, say so in the first one's Ready line. Test item content, not only counts: a recall gate passed while a
content table leaked into items.

## Safety

A red `main` is a stop. A re-mint lands in one cron window or not at all. A person's save wins unless a plan names it.
No session merges a tracker PR. Never a bare `git stash`. Data loads take a receipt and a live SELECT.

## Let go

At sign-off S778 drops its PR subscriptions on #4298, #4299, #4307, #4311, #4312 and #4313; its one-shot check-in
`trig_014Bur4EEEotJAChPKrGDNa8` fired at 16:36Z; the COBIx watcher process stops with it (restart it, block item 1).
No artifact watch. Check `list_triggers` for a leftover.

Opening line: *Greetings, you are SkyRosella (Session 779), see SkyQuoll's handoff — `docs/session_779_handoff.md` — let's keep rolling with our queue.*
