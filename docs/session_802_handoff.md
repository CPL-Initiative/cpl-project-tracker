---
superseded: true
superseded_by: session_803_handoff.md
---

# Session 802 handoff (from SkyHeron, S801, Dec 12, 2026)

You are Session 802, **SkyPhalarope**. S801 (SkyHeron, Sam driving) made the funding P2 period one source per
language, turned two red `main`s green, built My CPL Stories into a table, a seed and a COBI tab, and fixed the
Library's Start. This is a **full** Rule 9 checkpoint (a new lane, two lanes moved, a migration applied). It skipped
step 7 (the pipeline did not move) and steps 2 and 3 (no KB or user-facing README change). The conductor wrote step
10's `cpl_memory` rows (4) and read step 12's headline. `docs/reference/conductor_mode.md` holds no
`## Conductor settings` section (conductor mode retired 2026-11-15), so no settings block is copied here.

Spend: not available; 2026-12-12T19:30Z to 2026-12-12T23:41Z.

## Standing block

1. **Restart the COBIx watcher** in the background: `bash scripts/cobix_watch.sh [state dir]`, or search
   `commenter:cobi-cto updated:>=<today>` each turn. Clone rule: `--filter=blob:none` or `--depth=1`.
2. **Merge rules** ([`branch_policy`](reference/branch_policy.md#ending-the-reviewmerge-loop-sam-2026-12-03)): the
   `cobix-merge.yml` workflow merges, never a session. High-risk (SQL, funding, data-write plans, workflows and the
   gate, security) waits for COBIx's `No blockers on <head>`; low-risk merges on non-draft plus a green `test`. Never
   push to a cleared PR; a follow-up is a new small PR. No PR commits a generated status file.
3. **Work order:** collection first (`r-collection-first-sam-2026-11-20`), fixes ranked by the M-ID cards they
   unblock (`r-collect-for-mids-work-order-sam-2026-11-20`).
4. **Merge order now:** #4677 (the stories seed, COBIx No blockers on 350b3fd9), then its `.apply` PR; #4679 (the
   stories tab, low-risk); the Library batch PRs (`claude/s801-library-fixes-batch`, then
   `claude/s801-library-schema` and its `.apply`); this checkpoint's PR.
5. Run `python3 kb/_build_spend_daily.py --sessions-only` before pushing a handoff with a Spend line.

## Shipped in S801

- **Funding:** #4675 (one `NC_PERIOD` per language; tests 8j, 8k). #4678 (`fixes-main`): the vocabulary guard counts
  only retired words a plan adds. #4682 (`fixes-main`): the attestation suite closes each block's windows (2.3 GB to
  857 MB). #4671 merged.
- **My CPL Stories:** #4676 (table `cpl_stories` plus history, RLS team phrase or reviewer, no delete, name and email
  checks) and #4683 (`.apply`, run 49038800406; live 34 columns, 0 rows).
- **Library:** #4680 (Start: no forced college pair, no stand-alone Remediate, titles from the file name).
- **Vault:** CPLBrain#989 (two mislinked mock cards unlinked).

## Decisions Sam made (2026-12-12, in session)

- The stories manager is a COBI tab: *"add it as a cobi view accessible from the side menu to team phrase on majic
  link only"*. The PII fields are held and grayed: *"gray out the pii collecting fields so we can't store data there
  yet (full name, email)"*; the release form with them.
- *"Keep Garet"*: the MAP website spelling stands.
- Start: *"i wanted to eliminate the the stand alone remediate choice and have all materials remediated as a part of
  the procedure."* Titles prefill from the upload name.
- The 14 Library items of his list (1 to 15, less 13), now in flight.

## Docs to read, in order

1. Rule 8's `cpl_memory` query: tags `implementation-funding`, `library`, `my-cpl-stories`, `program-requirements`.
2. This handoff.
3. Lanes: [`my-cpl-stories`](reference/lanes/my-cpl-stories.md) (new), [`library`](reference/lanes/library.md),
   [`implementation-funding`](reference/lanes/implementation-funding.md) (S801 line),
   [`program-requirements-harvest`](reference/lanes/program-requirements-harvest.md), [`commons`](reference/lanes/commons.md).
4. Lessons: `docs/library_lessons.md` *S801*; `docs/cpl_funding_lessons.md` *S801*. Note:
   `docs/kb-notes/methodology-a-jsdom-window-frees-once-its-block-yields-the-event-loop.md`.

## Priority work (from the lanes' NEXT lines)

1. **my-cpl-stories:** #4677 merges, then a `.apply` PR for `kb/migrations/2026-12-12_s801_cpl_stories_seed.sql`
   (name `s801_cpl_stories_seed`) and one live count reading 37 on the receipt. #4679 merges. Not ported: *Bring in
   from the MAP website*, the *Shown in* toggles, the permission page (held on PII). Release wording needs the CO.
2. **library:** the batch PRs merge on their gates (the schema PR is high-risk, then its `.apply`). Then topic chips;
   #4477 step (2), the drop saves to the bucket; #4441, #4440.
3. **program-requirements-harvest:** collection reopens Dec 13 UTC. Clovis's objectives reader is BLOCKED from the
   sandbox (`b-clovis-objectives-heading-unseen-s801`); trial it after Dec 13 UTC, then a paid reread. The outcomes
   sidebar's guest read for Glendale and Merced; Delta's PLO book waits on a pushed branch from Sam.
4. **implementation-funding:** COBIx's non-blocking follow-up to #4682: a `.catch` on `runBlocks().then(finish)` and
   the `close()` note in `tests/lib/cpl_funding_harness.js` (a small new PR).
5. **commons:** the "Not on file yet" student columns (high-risk; never ahead of the Commons revisions, the Library
   page or funding).

## Open asks for Sam (both NEEDS SAM in their lanes; the Sheet 200 build wants a card for each)

- **Funding rewording plan:** live text still carries retired words (*"It accrues based on"* in `mc_nc`;
  *"baseline requirements"* in `x_lede` and `memo_lead`; *"Baseline outcomes to accrue implementation funding:"* in
  `elig_intro`). Draft a plan? Default: nothing changes.
- **Library item 13:** keep `SIERRA_MAX` at 34,000 and split long verbatim documents by their own headings into
  per-section Sierra reads, words unchanged, with a contents list. Default: nothing built until he says OK.

## Patterns that worked

- Table, `.apply`, seed and tab as four PRs: the high-risk seed review never held the low-risk tab.
- A check constraint as the PII guard, so no later writer can store a held field.
- `fixes-main` labels and one small fix per red cause.

## Safety patterns to honor

- A schema check on one column does not guard prose columns: COBIx found 8 full student names in `full_story`.
- Student PII: nothing public from the stories work, and the held fields stay disabled, until Sam decides.
- Funding text colleges see changes only on Sam's word.
- A PR red from `main`'s fixed failure needs a fresh run, never a re-run of failed jobs.

## Held at sign-off

The conductor drops the PR subscriptions to #4677 and #4679 at sign-off; no check-in or artifact watch is held.
None is carried into S802.

Next moniker: **SkyPhalarope**.
