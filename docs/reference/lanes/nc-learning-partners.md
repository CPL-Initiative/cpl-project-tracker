---
title: "NC / Learning Partners — lane state"
created: 2026-08-28
updated: 2026-12-31
tags: [reference, roadmap-lane]
kb-status: internal
obsidian-folder: cpl-project-tracker/reference/lanes
related:
  - "[[CLAUDE]]"
---

# NC / Learning Partners

**This is the one note for this workstream.** Add to it here: change a line that is no longer true, and do not open a new
lessons section elsewhere. **What the lane is:** CPL from noncredit, not-for-credit, adult school, ROP, high school (Cx) and
apprenticeship learning: the thinking doc ([`noncredit_cpl_thinking`](../../noncredit_cpl_thinking.md)), the COBI register tab
(`#nc-learning-partners`), the public Adult Ed page, and the list of what learning partners teach.

**Kept elsewhere:** the noncredit funding share is the [implementation-funding lane](implementation-funding.md)'s; the Adult
Ed page's Library record is the [library lane](library.md)'s. **History, closed:**
[`noncredit_cpl_lessons`](../../noncredit_cpl_lessons.md), and this lane as it stood before the sweep in
[`roadmap_archive_11`](../../roadmap_archive_11.md).

## Status

- **The Adult Ed page follows MAP each night (S881, Dec 30, [#5888](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5888), [#5891](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5891)).** *Get credit at* and the exhibits to adopt had
  been written once, in October. `kb/_build_adult_ed_could_adopt.py` now builds both beside *Could adopt*, from the same file as the
  Exhibits tab and the Credential Catalog, with each credential's status and the noncredit totals. Its first run is in (December 31,
  7:45 AM PT, `cer-procedures.yml` run 52993328892): 255 pairings of a credential with a college became 349, 162 exhibits to adopt
  became 189, and the credentials with no college went from 29 to 27, since OSHA 10 (City College of San Francisco, Copper Mountain,
  Fullerton, Las Positas) and Community health worker (City College of San Francisco) are joined to MAP by name. A college MAP no
  longer lists leaves, and the run prints it; a run that would take away more than one in ten writes nothing.
- **Their credentials and classes are on CPL Pathways (S881, Dec 30).** *"both live"* (Sam, about 1:14 PM PT,
  `r-adult-ed-credentials-and-request-evidence-live-sam-2026-12-30`). The Credentials list says *Also taught in* and filters by *Adult
  ed*, *Noncredit* and *No credit yet* ([#5892](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5892), [#5898](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5898)); a credential's page lists its classes, the region's adult schools first
  ([#5895](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5895)); and a school's name leads a route of its own, to print or send ([#5898](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5898)), which *Degree route* on this page's school and
  program panels opens ([#5900](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5900)). The state of those pages: [`cpl-pathways`](cpl-pathways.md).
- **The plan for this audience (Sam's question of Dec 30, `q-cpl-pathways-first-then-views-for-each-audience-sam-2026-12-30`; answered by
  `r-one-pathway-five-views-sam-2026-12-30`):** one pathway holds everything, and the Adult Ed page becomes the adult ed view of it.
  Students come to these programs from the pathway, and adult schools and noncredit programs each find their place on the route.
- **What the list shows first:** medical assistant (CCMA) is taught toward in 121 adult ed and noncredit programs and home health and
  home care aide in 72, and no college credits either certification.
- ✅ **The register tab** (`kb/nc_learning_partners.json`, `nc_learning_partners.js`): six modes, twelve use cases, nine
  opportunities; the team adds insights in place (`nc_partner_notes`). Ten questions: six wait on input, four to verify.
- ✅ **What learning partners teach is in the Commons:** all 5,332 CAEP records at `#commons/lists/offerings`
  (`kb/caep_offerings.json`), and since #5392 each of the 68 credentials they lead to lists its programs inside Credentials.
  1,746 programs match no credential yet. A new export: the vault's `build_offerings.py` and `build_descriptions.py`, then
  `kb/_build_caep_offerings.py`.
- ✅ **The Adult Ed page is built** (`library/adult-ed-cpl-starting-points/`): where an adult school or noncredit student can
  get credit now, and which college could adopt an exhibit. 1,733 adult school programs, 1,550 noncredit programs, 68
  credentials; its College noncredit block covers 2,807 programs at 106 colleges, rebuilt nightly in `cer-procedures.yml`.
  Sam listed it in the Public Library on 2026-12-09; the automatic check took it off on Dec 21 when the page changed, and a
  fault kept it off after it passed. #5395 fixes that and lists it again on the next run after merge.
- ✅ **The noncredit chip is live:** *"the credit version of this course"*, from 3,738 course pairs at 104 colleges
  (`kb/_build_noncredit_mirror_pairs.py`, `kb/noncredit_mirror_pairs.json`). A pair scored under 100 says the college has not
  confirmed it.
- ⛔ **Three standalone noncredit institutions still have no exhibits in MAP** (live read, 2026-12-24): North Orange Continuing
  Education, San Diego College of Continuing Education and Calbright. Mt. San Antonio has 75, with no separate noncredit entry.

## Rulings in force

- **Words:** *Learning Partners*, never "feeder", outside the team. In the register, answering a question revises it and never
  closes it.
- **CAEP records (Sam, 2026-12-22):** publish all 5,332 with descriptions and any office inbox; leave out employee names,
  their contacts and phone numbers. The 2,049 online catalog listings start hidden behind a filter.
- **The Adult Ed page (Sam):** say *Get credit*, never *Give credit* (*"because you might send your alvord student to Pierce
  to get credit"*); the Credential Catalog's look; labels read *"1,733 adult school programs"*, *"1,550 noncredit
  programs"*, *"64 noncredit programs with CPL"*, *"27 credentials with CPL at colleges"*.
- **A course COCI lists as "Active - Teachout Only" counts** toward exam credit (Sam, 2026-12-03). COCI programs marked
  Approved count beside Active ones (S772, Sam's to revise).
- **The chip never says mirror or twin.** Mode of Learning N decides noncredit-sourced; Credit By Exam comes from the
  official CPL type.

## How it works

- **A page edit goes into the vault first:** `CPLBrain/04-projects/cpl-initiative/20261125_Adult_Ed_CPL_Starting_Points/page.html`,
  then `scripts/library_page.py`; the noncredit block is `kb/_build_adult_ed_noncredit_exam.py`. **The vault's copy is behind:** the
  sentence in *Read the method* on nightly reads ([#5888](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5888)) and *Degree route* ([#5900](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5900)) are in the tracker's page
  alone. Copy both into `page.html` before the next `library_page.py` run, or that run takes them away.
- **The page's 68 credentials have names of their own.** CPL Pathways ties them to the Catalog's: 56 open one credential, 9 a list, and
  3 name no certification (IT support, Welding, Food safety).
- **The convention that lets a noncredit exhibit be counted:** its training agency names the noncredit program. When last
  measured (October), 67 of 2,446 titles named a high school, ROP or adult school, and none named a college noncredit program.

## What we learned

- **The first question for any partner: does the program end in a license or a third-party certification?** Yes: one decision
  covers everyone who holds it. No: it is a portfolio, one student at a time.
- **The cost of CPL is the assessment, not the credit.** Cheapest first: assessed during instruction, once per credential,
  once per cohort, once per student (which has to be subsidized).
- **Noncredit CPL goes unrecorded because of funding, not curriculum:** a waived noncredit course earns no apportionment.
- **Join a program by its own name or its stated credential, never its CIP title.** A field joins dozens of credentials.
- **An exhibit offered for Quick Adopt must credit the credential itself,** and *could adopt* reads the held M-ID list
  (`statewide_prescriptive.js`), never a CER's `potential_colleges`.
- **The top of a sorted list is not an audit.** It once hid 48 high schools, an ROP and an adult school already in MAP.
- **Pre-apprenticeship CPL** comes from noncredit courses, industry certifications, and clearing the apprenticeship's own
  admission requirements, the one nobody names.

## Next

- **LIVE: the Adult Ed page in harmony** (#6006; its blue masthead and *gives CPL*: [#6037](https://github.com/CPL-Initiative/cpl-project-tracker/pull/6037);
  `r-pathways-first-then-catalog-and-adult-ed-in-harmony-sam-2026-12-31`): the search level with the filters, *Ask Sierra* on a line that
  also filters the list, *Resource Links*, *CPL* in place of a vague *credit*, and links to CPL Pathways: 65 of its 68 credentials, all 175
  adult schools and 83 of its 106 noncredit colleges have a page there. Sources and dates stand in one closed fold.
- **After it:** the vault's copy of the page (`04-projects/cpl-initiative/20261125_Adult_Ed_CPL_Starting_Points/page.html`); COBI's blue
  masthead with no logo (`r-public-pages-take-cobis-blue-masthead-sam-2026-12-31`); *gives CPL* where it says *awards CPL*; its new title on
  CPL Pathways' bar and COBI's sidebar link; and one Catalog link, *Certified Medical Administrative Assistant*, that opens another issuer's
  record. A rebuild keeps its descriptions since #5979.
- **A session:** *Closest credit* where no college credits a certification, then a page for each school on CPL Pathways, both designed in
  [`cpl-pathways`](cpl-pathways.md), *Next*, 3 and 4. The Adult Ed page's school panel links there first; retiring the page is Sam's to
  say.
- **For the team to ask Modesto Junior College:** which certification do its exhibits for MDAST 322, 323, 325 and 326 accept? Their
  titles say *Industry Certification* and name only the course.
- **A session:** read the Adult Ed page back on the Public Library after #5395 merges.
- **Sam:** the page's title, if *Adult Education and Noncredit CPL Starting Points* is still wanted; who enters exhibits in MAP for the three institutions (hunt row
  `hunt-nc-standalone-institutions-map-zero`, whose recheck date of 2026-12-19 has passed); the six questions in the tab.
  On the first, Sam (2026-12-24): almost all colleges have high school articulation for CTE courses; the counts are still needed.
- **A person's match:** partner credential names broader than the catalog's stand as their own rows in Credentials; some may
  repeat an entry under another name.
- **A session:** more exhibits for the thin credentials (CNA, pharmacy technician, CDL); the mirroring playbook; the EMS
  Corps landing page (28 colleges already articulated); the 49 dormant statewide exhibits and the 26-college dental list,
  both counted in August, so count again first.
- **Later:** ROP programs for high school students need a second source (CDE); a noncredit program-to-course link.
