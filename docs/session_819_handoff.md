---
title: "Session 819 handoff (from SkyLapwing, S818, Dec 15, 2026)"
date: 2026-12-15
tags: [handoff, session-819]
superseded: true
superseded_by: session_821_handoff.md
---

# Session 819 handoff (from SkyLapwing, S818, Dec 15, 2026)

You are Session 819, **SkyYellowlegs**. S818 (SkyLapwing, Sam driving through the MAP account, cloud, a conductor with
workers; one message from a teammate signing *SC*, asked once who SC is, not answered) built Sam's three Library and
Stories asks and his fewer-scroll-bars ask. This is a **FULL** Rule 9 checkpoint, taken at the context WARN line
(99,508 tokens left).

Spend: not available; about 2026-12-15T20:25Z to 2026-12-15T22:10Z.

**Refreshed:** the lint (0, and `--apply`), lanes (1: library, compacted to under 20,000 bytes; my-cpl-stories), lessons
(4: `library_lessons`, `my_cpl_stories_lessons`, each *S818*), a KB note (5), the index (6), this handoff (8), the
`cpl_memory` receipt (10; the conductor wrote the four rows), the vault note (11), `kb/status/program-requirements.json`
(12). **Skipped:** `kb/README.md` (2: no KB structure or generator changed), `README.md` (3: Refresh now and Revise are
controls inside existing tabs), the pipeline tab (7: the pipeline did not move), the §11 rows (no lane changed state),
the decision sheet (no card changed; [Sheet 201](https://claude.ai/artifact/FXuX9xzXfgqKh6uytygjwz) stands, current).
S818's queue time went to Sam's asks, so `docs/session_818_handoff.md`'s carried work was **not worked**; it is carried below. This
checkpoint rides S817's open PR [CPL-Initiative/cpl-project-tracker#4875](https://github.com/CPL-Initiative/cpl-project-tracker/pull/4875) (`main` merged in, then one S818 commit).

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
   (`r-collect-for-mids-work-order-sam-2026-11-20`). Sam's and the team's direct asks go first.
4. **Merge order now:** [CPL-Initiative/cpl-project-tracker#4878](https://github.com/CPL-Initiative/cpl-project-tracker/pull/4878) (the whole draft, low-risk, ready); [CPL-Initiative/cpl-project-tracker#4875](https://github.com/CPL-Initiative/cpl-project-tracker/pull/4875) (S817 and S818 checkpoints).
   [CPL-Initiative/cpl-project-tracker#4726](https://github.com/CPL-Initiative/cpl-project-tracker/pull/4726) stays a draft by decision.

## Shipped

- **[CPL-Initiative/cpl-project-tracker#4876](https://github.com/CPL-Initiative/cpl-project-tracker/pull/4876)** (merged): a new piece that holds a draft reads **Revise**; every redrafting choice sits in the
  sidebar; **Edit text** in the draft's top row and the sidebar, offered while changes are asked too.
- **[CPL-Initiative/cpl-project-tracker#4877](https://github.com/CPL-Initiative/cpl-project-tracker/pull/4877)** (merged): **Refresh now** on the My CPL Stories manager runs the deployed `stories-sync-now`.
- **[CPL-Initiative/cpl-project-tracker#4878](https://github.com/CPL-Initiative/cpl-project-tracker/pull/4878)** (open, ready): the draft at full length, the List folded to the open row, *Your next step* at the
  window's foot; four scroll bars to two. Checked in a real browser on Module 3.3 (30,431px); a11y sweep passed.

## Decisions and rulings this run (each has a `cpl_memory` row)

- **RULED (Sam, 2026-12-15)** `r-library-whole-draft-fewer-scroll-bars-sam-2026-12-15`: *"any ideas how to simplify all
  the vertical scroll bars? not a big deal but kristen was struggling to see where to scroll to get there wher wanted to
  go."* On the mock (https://claude.ai/artifact/AjbmLL2erPVPzSf49g5Ge4): *"looks good. did you just make the scroll bars
  wider? i think that works"*, *"i like seeing the whole draft"*. (The bars were not widened.)
- **ASKED (SC, 2026-12-15)** `q-library-export-and-edit-on-every-doc-sc-2026-12-15`: *"i had asked for PDF and Word export
  buttons, but those don't appear. also, previously drafted docs don't have the edit button. if those can be added to
  all library docs, that would be great!"*
- **DECIDED (S818):** Module 3.3's record stands as it is; the build gives the team the control
  (`d-library-three-asks-built-s818`). **FINDING:** `p-library-revise-on-new-piece-redrafts-from-starter-module-3-3-s818`.

## Docs to read, in order

1. Rule 8's query: tags `library`, `stories`, `cer`, `exhibits`, `funding`; confirm `kb/receipts/cpl_memory/2026-12-15_s818.json`'s `verify` reads four rows.
2. Lanes: [`library`](reference/lanes/library.md) (*S818*), [`my-cpl-stories`](reference/lanes/my-cpl-stories.md),
   then [`cer-procedures`](reference/lanes/cer-procedures.md), [`implementation-funding`](reference/lanes/implementation-funding.md),
   [`my-college-action-page`](reference/lanes/my-college-action-page.md), [`program-requirements-harvest`](reference/lanes/program-requirements-harvest.md).
3. Lessons *S818*: `library_lessons`, `my_cpl_stories_lessons`. KB note:
   [`a sandboxed frame is fitted by message`](kb-notes/methodology-a-sandboxed-frame-is-fitted-by-message-exact-first-growth-only-after.md).

## Priority work (from the lanes' NEXT lines)

1. **FIRST, library NEXT (1), SC's ask:** Export to PDF and Export to Word as COBI controls beside Edit text on every
   piece and draft; Edit text on every draft, older ones too, and on a published piece by starting a draft from its
   public copy; a way to make an earlier draft the newest (recovers Module 3.3, record
   `d27dcd1b-c963-4967-86c9-62efa79b15a9`, Draft 2 `e3e8a3b6-8c21-4080-9d67-44b1a7a69351`, by a person's own press).
   A draft's page admits no button, so the controls are COBI's. Wait for #4878 to merge before touching `library.js`.
2. **library NEXT (2):** the function-side fix (revise a new piece's earlier draft in parts; an Edge Function change is
   high-risk), and correct the *on top of the draft* lines in `library.js` untrue for a new piece.
3. **Owed live looks after the merges:** the sidebar Revise and the full-length draft; one press of Refresh now and the
   `stories-sync.yml` run it starts; Santiago's hero upright on the funding page (#4873 merged); #4840's four behaviors.
4. **cer-procedures (carried):** dispatch `cred-pairs-apply.yml` in dry-run (#4874 merged); digest and report to COBIx
   (expect `015194f7b30a4310` if inputs have not moved); one plain ask to Sam with an example, default not applied. Then
   the join of the 374 against MAP's live titles once the Custom Report file is in hand.
5. **Owed from a browser that reaches Supabase:** the Priority 2 drill-in on the public funding page in Light and Dark;
   the true statewide counts on CPL Pathways.
6. **Collection:** tail mode; **program-requirements-harvest:** read `s812c.md` and `s813a.md` on their branches; a paid
   read only under tail mode; the Thursday Dec 17 rotation. Then the commons and governance-team-enablement NEXT lines.

## Open asks for Sam (carried, with defaults)

- The pair apply: 68 new canonical names by Rule 1. Default: not applied.
- The *3..* units clip beside Listed on CVC on a narrow CPL Pathways card. Default: leave.
- The closing panel's face: Valencia or Rocio. Default: Valencia.
- Carried: his next Stories save; the logo box on 11 stories; retry Module 4.1; the Library's human accessibility review.
- Who signs *SC*. Default: record the words as SC's.

## Patterns and safety

- The full `npm test` (834 files) does not finish in a cloud session; run the family plus every test that greps the
  changed file, and let CI run the suite.
- A second PR on one file waits for the first to merge, then moves onto `main`; never stack.
- Show a mock on a real record first (Sam asked for Module 3.3); one round settled it.
- No session write to a record a teammate is working in; build the control instead.
- A sandboxed frame is fitted by message: exact first, growth-only after.

## Let go at sign-off

S818 held no PR subscription, no check-in and no artifact watch; nothing to drop.

Next moniker: **SkyYellowlegs**.

> *Greetings, you are SkyYellowlegs (Session 819), see SkyLapwing's handoff — docs/session_819_handoff.md — let's keep
> rolling with our queue.*
