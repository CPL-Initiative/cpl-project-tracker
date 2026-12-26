---
title: "The Commons — one tracking system for the common references, and a Commons dash — lane state"
created: 2026-10-18
updated: 2026-12-24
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
| Common Course Reference: SkyView, the Courses List | SkyView, `#coci-lookup/courses` | [skyview-ccr-interface](skyview-ccr-interface.md) | built and stable; the auditor's receipt on the Pipeline tab |
| Common CR Reference, with its military half | `#cr-reference` | [common-cr-reference](common-cr-reference.md), [military-ace-cr-reference](military-ace-cr-reference.md) | worklist live; the military half scoped |
| Common Subjects Reference (Sam's addition, Sheet 95) | `#canonical-subj4` | [common-subjects-reference](common-subjects-reference.md) | carries all five parts since S425: the Progress view, a procedure per card, the daily scan, the run log |

## Status

**NEXT, FIRST (Sam, 2026-12-25): College Collections (CC), the one Commons view.** Sam approved the mock (*"looks wonderful"*, relayed by COBIx). The
Commons and the canonical lists become one view at `#commons`, in the canonical style, with the progress bar and the priority jobs brought in. *Prompt
Courses bot* and the like replace *Open the job*, and no path leads to an old view. Sky 879 builds it from
[`college_collections_brief`](../../plans/college_collections_brief.md), plan first. `r-college-collections-one-view-mock-approved-sam-2026-12-25`

**LOCKED (Sam, 2026-12-19, S844, #5140; COBIx No blockers): the legacy Commons views retire into `#commons/lists`.** The plan, its dependency audit and the PR order: [`docs/reference/commons_views_retirement_plan.md`](../commons_views_retirement_plan.md). **DONE (S845):** P0.1 (#5143, the lists page loads course details itself), P0.2 (#5144, `commons_save.js`, the one save path: a person outranks a bot, and `sam-rulings-s<N>@bot` counts as a person), P0.2a (#5145, `cr_reference_decisions` DDL and RLS: only a signed-in reviewer saves, under their own email, and deletes only their own rows; live check posted on #5145 by S846, all three write policies as written). **DONE (S846):** P0.3 (#5147): Subjects and CRs save through `commons_save.js`, and Curate never falls back to the in-memory panel while the save tools load or fail. P0.4a (#5152): `commons_assist.js` groups like items (word overlap 0.6 or more plus a same-tab signal, seed-centered, at most 25) with the abbreviation folds in `kb/title_abbreviations.json`, shared with the CR build. **IN REVIEW:** P0.4b (#5154, COBIx No blockers on `7eda5770`): the AI Assist lightning round in the lists sidebar. **DECIDED (S846, #5154):** CRs group by topic family (`familyOf`, matching `topic_families` on 600 real keys); Subjects holds the seed alone, since the code is its only same-tab signal and every discipline with one is settled; an assisted save also files `_ASSIST::<tab>::<key>` `assist_via`, never under `_CANON_SUBJ4::`; Undo takes back only the reviewer's own `kb_curation` rows, and a CR confirm is changed with Edit, never deleted from the page. **DONE (S846, S847):** P0.4b (#5154) and its follow-ups (#5159 Accept the rest waits on its note; #5163 the match bar reads the 0-100 score). **DECIDED (S847, P0.4c, yours to revise):** the tabs with no save adapter get AI Assist too, read-only: the group, each member's match bar and Copy prompt, and no save control. Signals: Courses the M-ID's code family, Credentials the issuer, Exhibits the issuer where `kb/cer_classified.json` names exactly one for the unified title (842 of 3,193 on 2026-12-20; 31 name two or more and never group); every other tab holds the seed alone, since shared words alone never group. **DONE:** P0.4c, wave 1 (#5155, #5162) and wave 2 item 7 (#5249, merged 2026-12-21: the Common Subjects Reference is retired into `#commons/lists/subjects`), item 8 (#5263, merged 2026-12-21: the ASE page moves into `#commons/lists/credentials`) and item 9 (#5270, COBIx's by Sam's word of 2026-12-21, merged 2026-12-22 00:38Z: the Common CR Reference is retired into `#commons/lists/crs`; the one loss is the old panel's Split and pull-in controls). **DONE (S868, S869):** wave 3 item 10: the Common Course Reference tab is retired into `#coci-lookup/courses`. #5353 moved the ways in and the auditor's other eight flags (TOP mismatch left behind, Rule 7); the second PR deleted the tab, and `#unified-courses` opens the List. Its suggested-merges and stand-alone files are still written: SkyView's builds, the closest-match job and the Commons counts read them. **DONE (S870):** item 11, PR one: the Exhibits list saves titles and issuers (*Waiting for a title*, *Another look*). **NEXT:** item 11, PR two: Review and *Another look* leave the Exhibits tab.

**College Collections (CC), one view for the Commons (Sam, 2026-12-25; [plan](../../plans/college_collections_plan.md),
[brief](../../plans/college_collections_brief.md)).** Step 1 merged (#5477): the lists page and the Courses list keep their own looks. Step 2 merged
(#5478): *Work it here* and *Prompt area bot* replace *Open the job*, a job has an address (`#commons/lists/<list>/job/<id>`) that filters its list,
every card number stays in the view, and `scripts/cc_link_map.js` proves it: 15 old addresses before, none after. `commons_jobs.js` holds each job's
list and items; `commons_addresses.js` holds each old address and its new home. *Open <area> bot* stands beside every *Copy prompt* (Sam,
2026-12-25): one press copies the prompt and opens the bot that owns the list or job, from `kb/reference/cobi_area_bots.json`. Step 3 merged (#5479): one slim
Phase 1 bar under the masthead (Sam, 2026-12-24: *"a magic progress bar at the top that showed where we've been, are going, and eta"*): done before,
done in the last 14 days, and left, with the date for Collect and for Curate; the table, the notes and two 30-day charts open in place behind
*Details*. The front page and the bar read one answer, `phaseOne` in `commons_front.js`, which `scripts/build_priority_items.js` writes into
`kb/status/priority_items.json` as `phase1`. The page is now named *College Collections*, and the Collect view's card *Collection ETA*. Step 4a merged
(#5480): the misfile and fold rulings are read in `commons_jobs.js`, one home for the front page, the Priority List build and CC. Step 4b merged
(#5482): the first job round. *Work it here* on `misfile` shows one course at a time, ten to a batch, the most
confident first, with Save, Change, Skip, Hold and Undo. A save is one `ccr_procedure_request` row; it moves no course until the next re-mint, which reads
the rulings through `kb/misfile_rulings.py`. Step 5a merged (#5481): each common subject names its courses to confirm, and `CPL_COMMONS_SAVE.add` only
adds. Step 5b merged (#5483): the `confirm` and `doubt` rounds. A *confirm* item is one common subject, first-batch
subjects first, and the list beside it shows that subject's courses. It saves one row a course, as the Courses list does (COBIx agreed), never the
statewide `_SUBJ_DISC::` row the brief names. A course that holds a saved common subject keeps it. *Change one course* moves a single course or lists it
elsewhere too. The front page's doubt count reads through the same reader. #5486 follows it: a reason typed in the form
is saved, and a part-landed save keeps its hold. **BUILT (`claude/cc-step-6-fold-rounds`, S879), step 6, first part:** the `foldlook` and `foldretire`
rounds. A `foldlook` item is one common course with the local courses the fold build held (88 for 237 courses): a later part of a sequence defaults to
*keep*, a first part to *fold*, and Honors and *With Support* have the one answer their rule gives. A `foldretire` item is one emptied M-ID (85), the surest
first; keeping one needs its reason. The page is the first writer of both fields (DR-04), and it only adds, so a saved answer always stands. Nothing read
these rulings before. Now `kb/fold_rulings.py` files the live ones, and `python3 kb/_build_cid_pattern_folds.py --refresh` carries them out: a course ruled
*fold* joins the folds, one ruled *keep* leaves the held list, and an M-ID ruled *retire* waits in `ruled_mids` for the next re-mint. The re-mint playbook
names both steps. #5488 came first: that same refresh brought the fold file through nine re-mints (66 stale folds to none, the job `foldstale`).
**BUILT (`claude/cc-step-6-nosubj-round`, S879), step 6, second part:** the `nosubj` round, one credential with no common subject at a time (22). Nothing
measured points to a subject, so there is no default and no confidence: the form shows at once, from a guess where the title's words gave one (3), and it says so.
A save adds the two rows the subject fill writes, `subj_override` and `subj_source` (DR-07); a credential that holds a subject keeps it. The job filters the
Exhibits list by title.
**BUILT (`claude/cc-step-7a-old-addresses-land`, S879), step 7, first part:** `commons_addresses.js` is the one table of old addresses, and the router
(`tabs.js`) reads it, so its five redirect functions are gone. `#coci-lookup/list/seedless` and `/doubt`, `#coci-lookup/courses`, `#unified-courses`,
`#exhibits/list/nosubj` and `#commons/card/<key>` land in CC; the local-course lookup stays at `#coci-lookup`. A row that waits says why: all of
`#commons/subjects` waits, because it is the only place to file a college's subject code under a common subject. The link map's count of old addresses
in the rest of COBI falls from 123 to 84, none of them in a view CC links to.
**BUILT (`claude/cc-step-7b-desk-holds-the-jobs`, S879), step 7, second part:** AI Assist holds what the Priority List sidebar held. A job shows
what was last done on it (*Acted on this*, then *Earlier actions*); two folded sections hold *COBI is working on* and *Settled and parked*. So
`#commons/jobs` and `#commons/needs-you` land on the desk (`#commons/lists/assist`), and `#commons/jobs/<key>` lands on that job's list. A renewed
sign-in keeps the job in hand, and a hunt reads as *COBI's hunt*, never by its internal name.
**BUILT (`claude/cc-subject-codes-round`, S879), step 7, third part:** the `codes` round on the Subjects list: one local subject code and the name a catalog
prints for it, at every college that prints it so (414 items, 5,798 credit courses on Dec 25, 2026). It replaces the round for the 415 held codes, whose held
courses all wait on a shell title. A save is one `SUBJ:` `subject_decision` row a college, never the statewide `_SUBJ_DISC::` row, because one code can mean two
things (*GSS*). *Find a local code* opens any code, so a person can correct one. `CPL_COMMONS_SAVE.fill` and `.swap` never write over a row the page did not
read. `#commons/subjects/held` and `/statewide` land here; 62 mentions of old addresses still wait.
**BUILT (`claude/cc-step-8-one-view`, S879), step 8, the switch:** `#commons` serves College Collections, and `#commons/lists` stays its alias. The Collect
bar (`#commons/bar/<tab>`) and a course's hand-over panel (`#commons/course/<key>`) open over it, drawn by `over()` in `commons_front.js` into `#cmn-over`, a box
beside the lists because the lists draw their whole box again on every press. No address opens the old front page; its tests set
`CPL_COMMONS_FRONT_PAGE` until the removal PR. **Signed out, `#commons` was open and `#commons/lists` showed only its lock,** so a signed-out visitor now gets the
name, the Phase 1 bar, the cards and AI Assist, with the lock where the list goes, and no list is read. The masthead gained *Refresh*, and each list its
card's *100% means* line. Found on the way, and fixed: signing in on an address that names a credential emptied the list (its words were encoded twice), a
side panel covered the lists instead of standing beside them, the details panel ran off a window of 901 to 1,080 pixels, and a late read dropped the
keyboard's place. `tests/cc_one_view.test.js` holds all of it, and `scripts/cc_link_map.js` now starts at `#commons` and opens the bar's six tabs.
**BUILT (`claude/cc-step-8b-removal`, S879), step 8, the removal:** the old front page's drawing is gone: its cards, their folds and checks, the Priority List
sidebar, the Phase 1 widget and its chart, the needs-you queue, `commons_curation_eta.js`, the live reads that only redrew its cards, and the test switch.
`commons_front.js` went from 6,476 lines to 2,882 and `commons.js` from 1,520 to 528. What stays in `commons_front.js`: the model, the job list as data
(`scripts/build_priority_items.js` reads both through `load()`, with nothing drawn), the Collect bar, a course's hand-over panel, and the filed rulings the
old Subjects list still marks (item 14). `kb/status/priority_items.json` came out the same but for each job's `live_overlay` line, which now names the round that
reads its saves. The bar's Outlines tab says how many colleges' catalogs were checked, a line only the old card held. The tests that drew the old page moved to
the model, the bar, the panel or the decision record, or went with the drawing: the pull request names each. `loadPage({ files })` in the build script gives a
test the finished model over the committed files with any of them replaced. **NEXT:** retirement items 12, 14 and 15 (13 is done).
**RULED (Sam, 2026-12-25, `r-skyview-stays-sam-2026-12-25`): SkyView stays,** *"just in case it comes up as a linked view"*. It is a live view, never one to retire.
**NEXT:** the removal (the old page's drawing, its switch and its tests), then retirement plan items 12 to 15.

**BUILT (`claude/term-report-box-home`, S879), step 8, a loss put right:** a term report is handed over in AI Assist's panel for its job (`handNode` in
`commons_canonical_lists.js`). The box had stood only on the old page's *Courses data* card, so from #5496 until this fix nobody could hand one over.

**BUILT (`claude/lists-debut-look-s873`, S873; Sam, 2026-12-24: *"Mocks look great!"*, then *"Yes!"* to building it): the
debut look of `#commons/lists`,** for Sam's debut to the Chancellor's Office team. A masthead with one plain line; AI Assist
the only gold; the cards one joined sheet; a muted arrow opens a card in place of the repeated word Numbers; and a line on
eight cards says how far along the list is, read from `kb/status/priority_items.json` (`PROGRESS`). A list with no measure
shows none. **NEXT:** Sam's look at the live page, the underline trial included.

**BUILT (`claude/lists-new-look-s873`, S873; Sam, 2026-12-24, in the session and relayed by COBIx on #5387): the look of
`#commons/lists`.** Fifteen cards, five across: Programs, Subjects, Courses, Exhibits, Credit Recs; Credentials, Unique
SLOs, Course SLOs, Unique PLOs, Program PLOs; Skills, PPM, Agency Issuers, Training Agencies, Connections. Numbers sit
inside each card and open cards share one height; no bold on numbers; bold column headings; white rows with a light blue
selected row and no bar; every column resizes. Links show no underline at rest, **a trial on this page only**. Connections
reads `kb/status/cdc_integrations.json`. **Credentials holds what learning partners teach** (Sam: *"Seems we should integrate
all these in credentials. I like this view though"*): each credential their programs match is a row with its programs, it
joins a catalog row only when exactly one has the same name, and the partner view stays at `#commons/lists/offerings`.
**NEXT:** Sam's word on the underline trial after a look at the live page; the broad partner names that may repeat a catalog
entry under another name need a person's match.

**BUILT (`claude/lists-row-opens-together`, S877; Sam to COBIx, 2026-12-24, 4:24 PM PT: *"if one box is expanded and all others are as a
result, their details should be readable"*): a row of cards opens and closes together.** One open card stretched its row and left four empty
boxes; two in different rows stretched all fifteen. Now every card in an open row shows its numbers, open rows share one height, and a row with
nothing open stays short. The saved arrangement keeps only the cards a person pressed, because which cards sit beside them depends on the
width (`settleRows` in `commons_canonical_lists.js`; guard `tests/canonical_lists_desk.test.js` (B)). His other two asks of that hour, a press
anywhere on a card and a light selected box, and the *Higher-priority job first?* line, came with #5420. **NEXT:** his look at the live page.

**LIVE (#5420, S876; Sam's ask, 2026-12-25): every card on `#commons/lists` shows a number**
(`r-every-list-card-has-a-number-sam-2026-12-25`), an unread list says TBA and never zero, AI Assist starts on the open card, a click
anywhere on a card selects it, and the phone layout is fixed.

**BUILT (#5387, S873; Sam's ask, 2026-12-24): AI Assist, key numbers and Arrange lists on `#commons/lists`.** Sam's ruling the same day: new Commons features go on this canonical view, and the old front page gets none (`r-commons-ai-assist-key-numbers-arrange-sam-2026-12-24`). AI Assist opens beside the page for every list or one, and for Collect, Curate or Connect. Each list expands to one to three key numbers (`KEYS` in `commons_canonical_lists.js`), read from `kb/status/priority_items.json` or the page's rows; an unread source shows TBA. The figure and its words share one small size, and the card carries nothing else (Sam: *"as clea a looks as possible"*). The Common CRs list is titled **Credit Recs** (Sam, 2026-12-24). **DECIDED (yours to revise):** the order is the Priority List's, then key numbers no open job covers, from set rules with no model call; the arrangement is kept per browser. PPM, Agency Issuers and Training Agencies have no key number yet. Guard `tests/canonical_lists_desk.test.js`; a11y targets `commons-lists-ai` and `commons-lists-arrange`, light and dark.

**LIVE (S872): item 11, the Exhibits tab's Review, is on the Commons list** (#5364, #5372, #5374, #5375). **DECIDED (yours to revise):** a rename on the list never combines two titles; that stays with the Exhibits List until item 12 (S871). Details takes the possible duplicate, the course descriptions and the MAP exhibits; Related titles and Same subject are not carried over, and side by side stays in the Exhibits List's side panel (S872). **NEXT:** open the three PRs as each one before it merges, then item 12 (`docs/session_873_handoff.md`).

**LIVE (#5317, S865; Sam's ask, 2026-12-22, 3:02 PM PT): AI Assist is a filled button at the top of the card.** `.ccol-assist` in `commons_canonical_lists.js`: the `--seal-blue` fill with white words (12.9:1), its edge and focus ring `--seal-blue-text` (5.6:1 on dark), the card's one filled next step. It leads the Details card for any uncurated row (one press opens Curate on the round) and each Curate card. Gating as before: a saving tab needs a sign-in, a read-only tab always shows it; `startAssist`, Copy prompt and the magic-link save guard unchanged. Guard `tests/canonical_lists_assist.test.js` (14), (15); a11y targets `commons-lists-assist` and `-dark` pass.

**LIVE (#5102, S840): the Canonical Lists view** at `#commons/lists` (`commons_canonical_lists.js`, fourteen tabs, one per canonical list, each naming its source), and S842's Subjects tab (#5130 merged; #5131 closed without a merge): verbatim in [`roadmap_archive_10`](../../roadmap_archive_10.md), *Moved from lanes/commons.md (S865 checkpoint)*. **NEXT:** the drafted descriptions, PLOs and skills for the other thirteen tabs; then the next list Sam picks.

**LIVE (S826, S827): the approved table header across the Commons** (centered, the light blue band, three presses a column): verbatim in [`roadmap_archive_10`](../../roadmap_archive_10.md), *Moved from lanes/commons.md (S865 checkpoint)*. **NEXT:** the funding table (`cpl_funding.js`, high risk, waits on COBIx's verdict).

**LIVE (#4949, S823): the Interconnectivity card:** verbatim in [`roadmap_archive_10`](../../roadmap_archive_10.md), *Moved from lanes/commons.md (S865 checkpoint)*. **NEXT** stands there: item 2 (the CurrIQunet census reader on the public report URL; Victor Valley, Napa Valley and Copper Mountain outlines; the Ohlone capture); item 3 HELD until the COMIS fetch retries a timed-out download.

**IN FLIGHT (S823): the Credentials card's four rulings** (#4950, #4953, #4955, #4956; branch `claude/credentials-card-rulings-s823`): verbatim in [`roadmap_archive_10`](../../roadmap_archive_10.md), *Moved from lanes/commons.md (S865 checkpoint)*. **NEXT:** receive the card worker, verify, open its PR.

**LIVE (#4923, S819): Disciplines to confirm:** verbatim in [`roadmap_archive_10`](../../roadmap_archive_10.md), *Moved from lanes/commons.md (S865 checkpoint)*. **NEXT** stands there: the daily audit's scores and count; COBI files KIN to KINE, ART to ARTS, CHICANO to ETHN.

**LIVE (#4937, S821, S822): the Priority List in Commons order of operations** (stages, gates and ranking, Sam's approval of 2026-12-16): verbatim in [`roadmap_archive_10`](../../roadmap_archive_10.md), *Moved from lanes/commons.md (S865 checkpoint)*. The 130 held misfiled courses are its `misfile` job (#5308; state in [`common-subjects-reference`](common-subjects-reference.md)).

**RULE (Sam, 2026-12-16; #4935): a hunt row is added or folded, never rewritten;** `kb/hunt_rows.py` is the writer and `tests/hunt_rows_no_rewrite_test.py` the guard: verbatim in [`roadmap_archive_10`](../../roadmap_archive_10.md), *Moved from lanes/commons.md (S865 checkpoint)*.

**Moved (S774):** S769's Collect-keeps-its-cards paragraph (#4126; `r-sbbar-views-sam-2026-12-03`, guard `tests/commons_collect_view.test.js`), "Sam acted on this" from durable records (#4123, #4124) and S771's Butte outlines and misfiled SBCC rows (#4141): verbatim in [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/commons.md (S774 checkpoint)*. **NEXT (Butte):** the report-ID probe and objectives load through `kb/course_outline_index/.run` (the sandbox cannot reach butte.curriqunet.com).

**Pointer lines moved (S812, second checkpoint):** S763 and S764's, S812's first move, S779 to S785's loads, *Records with no open NEXT*, and S764's and S776's moved pointers, none with an open NEXT: verbatim in [`roadmap_archive_10`](../../roadmap_archive_10.md), *Moved from lanes/commons.md (S812 second checkpoint), pointer lines*.

**Moved (S821 checkpoint):** the dash paragraph (#4569, #4832, #4837, #4838), the #4834 rank-and-ratchet paragraph (with #4839, merged `9f0d0279`) and the S809/S811 public-names paragraph, verbatim in [`roadmap_archive_10`](../../roadmap_archive_10.md), *Moved from lanes/commons.md (S821 checkpoint)*. Their NEXTs stand there: the cards on Pages in Light and Dark, `pinned.ready_not_pinned` in the readiness file, the first rebuild's `--scrub` notices.

**Pointer lines moved (S821 checkpoint):** S811's blank descriptions, S776's College Data Collection fold, S766's runner fix and Mt. San Antonio, and S723 to S730's Commons top, verbatim in [`roadmap_archive_10`](../../roadmap_archive_10.md), *Moved from lanes/commons.md (S821 checkpoint), pointer lines*, each with its NEXT (the 164 public outlines, the Mt. San Antonio SLOs and programs of study, the nightly auto combining).

**Moved (S822 checkpoint):** #4920's course-card rescore (85 or higher 9,204 on main; the rendered card and `npm run a11y` not verified), the Path to 2030 chart ruling and the split catalog headline ruling, verbatim in [`roadmap_archive_10`](../../roadmap_archive_10.md), *Moved from lanes/commons.md (S822 checkpoint)*.

**Pointer lines moved (S822 checkpoint):** COR still needed (#3981), the course-key fold (S761) and the restricted tables and data-dashboard NEXT (S660, S661), verbatim in [`roadmap_archive_10`](../../roadmap_archive_10.md), *Moved from lanes/commons.md (S822 checkpoint), pointer lines*.

**NEXT (stage 2, named, not started; COBIx's docs-coherence note):** eight items (`collection_rules.md` the one home of the rules, `holds_registry.json`, the memory load, the dependency map's cron read, area hunt readers, the refusal and round-trip tests, audit fixes 2(c) to 2(g), the quiet-blocker seed rows), verbatim in [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/commons.md (S769 checkpoint), stage 2*.

**LIVE (#3554, `5a7a6f24`; #3533, Sam's go Nov 19): the CPL Commons front page:** verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S763 checkpoint)*. **NEXT:** the open data questions
on the ask (the 6-college status file against 0 blocked, the kinesiology rulings, the readable-course count, a COCI-only
recount); the generators' `#commons/data` links to `#collect`. Guard `tests/commons_front.test.js`. **DECIDED** `d-commons-front-page-routes-3554`, `d-commons-front-card-layout-3554`.

**LIVE (PR "Commons page clarity", Sam's eleven asks of 2026-11-21):** verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S755 checkpoint)*. **NEXT:** a per-college credential count for the CDC card's third line; the readable-course count so SLOs and objectives join the collection date; `commons_handover_summary()` carrying the term our reader names.

**LIVE: Needs you, one path per item, a way back, live saves (#3570 `c2ef4ce1`, S687):** the paragraph as it stood, [`docs/roadmap_archive.md`](../../roadmap_archive.md), *Moved from lanes/commons.md (plain session, 2026-11-20)*. Guard `tests/commons_needs_you.test.js`. **DECIDED** `d-commons-needs-you-ranking-s687`.

**LIVE: hand it over in place, slice 1 (S692, #3608; S693):** the paragraph and its eight-item NEXT, verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S755 checkpoint)*; the pickup: [`reference-commons-hand-over`](../../kb-notes/reference-commons-hand-over.md). **NEXT (1):** find why `handover-try-link` answered 503 to Sam's three presses (read the function's log after the next press, then set or renew `HANDOVER_DISPATCH_TOKEN`).

**RULED (Sam, 2026-11-20): *no longer offered* and hand it over in place:** the paragraph as it stood, [`docs/roadmap_archive.md`](../../roadmap_archive.md), *Moved from lanes/commons.md (S700 checkpoint)*. `r-no-longer-offered-sam-2026-11-20` (nothing is set aside until the term reports and the catalog check exist), `r-hand-over-in-place-sam-2026-11-20`; **DECIDED** `d-college-opens-cdc-panel-2026-11-20`.

**LIVE: Needs an M-ID, the one gap pile, the Closest M-ID column and Assign from the panel (S693, S694):** verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S758 checkpoint)*, with its guards, rulings and three NEXT items.

**LIVE (#3893, S736; S746): the lightning round, `#commons/subjects/rapid`:** the paragraph as it stood, verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S755 checkpoint)*. **NEXT:** a session-start read of `procedure_note` rows with act true.

**LIVE (#3921, S745): Connections, the outside tools:** the paragraph as it stood, its RULED rows and sketch links named, verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S755 checkpoint)*. **NEXT:** the CVC sketch once Sam sends his saved search; send the three request drafts (vault note of 2026-11-27) on Sam's word; then a partner chip on the live cards.

**BUILT (S879, 2026-12-25): the nightly click-through walks College Collections** (`scripts/commons_clickthrough.js`, `.json`; it had waited for the old front page's sidebar, gone since #5496). It presses every key number and AI Assist link from a clean visit and checks that each opens what it names, on the first screen, with the count its written rule says. It found that a pressed number left its list far below the screen: the press now lands on the list's heading (`onScreen`, `goes` in `commons_canonical_lists.js`). **NEXT:** 14 of the 27 numbers open their whole list because it has no filter for them (the rules that say *the whole list opens*); Sam's rule is that a figure opens what it counts (Nov 5), so each gets a filter on its list, then its rule reads `same`. The old walk's record: [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S755 checkpoint)*.

**LIVE (#3998 to #4042, S757 to S760): the College Collections ETA in one unit and Sam's Phase 1 Dates widget:** verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S761 checkpoint)*. **Still open for Sam:** the pace rule for a `counting_change` day (*"hold for new instructions"*); the row-name buttons at 15px (`q-phase1-row-height-target-size-s757d`); *Soonest* dates later than *Latest*.

**LIVE: the person-confirmed cleanup (#4016, #4017, #4018, S758; Sam's 6:45 AM PT ruling: no person-confirmed count shown or briefed as success):** the paragraph verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S759 checkpoint)*. A confirm raises the bar to at least `CONFIRM_BAR` 90 (a session pick, open for Sam). **NEXT:** `commons_list.js` still reads pair[1]; `college_briefing.js` and `map_team_queue.js` still say *not yet confirmed*.

**LIVE (#4063, #4064, S762): what Sam ruled shows, and every card reads done of total:** the paragraph and its six NEXT items, verbatim in [`roadmap_archive_9`](../../roadmap_archive_9.md), *Moved from lanes/commons.md (S779 checkpoint), the #4063 paragraph*; they stand there.

**NEXT, course outlines (S759):** its five items and holds (Mt. San Antonio's extract arrived, above; North Orange is Sam's), verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S763 checkpoint)*. The Default environment allows `portalapi-laccd.elumenapp.com` and eLumen's `bakersfield`, `portalapi-bakersfield`, `api-prod`.

**NEXT, Commons Clarity** (`r-clarity-recs-after-remint-sam-2026-11-28`; item 1 done in #3976): verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S758 checkpoint)*; items (2) to (4) stand there.

**LIVE, standing in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S758 checkpoint)*, each with its NEXT:** the pile mint (`LSKL M9004`, S694 #3621, S695 #3626; four NEXT items), Subjects by confidence (#3620 to #3771; NEXT (1), derived titles as their own column), and every Commons card but Plan taking the Subjects card's design (#3743, #3748, S719).

**LIVE (S711, S712): outlines to find by hand,** `#collect/slos` (`d-outline-hunt-ranking-s711`): verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S758 checkpoint)*. **NEXT:** load each outline Sam hands over, rerun the compare and the list.

**Older records, all standing** (S417 to S683): the pointer line and its DECIDED rows, verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S746 checkpoint)*. **NEXT:** on the deployed tab, check that a college's `course_outcomes` rows carry its college name; Subjects' 93 stray codes stay with the curator.

**S680 (2026-11-18), discontinued programs and the Spend line (#3491, #3503):** the paragraph as it stood, [`docs/roadmap_archive.md`](../../roadmap_archive.md), *Moved from lanes/commons.md (S694 start)*. **RULE (since #4047):** a PR never commits `commons_data.json` or its sidecars; main builds them. **NEXT:** Sam's billing paste after Nov 15; `tests/course_outcomes_objectives_standing_test.py` in `course-outcomes-load.yml` before its load step.

**NEXT (older):** the ASE slice's public copy and the credential bodies after it; the path mock's items (Teach a rule on every reference, the Course auditor's confidence count, the `--cmn` tokens): verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S763 checkpoint)*.

**LIVE: rules G and M last in the confidence scorer, and their apply (S683, #3513; #3529, S688):** verbatim in [`roadmap_archive_8`](../../roadmap_archive_8.md), *Moved from lanes/commons.md (S755 checkpoint)*. **NEXT:** rule G's `--fill-members` dry run, then the apply with `--expect` its own count, committing `kb/coci_minted_courses.json` with the receipt.