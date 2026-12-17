---
title: "Session 814 handoff (from SkyKnot, S813, Dec 15, 2026)"
date: 2026-12-15
tags: [handoff, session-814]
superseded: true
superseded_by: session_821_handoff.md
---

# Session 814 handoff (from SkyKnot, S813, Dec 15, 2026)

You are Session 814, **SkyTurnstone**. S813 (SkyKnot, Sam driving, cloud, a conductor with workers) turned the dash's
cards blue, found that the Discipline card's *Not Mapped* row was general education areas, built #4834's follow-ups,
and took two Library asks from Sam. This is a **full** Rule 9 checkpoint at the context warning line; the conductor
then reached the emergency line (52,000 tokens left at 13:29Z).

Spend: not available; 2026-12-15T12:50Z to 2026-12-15T13:45Z.

**Not refreshed this checkpoint:** step 12's stamps (the headline pair, the routine's next run and the whole-harvest
measure in `kb/status/program-requirements.json` keep their last values; `written_at` too); step 7 (no pipeline-tab
change); steps 2 and 3 (no README change); step 5 (no new kb-note). No lane changed state, so §11's rows are untouched;
the standing-sheet pointer now names Sheet 201.

## Standing block

1. **Restart the COBIx watcher** in the background: `bash scripts/cobix_watch.sh [state dir]`, or search
   `commenter:cobi-cto updated:>=<today>` each turn. Clone rule: `--filter=blob:none` or `--depth=1`.
2. **Merge rules** ([`branch_policy`](reference/branch_policy.md#ending-the-reviewmerge-loop-sam-2026-12-03)): the
   `cobix-merge.yml` workflow merges, never a session. High-risk waits for COBIx's `No blockers on <head>`; low-risk
   merges on non-draft plus a green `test`. Merge `main` in only on `dirty`, pushed once. Never push to a cleared PR.
   No PR commits a generated status file or rebuilds the dependency map.
3. **Work order:** collection first (`r-collection-first-sam-2026-11-20`), fixes ranked by the M-ID cards they
   unblock (`r-collect-for-mids-work-order-sam-2026-11-20`). Sam's direct asks go first.
4. **Merge order now:** #4839 (low-risk), #4840 (low-risk, the Library's sort, focus and Close), then this checkpoint's PR (docs only).

## Conductor settings

Copied from [`conductor_mode`](reference/conductor_mode.md), *Settings (Sam, 2026-11-11)*; they apply when the session
runs as a conductor. Conductor model Fable 5.2 with COBIx; ultracode on; the conductor at medium effort; workers on
Opus 5.5; a worker that writes shared data or changes an apply runs at high effort; a review uses at most 9 agents;
cost limits $40 per college per run for program-requirements extraction and a separate $40 per college for SLOs, PLOs
and objectives, per run, never a pot. Paid runs go through the conductor.

## Shipped and open

- **#4837 merged (`5676afc7`):** the CPL Analytics cards read blue, *Download Excel* an underlined word; lowest pair 5.47:1.
- **#4838 merged (`9847cd10`, 13:29:25Z):** the Discipline card's *General Education Areas* row (about 336,750 CRs); *Not Mapped*
  keeps about 1,000 real gaps.
- **#4839 (head `361b0a9d`):** *Courses with objectives* view, the Curate TBA guard, *COBI can act on it now*.
- **#4840 (head `83606880`):** Library sort newest first, row focus, no sidebar on arrival, Close; the external-file
  title path has no test.
- **[Team Library sidebar: mock 2](https://claude.ai/artifact/MzNyEf6PBapziGzpgCiMdX)**, private to Sam, 14 notes.

## Decisions this run

`cpl_memory`, written by the conductor at 13:29Z: rulings `r-library-sort-focus-close-sidebar-mock-sam-2026-12-15` and
`r-library-revise-must-draft-on-page-and-export-sam-2026-12-15` (verified, Sam); proposed
`d-dash-cards-blue-for-gold-s813`, `d-dash-ge-areas-row-s813`, `f-not-mapped-is-ge-area-rows-s813`,
`d-rank-words-follow-owner-s813`, `p-worker-whole-read-of-giant-file-s813`,
`f-valencia-consent-recorded-in-manager-2026-12-14`, `f-remint-pin-waits-on-readiness-rebuild-s813`,
`p-library-drafted-piece-status-draft-cannot-redraft-on-page-s813`.

## Docs to read, in order

1. Rule 8's `cpl_memory` query: tags `library`, `commons`, `dash`; the slugs above.
2. Lanes: [`library`](reference/lanes/library.md) (*S813 SkyKnot*), [`commons`](reference/lanes/commons.md)
   (*#4837*, *#4834*), [`program-requirements-harvest`](reference/lanes/program-requirements-harvest.md),
   [`my-cpl-stories`](reference/lanes/my-cpl-stories.md).
3. Lessons, each *S813 SkyKnot*: `docs/library_lessons.md`, `docs/commons_lessons.md`, `docs/my_cpl_stories_lessons.md`.

## Priority work (from the lanes' NEXT lines)

1. **library, Revise drafts on the page (Sam's second ask, first):** a piece with no public copy whose drafts the
   Library holds counts as new whatever its status reads, in `library.js` (`isNewPiece`, `canDraftHere`) and
   `library-revise-draft/index.ts` line 127 (high-risk, needs its deploy), with a test on a record shaped like Module
   3.3's; the session wording leaves that path. Export as PDF and Word wait on Sam's word (mock 2, note 14).
2. **library, #4840:** see it through and check its four behaviors live. Then mock 2's answers (`read_comments`, slug
   `a9f9b513-183a-48af-bfae-feea19b0dbce`).
3. **commons, the dash live:** when `daily-dashboard.yml` run 49551420038 (on `9847cd10`) ends, read the cards on Pages
   in Light and Dark; do not dispatch again (GE Areas about 336,750, Not Mapped about 1,000; blue; #4832's student columns).
4. **commons, the pin:** read `pinned.ready_not_pinned` in the rebuilt `mapped_remint_readiness.json`, then *Next big
   move* and the *Ranked by what it frees* lines.
5. **program-requirements-harvest:** read `s812c.md` and `s813a.md` on their branches; a paid read only under tail mode.
6. **my-cpl-stories:** the next `mode=on` sync carries Valencia P. back; **cer-procedures** and
   **governance-team-enablement** as their lanes' NEXT lines say.

## Open asks for Sam

His answers on mock 2; his word on Export as PDF and Word as Library controls (mock 2, note 14); the other 36 story
permissions in the manager; retry Module 4.1; the two role titles on Our Process; the Library's human accessibility
review. [Sheet 201](https://claude.ai/artifact/FXuX9xzXfgqKh6uytygjwz) is current and fully answered.

## Patterns and safety

- Measure a bucket before styling it: *Not Mapped* at 92.5% was GE-area rows.
- A dispatch reads main when it starts; dispatch after the merge you want to see.
- A status test standing in for "the Library holds its drafts" sent Sam to a session; test the thing itself.
- Brief a worker on a giant file (`commons_front.js`, `library.js`) with grep and short ranges, never a whole read.

## Held at this checkpoint

Let go: opening a PR subscribed this session to it; #4837 and #4838 unsubscribed at merge, and the conductor drops
#4839 and any other open one at sign-off. Subscribe only where a PR waits on a COBIx verdict. The conductor drops the
wake on mock 2's comments; its preview server is stopped; two background checks end on their own. The workflow merges
#4839, #4840 and this checkpoint's PR.

Next moniker: **SkyTurnstone**.

> *Greetings, you are SkyTurnstone (Session 814), see SkyKnot's handoff — `docs/session_814_handoff.md` — let's keep
> rolling with our queue.*
