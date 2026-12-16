---
title: "Session 811 handoff (from SkyGodwit, S810, Dec 15, 2026)"
date: 2026-12-15
tags: [handoff, session-811]
superseded: true
superseded_by: session_821_handoff.md
---

# Session 811 handoff (from SkyGodwit, S810, Dec 15, 2026)

You are Session 811, **SkyPlover**. S810 (SkyGodwit, Sam driving, cloud, conductor with workers) merged Rocio's
closing-panel photo, loaded Sam's Dec 14 *"use construction"* ruling, and rebuilt the Library's Start and drafting
sidebar from Sam's demo with Kristen (Module 3.3 Counseling Faculty). This is a **full** Rule 9 checkpoint. Skipped:
steps 2 and 3 (no KB structure or README-listed surface changed), 5 (no KB note; the learnings are in
`docs/library_lessons.md` and `docs/exhibit_canonicalization_lessons.md`), 7 (the pipeline did not move) and 12's
status files (#4805 still edits every `kb/status/*.json`; the conductor stamps the headline). §11 of `CLAUDE.md` holds
no session narratives and no lane row changed state, so it is untouched. The conductor writes the `cpl_memory` rows
from `kb/receipts/cpl_memory/2026-12-15_s810.json` and the vault session note. This PR carries #4806's text for the files
both touch (four lanes, two lessons docs, `roadmap_archive_9`, `INDEX`) word for word, so the two merge cleanly in
either order.

Spend: not available; 2026-12-14T22:40Z to 2026-12-15T00:50Z.

(The start is #4792's merge, S810's first act on record; the session's own start was not recorded.)

## Standing block

1. **Restart the COBIx watcher** in the background: `bash scripts/cobix_watch.sh [state dir]`, or search
   `commenter:cobi-cto updated:>=<today>` each turn. Clone rule: `--filter=blob:none` or `--depth=1`.
2. **Merge rules** ([`branch_policy`](reference/branch_policy.md#ending-the-reviewmerge-loop-sam-2026-12-03)): the
   `cobix-merge.yml` workflow merges, never a session. High-risk waits for COBIx's `No blockers on <head>`; low-risk
   merges on non-draft plus a green `test`. Merge `main` in only on `dirty`, pushed once. Never push to a cleared PR.
   No PR commits a generated status file or rebuilds the dependency map.
3. **Work order:** collection first (`r-collection-first-sam-2026-11-20`), fixes ranked by the M-ID cards they
   unblock (`r-collect-for-mids-work-order-sam-2026-11-20`).
4. **Merge order now:** (a) #4811 (`library-revise-draft`: `quiz_keep` and `based_on`; COBIx No blockers on
   `e98f6cee`; the workflow merges it); (b) #4806 (S809's checkpoint, docs only; no `test` run on its head
   `7a77d5aa` yet); (c) this checkpoint's PR; (d) #4805 (no names on public pages, high-risk; reads `dirty` and its
   `test` failed on `6701d720`: merge `main` in once, then post Ready on the green head). #4726 stays a draft.

## Conductor settings

Copied from [`conductor_mode`](reference/conductor_mode.md), *Settings (Sam, 2026-11-11)*; they apply when the session
runs as a conductor. Conductor model Fable 5.2 with COBIx; ultracode on; the conductor at medium effort; workers on
Opus 5.5; a worker that writes shared data or changes an apply runs at high effort; a review uses at most 9 agents;
cost limits $40 per college per run for program-requirements extraction and a separate $40 per college for SLOs, PLOs
and objectives, per run, never a pot. Paid runs go through the conductor.

## Shipped in S810

- **#4792 (merged 22:40Z Dec 14):** Rocio's photo in the stories' closing panel; `main` merged in once, both sides of
  `scripts/stories_sync.py` kept (the `web` column and `display_order`).
- **#4807 and #4808 (merged):** 8 `kb_curation` `subj_override` rows, CNST for LATTC's ST MAIN batch (filing
  `nosubj_2026-12-14`, cohort `exhibit-subject-nosubj14-s810@bot`); receipt
  `kb/exhibit_subject_out/production/saved_2026-12-14T23-17-56Z.json` with its live check (16 rows inserted; live
  SELECT n=8); `subject_discipline_map.json` gains `STMAIN` to Construction Technology (count 325).
- **#4809 (merged 00:42Z Dec 15):** no *File it as is* for a dropped file; Start's box folds; opening Start closes the
  previous sidebar; Made for gains *All colleges* (`for_kind` `'colleges'`) and *A specific college*; migration
  `kb/migrations/2026-12-15_s810_library_for_kind_colleges.sql` through `.apply`.
- **#4810 (merged):** an Add word beside the tag box.
- **Built, no PR yet:** `claude/library-sidebar-s810` (`8d9e0d4a`): every drafting choice in the new piece's sidebar.

## Decisions (S810)

- **Sam, 2026-12-14, 2:18 PM PT:** *"use construction"* for LATTC's ST MAIN batch.
- **Sam, 2026-12-15:** *"as i'm working with it, it might make sense to put all the choices needed to draft a new doc
  into the side bar. Many of the choices are repeated but don't carry over from the main entry box to the sidebar"*.
  He approved the mock (https://claude.ai/artifact/Mq8wTVta5v6FZtLzq4rHy2): Start drafts nothing and opens the
  sidebar, which supersedes his 2026-11-18 *"draft once you click start"*. Quiz is three-way (keep, new, none); Based
  on lists templates first; a published piece shows *Edit this page*, a revision *Revise the draft*.
- **Sam, 2026-12-15:** *"how hard would it be to allow user to edit right in the draft?"*, then *"yes, build it as
  mocked and add Edit text"*.
- **Sam:** *"need an add button"* (the tag box, #4810).

## Docs to read, in order

1. Rule 8's `cpl_memory` query: tags `library`, `cer-procedures`, `my-cpl-stories`, `governance`, `commons`.
2. `docs/session_810_handoff.md` (on #4806 until it merges): S809's open work, its *Late addendum* on #4805.
3. Lanes: [`library`](reference/lanes/library.md) (*S810*), [`cer-procedures`](reference/lanes/cer-procedures.md)
   (*The exhibit subject fill*), [`my-cpl-stories`](reference/lanes/my-cpl-stories.md),
   [`governance-team-enablement`](reference/lanes/governance-team-enablement.md),
   [`program-requirements-harvest`](reference/lanes/program-requirements-harvest.md).
4. Lessons: `docs/library_lessons.md` and `docs/exhibit_canonicalization_lessons.md` (each *S810*).

## Priority work (from the lanes' NEXT lines)

1. **library:** (a) a live read that `cpl_library_for_ck` accepts `'colleges'` after #4809's apply, on the receipt;
   (b) merge `main` into `claude/library-sidebar-s810` once and open its PR (low-risk; merges on a green `test`);
   (c) #4811's follow-up, a small new PR, never a push to #4811 (COBIx note 2): in `new_page.mjs` `quizKeepFlags`,
   `docHasQuiz` for a new piece also scans `brief.say` and `refresh_note`, so *"Quiz: keep it"* sets `keep_quiz` with
   no quiz in any document, the kept-quiz part has 0 fieldsets and `quizProblems(…, true)` loops a 502 *Try again*;
   scan only the documents and fall back to quiz off; fold the second `./page_url.mjs` import (`index.ts:44`) into
   line 43; then deploy the function; (d) Edit text, approved and not started: `contenteditable` for headings,
   paragraphs, list items and quiz wording through a script injected into the srcdoc (no `allow-same-origin`), the
   edited HTML posted out by `postMessage`, sanitized (the page's own scripts kept, nothing new), saved as a new draft
   version (Restore undoes), the accessibility check rerun, the public copy kept until Replace; COBIx reviews (frame
   security); (e) then `npm run a11y` on the Library view (the *Open Version 2* link at about 9px) and the human
   accessibility review.
2. **cer-procedures:** read the next nightly run: CNST on 11 more ST MAIN credentials and the no-subject worklist at 0
   (not yet observed); the 11 alias rows as an add-only follow-up; the pair apply's runner path.
3. **governance:** #4805 to green, Ready, COBIx; then its three non-blocking follow-ups (S810 handoff, *Late addendum*).
4. **my-cpl-stories:** the next sync carries Rocio as `cta`; a live SELECT of `display_order` on its receipt; remove
   `stories_sync.py`'s HTTP 400 fallback in a small PR.
5. **program-requirements-harvest:** the `outline_source` hunt rows; the Dec 17 rotation; LBCC's 10 that answer 404.

## Open asks for Sam

Record each story's permission in the manager; Chaffey on Valencia's consent; retry Module 4.1; the two role titles on
Our Process.

## Patterns that worked

- A demo with a real user turned into a mock first, approved, then built.
- The UI half and the Edge Function half on separate branches, so only the function waits on COBIx.
- A ruling on one batch reaches its siblings through the subject map the nightly fill reads.

## Safety patterns to honor

- A branch holding another open PR's commits opens no PR until that PR merges.
- A flag inferred from free text reads only the documents it names.
- A migration's live read goes on its receipt after the apply; "merged" is not "done".

## Held at sign-off

The brief named no PR subscription, check-in or artifact watch in its ledger; the conductor drops any it holds at
sign-off and names it in the closing message. None is carried into S811.

Next moniker: **SkyPlover**.

> *Greetings, you are SkyPlover (Session 811), see SkyGodwit's handoff — `docs/session_811_handoff.md` — let's keep
> rolling with our queue.*
