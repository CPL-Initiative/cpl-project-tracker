---
title: "NC / Learning Partners — lane state"
created: 2026-08-28
updated: 2026-12-22
tags: [reference, roadmap-lane]
kb-status: internal
obsidian-folder: cpl-project-tracker/reference/lanes
related:
  - "[[CLAUDE]]"
---

# NC / Learning Partners

> **Relocated verbatim from `CLAUDE.md` §11 on 2026-08-28** (Session 206, the
> consolidation). This is **always-current lane state, not an archive** —
> update it at every checkpoint that moves this lane, exactly as you used to
> update the §11 cell. `CLAUDE.md` keeps the one-line pointer; the detail is
> here.

**What this lane is:** Noncredit + not-for-credit + adult-school + ROP + HS-Cx + apprenticeship CPL — the thinking doc, the six modes, and the COBI register tab.

## Status

**The CAEP workbook arrived (S860, 2026-12-21, from Sam).** It is in the private vault beside the page's source, with a
build that files all 5,332 records with who teaches each, a match flag and a confidence. **The Commons list is built (S861):**
*Learning partner offerings (CAEP)*, `#commons/lists/offerings`, read-only, from `kb/caep_offerings.json`. The 2,049 online
catalog listings start hidden with a filter that shows them (Sam, 2026-12-21: *"1 y"*). A new export: the vault's
`build_offerings.py` and `build_descriptions.py`, then `kb/_build_caep_offerings.py`. **RULED (Sam, 2026-12-22):** publish all
5,332 records with their descriptions and any office inbox; leave out employee names, their contacts and phone numbers.

✅ **Thinking doc + tab + write layer DONE** (SkyPartner, #981–#989). **Next by value÷effort:** ① populate the 4 standalone NC institutions in MAP (at ZERO); ② EMS Corps landing page + 500-alumni outreach (28 colleges already articulated); ③ work the 49 dormant statewide exhibits; ④ the mirroring playbook; ⑤ the 26-college dental list. **6 "Needs Input" items open in-tab** — biggest is HS-articulation scale. ⭐ **Pre-apprenticeship CPL now has a named mechanism set (Sam, 2026-08-10)**: noncredit coursework · industry certifications · **clearing admission requirements for the apprenticeship itself** (the one nobody names — it speeds *entry*, not just completion). Sharpens this row: noncredit coursework is a *named source* of pre-apprenticeship CPL and the four standalone NC institutions are still at ZERO. `reference-cpl-at-the-pre-apprenticeship-stage`. **The funding metric is un-parked (Sam, 2026-10-22):** the noncredit share of each award keeps its FTES sizing and releases on outcomes a noncredit program can meet without the origination feed (a noncredit CPL coordinator and strike team; exhibits built or adopted for the program’s own courses; students awarded credit through them). The feasibility measurement of his 5% rule and the five calls sit with the [implementation-funding lane](implementation-funding.md) and Open Asks Sheet 113; this lane’s thinking doc §11 ladder (NC-1 standing articulations, NC-2 credit awarded through them) is the order the proposal keeps. The tagging convention that makes the measure countable is this lane’s to write: an exhibit whose training agency names the noncredit program (today 67 of 2,446 unified titles name a high school, ROP or adult school as trainer; none names a college noncredit program).

✅ **Adult Education CPL Starting Points is live (S735 SkyAlvord, 2026-11-25, for Sam's meeting with the CDE Adult
Education Office and LWDA).** The page reads the CAEP noncredit inventory (5,332 records; 1,733 programs adult schools
deliver themselves) against MAP: Adopt now (one row per credential and region: Get credit at, Could adopt, the exhibit
to adopt; 441 pairings), Browse by credential, Adopt from one college, Build first (with Credential Catalog records),
Join the Commons, Ask partners, Read the method; filters for region, SOC major group, training site and what the program
prepares for (a certification or license: 667 programs at 140 schools), and a keyword search. The sidebar draws MAP's
exhibit card from its public collaborative-exhibits API, a Send a student link to each college's MAP landing page,
Request Quick Adopt, and the Catalog's Statewide recommendation and CPL-AI course match badges. 1,118 of 1,733 adult
school programs matched. Private original https://claude.ai/artifact/8WrsvrvViQtxJWPfeVzdfP; public copy
`library/adult-ed-cpl-starting-points/` (#3861, #3864, #3868, #3970 merged); source in CPLBrain
`04-projects/cpl-initiative/20261125_Adult_Ed_CPL_Starting_Points/` (samueltlee/CPLBrain#870 and #884, drafts; #884
stacks on #870).
- **DECIDED (S735):** a program joins a credential by its own name or its stated credential, never by its CIP title; a
  Quick Adopt exhibit must credit the credential itself (22 exhibits dropped, each with its reason); *could adopt*
  reads `statewide_prescriptive.js` (the held M-ID list), never the CER's `potential_colleges` (478 pairs to 261);
  every college name goes through `kb/college_short_names.json` (fixes *CaÃ±ada*, and its region resolves).
- **RULED (Sam, 2026-11-25):** *"Get Credit instead of Give credit ... because you might send your alvord student to
  Pierce to get credit"*; *"format like the credential catalog style, which is the style we use for most public tools
  like this"*.
- **Found (S735):** MAP's sandbox org CA MAP INITIATIVE COLLEGE (slug `CAMAP`) shows on two public exhibits
  (MAPICI-CRES1-1-001, MAPICI-DRES-1-001); Sam is telling Pedro. The page should drop it once MAP does.
- **Thin rows:** CNA, pharmacy technician and CDL each have only 1 to 3 colleges that could adopt.
- **Noncredit and ROPs added (S753 SkyAuk, 2026-11-29; Kathy's ask through Sam; #3970 merged `d6e66e33`).** The
  inventory's 422 college noncredit rows matched to a credential (419 programs at 81 colleges) are full program rows
  beside the adult schools; each row carries who teaches it (`ae`, `rop`, `nc`, field 15) and a "Pick who teaches it"
  filter reads it. A noncredit program's sidebar names its own college's credit: 64 sit at a college that already gives
  credit for the credential, 36 at one that could adopt. The CPL chip with the MAP pointer (CPL Pathways' `cplControl`)
  follows the credential title, is sized in em, opens the colleges that give credit, shows wherever credit exists and
  falls back to the statewide list when the row's region has none. Preview:
  https://claude.ai/artifact/9W1XV1DR3ZbF53XTnUW6Fj. The library check (run 46212552579) passed with 0 findings at
  01:45Z 2026-11-29.
- **68 credentials (S753).** Combined families split by named credential, each with a "not named" row: CompTIA into
  A+, Network+, Security+ and Tech+; OSHA 10 and OSHA 30; food protection manager and food handler card; water and
  wastewater operator; AWS and LA City welding. ASE and Microsoft Office stay whole.
- **RULED (Sam, 2026-11-29, comments on the preview):** the labels read *"1,733 adult school programs"*, *"1,550
  noncredit programs"*, *"64 noncredit programs with CPL"* and *"27 credentials with CPL at colleges"*; the tabs are in
  regular weight.
- **DECIDED (S753):** the published copy is the page's source; the S735 58-credential build never reached the vault,
  so CPLBrain's `build_data.py`/`build_page.py` make the 33-credential first version (`add_noncredit.py` and
  `split_families.py` run on the published data; CPLBrain#884). ROP coverage is the 14 ROPs and county offices CAEP inventoried; ROP programs for high
  school students need a second source (CDE CTE and ROP data). The noncredit subject titles
  (`kb/status/noncredit_subject_titles.json`) are keyed by college and course subject code, and the page's noncredit
  rows are programs (the inventory's Record ID carries the COCI program control number), so they join once a
  noncredit program-to-course link is filed; not built.

**The listing waits on Sam's press.** The check passed; Sam sets the public summary and the record title (*Adult Education and
Noncredit CPL Starting Points*) with *Publish to Public Library* on the piece's card, since a session cannot write a
public field; the next `library-publish.yml` run lists it ([library lane](library.md)).

**The noncredit CPL chip, three PRs in order A, B, C, all LIVE (S765, S771, S772)** (Sara's mirror-pair rule, the Courses bot's review for COBIx, Dec 2; the order is Sam's, Dec 3, 1:26 PM PT). **PR A, LIVE (#4143, `ea16216e`, S771; the brief for it: `docs/notes/noncredit-mirror-chip-2026-12-03.md`):** `kb/_build_noncredit_mirror_pairs.py` and `kb/noncredit_mirror_pairs.json`: 3,738 pair rows, 104 colleges, bands 2,354 (90 to 100) / 451 (70 to 89) / 568 (50 to 69) / 365 (under 50); every row loads with a score and flags, `kb/crnc_mirrors.json` stays a confirming source (+8; its pairs with no title match carry as `crnc_only`). **Verified differences from the note (named in #4143):** Mt. SAC EMT 90 / VOC EMT90 scores 100, not the note's 40; Cabrillo ACCT 151A/451A sit under BUSI M1020, not M1019; Cabrillo has 142 rows, 77 at 100 (the note's "all 59 at 100" does not reproduce). 2,805 of the rows are public. **PR B, LIVE (#4148, S772; the page rebuilt in #4153, build `ac531ae34270`):** program-requirements-college.yml step=display, run 47251765331 on main `2636d0fe`, wrote 19,182 of 19,344 statements (162 missing: build statements with no live row, per the run log); the applied record is on main `257e56f8`, and #4156 put the run on `kb/receipts/noncredit_mirror_chip_s765.json` `display_run`. Live check: Cabrillo 40585 and 42431 both hold MAPCBEN-ITAB-1-001 and MAPCBEN-PTAW-1-001 (42431 held neither on Dec 2). `kb/_build_roep_display.py` and `cpl_pathways.js` read the pair table; the chip says "the credit version of this course" (never mirror or twin; a pair under 100 adds "Matched by course title; the college hasn't confirmed this match yet."); Mode of Learning N decides noncredit-sourced, Credit By Exam comes from the official CPL type, NCE is not an exhibit filter; join exhibits by exhibit id as well as credential (adds AP 14A MAPCXN-VI1, AP 32A MAPCXN-CPI, MUS 57B MAPCXN-MPIA; Cabrillo 59 to 62). **PR C, LIVE (#4158, `fa9c394c`, S772; approved by Sam, Dec 2, 2:36 PM PT):** this lane's Adult Ed page (`library/adult-ed-cpl-starting-points/`, built by `kb/_build_adult_ed_noncredit_exam.py` and `scripts/library_page.py`). Each college's noncredit program row lists "Exam credit through the credit version of a course", joined on college and program title (Accounting for Quickbooks: ACCT 463 through ACCT 163, MAPCBEN-Q-1-001); an "All noncredit programs" list per college from COCI's noncredit programs; one hunt row with owner and recheck for Cabrillo's 5 noncredit exhibits with no articulated course (MAPCBEN-PP-1-001, three Creative Careers exhibits, MAPICN-PORI1-1-001). Cabrillo reads 39 of 81.
- **RULED (Sam, Dec 3, 7:17 PM PT):** a noncredit course COCI lists as "Active - Teachout Only" counts toward exam credit, because students still take it; `COURSE_LIVE` stays as built (`d-noncredit-exam-credit-counts-teachout-courses-s772`, verified by Sam).
- **The page's source is in the vault (CPLBrain#906, merged):** `CPLBrain/04-projects/cpl-initiative/20261125_Adult_Ed_CPL_Starting_Points/page.html` (the Library record's `rebuild_from` folder had never been committed); `library_page.py` rebuilds the live page from it, apart from the accessibility line. A page edit goes into `page.html` first (`f-adult-ed-page-source-in-vault-s772`).
- **DECIDED (S772), LIVE as #4159** (merged 2026-12-04; the vault's `page.html` took its wording in CPLBrain#908, S773): COCI noncredit programs with STATUS Approved count too (`PROGRAM_LIVE` = Active, Approved): statewide page rows matched 275 to 311 of 419, programs with exam credit 66 to 70, Cabrillo unchanged at 39 of 81; hunt row `hunt-exhibits-noncredit-page-rows-no-coci-program` for the 4 rows with no COCI program (Bakersfield Security Guard Card, Santa Ana Dental Assisting and ECE Pre-Apprenticeship, De Anza Bookkeeping) (`d-adult-ed-approved-coci-programs-count-s772`, proposed).

- **LIVE (S857, #5244 `800609f5`, #5245 `09027c8b`; Sam's ask of 2026-12-21):** the page's College noncredit block covers every college COCI lists with noncredit programs, not only the 81 matched in CAEP: 2,807 Active and Approved programs at 106 colleges with their mirror-pair exam credit, rebuilt nightly in `cer-procedures.yml`. Detail in the Library lane.

**NEXT:** (1) the listing above, on Sam's press; (2) join the CAEP inventory into the Commons as a
learning partner offerings collection: registered S860 ([`data_sources`](../data_sources.md), *The CAEP noncredit
inventory*); **built S861**, and next it names the partners beside each credential; (3) widen the thin credentials (CNA, pharmacy tech, CDL) where an exhibit could
be built; (4) item ① of the value÷effort list above, the four standalone noncredit institutions at zero in MAP
(S602, COBIx #2891). **Re-measured live S775** (`chatbox_exhibits`, synced 2026-12-04 20:52Z): North Orange Continuing
Education 0, San Diego College of Continuing Education 0, Calbright College Non-Credit 0; Mt. San Antonio College 75,
with no separate noncredit entity in `map_colleges`. Populating them is data entry in MAP, which no session can write,
so it waits on a person; the hunt row `hunt-nc-standalone-institutions-map-zero` asks who enters it (owner Sam, recheck
2026-12-19; `f-standalone-nc-still-zero-2026-12-05-s775`).
