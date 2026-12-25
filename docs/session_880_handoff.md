---
title: "Session 880 handoff (from Sky 879)"
created: 2026-12-25
updated: 2026-12-25
tags: [handoff, session]
obsidian-folder: cpl-project-tracker/handoffs
---

# Session 880 handoff (from Sky 879, 2026-12-25 UTC)

Sky 879 is still working when this is written (18:51Z). It is a saving checkpoint, run on Rule 9's commit count. The live short notes are on
the branch `claude/s880-notes`; if that branch holds a newer copy of this file, read that one. Skipped: `README.md`, the Pipeline tab, a new KB note
and the whole-harvest measure (no re-mint, no data load, no tab change).

## The live notes (19:20Z; newer than the checkpoint's copy)
- **Merged:** #5485 (the checkpoint) and #5483 (step 5b, the *confirm* and *doubt* rounds; COBIx *No blockers*). This branch was restarted on `main` after them.
- **[#5486](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5486) OPEN,** head `d9ec57e3`: the round's form saves the reason a person typed (a live bug since #5482; nothing was lost, nobody had used a round), with COBIx's three options from
  #5483. Labeled `cobix-review`, ready, subscribed. **Post its Ready line once `test` passes.**
- The checkpoint's other parts are done: the `cpl_memory` row, friction issue #5484, the vault's note (CPLBrain #1109; the closing checkpoint updates that one file). Fetch branches by name only.
- **Step 6, first part, is built** on `claude/cc-step-6-fold-rounds` (`33734ee5`, pushed, no pull request yet; rebased onto #5486's branch; once #5486 merges, `git rebase --onto origin/main claude/cc-round-reason-saved`). `foldlook` (88 items, 238 courses; 71 default to keep, 17 to fold) and `foldretire` (85) work on the real
  file; the page's half took seven small edits. **Done since (19:15Z):** 12 tests (76 of 76 pass) and both fields mapped under
  DR-04, M-ID identity. The lane line is in, and the accessibility check on
  `commons-lists-foldlook` and `commons-lists-confirm` found nothing at 390 and 1440. **CHECK FIRST:** in a browser the
  first `foldretire` item, BIOL M1150, reads *The list shows a local course under it again*, because `titleOf` has a title for it. Find out whether the list holds rows for M-IDs with no local course (then the line in `foldretireLine` is false and must
  read the row's own local-course count) or the courses really came back (then the default must be *keep*). Looks saved: `scratchpad/cc1/foldlook1440.png`, `foldretire390.png`. **Left (19:16Z; skip what this line says is done):** `a11y.config.js` targets, deliberate breaks, a look at 1440 and 390 with `round.js job=foldlook|foldretire`, then rebase on `main` once 5b and the fix are in, and
  open the pull request (`cobix-review`, *CC step 6 of the PR order*). **Then** `nosubj` on its own branch.
- Nobody had used the live round when the dropped reason was found (0 rows `via cc-round`), so nothing was lost.
- After both merge, restart this branch on `main`. Fetch branches by name only: a bare `git fetch origin` pulls the whole history.

## Step 6, the design so far (19:05Z, read from the files; nothing built)
- **No page writes a fold ruling today,** and both files hold zero rulings, so the round is the first writer of two fields. Map `field:kb_curation.cid_pattern_fold_look` and `field:kb_curation.cid_pattern_fold_retire` in
  `kb/governance_surface_map.json` beside `ccr_procedure_request` (Rule 10 a3), with the reason. `subj_override` is mapped already.
- **`foldlook`:** items are the open rows of `flagged_for_review` in `kb/reference/cid_pattern_folds.json` (88 of 238; `pick` in `commons_jobs.js` filters them): `college`, `course`, `title`, `units`, `from_mid`, `target`, `target_title`, `tier`, `evidence`.
  Key `_CID_FOLD_LOOK::<college>|<course>|<from_mid>|<target>` (`foldlookKey`). Answers *fold* or *keep*; *With Support* stays separate (Sam, 2026-12-02). A row missing any of the four names cannot be ruled on. The default's confidence must come
  from `evidence`, never typed in: read what the numbers are before choosing.
- **`foldretire`:** items are `emptied_mids` (85: `mid`, `title`, `members_before`). Key `_CID_FOLD_RETIRE::<mid>`. Answers *retire*, or *keep* with a reason, which the file requires.
- **What a save does:** nothing moves. A fold waits for the next build of the fold file; a retirement goes through the re-mint playbook. The course leaves the job's count at once (the counts read both live). A later live row wins over the file.
- **The row's shape** is in each file's `_what`; write the same fields. One row a press, a fresh read first, Undo by save time, as the other rounds do. The key is the item's own, so a second ruling on it merges: keep the earlier value in `before`,
  and file it again on Undo (as the *also list* does).
- **`nosubj`:** 22 credentials with no common subject. The Exhibits page's editor saves it today (`exhibits.js` `FIELD_CRED_SUBJ`): `kb_curation` key `_CREDENTIAL_REVIEW::<title>`, field `subj_override`, value the common subject's code. The front page
  reads which are filled at `commons_front.js` 3790 to 3830 (`nosubjLive`: a non-empty row newer than the worklist's build); that reader moves to `commons_jobs.js` with the round, as the doubt reader did, and its list is `exhibits`. Next to read: the
  worklist file's rows (is there a suggested subject and a confidence?) and what else the editor writes beside it (`subj_source`, the second-subjects field at `exhibits.js` 79).
  Its filed rulings are `kb/reference/nosubj_subject_rulings.json` (391 rows: `title`, `code`, `ruling: "assign_subject"`, `at`, `who`, `words`, `source_kind`); the open 22 come from the worklist the front page reads beside it (find it near line 3786).
- **`foldlook`'s facts:** each row's `person_flags` says why a person must look (for example *level word differs (advanced vs intermediate)*), so show it first; count its kinds and decide the default for each kind (a level word that differs points to
  *keep*). `tier` is likely 128, strong 110. `evidence` holds `margin_over_second` (all 238), `catalog_description_vs_descriptor_cos` (225), `outline_vs_descriptor_cos` (106), `pattern_title_match`, `group_units_share`.
- **`foldlook`'s kinds (19:05Z):** 216 are one part of a sequence against a single-course descriptor (178 of them also differ by level, lab or step), 9 Honors, 6 level, lab or step, 4 a level word, 3 *With Support*. Honors and *With Support* default to *keep*
  by Sam's own rules (`sam-honors-own-mid-2026-11-13`; R1 of 2026-12-02). For the sequence parts, group by `from_mid` and `target` so one answer can cover a group (238 courses, 88 M-IDs), and read 2 or 3 real ones before choosing the default.
- **`foldlook`'s default, from real rows (19:08Z):** 25 *Painting II* courses under ARTS M1024 are held against ARTS 210 *Introduction to Painting*; 22 *Ceramics II* and 17 *Life Drawing II* the same way. Part II or later defaults to *keep*; a Part I may fold. The
  numeral is in the flag, *sequence part (II)*. One item is a group (`from_mid`, `target`), 72 for the sequence parts, with its courses listed and one course changeable, as in the `confirm` round. **Branch started:** `claude/cc-step-6-fold-rounds`,
  local only, on 5b's head; nothing built.
- **Decided for step 6 (19:10Z, after the ninth compact; the code is read):** *(1)* A `foldlook` item is one common course (`from_mid`): 88 items, one target each, 238 local courses. One press saves one row a course; *Change one course* gives one its own answer
  (`one`, as `confirm` does). *(2)* Both fold rounds save with `CPL_COMMONS_SAVE.add`, so a row somebody saved is never replaced and no `before` is needed; `check` re-reads with `liveRulings`, leaves out every item that holds a live row, and
  `rest` says what a save leaves. *(3)* Two reads, *keep* and *fold*, as `doubt` has. The description's match alone cannot choose the default by kind (median 0.34 for Part II and later, 0.40 for Part I, 0.36 Honors, 0.78 *With Support*), so rank it against
  the 808 courses already folded in the same file (`folded`): but never alone: it would fold *Theatre History 2* into *Theatre History 1* (73) and
  *Paramedic Theory II* into *Paramedic Theory I* (75). So *keep* is the average of the signs a course has: its title is a later part (100) or the first (0), its level, lab or step differs (100 or 0), and how few of the folded courses it reads closer
  than; *fold* is the rest of 100. A `foldretire` item's *retire* is the average of its folds' signs (title match, margin over the next group, that same rank): 99 for *Botany, Plant Diversity, and Ecology*, 35 for *Introduction to the Visual Arts*. Honors and *With Support* have one read, *keep*, by rule. *(4)* The page needs two small changes: `roundEdit` names *move*
  as a confirm's first answer (take the round's first answer instead), and the *Which course* picker's label comes from `titleOf` (let the item name it).
- **`nosubj` is `kb/exhibit_subject_out/worklist.json`:** 22 items (`title`, `why`, `issuer`, `exhibits`, and for 3 of them `suggested`, a code from the title's words, *never a decision*). No page writes `subj_override` today; the loaders write it with
  `subj_source`. An item with no suggestion has no default, so its round opens on the picker. A save is stamped, so the front page's count drops at once.
- *Correction:* `foldlook` has 238 items (college courses) under 88 M-IDs; the list beside filters to the 88.

## Sam's words
- 2026-12-25, opening the session: *"let's keep rolling with our queue. Max effort, College Collections first, plan before building."*
- No new ruling this session. Courses 120 to 124 wait for his answer (below).

## What College Collections does now
`#commons/lists` is the one Commons view in the making ([brief](plans/college_collections_brief.md), [plan](plans/college_collections_plan.md),
[lessons](college_collections_lessons.md)). Eight pull requests merged on Dec 25:
- #5476, the plan · #5472, Sky 878's handoff with the brief · #5477, step 1, the two looks of the page kept apart.
- #5478, step 2: *Work it here* and *Prompt area bot* replace *Open the job*, and a map of every link shows no old view and no dead end.
- #5479, step 3: one slim Phase 1 bar, from the front page's own figures. The Curate share corrects from 68% to 67%.
- #5480, step 4a: the job rulings are read in one place, `commons_jobs.js`. #5482, step 4b: the first job round, `misfile`.
- #5481, step 5a: each common subject names its courses to confirm, and a save that only adds.

## Open
- See the live notes above.

## Next, in order
1. **Step 6: the `foldlook`, `foldretire` and `nosubj` rounds.** Saves: `kb_curation` `cid_pattern_fold_look`, `cid_pattern_fold_retire`, `subj_override`. `RULINGS` in `commons_jobs.js` already reads the first two. A round is one entry in
   `rounds`; the page's half names no job, so a new round needs no page code. `remint` pins nothing from the page without Sam's word.
2. **Step 7: old addresses open their new home,** through `commons_addresses.js`, with `#commons/bar` folded into it. **Step 8:** `#commons` serves the one view and the front page's Priority List sidebar retires. Then items 12 to 15 of the
   [retirement plan](reference/commons_views_retirement_plan.md).
3. **Courses 120 to 124, for Sam.** His *"courses fine"* covered 115 to 119, so ask again and record nothing until he answers: 120 INTD M1034 Introduction to Textiles stays Interior Design, also Fashion and Related Technologies · 121 PUBS
   M1027 Spanish Translation of Specialty Areas to Court Interpreting, also Foreign Languages (COBIx: Foreign Languages) · 122 PUBS M1037 Spanish Reading and Writing for Interpreters to Court Interpreting, also Foreign Languages (COBIx:
   Foreign Languages) · 123 SLNA M1087 Academic Reading 1 (Ohlone) split between Reading (DEAF 189A, keeps the number) and English (DEAF 188A), both also Deaf and Hearing Impaired: DSPS (COBIx: Reading) · 124 SLNA M1092 Academic Reading 2
   (Ohlone) split the same way (DEAF 189B, 188B). Then 125 to 130, in [session 878's handoff](session_878_handoff.md). He can also answer them himself in the `misfile` round.
4. **After 19:30Z on Dec 25, read back:** Sierra's course list no longer shows the codes on CCC000520534 and CCC000585241. After a build that has #5463: Marin SPCH 155 in COMM M10AZ, COMM 155 in RTV M1001, Reedley AS 4 in AGAS M1139, no
   course lost. #5403's next run is about 19:40Z; a pass closes the issue.
5. **Read back live:** the bar on `#commons/lists`, and the `misfile` round signed out and signed in.
6. **The memory sweep:** 22 lane files lack *This is the one note for this workstream* (smallest first: `sierra-false-absences`, `discipline-crosslist`, `eacr-exhibit-cr-adoption`). Old text goes to `roadmap_archive_12.md`.
7. `bot/test-durations` waits for COBIx to open its pull request (asked on #5439).
8. **Two lanes wait while College Collections leads** (Sam's order for this session). `common-subjects-reference`: MUSC's second apply, and the WEXP cleanup's list still to be committed under `kb/reference/` (#4416). `program-requirements-harvest`: the
   night runs take the outline queue in order; the general education open slot stays off until its self-recall run.

## Asked of Sam, no rush
- Was the CEO email in the letters tab sent, and when? A live sign-in test: ask for a code, type a wrong one, see that the box stays.
- **Both Phase 1 dates rest on a busy stretch.** In the last 7 days COBI collected about 2 programs a day and January 17 needs 48; it curated about 15 items a day and January 7 needs 630. Both dates move later as mid-December's days leave the
  14-day window. COBIx agreed the rule stays.

## Queued, not started
- **A guard on Undo in the database.** The live delete policy on `kb_curation` lets any allowed reviewer delete any row; the page's own-rows filter is the only guard. COBIx proposes a small migration, with Sam's Governance ok, once the rounds are done
  (#5482).
- **31 of the 3,414 courses waiting for a confirm have no local course left** (all tagged `no_member_courses`). Retiring them is the `foldretire` job.

## Patterns and safety
- `cpl_memory_log.action` takes only create, update, verify, stale, supersede or delete. Another word rolls back the memory row with it.
- For one JS test, install jsdom 29.1.1 in the scratchpad and set `NODE_PATH`; there is no lock file, so `npm ci` fails.
- A new `tests/*_test.py` needs its own step in `.github/workflows/js-tests.yml`. `python3 tests/every_test_runs_test.py` says so before a push. Editing that file puts the pull request in full mode, about 20 minutes.
- Sam's rows win. Live writes need a named ruling and Sam's go. The private vault's contents never go in this public repository.

## Friction issues
[#5484](https://github.com/CPL-Initiative/cpl-project-tracker/issues/5484): a new Python test with no CI step fails only in CI.

## The opening line
> *Greetings, you are Sky 880, see Sky 879's handoff — `docs/session_880_handoff.md` — let's keep rolling with our queue.*
