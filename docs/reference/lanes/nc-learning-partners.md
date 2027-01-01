---
title: "NC / Learning Partners — lane state"
created: 2026-08-28
updated: 2026-12-30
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

- **The Adult Ed page's colleges follow MAP each night (S881, Dec 30, [#5888](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5888)).**
  *Get credit at* had been written once, in October: 255 pairings of a credential with a college, where MAP lists 344.
  `kb/_build_adult_ed_could_adopt.py` now builds it beside *Could adopt*, from the same file as the Exhibits tab and the
  Credential Catalog, with each credential's status and the noncredit totals. A college MAP no longer lists leaves, and the
  run prints it. **Still old:** the exhibits offered to adopt (`builders`): Security+ offers 1 where the catalog files 11.
- **The plan for this audience (Sam's question of Dec 30, `q-cpl-pathways-first-then-views-for-each-audience-sam-2026-12-30`):**
  their credentials and classes join CPL Pathways, a pathway that asks for a credential lists the classes that lead to it,
  and the Adult Ed page becomes that audience's view of the same data. Built and waiting for Sam's yes:
  `claude/pathways-adult-ed-noncredit-s880`.
- ✅ **The register tab** (`kb/nc_learning_partners.json`, `nc_learning_partners.js`): six modes, twelve use cases, nine
  opportunities; the team adds insights in place (`nc_partner_notes`). Ten questions: six wait on input, four to verify.
- ✅ **What learning partners teach is in the Commons:** all 5,332 CAEP records at `#commons/lists/offerings`
  (`kb/caep_offerings.json`), and since #5392 each of the 68 credentials they lead to lists its programs inside Credentials.
  1,746 programs match no credential yet. A new export: the vault's `build_offerings.py` and `build_descriptions.py`, then
  `kb/_build_caep_offerings.py`.
- **Asked by Sam, 2026-12-28, about 12:36 PM PT** (`q-adult-ed-and-noncredit-on-the-pathways-credentials-table-sam-2026-12-28`):
  *"are the adult ed and noncredit credentials also on the credentials table of the pathways?"* Only in part. CPL Pathways'
  Credentials table holds 2,577 credentials (`library/adopt/adopt_data.json`, December 28). An ROP is the issuer of 17, an
  adult school of none, and none is marked noncredit. They come in labeled: a session builds it now (*Next*).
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
  then `scripts/library_page.py`; the noncredit block is `kb/_build_adult_ed_noncredit_exam.py`.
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

- **Being built** (`claude/pathways-adult-ed-noncredit-s880`, not pushed; the certification chips it waited on are on
  `main`, #5706, [`my-college-action-page`](my-college-action-page.md)): the pathways' Credentials table says what adult ed
  and noncredit programs lead to, each labeled *Adult ed* or *Noncredit*
  (`r-learning-partners-integrated-in-credentials-sam-2026-12-24`). The data is here: the 68 credentials of
  `library/adult-ed-cpl-starting-points/caep_core.json`, 27 with CPL at a college. A label opens its programs on the same
  page, and a credential no college credits yet reads *Request*, the chips' own word. Names join by the rule #5392 uses in
  the Commons, since 6 of the 68 match word for word; the join prints its right and wrong counts. Sam sees pictures before
  any pull request.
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
