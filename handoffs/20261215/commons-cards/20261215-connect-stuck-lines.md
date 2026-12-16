# Connect: stuck lines on current origin/main (Dec 15, 2026)

Prepared Dec 15, 2026, about 4:50 PM PT, by Connect. Read-only: nothing pushed, no PR, nobody contacted, no ASSIST API call.
Source: origin/main **856f361836** (Dec 15, 2026, 3:35 PM PT), fetched first. Files were read from `git archive` copies in
/workspace/connect-notes/_main/ and from the repo with `git show origin/main:<path>`; line numbers below are origin/main's.
Skills loaded first: cobix, unblock. Angles tried per stuck item are named under each item.

## 0. The lines I found (file and line)

Grep of origin/main for "needs action", "waits on", "not measured yet", "TBA" and for unclear wording, kept to what Connect owns.
(The 149 TBA/waits-on matches elsewhere in commons_front.js are mechanisms that fall back to TBA when a file is unread, or other bots' cards; not listed.)

| # | File:line | What it says today |
|---|---|---|
| 1 | commons_front.js:4363 | PPM priority line: "...an access note was drafted October 17, 2026 and is not recorded as sent" |
| 2 | commons_front.js:4364 | CVC priority line: "...so the address for one course waits on CVC" |
| 3 | commons_front.js:4365 | ASSIST priority line: "...articulation agreements need an institutional API key, not yet requested" |
| 4 | commons_front.js:4369 (and 4430-4432, 4473) | Blocked list: "ACE recommendation text ... fetched nightly, not stored · ask COBI · 25,984 rows"; CR card line "we do not save it yet" |
| 5 | commons_front.js:4370 | Blocked list: "MAP CR ID · missing from the MAP report view we sync from · raised with the CPL team" |
| 6 | commons_front.js:4371-4372, 4441-4443 | Sign-in line and card sub line: "2 curriculum systems behind sign-ins: Pasadena City College, CourseLeaf CIM; Victor Valley College, CurrIQunet" |
| 7 | commons_front.js:4375 | APIs line: "Credential Engine ID (CTID) ... · ask Malone" (a person's name in public wording) |
| 8 | commons_front.js:4376, 4377 | APIs lines: "work at CCSF"; "eLumen catalog API ... · would help" |
| 9 | commons_front.js:4473 | Method paragraph: same stale sentences as 4, 5, 6 plus "Malone's new MAP exhibit module" and "Ask Malone whether..." (two more names), the CCSF sentence, the Nov 19 literal `noDescription` (line 87: 6,373) |
| 10 | kb/reference/commons_card_goals.json:94, 95 | Interconnectivity goal lines "Ruled not needed" and "Blocked": `"not_measured": true` (reads "not measured yet" on the card and in kb/status/priority_items.json card_items) |
| 11 | kb/cdc_integrations.json:43 (note of comis_datamart) | "The workflow ... has not yet succeeded: its three runs (2026-07-16) failed" |
| 12 | kb/cdc_integrations.json:52 (comis_awards) | "The drafted request is not in this repo or the vault, so its link is not recorded." |
| 13 | kb/cdc_integrations.json:80, 84, 88, 92 (assist, ppm, cvc, credential_registry), 101 (curriculum_system_api per college) | "not yet requested"; "not recorded as sent"; "waits on CVC"; "waits on the MAP team's lead"; "Not recorded; MAP confirms which colleges it connects" |
| 14 | commons_front.js:1940-1946 (the "signin" job, Connect: needs action) | holds line (1944) and cobiLine (1946) "you ruled each" |
| 15 | commons_front.js:3855-3873 (state rule) | 14 of 15 jobs in kb/status/priority_items.json read "Connect: waits on Collect/Curate" |

## 1. Cleared or measured (with numbers and sources)

**Interconnectivity card numbers are no longer literals.** The old "1 of 4" and "3 blocked" literals are gone (guard test tests/commons_card_goals.test.js:70-71).
The card now reads: headline **5 of 16** datasets live, pill **11 not live**, "3 blocked connections", "4 APIs that would help", "3 priority connections"
(commons_front.js:4361-4377, 4439-4447; registry kb/status/cdc_integrations.json, updated 2026-12-02, counts live 5 / in progress 1 / proposed 8 / not started 2 = 16).
The 16 entries include ASSIST, PPM, CVC, Credential Registry and eTranscript, so the "5 of 16" I proposed on Dec 2 is what the card now shows.
Live five: MAP custom-report API, COCI, C-ID, LACCD outline library (9,833 outlines), eLumen guest sign-in.

**Citrus and Gavilan have left group H.** kb/status/commons_data.json (written 2026-12-15 13:38 UTC = 5:38 AM PT), cor_needed groups:
- Group H ("Behind a sign-in, refused, or unreachable") is now **5 colleges, 3,536 courses**.
- Citrus College: now in group K "on file" with **982 of 1,007** Active courses' objectives, 0 SLOs ("the outline prints none"). Objectives loaded in #4390.
- Gavilan College: now in group L "on file, gap": **499 of 552** with SLOs, 438 with objectives, 53 still without.
- The census row for Citrus still says sign_in (census run 49204036771, Dec 13, 8:59 PM PT) because it reads the CIM host, not the public catalog. That does not matter now: the card's list counts only group H rows.

**Three of the five group-H colleges are false blocks (found today).** See section 2 for the side-by-side. Live checks Dec 15, plain GETs, no sign-in crossed:
- Victor Valley College (842 courses): public CurrIQunet course-outline reports answer with no sign-in. 4 of 4 sampled (entity ids 7049, 7050, 7100, 7200) returned a full course outline whose text has "Student Learning Outcomes" and "Objectives" headings.
- Napa Valley College (445 courses): the college's own page lists **711 unique public PDF outlines across 75 departments** (712 links, 1 duplicate); a sampled PDF (ACCT 125) prints "Student Learning Outcomes" and "Course Objectives".
- Copper Mountain College (192 courses): public CurrIQunet course-outline reports answer with no sign-in (course ids 1, 2, 50 of the Course Outline report); all three show "Student Learning Outcomes"; objectives headings show in 2 of the 3.
- Together those three are **1,479 of group H's 3,536 courses**.

**ACE recommendation text is stored, not "not stored".** Supabase project "Work Plan", table map_ace_catalog_cr (S678, #3468; nightly load from .github/workflows/map-custom-report-load.yml): **105,412 rows, 26,366 exhibits, first seen 2026-11-18, last seen 2026-12-14** (read-only count). Coverage against the nightly college CR pull (stg_map_college_cr_unit): **6,724 of 7,170 exhibits (93.8%)** have ACE text stored; **29,496 of 30,608** exhibit-plus-wording pairs (96.4%) sit under an exhibit with stored ACE text. (Exhibit-level presence, not a text match; the staging pull is a snapshot.) The "25,984 rows" is still the Nov 19 literal (commons_front.js:82); I could not re-measure it because the cr_inventory table is not on main.

**CVC is live.** #4867 merged today (6493abdd9c, Dec 15, 10:41 AM PT): "Listed on CVC" on CPL Pathways cards and sidebar, a lookup in the visitor's browser, nothing stored; kb/reference/cvc_college_ids.json holds **115 colleges' ids**, 3 not in CVC's filter (Calbright College Credit, North Orange Continuing Education, San Diego College of Continuing Education); 67 tests. The card line (4364) and registry status (proposed) are stale. I did not call search.cvc.edu (its robots file asks readers to stay out).

**The MAP CR ID is on its way.** docs/reference/data_sources.md:300-309 (Dec 15): the MAP team is adding the CR IDs to the custom report; "the next data pull reads it". Today the staging table stg_map_college_cr_unit has 13 columns and none is a CR id, and no table column on the project matches "cr_id", so it is not in yet. The card's "raised with the CPL team" is stale.

**COMIS Data Mart workflow now has a success.** program-course-fetch.yml: run 49140859548, workflow_dispatch, **success**, Dec 13, 2026, 9:30 AM PT (after #4727 fixed the fetcher; four earlier runs that morning and three on 2026-07-16 failed). The weekly cron is still commented out (workflow lines 34-38). The registry note (43) says no run has succeeded.

**Curriculum-system coverage, measured (census run 49204036771, Dec 13, 8:59 PM PT, 118 colleges):** by system: CurrIQunet 33, eLumen 20, CurricUNET 5, CourseLeaf CIM 3, Coursedog 2, none found 55. By access: public 54, sign_in 4, refused 2, unreached 3, not found 55. CurrIQunet colleges with a public outline-report address on file: **26 of 33**. eLumen: 20 of 20 public, 16 list-only, 4 with outlines (2 with SLOs).

**Check ASSIST v2.** Not merged and no open PR (GitHub search: no open PR mentioning ASSIST; origin/main has no assist_cb05_transfer_status.js or assist_institutions.js). Clarity's Cerritos showcase landed Dec 9 (#4440, Rev 52). I found no sign of the "panel cleanup" on main. The patch (f902bb6dce) still applies: `git apply --check` against origin/main 856f361836 on cpl_pathways.js, pages_allowlist.txt and codeql-config.yml reported no conflicts, even with CVC's #4867 touching cpl_pathways.js and the allowlist (I did not run the test suite).

**ASSIST key request.** No sign it went out: no mention in the repo, the vault (/workspace/cplbrain, pulled to d32ac38) or this bot's inboxes (none enabled). The PPM access note (Oct 17 draft) is likewise not recorded as sent.

**PPM, partial measure.** PPM's public sitemap (programmapper.org/school-sitemap.xml, robots allows it) lists **79 school pages**. By name, 7 are CSU, 2 UC and 6 are outside California, leaving **64** that look like California community colleges (may include a duplicate or two; not yet matched against our 116). I did not call any college's map site (they refuse readers).

**Priority sidebar.** kb/status/priority_items.json (generated 2026-12-15 15:08 UTC) job "signin": n 2, owner "CPL curator (asks the college for access)", Connect: needs action; Sam acted Dec 7 (Pasadena request; Citrus and Gavilan handled). Colleges in its "export request went out" park list include Copper Mountain and Ohlone.

## 2. Still stuck, with side-by-side evidence

**A. Pasadena City College, a real sign-in (1,318 courses). Confirmed.** Angles tried: (1) live GET of https://pasadena-next.courseleaf.com/courseadmin/ today redirects to login.microsoftonline.com/9ce50fa6-…/saml2 "Sign in to your account" (matches census run 49204036771); (2) public catalog https://curriculum.pasadena.edu/ answers (200) with course descriptions (/course-descriptions/acct/), but the ACCT page has no outcomes or objectives wording, and /course-outlines/ and /courses/ return 404; (3) side by side with Citrus: Citrus's public catalog host serves /course-outlines/<SUBJ>-<NUM>/ with objectives; Pasadena's catalog host has no such path. Cause is real: outlines are only in the sign-in system. Next: the college's reply to Sam's Dec 7 request (priority_items: "waiting on Pasadena City College's reply"). Nothing more I can do without crossing the sign-in.

**B. Victor Valley College: the card says "behind a sign-in"; the live record says public.**

| | Card / census | Live record |
|---|---|---|
| Dec 6 census (run 47686965019) | access public, outline URL https://victorvalley.curriqunet.com/DynamicReports/AllFieldsReportByEntity/7049?entityType=Course&reportId=270 | same URL today returns "Course Outline AGNR 050 - Innovations in Sustainable Agriculture and Horticulture", no redirect |
| Dec 14 census (run 49204036771) | access sign_in, outline URL none; host title "Dashboard" | the dashboard root page now loads a Cloudflare Turnstile script (https://victorvalley.curriqunet.com/ HTML); the report pages do not |
| card sub line (4441-4443) | "2 curriculum systems behind sign-ins" | 1 real (Pasadena) |
Angles tried: side by side (Dec 6 vs Dec 14 census row, same host); real examples (4 outline ids, 0 redirects); change one input (root page vs report URL). Likely cause (not proven): the census's start page, the dashboard, now sits behind a challenge page and is classed as a sign-in; the public reports behind it were never blocked. Berkeley City College shows the same split in the same census (access sign_in, outline read OK).
Fix is Sky's: re-point the census at the public report address and load the outlines (For Sky note below).

**C. Napa Valley College and Copper Mountain College: "refused automated reading" / "refused".** Side by side: census recorded the CIM host nextcat.napavalley.edu/courseadmin (401 today) and cmccd.curriqunet.com (root redirects to /Account/Logon). The outlines are elsewhere and public: Napa's own page https://www.napavalley.edu/programs-and-academics/academic-affairs/academic-senate/committees/course-outlines-of-record/index.html (711 PDFs, found in the census row's own evidence list, which already named it); Copper Mountain's https://cmccd.curriqunet.com/Report/Course/GetReport/<id>?reportId=148 (Course Outline). Copper Mountain is also on the sidebar's "your export request went out; waiting on the college" park list (priority_items stuck/parked export, n 7), so a request may be pending for something already public.

**D. Ohlone College (739 courses): unreached, not yet confirmed either way.** Census says CurricUNET "unreached" (Dec 6: refused). Today https://www.curricunet.com/ohlone/ and /search/course/ answer 200 with a public course search form (status, number, title, department); one GET of the search results timed out, and my tool cannot POST. So the "unreached" reading looks wrong but I did not reach an outline. Angles: live fetch, one changed input (results URL), form read. Needs a browser capture (Sky's capture path), not a sign-in.

**E. MAP CR ID, waiting on the MAP team's next pull.** Card says "missing ... raised with the CPL team"; record (data_sources.md:300) says it is being added Dec 15. Staging table has no CR id column yet. Not blocked; unmeasurable until a pull carries it.

**F. ASSIST key request and PPM access note: not recorded as sent.** Evidence in section 1. Only Sam can send.

**G. Credential Registry (registry line 92): "waits on the MAP team's lead for Credential Engine".** No record of a lead in repo or vault. Needs the MAP team.

**H. Curriculum system APIs, per-college "none known" (registry line 101).** The census measures systems in use (above) but not which a MAP connection reaches; only the MAP team can confirm.

**I. COMIS program awards (registry line 52).** The request link is still not recorded; the Nov 14 session note (07-session-notes/2026-11-14-s653-...md:93) lists it as a hand-off. Not in repo or vault.

**J. Not measured, and why.** "Active courses with no COCI description" (literal 6,373, Nov 19, line 87): the committed lookup rows have no Active flag I can rely on, so I did not re-count. "Ruled not needed": the registry has only four statuses (live, in progress, proposed, not started); none is "not needed", so it is 0 by construction.

## 3. Exact wording

Rules applied: no people's names on public lines; every figure from a file or page above. "→" is old → new.

**commons_front.js**
- **4364** (CVC): "...its course search (search.cvc.edu) asks automated readers to stay out, so the address for one course waits on CVC" → "...live: \"Listed on CVC\" shows on CPL Pathways cards and the course sidebar, looked up in the visitor's browser with nothing stored (December 15, 2026) · 115 colleges have a CVC id, 3 are not in CVC's college filter · CVC's course search asks automated readers to stay out, so COBI does not read it". Also move this line out of the "in progress" count: PRIORITY.length (4361-4366) becomes 2 if CVC is counted live.
- **4363** (PPM): keep. Add after the Oct 17 clause, only once matched by name: "· PPM's public school list names about 64 California community colleges (count by name, not yet matched to our 116)". Until matched, no change.
- **4365** (ASSIST): "...articulation agreements need an institutional API key, not yet requested" → "...articulation agreements need an institutional API key; the request is drafted and not recorded as sent · a Check ASSIST link-out that stores no ASSIST data is reviewed and waits on a merge".
- **4369**: delete the whole line "ACE recommendation text (CreditRecommendation column) · fetched nightly, not stored · ask COBI · 25,984 rows" from BLOCKED (the card then lists 2).
- **4370**: "MAP CR ID · missing from the MAP report view we sync from · raised with the CPL team" → "MAP CR ID · not yet in the MAP report view we sync from · the MAP team is adding it to the custom report (December 15, 2026); we read a sample when the column appears".
- **4375**: "...· ask Malone" → "...· ask the MAP team".
- **4376**: "curriQunet/CurricUNET public report endpoints · work at CCSF" → "CurrIQunet and CurricUNET public report endpoints · public course-outline reports already answer at 26 of 33 CurrIQunet colleges (census, December 13, 2026); a documented API would still help · work under way at City College of San Francisco".
- **4377**: "eLumen catalog API (eLumen, a curriculum system some colleges use) · would help" → "eLumen catalog API (eLumen, a curriculum system some colleges use) · 20 colleges' catalogs answer in public but 16 list courses only; the Los Angeles district's outline library is already live".
- **4430-4432** (Credit Recommendations, Connect stage; Curate owns it, flagging): name "ACE's recommendation text saved", fig "25,984 rows wait", line "MAP already sends ACE's recommendation text nightly; we do not save it yet.", next "ask COBI to save the CreditRecommendation column." → fig dropped; line "MAP sends ACE's recommendation text nightly and we save it (since November 18, 2026); matching it to the rows is the work on this card."; next "match the saved text to the rows."
- **4473** (method paragraph), replace in order:
  - "is fetched nightly but not stored; ask COBI. That is the 25,984-row wait on the Credit Recommendations card." → "is fetched nightly and stored (since November 18, 2026). Matching it to the 25,984 rows is the work on the Credit Recommendations card."
  - "The MAP CR ID is missing from the MAP report view we sync from; that has been raised with the CPL team." → "The MAP CR ID is not yet in the MAP report view we sync from; the MAP team is adding it."
  - "to Malone's new MAP exhibit module" → "to the MAP team's new exhibit module"; "Ask Malone whether COBI gets" → "Ask the MAP team whether COBI gets".
  - "CourseLeaf CIM at Pasadena sits behind sign-ins." → compute from SIGNIN, like 4372, so it cannot go stale: signinWords(SIGNIN) + " sits behind a sign-in."
  - "Public report endpoints for curriQunet/CurricUNET would help; work on those is under way at City College of San Francisco. An eLumen catalog API would also help." → same text as the new 4376-4377 lines.
  - Nov 19 literal noDescription (line 87) stays labeled "as of November 19, 2026" until someone re-counts; no wording change.
- **1944** (priority sidebar "signin" holds): "A college leaves the list when the census reads its system, or when its outlines arrive another way." → "A college leaves the list when the census reads its outlines, or when they arrive another way (a public catalog, report or PDF list)."
- **1946** (cobiLine): "...; you ruled each, " + waitsOn(...) → "...; " + (SIopen.length ? "you ruled " + (SI.length - SIopen.length) + " of " + SI.length + ", " : "you ruled each, ") + waitsOn(...). Today it says "you ruled each" although no ruling is on file for Victor Valley (priority_items parked: n 1 ruled).
- **3855-3873**: no change. 14 of 15 jobs read "Connect: waits on Collect/Curate" by the pillar rule; it is mechanical, not a Connect task.

**Priority sidebar text that will move by itself once the census is fixed:** the job "A curriculum system behind sign-ins" metric "2 colleges (Pasadena City College, CourseLeaf CIM; Victor Valley College, CurrIQunet)" → "1 college (Pasadena City College, CourseLeaf CIM)"; card sub line "2 curriculum systems behind sign-ins: …" → "1 curriculum system behind sign-ins: Pasadena City College, CourseLeaf CIM". No code change needed for those.

**kb/reference/commons_card_goals.json**
- **94**: { "label": "Ruled not needed", "not_measured": true } → { "label": "Ruled not needed", "metric": "integrations_not_needed" } with the registry gaining a "not needed" status; value today **0**. (Or drop the line until a dataset is ruled not needed.)
- **95**: { "label": "Blocked", "not_measured": true } → { "label": "Blocked", "metric": "integrations_blocked" }, the length of the card's BLOCKED list: **3 today**, **2 after the ACE line goes** (MAP CR ID and Pasadena), **1** if the MAP CR ID is counted as waiting, not blocked.

**kb/cdc_integrations.json**
- **cvc (status "proposed", note line 88)**: status → "live" if Sam agrees (decision 1); evidence → ["cpl_pathways.js", "kb/reference/cvc_college_ids.json"]; note: "...The students page allows framing; the course search asks automated readers to stay out, so the address for one course waits on CVC." → "...Listed on CVC is live on CPL Pathways as a lookup in the visitor's browser; nothing is stored (December 15, 2026). The students page allows framing; COBI does not read CVC's course search."
- **comis_datamart note (43)**: "The workflow that would fetch it on the runner has not yet succeeded: its three runs (2026-07-16) failed, and its weekly schedule is commented out until a dispatch succeeds." → "The workflow that fetches it on the runner succeeded on a manual dispatch on December 13, 2026 (run 49140859548, after #4727; four earlier runs that day and three on 2026-07-16 failed). Its weekly schedule is still commented out." Status stays "in progress".
- **ppm note (84)**, **assist note (80)**: no change; both are accurate. (assist: "not yet requested" → "drafted, not recorded as sent" if line 4365 changes, to keep the two the same.)
- **credential_registry (92)**, **comis_awards (52)**, **curriculum_system_api (101)**: no change; they wait on the MAP team or a link only the team can supply.

## 4. Decisions only Sam can make

1. Count the CVC chip as a live connection on the integrations list, so the card reads 6 of 16? Yes or no.
2. Go on Victor Valley, Napa Valley and Copper Mountain: read their outlines from the public sources above, the way you said go at Citrus and Gavilan? Yes or no.
3. Tell COBI to stop waiting on your export request to Copper Mountain, since its outline reports are public? Yes or no.
4. Send the ASSIST key request (the three permission questions plus COBIx's field list) this week? Yes or no.
5. Is a Check ASSIST link-out to public assist.org pages, storing no ASSIST data, within ASSIST's terms, so v2 can merge? Yes or no.
6. Did you send the October 17 PPM access note, or should it go? Yes (sent or send) or no.
7. Turn on the weekly Program Course File fetch (Sundays about 8:23 AM UTC)? Yes or no.
8. Allow a registry dataset to be ruled "not needed", so that goal line can count? Yes or no.

## For Sky (route through COBIx; nothing goes live without Sam)

1. Census (kb/course_outline_census, the reader behind it): CurrIQunet colleges whose dashboard shows a challenge page (Victor Valley, Berkeley City College) are classed sign_in although the report addresses are public. Re-point the census at the report address and re-run; Victor Valley should flip back to public as it was in run 47686965019.
2. Load, on Sam's go: Victor Valley (https://victorvalley.curriqunet.com/DynamicReports/AllFieldsReportByEntity/<id>?entityType=Course&reportId=270; 842 courses); Napa (711 PDFs from the committee page, headings "Student Learning Outcomes" and "Course Objectives"; 445); Copper Mountain (https://cmccd.curriqunet.com/Report/Course/GetReport/<id>?reportId=148; 192). Match to COCI by subject and number, as for Gavilan.
3. Ohlone: browser capture of https://www.curricunet.com/ohlone/search/course/ results, one outline, to see if it prints SLOs.
4. The card and registry edits in section 3.
