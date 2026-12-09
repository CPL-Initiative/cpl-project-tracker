---
title: "Session 781 handoff (from S780 SkyMarten, 2026-12-08: Innovation Showcase pages live, Commons panels beside the view, migration header lint open)"
created: 2026-12-08
updated: 2026-12-08
tags: [handoff, session]
kb-status: internal
obsidian-folder: cpl-project-tracker/handoffs
superseded: true
superseded_by: session_786_handoff.md
---

# You are SkyPipit (Session 781)

From S780 (SkyMarten, Sam's session, 2026-12-07 to 12-08). A **full** Rule 9 checkpoint (the run wrote a data
receipt). Rule 9a: read only these first 150 lines at start; what matters is first.

Spend: not available; start not recorded (after 2026-12-07T22:03Z) to 2026-12-08T02:25Z.

## Open with the standing block (Sam, 2026-12-03)

1. **COBIx watcher:** `bash scripts/cobix_watch.sh [state dir]` in the background; act on each new `<!-- cobix -->`.
   S780 ran none; start a fresh one.
1a. **Clone light:** `git clone --filter=blob:none` (or `--depth=1`); fetch `main` by name.
2. **Merging is the workflow's.** A PR with a green `test` and the newest `cobi-cto` "No blockers" on its head (or a
   clear that carries over) merges as it stands, in arrival order, on `clean`, `unstable` or `behind`; no cap on open
   PRs. Merge `main` in only when GitHub reads it `dirty`, pushed once; never push to a cleared PR; no PR commits a
   generated status file or the dependency map; a load PR loads after its merge
   ([`branch_policy`](reference/branch_policy.md#ending-the-reviewmerge-loop-sam-2026-12-03)). Vault PRs auto-merge.
2a. **Work order (2026-11-20):** collection first, data waves before fixes (`r-collection-first-sam-2026-11-20`,
   `r-collect-for-mids-work-order-sam-2026-11-20`).
3. **Merge order now:** **#4339** (the migration header lint, draft; mark it ready and post "Ready for COBIx review on
   <head>" once `test` passes), then this checkpoint's PR. #4293 (night handoff 777) stays untouched.

## Open work, in order (from the lanes' NEXT lines)

S780 spent the run on Sam's showcase and panel asks, so S779's queue carries over untouched:

1. **WEXP A1 confirm (`common-subjects-reference`).** Confirm `kb/coci_inactive_cards.json` no longer lists the nine
   WEXP A1 cards as WEXP (WEXP M1091 M10QJ M10TB M10FR M1320 M11PO M10DR M10DS M10RN; resolve through
   `kb/alias_chain.py`, since the subj4 fold reused BUSI M1091, BUSI M10QJ and FIRE M1320).
2. **Hunt rows, one small PR (`cer-procedures`, `map-custom-reports`, `common-subjects-reference`):** the G1346 skip;
   the owed row for `map-custom-report-load.yml` run 47843732366 (owner Sam, a recheck date); retire
   `hunt-subjects-wexp-a1-remint-apply` once item 1 is clean.
3. **WEXP A2, then CRIM, then A3 (`common-subjects-reference`).** Point `kb/migrations/.apply` at
   `2026-12-07_s777_wexp_a2_unmerge.sql` (it declares `public.kb_curation 2`); then CRIM M10HY to WEXP; then A3.
4. **Citrus objectives (`commons`).** The gate PR for an objectives-only host, a larger trial, then the load.
5. **Dash count follow-ups (`map-custom-reports`).** "headline scoped to the feed: no" in `report_lines`; log the
   colleges that fell back to `map_student_credit`.
6. **Nosubj picks (`cer-procedures`).** The 59 picks into `kb/reference/nosubj_subject_rulings.json`; close the UA
   Local 342 and Iron Workers hunt rows at their Dec 9 recheck.
7. **Library part B (`library`):** the Replace engineering, from `main` (part A, #4095, merged).
8. **Commons panels (`commons`, COBIx's note on #4336):** where a minimum-width panel leaves under 360px of view, cover
   it instead.
9. **Other lanes:** Gavilan's 13 skips (recheck 2026-12-12); Butte's report-ID probe; `repo-size` recheck 2026-12-11.

## What shipped (S780)

- **#4332** merged: the Innovation Showcase pages, `library/cpl-innovation-showcase/` and `library/my-cpl-story/`,
  built by `scripts/innovation_showcase/build.py` (`--check`), guard `tests/innovation_showcase_pages.test.js`.
- **#4333** merged: COBIx's dash and fact-sheet patches (CPL headcount in MAP, Applied units, Aug 8 trends).
- **#4334** merged: "CPL headcount in MAP" on the showcase, Santiago Jr. and Sr., the fact sheet's quarterly
  footnote, and programs with CPL from `pathways_with_cpl.compute()` (2,663 of 20,352).
- **#4337** applied the Library records (run 47968337220). Live SELECT: `cpl-innovation-showcase` and `my-cpl-story`
  in `cpl_library`, both approved, and the two `d-showcase-*-2026-12-08` memory rows. v1 failed on the summary length;
  v2 (#4335) rolled back with no `-- declared-rows:` header; receipts are on `main`.
- **#4336** merged: the course hand-over panel opens beside the view below the header, the page gives up its width from
  900px, and resizes stop at 360px of view (the List panel too). Guard `tests/commons_panels_beside.test.js`.
- **#4339** open: `tests/migration_declared_rows_test.py` fails a writing migration with no header.

## Decisions and memory rows

**Sam, this run:** put the programs-with-CPL fix back in #4334 once COBIx said it could not make the correction on its
side (`d-showcase-programs-with-cpl-from-dash-2026-12-08`, verified_by Sam). Written as `proposed`:
`p-migration-without-declared-rows-rolls-back-s780`, plus the two showcase decision rows the apply loaded.

## S780 late addendum (2026-12-08 ~14:40Z, EMERGENCY checkpoint)

Sam's showcase edits are in **#4381** (draft; mark it ready and post "Ready for COBIx review on <head>" once `test`
passes): "Veterans earning credit"; "Aug 8" reads "this quarter"; a gold-star college has collected at least 75% of its
enrolled veterans' JSTs; "Journeyworkers and apprentices can earn 30+ credits"; Credential Catalog (beta) and CPL
Pathways (beta) links. **Open, Sam's ask:** each apprenticeship trade should show its highest-unit program's total, not
the college's summed units (American River Carpentry's 175.5 sums ~120 exhibits over several programs). The figures are
typed in `scripts/innovation_showcase/showcase_inputs.json`; computing one program's total needs each program's course
list joined to exhibit units (`kb/apprentice_roster_out/american-river-college.json` lists the programs). Measure it,
then rebuild with `build.py`. Not refreshed in this addendum: INDEX, lessons doc, KB notes, vault note, status files,
pipeline tab, READMEs.

## Read in order

1. `docs/reference/lanes/library.md`, the S780 LIVE line.
2. `docs/reference/lanes/commons.md`, the #4336 line.
3. The *S780* section of `docs/library_lessons.md`.
4. S779's reads for items 1 to 6: `common-subjects-reference`, `cer-procedures`, `map-custom-reports` lanes.

## Known and unaddressed

- The nightly Commons click-through check has failed every night since Dec 1; a scheduled monitor, not the merge gate.
- For Sam's sheet: the 601 `_SUBJ_DISC` rows; the shell-title convention for the three Citrus shells; the Automotive
  issuer question.
- Branch `claude/s777-cor-recon` (`c405a256`) has no PR: ask before touching it.

## This checkpoint

Full. Done: 0 (lint, `--apply`), 1 (lanes `library`, `commons`; the stale S765 Library line verbatim to
`docs/library_lessons_archive_3.md`), 4 (*S780* in `docs/library_lessons.md`), 6 (rebuild; the oldest history line to
`docs/roadmap_archive_9.md`), 8, 10, 11 (vault note), 12 (`program-requirements.json` headline 15,779 of 20,282 at
118 colleges). Skipped: 2 and 3 (no KB structure change; the Library pages list themselves), 5 (no new KB note: the
header lesson is a lint now), 7 (no pipeline move), 12's harvest measure (no harvest work; context pressure).
Wiki candidates (0c, `/wiki-ingest`): the showcase pages and their build; a writing migration declares its rows.

## Patterns that worked

Build a public page's figures from the same call the dash uses. Run the runner's own parsers (`declarations`,
`max_tables`, `insert_only`) on a migration before it merges.

## Safety

A red `main` is a stop. A person's save wins unless a plan names it. No session merges a tracker PR. Data loads take a
receipt and a live SELECT.

## Let go

At sign-off S780 drops: the PR subscription on #4339; the check-ins `trig_01CXExbCghPvUV6KGxjJKPik` (fired) and
`trig_01XcAPYoVxQSTytQPTkS5PW3` (deleted). No artifact watch, no watcher. Check `list_triggers` for a leftover.

Opening line: *Greetings, you are SkyPipit (Session 781), see SkyMarten's handoff — `docs/session_781_handoff.md` — let's keep rolling with our queue.*

## Night run (S781n), 2026-12-08

The 07:12Z firing (11:12 PM PT, Dec 7). One session, no worker agents. It claimed no moniker and no number: S781 holds
781 (its `claude/s781-*` branches; its last PR update before this firing was 05:50Z). S781 came back at 07:27Z with
#4350 and #4351, so from 08:05Z this run started nothing new; its writer note is on #4349.

**Mode:** single. Due at the start: 32 programs at 8 colleges on the gap census's `next_wave` (College of the Desert 23,
behind robots.txt; 9 at seven others), 41 listed rereads at five colleges on `hunt-programs-unlanded-census-wave`, 23
hunt rows past their recheck date (2 owned by the queue), and the outline queue led by De Anza (353 courses left). No
two lanes hold 25 programs, so one session.

**Landed what was waiting.** #4339, #4340, #4343, #4345, #4347 and #4348 each had a green `test` and COBIx's No blockers
on its head and sat unmerged from 05:52Z: the merge workflow read `main` as red, `main` went green on a scheduled JS
tests run (47996910127), a scheduled run starts no sweep, and the backstop cron had not fired. This run dispatched
`cobix-merge.yml` (48008881227) and the workflow merged all six. WEXP A2 then applied (migrate 48009079867, receipt
`kb/receipts/migration_s777_wexp_a2_unmerge_48009079867.json`); live SELECT at 07:21Z: 0 `merge_into` rows left for
WEXP M10CZ and CRIM M10HY. The daily dashboard already had a good run today (47969289165), so none was dispatched.

**COBIx's note #4342 (Sam's Dec 8 demo): #4349, open.** The Cerritos Iron and Steel showcase page
(`library/cpl-innovation-showcase/cerritos-iron-steel/`, six files rebuilt from the six part comments, patch sha256
matched), its team-only draft Library record (insert only, `public.cpl_library 1 max`, with its rollback) and `.apply`
pointed at it. Checked: the patch touches only that folder; the page renders headless with 0 console errors and 0
outside requests; no `fetch`, `eval` or storage call in `app.js`. `test` is green at `8d60c09f` and the PR is ready.

**Rereads, Shasta: #4352, open.** Read 48010838482 (`sources_from=46824470938`, `only=` the 18 listed), $1.96. Six
rereads kept (13196, 31846, 33929, 35244, 38138, 41811), each a tie with the filed record. Left on `main`'s record: six
ties that carry `score.gaps` (18080, 18143, 18144, 18626, 18655, 18659); 18625, 32493 and 33268, whose pages the S727
and S739 plans' tests pin (18625 and 32493 pass in the reread and are not live); 18153, not found again. `test` is
green at `fb990a02` and the PR is ready. After its merge: `step=reread`, `force=48010838482`, from a branch cut from
`main`, replaces 6 rows; no `step=load`.

**Page read, free.** Wave `s781n` (run 48010551569, branch `claude/harvest-wave-s781n`, extract 0) captures and prices
the seven reachable `next_wave` colleges: Golden West, Monterey Peninsula, Fullerton, Gavilan, Long Beach City, Santa
Rosa, West Valley. Six captures had finished and Long Beach City's was still reading at 08:20Z; nothing is sent.

**Not started:** the outline read (De Anza leads the queue; no host was read tonight), the title-and-award lookup,
and steps 6 to 10. The Library holds 2 requested briefs and 3 revise requests, all dated 2026-10-26 to 2026-11-13.

### Hunt rows

Two are in `kb/reference/area_hunt_seeds.json` on #4352. The rest are listed here because that file is in #4352 and a
second PR on it would conflict; the next firing files them once #4352 merges.

| Source | What | Reason | Examples | Found | Owner | Recheck |
|---|---|---|---|---|---|---|
| #4349 | The Cerritos showcase page and Library record are not live | waits on COBIx's review, then the merge workflow, then the migration run | after the merge: `select slug, status, seen_by, url from public.cpl_library where slug = 'cpl-pathways-cerritos-iron-and-steel';` and the page URL answers 200 | 2026-12-08 | The CPL queue | next firing |
| #4352 | Shasta's six kept rereads are not live | waits on COBIx, then `step=reread force=48010838482` from a branch cut from `main` | 13196 Business Management; 33929 Health Information Technology | 2026-12-08 | The CPL queue | next firing |
| `hunt-programs-shasta-reread-gains-pinned-s781n` (in #4352) | Two passing Shasta rereads are held | the S727 and S739 plans' tests pin their pages | 18625 passes at 0.75 against 0.312 filed; 32493 passes; 33268 a tie | 2026-12-08 | Sky (Programs) | 2026-12-12 |
| `hunt-programs-unlanded-census-wave` (in #4352) | 23 listed rereads at four colleges | a college a night | Los Angeles Trade-Technical 8, Santa Rosa 8, Cuyamaca 4, Los Angeles Mission 3 | 2026-12-02 | The CPL queue | 2026-12-09 |
| `claude/harvest-wave-s781n` | Seven free captures are unread | the wave was still running at the end of this firing | read `kb/program_requirements_wave/s781n.md`, then a paid read with `only=` where a capture lists programs | 2026-12-08 | The CPL queue | next firing |
| `library/cpl-innovation-showcase/cerritos-iron-steel/` | The page has no public header and uses its own colors | it ships as Clarity sent it for the demo | the 2026-10-21 public-header rule; `d-showcase-pages-keep-their-own-header-2026-12-08` covers the other two showcase pages only | 2026-12-08 | Sky | 2026-12-10 |
| `cobix-merge.yml` | A scheduled JS tests run that turns `main` green starts no sweep | the job's `if` takes a JS tests run only from a pull request or a push to `main` | six cleared PRs waited 05:52Z to 07:14Z | 2026-12-08 | Sky | 2026-12-10 |
| #4293 | The draft night handoff 777 PR is still open | handoffs 780 and 781 say it stays untouched | two files: `kb/cer_procedures.json`, `kb/college_reads/desert_outline_index_not_in_read.json` | 2026-12-07 | Sam | 2026-12-09 |

**Checkpoint:** light. Done: the lint (`kb/docs_audit/2026-12-08.md`), this section, the vault note. No lane file
changed: nothing this run built is live yet, and the reread's state is on its hunt rows. Memory rows written live as
`proposed`: `m-collection-s781n-1`, `f-scheduled-green-main-starts-no-sweep-s781n` (undo: delete the two slugs).

**Let go:** this run held no PR subscription, no check-in and no artifact watch. It released the queue lock
(`S780n 2026-12-08T07:12Z`, named before the newest handoff was read).

Mode: single (32 programs due at 8 colleges, 41 listed rereads, 2 queue hunt rows due, De Anza's 353 outline courses). Serving model: not measured: no get_session; configured: claude-fable-5-2. Cost: ~$ not measured + $1.96; 07:12-08:35 UTC. Collected: 0/0 rows live (6 rereads wait in #4352); outline rows 0. Substantive PRs merged: 6 (by the merge workflow, on this run's dispatch). Waiting on COBIx: #4349 @ 8d60c09f, #4352 @ fb990a02. Hunt rows added: 8.
