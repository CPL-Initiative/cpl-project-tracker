---
title: "CPL Pathways — lane state"
created: 2026-12-30
updated: 2026-12-30
tags: [reference, roadmap-lane]
kb-status: internal
obsidian-folder: cpl-project-tracker/reference/lanes
related:
  - "[[CLAUDE]]"
  - "[[docs/cpl_pathways_lessons]]"
  - "[[docs/reference/lanes/my-college-action-page]]"
---

# CPL Pathways

**This is the one note for this workstream.** Add to it here: change a line that is no longer true. **What the lane is:** the
public page `#cpl-pathways` as the one place where every need is met first (a student, a college, an adult school or noncredit
program, an employer or workforce board, a standards body), and the views for each audience that come from it later.

**Kept elsewhere:** a college's action page and the MAP team's queue are the [My College lane](my-college-action-page.md)'s; the
Adult Ed page and what learning partners teach, the [NC / Learning Partners lane](nc-learning-partners.md)'s; the Credential
Catalog as a Library page, the [library lane](library.md)'s; the records behind the programs, the
[program requirements lane](program-requirements-harvest.md)'s. **The story:** [`cpl_pathways_lessons`](../../cpl_pathways_lessons.md),
which also holds this lane's paragraphs as they stood in the My College lane until December 30 (*Moved from the My College lane*).

## Status

As of December 30, 2026, 3:30 PM PT. A line is live on `main` unless it says otherwise.

**What the page is (Sam, December 28):** *"cpl pathways are really all CCC pathways and any with cpl opportunities available or
adoptable embedded on the course cards. should be an opportunity for everyone to see what's already approved and what could be
adopted or requested."* `r-cpl-pathways-are-all-ccc-pathways-approved-adoptable-requestable-sam-2026-12-28`

### New on December 30 (Sky 881)

- **A page for each credential** ([#5895](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5895)): the route across the
  top (Class, Certification, Credit, Program, Degree, Work), then the colleges that give credit, the programs it counts in, the
  classes toward it, the regions and the skills.
- **A school's own route, a page to hand on, and *No credit yet***
  ([#5898](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5898)). A school's name leads its own route, with *Copy link*
  and *Print*. The filter lists 29 of the 2,587 credentials, each taught toward at an adult school or a noncredit program: 27 that no
  college credits, and 2 that read *Being reviewed*, since a college's exhibit is on file and the Catalog has not settled it (Dental
  assistant (RDA), West Los Angeles; Tax preparer, Norco). Medical assistant (CCMA) leads with 121 programs, then home health and home
  care aide with 72. Modesto Junior College holds exhibits for its own medical assisting courses (MDAST 322, 323, 325, 326) whose titles
  say *Industry Certification* and never name the certification they accept.
- **Adult ed and noncredit credentials on the Credentials list** ([#5892](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5892)):
  *Also taught in*, and a filter for each. At Cerritos, 64 of 588.
- **A credit request carries its evidence** ([#5893](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5893)):
  `library/adopt/evidence/?credential=<title>&issuer=<issuer>&college=<college>&course=<code>` sets each skill of the certification
  beside the course outcome that asks for it, with *Copy link* for a message to the college. Every pair with course outcomes carries
  scores (*Next*, 2).
- **Match notes are the college's** ([#5887](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5887)): *Catalog check*
  stands in the College view, open to anyone who chooses it. A student sees the confidence bar, and one short line
  where the score is low. *Confirmed* is gone; a *Confidence* column and the filter *Low confidence* take its place.
- **A record with no course shows the state's own list** ([#5890](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5890),
  [#5889](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5889)), marked *Not matched with the catalog yet*: 165 records at
  65 colleges. No rule is claimed for those courses, since the state names a program's courses and never which are required.
- **A follow-up to Sierra opens the college's pathway** ([#5886](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5886)).
- **The doors to a credential's page** ([#5900](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5900), merged 3:03 PM PT):
  *Colleges and classes* on a program's certification, *Degree route* on the Adult Ed page and in the Credential Catalog (settled
  credentials only), and a follow-up to Sierra that names a credential.
- **The exhibit a request leads to** ([#5902](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5902), merged 3:13 PM PT): the
  evidence page lists MAP's exhibits to adopt, the college's own first, or answers MAP's own form where MAP holds none, field by field,
  with *Copy*. It writes nothing in MAP.
- **Colleges that teach it, where no college gives credit** ([#5915](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5915)): 26 of the 29 certifications on *No credit yet* are already taught
  for credit, at 112 colleges. A credential's page lists those colleges with their courses and a *Request* to each, then *Related
  credit*, the Catalog's own credentials in the same work. A school's *No credit yet* names the closest college that teaches it.

### Every view and its address

| After `#cpl-pathways` | What opens | Files |
|---|---|---|
| (nothing), `/guide` | The front page, and *Guided by Sierra* | `cpl_pathways_front.js`, `cpl_pathways_guide.js` |
| `/programs`, `/programs/none` | Every program; those with no credit at their own college (14,088 of 19,992 on December 28) | `cpl_pathways.js` |
| `/credentials`, then `/adult-ed`, `/noncredit` or `/no-credit` | The Credentials list and its filters | `cpl_pathways_taught.js` |
| `/credential/<title>`, then `/class/<School>` | One credential; the route from one school's class | `cpl_pathways_credential.js` |
| `/colleges`, `/college/<College>` | The colleges; one college, and any list, search, credential or record inside it | `cpl_pathways_college.js` |
| `/search/<words>` | Whole pathways, the most credit first | `cpl_pathways_search.js` |
| `/college/<College>/record/<control number>`, then `/before`, `/apprenticeship`, `/bachelor` or `/career` | A pathway on one page, from before college to the career | `cpl_pathways_way.js` |
| after a record: `/course/<code>`, `/credit`, `/list`, `/adopt`, `/sent` | A course, *Get credit*, the list to take along, *Request Adopt*, what follows it | `cpl_pathways_course.js`, `_list.js`, `_sent.js`, `adopt_panel.js` |

`cpl_pathways.js` keeps the address and the state (`listMem.L`: `cred`, `school`); each view is a file of its own that draws from the
`ctx` it is handed. Most views have a test under their file's name; `tests/every_view_has_an_address.test.js` and
`tests/cpl_pathways_microcopy.test.js` name every view file, so a new one joins both.

## The best features, and where each one stands

Sam, December 30, about 1:15 PM PT: *"pick the best features from each view and make sure a version of those are on our views"*.

| Feature | Best in the view for | On CPL Pathways |
|---|---|---|
| Colleges that give credit, nearest first | student | the credential's page, *Credit* |
| Classes toward it, adult schools first | student, adult ed | the credential's page, *Classes* |
| What it counts toward, to the degree | student | the credential's page, the route and *Programs* |
| Could adopt, with the evidence | college | the credential's page, *Request Adopt* and *Evidence* (College view) |
| The school's name first, and a page to hand on | adult ed | `/class/<School>`, *Copy link*, *Print* |
| Taught widely, no credit yet | adult ed | the filter *No credit yet* |
| Whom to ask for a new exhibit | college, adult ed | the credential's page, *Colleges that teach it*; a school's page, *Taught at* |
| Who trains and who gives credit, by region | employer, workforce board | the credential's page, *Regions* |
| Skills, as the exam or standard prints them | employer, standards body | the credential's page, *Skills* |
| The courses each college matched | standards body | the credential's page, *Credit* |
| A filled-in exhibit to carry into MAP | college | the evidence page ([#5902](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5902)) |
| The exhibit's status, read back from MAP | college | not built: *in MAP* can come from the nightly sync, *in review* needs MAP's side |

## Rulings in force

- **One pathway, five views** (Sam, December 30, about 1:12 PM PT, on [the mock](https://claude.ai/artifact/WXCZ27k1HRCbXWpdszBJNy)):
  *"one pathway looks like the right idea"*. `r-one-pathway-five-views-sam-2026-12-30`,
  `r-best-features-of-each-view-on-our-views-sam-2026-12-30`
- **Two conditions told to Sam with the plan:** every view reads one set of data and keeps no file of its own, and the way into MAP
  comes before any new public view. The pathway sends students to adult schools and noncredit programs too, so each finds its place
  on the route.
- *"both live"* (December 30): the adult ed and noncredit credentials, and the skill evidence on a request.
  `r-adult-ed-credentials-and-request-evidence-live-sam-2026-12-30`, `r-request-shows-skill-to-outcome-alignment-sam-2026-12-28`
- **The page and Sierra give one answer** (`r-cpl-pathways-page-and-sierra-one-answer-sam-2026-12-29`), and a follow-up moves the main
  view (`r-pathways-follow-up-moves-the-main-view-sam-2026-12-30`).
- **No program is *confirmed by a person*;** it shows its confidence (`r-no-confirmed-programs-confidence-score-sam-2026-12-30`), and
  match notes are the college's (`r-catalog-match-notes-for-the-college-not-students-sam-2026-12-30`).
- **The live pages match the mock of December 27** (`r-build-the-live-pathways-pages-sam-2026-12-27`,
  [the plan](../../plans/cpl_pathways_live_build.md)). *Get credit* hands the student to **Credit for Being You**, where the request is made.
- **Chips:** a green check, *Adopt*, *Request*; a certification any college credits never reads *Request*
  (`r-certification-chip-words-adopt-request-green-check-sam-2026-12-28`). A CVC chip asks as its card comes into view, and nothing is
  stored (`r-cvc-listed-live-lookup-sam-2026-12-15`). A figure card draws only once its count is in (`r-pathways-cards-resolve-sam-2026-12-15`).
- **Pay shows only on the ironworkers' page.** A general education pattern is in no program count.
- **The page carries the public header,** and its links rest without a line (`r-college-collections-header-is-the-public-standard-sam-2026-12-27`,
  `r-links-carry-no-underline-sam-2026-12-27`): [`reference-ui-design-system`](../../kb-notes/reference-ui-design-system.md).

- **A long choice list folds on a phone** (S881): past 16 courses, a list to choose from shows its first 8, with each course that earns credit or is ticked, then *All 38 courses* (`onPhone` in `cpl_pathways_way.js`, `LONG`). A computer, a printed page and a list of required courses show it whole; Sam approved Citrus's Cal-GETC page as it stands on a computer (`r-citrus-cal-getc-page-approved-sam-2026-12-30`). 2,412 lists in about 1,900 programs run past 16.

## Next

1. **Looked at live, December 30:** a program's *Colleges and classes*, *Degree route* from a school's panel, a follow-up that names a
   credential, an exhibit to adopt (EMT at Chaffey), a draft (CompTIA SecurityX at Allan Hancock, AJ 162) and *Colleges that teach it*.
   What that found: a list that cannot load says so ([#5921](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5921)), a shortened course list says how many more ([#5922](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5922)), and from a
   school the closest college that gives credit stands first ([#5923](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5923)).
2. **The scores behind the evidence: live** ([#5897](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5897), [#5906](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5906)): 10,875 pairs, 89,239 rows,
   $1.13 in all, one file for each certification in `library/adopt/evidence/ratings/`; `evidence.js` reads them, and the hand-written scores
   in `ratings.json` win. **They were checked against 205 rows marked without seeing them:** 180 stand within 25 points (88%), and each
   pair's average does on 60 of 60. Low scores run 11 to 15 points under the marks and high ones 9 over.
3. ***Colleges that teach it* and *Related credit*: built** ([#5915](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5915)).
   - **The colleges come from course titles,** by the rules in `kb/reference/certification_course_words.json`: every title each rule finds
     was read. `node scripts/build_pathways_classes.js --titles "Phlebotomy"` prints what a rule finds; the nightly run builds the list again.
   - **No rule yet:** notary public (taught at West Los Angeles, CAOT 023A to C, and East Los Angeles, LAW 002, by its outcomes and not its
     title), loan signing agent and dialysis technician.
   - **Related credit is a short list a person can read** (`RELATED` in `cpl_pathways_taught.js`), each pair checked against the course's
     own outcomes. Left out: College of the Canyons' *Medical Assisting*, whose units sit in two screenwriting courses (MEA 108, 208);
     read that exhibit in MAP first. `SAME_CREDENTIAL` in `kb/_build_adult_ed_could_adopt.py` leaves course exhibits out on purpose.
4. **The adult ed view: live.**
   - **Students sent to a school** ([#5903](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5903)): a pathway's *Before college* stop lists the classes within
     about 40 miles that lead to a certification the program gives credit for, adult schools first. A school's name opens the route
     from its class. Until then only 114 of 3,458 routes named a school, by its agreement.
   - **A page for each school** ([#5908](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5908)): `#cpl-pathways/schools` lists 175 adult schools and 83
     colleges by region, with a search, and `/schools/<School>` holds *Classes that lead to credit*, *No credit yet* with *Request*,
     *Colleges nearby* and *Other classes*; *Copy link* and *Print* carry the whole page. A search finds a school by name.
   - **The closest college is measured.** Ranked by region and units, Grossmont's CNA class named Lemoore College, while two Los Angeles
     colleges give the same credit. `classes_by_credential.json` holds a place for each school (its own where on file, else the middle of
     its consortium's colleges, its county's or its region's), so a page prints a region, never a number of miles.
   - **The list follows its sources every night** ([#5911](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5911)): `cer-procedures.yml` and
     `scripts/daily_build.sh` each run `scripts/build_pathways_classes.js` (213 credentials, 4,091 classes, 258 schools and colleges).
   - **A class takes its group's certifications,** so *Adobe Character Animator* leads to Adobe's Photoshop certification, and *CEUs for
     CNA* to *CNA*. Two groups held classes of another license (vocational nursing under Psychiatric technician, dental assistants under
     X-ray technician): the nightly step moves them out ([#5914](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5914)).
   - **Retiring the Adult Ed page** is Sam's to say.
5. **A sister college's outcomes** in the College Courses list and Program Requirements: live ([#5924](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5924)). `kb/sister_outcomes.json`
   (read December 29) is still to follow its sources every night, as the classes do.
   A common course with no objectives on file shows the statewide outline's (`kb/_statewide_objectives.py`).
6. **A request reaches the college, and MAP answers: live.** *Draft letter* opens a letter to every CPL coordinator on file, for a person
   to send ([#5926](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5926), [#5934](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5934)); the evidence page says *In MAP* where the college gives the credit
   ([#5929](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5929)); the team reads every request, its status and its letter at `#cpl-pathways/requests`, behind the team phrase
   ([#5930](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5930)). Left: *Request Adopt* on a phone, and `/sent`, which draws only once a request is saved.
7. **Live pages** (`kb/live_pages/pages.json`, `live-pages.yml`) opens CPL Pathways' working pages every night with the live database,
   in place of the walk script. Left: dark and the signed-in views; Safari and Firefox; one CVC chip at rest.
8. **The employer view** comes last, with one workforce board and one occupation to start.

**A stop before the fire certificate:** we hold no fire pre-apprenticeship. The statewide one Sky 881 found on the web is Cal-JAC's
Firefighter Pre-Apprenticeship Academy, an EMT academy, and EMT has its route at Moreno Valley already. A stop needs a class we hold; Sam
may send the name of a local one. **For Sam, later:** may pay from the Centers of Excellence show beyond the ironworkers'? Its reuse
terms are not confirmed.

## How it works

- **One set of data.** The credential's page reads the Catalog's rows (`library/adopt/adopt_data.json`), the Adult Ed page's programs
  (`caep_core.json`, through `cpl_pathways_taught.js`), the pathway file (`kb/status/program_ladders/search.json`) and
  `credential_skills.json`. It holds no figure of its own and writes nothing.
- **Which credentials have a page:** the 2,577 the Catalog has settled and the 29 on *No credit yet*, under the Adult Ed page's names. The
  Catalog's other 7,672 (364 being reviewed, 7,308 not yet evaluated) have none, so nothing may link one to this page. No two settled
  credentials share a title, so a title is a safe address.
- **The Adult Ed page's 68 groups** carry names of their own (*EMT certification*). `join` in `cpl_pathways_taught.js` ties each to the
  Catalog's titles, and `opensAt` turns a group's name in an address into its page: 56 open one credential, 9 open a list (*ASE
  automotive certifications*), and 3 name no certification and take no link (IT support, Welding, Food safety).
  `tests/cpl_pathways_taught_join.test.js` holds all 68.
- **Skills are filed by issuer and name.** 138 of the 2,577 match on both, so a name held once under another issuer answers too: the EMT
  skills, from the national registry's exam, sit under an adult school's course.
- **An edit to the Catalog's page itself** (`library/adopt/index.html`) outdates its accessibility line: run
  `python3 scripts/library_a11y_line.py adopt` again, or `tests/library_check_footer.test.js` fails. Its scripts, its data and the
  evidence page do not count.
- **A course code is met by its letters and digits** (`anySpelling`): the Catalog writes `FIT 1`, Moreno Valley's records `FIT-1`.
- **How many of a certificate's courses count:** `kb/_program_course_count.py`; the pathways are built by
  `kb/_build_program_ladders.py`, and a true neighbor its rule drops comes back by hand (`CURATED`). **What needs a graduate degree first**
  leaves *Request* (`kb/cert_graduate_first.json`). **The published list and its scores:** `kb/_build_pathways_index.py`, at each publish of the site.
- **A session's workspace cannot reach the database,** so the program a follow-up opens, and a credential's Program and Degree stops, are
  seen on the live site by a person or from a workspace that allows that host.
