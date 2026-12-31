---
title: "The Commons — one tracking system for the common references, and a Commons dash — lane state"
created: 2026-10-18
updated: 2026-12-30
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
| Common Subjects Reference (Sam's addition, Sheet 95) | `#commons/lists/subjects` | [common-subjects-reference](common-subjects-reference.md) | carries all five parts since S425 |

## Status

**LIVE (S879, Dec 25 and 26, 2026; Sam: *"Let's call it College Collections."*): College Collections (CC), the one Commons view, at `#commons`.** Steps 0 to 8 of the PR order are merged, [#5476](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5476) to [#5507](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5507): [plan](../../plans/college_collections_plan.md) · [brief](../../plans/college_collections_brief.md) · [lessons](../../college_collections_lessons.md). The build log and the lists' look before it (S872 to S877): [`roadmap_archive_12`](../../roadmap_archive_12.md). What stands:

- **The files.** `commons_canonical_lists.js` draws the lists, AI Assist and the job rounds; `commons_jobs.js` is the one job table; `commons_addresses.js` the one table of old addresses; `commons_front.js` holds the model, the Collect bar and a course's panel.
- **Every link is held.** `tests/cc_link_map.test.js` says where each one ends; `scripts/commons_clickthrough.js` presses 66 every night; `scripts/commons_clickthrough.json` says what each key number opens. A new number or link with no rule fails.
- **The jobs.** AI Assist hands a job to its area's bot (*Open <area> bot* beside *Copy prompt*), or works it in a round of ten; a save goes where that job's rulings go, with its undo. The Priority List's order (stages, gates, ranking; [`roadmap_archive_10`](../../roadmap_archive_10.md)) lives in `scripts/build_priority_items.js`.
- **RULED (Sam, 2026-12-25, `r-skyview-stays-sam-2026-12-25`): SkyView stays,** *"just in case it comes up as a linked view."* Default, his to change: *Open in SkyView* moves to CC's Courses list when the old one goes.
- **Three editors, each a job round (S879):** a local subject code, `…/subjects/job/codes/<CODE>, <College>`; an exhibit title, `…/exhibits/job/title/<title>`; a common course, `…/courses/job/course/<number>`. What each saves, its filters and files, and the pages it replaced: [`roadmap_archive_12`](../../roadmap_archive_12.md), *S880 checkpoint*.
- **LIVE (S880): the deck's bridge** (`#commons/lists/slides/bridge`, #5582: courses joined to credentials on CompTIA Linux+ and M-ID ITIS M1050, a certification that needs an M-ID, `r-deck-bridge-example-needs-an-mid-sam-2026-12-27`, held by a test) **and its interactive database schema** (`…/slides/schema`, #5589). `kb/_build_deck_bridge.py` counts every figure at publish. [`roadmap_archive_12`](../../roadmap_archive_12.md), *S880, second checkpoint*.
- **LIVE (S880, #5583): exhibit names pass on three more kinds of evidence** (`kb/exhibit_name_check.py`): the title less its agency, short forms written out, the issuer's own name. Three narrow holds stand beside them ([#5618](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5618)): a level word a slash leaves on the wrong half, a colon that became *and*, and a bare one- or two-word program name left when a school's name comes off.
- **DECIDED (Sam, 2026-12-27; LIVE, #5605): official text first.** A course with a C-ID (482) or a common course number (57) shows the official description word for word in SkyView, Gather and the course list; `kb/official_descriptions.py` holds the one rule and the build names any such course with no official text (none today). We draft only for M-IDs and stand-alone courses. `r-course-descriptions-official-text-for-cid-and-ccn-sam-2026-12-27`
- **LIVE, filed and counted: Sam's Courses rulings** (#5598, #5606, #5607, #5612, #5625, [#5646](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5646)): since the site build of 09:37Z, Dec 28, 12,111 of 15,996 M-ID courses score 85 or better (76%), from 10,278. What is open, what is on hold and the 301 titles Sam reads 30 at a time: [common-subjects-reference](common-subjects-reference.md).
- **LIVE (S880, #5604, #5611, #5613): the slides make room for credit from another college,** `…/slides/review` and `…/slides/doors`: one shared course list under every credit decision, on C-ID MUS 100, Music Appreciation. A course with an approved C-ID counts with no new review (`r-a-c-id-needs-no-second-approval-sam-2026-12-27`); an evaluator weighs the evidence only where no C-ID exists, approved CPL first, at 4 of 20 colleges for ITIS M1050 (`r-mid-evidence-approved-cpl-sam-2026-12-27`). All of it reads *Planned*; the slides alone name the planned partner ([`sam_rulings`](../sam_rulings.md)). **LIVE (#5614): the slide Sam asked for on the life of an M-ID,** `…/slides/lifecycle`: how it takes shape, how it is used, and one day the model curriculum for a new C-IDx application, marked *Envisioned* until the Academic Senate agrees. **NEXT:** one shared example in `a11y.config.js`, and *Planned* as the only status word on the doors, partners and schema slides.
- **LIVE: the SLO and PLO lists** (Sam, Dec 30, `r-slo-plo-lists-no-curated-status-one-row-each-sam-2026-12-30`): each statement once (244,147 SLOs, 48,619 PLOs, [#5904](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5904)), refreshed nightly.
- **LIVE (S880, #5610): find and replace across exhibit titles,** `#commons/lists/exhibits/job/replace`: each change shows before it is saved, 200 at a time, and *Undo this replace* goes title by title. **NEXT, in order:** the missing pieces run ([plan](../../plans/missing_pieces_run_plan.md)); that Undo reads every title once and says *taken back in part*; a guard on Undo (Sam's Governance ok).
- **LIVE (S880, #5630, #5636; Sam: *"Take the old list off"*): the old Exhibits list is gone** (item 12, part 4). `#exhibits` opens on *Rules*, and a count it cannot read says so.
- **The look and the words (Sam, Dec 26),** `LIGHT`, `SEAL` and `VISION`: *S880, second checkpoint* there, and the [design note](../../kb-notes/reference-ui-design-system.md).
- **No rush:** broad partner names that may repeat a catalog entry need a person's match.

**LOCKED (Sam, 2026-12-19, S844, #5140): the legacy Commons views retire into the one view.** The plan, its dependency audit and the PR order: [`docs/reference/commons_views_retirement_plan.md`](../commons_views_retirement_plan.md). Every item is done. **DECIDED, still in force:** `commons_save.js` is the one save path, where a person outranks a bot and `sam-rulings-s<N>@bot` counts as a person; Undo takes back only the reviewer's own rows, and a CR confirm is changed with Edit; an assisted save also files `_ASSIST::<tab>::<key>`, never under `_CANON_SUBJ4::`; a group needs a signal from its own tab, never shared words alone. The build log and the old front page's paragraphs: [`roadmap_archive_12`](../../roadmap_archive_12.md), *S879* and *S880 checkpoint*.

**LIVE (#5102, S840): the Canonical Lists view** at `#commons/lists` (`commons_canonical_lists.js`, fourteen tabs, one per canonical list, each naming its source), and S842's Subjects tab (#5130; #5131 closed unmerged): verbatim in [`roadmap_archive_10`](../../roadmap_archive_10.md), *Moved from lanes/commons.md (S865 checkpoint)*. **NEXT:** the drafted PLOs and skills for the other tabs. A label names the thing itself and stands once in its table or panel (Sam, Dec 26: `cc_direct_headings.test.js`).

**The common courses' descriptions (missing pieces, step 4).** Official text first (the DECIDED line above). Open: seven common course number titles differ from the official list, and three carry a broken dash (BIOL C1000H, MATH C2210E, MATH C2211E).

- **LIVE, Dec 29: words by the microcopy standard (#5800); *Try again* on a slow list (#5818).**
- **LIVE (S880, #5632; Sam, Dec 27: *"Write the 2,514 drafts"*, `r-write-drafts-for-m-ids-with-five-texts-sam-2026-12-27`): 2,513 M-IDs with catalog texts from five or more colleges show a drafted description,** labeled *Draft from N college catalog texts, for faculty to revise*. The order everywhere: official text, a text a person saved, the draft, one college's text (`ensureCourseNarrative`). `kb/draft_descriptions.py` checks every draft; after courses move, its `stale` names the ones to write again (78 on Dec 29, #5725), and the page waits on a draft whose courses have left. Three wait: PHIL M1056 and FTVE M1060 (title against courses), PARA M1046 (wording). **NEXT:** M-IDs with fewer texts wait for outcomes (`sam-cor-description-from-slos-2026-11-13`). How the drafts are made: [the note](../../kb-notes/methodology-consolidate-sentences-not-documents.md).
- **LIVE (S880, [#5635](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5635)): college texts open on the course, with no raw codes** (`kb/description_text.py`). Of 46,891 descriptions, 6,618 carried a spreadsheet code and none does now; 13 still open on a prerequisite, units or hours, from 1,601.

**LIVE (S826, S827): the approved table header across the Commons** (centered, the light blue band, three presses a column): verbatim in [`roadmap_archive_10`](../../roadmap_archive_10.md), *Moved from lanes/commons.md (S865 checkpoint)*. **NEXT:** the funding table (`cpl_funding.js`, high risk, waits on COBIx's verdict).

**LIVE (#4949, S823): the Interconnectivity card:** verbatim in [`roadmap_archive_10`](../../roadmap_archive_10.md), *Moved from lanes/commons.md (S865 checkpoint)*. **NEXT** stands there: item 2 (the CurrIQunet census reader on the public report URL; Victor Valley, Napa Valley and Copper Mountain outlines; the Ohlone capture); item 3 HELD until the COMIS fetch retries a timed-out download.

**LIVE (#4923, S819): Disciplines to confirm:** verbatim in [`roadmap_archive_10`](../../roadmap_archive_10.md), *Moved from lanes/commons.md (S865 checkpoint)*. **NEXT** stands there: the daily audit's scores and count; COBI files KIN to KINE, ART to ARTS, CHICANO to ETHN. Batch 1 is answered in full (640 courses), so the list holds the courses that still wait (#5645).

**RULE (Sam, 2026-12-16; #4935): a hunt row is added or folded, never rewritten;** `kb/hunt_rows.py` is the writer and `tests/hunt_rows_no_rewrite_test.py` the guard: verbatim in [`roadmap_archive_10`](../../roadmap_archive_10.md), *Moved from lanes/commons.md (S865 checkpoint)*.

**Moved (S774):** S769's Collect-keeps-its-cards paragraph (#4126; `r-sbbar-views-sam-2026-12-03`, guard `tests/commons_collect_view.test.js`), "Sam acted on this" from durable records (#4123, #4124) and S771's Butte outlines and misfiled SBCC rows (#4141): verbatim in [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/commons.md (S774 checkpoint)*. **NEXT (Butte):** the report-ID probe and objectives load through `kb/course_outline_index/.run` (the sandbox cannot reach butte.curriqunet.com).

**Moved, each with its NEXT (S821 and S822 checkpoints):** the dash and the rank-and-ratchet paragraphs (#4569, #4832 to #4839), the public names (S809, S811), #4920's course-card rescore, the Path to 2030 and split catalog headline rulings, the 164 public outlines, the Mt. San Antonio SLOs and programs of study, the nightly auto combining, COR still needed (#3981), the course-key fold (S761) and the restricted tables (S660, S661), verbatim in [`roadmap_archive_10`](../../roadmap_archive_10.md), *S821 checkpoint* and *S822 checkpoint*, paragraphs and pointer lines.

**NEXT (stage 2, named, not started; COBIx's docs-coherence note):** eight items (`collection_rules.md` the one home of the rules, `holds_registry.json`, the memory load, the dependency map's cron read, area hunt readers, the refusal and round-trip tests, audit fixes 2(c) to 2(g), the quiet-blocker seed rows), verbatim in [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/commons.md (S769 checkpoint), stage 2*.

**LIVE: hand it over in place, slice 1 (S692, #3608; S693):** the paragraph and its eight-item NEXT, verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S755 checkpoint)*; the pickup: [`reference-commons-hand-over`](../../kb-notes/reference-commons-hand-over.md). **NEXT (1):** find why `handover-try-link` answered 503 to Sam's three presses (read the function's log after the next press, then set or renew `HANDOVER_DISPATCH_TOKEN`).

**RULED (Sam, 2026-11-20): *no longer offered* and hand it over in place:** the paragraph as it stood, [`docs/roadmap_archive.md`](../../roadmap_archive.md), *Moved from lanes/commons.md (S700 checkpoint)*. `r-no-longer-offered-sam-2026-11-20` (nothing is set aside until the term reports and the catalog check exist), `r-hand-over-in-place-sam-2026-11-20`; **DECIDED** `d-college-opens-cdc-panel-2026-11-20`.

**LIVE: Needs an M-ID, the one gap pile, the Closest M-ID column and Assign from the panel (S693, S694):** verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S758 checkpoint)*, with its guards, rulings and three NEXT items.

**NEXT, from the old lightning round** ([`roadmap_archive_12`](../../roadmap_archive_12.md), *S879, the Vision Statement*): a session-start read of `procedure_note` rows with act true.

**LIVE (#3921, S745): Connections, the outside tools:** the paragraph as it stood, its RULED rows and sketch links named, verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S755 checkpoint)*. **NEXT:** the CVC sketch once Sam sends his saved search; send the three request drafts (vault note of 2026-11-27) on Sam's word; then a partner chip on the live cards.

**LIVE (S879): the nightly click-through** (`scripts/commons_clickthrough.js`): each key number and AI Assist link must open what it names, on the first screen, with its rule's count. The deploy builds `kb/status/commons_filters.json` and nothing commits it. In full, with its guards: [`roadmap_archive_12`](../../roadmap_archive_12.md), *S880 checkpoint*. `#commons/lists/held_codes` holds 1,345 practicum, seminar and like courses that no code releases, and the hold stands (Sam, Dec 16, `r-d2-hold-shell-title-courses-sam-2026-12-16`).

**LIVE (#3998 to #4042, S757 to S760): the College Collections ETA in one unit and Sam's Phase 1 Dates widget:** verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S761 checkpoint)*. **Still open for Sam:** the pace rule for a `counting_change` day (*"hold for new instructions"*); the row-name buttons at 15px (`q-phase1-row-height-target-size-s757d`); *Soonest* dates later than *Latest*.

**LIVE: the person-confirmed cleanup (#4016, #4017, #4018, S758; Sam's 6:45 AM PT ruling: no person-confirmed count shown or briefed as success):** the paragraph verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S759 checkpoint)*. A confirm raises the bar to at least `CONFIRM_BAR` 90 (a session pick, open for Sam). No page says a person confirmed or checked a program record (Sam, 2026-12-30). **NEXT:** `commons_list.js` still reads pair[1].

**NEXT, course outlines (S759):** its five items and holds (Mt. San Antonio's extract arrived, above; North Orange is Sam's), verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S763 checkpoint)*. The Default environment allows `portalapi-laccd.elumenapp.com` and eLumen's `bakersfield`, `portalapi-bakersfield`, `api-prod`.

**NEXT, Commons Clarity** (`r-clarity-recs-after-remint-sam-2026-11-28`; item 1 done in #3976): verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S758 checkpoint)*; items (2) to (4) stand there.

**LIVE, standing in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S758 checkpoint)*, with its NEXT:** the pile mint (`LSKL M9004`, S694 #3621, S695 #3626; four NEXT items).

**LIVE (S711, S712): outlines to find by hand,** `#collect/slos` (`d-outline-hunt-ranking-s711`): verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S758 checkpoint)*. **NEXT:** load each outline Sam hands over, rerun the compare and the list.

**Older records, all standing** (S417 to S683): the pointer line and its DECIDED rows, verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S746 checkpoint)*. **NEXT:** on the deployed tab, check that a college's `course_outcomes` rows carry its college name; Subjects' 93 stray codes stay with the curator.

**S680 (2026-11-18), discontinued programs and the Spend line (#3491, #3503):** the paragraph as it stood, [`docs/roadmap_archive.md`](../../roadmap_archive.md), *Moved from lanes/commons.md (S694 start)*. **RULE (since #4047):** a PR never commits `commons_data.json` or its sidecars; main builds them. **NEXT:** Sam's billing paste after Nov 15; `tests/course_outcomes_objectives_standing_test.py` in `course-outcomes-load.yml` before its load step.

**NEXT (older):** the ASE slice's public copy and the credential bodies after it; the path mock's items (Teach a rule on every reference, the Course auditor's confidence count, the `--cmn` tokens): verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S763 checkpoint)*.

**LIVE: rules G and M last in the confidence scorer, and their apply (S683, #3513; #3529, S688):** verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S755 checkpoint)*. **NEXT:** rule G's `--fill-members` dry run, then the apply with `--expect` its own count, committing `kb/coci_minted_courses.json` with the receipt.