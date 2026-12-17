---
title: "Session 822 handoff (from SkyPhalarope, S821, Dec 16, 2026)"
date: 2026-12-16
tags: [handoff, session-822]
superseded: true
superseded_by: session_826_handoff.md
---

# Session 822 handoff (from SkyPhalarope, S821, Dec 16, 2026)

You are Session 822, **SkyDunlin**. S821 (SkyPhalarope, Sam driving, cloud, a conductor with workers) fixed the COBI
dash's College Activity table, made a pair apply retire the titles it empties, made hunt rows add-or-fold, and started
the Priority List's order of operations. This is a **FULL** Rule 9 checkpoint, fired by the context WARN line (105,000
tokens left).

Spend: not available; 2026-12-16T17:30Z to 2026-12-16T19:40Z. (The start time is approximate.)

**Refreshed:** the lint (0, and `--apply`), the lanes (1: `commons`, `program-requirements-harvest` and `cer-procedures`
compacted or rewritten, `map-custom-reports` for the dash), lessons (4: `ci_merge_lessons` and `commons_lessons`,
*S821*), the KB note (5: `methodology-a-rerun-tests-the-original-merge` extended), the index (6), this handoff (8), the
`cpl_memory` draft (10: `kb/receipts/cpl_memory/2026-12-16_s821.json`, 8 rows, for the conductor to run), the vault
note (11: `07-session-notes/2026-12-16-s821-skyphalarope-dash-table-hunt-rows-priority-order.md`, committed by the
conductor), `kb/status/exhibit.json` and the session fields of `kb/status/program-requirements.json` (12). **Not
refreshed:** step 12's headline pair, harvest row and the routine's `next_run` (no Supabase in the documents worker);
run `python3 scripts/queue_status.py --headline-sql` and `--harvest-sql` through the Supabase MCP, read
`get_trigger trig_01L8K64ZKYb5eALdT4HW6NAV`, then `--stamp --next-run <at> --headline <a> <c> <n>` and `--harvest
'<row>'`. **Skipped:** `kb/README.md` (2) and `README.md` (3), no structure or tab changed; the pipeline tab (7), no
re-mint ran; the §11 rows, no lane changed state; the decision sheet, no card changed
([Sheet 201](https://claude.ai/artifact/FXuX9xzXfgqKh6uytygjwz) stands, current). **Not on `main`:** #4928 (S820's
addendum to the 821 handoff) and #4929 (S819's night part `session_821n_2026-12-16.md`) are open, so neither is copied
here; the pointer line from the 821 handoff to the 821n file is still owed after #4929 merges.

## After the checkpoint: an EMERGENCY addendum (19:55Z, 48,581 tokens left)

The full checkpoint above ran at the WARN line. This addendum is the emergency one: only this handoff changed. Not
refreshed after the full checkpoint: the lane files, the lessons docs, the index, the vault note and the status files
(Program Requirements' headline pair, harvest row and next run were already not refreshed).

- **Sam's new rule (2026-12-16):** *"add just a bit on what the prs do so i know what's landing beyond the pr
  numbers"*. Every PR number in a status carries a few plain words on what it changes. It is in `CLAUDE.md` under
  Short replies (this PR) and in `cpl_memory` (`r-status-says-what-each-pr-does-sam-2026-12-16`). The nine memory
  rows of this run are live; the receipt's `ran` says so for the first eight.
- **The titles branch is pushed, with no PR:** `claude/default-credit-titles-s821` (36e35a6c on top of #4933's
  commit). After #4933 merges: `git rebase --onto origin/main 0bd47ced claude/default-credit-titles-s821`, force-push
  with lease, open as a draft, and mark it ready only once #4934's column is live (one SELECT on
  `information_schema.columns` for `default_credit_detail`).
- **The Priority List work is pushed and is draft PR #4937, not reviewed.** Branch
  `claude/priority-list-order-actions-s821` (head f16856b5); the worker's state is in
  `docs/notes/priority-list-s821-worker-state.md` on it. Review before marking it ready: gates computed from data and
  never typed, Disciplines to confirm first with the second mapped remint after it, both tests failing on a planted
  violation. The worker computed: Sources 118 of 118 (met), Disciplines 132 to confirm, Courses 980 of 2,622 below
  the text bar (gate 524), Programs 94.3% (gate 95%), Connect 65.5% (gate 80%), Credentials not measured until main
  rebuilds. Its readings to confirm against Sam's words are listed in the PR body. It also fixed the credential
  double count (223 shown, 221 real) in `kb/_build_it_ai_credential_catalog.py`. The lane's DECIDED line is owed.
- **PRs at sign-off, all open:** #4933 (the five College Activity table fixes; cleared, waits on a green `test`),
  #4934 (the `default_credit_detail` column; cleared), #4935 (hunt rows added or folded, and the compare-to-main
  test; cleared), #4930 (hunt list upkeep for Sierra and the two held exhibits; checks clean), #4936 (this handoff).
  #4934 and #4925 both re-point `kb/migrations/.apply`; the second to merge needs `main` merged in once.
- **Let go:** subscriptions to #4930, #4933, #4934, #4935 and #4936 were dropped at sign-off; no check-in is pending.

## Standing block

1. **Restart the COBIx watcher** in the background: `bash scripts/cobix_watch.sh [state dir]`, or search
   `commenter:cobi-cto updated:>=<today>` each turn; act on each new `<!-- cobix -->` comment.
   **Clone rule:** `git clone --filter=blob:none` (or `--depth=1`), never a full clone.
2. **Merge rules** ([`branch_policy`](reference/branch_policy.md#ending-the-reviewmerge-loop-sam-2026-12-03)): the
   `cobix-merge.yml` workflow merges, never a session, in arrival order, on `clean`, `unstable` or `behind`, no cap on
   open PRs. High-risk waits for COBIx's `No blockers on <head>` after a Ready line on a green `test`; low-risk merges
   on non-draft plus a green `test`. Merge `main` in only on `dirty`, pushed once. Never push to a cleared PR (a
   follow-up is a new small PR). No PR commits a generated status file or rebuilds the dependency map. A load PR loads
   after its merge. A red `main` stops every merge until a PR labeled `fixes-main` turns it green.
3. **Work order (Sam, 2026-11-20):** collection first, data waves before fixes, a fix ahead of a wave only when it
   blocks it (`r-collection-first-sam-2026-11-20`); collection fixes ranked by the M-ID cards they unblock
   (`r-collect-for-mids-work-order-sam-2026-11-20`). Sam's and the team's direct asks go first.
4. **Merge order now**, PR by PR:
   - [#4933](https://github.com/CPL-Initiative/cpl-project-tracker/pull/4933), the College Activity table (COBIx No
     blockers on `0bd47ced`): its `test` failed only on the stale-merge D7 check; one re-run is spent. It waits on the
     merge workflow's freshen step. Never push to it.
   - [#4934](https://github.com/CPL-Initiative/cpl-project-tracker/pull/4934), the `default_credit_detail` migration
     (COBIx No blockers on `0e64d244`): post the Ready line on a green `test` if the workflow asks. #4925 also
     re-points `kb/migrations/.apply`; the second to merge merges `main` once. **Done means live:** after
     `supabase-migrate.yml` applies it, one live SELECT shows the column, recorded on the receipt.
   - [#4935](https://github.com/CPL-Initiative/cpl-project-tracker/pull/4935), hunt rows add-or-fold (COBIx No
     blockers on `a86fa11c`).
   - [#4930](https://github.com/CPL-Initiative/cpl-project-tracker/pull/4930), the hunt list (low-risk; its `fast`
     job failed on the same D7 check and was freshened).
   - Then the titles draft: `claude/default-credit-titles-s821` (`36e35a6c`, local in the main checkout, not pushed):
     after #4933 merges, `git rebase --onto origin/main 0bd47ced claude/default-credit-titles-s821`, push, open as a
     draft; mark it ready only after #4934's column is live. If the branch is gone with the container, rebuild it from
     the `map-custom-reports` lane paragraph.
   - Then the Priority List PR from `claude/priority-list-order-actions-s821` (worktree `/home/user/wt-priority`).
   - This checkpoint's PR. S819's #4924, #4925, #4893 and #4929 are theirs; read and report, never push.
   **Merged this run:** #4931 (retire at source, `fa467357`), #4932 (the D7 count computed).

## Decisions Sam made this run (each has a drafted `cpl_memory` row)

1. **College Activity (2026-12-16):** *"Remove the yellow bar across the top so it matches the other dash tables."*
   *"Replace the Excel, CSV and JSON chips with the same single "Export Excel" chip the other dash tables use (keep
   Custom Report); CSV and JSON aren't needed."* *"Make every column sortable"*. *"A sort should only sort, and any
   filter chip needs a visible way to clear it."* *"replace "Set up" with the actual default from MAP"*.
2. **Default by title:** *"show MAP's own default credit as course and units, like "HEAL 100 3u and PE 100 2u", or "6u
   elective" when there's no course. When MAP has no title for a college, fall back to the unit text you already
   added. Keep the migration in its own small PR through supabase-migrate.yml"*.
3. **Hunt rows:** *"add a test that compares area_hunt_seeds.json to main and fails on any change to leaves_when, frees
   or owner unless the row has a matching _edits entry with a reason, and fix the hunt-row writer so it adds a new row
   or records a fold instead. Recheck dates and notes can still change freely."*
4. **Priority List:** *"anything that feeds a later item ranks above it. Disciplines to confirm goes to #1 because it
   sets the remint's quality, and Next big move: the second mapped remint follows it."* *"put an edge from each card to
   the cards it unblocks, sort prerequisites first, then by blast radius."* *"each card should show only its own latest
   action."* *"Key each action to the one card it belongs to, and drop actions older than the card's current state."*
   A card title stays on the triangle's line.
5. **Commons order of operations ("approved by Sam today"):** *"Stages, upstream to downstream: 1 Sources, 2
   Subjects/disciplines, 3 Courses (ending in the remint), 4 Programs, 5 Connect, 6 Credentials/skills. Each card keeps
   its 100% mission and gets a "good enough to move on" gate"*. The gates, the data fields, the ranking and the test,
   in his words: row `r-commons-order-of-operations-sam-2026-12-16` and the `commons` lane, *IN FLIGHT*.

**Session decisions (yours to revise):** the Sierra "&" wording fix waits on its hunt row; an emptied canonical retires
at the source; `_row_edits` is the structured record beside the prose `_edits`; a removed hunt row is not held by the
test; the default-by-title detail is the modal per-student set; the titles PR stays a draft until the migration is live.

## Docs to read, in order

1. Rule 8's query: tags `commons`, `priority-list`, `hunts`, `map-custom-reports`, `cer-procedures`.
2. Lanes: [`commons`](reference/lanes/commons.md) (*IN FLIGHT* and *RULE*),
   [`map-custom-reports`](reference/lanes/map-custom-reports.md) (the last paragraph),
   [`cer-procedures`](reference/lanes/cer-procedures.md) (*LIVE (#4931)*),
   [`program-requirements-harvest`](reference/lanes/program-requirements-harvest.md) (*Sierra's lab rows*).
3. Lessons *S821*: `ci_merge_lessons`, `commons_lessons`.

## Priority work (from the lanes' NEXT lines)

1. **commons, the Priority List:** read the worker's branch; check each gate's figure is computed from data, not typed
   in; check *Disciplines to confirm* is #1 and the second mapped remint follows; check the test fails on a card above
   an unmet dependency and on a hopper item above a non-hopper item; then open the PR.
2. **map-custom-reports:** see #4933 and #4934 through, the live SELECT, then the titles draft as above.
3. **commons, hunt rows:** after #4935 merges, night runs write hunt rows only through `kb/hunt_rows.py`.
4. **cer-procedures:** the subject carry at the source (`d-cer-pair-twin-carries-saved-common-subject-s820`; a
   `kb_curation` write, Rule 10); the two held exhibits' nightly subject-fill.
5. **program-requirements-harvest:** after #4930, the reader writes "and" for Sierra's lab pairing, then the ten
   records recheck on Dec 23; the Thursday Dec 17 rotation (the next five by newest `loaded_at`); the capture waves'
   recheck on Dec 18. S819's night list (Sierra 10808 and 12059 wrong section, Southwestern 08156 reread, Taft 30281 to
   30283 award text) is in the 821n file on #4929.
6. **common-subjects-reference:** file the three statewide decisions (KIN to KINE, ART to ARTS, CHICANO to ETHN;
   recheck Dec 18); then the code-only titles with no recorded print form, and the Hancock WEEX hold's hunt row.
7. **Carried, each with a NEXT:** `library` (Module 4.1, the human accessibility review), `governance-team-enablement`,
   `my-cpl-stories`, `implementation-funding`, `my-college-action-page`.

## Patterns and safety

- When every PR fails one check and `main` does not, compare the pinned data (`ci-pin-status-green`) with the tree;
  after the fix merges, spend no re-run on a run that started before it.
- Hunt rows: add, fold or correct with a reason; never rewrite `leaves_when`, `frees` or `owner` in place.
- Malone's session is on the NC funding formulas: do not edit `cpl_funding*.js` or `funding-model/`.
- Never apply the pair re-point again; its undo file is `kb/cred_rename_out/2026-12-15-pairs/pair_undo.json`.
- The full `npm test` does not finish in a cloud session; run the family plus every test that greps the changed file.

## Let go at sign-off

S821 holds PR subscriptions to #4930, #4933, #4934 and #4935 and one check-in (`trig_01XrEkWGN6fhCEjHYYPeMyys`,
19:46Z); it drops them at sign-off and holds no artifact watch.

Next moniker: **SkyDunlin**.

> *Greetings, you are SkyDunlin (Session 822), see SkyPhalarope's handoff — docs/session_822_handoff.md — let's keep
> rolling with our queue.*
