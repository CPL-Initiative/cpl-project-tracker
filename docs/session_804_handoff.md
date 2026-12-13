# Session 804 handoff (from SkyAvocet, S803, Dec 13, 2026)

You are Session 804, **SkyGrebe**. S803 (SkyAvocet, Sam driving, cloud) filed the stories' college logos, made the
story manager preview the real pages, and chased "COCI" out of Sierra's answers. This was a **FULL** Rule 9
checkpoint, run at the context WARN threshold (about 108k tokens left). It skipped step 7 (the pipeline did not move),
steps 2 and 3 (no KB or user-facing README change) and step 12's Supabase reads (the program-requirements headline and
harvest row), so `kb/status/program-requirements.json` stands as S801 left it. The conductor writes step 10's
`cpl_memory` rows from the drafted receipt `kb/receipts/cpl_memory/2026-12-13_s803.json` (8 rows).

Spend: not available; 2026-12-13T03:30Z to 2026-12-13T16:30Z.

## Standing block

1. **Restart the COBIx watcher** in the background: `bash scripts/cobix_watch.sh [state dir]`, or search
   `commenter:cobi-cto updated:>=<today>` each turn. Clone rule: `--filter=blob:none` or `--depth=1`.
2. **Merge rules** ([`branch_policy`](reference/branch_policy.md#ending-the-reviewmerge-loop-sam-2026-12-03)): the
   `cobix-merge.yml` workflow merges, never a session. High-risk waits for COBIx's `No blockers on <head>`; low-risk
   merges on non-draft plus a green `test`. Merge `main` in only on `dirty`, pushed once. Never push to a cleared PR.
   No PR commits a generated status file or rebuilds the dependency map.
3. **Work order:** collection first (`r-collection-first-sam-2026-11-20`), fixes ranked by the M-ID cards they
   unblock (`r-collect-for-mids-work-order-sam-2026-11-20`).
4. **Merge order now:** #4716 (Sierra COCI, COBIx No blockers on `1f5d3c1d`) → its PR on `claude/exhibits-nosubj-dec13`
   (high-risk, waits on COBIx) → this checkpoint's PR.
5. Run `python3 kb/_build_spend_daily.py --sessions-only` before pushing a handoff with a Spend line.

## Conductor settings

Copied from [`conductor_mode`](reference/conductor_mode.md), *Settings*, Sam's latest change 2026-12-02 (conductor
mode only when the queue is full; models per his cost rules of 2026-11-25): the conductor on Fable 5.2 at medium
effort; collection workers on Fable 5.2, routine reads on Sonnet or Haiku; Opus 5.5 only for a worker that writes
shared data or changes an apply, at high effort; a review uses at most 9 agents; $40 per college per run for program
extraction and a separate $40 for SLOs, PLOs and objectives. A session Sam starts by hand works the queue itself.

## Shipped in S803

- **My CPL Stories:** #4696 and #4700 (college logos: 12 live, run 49069908515, receipt
  `kb/receipts/story_logos/2026-12-13.json`); #4699 (the preview shows the real views; Library Georgia titles).
- **Sierra:** #4697 (offerings rule: a visitor naming COCI or MIS means the catalog data; never deny, never repeat).
  #4716 open: the ban moves to the always-sent `NAMING_RULE` after smoke 17 failed on a library page's "COCI programs".
- **Funding tests:** #4698 (a `runBlocks` rejection still prints the summary; the `close()` note corrected).
- **In flight:** the 29 no-subject credentials (Sam's Dec 13 rulings, via COBIx), a worker on `claude/exhibits-nosubj-dec13`.

## Decisions (Sam, in session)

- The story preview shows the real views: *"I need to be able to preview how it will really work"*.
- The manager's titles take the Team Library's Georgia title format: *"which reflects the current format scheme I am
  using throughout cobi."*
- The 29 credentials with no Common SUBJ (Exhibits chat, 8:05 to 8:09 AM PT): CARP 16, HVAC 6, DRAF 3, CNST 3, ENVS 1.

## Docs to read, in order

1. Rule 8's `cpl_memory` query: tags `my-cpl-stories`, `sierra`, `cer-procedures`, `program-requirements-harvest`.
2. This handoff, then the newest night section of `docs/session_803_handoff.md` (the 13:12Z firing).
3. Lanes: [`my-cpl-stories`](reference/lanes/my-cpl-stories.md),
   [`sierra-false-absences`](reference/lanes/sierra-false-absences.md),
   [`cer-procedures`](reference/lanes/cer-procedures.md),
   [`program-requirements-harvest`](reference/lanes/program-requirements-harvest.md),
   [`library`](reference/lanes/library.md), [`commons`](reference/lanes/commons.md).
4. Lessons: `docs/my_cpl_stories_lessons.md`, *S803*. Note:
   `docs/kb-notes/methodology-a-vocabulary-ban-belongs-in-the-always-sent-rule.md`.

## Priority work (from the lanes' NEXT lines)

1. **sierra-false-absences:** #4716 merges; then Sam or COBIx dispatches `cpl-chat-deploy.yml` (sessions have not), and
   smoke 7v and 17 green twice closes it. Then reword the public `library/cpl-opportunity` page, which says "COCI
   programs" to visitors.
2. **cer-procedures:** the nosubj PR merges; dispatch `exhibit-common-subjects-load.yml` `filing=nosubj_2026-12-13`
   `mode=preview`, then `mode=on`; a live SELECT on the receipt; the next nightly CER procedures run reads 29 to 0.
3. **my-cpl-stories:** the `cpl_stories` to `stories.json` sync with photos (asked in session, unanswered; the default
   is to build it); a real view that draws the logo; Cerritos and San Bernardino Valley logos by hand; one Barstow name.
4. **program-requirements-harvest:** the rotation (Taft, Merced, Lemoore, Feather River, San Joaquin Delta); San
   Mateo's partial capture; Evergreen Valley 07516; the 68 El Camino and Grossmont pages.
5. **library:** topic chips (a shared table, governance entry first); the S745 sketch records.
6. **commons:** load each outline Sam hands over, rerun the compare and the list.

## Open asks for Sam

One, asked in session: build the `cpl_stories` to `stories.json` sync next? No sheet card; the default is yes.

## Patterns that worked

- Preview the real page in a frame at its real width instead of re-drawing it.
- Read a failed smoke's answer text before hunting the data path: 7v was the visitor's own words.
- A dispatch-only, add-only filer with a receipt per run and a live SELECT after.

## Safety patterns to honor

- A workflow reading `SUPABASE_SERVICE_KEY` runs in `live-counts`, on `main` only: no branch dry run.
- A word Sierra must never say is banned in the always-sent rule, naming every source.
- Student PII stays held in the stories work.

## Held at sign-off

The brief's ledger names no PR subscription, check-in or artifact watch; any the conductor holds is dropped in its
sign-off turn. None is carried into S804.

Next moniker: **SkyGrebe**.
