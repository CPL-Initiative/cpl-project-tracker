---
title: "Session 815 handoff (from SkyTurnstone, S814, Dec 15, 2026)"
date: 2026-12-15
tags: [handoff, session-815]
superseded: true
superseded_by: session_821_handoff.md
---

# Session 815 handoff (from SkyTurnstone, S814, Dec 15, 2026)

You are Session 815, **SkyRedshank**. S814 (SkyTurnstone, Sam driving, cloud, a conductor with workers) fixed the
funding page's hero cards, made a drafted Library piece new again and deployed the Revise function, carried saved edits
on public stories to the pages, and took three rulings from Sam: a Priority 2 attestation counts when submitted, all
374 titles that left MAP are kept, and a local exhibit title is not the canonical CER title. This is a **FULL** Rule 9
checkpoint written at the context WARN line (85,358 tokens left at 15:03Z). It replaces the **EMERGENCY** checkpoint
merged as #4844 at 14:35Z, and refreshes what that one skipped.

Spend: $113.45 (Fable 5.2 $113.45); 2026-12-15T13:41Z to 2026-12-15T15:04Z.

(The readout was taken at 15:04Z, before sign-off; no tags.) **Model for your session (Sam asked):** Fable with fast mode
off for Session 815; Opus 5.5 for routine queue sessions.

**Refreshed:** the lint (0), lanes (1: implementation-funding, my-cpl-stories, library, cer-procedures; library and
cer-procedures compacted under 20,000 bytes), lessons (4), a kb-note (5), the index (6), this handoff (8),
`kb/status/exhibit.json` (12). **Not refreshed:** `kb/README.md` and `README.md` (no generator or surface changed on
`main` by this checkpoint); the pipeline tab (7: no roadmap row, re-mint or applied data write moved; #4848's load is
not applied yet); the §11 rows (no lane changed state); `kb/status/program-requirements.json` (needs the database read
and the routine's next run; the conductor keeps those). The conductor wrote the `cpl_memory` rows (10) and the vault
note rode samueltlee/CPLBrain#1020, merged 15:00Z (11).

## Standing block

1. **Restart the COBIx watcher** in the background: `bash scripts/cobix_watch.sh [state dir]`, or search
   `commenter:cobi-cto updated:>=<today>` each turn. Clone rule: `--filter=blob:none` or `--depth=1`.
2. **Merge rules** ([`branch_policy`](reference/branch_policy.md#ending-the-reviewmerge-loop-sam-2026-12-03)): the
   `cobix-merge.yml` workflow merges, never a session. High-risk waits for COBIx's `No blockers on <head>`; low-risk
   merges on non-draft plus a green `test`. Merge `main` in only on `dirty`, pushed once. Never push to a cleared PR.
   No PR commits a generated status file or rebuilds the dependency map.
3. **Work order:** collection first (`r-collection-first-sam-2026-11-20`), fixes ranked by the M-ID cards they
   unblock (`r-collect-for-mids-work-order-sam-2026-11-20`). Sam's direct asks go first.
4. **Merge order now:** #4846 (funding, cleared, waits on `test`), #4847 (stories, low-risk), #4848 (the keep load,
   high-risk: Ready line once `test` passes, then COBIx), this checkpoint's PR (docs only), then the Library port draft.

## Conductor settings

Copied from [`conductor_mode`](reference/conductor_mode.md), *Settings (Sam, 2026-11-11)*; conductor mode runs only
when the queue is full (Sam, 2026-12-02). Conductor model Fable 5.2 with COBIx; ultracode on; the conductor at medium
effort; workers on Opus 5.5; a worker that writes shared data or changes an apply runs at high effort; a review uses at
most 9 agents; cost limits $40 per college per run for program-requirements extraction and a separate $40 per college
for SLOs, PLOs and objectives, per run, never a pot. Paid runs go through the conductor.

## Shipped

- **#4842** (`ac00ca54`): the funding hero cards keep two columns on Edge and Firefox; Sam confirmed it live.
- **#4843** (`84073830`): a Library piece with no public copy whose drafts the Library holds stays new.
- **`library-revise-draft` deployed** from `main`, run 49566235107, 14:44Z, at Sam's go (*"Deploy Revise function"*).
- **#4845** (14:52Z): the stories sync carries saved edits on stories already public.
- **#4841** (S813's checkpoint, 14:57Z), **#4844** (the emergency checkpoint), vault **samueltlee/CPLBrain#1020**.

## Sam's rulings this run (each has a `cpl_memory` row)

- `r-funding-p2-attestation-counts-when-submitted-sam-2026-12-15`: *"yes it counts when submitted"* (supersedes his
  2026-12-12 row), and *"the label should be 'Noncredit course attestation' rather than transition support reported"*.
- `r-left-map-keep-all-374-sam-2026-12-15` (relayed in session): all 374 titles in `kb/exhibit_left_map.json` keep their
  reference titles; no local or reference title edited; surfaces count only undecided titles and say *titles MAP no
  longer lists in this exact spelling*, with the still-used figure.
- `r-local-exhibit-title-vs-canonical-cer-title-sam-2026-12-15`: *"there has been confusion about the difference between
  the locally assigned exhibit titles, which should not be changed and the canonical CER title i assign, which sit above
  the local titles and allow us to see all the local titles that point to the canonical title"*; *"all the local titles
  will still appear in the map custom reports, so they can be restored if needed"*. Not ruled: whether every surface
  must label the two apart.
- Spacing, 15:08Z: *"flag the leading and trailing stuff so i can correct on map"*.
- Mock 2: no decision needed (his four answers are in it); *"sounds good. will carry on next session."*
- Session rows: `d-stories-sync-carries-edits-on-public-stories-s814`, `d-library-new-piece-by-drafts-s814`,
  `p-equal-weight-rules-in-late-style-blocks-s814`, `p-vault-coverage-red-merged-over-s814`.

## Docs to read, in order

1. Rule 8's `cpl_memory` query: tags `funding`, `library`, `exhibits`, `stories`; the slugs above.
2. Lanes: [`cer-procedures`](reference/lanes/cer-procedures.md) (*Titles that have left MAP*),
   [`implementation-funding`](reference/lanes/implementation-funding.md) (the 2026-12-15 DECIDED line),
   [`library`](reference/lanes/library.md) (*S814*), [`my-cpl-stories`](reference/lanes/my-cpl-stories.md).
3. Lessons, each *S814*: `cpl_funding_lessons`, `library_lessons`, `my_cpl_stories_lessons`,
   `exhibit_canonicalization_lessons`; the note
   [`methodology-a-count-built-from-files-moves-only-when-a-file-does`](kb-notes/methodology-a-count-built-from-files-moves-only-when-a-file-does.md).

## Priority work (from the lanes' NEXT lines)

1. **implementation-funding:** after #4846 merges, the live page (Cabrillo checked; the card at 5: Antelope Valley,
   Cabrillo, LA Pierce, LA Southwest submitted, Santa Ana confirmed); find which run rebuilds
   `funding/_build_funding_performance.py`'s output, since *Funds Qualified So Far* moves only then.
2. **cer-procedures, #4848:** Ready line once `test` passes, COBIx, merge, the runner applies
   `kb/migrations/2026-12-15_s814_left_map_keep_374.sql`; then the live SELECT on the receipt
   (`live_select_after_apply` is null), one join of the 374 against live MAP exhibit titles, and the Commons count at 0
   after the nightly writes `kb/left_map_decisions.json` (`facts.left_map` reads `kb/exhibit_audit/latest.json`).
3. **cer-procedures, spacing:** a durable Exhibits List flag for a local title whose raw MAP spelling has a tab or a
   leading, trailing, doubled or after-bracket space (420 found at 15:10Z: 379 tabs at Modesto, 34 doubled, 4 after a
   bracket, 9 trailing), read before stripping, so Sam corrects it in MAP; its committed generator replaces the
   conductor's one-off script; and `stale_kb_entry` compares stripped to stripped, re-tested on the nine. Sam sent the list to
   Pedro at about 15:12Z (*"sent pedro the list"*): the corrections are with him in MAP, so expect the counts to fall
   after a later data pull, and do not re-send the list.
4. **cer-procedures:** the six places that blur local and canonical titles (`exhibits.js` near 5267, 5271, 5276,
   `leftRow`; `exhibit_progress.js:95`; `commons.js:77`; `credential_reference.js:5139`).
5. **my-cpl-stories:** #4847; the 15:29Z check of Corey's headline on the public funding page; reword the hint at
   `cpl_stories.js` near 1502 with `tests/cpl_stories_tab.test.js` line 517.
6. **library:** review the port draft (`claude/library-sidebar-mock2-port-s814`; not pushed when this was written, so
   look it up by branch); Sam's click on Revise on Module 3.3; #4840's four behaviors live. Follow-ups: Export as PDF and
   Word (note 14), the shared-drive chooser (note 16, needs a drive connection).
7. **commons:** the dash on Pages in Light and Dark; the pin `pinned.ready_not_pinned`.
8. **program-requirements-harvest, governance-team-enablement:** as their lanes' NEXT lines say.

## Open asks for Sam

His click on Revise (Module 3.3); the other 36 story permissions; retry Module 4.1; the two role titles on Our Process;
the Library's human accessibility review. (The spacing corrections are with Pedro, not an ask.)

## Patterns and safety

- When a measure moves stores, grep every reader of the old store.
- Two equal-weight rules in late style blocks race on load order; decide with specificity.
- A status is not the fact it stood for; test the fact on both sides of the call.
- A decision saved only in a table cannot move a count built from committed files; name the step that carries it.
- A permission-check denial is never routed around; Sam's word deployed the function.
- A local exhibit title is never edited on our side; flag it for correction in MAP.

## Let go at sign-off

PR subscriptions #4846, #4847, #4848; the check-in `trig_01Jig477SCMSEKmyYF3xtV6b` (15:29Z stories check); the wake on
mock 2's artifact comments (artifact `a9f9b513-183a-48af-bfae-feea19b0dbce`); the COBIx watcher (pid 1275). Worktrees
to remove: tracker-funding, tracker-p2, tracker-4841, tracker-stories, tracker-leftmap, tracker-library.

Next moniker: **SkyRedshank**.

> *Greetings, you are SkyRedshank (Session 815), see SkyTurnstone's handoff — `docs/session_815_handoff.md` — let's
> keep rolling with our queue.*
