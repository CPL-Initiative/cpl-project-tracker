---
title: "Session 815 handoff (from SkyTurnstone, S814, Dec 15, 2026)"
date: 2026-12-15
tags: [handoff, session-815]
---

# Session 815 handoff (from SkyTurnstone, S814, Dec 15, 2026)

You are Session 815, **SkyRedshank**. S814 (SkyTurnstone, Sam driving, cloud, a conductor with workers) fixed the
funding page's hero cards, kept a drafted Library piece on the new-piece path, applied Sam's four answers to mock 2,
and took Sam's ruling that a Priority 2 attestation counts when submitted. This is an **EMERGENCY** Rule 9 checkpoint
(Rule 9a): the conductor's context reached 49,848 tokens left at 14:25Z.

Spend: not available; 2026-12-15T12:45Z to 2026-12-15T14:30Z.

**Refreshed:** the lint (0), the lane files this run moved (1: implementation-funding, library, my-cpl-stories), the
lessons (4), the index (6), this handoff (8); the conductor wrote the `cpl_memory` rows (10) and the vault note rides
samueltlee/CPLBrain#1020 (11). **Not refreshed:** `kb/README.md` and `README.md` (steps 2, 3); a new kb-note (step 5);
the pipeline tab (step 7); the `kb/status/*.json` stamps (step 12: the database connector answered Service Unavailable,
so the headline pair, the routine's next run and the harvest measure keep their last values); the §11 rows (no lane
changed state).

## Standing block

1. **Restart the COBIx watcher** in the background: `bash scripts/cobix_watch.sh [state dir]`, or search
   `commenter:cobi-cto updated:>=<today>` each turn. Clone rule: `--filter=blob:none` or `--depth=1`.
2. **Merge rules** ([`branch_policy`](reference/branch_policy.md#ending-the-reviewmerge-loop-sam-2026-12-03)): the
   `cobix-merge.yml` workflow merges, never a session. High-risk waits for COBIx's `No blockers on <head>`; low-risk
   merges on non-draft plus a green `test`. Merge `main` in only on `dirty`, pushed once. Never push to a cleared PR.
   No PR commits a generated status file or rebuilds the dependency map.
3. **Work order:** collection first (`r-collection-first-sam-2026-11-20`), fixes ranked by the M-ID cards they
   unblock (`r-collect-for-mids-work-order-sam-2026-11-20`). Sam's direct asks go first.
4. **Merge order now:** #4841 (S813's checkpoint, docs only; its stale session-spend file rebuilt by S814), then this
   checkpoint's PR (docs only), then the P2 attestation and stories-sync PRs once pushed (high-risk).

## Conductor settings

Copied from [`conductor_mode`](reference/conductor_mode.md), *Settings (Sam, 2026-11-11)*; they apply when the session
runs as a conductor. Conductor model Fable 5.2 with COBIx; ultracode on; the conductor at medium effort; workers on
Opus 5.5; a worker that writes shared data or changes an apply runs at high effort; a review uses at most 9 agents;
cost limits $40 per college per run for program-requirements extraction and a separate $40 per college for SLOs, PLOs
and objectives, per run, never a pot. Paid runs go through the conductor.

## Shipped

- **#4842 merged (`ac00ca54`):** the funding page's hero cards keep two columns whichever style block loads last; two
  equal-weight rules in two late style blocks raced, so `.masthead` now sits on the hero rules. Guard
  `tests/funding_hero_cards.test.js`.
- **#4843 merged (`84073830`):** a Library piece with no public copy whose drafts the Library holds stays new whatever
  its status reads; `isNewPiece` in `library.js` and `library-revise-draft/page_url.mjs`. Guard
  `tests/library_new_piece_by_drafts.test.js`.
- **#4841 (S813's checkpoint):** S814 rebuilt its stale session-spend file.
- **[Team Library sidebar: mock 2](https://claude.ai/artifact/MzNyEf6PBapziGzpgCiMdX)** republished with Sam's four
  answers (version 1797342309-7c17; source in the vault).

## Sam's rulings this run

- **(a) 2026-12-15, a Noncredit Priority 2 attestation counts on submission:** *"yes it counts when submitted"*. It
  replaces his 2026-12-12 rule (counts once confirmed, `r-funding-p2-attestation-counts-sam-2026-12-12`). Row
  `r-funding-p2-attestation-counts-when-submitted-sam-2026-12-15`, verified_by Sam.
- **(b) His report:** *"the 4th item we check is nc attestation, which shows 0 colleges having completed but several
  have completed it, including Cabrillo"*. Cause: the *Transition support reported* card read only the older
  `cpl_funding_nc_transition` store.
- **(c) 2026-12-15, the stories:** *"I updated the mini story for Corey but it did not make it to the rotating stories
  on the public funding page. make sure that's all wired up so when a change is made on the cpl story manager, it's
  shown on the pages that use it."* Measured: Corey's `cpl_stories` row holds the new headline and short_story (saved
  2026-12-14T23:06Z) and reads *Needs a look*; the sync leaves a story that is not Published as it stands (25
  Published, 10 Needs a look, 2 Draft). **DECIDED by S814:** a story already on the public pages takes its edited words
  on the next sync whatever its status reads, unless Hidden or consent Declined or Withdrawn; a story not yet on the
  pages still needs Published.

## In flight

A worker's local branch `claude/funding-p2-card-reads-attestation-s814` (worktree `/home/user/tracker-p2`, **not
pushed at checkpoint time**) implements (a): the builder's `nc_p2_attestation_counts` counts `self_attested` and
`confirmed`; the row item reads *on file*; the *Transition support reported* card counts the p2 attestation; the
Priority 2 *awaiting confirmation* wording changes. High-risk (funding figures colleges see): PR, green `test`, Ready
line, COBIx. If the worktree is gone, rebuild it from the lane's IN FLIGHT line. Live p2 attestations at the
checkpoint: Antelope Valley, Cabrillo, LA Pierce and LA Southwest submitted; Santa Ana confirmed; the older
`cpl_funding_nc_transition` store holds 0 rows.

A second worker's branch `claude/stories-sync-carries-edits-s814` (worktree `/home/user/tracker-stories`) builds the
stories DECIDED below and opens its own PR; high-risk (a database-secret workflow): green `test`, Ready line, COBIx.

## Owed

1. **The `library-revise-draft` deploy** (`cpl-chat-deploy.yml`, function `library-revise-draft`): the session's
   dispatch was denied twice by the permission check and waits on Sam; then a live check of Module 3.3's card.
2. **The funding page live** after Pages deploys #4842 (Firefox and Safari engines are not in the container).
3. **`cpl_memory`, nothing owed:** `r-funding-p2-attestation-counts-when-submitted-sam-2026-12-15` is written and the
   2026-12-12 row superseded. Also written this run:
   `d-library-new-piece-by-drafts-s814`, `p-equal-weight-rules-in-late-style-blocks-s814`,
   `p-vault-coverage-red-merged-over-s814`.
4. **Vault PR samueltlee/CPLBrain#1020** (mock source, guard fix, session note): rerun its `coverage` check after #4841
   merges, then squash-merge.

## Docs to read, in order

1. Rule 8's `cpl_memory` query: tags `funding`, `library`, `commons`; the slugs above.
2. Lanes: [`implementation-funding`](reference/lanes/implementation-funding.md) (the 2026-12-15 DECIDED and IN FLIGHT
   lines), [`library`](reference/lanes/library.md) (its last paragraph, *S814*), [`commons`](reference/lanes/commons.md).
3. Lessons, each *S814 SkyTurnstone*: `docs/cpl_funding_lessons.md`, `docs/library_lessons.md`.
4. S813's handoff, `docs/session_814_handoff.md` (on #4841's branch until it merges), for the carried queue.

## Priority work (from the lanes' NEXT lines)

1. **implementation-funding:** land the P2 attestation branch (PR, `test`, Ready line, COBIx), then read Cabrillo's
   row and the card live.
2. **my-cpl-stories:** land the stories-sync branch the same way; then Corey's words on the public funding page.
3. **library:** the deploy and Module 3.3's live check (Owed 1).
4. **implementation-funding:** the funding page live check (Owed 2); then vault PR samueltlee/CPLBrain#1020 (Owed 4).
5. **library:** mock 2 waits on Sam's reaction, then port it to the page (the live grip `.lib-sgrip` is invisible
   until hover). #4840's four behaviors live.
6. **commons:** the dash on Pages in Light and Dark (the dashboard run finished, main `abe4e798`); the pin
   (`pinned.ready_not_pinned` in `mapped_remint_readiness.json`).
7. **program-requirements-harvest:** wave s812c names none ready for a reread and s813a has no note; a paid read only
   under tail mode.
8. **my-cpl-stories, cer-procedures, governance-team-enablement:** as their lanes' NEXT lines say.

## Open asks for Sam

The deploy (Owed 1); his reaction to mock 2; his word on Export as PDF and Word (mock 2, note 14); the other 36 story
permissions; retry Module 4.1; the two role titles on Our Process; the Library's human accessibility review.

## Patterns and safety

- When a measure moves stores, grep every reader of the old store: the card read one the builder had left.
- Two equal-weight rules in late style blocks race on load order; decide with specificity.
- A status is not the fact it stood for; test the fact (drafts held, no public copy), on both sides of the call.
- A permission-check denial is never routed around; record it and hand it to Sam.

## Held at this checkpoint

Let go at sign-off, each named: the wake on mock 2's artifact comments; the COBIx watcher (pid 1275); the worktrees
`/home/user/tracker-funding`, `/home/user/tracker-p2` and `/home/user/tracker-stories` (each after its branch is pushed), `/home/user/tracker-4841` and
`/home/user/tracker-ckpt`. No PR subscription is held. The workflow merges #4841 and this checkpoint's PR.

Next moniker: **SkyRedshank**.

> *Greetings, you are SkyRedshank (Session 815), see SkyTurnstone's handoff — `docs/session_815_handoff.md` — let's
> keep rolling with our queue.*
