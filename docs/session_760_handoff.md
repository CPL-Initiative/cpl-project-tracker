---
title: "Session 760 handoff (from S759 SkyPetrel, 2026-12-01: the read ranking, the 377 saves applied, the merge machinery, a red main)"
created: 2026-12-01
updated: 2026-12-01
tags: [handoff, session]
kb-status: internal
obsidian-folder: cpl-project-tracker/handoffs
superseded: true
superseded_by: session_763_handoff.md
---

# You are SkyFulmar (Session 760)

From S759 (SkyPetrel), 2026-12-01. **A full checkpoint:** the run applied a Rule 10 data write (#4010's migration).
Written: lanes `commons` and `common-subjects-reference` (each under 20 KB; retired text verbatim in
`docs/roadmap_archive_8.md` and the subjects lessons, *(S759 checkpoint)*), the subjects lessons, a new
`docs/ci_merge_lessons.md`, a fifth instance in the KB note
`methodology-a-test-that-pins-a-generated-figure-fails-on-a-data-refresh`, INDEX, this handoff. Skipped: 2 and 3 (no
KB-structure or README change), 7 (the pipeline did not move), 10 (the conductor wrote the memory rows live), 12
(`kb/status/**` needs Supabase and `get_trigger`: not refreshed, do it at your first checkpoint).

Spend: not available; 2026-12-01T00:03Z to 2026-12-01T13:30Z.

**Folded in (S760):** the routine's own S759 checkpoint, #4034 (the 06:12Z run), is merged into this one: its harvest
lane and lessons, its archive block and `kb/receipts/cpl_memory_s759_rows_2026-12-01.sql` (8 rows, live since 12:40Z).
#4034 is closed as superseded; its handoff draft is not kept.

## Open with the standing block

1. **No COBIx watcher** (`d-cobix-watcher-stopped-on-sam-word-s714`). Read a PR's whole thread (`gh api ... --paginate`) before you merge it.
1a. **Clone light:** `git clone --filter=blob:none` (or `--depth=1`); fetch `main` by name.
2. **Merge rules:** a tracker PR merges on green `test` plus a `cobi-cto` `<!-- cobix -->` "No blockers" naming the
   current head (or a head that only merged `main` in). **Only funding figures published to colleges wait for Sam**;
   a migration apply and a delete merge on the check, behind the safety nets, and migrations apply only from `main`
   after the merge. **A red `main` is a stop:** fix it first (label `fixes-main`) before any new load PR. Once #4043
   merges, its workflows carry these rules.
2a. **Sam's work order (2026-11-20):** collection first, data waves before fixes (`r-collection-first-sam-2026-11-20`; `r-collect-for-mids-work-order-sam-2026-11-20`).
3. **Merge order:** the `fixes-main` PR (Open work 1); then #4043 goes to Sam; then #4008; then this checkpoint.

## Sam's decisions this run (verified_by Sam)

- **2026-12-01, 5:17 AM PT:** only funding figures published to colleges wait for him; migration applies and deletes
  merge on green `test` plus COBIx; migrations apply only from `main` after the merge; no *Fine* card for migrations;
  the safety nets (a backup copy, the undo line, hard stops on DROP, TRUNCATE or rows over the declared count, the brief
  listing changes to saves). `r-only-funding-waits-for-sam-sam-2026-12-01`.
- **In session:** COBIx's *No blockers* carries to a main-only merge; Sam does not review diffs; a red `main` is a stop;
  a fast set on PRs; no merge queue yet (*"Fine, no queue yet"*). `r-ci-fast-set-cobix-carryover-red-main-stop-2026-12-01`.
- **The noncredit saves:** *"Fine. Run kb/migrations/2026-11-30_s758_nc_subject_saves.sql"*; run.

- **In session, ~13:35Z, on CLAUDE.md over its 60,000-byte budget (65,018 bytes on #4043's head):** *"let .md go for now and we can clean up later."* The size cleanup is deferred: later open work, never a blocker.

Also recorded: `d-read-order-loaded-at-stands-for-read-date-s759`.

## What shipped

Merged by S759: #4011 (pin check), #4027 (COR read ranking: the newer read wins by date; the loader by the slices'
`at`, the readers by `loaded_at`; `kb/_outcome_read_order.py`), #4028 (seven-falses test after #4019), #4010 (377
noncredit saves). Merged by others or the routine: #4026 (S758 checkpoint), #4030 (the saves receipt), #4032 (Curate
date paces on the four dated references; two red tests). Also on main: #4013, #4014, #4015, #4017, #4022.

**The saves applied:** before-images read live and matched; Cerritos AED OLAD to VOCE and Pierce `OLD` takes OLAD (one
row each); 373 rows under `subjects-nc-s758@bot`; subject rows 60 to 433. The byte-order md5 `3df6db1f...` matched; the
file's own read-back sorts by `en_US` and gives `3ab63c3f...`, a sort difference only. Undo:
`kb/migrations/2026-11-30_s758_nc_subject_saves_rollback.sql`. Library record `cpl-pathways-partners-ppm-cvc-assist`
(team-only draft) filed from #4025's receipt.

## Open PRs

| PR | Head | What | State |
|---|---|---|---|
| #4043 | `7642af79` | CI fast set, `cobix-merge.yml`, red-main stop, migrate from `main` only | COBIx's 8 findings addressed; merge-rule tests read the moved passages; goes to Sam after a clean head |
| #4008 | (S759's merge of main) | Subjects rule families; *In the 377*: 349 in, 121 out, 4 the save wins | waits on green main + COBIx re-check |
| #4023 | `9f8189a8` | College-viewer set | COBIx's blocker; recommend closing |

## Read in order

1. `docs/ci_merge_lessons.md` (the S759 section).
2. `docs/reference/lanes/commons.md`: *RED MAIN*, *NEXT, course outlines (S759)*.
3. `docs/reference/lanes/common-subjects-reference.md`: *LIVE (#4010, #4030, S759)* and *OPEN (S759): #4008*.
4. `docs/reference/lanes/program-requirements-harvest.md`: the found-pages pass.

## Open work, in order (from the lanes' NEXT lines)

1. **Fix main (`fixes-main`):** `tests/commons_front.test.js`, `tests/commons_phase1_widget.test.js` (3 cases) and
   `tests/commons_page_clarity.test.js` read the live Collect series and went red at the 07:59Z census. Pin each to a
   committed fixture, all in one PR (a pair of test-fix PRs can deadlock).
2. **#4043, COBIx's re-review of 13:36Z (`Verdict: Blockers`)**, head `d3a70d24`. Blocker 1 (the deleted `gh()` and
   `pages()`) is fixed with an end-to-end `main()` test. Still open: (2) read the file `.apply` names at the head and
   run the hard stops and nets on its full text, rollback files included; (3) the over-count stop: each write followed
   by `GET DIAGNOSTICS n = ROW_COUNT` and `RAISE EXCEPTION` past the declared N, in one transaction, required at merge
   and enforced in `scripts/supabase_migrate.py`, which also refuses DROP TABLE, DROP SCHEMA and TRUNCATE; (4) strip
   comments, match quoted, aliased and ONLY targets, MERGE, ON CONFLICT DO UPDATE, EXECUTE and DROP COLUMN, require a
   backup named for the table written, fail closed on function calls; (5) `supabase-migrate.yml` applies only when
   `commits/{sha}/pulls` shows a merged PR into main. Notes: a verdict line in a code fence, `full_ok` needs all six
   lints and the suite, `cobix_pr_loop.md` points at the `Verdict:` line. COBIx does not merge it: it goes to Sam,
   who then adds `MERGE_BOT_TOKEN`. CLAUDE.md (65,018 bytes) waits: Sam, "let .md go for now and we can clean up later."
3. **#4008:** merge `main` once it is green, then COBIx's re-check on the new head.
4. **The found-pages pass** (handoff 759 item 3; harvest lane) and **the COR collection**: the first `mode=load` is
   unblocked by #4027 once `main` is green; the w0 dry test, then waves. Los Rios' Nov 28 SLO load and the eLumen guest
   trial shells with Palo Verde, one data PR each ($75 caps).
5. **A `read_at` column** on `course_outcomes`, filled from each read's `at`, the readers then ranking by it: a
   migration, which now merges on the check.
6. Person-confirmed leftovers: `commons_list.js` reads pair[1]; `college_briefing.js` and `map_team_queue.js` say
   *not yet confirmed*. ESL: the monthly pass is due (lint, 33 days).
7. **Later: CLAUDE.md back under 60,000 bytes** (65,018 on #4043's head; Sam: *"let .md go for now and we can clean up later."*). Further cuts touch
   lint-pinned sections; not a blocker.

## Sam's open questions (defaults stand)

The `counting_change` pace rule; the widget's 15px rows; `CONFIRM_BAR` 90; Taft 46197 against 16725. Row: `q-s758-open-for-sam`.

## Patterns that worked

Read a before-image live right before a guarded update; compare checksums in byte order; restamp a rule family's diff
after each merge of `main`; step back when another session (the 06:12Z routine run) works the same PR.

## Safety

Never merge on silence or a comment naming an older head. A person's save changes only by a guarded update with its
before-image. `scripts/check_generated.sh` resets the index: stage again after it. Write `collate "C"` into a
receipt's md5 read-back.

## Let go (at sign-off)

S759 dropped its subscription on #4043 and its check-in at sign-off; it holds nothing. Subscribe to #4043 and #4044.

Opening line: *Greetings, you are SkyFulmar (Session 760), see SkyPetrel's handoff — `docs/session_760_handoff.md` — let's keep rolling with our queue.*
