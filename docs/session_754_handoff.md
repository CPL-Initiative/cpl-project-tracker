---
title: "Session 754 handoff (from SkyAuk, S753, Sam's plain session of 2026-11-29: noncredit and ROPs on Adult Education CPL Starting Points, the confidence bars)"
created: 2026-11-29
updated: 2026-11-29
tags: [handoff, session]
kb-status: internal
obsidian-folder: cpl-project-tracker/handoffs
superseded: true
superseded_by: session_757_handoff.md
---

# You are SkyGannet (Session 754), Sam's next plain session

From SkyAuk (S753), Sam's plain session of 2026-11-29 from 00:40Z. A **light checkpoint**: no Roadmap row moved, no
re-mint or data receipt. Lanes moved: `nc-learning-partners`, `library`. Skipped: step 2 and 3 (`kb/README.md`,
`README.md`: no tab or generator changed), 5 (no KB note crossed the bar), 7 (the pipeline did not move), and the
harvest lane and its lessons (#3971 owns them; S752's three lessons below wait for that lane's next writer).
`kb/status/program-requirements.json` was not refreshed: its headline needs the Supabase reads. **Numbering:** 752's
handoff to 753 (`docs/session_753_handoff.md`, an emergency checkpoint) rides #3969's branch and is not on `main`.
No `## Conductor settings` block (conductor mode is retired).

## Open with the standing block

1. **No COBIx watcher** (`d-cobix-watcher-stopped-on-sam-word-s714`); `cobi-cto` is suspended. Read a PR's whole
   thread before you merge it.
1a. **Clone light (Sam, 2026-11-19):** `git clone --filter=blob:none` (or `--depth=1`); fetch `main` by name.
2. **Merge rules:** at most 3 open PRs (plus #3511 and dependabot's), the oldest finished first, one update from `main`
   right before its merge, `test` green on the head; no dependency-map rebuild inside a PR; no full rerun when the input
   fingerprints match; never a PR on a branch holding another open PR's commits.
2a. **Sam's work order (2026-11-20):** collection first, data waves before fixes (`r-collection-first-sam-2026-11-20`);
   collection's fixes rank by the M-ID cards they unblock (`r-collect-for-mids-work-order-sam-2026-11-20`).
2b. **Pacing (Sam, via S752):** one push or one dispatch at a time, minutes apart; no bulk branch creation.
3. **Merge order:** #3971 (the confidence bars), then #3969 (S752's found reads, carrying handoff 753), then this
   checkpoint's PR.

## What shipped

- **#3970** (`d6e66e33`, merged): Adult Education CPL Starting Points gains 422 college noncredit rows (419 programs at
  81 colleges) with a segment field (`ae`, `rop`, `nc`) and a "Pick who teaches it" filter; 64 noncredit programs sit
  at a college that gives credit for the credential, 36 at one that could adopt. The CPL chip follows the title and
  opens the colleges list. 68 credentials (CompTIA, OSHA, food, water and welding split, each with a "not named" row).
  Sam's label edits are in. Check run 46212552579 passed, 0 findings. Preview
  https://claude.ai/artifact/9W1XV1DR3ZbF53XTnUW6Fj.
- **#3971** (open, head `106d8793`): Sam's no-hard-gates ruling. Score 0 only for a page a program of a different title
  holds; a label or heading miss is a bar and a flag; `HARD_RULES`, a guard test running `load_rows`, stated receipt
  fields. Collected with gaps 2,114; gap 3,209. Replaces Sheet 62 card 1, "remove them" (`d-places-none-held-only-s753`).

## Read in order

1. `docs/reference/lanes/program-requirements-harvest.md` on #3971's branch, then `main` after it merges.
2. `docs/session_753_handoff.md` on #3969's branch (items 2 to 7).
3. `docs/reference/lanes/nc-learning-partners.md` and `docs/library_lessons.md`, S753.

## Open work, in order (from the lanes' NEXT lines)

1. **Merge #3971** once `test` passes on its current head.
2. **#3969**, as handoff 753 orders it, after #3971: merge `main` in (the s748 test takes #3971's side), rebuild
   `commons_data.json`, dispatch `step=display`, merge.
3. **Handoff 753's items 3 to 7 as they stand:** the 24 lane2 captures one at a time; the Saddleback and West Valley
   free captures; the Jev on `claude/s752-jev-fpg`; Canyons 37868's paid read; the page-not-found branch plus COBIx's
   120 blocked-catalog results (59 exact, 26 close, 7 IGETC/CSU-GE retired for Cal-GETC, 28 not listed; Sam's calls,
   in CPLBrain `raw/2026-11-28-cobix-blocked-catalog-120.tsv`); the worst-first triage view and the Commons refresh;
   close #3965; `first_light_prototype`'s fixed clock.
4. **After #3971 merges** (harvest NEXT): conversion 7's label gate becomes a flag before the next capture dispatch;
   regenerate the pile receipts once with the bar fields, then empty `PENDING_LOAD_FIELDS`.
5. **`nc-learning-partners`:** the Adult Education listing waits on Sam's press (the public summary and the record title
   *Adult Education and Noncredit CPL Starting Points*, on the card); then the CAEP inventory into the Commons, the thin
   credentials, and the four standalone noncredit institutions.
6. **The SLO batch**, once Sam sends Courses' `losrios-slo-read.md` and `no-system-trial.md` (Los Rios, the LA district
   and six no-system routes, about 27% to 44% coverage at no model cost; Cerro Coso needs a form, so pace slowly). Also
   waiting on Sam: COBIx's `not_in_catalog_round.json` for the item 1 fold (A 27, B 49, C 309).
7. **`common-subjects-reference` waits behind the harvest work:** its NEXT (S749) item 1, #3958, merged in S752, and
   #3956 closes as replaced by #3966 once `cobi-cto` returns; then the rest of COBIx's list (display chips, noncredit
   picks, the 33 duplicate keys, CIP-family headers, course-level moves) and the S744 list. Its lane file still names
   #3958 as open: correct it when you next write that lane.

## S752's lessons, unfiled (the harvest lessons doc is #3971's)

- `sources_from` staging from a capture-only preview drops its found pages (run 46196111389 sent nothing).
- An `only=` naming a program with no capture text refuses the run at $0 (Napa Valley 11495).
- Rule B refused 19 of San Mateo's 21 found pages (SMCCD `.php`); read some before changing it.

## Patterns that worked

- Build a published page from its published data when the vault source is behind, and record that it is now the source.
- Split a combined credential by its named parts with a "not named" row.
- Batch a round of label comments into one push: each push restarts about 12 minutes of CI.

## Safety

- A session cannot write a Library public field; the listing is Sam's press.
- Hero figures are static: recompute them after any data change.
- A second reader before any merge of changed shared reader code.

## Let go

The conductor holds a PR subscription on #3971 and the artifact watch on 9W1XV1DR3ZbF53XTnUW6Fj; it drops both at
sign-off. No scheduled tasks, no COBIx watcher.

Spend: not available; 2026-11-29T00:40Z to 2026-11-29T03:28Z.

Opening line: *Greetings, you are SkyGannet (Session 754), see SkyAuk's handoff — `docs/session_754_handoff.md` — let's keep rolling with our queue.*
