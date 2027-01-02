---
title: "Data sources: the register of datasets that could fill a Commons gap"
created: 2026-11-04
updated: 2027-01-01
tags: [reference, commons, data-sources, wishlist, procedures]
kb-status: internal
obsidian-folder: cpl-project-tracker/reference
related:
  - "[[CLAUDE]]"
  - "[[commons]]"
  - "[[ctdl-partner-exchange]]"
  - "[[data_dictionary]]"
---

# Data sources

**Why this exists (Sam, 2026-11-04, S573, in chat):** *"There are so many disconnected hidyholes of data out there and
one of our procedures should be to document them when they are discovered, see how they could be plugged in and how we
might get the connections made."* The day's earlier ask named the first of them: *"datasets at the CO that if connected
could fill gaps and bolster the data you need to make better recommendations and decision"*. The Commons path mock
shows this register as the daily check's wish list (https://claude.ai/artifact/PYzUNKC3Ni6F8nhbcKdSr9).

**Why it matters to the procedures:** each source is a second, independent signal. When two signals agree, a
procedure can settle an item without a person; when they disagree, that is the item a person should see (the TOP
doctrine's two-signals-agree gate, carried to every source).

## The procedure, whenever a session or a person finds a source

1. **Record it.** Add an entry below: what it is, who holds it, what it holds, where it lives, and who found it and
   when (a person's find carries their name; a session names itself).
2. **See how it plugs in.** Name the common reference it would feed, the gap it fills with a measured count, and the
   procedure it would give a second signal. Where it is public, read a small sample and say what it showed.
3. **Plan the connection.** Say what connecting takes: a public read on a schedule, a partner exchange, a data-share
   agreement, or a note to the holder. A session drafts a note and never sends it; an agreement, a cost or an outward
   note is the lead's call, so it goes on the decision sheet.
4. **Connect and schedule.** Build the read, put it on a schedule, and show its date in the Commons status, so a source
   that goes stale becomes an item for the team.

**The dictionary beside it:** [`data_dictionary`](data_dictionary.md) keeps, for every dataset on the Commons data
dashboard (#3215), its key elements, its owner, the procedure used today to procure or connect to it, the planned
improvement and its stage, plus the API connection checklist. This register keeps each source's stage and its
four-step entry; when a stage moves, change it in both.

**Stages:** Found (recorded), Assessed (step 2 done), Asked (a request is out or a partner is engaged), Connected (read
at least once), Scheduled (read on a routine). An entry states its current stage only; replace it when it moves.

## The register

| Source | Stage | Would feed | Next step |
|---|---|---|---|
| CPL-AI, the Foundation and ASCCC's certification recommendations | Connected, hosted whole (frozen) | Credit Recommendations, Exhibits, Courses, Programs | The CER takes the join's seven title fixes; the public pages wait on the lead's word |
| Credential Engine's top 50 | Connected | Credentials, Exhibits | Schedule the fetch; widen the catalog beyond IT |
| MIS | Connected, in part | Courses, Programs, CPL counts | Name the course elements a nightly read would use; the student match needs an agreement |
| WestEd | Asked | Courses, Subjects, Programs | The partner exchange's seed, with Malone |
| PPM, the Program Pathways Mapper | Assessed; framed in a sketch (S745) | Programs | Send Craig Hayward's request (draft in the S745 vault note) |
| ASSIST | Assessed; read plan on `claude/assist-capture` (S745); keys need an institutional API key | Courses, Programs | Send the ASSIST request (draft in the S745 vault note); measure the second-signal yield on public agreements |
| The CAEP noncredit inventory | Connected by hand; every record and its description on file (S862) | Credentials, Exhibits, learning partner offerings | Name the partners beside each credential; ask CAEP for a dated export |
| CVC, the California Virtual Campus | Assessed (S745) | Courses, Programs | Send Jory Hadsell's request (draft in the S745 vault note); the sketch waits on Sam's saved search |
| Common Cloud Data Platform | Assessed; the January 2026 report names its four lakes and its deliverables | Courses, Programs, CPL counts | Ask the AI Strategy and Digital Transformation Division whether COBI or MAP can be a Deliverable 4 integration; draft a note for the lead |
| Common Cloud: the Ellucian Insights lake (each district) | Found | Courses, Programs | Ask for a course, section and program view per district, no student records |
| Common Cloud: the Ellucian Aggregated Insights lake | Found | Courses, Programs | Read through the unified lake unless fields are missing |
| Common Cloud: the Unified Invoke lake (statewide) | Found | Courses, Programs, CPL counts | Propose COBI's references as an inbound integration; take program enrollment back |
| Common Cloud: the InvokeClarity lake (each district) | Found | Courses, Programs | A course and section view with a PeopleSoft district (LACCD, #3198) |
| COE labor market data | Connected | Programs, Credentials, Exhibits | Refresh to COE's 2025-2030 demand; add COE supply by TOP |
| The federal CIP 2020 to SOC 2018 crosswalk | Assessed | Programs, Credentials | Bring it in beside the COE list, as the check on a synonym layer |
| CCCStart (formerly CCCApply), the student ID and info layer for MAP | Found | CPL counts (in MAP) | The lead asks the CO and the CCC Technology Center for an API or event feed for MAP; confirm the steward |
| Joint Services Transcripts for students who opted in | Asked | CPL counts (in MAP), Credit Recommendations | The CO General Counsel's procedural OK; then a per-college authorized-student feed and a JST request and receipt path into MAP |
| The Foundation's certification skills | Assessed | Skills, Outcomes, Credit Recommendations | Confirm what the Foundation holds and how it shares it; draft a note for the lead |
| ACE, the new partnership | Found | Credit Recommendations, Exhibits | The lead shares the partnership's details |
| WestEd's environmental scan of datasets and connections | Found | Every reference | The lead shares the scan; each dataset in it gets its own entry |
| Credit for Being You, the student portal's requests | Found | Credentials (the harvested standing), Exhibits | Ask Malone what the portal records when a student names a credential no exhibit covers, and whether a request can arrive with the credential already named |
| The state's license lists, the Department of Insurance's license types first | Found | Credentials (the harvested standing), Exhibits | Read the Department of Insurance's published license types; measure how many the Catalog lacks |
| The course outline of record's MQ discipline | Assessed | Subjects (the CSR and the MQ view), Courses | Keep the field in the SLO pass's reader and file it per course |
| LACCD's class schedule search (PeopleSoft guest), each subject code beside its printed title at the nine LACCD colleges | Found (Sam, 2026-11-26) | Subjects (local subject titles), Courses | Read each college's subject list from the guest search on the runners; file the titles through `kb/_file_found_subject_titles.py` with the page as the finding |
| MAP College Contacts report: IT Contact, Lead Manager, Primary Contact Phone, the VRC official from the MAP cohort application (each with its email) | Found (Sam's screenshot, 2026-11-24); the sync reads the report's other 22 fields | Student-contact routing, the CSM Workspace | Add the fields to `CONTACTS_FIELD_MAP` in `map/sync_map_users.py` after a value-signature probe confirms each exact API name (MAP rejects the whole report on an unknown column), with columns on `map_college_contacts`; the Noncredit CPL Lead field follows when ITPI adds it (Sam is asking Pedro) |
| The Chancellor's Office's CCN templates, the official description and objectives of each common course number | Connected, by hand (2026-12-27; objectives 2026-12-31) | Courses | Read a new number's template when COCI lists it: `python3 kb/_read_ccn_templates.py DIR --fetch` |
| The MAP website's CPL Success Stories page | Connected, by hand (S822) | My CPL Stories | Kristen loads new stories in the manager first, so the page becomes a check, not a source |
| The Ventura district's public course search | Connected, its three colleges read whole (S880, #5603) | Courses (outcomes, objectives) | Its three colleges are live |
| Rio Hondo's program outcomes, section 11 of its catalog | Read once (S880) | Programs (outcomes) | Read it again with the 2027-28 catalog, for the records it leaves empty |
| The public eLumen views of Merced, Glendale, Antelope Valley and Contra Costa | Read once (S880) | Programs (outcomes and state control numbers) | Read each again with the 2027-28 catalog, for the records it leaves empty |
| City College of San Francisco's catalog PDFs, by page | Read in part (S880) | Programs (outcomes) | Read the 2027-28 PDF whole, so no list is cut at a page's end |
| Program pages that print their outcomes away from their courses, eight colleges | Read once (S880) | Programs (outcomes) | Read Hartnell's and Foothill's pages again with the 2027-28 catalogs; the college reader now keeps the other colleges' outcomes with a page's text |
| Sixteen catalogs that print a list of outcomes in each program's own section, read line by line | Read once (S880) | Programs (outcomes) | Read them again with the 2027-28 catalogs, for the records they leave empty |
| The catalogs of 48 more colleges, and the program pages San Diego Mesa and Taft keep beside theirs | Read once (S881) | Programs (outcomes) | Read them again with the 2027-28 catalogs, for the records they leave empty. Cerritos: read its own page of program outcomes when it opens |
| CSU San Bernardino's list of course outline sites | Connected, read once (S880) | Courses | Look a college up here before asking it where its outlines are |
| Cal-JAC's training outlines, five firefighter certificates | Connected, linked from the partner's page (S881) | Credentials, Exhibits, CPL Pathways | Compare each outline's subjects with the matching courses' outcomes, as Certified Welder's are; the Firefighter Journeyperson Certificate has no statewide recommendation yet |
| Colleges' own CPL standing for each course | Found (S880) | Courses, CPL Pathways | Read Madera's report 511 whole, then show Sam what it would add |
| El Camino's one PDF of program outcomes, by department | Read once (S880) | Programs (outcomes) | Read it again when the college prints a new one |
| Department pages that print one list of outcomes: Sierra, Mt. San Jacinto, Victor Valley, Cañada | Read once (S880) | Programs (outcomes) | Read them again with the 2027-28 catalogs, for the records they leave empty |
| Cañada's SLO reports of December 2018, two a department | Read once (S881) | Courses (outcomes) | Ask the college for its current outlines: the reports are eight years old and print no objectives |
| Laney's SLO sheets, one a term since fall 2020 | Read once (S881) | Courses (outcomes) | Read the next term's sheet when the college posts it: it lists courses the district's outline list no longer carries |
| El Camino's SLO reports of 2013 to 2017, and two of its SLO lists of October 2019 | Read once (S881) | Courses (outcomes) | Ask the college for its list of today: the newest of these is seven years old and prints no objectives |
| San Diego College of Continuing Education's outcomes page | Connected, read once; 100 program records live (S880, #5627) | Programs (outcomes) | Read it again when the college reviews its outcomes |
| Colleges' public eLumen view, for program outcomes | Connected, read for two colleges (S880, #5621) | Programs (outcomes) | Read it for a college on eLumen whose catalog prints few or none |

### CPL-AI, the Foundation and ASCCC's certification recommendations
Faculty-reviewed credit recommendations for 115 industry certifications, each paired with courses colleges could
award. Public at https://map.rccd.edu/CPL-AI/ (the catalog at `preview-data/catalog.json`, each pair's full report at
`preview-data/reports/<id>.json`). **Hosted whole, frozen (Sam, 2026-11-06: "make sure we can host all the data,
which for now will not have any further updates. Malone is working on how to integrate the process in MAP"):**
`kb/_harvest_cpl_ai_reports.py` read the catalog and all 33,232 reports once; `kb/_build_cpl_ai_hosted.py` writes
`kb/cpl_ai/hosted/` (an index and one gzipped file per certification, every field, all three tiers), and the Exhibits
tab's **CPL-AI recommendations** view (`#exhibits/cpl-ai`, `exhibits_cpl_ai.js`) reads it. No schedule: the source
publishes no further updates. The Program Requirements dialog still reads `kb/cpl_ai/pairs.json` (tiers 1 and 2,
`kb/_build_cpl_ai.py`, read 2026-10-31). Sierra and the public pages wait on the lead's word (Sheet 147 card 5). Joined
2026-11-06 (`kb/cpl_ai/exhibit_join.json`): 39 of the 115 match a common exhibit exactly, 7 are named under another
exhibit, 8 have a related one, 61 have none. Named by Sam, 2026-11-04; first connected S541 (2026-10-31).

### Credential Engine's top 50
The 50 credentials in the most Credential Registry collections, with their CTDL terms. `kb/_fetch_ce_top50.py` writes
`kb/reference/credential_engine_top50.json` from the Registry's public JSON-LD. Gap: 22 of the 50 have a MAP exhibit
and 28 do not (`kb/reference/credential_engine_top50_map_check.json`); the 28 are the first invitation for faculty
review. Named by Sam, 2026-11-04.

### MIS
The course and student records every college reports to the Chancellor's Office. The course file is read for single
crosswalks (it abbreviates titles, which reads as "none found" when matched naively). Gap: the MAP-to-MIS student match
that would count students with CPL statewide is not built; it falls under the student-detail disclosure ADR. Named by
Sam, 2026-11-04.

### WestEd
The full, current COCI, its work on the Common Course Reference, and reviewers who would propose on COBI's screens
while a curator confirms (Open Asks Sheet 102). Gap: our course list is a MAP export of May 21, 2026 (141,738
courses, 21,761 with no common course yet) and the programs' course lists are of July 16, 2026, and 1,540 courses
that active programs name are not in our list (counted December 30, 2026; 931 of them stood in the state's Fall 2025
course file already). Lane: [`ctdl-partner-exchange`](lanes/ctdl-partner-exchange.md). Named by Sam, 2026-11-04.

### PPM, the Program Pathways Mapper
Program maps colleges publish: each program's courses, term by term. Gap: 3,349 active programs have no record and
3,380 fail a check; a published map is a second reading of the same requirements. A note asking the mapper's team for
access was drafted on 2026-10-17 (`CPLBrain/04-projects/cpl-initiative/20261017_Catalog_Reader_Access_Notes_Draft_1.md`,
section 5); the record does not show it sent. Named by Sam, 2026-11-04.
**Read S745 (2026-11-27, runs 46064228996, 46064419390; `kb/_college_page_read.py` `frame_check`, plan
`kb/college_reads/outside_tools_frame_check.json`):** the directory `programmapper.org/ppm-schools/?search=<college>`
allows framing; each college's map site refuses automated reading (403). A map opens by address
`/pathway/<slug>/?pt=map&year=2026&t[]=1..4` (`&v=1` is Table View). **FINDING** `f-ppm-share-print-403-lockout-s745`:
Share or Print answers 403, and then every map refuses that browser until its site data is cleared (Sam, Firefox and
Edge). Operator: FoundationCCC (KCCD origin; Concentric Sky built it under the KCCD MOU; the RFP #25-006 maintenance
award was not found). **FINDING** `f-ppm-invoke-learning-integration-sam-2026-11-27`: PPM integrates with Invoke
Learning by a per-college API key, and the two collaborate on CPL tools and dashboards. Advisor: Craig Hayward
(`f-ppm-cvc-advisors-hayward-hadsell-sam-2026-11-27`). Sketch: https://claude.ai/artifact/4rRKYwJaeTwXmfiYQ6DW7v
(Bakersfield Welding A.S.).

### ASSIST
Course-to-course articulation from each community college to UC and CSU. Gap: two colleges' courses that articulate
to the same UC or CSU course are a second signal for one common course, and ASSIST supplies the CSU-transferable flag
program requirements need. Connecting takes an API key from ASSIST: institutional requestors first, public access
expected in 2026-27, under its Terms of Use (COBIx's reading of the ASSIST API docs and data governance policy,
2026-11-13, #3220; not verified in the repo). Named by Sam, 2026-11-04.
**Read S745 (2026-11-27):** ASSIST forbids framing (`X-Frame-Options: SAMEORIGIN`). Its public `/api` answers 400 when
loaded directly, but its own page fetches `/api/institutions`, `/api/AcademicYears` (2026-27 = 77),
`/api/agreements?receivingInstitutionId&sendingInstitutionId&academicYearId&categoryCode=major` and
`/api/articulation/Agreements?Key=<key>` (Cerritos 104, CSULB 81). Its AI tool is a chat at
`assist.org/ai-exploration-tool` with no deep link. Systematic use of agreement keys needs the institutional API key.
The read plan `kb/college_reads/assist_agreement_capture.json` sits on branch `claude/assist-capture` (runs
46067598277, 46068149361, 46069112980, 46069814094; no PR). ASSIST names Cerritos LAW 111 where our record has LAW
110; one of them is stale. Sketch: https://claude.ai/artifact/Vi6yN9NUH2cckKJYqt7KxQ (Cerritos Business Administration
2.0 to CSULB Management Option).

### CVC, the California Virtual Campus
The statewide catalog of online courses and its course exchange between colleges. Gap: the exchange's record of which
course one college accepts for another's is a second signal for common courses, and it shows which courses run online.
What the exchange records is this register's reading, to confirm. Named by Sam, 2026-11-04.
**Read S745 (2026-11-27):** the students page allows framing; `search.cvc.edu`'s robots.txt disallows readers. CVC is a
CCCCO grant to Foothill-De Anza; no platform vendor was found publicly. Advisor: Jory Hadsell. Sam: *"cvc chip simple
is fine"*, *"make it Online CVC"*. The sketch waits on his saved ENGL C1000 search (`.mhtml`, private window).

### Common Cloud Data Platform
Where college data comes together for the system. Gap: current sections and enrollments would show which courses and
programs are in use now. Sam named it earlier as part of the scalable catalog read (catalog reading, Common Cloud and
CVC together). Named by Sam, 2026-11-04.

The CCCCO's legislative report under AB 102 (January 28, 2026), as COBIx read it on #3215 and #3220 (not verified in
the repo): 23 colleges onboarded with data refreshed about every 5 minutes (the report does not list which); the
Chancellor's Dashboard complete for that cohort; MIS file generation not fully delivered and the 320 report delayed;
Deliverable 1 (the systemwide lake, documented APIs and onboarding guides) by the end of FY 2027-28, Deliverable 4
(new integrations) and Deliverable 5 (governance and a critical data element catalog). Its success measures name
program mapping, articulation and CPL data, and it says the Program Pathways Mapper's database is being integrated.
Districts join through participation agreements; there is no outside access path yet. Plug-in: the four lakes below,
each its own entry. Plan: a note for the lead to the AI Strategy and Digital Transformation Division asking whether
COBI or MAP can be a Deliverable 4 integration, course and program level only.

### Common Cloud: the Ellucian Insights lake
Each district's lake on the Ellucian track (Banner, Colleague, DegreeWorks and third-party data), feeding Insights
Reporting and the district dashboard; held by the district, built by Ellucian. Gap: sections offered now, enrollment
counts and DegreeWorks program rules would show which programs are in use and how they are built. Plan: ask for a
course, section and program view per district, never student records. Found by COBIx, 2026-11-13 (#3220), in Figure 4
of the report, at Sam's ask (2:25 AM PT).

### Common Cloud: the Ellucian Aggregated Insights lake
The Ellucian-track districts' lakes combined, feeding the unified lake; held by the CO, built by Ellucian. Plan: read
through the unified lake unless it lacks Ellucian-track fields. Found by COBIx, 2026-11-13 (#3220), in Figure 4.

### Common Cloud: the Unified Invoke lake
The statewide lake that combines both tracks and powers the Chancellor's Dashboard (real-time enrollment by region,
program, demographics and services); held by the CO's AI Strategy and Digital Transformation Division, built by Invoke
Learning. Plug-in: program-level enrollment for a completion view, and the natural inbound home for COBI's program
requirements, course descriptions, CPL exhibits and program maps. Plan: propose that integration under Deliverable 4.
Found by COBIx, 2026-11-13 (#3220), in Figure 4.

### Common Cloud: the InvokeClarity lake
Each district's lake on the Invoke track (Oracle PeopleSoft, third-party data, existing MIS and 320 files), feeding the
district dashboard; held by the district, built by Invoke Learning. Plan: a course and section view with a PeopleSoft
district, LACCD first (#3198). Found by COBIx, 2026-11-13 (#3220), in Figure 4.

### COE labor market data
The Centers of Excellence for Labor Market Research's regional occupational demand (coeccc.net, funded by the CCCCO):
9 regions and 4,869 region-occupation rows for 2024-2029 in `kb/reference/coe_occupation_demand_2024_2029.json`,
supplied by the team on September 16, 2026, crossed with each college's programs on September 30 and again on January 2,
2027 (`kb/_build_regional_cpl_opportunity.py`; the older dated crosswalks live in the private bucket `cpl-receipts`). Gap: which
CPL opportunities serve a college's local jobs. The crossing's matches are candidates a person has not reviewed. Plan: refresh to COE's 2025-2030 lookup, add
COE supply by TOP, and confirm the reuse terms for any Lightcast-licensed field. Recorded here by Sky, 2026-11-13
(S647), from #3220; the file itself was connected in September.

### The federal CIP 2020 to SOC 2018 crosswalk
The National Center for Education Statistics and the Bureau of Labor Statistics' table of which programs of study prepare
for which occupations (nces.ed.gov, public, 2020): program codes against the occupation codes that the COE list carries.
Plug-in: a second signal for the match between a college's programs and its region's occupations, which reads titles
alone. Measured January 2, 2027: it names a program for 8,168 pairs of a college and an occupation at 117 colleges; the
match finds 28.0% of them and found 21.8% before its mend, and it backs 63.7% of the program pairs the match makes (31.3%
before). It names transfer degrees too (Biology for food science technicians), so it checks a match and never makes one.
Plan: bring the table in beside the COE list and score a synonym layer on it. Found by Sky, 2027-01-02 (S881).

### CCCStart (formerly CCCApply), the student ID and info layer for MAP
The CO's new application (the Reimagine Apply initiative, operated by the CCC Technology Center, steward to confirm),
rolling out in waves from July 2026 to June 2027 (COBIx's reading of cccco.edu and memo ISTI 26-300-02, #3220; not
verified in the repo). Sam named it a priority API on 2026-11-13: the student ID and info layer for CPL records in MAP,
replacing four paths (parsing the student from the JST, importing from Credit for Being You, manual entry and batch
upload). Student-level records land in MAP under FERPA, consent, a data-sharing agreement and least-privilege fields,
never in COBI (Sam, 2026-11-08); COBI shows connection status and counts. Plan: the lead asks the CO and the
Technology Center for an API or event feed for MAP, the steward named, and its data dictionary. Named by Sam,
2026-11-13, relayed by COBIx on #3220.

### The Foundation's certification skills
The skills each certification teaches, matched to course outcomes. Gap: 39 credentials list their issuer's skills
today, and outcomes are read from 6,095 courses at 8 colleges; skills matched to outcomes would suggest which local
course a credit recommendation should pair with. What the Foundation holds is this register's reading, to confirm.
Named by Sam, 2026-11-04.

### ACE, the new partnership
Sam, 2026-11-04 (S573): *"We have a new partnership with ace I need to get you info on."* ACE's reviews already supply
most of MAP's credit recommendation rows (the military half, lane
[`military-ace-cr-reference`](lanes/military-ace-cr-reference.md)). Steps 2 to 4 wait on the details he shares.

### Joint Services Transcripts through jst.mil, for students who opted in on CCCApply
The funnel the Commons data dashboard counts per college, counts only (Sam, 2026-11-13, #3215): authorized students,
JSTs requested, JSTs received, CPL applied. Its dictionary entry names the fields and today's procedure by hand
([`data_dictionary`](data_dictionary.md#jst-authorizations)).

Sam, 2026-11-08 (S611), background for the KB, *"I need to bring this up to the CO GC freshly as I think it's fallen off the
table"*. CCCApply asks military-connected applicants whether they authorize their college to obtain their JST (the opt-in,
page 164 of the Standard Application Data Dictionary; Sam reviewed the prompt's revision). In June 2026 the CPL Initiative
asked RAD for the opted-in students (minimum fields: college and SSN) to order JSTs and load them into MAP; RAD answered that
colleges already hold the answer through the SuperGlue adaptor and the Tech Center data warehouse. The Department of War's
JST office has indicated system-level ordering is possible. What waits: the CO General Counsel's procedural OK for the CCCCO
(or the Initiative as its designated agent) to order the JSTs and upload them to MAP per college; no data share agreement,
since the student's CCCApply authorization governs (cpl_memory `sam-no-cobi-datashare-review-2026-11-08`). Sam carries it.
Student-level transcripts land in MAP, never COBI (his 2026-11-08 ruling).

### The DAS apprenticeship data, under the CO's MOU with DIR-DAS
Sam, 2026-11-08 (S611). The MOU lets the CO match DAS apprentice records (SSN, status, dates, occupation, veteran flag) with
CCC records for research and aggregate reports only, with no vendor access. The OGC (2026-09-24) drafted a revision extending
disclosure to the CO's designated agents and to districts, so colleges can award apprenticeship CPL; RAD reviews its outdated
program and security terms before it goes to DAS. Sky's read in chat: name the designated agent, keep student-level rows in
MAP and out of COBI, and question adding name and date of birth. Apprenticeship CPL's measure today: `apprenticeship_credits`
(lane [`disposition-grain-student-detail`](lanes/disposition-grain-student-detail.md)).

### Cal-JAC's training outlines, five firefighter certificates
The California Firefighter Joint Apprenticeship Committee prints one training outline for each of its five certificates in
its Rules and Regulations (October 2023, https://caljac.org/wp-content/uploads/2025/11/rules-and-regulations.pdf): academy
subjects, work processes with hours, and topics of related instruction. Found by COBIx and pasted by Sam on 2026-12-31
(https://gist.github.com/cobi-cto/6fa7337dac80fc2b388095fa666b0fa1), with each page number and the college contact. The
pages, hours and links live in `cpl_pathways_partner_facts.js`, read by `#cpl-pathways/partner/cal-jac`. Cal-JAC prints no
separate task books. Plug-in: an outline is the issuer's own list of skills, so faculty can set it beside the outcomes of the
courses that fit (`library/adopt/review_matches.json`). The Firefighter Journeyperson Certificate (page 10) is the one of the
five with no statewide recommendation, while seven colleges give CPL for it.

### Credit for Being You, the student portal's requests
The CO's student portal (https://creditforbeingyou.org/, linked from the public header as *add what you have learned
and request credit*) is the front door a student uses to ask a college for credit; its requests land in MAP as
activity (`docs/map_dataset_spec_for_malone.md` notes that the better the portal performs, the more activity arrives
through it). Found by SkyAerial on 2026-11-06 while mocking the Credential Catalog's *Request an evaluation* route,
which asks a college the same question a portal request asks. Two feeds would matter. What students ask for that no
exhibit covers is the demand signal the statewide priority list would run on (7,401 harvested credentials have no
exhibit today). And a hand-off in the other direction: a catalog row opening the portal with the credential already
named, so the page keeps one intake rather than building a second. Malone holds the portal's data model; the
questions above are his to answer, and a request that the portal expose or accept either is the lead's call.

### The state's license lists, the Department of Insurance's license types first
Each licensing agency in California publishes the licenses it issues; the Department of Insurance's list of license
types (life agent, property and casualty broker-agent, and the rest) is the first to read, because a Pierce College
Articulation Officer's email to Sam named three insurance licenses no record in the Credential Catalog held. The
Catalog's California licenses come today through Credential Engine (source `ca` in `kb/_build_adopt_page.py`), which
does not carry every agency's list. Plug-in: each license type joins the harvested standing as Not yet evaluated, with
the agency as issuer and its lookup page as the link, so a visitor finds it before reaching for *Add your credential*;
the route's verified submissions (`credential_submissions`, DR-32) are the measure of what the lists still miss. Plan:
a public read of each agency's page, scheduled with the harvest, the Department of Insurance first and the Department
of Consumer Affairs' boards next. Found by SkyHarbor on 2026-11-06, from Sam's ask in SkyLantern's run to record them.

### The course outline of record's MQ discipline
Each course outline of record names the Minimum Qualifications discipline or disciplines its faculty must meet; the
college holds it in its curriculum system, and the outline reports the SLO pass already reads print it. San Diego's
All Fields report prints a *Disciplines* or *Minimum Qualification* section, as *Minimum Qualification Biological
Sciences (Masters Required)* on BIOL 100 (`kb/course_outcomes/trial_38350787486/BIOL_100.txt`), which carries the
MQ type too. Plug-in: it is the college's own word on a course's MQ discipline, a second signal beside the M-ID's
Common SUBJ and the TOP vocational flag in the MQ view (`kb/status/mq_view.json`), and the evidence the re-point
re-mint of the folded local codes needs (ACCT courses called Business, LING called Anthropology). Today
`kb/_course_outcomes_read.py` treats the heading as a stop word (`STOP`, `OBJ_STOP`) and keeps nothing under it.
Plan: a public read, the one the SLO pass makes: keep the field beside the outcomes and objectives, filed per course,
then measure how many read outlines carry it. Connect and schedule: the SLO pass's schedule, with the MQ view
reading the filed field. Found by SkyGannet (S717), 2026-11-23, while building the MQ view with Sam.

### LACCD's class schedule search, for local subject titles
The Los Angeles Community College District's guest class search (Oracle PeopleSoft, `mycollege-guest.laccd.edu`,
`COMMUNITY_ACCESS.CLASS_SEARCH`) lists every subject code a college schedules beside its printed title, by campus and
term (`Campus=LAPC`, `strm=2268`, `subj=`, `catalogid=`). Sam found it on 2026-11-26 while working the subject-title
lightning round: a search for OLD ADL 029CE, *Literature and the Human Experience*, at Pierce named the subject Older
Adults, the title the lightning round had guessed. Plug-in: a college's own word on its local subject titles, the
Subjects card's first source for the nine LACCD colleges, and a second signal beside a catalog heading for each
guess the round shows. **Plugged in (#3894):** a runner read the select-subject lookup (one table per term, 216
subjects for all nine colleges, term 2268) and titled 171 of the 212 untitled codes, filed under the rule `schedule`;
87 differ from the catalog, which stands; 41 stay untitled; course descriptions (one page load per class) are not read.
Schedule: the runners' title hunt, once a term. Found by Sam, 2026-11-26; recorded by SkyBrant (S736).

### Cerro Coso's long-term schedule, for its course codes
Cerro Coso Community College's *Long-Term Schedule Effective Fall 2024, Active and Inactive Courses* (a 4-page PDF from
its Excel sheet, course list of July 17, 2024): 459 courses under 53 subjects, each with its division, discipline and
the terms it runs at Bishop, Mammoth, CC-Online, Main Campus and Tehachapi. Every course is SUBJ plus a C-number (ACAD
C070, EMTC C070), which shows COCI's `PHEDC 103` style codes are the letter glued on. Plug-in: a second signal for the
Cerro Coso fold in `kb/_build_coci_lookup.py`, never a title source beyond its codes (it lists inactive courses, and it
prints KINS where COCI keeps PHED). Shared by Sam, 2026-11-27; the file stays with Sam and its note is in the vault,
`raw/2026-11-27-cerro-coso-long-term-schedule-fall-2024.md` (sha256 `fbc085ab...0615f4c`). Recorded by SkyBrant (S736).

### MAP's own TOP code table, for the ids `TOP_Code_Lookup.xlsx` lacks
Found, not connected (S813 SkyKnot, 2026-12-15). The dash maps each credit recommendation's MAP TOP id through
`TOP_Code_Lookup.xlsx`; 58 MAP TOP ids in the data are missing from it (the ten largest: 358, 343, 238, 99, 274, 347,
67, 341, 178, 23), about 940 credit recommendations across 232 college-exhibit pairs, none reading as a GE area, so
they fall to *Not Mapped* on the Discipline card. Plug-in: MAP's own TOP table (id, code, title) beside the lookup in
`excel_to_dashboard.py`. Connection: an ask for a MAP teammate who holds the table, never Sam. Lane:
[`commons`](lanes/commons.md) (#4838).

### MAP's Custom Report with CR IDs
Found, being connected by its holder (Sam, 2026-12-15, in session with S815 SkyRedshank): *"pedro will fix the spacing
stuff today and add the CR IDs to the custom report:)"*. Holder: Pedro, on the MAP team, who builds MAP's Custom
Reports. What it holds: the Custom Report the exhibit audit reads (`CustomReport_latest.json`, not committed) gains each
credit recommendation's MAP id beside its exhibit's local title. Plug-in: the Common CR Reference and the Military (ACE)
CR Reference could key a CR row to MAP's id rather than match its freehand text, a second signal for the CR procedures;
the gap it fills is not yet measured (read a sample once the column appears). Connection: no ask needed, Pedro is
adding it; the next data pull reads it, and `kb/exhibit_title_spacing.json` (#4854) shows his spacing corrections as a
falling count. Lanes: [`cer-procedures`](lanes/cer-procedures.md),
[`common-cr-reference`](lanes/common-cr-reference.md).

### CVC course search, for "Listed on CVC"
Found and connected (Sam, 2026-12-15, in session with S816 SkyDunlin): *"CVC chips on CPL Pathways as a live lookup in
the visitor's browser, with no harvest and nothing stored."* Holder: the California Virtual Campus (CVC) Exchange, at
https://search.cvc.edu/. What it holds: the online courses each college lists for cross-enrollment. `GET
https://search.cvc.edu/api/search.json?query=<course code, no spaces>&university_id=<id>` returns
`{results:[{id:"course-1049277", text:"BIOL120 Introduction To Biological Science"}]}` with
`access-control-allow-origin: *` and no key; a course page is `https://search.cvc.edu/courses/<number>`. Plug-in:
shipped in #4867 (S816), *Listed on CVC* on CPL Pathways course cards and the course sidebar, looked up in the
visitor's browser on sidebar open, hover or focus; the ids are `kb/reference/cvc_college_ids.json` (115 colleges from
CVC's College filter, read 2026-12-15; Calbright, North Orange Continuing Education and San Diego College of Continuing
Education are not in the filter). A harvest was deliberately not built: nothing is stored. Connection: none needed;
`search.cvc.edu` is on the Default cloud environment's allowed hosts (Sam approved, 2026-12-15). Lane:
[`cpl-pathways`](lanes/cpl-pathways.md).

### The CAEP noncredit inventory
Handed over by Sam for the meeting of 2026-11-25 with the CDE Adult Education Office and LWDA (S735); registered by S860,
2026-12-21. Holder: the California Adult Education Program (CAEP). What it holds: 5,332 program records, 3,782 from adult
schools and 1,550 from colleges, at 190 institutions in 72 consortia, each with the program's title, county, region,
consortium, credential named, CIP and training site (the page's own totals, as of its 2026-11-23 export). It is the one
list we hold of what learning partners teach outside a college. **What is on file (S861):** every record, in
`kb/caep_offerings.json`, built by `kb/_build_caep_offerings.py` from the workbook Sam handed over on 2026-12-21. The
descriptions (5,272 of the 5,332 have one) are in `kb/caep_descriptions.json`. Sam, 2026-12-22, approved publishing all of it:
staff names, their emails and phone numbers are taken out by the vault's `build_descriptions.py`, and an office inbox may
stay. The export has none: its three emails each belonged to a named person. The workbook itself stays in the private vault. The Commons list *Learning partner offerings (CAEP)* (`#commons/lists/offerings`) shows them; the 2,049 national
online catalog listings (ed2go, UGotClass) start hidden, with a filter that shows them (Sam, 2026-12-21). Plug-in: a learning partner offerings collection in the Commons, beside each college's own noncredit programs;
it would feed the Credentials list (which partner prepares for which credential) and the Exhibits list (which partner's
program could carry credit). Connection: a new export replaces this one by date, through the vault's
`build_offerings.py` and `build_descriptions.py`, then the build above. Lane: [`nc-learning-partners`](lanes/nc-learning-partners.md).

### WestEd's environmental scan of datasets and connections
Sam, 2026-11-04 (S573): *"west ed has a whole environmental scan of datasets and connections I need to feed to you."*
When it arrives, each dataset it names gets its own entry here and walks the four steps; a dataset already listed
gains what the scan says about it.

### The MAP website's CPL Success Stories page
Found by SkyDunlin on 2026-12-16 (S822), on Sam's ask: *"we also have some new stories on the map website that aren't in
the list yet. is there already an easy way to bring those in?"* The page (https://map.rccd.edu/cplstories/, WordPress page
5693, read through `/wp-json/wp/v2/pages/5693`) keeps its cards (name, college, credits, credit type, path, description,
quote, photo address) in a `var students` list inside a base64 raw-HTML block. `scripts/stories_from_map_website.js` reads
it, compares names with `cpl_stories` and prints the missing stories as Draft rows; a session runs the INSERT (receipts
under `kb/receipts/stories_web/`). The photos sit on staging2.map.rccd.edu, which a cloud session's network does not allow.
Sam, same message: *"kristen will be managing this page and will begin loading any new stories to the manager before
anywhere else, so this will be resolved soon"*, so the read is a check for drift, with no schedule. Lane:
[`my-cpl-stories`](lanes/my-cpl-stories.md).

### The Ventura district's public course search
Found by COBIx (#4449, 2026-12-09); read by Sky 880 on 2026-12-27. Holder: the Ventura County Community College District,
at https://catalog.vcccd.edu/course-search/. What it holds: every active outline at Ventura, Moorpark and Oxnard, with its
description, outcomes, objectives, control number and start term. Its robots.txt allows the search and closes `/js/`,
`/search/` and `/pdf/`. Plug-in: outcomes and objectives for about 2,200 courses that had none, flag
`source_vcccd_course_search`, confidence 85. Connection: none needed; `kb/_vcccd_course_search_read.py` (#5603) asks for
one course every few seconds and has read all 2,363. Lane:
[`program-requirements-harvest`](lanes/program-requirements-harvest.md).

### The Chancellor's Office's CCN templates
Found by a Sky 880 helper, 2026-12-27, for Sam's ruling that a C-ID or CCN course shows the official text. Holder: the
Chancellor's Office, on its course outline of record page
(https://www.cccco.edu/About-Us/Chancellors-Office/Divisions/Educational-Services-and-Support/course-outline-of-records-submission/).
What it holds: one PDF per common course number, whose identical elements were *"established by the discipline faculty and
the Academic Senate"* (the page's words): title, description, topics and objectives. The page listed 66 that day, all 58
numbers COCI lists and 8 more. Plug-in: the official description of every CCN course, where the pages had shown one college's
text. Its objectives, read by Sky 881 (2026-12-31), fill in where a college has filed none for a common course, labeled as
the statewide course outline's (`kb/_statewide_objectives.py`). The topics are not read yet. Connection: none needed; `kb/_read_ccn_templates.py` reads the page by hand,
and `--check` compares the file with the PDFs.

### Rio Hondo's program outcomes, section 11 of its catalog
Found by Sky 880, 2026-12-27. Holder: the college, in its public curriQunet catalog,
https://riohondo.curriqunet.com/catalog/alias/riohondocatalog/iq/22171. What it holds: every program's outcomes on one
page, under a line for the program and its award (*ADMINISTRATION OF JUSTICE – AS DEGREE*). The program pages print
none. Plug-in: 932 outcomes for 212 of the college's 295 program records, none of which held any (as of 2026-12-27, from
the receipt); it prints none for the others, which stand in `rechecks` of `kb/program_outcomes_leads.json`. Connection:
one page read through `kb/_college_page_read.py` (run 52159988192), filed by `kb/_program_outcomes_printed.py`. Lane:
[`program-requirements-harvest`](lanes/program-requirements-harvest.md).

### The public eLumen views of Merced, Glendale, Antelope Valley and Contra Costa
Found by Sky 880, 2026-12-27. Holders: the colleges, each at its own address with no sign-in:
https://mccd.elumenapp.com/public/ (Merced), https://glendale.elumenapp.com/public/, https://avc.elumenapp.com/public/
(Antelope Valley) and https://ccc.elumenapp.com/public/ (Contra Costa). De Anza's (https://deanza.elumenapp.com/public/)
and Santiago Canyon's (https://sccollege.elumenapp.com/public/) were read before them. What they hold: each program with
its award, its state control number and its outcomes, so a set meets its record by number. Plug-in: 1703 outcomes for
469 records of the four that held none (as of 2026-12-27, from the receipts): the outcomes themselves where the
catalog's pages do not show them (Merced) or keep them on another tab (Glendale), and a second signal beside the
catalog's own page at the other two. Connection: `kb/_elumen_guest_programs.py`, by hand; its `TENANTS` names the
colleges. Lane: [`program-requirements-harvest`](lanes/program-requirements-harvest.md).

### City College of San Francisco's catalog PDFs, by page
Found by Sky 880, 2026-12-27. Holder: the college; the 2026-27 edition is
https://www.ccsf.edu/sites/default/files/2026/document/ccsf-catalog-2026-27.pdf. What it holds: a list of learning
outcomes above each program's courses, sometimes a page before the one a record names. Five programs stand in the
2025-26 edition only. Plug-in: 209 outcomes for 46 records that held none (as of 2026-12-27, from the receipt).
Connection: page reads through `kb/_college_page_read.py`, filed by `kb/_program_outcomes_printed.py`. Lane:
[`program-requirements-harvest`](lanes/program-requirements-harvest.md).

### Program pages that print their outcomes away from their courses
Found by Sky 880, 2026-12-27. Holders: the colleges, in their own catalogs. Reedley, Merritt, Santa Ana, Cuesta, Irvine
Valley and Feather River print a program's outcomes in its curriQunet entry, five of the six in a Summary tab, and Santa
Ana's entries give the state control number too; Hartnell on the program's General tab; Foothill in one set above all of
a program's awards. The college reader kept the text around the courses and lost them. Plug-in: 2459 outcomes for 585
records that held none (as of 2026-12-27, from the receipts). Connection: one read of each page through
`kb/_college_page_read.py` (`cq_outcomes` reads a curriQunet entry), filed by `kb/_program_outcomes_printed.py`.
`kb/reference/college_collection_paths.json` names each college's page. Lane:
[`program-requirements-harvest`](lanes/program-requirements-harvest.md).

### CSU San Bernardino's list of course outline sites
Found by Sky 880 in a web search, 2026-12-27. Holder: the articulation office at California State University, San
Bernardino, at https://www.csusb.edu/ciac/external-resources/course-outlines. What it holds: where each community college
posts its course outlines, one link a college. It gave College of the Canyons' public eLumen page, one of the 26 colleges with
no outcomes on file. An entry can be old: for the Yuba district it names a search that no longer answers, and Yuba's own
curriculum page gave the current address. Plug-in: a second place to look before a college is asked for its
address. Connection: one page read through `kb/_college_page_read.py`, by hand; the read is on
`claude/pages-outline-leads-s880`. Lane: [`program-requirements-harvest`](lanes/program-requirements-harvest.md).

### Colleges' own CPL standing for each course
Found by Sky 880 while reading Madera's outlines, 2026-12-27. Holders: the colleges, on their public curriQunet sites. What
it holds: whether a course is open to credit for prior learning. Madera prints *Credit for Prior Learning Addendum*, Yes or
No, on each outline and in its report 511; San Jose City has report 276 (845 rows); Las Positas has *CPL Request*, report
517 (944 rows). Plug-in: a college's own word beside each course in CPL Pathways and the Courses list. Connection: none
needed to read. Nothing is loaded or shown; whether to show it is Sam's call. Lane:
[`program-requirements-harvest`](lanes/program-requirements-harvest.md).

### El Camino's one PDF of program outcomes, by department
Found by Sky 880, 2026-12-27. Holder: the college's outcomes office, at
https://www.elcamino.edu/academics/slo/docs/Program%20Student%20Learning%20Outcomes.pdf (24 pages). What it holds: 72
lists of outcomes for departments, and none for a single program. The office's page also links one statement a department;
the two that were opened answer 404. Plug-in: 377 outcomes for 148 of the college's 162 program records, none of which held
any (as of 2026-12-28, from the receipt). The catalog's page of degrees and certificates by division,
http://catalog.elcamino.edu/content.php?catoid=13&navoid=879, says which department a program is in. Connection: one read
of the PDF and one of that page through `kb/_college_page_read.py` (runs 52311035822 and 52312957149), filed by
`kb/_program_outcomes_printed.py`. Lane: [`program-requirements-harvest`](lanes/program-requirements-harvest.md).

### Department pages that print one list of outcomes
Found by Sky 880, 2026-12-27. Holders: the colleges. Sierra (https://catalog.sierracollege.edu/departments/), Mt. San Jacinto
(https://catalog.msjc.edu/instructional-programs/) and Victor Valley (https://catalog.vvc.edu/degrees-certificates/) print
the list in a tab of the department's catalog page. Cañada prints it on the department's page of its own site
(https://canadacollege.edu/business/index.php is one); its catalog's robots.txt refuses automated reads. What they hold: one
list for a department's programs together. Each of Victor Valley's pages but one says that the list applies to all the
department's certificates and degrees. Plug-in: 2,289 outcomes for 401 records of the four that held none (as of 2026-12-28,
from the receipts), nearly all under the flag `outcomes_set_by_the_department`. Connection: one read of each page through
`kb/_college_page_read.py`, filed by `kb/_program_outcomes_printed.py`. `kb/reference/college_collection_paths.json` names each
college's page. Lane: [`program-requirements-harvest`](lanes/program-requirements-harvest.md).

### Sixteen catalogs that print a list in each program's own section
Found by Sky 880, 2026-12-30. Holders: the colleges, in their 2026-27 catalogs. Los Angeles Trade-Technical, Shasta, Los Angeles
Pierce, Cosumnes River, Santa Rosa, Ohlone, Sacramento City, Copper Mountain and Mendocino print the list in a PDF; San Diego
City, College of San Mateo, MiraCosta, Allan Hancock, Imperial Valley, San Diego Miramar and Norco print it on a web page.
What they hold: a list for most programs, in a layout that differs by college. The college reader took the courses and left
the list. A session read each list by eye, and `kb/program_outcomes_places/<slug>.json` names the lines it stands on, the
record it is for, and the reason for each record that takes none. Plug-in: 741 outcomes for 151 records that held none, and
65 records left empty (as of 2026-12-30, from the receipts). Connection: one read of each page through
`kb/_college_page_read.py`, filed by `kb/_program_outcomes_printed.py`, which stops when a page no longer holds what the
places file says. `kb/reference/college_collection_paths.json` names each college's page. Lane:
[`program-requirements-harvest`](lanes/program-requirements-harvest.md).

### The catalogs of 48 more colleges, and two colleges' own program pages
Found by Sky 881, 2026-12-31. Holders: the colleges, in their 2026-27 catalogs (`ROUND_7` in `kb/_program_outcomes_printed.py`
names them). San Diego Mesa and Taft print no outcomes for these programs in the catalog. Each prints a list on its own page
of the program or its field, at www.sdmesa.edu and www.taftcollege.edu/o/academics, and these seven pages name no catalog
year. What they hold: at 28 of the colleges, a list for some of the programs whose records held none. Plug-in: 520 outcomes
for 128 records, and 199 records left empty (as of 2026-12-31, from the receipts). Mt. San Antonio (92), Palomar (23),
Cerritos (13) and Compton (10) hold most of the empty ones. Connection: the one the sixteen catalogs above have. Two sites
were not read. Cerritos's page of program outcomes (www.cerritos.edu/academics/academic-affairs/slo/pslo-statements.htm)
reset the connection three times, and Monterey Peninsula's catalog asks each visitor to pass a bot check.
`kb/reference/college_collection_paths.json` names each college's page. Lane:
[`program-requirements-harvest`](lanes/program-requirements-harvest.md).

### Cañada's SLO reports, two a department
Found by Sky 881, 2027-01-01. Holder: the college's assessment office, at https://canadacollege.edu/assessmentsloplo/plos.php,
one public page that links 35 PDF reports of December 2018. What they hold: the student learning outcomes of 340 courses, by
department, each set beside the college's or a program's outcomes. They print no objectives. The college keeps its course
outlines in the San Mateo district's curriculum system, whose robots.txt closes it to automated reading
(`kb/reference/blocked_hosts.json`), and the office's 42 three-year assessment plans for 2026 to 2029 name the courses
without the words of an outcome. Plug-in: SLOs for 307 of the college's courses, 207 of them on an Active program that held
none (as of 2027-01-01, from the filed read), under the flag `slo_report_2018` and at confidence 25 to 55 by how well the two
titles agree. Connection: `catalog=ca_ada` in `kb/_course_outcomes_read.py` reads the page and its reports once
(`kb/_course_outcomes_canada.py`). Plan: [`objectives_slos_push_plan`](../plans/objectives_slos_push_plan.md).

### Laney's SLO sheets, one a term
Found by Sky 881, 2027-01-01. Holder: the college's learning assessment committee, at
https://laney.edu/sharedgovernance/learning-assessment-committee, one public page that links an Excel sheet for each term since
fall 2020. What the sheet of October 20, 2025 holds: about 3,100 student learning outcomes, one a line, each beside its subject
and course number. It prints no course title and no objectives. Measured against the 25 courses whose outline was read the same
day: the same SLOs, word for word, in all 25. Plug-in: SLOs for the 78 of Laney's courses on an Active program that hold none and
have no current outline (as of 2027-01-01), under the flag `slo_sheet_2025` and at confidence 60. Connection: a page read by hand
(run 53135403543); the filed read is `kb/course_outcomes/laney_slo_sheet/`. Plan:
[`objectives_slos_push_plan`](../plans/objectives_slos_push_plan.md).

### El Camino's SLO reports of 2013 to 2017, and its lists of October 2019
Found by Sky 881, 2027-01-01. Holder: the college's outcomes office, at
https://www.elcamino.edu/academics/outcomes/course-level-learning-outcomes/slo-assessment-reports.php, one public page that
links a PDF for each department and term from fall 2013 to fall 2017 (128 opened). What they hold: the student learning
outcomes of each course assessed that term, beside results that name staff, which are never filed. They print no objectives,
and a report can hold some of a course's outcomes. In October 2019 the college printed a fuller list, one PDF a department.
Those addresses answer 404 today, and the Internet Archive lists copies of 58. Two are read, History and Business; the archive
then refused the connection ([`blocked_sources`](blocked_sources.md)), so nobody has read the other 56. Measured: of the 37
outcomes the reports print for 14 courses on those two lists, 35 stood there word for word. Plug-in: outcomes for 87 of the
college's courses on an Active program that held none (as of 2027-01-01, from the filed reads): 71 from the reports, under the
flag `slo_reports_2013_2017` and at confidence 20 to 50 by how well the two titles agree, and 16 from the lists, under
`slo_list_2019` and at 55. Connection: pages read by hand (runs 53148165206 and 53151679415); the filed reads are in
`kb/course_outcomes/el_camino_slo_reports/`. Plan: [`objectives_slos_push_plan`](../plans/objectives_slos_push_plan.md).

### San Diego College of Continuing Education's outcomes page
Found by Sky 880 on 2026-12-27, after its course outlines turned out to print no outcomes. Holder: the college, at
https://slo.sdcce.edu/, one public page. What it holds: 35 program outcomes under ten departments (Automotive, Skilled
and Technical Trades; Business, Computers and Information Technology; Child Development; and seven more).
They belong to a department and not to one program. Plug-in: its 100 program records took them on December 27 (322
outcomes, #5627), with the flag `outcomes_set_by_the_department` and confidence 50, or 30 for the four the page does not
name. Connection: one page read through `kb/_college_page_read.py` (run 52151792359). Its course outcomes sit in an assessment system that
looks to need a sign-in, so nobody tried it. Lane: [`program-requirements-harvest`](lanes/program-requirements-harvest.md).

### Compton College's public outline search
Found by Sky 881 on 2027-01-01, after its eLumen guest view listed no outline. Holder: the college, in CurriQunet, at
https://compton.curriqunet.com/. What it holds: 717 active courses, each with its outline of record (report 144, marked
public); 530 of the 542 course codes the program records name have one. Plug-in: SLOs for 490 courses and objectives for 526, in
`kb/course_outcomes/compton/`. The form prints "Lecture" or "Lab" before each objective; `kb/_course_outcomes_headings.py`
takes those labels out. Connection: `kb/_course_outline_index.py` (run 53172763196) and `kb/_course_outcomes_read.py` (run
53173824932). Plan: [`objectives_slos_push_plan`](../plans/objectives_slos_push_plan.md).

### Colleges' public eLumen view, for program outcomes
Found by Sky 880 on 2026-12-27 (runs 52159988192 and 52160388336). Holder: each college that keeps its curriculum in
eLumen and opens it to the public. What it holds: every program with its state control number, its award and its learning
outcomes. Santiago Canyon's catalog prints the outcomes of one program in 254, and this view answers for each. Plug-in:
251 records at Santiago Canyon took theirs from it, and it settled which set belongs to which certificate at De Anza,
where one page serves seven (#5621, #5626). Connection: `python3 kb/_elumen_guest_programs.py --tenant <tenant>`, one
college at a time, robots.txt first; it keeps the program's own fields and no one's name. Its course side is
`kb/_laccd_elumen_read.py`. Lane: [`program-requirements-harvest`](lanes/program-requirements-harvest.md).
