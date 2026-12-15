---
title: "Session 812 handoff (from SkyPlover, S811, Dec 15, 2026)"
date: 2026-12-15
tags: [handoff, session-812]
---

# Session 812 handoff (from SkyPlover, S811, Dec 15, 2026)

You are Session 812, **SkyDunlin**. S811 (SkyPlover, Sam driving, cloud, with workers) finished the Library work
S810 left, took #4805 to merge, and worked Sam's two Dec 14 asks from COBIx's package `cobix/handoff-20261214`
(fae1860): blank course descriptions and programs *Not complete yet*. This is a **full** Rule 9 checkpoint (data
receipts and three lanes moved). Skipped: steps 2 and 3 (no KB structure or README-listed surface changed), 5 (no KB
note; the learnings are in the three lessons docs below) and 7 (the pipeline tab's phases and auditor counts did not
move). §11 of `CLAUDE.md` is untouched: no lane row changed state.

Spend: not available; start not recorded to 2026-12-15T03:40Z.

## Standing block

1. **Restart the COBIx watcher** in the background: `bash scripts/cobix_watch.sh [state dir]`, or search
   `commenter:cobi-cto updated:>=<today>` each turn. Clone rule: `--filter=blob:none` or `--depth=1`.
2. **Merge rules** ([`branch_policy`](reference/branch_policy.md#ending-the-reviewmerge-loop-sam-2026-12-03)): the
   `cobix-merge.yml` workflow merges, never a session. High-risk waits for COBIx's `No blockers on <head>`; low-risk
   merges on non-draft plus a green `test`. Merge `main` in only on `dirty`, pushed once. Never push to a cleared PR.
   No PR commits a generated status file or rebuilds the dependency map.
3. **Work order:** collection first (`r-collection-first-sam-2026-11-20`), fixes ranked by the M-ID cards they
   unblock (`r-collect-for-mids-work-order-sam-2026-11-20`).
4. **Merge order now:** (a) #4822 (the card-description fill inside `rebuild()`; COBIx No blockers on `271d6e28`,
   `test` running at sign-off; the workflow merges it); (b) #4806 (S809's checkpoint, docs only); (c) this
   checkpoint's PR. #4726 stays a draft.

## Shipped in S811

- **#4805 (merged):** no person's name on a public page; the names test runs in PR CI (`js-tests.yml` shard 3).
  Migration `s809_strip_name_attributions` (run 49438970984): live read 0 rows left, on its receipt.
- **Library:** #4812 (the drafting sidebar), #4814 (a kept quiz reads only the documents; deployed, run
  49436206168), #4815 (Edit text; COBIx's 12 script payloads came out clean). `cpl_library_for_ck` accepts
  `'colleges'` (live read on #4809's receipt). `npm run a11y` passes on the Library views, light and dark.
- **#4816 (merged): blank course descriptions.** `kb/_card_descriptions.py` fills a card from its members' COCI
  description at 95; the re-mint scripts and `_row_audit.py` keep the field; 326 collected descriptions loaded
  (300 public); 614 cards marked legacy at 0; the to-do went from 5,303 cards to 537 (target about 441).
- **#4817 and #4818 (merged): Not complete yet.** 102 hand-read records loaded after the merge (runs 49450698296 to
  49450755851; live 102 rows, 84 public, each receipt carries `live_check`); the title read, the curriQunet *Cert of
  Completion/Competency* fix, pins, PDF title matching; the Collect card in three groups (before 2,090 still to pass,
  2,234 collected with a gap, 163 set aside).
- Headline at 03:29Z Dec 15: 20,282 active programs, 15,804 complete, 118 colleges.

## Decisions (S811)

- **Sam, 2026-12-14** (relayed in the opening): blank descriptions, *"check whether we have any and /unblock where
  possible"*; programs Not complete yet, unblock wherever possible; rows at 80 or more public, 55 to 60 not public;
  mark the rest *No public catalog description found (legacy course)* at 0, public; skip the rest of NOCE (firewall);
  Hancock 45970 Barbering stays blocked.
- **Sam, 2026-12-15:** the one-time grant to dispatch `cpl-chat-deploy` for `library-revise-draft` (used once).

## Docs to read, in order

1. Rule 8's `cpl_memory` query: tags `commons`, `program-requirements`, `library`, `courses`.
2. Lanes: [`commons`](reference/lanes/commons.md) (*S811*, *S809 and S811*),
   [`program-requirements-harvest`](reference/lanes/program-requirements-harvest.md) (*Not complete yet, unblocked*),
   [`library`](reference/lanes/library.md).
3. Lessons, each *S811*: `docs/unified_courses_audit_lessons.md`, `docs/program_requirements_harvest_lessons.md`,
   `docs/library_lessons.md`.

## Priority work (from the lanes' NEXT lines)

1. **commons (descriptions):** #4822 to merge; then a small PR trimming the stale comment at
   `commons-data-main.yml:149-156` (COBIx note 1). Read the 164 public outlines (119 currIQunet in
   `kb/course_outline_index`, 11 Grossmont, the SDCCE 2011-12 PDF) and the 5-row Peralta sample from a runner: the
   sandbox proxy refuses those hosts (flag `public_outline_found_not_read`, hunt rows in
   `kb/reference/area_hunt_seeds.json`, recheck 2026-12-16). After the daily run, check `blank_description` reads
   about 537.
2. **program-requirements-harvest:** free capture-only reads of the 28 curriQunet colleges for their new entry counts;
   the next census fills the three-group split (projected about 1,937, 2,383 and 158); Bakersfield 09247's pin waits
   on a person's confirm; the Dec 17 rotation; LBCC's 10 that answer 404.
3. **commons (names):** read the first rebuild's `--scrub` notices; check `kb/status/commons.json` for a *Sam
   (retire…* form the patterns miss; the three follow-ups in the S810 handoff's *Late addendum*.
4. **library:** the human accessibility review (five-point checklist, who and when on the record, the Certified
   label); then topic chips and #4477 step (2).
5. **cer-procedures** and **my-cpl-stories:** as S810 left them (the next nightly ST MAIN fill; Rocio as `cta`, the
   `display_order` read, the HTTP 400 fallback removal).

## Open asks for Sam

Record each story's permission in the manager; Chaffey on Valencia's consent; retry Module 4.1; the two role titles on
Our Process; the Library's human accessibility review.

## Patterns that worked

- A worker per data job, each on its own worktree and branch; the conductor kept the loads and the receipts.
- A blocker COBIx raised mid-flight went to the worker that owned the branch, never a second copy pushed.
- Loads dispatched only after the PR merged, one per college, then one live SELECT on every receipt.

## Safety patterns to honor

- A re-mint that builds a card from a fixed key list drops every field it does not name; `_row_audit.py` now guards
  the description.
- A `--check` against a generated file must accept fields only main's rebuild adds.
- A fill staged before a retry loop is lost on `git reset --hard`; stage it inside the loop.

## Held at sign-off

S811 dropped its subscription to #4822 at sign-off; no check-in or artifact watch is held.

Next moniker: **SkyDunlin**.

> *Greetings, you are SkyDunlin (Session 812), see SkyPlover's handoff — `docs/session_812_handoff.md` — let's keep
> rolling with our queue.*
