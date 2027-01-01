---
title: "CPL Pathways — lane state"
created: 2026-12-30
updated: 2026-12-31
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
[program requirements lane](program-requirements-harvest.md)'s. **The story,** and this lane's paragraphs as they stood before:
[`cpl_pathways_lessons`](../../cpl_pathways_lessons.md) (*Moved from ...*).

## Status

As of December 31, 2026, 4:00 PM PT. A line is live on `main` unless it says otherwise; a pull request without a link is merged.

**What the page is (Sam, December 28):** *"cpl pathways are really all CCC pathways and any with cpl opportunities available or
adoptable embedded on the course cards. should be an opportunity for everyone to see what's already approved and what could be
adopted or requested."* `r-cpl-pathways-are-all-ccc-pathways-approved-adoptable-requestable-sam-2026-12-28`

### What is on it

- **Its own header, with a path back** (#5968): *COBI / My College / CPL Pathways / Citrus College*, each step a link, nothing stored
  (`BARE` and `COBI_FRONT.begun()` in `cobi_front.js`; `cpl_pathways_frame.js`; guard `tests/cobi_front.test.js` *B2*).
- **Student, College or Partner comes first** (#5978). A visit that reaches the front page chooses one; a shared link to a program or
  college never waits on it, and the choice lives in memory only. The header then holds one row: the question or search box, the college,
  *Ask Sierra* and *Search*. A student and a partner see no catalog checks; a program or course page tells them its confidence in one line
  and sends them to the college's catalog and a counselor.
- ***Featured programs showing all stages, from high school to Bachelor's and Career*** follows (#6034, looked at live): four complete
  pathways, one card for each college and degree, each of the six stages a link to the page that shows it. Emergency Management (Moreno
  Valley), Field Ironworkers (Cerritos), Automotive Technology and Hospitality Management (Santa Ana; the last to a bachelor's by
  transfer). The row reads `kb/reference/cpl_pathways_families.json`, from `kb/_build_cpl_pathways_candidates.py`: 27 of 424 pathways, in
  these four families, hold every stage, and 36 lack one. A class counts at the college that gives CPL for it, an adult school comes from the class list the
  Adult Ed page publishes, and the course is in the pathway's own field.
- ***Resource Links*, *What is CPL?* first,** stands in COBI's header and in this one (#5981, #5986), from `resource_links.js`. The window
  shows the Fact Sheet's own section and follows a dark device (#5989).
- **The pages say *CPL* where *credit* was vague** (#6000): a credential *earns CPL*, a college *gives CPL*, a course *has CPL*, and the
  labels below follow (*No CPL yet*, *Related CPL*). *Get credit*, *Request credit*, *units of credit*, *noncredit*, transfer credit and
  the names that hold the word stay.
- **Sierra's panel shows the words a reader typed, alone** (#5988). The page that is open goes to her apart, as the page's own note, and one
  line under the bubble names it: *From the open page: the classes of Murrieta ...* (#5995; both looked at live).
  `r-sierra-shows-only-the-typed-words-sam-2026-12-31`
- **Going back to the general view is a fresh start** (#5994): by any road, no college, school,
  program, word or filter stays; *View as* does, and a link still opens its own page (`tests/cpl_pathways_fresh_start.test.js`).
  `r-cpl-pathways-fresh-start-and-page-note-sam-2026-12-31`
- **A partner's own path** (#5982, #5990; looked at live): Cal-JAC's, from its EMT Academy to Moreno Valley's bachelor's, with each
  certificate's training outline, its statewide recommendation where one is on file, and whom a college asks. Its facts stand in
  `cpl_pathways_partner_facts.js`, never in the code (`r-cal-jac-facts-outlines-contact-sam-2026-12-31`). Two gaps it shows: the Firefighter
  Journeyperson Certificate has no statewide recommendation, and is a ready candidate now that its outline is public; Moreno Valley gives
  CPL for none of the five.
- **A page for each credential** (#5895): the route across the top (Class, Certification, Credit, Program, Degree, Work), then the
  colleges that give credit, the programs it counts in, the classes toward it, the regions and the skills. Its doors: *Colleges and
  classes* on a program's certification, *Degree route* on the Adult Ed page and in the Credential Catalog (settled credentials only),
  and a follow-up to Sierra, which moves the main view (#5886, #5900).
- **What adult schools and noncredit programs teach toward** (#5892): *Also taught in* on the Credentials list, with a filter for each.
  *No credit yet* lists 29 of the 2,587 credentials (#5898); two of them read *Being reviewed*, since a college's exhibit is on file
  (Dental assistant (RDA), West Los Angeles; Tax preparer, Norco). 26 of the 29 are taught for credit, at 112 colleges, and a
  credential's page names those colleges with a *Request* to each, then *Related credit* (#5915).
- **A page for each of 175 adult schools and 83 colleges,** by region, with a search (#5908): *Classes that lead to credit*, *No credit
  yet* with *Request*, *Colleges nearby* and *Other classes*, to print or send. The closest college that gives credit stands first
  (#5923). A pathway's *Before college* stop lists the classes within about 40 miles that lead to a certification the program gives
  credit for, adult schools first (#5903).
- **A credit request carries its evidence** (#5893): `library/adopt/evidence/?credential=<title>&issuer=<issuer>&college=<college>&course=<code>`
  sets each skill of the certification beside the course outcome that asks for it, with a score on every close pair (#5897, #5906), then
  MAP's exhibits to adopt, the college's own first, or MAP's own form answered field by field (#5902). It says *In MAP* where the college
  gives the credit already (#5929), and writes nothing in MAP.
- **A request reaches the college:** *Draft letter* opens a letter to every CPL coordinator on file, for a person to send (#5926,
  #5934). The team reads every request, its status and its letter at `#cpl-pathways/requests`, behind the team phrase (#5930) or a
  reviewer's sign-in, whose link comes back to the page (#5972). A check fails when a `cpl_pathways*.js` file names a color that
  `index.html` does not hold.
- **A program with no catalog record shows the state's course list** (#5937): about 80 programs, each card marked *Not matched with the
  catalog yet*. The nightly build writes them from committed files (`kb/_build_state_list_programs.py`) and never as table rows, because a
  row would count as a catalog record; a program leaves once its record is filed. A record that holds no course shows the same list
  (#5889, #5890). The state names a program's courses and never which are required, so no rule is claimed.
- **A course with no outcomes of its own** shows those of a college in its district, under that college's name (#5924), measured again
  every night (#5939). A common course with no objectives on file shows the statewide outline's, named as such (#5941, 898 courses at 72
  colleges); the nightly run for new ones waits on an approval
  ([program requirements lane](program-requirements-harvest.md), *Course objectives*).
- **Match notes are the college's** (#5887): *Catalog check* stands in the College view, open to anyone who chooses it. A student sees
  the confidence bar, and one short line where the score is low. The list has a *Confidence* column and the filter *Low confidence*.

### Every view and its address

| After `#cpl-pathways` | What opens | Files |
|---|---|---|
| (nothing), `/guide` | The front page, and *Guided by Sierra* | `cpl_pathways_front.js`, `cpl_pathways_guide.js` |
| `/programs`, `/programs/none` | Every program; those with no credit at their own college (14,088 of 19,992 on December 28) | `cpl_pathways.js` |
| `/credentials`, then `/adult-ed`, `/noncredit` or `/no-credit` | The Credentials list and its filters | `cpl_pathways_taught.js` |
| `/credential/<title>`, then `/class/<School>` | One credential; the route from one school's class | `cpl_pathways_credential.js` |
| `/schools`, `/schools/<School>` | Every adult school and college by region; one school's own page | `cpl_pathways_schools.js`, `cpl_pathways_school.js` |
| `/partner/cal-jac` | A partner's own path | `cpl_pathways_partner.js`, `cpl_pathways_partner_facts.js` |
| `/requests` | Credit requests, for the team | `cpl_pathways_requests.js` |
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
| A filled-in exhibit to carry into MAP | college | the evidence page |
| The exhibit's status, read back from MAP | college | the evidence page, *In MAP*; *in review* needs MAP's side |

## Rulings in force

- **CPL Pathways first, then the Credential Catalog and the Adult Ed and noncredit page take its good features, in harmony** (Sam, December
  31, about 6:46 AM PT). This page keeps its own header and a simple path back, and figures stand without a box and stay filters.
  `r-pathways-first-then-catalog-and-adult-ed-in-harmony-sam-2026-12-31`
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
- **A long choice list folds on a phone:** past 16 courses it shows its first 8, with each that earns credit or is ticked, then *All 38
  courses* (`LONG` in `cpl_pathways_way.js`). A computer, a printed page and a list of required courses show it whole
  (`r-citrus-cal-getc-page-approved-sam-2026-12-30`).

## Next

1. **More complete pathways to feature** (Sam, December 31): West Los Angeles (Avionics), De Anza, Rio Hondo and Fullerton each lack only
   a high school class on file, and the Priority List counts the 397 left from the same file. No workflow rebuilds the two lists: run the
   builder when the class list changes. **The good features are live on the Catalog and on the Adult Ed page** (#6006, #6037): the
   [library lane](library.md)'s and the [NC / Learning Partners lane](nc-learning-partners.md)'s.
2. **The employer view:** [a picture](https://claude.ai/artifact/Uva8LmYCKVF9vNstCoBgxf) of one job in one region is with Sam, and nothing
   is built until he reacts. It needs a link from each program and credential to its jobs, names a region's workforce board as a place,
   never as a partner (`sam-hold-lwda-frame-the-video-build-the-sierra-surface-field`), and leaves pay out.
3. **222 programs with no catalog record and no verdict** are a reading list, the
   [program requirements lane](program-requirements-harvest.md)'s (*the missing pieces run*).
4. **Left of a request:** *Request Adopt* on a phone, and `/sent`, which draws only once a request is saved.
5. ***Colleges that teach it*, rules still to write:** notary public, loan signing agent and dialysis technician. Two
   *Medical Assisting* exhibits at College of the Canyons credit screenwriting courses: their own titles are written and wait for Sam's yes
   (`claude/two-screenwriting-exhibits-s881`).
6. **Live pages** (`kb/live_pages/pages.json`, `live-pages.yml`): 17 working pages open every night with the live database, and
   a page joins with one row; the first scheduled run passed December 31, 11:56 AM PT, hours after its 12:19 UTC. A session asks for its own look by a new line in
   `kb/live_pages/.run` on a `claude/` branch. Left: dark and the signed-in views; Safari and Firefox; one CVC chip at rest.
7. **Retiring the Adult Ed page** is Sam's to say.

**A local fire pre-apprenticeship** is not on file (Cal-JAC's is an EMT academy); Sam may send the name of one. **For Sam, later:** may pay
from the Centers of Excellence show beyond the ironworkers'? Its reuse terms are not confirmed.

## How it works

- **The scores behind the evidence** stand one file for each certification in `library/adopt/evidence/ratings/`; the hand-written ones in
  `ratings.json` win. Their count and their check: [`cpl_pathways_lessons`](../../cpl_pathways_lessons.md), *Next, 1 to 8*.
- **The classes and colleges by credential** (`classes_by_credential.json`) follow their sources every night (#5911,
  `scripts/build_pathways_classes.js`). A college that teaches a certification is found by its course titles, by the rules in
  `kb/reference/certification_course_words.json`. *Related credit* is a short list a person can read (`RELATED` in
  `cpl_pathways_taught.js`). A school's place may be its region's middle, so a page prints a region, never miles. A class takes its
  group's certifications, and the nightly step moves out a class of another license (#5914).
- **One set of data.** The credential's page reads the Catalog's rows (`library/adopt/adopt_data.json`), the Adult Ed page's programs
  (`caep_core.json`, through `cpl_pathways_taught.js`), the pathway file (`kb/status/program_ladders/search.json`) and
  `credential_skills.json`. It holds no figure of its own and writes nothing.
- **Which credentials have a page:** the 2,577 the Catalog has settled and the 29 on *No credit yet*, under the Adult Ed page's names. The
  Catalog's other 7,672 (364 being reviewed, 7,308 not yet evaluated) have none, so nothing may link one to this page. No two settled
  credentials share a title, so a title is a safe address.
- **The Adult Ed page's 68 groups** carry names of their own (*EMT certification*). `join` in `cpl_pathways_taught.js` ties each to the
  Catalog's titles, and `opensAt` turns a group's name in an address into its page: one credential, a list, or no link for the 3 that
  name no certification (`tests/cpl_pathways_taught_join.test.js`).
- **Skills are filed by issuer and name,** under one key for every page and builder (`credential_key.js`, `kb/credential_key.py`; #6036);
  140 of the settled credentials match on both (2027-01-01). Where the Catalog spells a credential another way, or gives another issuer,
  a row in `kb/reference/credential_skills_aliases.json` names the entry that holds its skills, and the file's builder,
  `kb/_build_credential_skills_panel.py`, joins it: ten so far, the EMT certification among them. It moves the skills text alone. A name
  held once under another issuer still answers here and on the evidence page, today for *Emergency Medical Responder* only.
- **A course code is met by its letters and digits** (`anySpelling`): the Catalog writes `FIT 1`, Moreno Valley's records `FIT-1`.
- **How many of a certificate's courses count:** `kb/_program_course_count.py`; the pathways are built by
  `kb/_build_program_ladders.py`, and a true neighbor its rule drops comes back by hand (`CURATED`). **What needs a graduate degree first**
  leaves *Request* (`kb/cert_graduate_first.json`). **The published list and its scores:** `kb/_build_pathways_index.py`, at each publish of the site.
- **A session's workspace cannot reach the database,** so what needs it is seen through the live look (*Next*, 6). That look stops every
  write, so a question to Sierra is a person's to ask.
