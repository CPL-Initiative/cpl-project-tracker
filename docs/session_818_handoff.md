---
title: "Session 818 handoff (from SkyKilldeer, S817, Dec 15, 2026)"
date: 2026-12-15
tags: [handoff, session-818]
superseded: true
superseded_by: session_821_handoff.md
---

# Session 818 handoff (from SkyKilldeer, S817, Dec 15, 2026)

You are Session 818, **SkyLapwing**. S817 (SkyKilldeer, Sam driving through the MAP account, cloud, a conductor with
workers) fixed the red `main` ([CPL-Initiative/cpl-project-tracker#4872](https://github.com/CPL-Initiative/cpl-project-tracker/pull/4872)), saw the 374 keep decisions load live ([CPL-Initiative/cpl-project-tracker#4870](https://github.com/CPL-Initiative/cpl-project-tracker/pull/4870)), built the exhibit pair re-point
runner ([CPL-Initiative/cpl-project-tracker#4874](https://github.com/CPL-Initiative/cpl-project-tracker/pull/4874)) and turned Santiago's sideways photo upright ([CPL-Initiative/cpl-project-tracker#4873](https://github.com/CPL-Initiative/cpl-project-tracker/pull/4873)). This is a **FULL** Rule 9 checkpoint, taken at the
context WARN line (108,892 tokens left).

Spend: not available; 2026-12-15T19:06Z to 2026-12-15T20:40Z.

**Refreshed:** the lint (0, and `--apply`), lanes (1: cer-procedures, compacted to 19,906 bytes; my-cpl-stories;
implementation-funding; my-college-action-page), lessons (4: `exhibit_canonicalization_lessons`, `my_cpl_stories_lessons`,
`ci_merge_lessons`, each *S817*), KB notes (5), the index (6), this handoff (8), the `cpl_memory` receipt (10, drafted;
the conductor runs it), the vault note (11), `kb/status/exhibit.json` (12). **Skipped:** `kb/README.md` (2: no generator
on `main` changed), `README.md` (3), the pipeline tab (7: no re-mint, auditor counts unmoved), the §11 rows (no lane
changed state), and the decision sheet (not rebuilt; Sheet 201 stands, https://claude.ai/artifact/FXuX9xzXfgqKh6uytygjwz).
The conductor stamps `kb/status/program-requirements.json`'s headline. This checkpoint's branch carries S816's
checkpoint ([CPL-Initiative/cpl-project-tracker#4868](https://github.com/CPL-Initiative/cpl-project-tracker/pull/4868)) and is rebased onto `main` once [CPL-Initiative/cpl-project-tracker#4868](https://github.com/CPL-Initiative/cpl-project-tracker/pull/4868) merges.

## Standing block

1. **Restart the COBIx watcher** in the background: `bash scripts/cobix_watch.sh [state dir]`, or search
   `commenter:cobi-cto updated:>=<today>` each turn; act on each new `<!-- cobix -->` comment.
   **Clone rule:** `git clone --filter=blob:none` (or `--depth=1`), never a full clone.
2. **Merge rules** ([`branch_policy`](reference/branch_policy.md#ending-the-reviewmerge-loop-sam-2026-12-03)): the
   `cobix-merge.yml` workflow merges, never a session, in arrival order, on `clean`, `unstable` or `behind`, no cap on
   open PRs. High-risk waits for COBIx's `No blockers on <head>` after a Ready line on a green `test`; low-risk merges
   on non-draft plus a green `test`. Merge `main` in only on `dirty`, pushed once. Never push to a cleared PR (a
   follow-up is a new small PR). No PR commits a generated status file or rebuilds the dependency map. A load PR loads
   after its merge.
3. **Work order (Sam, 2026-11-20):** collection first, data waves before fixes, a fix ahead of a wave only when it
   blocks it (`r-collection-first-sam-2026-11-20`); collection fixes ranked by the M-ID cards they unblock
   (`r-collect-for-mids-work-order-sam-2026-11-20`). Sam's direct asks go first.
4. **Merge order now:** [CPL-Initiative/cpl-project-tracker#4870](https://github.com/CPL-Initiative/cpl-project-tracker/pull/4870) (keep load's live SELECT, cleared on `ddffcedd`, waits on the workflow); [CPL-Initiative/cpl-project-tracker#4868](https://github.com/CPL-Initiative/cpl-project-tracker/pull/4868) (S816
   checkpoint, `test` green); [CPL-Initiative/cpl-project-tracker#4873](https://github.com/CPL-Initiative/cpl-project-tracker/pull/4873) (the photo, `8db95c59`: a green `test`, then a Ready line and COBIx if the gate reads
   it high-risk); [CPL-Initiative/cpl-project-tracker#4874](https://github.com/CPL-Initiative/cpl-project-tracker/pull/4874) (pair runner, high-risk, `6956665f`: Ready line after `test`, then COBIx); this checkpoint's PR.
   Not ours: [CPL-Initiative/cpl-project-tracker#4869](https://github.com/CPL-Initiative/cpl-project-tracker/pull/4869) (another session's, the Funding Follow-up Dashboard title mark); [CPL-Initiative/cpl-project-tracker#4726](https://github.com/CPL-Initiative/cpl-project-tracker/pull/4726) is a draft by decision.

## Shipped

- **[CPL-Initiative/cpl-project-tracker#4872](https://github.com/CPL-Initiative/cpl-project-tracker/pull/4872)** (merged `ee291abd`, `fixes-main`): main's JS tests were red on `6b1e3da` (run 49623192284). The status pin
  (`scripts/pin_status_data.sh`, pin `5676afc7`) set aside the 14 bot-added logos, so `tests/library_team_library.test.js`
  saw no logo in CI (it now sets one on its own copy of the stories); `tests/cpl_funding_dialogs_center.test.js`
  printed a shape `tests/lib/check_ledger.js` cannot read (now *7/7 checks passed*).
- **Keep load live:** supabase-migrate run 49623192403 applied the 374 `_LEFT_MAP::` rows; the live SELECT (19:10:54Z,
  374 rows, 374 keys, one cohort) is on the receipt in [CPL-Initiative/cpl-project-tracker#4870](https://github.com/CPL-Initiative/cpl-project-tracker/pull/4870). The 71 rule-2 keep rows are moot (57 inside, 14 off the list).
- **Opened:** [CPL-Initiative/cpl-project-tracker#4873](https://github.com/CPL-Initiative/cpl-project-tracker/pull/4873) and [CPL-Initiative/cpl-project-tracker#4874](https://github.com/CPL-Initiative/cpl-project-tracker/pull/4874) (above; detail in the lanes); rebuilt [CPL-Initiative/cpl-project-tracker#4868](https://github.com/CPL-Initiative/cpl-project-tracker/pull/4868)'s spend file (`978452b7`).

## Decisions this run (each has a row in the receipt)

- **The pair apply is held for Sam** (the session's, `pair-apply-held-for-sam`): Rule 1 creates 68 canonical names and
  his Dec 15 ruling makes the canonical CER title his to assign.
- **The Supabase host stays closed on the Default cloud environment** (the session's,
  `supabase-host-stays-closed-on-default-environment`): an open host would let sandbox test runs write as anon; Rule
  10(c) routes Supabase through MCP. An option for Sam; recommendation: leave closed.
- Sam's input this run: the red-main report and the screenshot of Santiago's sideways photo; no new ruling.

## Docs to read, in order

1. Rule 8's query: tags `cer`, `exhibits`, `stories`, `ci`, `funding`; confirm the conductor ran
   `kb/receipts/cpl_memory/2026-12-15_s817.json` (its `verify`) and S816's receipt.
2. Lanes: [`cer-procedures`](reference/lanes/cer-procedures.md) (*Titles that have left MAP*, the pair runner),
   [`my-cpl-stories`](reference/lanes/my-cpl-stories.md), [`implementation-funding`](reference/lanes/implementation-funding.md),
   [`my-college-action-page`](reference/lanes/my-college-action-page.md).
3. Lessons, each *S817*: `exhibit_canonicalization_lessons`, `my_cpl_stories_lessons`, `ci_merge_lessons`. KB note:
   [`a rule that re-decides its scope needs a fixed point`](kb-notes/methodology-a-rule-that-re-decides-its-scope-needs-a-fixed-point.md).

## Priority work (from the lanes' NEXT lines)

1. **Merges:** the order above.
2. **cer-procedures:** after [CPL-Initiative/cpl-project-tracker#4874](https://github.com/CPL-Initiative/cpl-project-tracker/pull/4874) merges, dispatch `cred-pairs-apply.yml` in dry-run; send the digest and report to
   COBIx (expect `015194f7b30a4310` if the inputs have not moved); one plain ask to Sam with an example, default not
   applied. Then the join of the 374 against MAP's live titles once the Custom Report file is in hand; the Commons
   left-map count at 0 after the nightly.
3. **Owed live looks, from a browser that reaches Supabase:** Santiago's hero upright on the funding page after [CPL-Initiative/cpl-project-tracker#4873](https://github.com/CPL-Initiative/cpl-project-tracker/pull/4873)
   deploys; the Priority 2 drill-in on the public funding page in Light and Dark; the true statewide counts on CPL Pathways.
4. **implementation-funding:** [CPL-Initiative/cpl-project-tracker#4866](https://github.com/CPL-Initiative/cpl-project-tracker/pull/4866)'s Ready line once `test` passes on its head.
5. **my-cpl-stories:** read the `stories-sync.yml` run Sam's next save starts.
6. **Collection:** tail mode; S817 read Ready to read 4 (floor 25), 30 programs wait on a reader change; no paid read.
   **program-requirements-harvest:** read `s812c.md` and `s813a.md` on their branches; a paid read only under tail mode;
   the Thursday Dec 17 rotation captures the next five by newest `loaded_at`. Then the commons, library and
   governance-team-enablement lanes as their NEXT lines say.

## Open asks for Sam (carried, with defaults)

- The pair apply: 68 new canonical names by Rule 1 (example: *Substance Abuse (Industry Certification)*). Default: not applied.
- The *3..* units clip beside Listed on CVC, Adopt and CPL on a narrow CPL Pathways card. Default: leave.
- The closing panel's face: Valencia (marked by a save) or Rocio (the Dec 14 legacy mark); clear the other. Default: Valencia.
- The attestation form's intro: *demonstrated by* (his revision) and its lowercase *noncredit to credit*. Default: as is.
- Carried from S815: his next save in the Stories manager; the logo box on 11 stories; the other 36 story permissions;
  his click on Revise (Module 3.3); retry Module 4.1; the two role titles on Our Process; the Library's human
  accessibility review.

## Patterns and safety

- A test that reads data a job writes passes locally and fails under CI's status pin: give it its own fixture, and
  reproduce with `bash scripts/pin_status_data.sh` in a scratch worktree.
- Print the ledger's `N/N checks passed` shape, or a floor reads as a lost count.
- Simulate an apply end to end in a scratch worktree before shipping its runner; a rule that re-decides its own scope
  needs a fixed point.
- A runner that renames rebuilds and stages `kb/credential_title_moves.json`, and never commits a pinned, reviewed list.
- Apply EXIF orientation before re-encoding a photo; a per-story frame is measured on one file.
- A merged load is not a loaded one: one live SELECT on the receipt.

## Let go at sign-off

S817 held PR subscriptions on [CPL-Initiative/cpl-project-tracker#4870](https://github.com/CPL-Initiative/cpl-project-tracker/pull/4870), [CPL-Initiative/cpl-project-tracker#4873](https://github.com/CPL-Initiative/cpl-project-tracker/pull/4873) and [CPL-Initiative/cpl-project-tracker#4874](https://github.com/CPL-Initiative/cpl-project-tracker/pull/4874), dropped at sign-off. No check-ins or artifact watches.

Next moniker: **SkyLapwing**.

> *Greetings, you are SkyLapwing (Session 818), see SkyKilldeer's handoff — docs/session_818_handoff.md — let's keep
> rolling with our queue.*
