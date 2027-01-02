---
title: "My College (college action page) / MAP-team queue — lane state"
created: 2026-08-28
updated: 2027-01-01
tags: [reference, roadmap-lane]
kb-status: internal
obsidian-folder: cpl-project-tracker/reference/lanes
related:
  - "[[CLAUDE]]"
---

# My College (college action page) / MAP-team queue

**LIVE (#4968, S825, Dec 17; asked in session):** every adopt-now (P1) and check-the-fit (P3) occupation of a college
carries the same Request Adopt as CPL Pathways (`adopt_panel.js`). Since S881 it is in the occupation's panel on the
college's page; guarded by `tests/cpl_pathways_occupations.test.js`.

> **Relocated verbatim from `CLAUDE.md` §11 on 2026-08-28** (Session 206, the
> consolidation). This is **always-current lane state, not an archive** —
> update it at every checkpoint that moves this lane, exactly as you used to
> update the §11 cell. `CLAUDE.md` keeps the one-line pointer; the detail is
> here.

**What this lane is:** One page (not 123) where a college picks itself and gets its stats, its opportunities against the goals, and concrete to-dos — plus the same engine pointed INWARD at the MAP team's own backlog.

## Status

**BUILT, IN TWO PARTS (Sam, January 1, 2027, 12:48 PM PT, on the session's plan: *"lets go with your recs"*; `r-my-college-becomes-the-staff-homepage-sam-2027-01-01`): a college's page in CPL Pathways is its staff's homepage, and the *My College* tab is gone.** My College *"was originally intended to serve as a homepage for college staff to work on cpl"*, he wrote at 12:34, and he asked to *"simplify and bring up to current standards and procedures and think about how to integrate with our other tools"*. The College view of a college's page runs in this order:

1. **Next steps:** three to five, one button each, each computed from what the page reads and left out where it does not fit. A credential named here leaves the list below it.
2. **Credentials to adopt first,** which takes in the lists that repeat it.
3. **Programs with CPL to adopt.**
4. **Records to review,** with the catalog check.
5. **Progress:** the benchmarks, the students, and the credit given or waiting.
6. **Funding:** one line with the public link.
7. **MAP roles,** filled and open.

*Create My College CPL Plan*, *Download CPL Extract* and *Briefing* share one row at the top, and the 15 resources go to *Resource Links*. One Sierra answers on the page, from the bar in its header ([`cpl-pathways`](cpl-pathways.md)). **No stars, star targets or *one of N colleges*:** the star system is the team's draft ([`map-custom-reports`](map-custom-reports.md), *On hold*). A student's and a partner's view of a college stay as they are.

**Part 1 ([#6200](https://github.com/CPL-Initiative/cpl-project-tracker/pull/6200), January 1) put the cards on the page (`cpl_pathways_mine.js`). Part 2 took the tab away (S881):**

- The fold, its second Sierra and the repeated lists left. `college_briefing.js` keeps what other pages read from it: a college's facts, its funding block, its expenditure reports and the printer.
- *By occupation (N)* opens the college's occupations as a list (`#cpl-pathways/college/<name>/occupations`, `cpl_pathways_occupations.js`), and *By CPL type* its credentials list at the first type it has a credential of, with the other types beside it. Both stand beside the heading of *Credentials to adopt first*, after its two buttons, on the college's side only.
- *Briefing* downloads a Word file that reads the page's own cards and panels (`cpl_pathways_briefing.js`), so it prints no figure the page does not show.
- `#college-briefing`, with or without a college, and the old district, region and statewide addresses forward (`commons_addresses.js`). *Create Handout* and Sierra Training's *Try it in: My College* open the college's page.
- The address `#cpl-pathways/college/<name>/mine` opens a college's page as its own staff read it.
- **No place on the new page:** the Strong Workforce region roll-up (the district roll-up is the college analysis table's District filter) and the count of students under each CPL type.
- Guards: `tests/college_briefing.test.js`, `tests/cpl_pathways_{mine,occupations,briefing,college}.test.js`, `tests/old_addresses_land.test.js`, `tests/college_spelled_another_way.test.js`.

**LIVE ([#6193](https://github.com/CPL-Initiative/cpl-project-tracker/pull/6193), January 1): the funding section holds one link,** to the public funding page at the college's row. Sam: *"just the link that leads to the public funding view is enough."* The expenditure reports stay on COBI's Implementation Funding. Guards: `tests/cpl_pathways_mine.test.js` (the link), `tests/cpl_funding_reports_college_half.test.js` (the reports, for a signed-in person MAP lists). The request the old button left for that tab (`CPL_FUNDING_REPORTS_INTENT`) went with part 2.

**CPL Pathways has a lane of its own since December 30, 2026:** [`cpl-pathways`](cpl-pathways.md). Its paragraphs as they stood here: [`cpl_pathways_lessons`](../../cpl_pathways_lessons.md), *Moved from the My College lane*. This lane keeps the college action page's history, the MAP team's queue and the opportunity analysis.

**No page says a person confirmed a record (Sky 881, December 30; [#5894](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5894), `r-no-confirmed-programs-confidence-score-sam-2026-12-30`).** Sam: *"we moved away from defining confirmed programs as human curated and somehow confirmed. Now we are using a confidence score and multiple measures."* My College's drafts for review and the MAP team's queue name a program without *checked record*. The short rows they read hold no score, so nothing took the words' place; an open record on Program Requirements shows *Confidence* first. A reviewer's reading still counts as one measure of it. Guard: `tests/no_confirmed_by_a_person.test.js`. **Left from it:** 17 hunt rows (`hunt-programs-<college>-held-below-80-s819`) and the flag `probable_rename_verify` in `kb/_program_confidence_bar.py` still wait on *a person*; one comment in `a11y.config.js` says it too; and Sierra's line on these records (`index.ts` 3881) was left as it is, since a change there needs a deploy, which asks Sam.

✅ **The MAP Team Queue's exhibits with no credit recommendation, statewide (Sam, 2026-11-22, #3695; `d-exhibits-no-cr-statewide-s708`).** Item `exhibits-no-cr` lists the colleges, most first, from `no_cr` in `kb/exhibits_review.json`, which every rebuild writes: one row per MAP id, with MAP's owner college. Read December 28: 72 ids among 3,365 exhibits; 67 name an owner, at 18 colleges, and five name none (the 2026-10-26 read). Guards: `tests/exhibits_review_build_test.py`, `tests/map_team_queue.test.js`. **NEXT:** `kb/_verify_map_exhibit_links.py --recheck` for those five.

**The tab as it was until S881, with the invariants its readers still hold (verified by Sam in a browser, 2026-08-25).** The tab opened on a CHOICE and always asked (Sky167 #1232–#1234; SkyAsk #1274; SkyVouch #1276; SkyScope #1291; Sky190 #1325). ⭐ **THE HOST OWNS THE QUESTIONS, THE ANCHOR *AND* THE THREAD**. **The invariant is a COMPARISON — *what is SENT is never more than what is SHOWN*.** ⚠️ A stale thread SOURCES the answer, it does not tint it. ⚠️ A group scope must not pass `null` (that restores PUBLIC starters). ⚠️ Clearing a transcript is NOT `logEl.innerHTML=''` — the starter chips live inside the log. **Standing invariants:** `buildQueue()` is **pure**; **measure at load, never carry a list** (a failed read is `unknown`, never 0); ⚠️ **NEVER re-derive an allocation — call `_alloc()`** (Mt. SAC = **$522,239**) and `_prios(name, slot)`; ⭐ join BOTH sides through `cplCollegeShort()`; ⭐ a ROLL-UP sums UNSUPPRESSED rows only; ⭐ the briefing is a **docx that READS THE RENDERED DOM**; ⚠️ `askSierra()` must OPEN the section first; ⚠️ `prefill()` stays send-free; ⚠️ an ABSENT measurement must never render as an ACHIEVEMENT; ⚠️ `map_credential_student_rollup` is a **MATVIEW**; ⚠️ **per-college figures come from `map_college_credit_summary`, NEVER from a profile** — `chatbox_college_profiles.credit_distribution` had no writer and is deleted. ⚠️ **TWO OF FIVE SCOPES SHIP DISABLED WITH THEIR REASON** (SWP and ASCCC regions exist nowhere here; `college_geo.region` is a THIRD scheme). **HELD BY SAM:** MAP deep links, the `?college=` RLS decision, the MIS side-by-side. ⭐ **OPEN TO THE PUBLIC 2026-09-17 (Sam's ruling), AND NOTHING WAS UN-GATED** (#1598 data, #1599 client). The Admin tab's *Seen by* governs the MENU; the PAGE was gated by `if (!signedIn())` in BOTH `render()` and `activate()`, which is why setting the audience to Everyone changed nothing a reader could see. `sources()` now points a credential-less reader at four `_pub` mirrors and a phrase holder at the bases; every base keeps its RLS and is never written. ⚠️ **Three of the four could never be un-gated:** `map_college_cr_unit` has 145,554 rows describing ONE student at a named college, course and credit recommendation; `map_college_credit_summary` publishes exact sub-k headcounts; `map_college_contacts` is a statewide executive directory with emails. Suppression moved to BUILD time in `kb/_publish_college_briefing.py` (the one implementation) — render-time suppression is what the ADR calls decoration. ⚠️ **A REMAINDER ROW IS NOT A DATA GAP** — ungrouped it reads as *Not categorized* / *(no recommendation named in MAP)*, so it is split out and rendered as its own withheld line with its units still IN the total; group shares are of the FULL total and deliberately do not sum to 1. ⚠️ **A ROLE THE READER MAY NOT SEE IS NOT AN EMPTY ROLE** — `contactRoster` returns three lists now, or the page tells a college its VP is missing when we did not ask. Refresh: dispatch `college-briefing-publish.yml`.

**Moved:** the S370 UI-pass and S385 program-record-items lines ([`roadmap_archive_9`](../../roadmap_archive_9.md), *S784 checkpoint*); *Five changes to CPL Pathways* (S667), *Drafts for the college, for review* (S336) and one more paragraph ([`roadmap_archive_10`](../../roadmap_archive_10.md), *S816 full checkpoint*, *S825 checkpoint*); My College's fold, its two figures with two names, and #3412 ([`roadmap_archive_12`](../../roadmap_archive_12.md), *S880, seventh checkpoint*); the mock's ruling in full (*S880, eighth checkpoint*). **Open from #3412:** check that catalog records carry every could-adopt credential.

✅ **The CPL opportunity analysis, for any college (Ashley and Sam, 2026-10-20; #2295).** *View CPL Visual* opens `library/cpl-opportunity/?college=<name>`; *Download CPL Extract* builds Ashley's workbook in the browser (`college_cpl_workbook.js`, read-only; identity from `unified_courses_members.js`, never `coci_lookup_data.js`'s identity column). AP and IB are out, CLEP stays. *Could Adopt* opens MAP searched for the exhibit ID, only for IDs MAP lists (`kb/_verify_map_exhibit_links.py`), with one chip per college that built one (`map_links.js`, shared with CPL Pathways, My College, CER and Sierra). Guards: `tests/college_cpl_workbook.test.js`, `tests/map_links.test.js`, `tests/sierra_map_links.test.js`. The twelve colleges run, how catalog codes are read, what MAP's page accepts and the five sheet answers: [`roadmap_archive_12`](../../roadmap_archive_12.md), *S880 checkpoint*. **NEXT:** a nightly snapshot of each college's landing page read by the visual (MAP's landing pages carry military articulations its export lacks); rebuild Santiago Canyon and Sierra once their catalogs are read; Ashley's ARC welding, OSHA and EMT question; schedule the MAP link check; Malone's tab parameter in `mapLink()` when it lands.

✅ **The combined tab is CPL Pathways (Sam, Open Asks Sheet 111 card 1, 2026-10-21).** My College left the menu at S448 and the site at S881; its addresses forward, and Sierra Training's *Try it in: My College* leaves the question in the bar of the college's page, unsent.

**NEXT, My College:** (1) Sam's look at the new page signed out, the check the sweep cannot make; (2) the region lists, when he finds them; (3) the funding tab's own words that still say *My College* (its Refresh note, the Refresh button's title, two passages of its text editor and `howToOpen`'s `mycollege` surface), in a pull request of their own because `cpl_funding.js` is high risk; (4) `cpl_chat.js`'s docked box (`mountInto`, `setScope`, `setSuggestions`), which no page calls now. Story: [`docs/college_action_page_lessons.md`](../../college_action_page_lessons.md); durable [`a-second-copy-of-a-fact-is-a-stale-copy-waiting`](../../kb-notes/methodology-a-second-copy-of-a-fact-is-a-stale-copy-waiting.md).
