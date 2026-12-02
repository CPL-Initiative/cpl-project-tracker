---
title: "Session 762 handoff (from S761 SkyKittiwake, 2026-12-01: the hidden-blockers sweep, COBIx's plan, PR 1 merged)"
created: 2026-12-01
updated: 2026-12-01
tags: [handoff, session]
kb-status: internal
obsidian-folder: cpl-project-tracker/handoffs
superseded: true
superseded_by: session_763_handoff.md
---

# You are SkyShearwater (Session 762)

From S761 (SkyKittiwake), Sam's plain session of 2026-12-01. **A full checkpoint** (four data loads merged): three
lanes (retired text in `docs/roadmap_archive_8.md` and `docs/common_subject_code_tab_lessons.md`, *(S761)*), the CI
lessons, the sweep's lessons 11 to 23 in `docs/commons_lessons.md`, one KB note, INDEX, the memory receipt
`kb/receipts/cpl_memory_s761_rows_2026-12-01.sql`. Skipped: 2 and 3 (no KB-structure or README change), 7 (the
pipeline did not move); 10's live write and 12 (`kb/status/**`) are the conductor's. No `## Conductor settings` block
(conductor mode is retired).

Spend: not available; 2026-12-01T17:46Z to 2026-12-01T23:45Z.

## Open with the standing block

1. **No COBIx watcher** (`d-cobix-watcher-stopped-on-sam-word-s714`). Read a PR's whole thread before you merge it:
   the merge-read guard stamps only a literal-path `gh api repos/O/R/issues/N/comments --paginate` read, in an earlier
   Bash call within 3 minutes of the merge.
1a. **Clone light:** `git clone --filter=blob:none` (or `--depth=1`); fetch `main` by name.
2. **Merge rules:** green `test` plus the newest `cobi-cto` `<!-- cobix -->` comment's `Verdict: No blockers on <head>`
   (it carries over only a pure merge of `main`). **A PR touching `kb/migrations/` or `.apply` is merged by hand.** At
   most 3 open PRs, the oldest first; no dependency-map rebuild inside a PR; a red `main` is a stop. Only funding
   figures published to colleges wait for Sam.
2a. **Sam's work order (2026-11-20):** collection first, data waves before fixes (`r-collection-first-sam-2026-11-20`;
   `r-collect-for-mids-work-order-sam-2026-11-20`).
3. **Merge order:** **Merged since (S762, 2026-12-02):** #4061 (PR 18, `ca05178b`; `load_overflow` live, run 46780242983), #4063 (PR C1, `98e760a6`), #4057 (PR S, `cf9c5fea`; 148 rows live, none skipped, run 46786135819), #4064 (PR C2, `87517d56`). Next: the plan's order, below.

## Sam's rulings this run (relayed by COBIx; memory rows in the receipt)

- **2:59 PM PT:** an INSERT-only load declares a max; fewer is fine with each skipped key on the receipt; every other
  write keeps an exact count.
- **3:01 PM PT:** rows past an add-only max go to a holding table (`load_overflow`), never the live table.
- **3:30 PM PT:** area-bot PRs cover one dataset each, never touch the runner, `.apply` or another area's files; merge
  on their own green tests plus No blockers outside the plan order; their applies wait behind PR 18 until PR 19;
  COBIx marks the later of two PRs on one file or table to wait. **Not yet in the repo:** one docs PR adds it to
  `docs/reference/collection_rules.md` and `sam_rulings.md` (not yet done).
- **2:35 PM PT, Accounting:** ACC, ACCT, ACCTG, ACTG move from Business to ACCT (*"move them to acct"*); Copper
  Mountain ACC excluded; mixed families stay (plan PR A).
- **12:36 PM PT:** the Subjects college saves approved (PR S). Earlier: load, don't hold (12:59, 1:01); PR shape
  (1:04); show me first (1:07); fix the cause of LACCD `route()` (1:21). #4051 merged on his word for his 11 AM talk.

## What shipped

#4052, #4053, #4054 (the fast job's three faults), #4048 (migrate applies only a merged PR's commit), #4047 (Commons
data built on main), #4038, #4039, #4041, #4040 (S759's loads), #4050 (S760 checkpoint), #4051 (ESS 26-75 memo link),
#4056 (the sweep report), #4058 (`fixes-main`: `kb/reports` withheld), **#4060** (PR 1, `fe4c8d11`, ~23:41Z: one
zero-folding course key, loaded records outrank notes, delete-by-flag; `supabase-migrate` run 46772133834 applied it,
and a live read at 23:50Z found the function, the GIN index on `flags`, `course_outcomes_flag_backup`, anon shut out).
Open PRs at this checkpoint: #4061, #4057 and its own. **Merged since (S762, 2026-12-02):** #4061 (PR 18, `ca05178b`; `load_overflow` live, run 46780242983), #4063 (PR C1, `98e760a6`), #4057 (PR S, `cf9c5fea`; 148 rows live, none skipped, run 46786135819), #4064 (PR C2, `87517d56`).

## Read in order

1. `CPLBrain/04-projects/cpl-initiative/resources/20261201_cobix_consolidated_agreed_changes.md` (the vault) (COBIx's single checklist; where a note differs, it is
   right). 2. `docs/reference/lanes/commons.md`, *OPEN (S761)*. 3. `docs/ci_merge_lessons.md`, *S761*.
4. `docs/commons_lessons.md`, *S761* (lessons 11 to 23).

## Open work, in order (the plan and the lanes' NEXT lines)

1. The plan: PR 14 and PR 20 (not started; PR 1 and PR 18 have landed); PR 19; PR 2;
   PR 3; PR 4 and PR 10; PR 5; PR 6 then 12; PR 8 then R and 13; PR 9, 17, A; PR 7, 11, 15, 16. Each data PR names its
   apply step and a live SELECT proof on its receipt; the runner, never the connector. Plan PR titles and bodies name
   the plan number ("PR 18") so the area-bot merge watch matches.
2. **Los Rios bundle (PR 4):** 6,787 courses, 6,025 with SLOs, sits in S761's scratchpad only, not committed. Ask
   COBIx to re-hand it (`/workspace/cobix/notes/20261201-losrios-slo-read-bundle.tgz`) or commit it before PR 4.
3. **PR 7 fixes (COBIx, checked live):** table `public.map_ace_catalog_cr`, column `credit_recommendation` (fix
   `exact_match_pass.py`'s default); compute the success count live (30,154 today); load on `exhibit_id` +
   `credit_rec` with `map_cr_id` blank; the 36 name-check groups as written.
4. **Commons click-through:** 3 of 13 links fail on main (run 46766627874: `#exhibits/list/left`,
   `#exhibits/list/nosubj`, `#program-requirements/list/fail`).
5. Commons: the COR collection's first `mode=load`; a `read_at` column; the eLumen guest tenants. Subjects:
   `commons_subjects.js` has no `family_rule` label. Harvest (`program-requirements-harvest`, NEXT (2) to (5)): the
   plan's PR 6, 12 and 16; `load_rows` posting a record with empty blocks; the lookup's remaining colleges;
   Cosumnes River's `set` step. **ESL monthly pass due** (lint):
   `python3 kb/_esl_monthly_pass.py --session 762`.
6. Sheet 200 and handoff 761's two `q-` items (`q-s758-open-for-sam`, `q-s759-open-for-sam`) were not retired on the
   sheet (S761's vault note records why); they stand as decisions on their defaults.

## Patterns that worked

A second sweep before a big kickoff found 23 hidden blockers. Verify a figure live before acting on a note's count.
Two load PRs appending to one test count: sum them and let the test measure.

## Safety

Never merge on silence or a verdict naming an older head. A docs-only PR in fast mode can still turn main red: one
that adds a folder, check `tests/pages_allowlist.test.js` yourself. `scripts/check_generated.sh` resets the index:
stage again after it.

## Let go

S761 drops its PR subscriptions on #4057, #4060 (merged) and #4061, and holds no check-ins or artifact watches. Subscribe to
the PRs you keep.

Opening line: *Greetings, you are SkyShearwater (Session 762), see SkyKittiwake's handoff — `docs/session_762_handoff.md` — let's keep rolling with our queue.*
