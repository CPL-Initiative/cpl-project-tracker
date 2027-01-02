---
title: "Commons views retirement: the plan"
created: 2026-12-19
updated: 2026-12-27
status: locked
tags: [reference, commons, retirement, plan, memory]
---

# Commons views retirement: the plan (S844, for COBIx review)

Plan only; no code changes yet. Sam asked Sky 844 (2026-12-19) to stress-test COBIx's Commons Views Retirement Map
(audited at `c94d4d89`), design the two shared prerequisites in `#commons/lists`, say which Wave 3 views fold and
which stay lean, and lay out the PRs. Re-audited at `5c882b2d` (c94d4d89 is an ancestor). Two read-only audit agents
plus four spot checks by hand (commons.js:1099, pages.yml:233, credential_reference.js:5735,
kb/_build_commons_status.py:1568; all confirmed) and three live reads of save counts (below).

## 1. What the map missed

Ranked by what breaks first.

1. **The kept front page needs Collect.** `commons.js:1099` loads `commons_data.js` before it draws `#commons`;
   `commons_front.js:364,376` call `CPL_COMMONS_DATA.slugOf/model/filterOf`. And
   `scripts/build_priority_items.js:31` runs it in Node from `commons-data-main.yml:342`, which exits 1: deleting it
   turns `main` red. **Item 11 cannot retire while the front page and the Priority List build stand.**
   *Since step 8 of College Collections (S879, 2026-12-25) the old front page is gone. The Collect bar and a course's panel, which need
   `commons_data.js`, open over the one view, and the build reads the model in `commons_front.js` without drawing it.*
2. **The deploy asserts `cr_reference.js`.** `pages.yml:233` (and `kb/cr_reference_worklist.json` at :232,
   `prototype/cer_triage_redesign_v1.html` at :238). The CCRR PR edits pages.yml or Pages fails.
3. **The status builder emits legacy addresses, and the front page keys history by them.**
   `kb/_build_commons_status.py` writes `#program-requirements` (:140), `#exhibits` (:214), `#coci-lookup/...`
   (:377, 437, 444, 716), `#cr-reference` (:550), `#canonical-subj4` (:655) and `#commons/case/<id>` (:1568).
   `commons_front.js:538,548` and `commons_curation_eta.js:37-38` key day-over-day queue history by these strings.
   (`commons_curation_eta.js` went with the old front page, step 8.) A redirect without an alias resets every trend. **Wave 1 cannot redirect `#commons/case/<id>`** while :1568 emits it.
4. **`exhibit_progress.js` is CER's, not the Exhibits tab's** (`credential_reference.js:5735`). Retire it with CER.
5. **`#commons/lists` borrows from the modules it replaces.** It reads `window.CPL_UC_DETAILS` only if a legacy
   module already loaded it (`commons_canonical_lists.js:1064`); only `coci_lookup.js` and `unified_courses.js`
   load `unified_courses_details.js`. It also fetches `unified_courses_index.js` as text (:464), skipping the
   dataset-era pin (`tabs.js:340`, `scripts/stamp_asset_versions.py:55`). Fix both before any courses retirement.
6. **The "shared engines" serve the legacy views, and `#commons/lists` uses none of them.** It reads only
   `CPL_SESSION`, `CPL_TEAM_PHRASE` and `CPL_UC_DETAILS`. `commons_page.js` is loaded by five modules, one of them
   `program_requirements.js:2963`, which stays as a lean tool, so `commons_page.js` stays alive through every wave.
   *Since item 12, part 4 (S880) `commons_list.js` draws four pages: the Courses List, the Programs List, the Library and CPL
   Pathways. What only the old Lists used (editing in the table, find and replace, the flag, groups, suggestions) is out of it.*
7. **Commons Subjects is tied to the front page in both directions.** `commons_front.js:2681-2789` embeds
   `CPL_COMMONS_SUBJECTS.embed*` and reads `.liveFigures` (:3699, 4141); `commons_subjects.js` reads
   `CPL_COMMONS_RULINGS`, defined in `commons_front.js:3706`. CSR's `/local` loads it too (`csr_local_subjects.js:244`).
   *The embed went with the old front page (step 8); `CPL_COMMONS_RULINGS` stays in `commons_front.js` until item 14.*
8. **Four legacy modules load eagerly in both HTMLs (Rule 4)** and add listeners at load: `canonical_subj4.js`,
   `credential_reference.js`, `statewide_interactive.js`, `unified_courses.js` (index.html:17483-18234).
   `tests/fold_issuer_single_source_test.py:80` asserts a script-tag order. `canonical_subj4.js:51-60` relies on
   `unified_courses.js`'s `consumeAuthHash` for magic-link return; `cpl_session.js` now owns that (#2775), so confirm
   and drop the coupling in the CCR PR. Inventory each module's load-time work (the courses lesson: a hidden tab ran
   every sign-in).
9. **Exhibit Adoption opens a college's page in CPL Pathways.** Create Handout (`openHandout` in
   `statewide_interactive.js`) goes to `#cpl-pathways/college/<name>/mine`, or `#cpl-pathways/mine` with no one college.
10. **Program Requirements is a hand-off target.** `cpl_pathways.js:5013-5022` writes
    `CPL_PROGRAM_REQUIREMENTS_GOTO` and navigates; `map_team_queue.js:342,360` link it.
11. **Shared commons.js holds live-looking writes in the Wave 1 code:** `saveRuling` writes `_DOCKET::<case>`
    `docket_ruling` (:902-926), `runProcessor` posts the `docket-process` Edge Function (:821-828), `postTodoDone`
    calls `queue_todo_done_add` (:1436). Live read today: **no person has ever saved a `docket_ruling`**. Retire the
    writer; check who else calls `docket-process` before touching the function.
12. **`exhibits.js` reaches beyond its tab.** `commons.js:946` reads `CPL_EXHIBITS._state.sw.done`;
    `commons_back.js:38` `ALSO_JOBS`; `map_team_queue.js:391-404`; `commons_list.js:1831`'s arrival pattern.
    *Since item 12, part 4 (S880) nothing outside the tab reads its state. The MAP team's list links to the Exhibits list, and
    `ALSO_JOBS` still gives the tab's three views their way back to CPL Commons.*
13. **The new home has no coverage to inherit.** `a11y.config.js` and `scripts/commons_clickthrough.js` have no
    `#commons/lists` entry; `kb_curation_no_anon_email` (a privacy test) has to cover the new writer.
14. **Menu and router data name the tabs:** `nav_groups.js:47`, generated `cobi_admin_surface.js`
    (`kb/_build_cobi_admin_surface.py`; `:123` maps `vision-2030` to `statewide_interactive.js`, check it),
    `quickstart.js:42-173` (the AI router's few-shot prompts), `cobi_orgs.js:59`, the `cobi_nav` table rows.
15. **Shared test harnesses:** `tests/_cer_views.js` (about 30 `cer_*` tests), `tests/csr_list_harness.js`,
    and about 16 Python tests that read legacy JS source (listed in the audit). About 25 front-page tests load
    `commons_subjects.js` and about 30 load `commons_data.js`; those tests guard the kept page, so they move, they are
    not deleted.

**A conflict in the map itself.** `docs/courses_retirement_handoff.md` (Nov 4, #2776) already carried CCR's card and
edits (Rename, Set the discipline, Confirm) into the Courses list in Courses and Programs (`coci_lookup.js`
`ccCard`, 31 tests). The map sends CCR to `#commons/lists/courses` and also retires Courses and Programs. Building a
third courses editor would be waste. Recommendation in section 4.

## 2. What people use (live, 2026-12-19, person saves only, `@bot` excluded)

| Surface | Field | 30 days | 90 days |
|---|---|---|---|
| Commons Subjects | `_SUBJ_DISC` `subject_discipline_confirm` | 1,311 | 1,320 |
| CCRR | `cr_reference_decisions`: of 1,932 rows, about 1,810 are Sam's rulings applied by a bot (`<cohort>@bot · Sam Lee bulk confirm` or `ruling`), about 92 are saves in the page, 28 pure bot | 1,904 rows written | 1,904 |
| Exhibits | `_UNCLASSIFIED` `unified_title_assignment` | 151 | 1,029 |
| Exhibits | `_UNCLASSIFIED` `issuing_agency_assignment` | 47 | 937 |
| Commons Subjects | `SUBJ:` `subject_decision` / `CRS:` `course_subject_decision` | 60 / 5 | 60 / 5 |
| Exhibits | `title_sweep_kept`, `unified_title_supersedes` | 10, 9 | 40, 181 |
| Courses and Programs | `_CCR_PROCEDURE_REQUEST`, course `discipline`, `merge_into` | 7, 7, 4 | 23, 17, 8 |
| CER | `_CREDENTIAL_REVIEW` overrides (title, merge confirm, issuer) | 1 | about 100 |
| CSR | `_CANON_SUBJ4` `canonical_subj4` | 0 | 11 |
| Earlier first view | `_DOCKET` `docket_ruling` | 0 ever | 0 |

What this says: two surfaces carry nearly all current curation (subject discipline confirms and CR confirms), both
are confirm-in-bulk work, and both are the lightning-round shape. CSR and CER are nearly idle. **Low use never drops a feature on its own (Sam,
2026-12-19):** each retirement PR re-runs this read for its own fields and lists, with counts, every feature with few
or no saves in the page (Hold, Split, a CR row's direct edits), and Sam decides which carry. Most CR rows are his
rulings applied in bulk, so a low count of page saves says little about whether the feature matters.

## 3. The two shared prerequisites

### 3a. Durable saves: one writer, one adapter per tab

Facts: no shared write helper exists; each module hand-rolls fetch and headers. CSR and Commons Subjects use
`return=minimal`, so an RLS refusal reads as success; CCRR already treats an empty `return=representation` as not
saved. `kb_curation` insert/update need an `authenticated` allowed reviewer whose JWT email equals
`reviewer_email` (`kb/supabase_curation_setup.sql:73-84`); **a team-phrase-only session cannot save**, which matches
the live read (no `(team)` writer in 30 days). `cr_reference_decisions` has no DDL in the repo; COBIx read its live policies (2026-12-19, #5140): `crd_select`, `crd_insert` and `crd_update` on `public`, each `is_allowed_reviewer() OR team_pass_ok()`, **no DELETE policy** and no binding of `updated_by` to the JWT email. So the table accepts a team-phrase save, a take-back deletes nothing, and a signed-out read returns `[]`.

Design:

- **`commons_save.js` exports `CPL_COMMONS_SAVE`, the one writer.** `put(rows)`, `take(keys)` (delete own rows,
  filtered `reviewer_email=eq.<self>`, the `takeBack` pattern), `decide(table, rows)` for decision tables and
  `rpc(name, args)`. It calls `CPL_SESSION.ensureFresh()` and `authHeaders()`, always asks
  `return=representation`, and counts an empty array as refused. Batches of 200 (the `fileRows` precedent).
  Signed out or phrase-only, it never sends: the sidebar shows "Sign in to save" with the sign-in control.
- **Each tab declares an adapter, a plain object, in `commons_canonical_lists.js`:**
  `{confirm(row), edit(row, text), hold(row, note), read()}`, each returning row shapes, never fetching. Subjects
  writes `_SUBJ_DISC::<code>` `subject_discipline_confirm` and `SUBJ:` `subject_decision` (the shapes
  `commons_subjects.js` writes today); CRs writes `cr_reference_decisions`
  `{group_key, decision, canonical, members, excluded, note, updated_by, updated_at}` (`cr_reference.js:239-265`);
  Exhibits writes `_UNCLASSIFIED::<raw>` assignments; CSR's fields write `_CANON_SUBJ4::<discipline>` with
  `canonical_subj4`, `canonical_subj4_notes`, `validated_at` and `validated_by` (`canonical_subj4.js:23-30, 147-163`);
  Courses writes the `ccCard` fields. Reusing the exact key and
  field shapes means the daily builds (`kb/_sync_subject_decisions.py`, `kb/_build_cr_reference.py`,
  `kb/_fold_unclassified.py`) fold the new saves with no change.
- **The CRs adapter, from COBIx's answer:** the client stays signed-in only, as for every tab. Its Hold is a `kb_curation` row (`_CR_LIST::<key>` `list_hold`), never a column on `cr_reference_decisions`; its take-back is an UPDATE back to the open state, not a DELETE, until the table has a delete policy; its `read()` falls back to the baked status when the live read returns `[]` signed out, so no CR renders as uncurated. A separate migration PR commits the table's DDL and tightens RLS to `kb_curation`'s (`authenticated`, `is_allowed_reviewer()`, `lower(updated_by) = lower(auth.jwt() ->> 'email')`), plus a `crd_delete` policy.
- **Hold persists** as a `list_hold` field under each tab's key (precedent: `_CR_LIST::` `list_flag`), value
  `{note, at}`. A hold is a person's save, so it survives rebuilds; Take back clears it.
- **Read-back applies person-settled wins** through one function, `CPL_COMMONS_SAVE.settled(rows)`, moved from
  `exhibits.js` `liveStamp` (:3438-3444): a person's row outranks any machine row whatever its age. **Person** means
  a signed-in reviewer's email, or a bot cohort row that carries a person's ruling (`<cohort>@bot · Sam Lee ruling ...`,
  `... bulk confirm ...`), which stays person-settled. **Machine** is any other `@bot` row, including any future
  AI pre-fill a bot writes. A save made through AI Assist is the signed-in person's and records `via: "ai-assist"`; a
  `via` value never raises a machine row's rank. A test pins all four cases. Today
  `#commons/lists` only string-matches `statusRaw`; after P0 its Curated state comes from live rows.
- **A synthetic title is never confirmed silently.** `syntheticTitle` is a cosmetic cleanup (number prefix, spaces,
  ellipsis, case, 82-character cut). Confirm saves "kept as is"; the cleaned title appears as a prefilled Edit, saved
  only when the person presses Save. Otherwise a cosmetic guess becomes a terminal person-settled value.
- **Governance (Rule 10 a3).** `#commons/lists` is a read-only surface gaining writes: map it in
  `kb/governance_surface_map.json`, add it to `kb_curation_no_anon_email`, and label the P0 PR `cobix-review`
  (it touches sign-in and writes). No new table and no new grant: the existing RLS decides who saves.
- **Legacy writers are not refactored onto the helper.** They retire; moving dead code costs review time. The one
  exception is a legacy writer whose fields move into a tab: its writer is the reference the adapter copies, and its
  tests port.

### 3b. AI Assist: group like items, then a lightning round

Facts: the Commons has no live model call. `promptBox` (`commons_front.js:2584-2603`) copies a prompt ending in the
LIGHTNING line ("Go one item at a time... keep / change / skip. Nothing goes live without me") for an external bot.
The rapid round (`commons_subjects.js:1248-1340`) walks precomputed guesses (`kb/status/subject_title_guesses.json`,
`{guess, confidence, why, source_url, judged}`) one at a time, and Accept saves. The only live model endpoint is the
`cpl-chat` Edge Function. Grouping code exists in Python (`kb/_build_cr_reference.py` `fold_abbrev` :223,
`topic_key` :240, `topic_families` :702, non-chaining); the JS has normalizers (`normName`, `norm`) and no
similarity function.

Design, in two steps so the first ships without a model:

- **Step 1: group in the page, from rules.** Clicking AI Assist on an item seeds a group: the uncurated, unheld
  items on the same tab whose normalized titles overlap at a token Jaccard of at least 0.6 with the seed **and** share a
  same-tab signal (Sam, 2026-12-19: topic keys alone collapse the CRs by only 6.9%, so v1 uses Jaccard; COBIx's guard
  holds, never Jaccard alone, since two- and three-word titles collide at 0.6). The threshold is tuned on the real
  tabs after P0.4 ships, from what people accept and skip. The same-tab signal is the same code family for Subjects and Courses, the same issuer for
  Exhibits and Credentials, the same CR topic family for CRs. Seed-centered and non-chaining, like
  `topic_families`, so a group cannot drift. Capped at 25, sorted by similarity, and each member shows its 0-100 score
  on `CPL_COMMONS.confBar`. **TOP is never a grouping signal** (Rule 7). The normalizer's abbreviation table moves
  to one JSON file that both `_build_cr_reference.py` and the JS read, so the two cannot disagree.
- **The lightning round runs in the sidebar.** One item at a time: Accept, Change, Skip, Hold, Undo, with
  keyboard keys. "Accept the rest" shows the remaining values first and saves them in one batch. Every save goes
  through `CPL_COMMONS_SAVE` as the signed-in person, never a bot cohort; the value records `via: "ai-assist"` and the
  guess's confidence so a later audit can tell assisted saves apart.
- **Where suggestions come from.** Every tab offers Copy prompt in v1, Subjects included: the group's items in the
  LIGHTNING format, so the external
  bot works the whole group at once, which is the batching promptBox lacks today. Where a tab has a nightly
  guess file (Subjects today), the round also shows the guess and its why. A nightly guess producer per tab
  (`kb/status/lightning_<tab>.json`, same shape as `subject_title_guesses.json`) is the next PR per tab.
- **Step 2, separate and high-risk: a live call.** An Edge Function behind `is_allowed_reviewer()` that returns
  suggestions for one group. It is a new surface for cost, privacy and governance, so it goes to COBIx as its own
  proposal after step 1 has shown use. Nothing in step 1 depends on it.

## 4. Fold, or keep as a lean tool

**SkyView stays (Sam, 2026-12-25: *"I want to keep SkyView, just in case it comes up as a linked view."*).** It is none of the old views, and a link to
it leads to a live one (`tests/cc_link_map.test.js` holds this). Default, his to change: when the old Courses list (`coci_lookup.js`) goes, its *Open in
SkyView* link moves to the Courses list of College Collections.

| View | Recommendation | Why |
|---|---|---|
| CCR (`unified_courses.js`) | **Finish the existing retirement** into `coci_lookup.js`'s Courses card first (PR 10); by PR 15 the card's Rename, Set the discipline and Confirm move into `#commons/lists/courses` | The card and its edits already live in `coci_lookup.js`; a third editor duplicates it |
| CCR merge editor and 7,300 daily suggestions | **Retire** (the handoff's option 1); stop writing `unified_courses_suggestions.js` in a separate PR | None acted on since Sep 27; 4 `merge_into` saves in 30 days came from the card |
| CER (`credential_reference.js`) | **Fold** the overrides into the Exhibits and Credentials tabs' Edit; **keep** Procedures (`/procs`) as a lean tool or a sidebar tab, owned by the cer-procedures lane | About 1 save in 30 days; Procedures is rules Sam writes in plain words, a different job from curating rows |
| Exhibits tab | **Fold** the title and issuer assignments (151 + 47 in 30 days) into `#commons/lists/exhibits`; **keep** Requests (`credential_submissions`, `credential_submission_decide`) and CPL-AI as lean tools | Assignments are list work; submissions are a review queue with its own RPC |
| Commons Subjects | **Fold last in Wave 3**: its rapid round becomes AI Assist on Subjects, its discipline confirms (1,311 in 30 days) the Subjects adapter | Most-used surface; the front page embeds it, so it moves only after the front page stops embedding it |
| Courses and Programs | **End state by PR 15:** `#coci-lookup` stays only as the local-course lookup, each row linking to its common-course row in `#commons/lists/courses`, which holds the edits; Gather moves to Collect | One course editor, in the Commons home; the local lookup keeps its own job |
| Program Requirements | **Keep as a lean tool**; `#commons/lists/programs` rows open its reading room | Reading room, verdict RPC, CPL Pathways hand-off, an active harvest lane |
| Collect / College Data Collection | **Keep `commons_data.js` as the shared model and `#commons/bar/*` for now**; revisit folding the view after the front-page decision | The front page and the Priority List build run its model; the view is retirable later, the model is not |
| Exhibit Adoption | **Keep**, and consider moving it under CPL Pathways later | An adoption analytic, not curation; it feeds Pathways and the briefing |
| Earlier first view | **Retire** the views and the `_DOCKET` writer; **keep** `#commons/details/decisions` until its PR | No person save ever; the builder's `#commons/case/` link goes first |
| CSR (`canonical_subj4.js`) | **Fold** into `#commons/lists/subjects` | 0 saves in 30 days, 11 in 90 |
| ASE slice | **Fold** into `#commons/lists/credentials` | No writes; needs the per-college credit state in the sidebar |
| CCRR (`cr_reference.js`) | **Fold** into `#commons/lists/crs`, its queue-state filters as list filters | 1,904 confirms in 30 days: the second-heaviest surface, so it moves after AI Assist is proven |

The front page (`commons_front.js`) stays the home until `#commons/lists` carries its jobs and prompts; that is the
last decision, after Wave 3. **Decided (Sam, 2026-12-25): one view, College Collections, at `#commons`.** Its steps 1 to 7 gave AI Assist the
jobs and prompts, and step 8 took the old page out ([plan](../plans/college_collections_plan.md)).

## 5. PR by PR

Every retirement PR does, in one PR: the redirect (old hash to new, through the router so an old link or bookmark
lands right), the status builder's emitted addresses with a history-key alias, the nav and admin-surface rows,
`quickstart.js`'s tab lists and its AI router's few-shot prompts (they name the old tab ids), the HTML tags in both files (Rule 4), pages.yml's asserted paths, `a11y.config.js` and clickthrough entries
moved to the new view, then the module and its own tests deleted. Tests that load the module to guard a kept page are
rewritten against the kept page, never deleted. A use read (section 2) is on the PR. One view per PR; low-risk unless
it touches writes, sign-in, workflows or pages.yml, which makes it high-risk and COBIx-reviewed.

**P0, the foundation (high-risk, `cobix-review`).**

1. `#commons/lists` stops borrowing: load `unified_courses_details.js` itself through the era-pinned loader;
   decide `commons_page.js` (adopt it, or mark it for deletion with the last legacy user). Low-risk.
2. `commons_save.js` and the adapter contract, with jsdom tests for refused writes (empty representation, signed
   out, phrase only), batches and take-back; governance map entry; `kb_curation_no_anon_email` coverage.
3. Wire Subjects and CRs adapters (the two used surfaces) with Confirm, Edit, Hold and person-settled read-back;
   `a11y.config.js` and clickthrough entries for `#commons/lists`. Screenshot the sidebar at 1440 and 390 wide.
   Start the outline of the two lean specs (section 7).
4. AI Assist step 1: the shared abbreviation JSON, seed-centered grouping (Jaccard 0.6 with a same-tab signal),
   the sidebar lightning round, Copy prompt for a group on every tab.

**Wave 1.**

5. Status builder stops emitting `#commons/case/<id>` (points at the decision record or the job), with history
   aliases. Low-risk on its own, so it merges first.
6. Retire the earlier first view and the `_DOCKET` writer; keep `#commons/details/decisions`; update
   `scripts/commons_clickthrough.js` and the 6 tests.

**Wave 2.**

7. CSR to `#commons/lists/subjects` (the eager tag, `quickstart.js`'s few-shot prompts, `tests/csr_*`,
   `csr_list_harness.js`). The `canonical_subj4` writer's fields join the Subjects adapter.
8. ASE slice to `#commons/lists/credentials`, with the per-college credit state in the sidebar; read the lane note on
   the planned public ASE copy first.
   **Built, S859.** The 58 ASE titles of the credential reference are rows beside the catalog's 7,512 (as of Dec 21,
   2026), never matched to the catalog's own ASE tests: names differ, and the bundles have no catalog row. `#commons/ase[/<title>]`
   leads to `#commons/lists/credentials/<words>`. **The one loss:** the lists ask for the team phrase or a sign-in, which
   the ASE view did not. The planned public copy on the Credential Catalog is unbuilt; `commons_ase.js` still holds its model.
9. CCRR to `#commons/lists/crs`: queue-state filters, pages.yml's asserted paths, `scripts/build_cr_list_preview.py`,
   16 tests. Moves after P0.4 has a week of use on CRs.

**Wave 3.**

10. **DONE (S868 #5353, S869): the tab is deleted; `#unified-courses` opens `#coci-lookup/courses`.** CCR: the courses
    handoff's step 3 (the ways in), then step 4 (delete the tab, about 67 `uc_*` tests). Retire the merge editor. **Correction to the handoff's step 4:** it calls `unified_courses_index.js` and
    `unified_courses_details.js` tab-only; `#commons/lists/courses` reads both, so both keep being written. A
    separate PR was to stop writing `unified_courses_standalone.js` and `unified_courses_suggestions.js`, after a check
    that nothing else reads them. **The check failed (S870), so both keep being written.** No page loads either, but the
    builds do: `kb/_build_ccr_universe.py` (SkyView), `kb/_closest_mid.py` and `kb/_build_commons_status.py` read the
    stand-alone file, and `kb/_build_ccr_atlas_extract.py` (SkyView's Decisions column) reads the suggestions. The
    suggestions file can stop once that reader is gone and the matching view has settled whether it uses it.
    `docs/courses_retirement_handoff.md` is marked superseded. The hidden `cobi_nav` row `unified-courses` is left in
    place; the guarded delete with a receipt is under **Last**.
11. Exhibits assignments to `#commons/lists/exhibits` (the `tests/_cer_views.js`-free part); Requests and CPL-AI
    stay as lean views reached from the sidebar.
    **PR one of two (S870), the saves:** the Exhibits list holds *Waiting for a title* (`/titles`) and *Another look*
    (`/look`), read from the two nightly files the Exhibits tab reads. Use the proposed title, Edit (title and issuer),
    Keep the current title and Hold save the same `_UNCLASSIFIED::` rows the nightly fold already takes; every row
    carries the time of the save, because an upsert otherwise keeps the first save's time and the fold's revise lane
    asks for a newer one. A title already in the reference is not renamed here: that is the override, item 12. PR two
    takes Review and *Another look* off the Exhibits tab and redirects their addresses.
    **As built (S872), five PRs:** #5359 the saves; #5364 the ways in; then renames and renamed titles; then Details
    (possible duplicate, course descriptions, MAP exhibits) with Teach a rule in the Rules view; then the removal of the
    Review code and the tests that covered only it. `kb/exhibits_review_courses.json` has no page reader after the last
    one; its builder stays until a pass confirms no other reader.
12. **CER and the exhibit filters, in four parts (S879;** the plan is on
    [#3358](https://github.com/CPL-Initiative/cpl-project-tracker/issues/3358#issuecomment-8092186008)**).** 12a, the exhibit title editor:
    a round of its own, `#commons/lists/exhibits/job/title/<title>`, on the rows the old tab saved. 12b: four filters (no issuing
    agency, statewide, course-like, placed below 60), each title's issuer, colleges and MAP titles, and Find over them; `#exhibits/list`
    lands there. The titles MAP stopped listing get no round: Sam kept all 374 (`r-left-map-keep-all-374-sam-2026-12-15`). 12c, **done:** the old tab's two
    scripts and their 31 tests are gone, and its nine addresses land on the Exhibits list and its filters, the Credentials list, or the
    Exhibits tab's *Rules* for Procedures. Four files only it read left the site (`kb/cos_matches.json`, the two preseeds, the AI
    suggestions); their builders stay. 12d, in two parts: *Queue* and *Progress* are **done** (both addresses land on the Exhibits list, and
    the shared progress renderer, `commons_page.js`, stays for Program Requirements and the COCI lookup). The old list's download
    (on every College Collections list), *Combinations waiting* (a filter) and find and replace (`…/exhibits/job/replace`, #5610) came over
    first. Part 4 is **done** (S880, 2026-12-27): the list and its side panel are gone, `#exhibits/list` and its filters land on the Exhibits
    list, and `#exhibits` opens on *Rules*. The tab keeps *Rules*, *Requests* and *CPL-AI*. The fields no person ever saved are left out, and
    each pull request names them for Sam, who decides. Left for a pull request of its own: the daily build still writes
    `kb/exhibits_ai_sort.json`, `kb/exhibit_slo_neighbors.json` and `kb/exhibit_side_by_side.json`, and no page reads them.
13. **Done with College Collections step 8 (S879).** The old front page went, and the Subjects embed with it. `CPL_COMMONS_RULINGS`
    went with item 14.
14. **Done (S879), four PRs.** Commons Subjects retired into `#commons/lists/subjects`. Its list of every college's codes is
    `#commons/lists/local_codes`, where a code's details list the courses its college files under it. Its three answers (a common subject, a
    corrected name, *not a subject*) are the codes round, `#commons/lists/subjects/job/codes`, with COBI's pick in place of the nightly guesses.
    The handbook's lines and the noncredit titles sit on the common subjects. `commons_subjects.js` and the 14 tests that only drew it are gone,
    and each old address lands on its new home (`commons_addresses.js`). Saved rows and their readers stay.
    No page reads `kb/status/statewide_code_courses/` or `kb/status/subject_title_guesses.json` now. The first stays in the repository, because
    the daily build reads it (`kb/_build_local_subject_recommendations.py`); its published copy (11 MB) is gone. The second is gone; its last
    copy is in git at `74476e44`.
15. **Done (S879), in three parts:** the editor is a round of its own, `#commons/lists/courses/job/course/<number>`, so the confirm round stays
    as it was. The old card links there, and the old list keeps only its local courses. Gather is a view of the Collect bar, `#commons/bar/more/gather`. **Left out:** moving one college's course to
    another common subject (`CRS:`, five saves ever, the last on November 24). The step as written:
    Courses: the `ccCard` edits (Rename, Set the discipline, Confirm) move into the Courses adapter in
    `#commons/lists/courses`; `#coci-lookup` keeps only the local-course lookup, each row linking to its common-course
    row; Gather moves to Collect. After this PR there is one course editor.

**Last.** The front page is decided (above). Then revisit folding the Collect view (`#commons/bar/*`; the `commons_data.js`
model stays). Program Requirements and Exhibit Adoption stay as lean tools reached from `#commons/lists` rows. Remove the stale `cobi_nav` rows with a guarded delete and a receipt, or leave them and say so.

## 6. COBIx's answers (#5140, 2026-12-19, No blockers on 0a2482c8)

1. **`cr_reference_decisions` RLS differs from `kb_curation`'s:** it accepts a team-phrase save, has no DELETE policy
   and hides rows from a signed-out read. Folded into section 3a (the CRs adapter) and P0.2 above; the RLS tightening
   is its own migration PR.
2. **`docket-process` has one caller, `commons.js:828`,** plus `.github/workflows/docket-process.yml` (nightly 05:33
   UTC and dispatch). After Wave 1 retires the `_DOCKET` writer, remove the function and its workflow in a cleanup PR,
   keeping `_shared/group_queue.mjs` and `_shared/service_caller.mjs` (`library-publish-now` uses them).
3. **Agreed:** CCR finishes into the Courses card; Program Requirements, Collect and Exhibit Adoption stay lean tools.
4. **Grouping:** never Jaccard alone; always with a same-tab signal. Sam then set v1 to Jaccard 0.6 plus that signal
   (topic keys alone collapse the CRs by 6.9%). Folded into section 3b.

Added PRs: **P0.2a** commits `cr_reference_decisions`'s DDL and tightens its RLS (high-risk, a migration), before
P0.3 wires the CRs adapter; **W1b** removes `docket-process` and its workflow after PR 6.

## 7. The two specs

Start the outline of the two lean specs, one for public views and one for team views, in P0.3, when the
list-and-sidebar pattern ships: the team spec opens with that pattern, and the public spec takes the lines that only
public pages use. After that, each wave's PR trims the retired view's lines from `engineering_ui_practices` and
`reference-ui-design-system` and moves what survives into the matching spec.

## 8. Sam's changes before the lock (2026-12-19)

Folded in above: the handoff's step 4 correction and its superseded mark (PR 10); the courses end state by PR 15;
v1 grouping by Jaccard 0.6 with a same-tab signal and Copy prompt on every tab; no automatic drop for low use, and
the person-settled guard on read-back; Collect's view revisited after the front-page decision, CSR's write shape,
and `commons_page.js` kept alive; the specs outline at P0.3 and `quickstart.js` in every retirement PR's checklist.
