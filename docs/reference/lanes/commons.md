---
title: "The Commons — one tracking system for the common references, and a Commons dash — lane state"
created: 2026-10-18
updated: 2026-12-27
tags: [reference, roadmap-lane, commons, program-requirements, cer, ccr, cr-reference, csr]
kb-status: internal
obsidian-folder: cpl-project-tracker/reference/lanes
related:
  - "[[CLAUDE]]"
  - "[[program-requirements-harvest]]"
  - "[[cer-procedures]]"
  - "[[skyview-ccr-interface]]"
  - "[[common-cr-reference]]"
---

# The Commons

**What this lane is:** the Program Requirements way of working (procedures that handle the gaps, a Progress dash, a
feedback loop) carried to every common reference, with one look across their dashes and a Commons dash above them.
Sam, 2026-10-18 ~14:28Z, in chat (vault braindump `braindump-2026-10-18-1430-commons-dash-one-tracking-system`;
`cpl_memory` `sam-commons-dash-one-tracking-system-2026-10-18`): *"each of our "common" projects should have the same
approach and tracking and feedback system. Would be nice to get used to the screen appearance and as we make changes to
one, keep the other related dashes aligned... It all needs to culminate in a "Commons" dash that brings all the efforts
together and places them in some order of priority and completion and known issues and settled procedures and..."*

## The pattern, named

Five parts, from Program Requirements: a universe and a definition of complete, versioned procedures, machine checks
on every item, milestones and parts, a run log. The list as it stood: [`docs/roadmap_archive.md`](../../roadmap_archive.md), *Moved from lanes/commons.md (S694 start)*.

## The common references

| Reference | Tab | Lane | Where it stands |
|---|---|---|---|
| Program Requirements (Catalog ROEP) | `#program-requirements` | [program-requirements-harvest](program-requirements-harvest.md) | carries all five parts |
| Common Exhibit Reference | `#credential-reference` | [cer-procedures](cer-procedures.md) | procedures run nightly; the Progress view since S436 |
| Common Course Reference: SkyView, the Courses List | SkyView, `#commons/lists/courses` | [skyview-ccr-interface](skyview-ccr-interface.md) | built and stable; the auditor's receipt on the Pipeline tab |
| Common CR Reference, with its military half | `#commons/lists/crs` | [common-cr-reference](common-cr-reference.md), [military-ace-cr-reference](military-ace-cr-reference.md) | worklist live; the military half scoped |
| Common Subjects Reference (Sam's addition, Sheet 95) | `#commons/lists/subjects` | [common-subjects-reference](common-subjects-reference.md) | carries all five parts since S425: the Progress view, a procedure per card, the daily scan, the run log |

## Status

**LIVE (S879, Dec 25 and 26, 2026; Sam: *"Let's call it College Collections."*): College Collections (CC), the one Commons view, at `#commons`.** Steps 0 to 8 of the PR order are merged, [#5476](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5476) to [#5507](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5507): [plan](../../plans/college_collections_plan.md) · [brief](../../plans/college_collections_brief.md) · [lessons](../../college_collections_lessons.md). The build log and the lists' look before it (S872 to S877): [`roadmap_archive_12`](../../roadmap_archive_12.md). What stands:

- **The files.** `commons_canonical_lists.js` draws the lists, AI Assist and the job rounds; `commons_jobs.js` is the one job table; `commons_addresses.js` the one table of old addresses (20 of 20 read on the live site, Dec 26); `commons_front.js` holds the model, the Collect bar and a course's panel.
- **Every link is held.** `tests/cc_link_map.test.js` says where each one ends; `scripts/commons_clickthrough.js` presses 66 every night; `scripts/commons_clickthrough.json` says what each key number opens. A new number or link with no rule fails.
- **The jobs.** AI Assist hands a job to its area's bot (*Open <area> bot* beside *Copy prompt*), or works it in a round of ten; a save goes where that job's rulings go, with its undo. The Priority List's order (stages, gates, ranking; [`roadmap_archive_10`](../../roadmap_archive_10.md)) lives in `scripts/build_priority_items.js`.
- **RULED (Sam, 2026-12-25, `r-skyview-stays-sam-2026-12-25`): SkyView stays,** *"just in case it comes up as a linked view."* Default, his to change: *Open in SkyView* moves to CC's Courses list when the old one goes.
- **Three editors, each a job round (S879, retirement items 12, 14 and 15):** a local subject code, `…/subjects/job/codes/<CODE>, <College>` (and `…/job/codenames`, codes whose printed name another common subject holds); an exhibit title, `…/exhibits/job/title/<title>`; a common course, `…/courses/job/course/<number>`. The old Subjects page and the CER tab are gone; `coci_lookup.js` keeps only its local courses; *Gather* is `#commons/bar/more/gather`. What each saves, its filters and files: [`roadmap_archive_12`](../../roadmap_archive_12.md), *S880 checkpoint*.
- **LIVE (S880, #5582): the deck joins courses to credentials,** `#commons/lists/slides/bridge`: four steps on CompTIA Linux+ and M-ID ITIS M1050, then California lighting from the 2 colleges that award the credit to all 20 that teach the course (Sam, `r-deck-bridge-ends-with-every-college-adopting-sam-2026-12-27`). The certification must be one that needs an M-ID (`r-deck-bridge-example-needs-an-mid-sam-2026-12-27`), and a test fails if a C-ID ever names it. `kb/_build_deck_bridge.py` counts every figure at publish; the picks are in `kb/reference/deck_bridge_example.json`.
- **LIVE (S880, #5589): the database schema is a slide,** `…/slides/schema` (`schemaView()` in `commons_how.js`): press a key and the tables it joins light up; each table says *Supabase* (13) or *Git* (2), seen live at 7:25 AM PT (Sam, `r-schema-is-a-slide-tables-say-where-they-live-sam-2026-12-27`). *Procedures* is now one drawing, and its old schema address opens the slide.
- **LIVE (S880, #5583): exhibit names pass on three more kinds of evidence** (`kb/exhibit_name_check.py`): the title less its agency, short forms written out, the issuer's own name. **NEXT:** its count (the request says 28 names, COBIx counts 60 names on 68 titles), then COBIx's options: a reordered name and a bare program name from a high or adult school wait for a person; the dry run lists new passes by kind.
- **DECIDED (Sam, 2026-12-27): official text first.** A course with a C-ID (482) or a common course number (57) shows the official description word for word; `kb/official_descriptions.py` holds the one rule and the build names any such course with no official text (none today). We draft only for M-IDs and stand-alone courses. `r-course-descriptions-official-text-for-cid-and-ccn-sam-2026-12-27`
- **GOING IN: the Courses rulings,** 3,674 rows, on Sam's typed yes of December 27 (#5598 first): [common-subjects-reference](common-subjects-reference.md).
- **UNDER WAY: the slides make room for credit from another college** (`claude/deck-credit-review-s880`), tagged *Planned*; the Digital Center may be named as a planned partner (`r-slides-name-the-digital-center-as-planned-partner-sam-2026-12-27`). Sam sees a picture before the pull request opens; his words and the plan are in the vault's `20261227` project note.
- **NEXT, in order:** the missing pieces run ([plan](../../plans/missing_pieces_run_plan.md)); item 12, part 4: open the find and replace pull request from `claude/cc-find-and-replace` (`cobix-review`; its text is `s879_kept/pr_swap.md` on `claude/s880-notes`), then the old Exhibits list goes; a guard on Undo (Sam's Governance ok).
- **The look (Sam, Dec 26):** light from the title's corner on CO blue, a ghosted CO seal (`commons_seal.svg`), mild CO yellow on the chosen card and AI Assist. All in `LIGHT` and `SEAL` (`commons_canonical_lists.js`); `cc_one_view.test.js` (L) checks contrast.
- **The words (Sam, Dec 26):** *Vision Statement* opens `VISION` (2030 first); a card's line shows on hover (`META[key].mission`): `cc_vision_and_missions.test.js`. *Procedures*: `commons_how.js`. *Slide deck*: `…/slides/<word>` (`commons_deck.js`): story, then appendix. *SLOs* and *PLOs*: two tabs each (plan 9).
- **No rush:** Sam's look at the underline trial; the broad partner names that may repeat a catalog entry under another name need a person's match.

**LOCKED (Sam, 2026-12-19, S844, #5140): the legacy Commons views retire into the one view.** The plan, its dependency audit and the PR order: [`docs/reference/commons_views_retirement_plan.md`](../commons_views_retirement_plan.md). Every item is done but 12, part 4 (find and replace, then the old Exhibits list). **DECIDED, still in force:** `commons_save.js` is the one save path, where a person outranks a bot and `sam-rulings-s<N>@bot` counts as a person; Undo takes back only the reviewer's own rows, and a CR confirm is changed with Edit; an assisted save also files `_ASSIST::<tab>::<key>`, never under `_CANON_SUBJ4::`; a group needs a signal from its own tab, never shared words alone. The build log (P0.1 to item 11) is in the archive above.

**Gone with the old front page (#5507, Dec 26):** the paragraphs on it, its clarity asks, *Needs you* and the Priority List's own sidebar stand in the archives this line named: [`roadmap_archive_12`](../../roadmap_archive_12.md), *S880 checkpoint*.

**LIVE (#5102, S840): the Canonical Lists view** at `#commons/lists` (`commons_canonical_lists.js`, fourteen tabs, one per canonical list, each naming its source), and S842's Subjects tab (#5130 merged; #5131 closed without a merge): verbatim in [`roadmap_archive_10`](../../roadmap_archive_10.md), *Moved from lanes/commons.md (S865 checkpoint)*. **NEXT:** the drafted PLOs and skills for the other tabs, and the course descriptions below. A label names the thing itself and stands once in its table or panel (Sam, Dec 26: `cc_direct_headings.test.js`).

**TESTED, NOT ON A PAGE (S880): written descriptions for the common courses** (missing pieces, step 4; branch `claude/synth-descriptions-s880`: `kb/_synth_descriptions.py`, and the 20 texts with their sources and second reading in `kb/synth_descriptions/`). Today 45,843 of 46,889 common courses show one college's own text, and the panel calls it *synthesized* (`ensureCourseNarrative`): Sam's rulings ask for a text written from what most colleges teach, labeled as written, with the official text where a C-ID or common course number has one (`sam-reverses-chosen-not-written-description-ruling-2026-09-10`), completed from outcomes where none is reliable (`sam-cor-description-from-slos-2026-11-13`). On 20 courses (226 college texts) 1,926 of 2,061 citations stand by their words, and a second reader upheld 130 of the other 134. **NEXT:** drop each topic fewer than half the colleges name, then one page for Sam: the draft, the official text and today's text side by side. The writer called 18 college courses misfiled; none is (17 carry that C-ID on C-ID's list or the state's record, and two records hold another course's text): [`college_collections_lessons`](../../college_collections_lessons.md), S880.

**LIVE (S826, S827): the approved table header across the Commons** (centered, the light blue band, three presses a column): verbatim in [`roadmap_archive_10`](../../roadmap_archive_10.md), *Moved from lanes/commons.md (S865 checkpoint)*. **NEXT:** the funding table (`cpl_funding.js`, high risk, waits on COBIx's verdict).

**LIVE (#4949, S823): the Interconnectivity card:** verbatim in [`roadmap_archive_10`](../../roadmap_archive_10.md), *Moved from lanes/commons.md (S865 checkpoint)*. **NEXT** stands there: item 2 (the CurrIQunet census reader on the public report URL; Victor Valley, Napa Valley and Copper Mountain outlines; the Ohlone capture); item 3 HELD until the COMIS fetch retries a timed-out download.

**LIVE (#4923, S819): Disciplines to confirm:** verbatim in [`roadmap_archive_10`](../../roadmap_archive_10.md), *Moved from lanes/commons.md (S865 checkpoint)*. **NEXT** stands there: the daily audit's scores and count; COBI files KIN to KINE, ART to ARTS, CHICANO to ETHN.

**RULE (Sam, 2026-12-16; #4935): a hunt row is added or folded, never rewritten;** `kb/hunt_rows.py` is the writer and `tests/hunt_rows_no_rewrite_test.py` the guard: verbatim in [`roadmap_archive_10`](../../roadmap_archive_10.md), *Moved from lanes/commons.md (S865 checkpoint)*.

**Moved (S774):** S769's Collect-keeps-its-cards paragraph (#4126; `r-sbbar-views-sam-2026-12-03`, guard `tests/commons_collect_view.test.js`), "Sam acted on this" from durable records (#4123, #4124) and S771's Butte outlines and misfiled SBCC rows (#4141): verbatim in [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/commons.md (S774 checkpoint)*. **NEXT (Butte):** the report-ID probe and objectives load through `kb/course_outline_index/.run` (the sandbox cannot reach butte.curriqunet.com).

**Moved, each with its NEXT (S821 and S822 checkpoints):** the dash and the rank-and-ratchet paragraphs (#4569, #4832 to #4839), the public names (S809, S811), #4920's course-card rescore, the Path to 2030 and split catalog headline rulings, the 164 public outlines, the Mt. San Antonio SLOs and programs of study, the nightly auto combining, COR still needed (#3981), the course-key fold (S761) and the restricted tables (S660, S661), verbatim in [`roadmap_archive_10`](../../roadmap_archive_10.md), *S821 checkpoint* and *S822 checkpoint*, paragraphs and pointer lines.

**NEXT (stage 2, named, not started; COBIx's docs-coherence note):** eight items (`collection_rules.md` the one home of the rules, `holds_registry.json`, the memory load, the dependency map's cron read, area hunt readers, the refusal and round-trip tests, audit fixes 2(c) to 2(g), the quiet-blocker seed rows), verbatim in [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/commons.md (S769 checkpoint), stage 2*.

**LIVE: hand it over in place, slice 1 (S692, #3608; S693):** the paragraph and its eight-item NEXT, verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S755 checkpoint)*; the pickup: [`reference-commons-hand-over`](../../kb-notes/reference-commons-hand-over.md). **NEXT (1):** find why `handover-try-link` answered 503 to Sam's three presses (read the function's log after the next press, then set or renew `HANDOVER_DISPATCH_TOKEN`).

**RULED (Sam, 2026-11-20): *no longer offered* and hand it over in place:** the paragraph as it stood, [`docs/roadmap_archive.md`](../../roadmap_archive.md), *Moved from lanes/commons.md (S700 checkpoint)*. `r-no-longer-offered-sam-2026-11-20` (nothing is set aside until the term reports and the catalog check exist), `r-hand-over-in-place-sam-2026-11-20`; **DECIDED** `d-college-opens-cdc-panel-2026-11-20`.

**LIVE: Needs an M-ID, the one gap pile, the Closest M-ID column and Assign from the panel (S693, S694):** verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S758 checkpoint)*, with its guards, rulings and three NEXT items.

**NEXT, from the old lightning round** ([`roadmap_archive_12`](../../roadmap_archive_12.md), *S879, the Vision Statement*): a session-start read of `procedure_note` rows with act true.

**LIVE (#3921, S745): Connections, the outside tools:** the paragraph as it stood, its RULED rows and sketch links named, verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S755 checkpoint)*. **NEXT:** the CVC sketch once Sam sends his saved search; send the three request drafts (vault note of 2026-11-27) on Sam's word; then a partner chip on the live cards.

**LIVE (S879): the nightly click-through walks College Collections** (`scripts/commons_clickthrough.js`): each key number and AI Assist link must open what it names, on the first screen, with its rule's count. **Every key number opens what it counts** (Sam, Nov 5): one rule per filter (`QUEUES`, `inQueue` in `commons_canonical_lists.js`); the deploy builds `kb/status/commons_filters.json` and nothing commits it. No details print an internal name (`cleanDetail`). Guards: `tests/cc_numbers_open_what_they_count.test.js`, `tests/cc_no_internal_names.test.js`. **NEXT:** `#commons/lists/held_codes` holds 1,345 practicum, seminar and like courses that no code releases; count them by kind, then ask Sam once for a rule per kind. In full: [`roadmap_archive_12`](../../roadmap_archive_12.md), *S880 checkpoint*.

**LIVE (#3998 to #4042, S757 to S760): the College Collections ETA in one unit and Sam's Phase 1 Dates widget:** verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S761 checkpoint)*. **Still open for Sam:** the pace rule for a `counting_change` day (*"hold for new instructions"*); the row-name buttons at 15px (`q-phase1-row-height-target-size-s757d`); *Soonest* dates later than *Latest*.

**LIVE: the person-confirmed cleanup (#4016, #4017, #4018, S758; Sam's 6:45 AM PT ruling: no person-confirmed count shown or briefed as success):** the paragraph verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S759 checkpoint)*. A confirm raises the bar to at least `CONFIRM_BAR` 90 (a session pick, open for Sam). **NEXT:** `commons_list.js` still reads pair[1]; `college_briefing.js` and `map_team_queue.js` still say *not yet confirmed*.

**NEXT, course outlines (S759):** its five items and holds (Mt. San Antonio's extract arrived, above; North Orange is Sam's), verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S763 checkpoint)*. The Default environment allows `portalapi-laccd.elumenapp.com` and eLumen's `bakersfield`, `portalapi-bakersfield`, `api-prod`.

**NEXT, Commons Clarity** (`r-clarity-recs-after-remint-sam-2026-11-28`; item 1 done in #3976): verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S758 checkpoint)*; items (2) to (4) stand there.

**LIVE, standing in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S758 checkpoint)*, with its NEXT:** the pile mint (`LSKL M9004`, S694 #3621, S695 #3626; four NEXT items). The two others there, Subjects by confidence and the Subjects card's design on every card, went with the old front page and Subjects page.

**LIVE (S711, S712): outlines to find by hand,** `#collect/slos` (`d-outline-hunt-ranking-s711`): verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S758 checkpoint)*. **NEXT:** load each outline Sam hands over, rerun the compare and the list.

**Older records, all standing** (S417 to S683): the pointer line and its DECIDED rows, verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S746 checkpoint)*. **NEXT:** on the deployed tab, check that a college's `course_outcomes` rows carry its college name; Subjects' 93 stray codes stay with the curator.

**S680 (2026-11-18), discontinued programs and the Spend line (#3491, #3503):** the paragraph as it stood, [`docs/roadmap_archive.md`](../../roadmap_archive.md), *Moved from lanes/commons.md (S694 start)*. **RULE (since #4047):** a PR never commits `commons_data.json` or its sidecars; main builds them. **NEXT:** Sam's billing paste after Nov 15; `tests/course_outcomes_objectives_standing_test.py` in `course-outcomes-load.yml` before its load step.

**NEXT (older):** the ASE slice's public copy and the credential bodies after it; the path mock's items (Teach a rule on every reference, the Course auditor's confidence count, the `--cmn` tokens): verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S763 checkpoint)*.

**LIVE: rules G and M last in the confidence scorer, and their apply (S683, #3513; #3529, S688):** verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S755 checkpoint)*. **NEXT:** rule G's `--fill-members` dry run, then the apply with `--expect` its own count, committing `kb/coci_minted_courses.json` with the receipt.