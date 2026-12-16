# Commons card "Colleges and catalogs" cleanup (Programs), Tue Dec 15, 2026, about 4:15 PM PT

Read-only. Nothing pushed, merged or posted. Plain public requests only, robots.txt respected, no contact with colleges, no staff names. Repo read: CPL-Initiative/cpl-project-tracker main 856f361836 (Dec 15, 3:35 PM PT clone). Work files: /workspace/programs/commons_card_cleanup_20261215/.
Confidence tags: [measured] = computed from the repo or a live request today; [inferred nn] = my reasoning, 0-100 confidence.

## Where the card comes from
- Card code: commons_front.js cards(M), "Colleges and catalogs" (about lines 4205-4240). Headline reads catalog_coverage.statewide.split in kb/status/commons_data.json (built by kb/_catalog_coverage.py). Stage meter and badge read M.colleges built in model() from the statewide harvest block.
- Catalog fields: programs 18,187 of 18,187 (15,804 complete, 2,383 collected with a gap noted, 158 set aside, tail 1,937 set aside by the Dec 13 ruling); program outcomes 14,942 of 20,124; course SLOs 59,551 of 88,736; course objectives 47,074 of 88,736.

## 1. Headline unit (33,129 of 38,311)
[measured] The unit is an item: a program record or a program outcome (18,187 + 20,124 = 38,311 needed; 18,187 + 14,942 = 33,129 collected). The whole 5,182 shortfall is program outcomes. It is not catalogs: all 118 colleges have a saved catalog read.
Proposed wording:
- Headline: "33,129 of 38,311 catalog items collected (86%): program records and program outcomes."
- 100% means (items): "every Active program has its record, and every program outcome its catalog prints is saved."
- 100% means (colleges): "a saved read of the current catalog at each of 118 colleges (118 of 118 today)." Keep this on the colleges meter only.
- Second line: "Course outline items (course SLOs and objectives): 106,625 of 177,472 (60%)."

## 2. "Only 6 of 118 have every Active program" - verified
[measured] 6 colleges have a gap of 0: Calbright, Columbia, Evergreen Valley, Oxnard, Palo Verde, Ventura. 112 have a gap. Statewide gap: 1,937 programs still to pass (plus 2,383 collected with a gap and 158 set aside, which already count as collected).
Closest to 100% (programs short): 1 short: American River, Antelope Valley, Bakersfield, Barstow, Compton, Cypress, Folsom Lake, Fullerton, Merced, San Bernardino Valley (10 colleges). 2 short: Cabrillo, Cuyamaca, Merritt, Modesto, Monterey Peninsula.
What moves the 1-short ones: Antelope Valley, Bakersfield, Barstow and Merced: the one program is active in COCI but missing from the current catalog (Sam's ruling: not a gap, optional COCI cleanup), so recording it as set aside finishes them. American River, Compton, Cypress, Folsom Lake, Fullerton and San Bernardino Valley: nothing staged yet; the catalog reader has not reached the program (untouched).
Where the 1,937 stand now [measured]: 253 staged at confidence 80+; 193 staged below 80; 392 are COCI-active-but-not-in-catalog (cleanup); 40 blocked (bot block / hand save); 54 need a person; 1,005 untouched.
Premise correction: of the 568 staged, 446 are still in the gap; 122 already left it (about 101 landed via PR #4817 on Dec 14, 6:54 PM PT).
Colleges at 100% once things land [simulation, my model]:
- Land all 446 staged: 6 colleges (no change). No college is closed by staged records alone. [measured]
- Land only the 253 at 80+: 6. [measured]
- Land staged + record the 392 COCI-cleanup rows as set aside (Sam's ruling): 23 colleges (the 6, plus Antelope Valley, Bakersfield, Barstow, Merced, West Valley, Crafton Hills, Cañada, San Mateo, Skyline, Foothill, Grossmont, Marin, MiraCosta, Ohlone, CCSF, Sierra, East LA). [inferred 70: depends on every staged record being accepted]
- 80+ staged + cleanup only: 13 colleges. [inferred 70]
- After both, 6 more are 1 short (American River, Compton, Cypress, Folsom Lake, Fullerton, San Bernardino Valley), all untouched.

## 3. Seven colleges with no known course-outline source (4,543 courses)
| College | Courses | What I tried today (URL, status) | Result |
|---|---|---|---|
| Santa Monica | 1,343 | santamonica.curriqunet.com/robots.txt 200 "Disallow: /"; college FAQ and department page (smc.edu, 200) only point at that site | Blocked by robots. No public copy. Human: outline export or hand-saved files. |
| College of the Canyons | 1,188 | canyons.edu curriculum Coursedog page 200: says the eLumen public outline site is gone, the Coursedog public site is "still being developed", outlines only on request to the curriculum office; canyons.elumenapp.com connection fails (curl 35) | No public source yet. Recheck when the Coursedog public site opens. Human: a request, Sam's call. |
| MiraCosta | 528 | miracosta.edu curriculum system page 200 (committee help files only); miracosta.curriqunet.com connection fails (curl 35, robots check no answer); board paper shows a move to CourseLeaf | Parked as Sam's export ask. Source may be changing. |
| Clovis | 437 | clovis.curriqunet.com/ 200, robots.txt 404 (so allowed); report route with the working Hancock report id gives 500 or "not found" for ids 100, 2000, 5000; sign-in route present; catalog page 200 has no outline links | Open lead [inferred 35 that public outlines exist]. Need Clovis's own report id and a course id from a public link. Next step for Sky, no guessing at scale. |
| Cañada | 425 | canadacollege.edu curriculum page 200 names www.curricunet.com/SMCCCD/; curricunet.com robots.txt "Disallow: /" | Blocked by robots. Parked as export. |
| Taft | 356 | taftcollege.edu/o/oi/page/course-outline-of-record-cor 200 but the body is a "Client Challenge" bot check (robots.txt allows the path) | NEW: the college has a COR page the registry did not list. Not bypassed. Human: hand-save the page from a browser. |
| Skyline | 266 | skylinecollege.edu curriculum page 200: only three sample outline PDFs; same blocked SMCCCD host; a Oct 2026 contract notice says Skyline is moving to CourseLeaf | Parked as export. Source will change. |
Side by side: Hancock (hancockcollege.curriqunet.com) robots.txt 404, outline report id 100/2000/5000 each 200 with a full outline. Santa Monica and Copper Mountain CurrIQunet robots say "Disallow: /". Same software; the difference is the college's robots setting.
Counts after today: 6 of 7 are blocked or parked; 1 new route (Taft, behind a bot check); 1 open lead (Clovis).

## 4. Five stale colleges
Definition [measured, commons_data.js age()]: a catalog read older than 30 days (fresh 7 days or less, recent 8-30). Today: 14 fresh, 99 recent, 5 stale. Read dates: earliest Oct 17, median Nov 30 (15 days old), latest Dec 13 (all PT dates approximate).
| College | Read | Days | Current 2026-27 catalog public? | Really stale? |
|---|---|---|---|---|
| Calbright | Oct 17 | 59 | Yes, PDF dated Sep 18, 2026 (Last-Modified Sep 18), before our read; a winter addendum came last year | No on edition [inferred 85]; recheck in January for a winter addendum |
| LA Valley | Oct 31 | 45 | PDF and catalog page both 403 to plain requests | Cannot check [unknown]; edition is 2026-27, read after Aug posting [inferred 60 current] |
| Columbia | Nov 7 | 37 | Yes, eLumen 2026-2027-Catalog | No [inferred 70] |
| College of the Desert | Nov 13 | 32 | Yes, catalog site titled 2026-2027; PDF Last-Modified Aug 17 | No [inferred 85] |
| North Orange CE | Nov 13 | 32 | Yes, PDF Last-Modified Jul 14; an "Updates to NOCE Catalog" page exists | No on edition [inferred 80]; read the updates page |
So none of the five is out of date by edition. The 30-day rule marks age, not edition.
Really behind [measured today, HEAD request, Last-Modified vs our read]:
- Clovis: PDF changed Dec 15 (about 1:04 AM PT), read Dec 1. Re-read: it also has 15 programs to pass, now reachable.
- American River, Cosumnes River, Folsom Lake, Sacramento City: catalog PDFs rebuilt Dec 8 (about 9:16 AM PT), reads Nov 25-27. [inferred 60 the rebuild changed content]
- Madera: public 2026-27 PDF (Last-Modified Dec 15, 12:21 AM PT), but our saved read comes from a 2025-26 CurrIQunet cover URL. Gap 4. [inferred 75 behind]
- Mission: read URL names 24-25, but the live eLumen feed titles its current catalog "Mission College Catalog 2026-2027". Likely the old alias now serves 2026-27. [inferred 70 fine]
Proposed card rule: call a college "stale" when its catalog file is newer than our read or the read URL names an older year. Today that is 6 colleges (Clovis, four Los Rios colleges, Madera).

## 5. Not-measured lines
- Addendums (measure now): scanned the catalog landing page of every college we could (85 pages answered, 28 PDF-catalog colleges not scanned, 5 refused or failed). 21 list an addendum page; 4 more carry a 2026-27 "addendum" or "updates to the catalog" label; 6 mention only (Clovis lists 2025-26 only). Colleges with an addendum page: Cañada, Cerritos, Coastline, College of the Sequoias (Spring 2027), Cuyamaca, Foothill, Gavilan (Fall 2026), Golden West, Grossmont, Hartnell, Long Beach, MiraCosta, Moorpark, Mt. San Jacinto, Oxnard, Pasadena, Santa Monica, Skyline, Southwestern, Ventura and NOCE. Also read-side: 8 addenda read, 71 more listed and waiting on the reader (10% of 79) [measured, program-requirements.json notes]. Proposed line: "Addendums read: 8 of 79 listed (10%)." Pages checked 85 of 118 is a floor.
- Refresh schedule: measure "catalog file changed since our read": 5 of 21 PDF catalogs we could check (4 Los Rios, Clovis); 8 cannot be checked by plain request (6 Los Angeles district 403s, Cerro Coso and Porterville robots). Plus read age: 113 of 118 within 30 days. Proposed line: "Reads newer than the catalog file: 16 of 21 checkable PDF colleges; read within 30 days: 113 of 118." I did not verify the workflow cron, so the schedule itself stays unstated [inferred 60 that it is a nightly rotation].
- Recommended connection improvements: recommend DROP as a 100% line. It is a to-do list, not a state. Keep the existing sidebar item (catalog reader fix, 101 colleges, 1,005 untouched programs) and link to it. [inferred 70]

## 6. Meter labels
The two bars are the catalog items and course outline items bars (after: meters in cards()), with only a hidden aria label today.
- Bar 1 label: "Catalog items: 33,129 of 38,311 (86%) - program records and program outcomes".
- Bar 2 label: "Course outline items: 106,625 of 177,472 (60%) - course SLOs and objectives".
The stage meter inside Collect is a third bar: "Colleges with a saved catalog read: 118 of 118".

## 7. Badge vs Collect "needs action"
[measured] Badge "Catalog blocked: 0" = max(0, colleges − harvested) in model(): colleges with no saved read. It is 0 because all 118 have one. Collect needs action comes from open jobs (card state), not from this number. They answer different questions.
Real blocks today [re-verified]: Los Angeles Southwest (40 programs; plain requests 403 on the catalog host, lasc.edu 403); Glendale (38 programs; list needs a hand save); West LA (PDF read, confirm; wlac.edu robots 403); Ohlone noncredit (17 programs, low priority, Sam cut it; Ohlone robots.txt and the guide index now answer 200 but the program tables are filled by script, so no list from plain HTML); Cerro Coso (2026-27 PDF path robots-disallowed). The Los Angeles district hosts (lasc, laccd, wlac) all return 403 to plain requests.
Proposed: pill "Catalog needs a hand: 4" (Los Angeles Southwest, Glendale, West LA confirm, Ohlone noncredit), tooltip lists them; keep "Catalog read missing: 0" as a second small line. Sentence: "Catalog read missing: 0. Catalog needs a hand: 4 colleges (list)." Confidence 70 on the count of 4 (parent's list; Cerro Coso is a fifth I would flag).
Stale blocked-docs rows: Crafton (resolved Dec 14), Clovis (registry said 403; now 200 on robots, pages and PDF).

## 8. Copper Mountain
[measured] It waits on a course outline export (192 active-program courses), not a catalog. Sam ruled on Dec 12 (relayed in PR #4690) that he will ask the college himself; waiting on the college's reply. Holder: outside (the college), request owned by Sam.
Does the public catalog make it unnecessary? No. Catalog read is complete (Nov 18 PDF, five programs read, live). The college tells readers to use cmccd.curriqunet.com with no login, but that host's robots.txt says "Disallow: /", so plain requests are not allowed. The catalog PDF (10.4 MB) has program outcomes ("students will be able to", 73 hits) but only 2 mentions of course learning outcomes. Side by side: Hancock allows the same route.
Next: nothing for us until the reply; recheck Dec 21 (already set).

## Answer to COBIx
(a) What's left for Programs [measured]: 4,478 = 1,937 still to pass + 2,383 collected with a gap + 158 set aside (Dec 14: 4,487 = 2,090 + 2,234 + 163). Of the 1,937, 446 are staged but not loaded (253 at 80+, 193 below 80), counted separately; 1,491 not staged.
(b) New scope in 2 weeks that I can show: none. Active 20,282, courses 88,736, colleges 118 are flat. New work, not scope: 6 catalog files changed after our read (Clovis, four Los Rios, Madera), Taft's COR page, Canyons moving to Coursedog, Skyline and MiraCosta moving to CourseLeaf (outline source will change). Not counted: 1,423 Approved and 630 Teachout-only programs outside the universe, creation dates unchecked.
(c) Single move that unlocks the most: Sky lands the 446 staged still-open records and records the 392 COCI-active-not-in-catalog programs as set aside (one landing, Sam's ruling already covers it): 838 of 1,937 programs (43%) and 17 more colleges at 100% (6 to 23). Holder: COBI (Sky lands it); Sam only confirms the ruling applies statewide. Alternatives: reader fix across the 1,005 untouched (COBI, about 500 programs [inferred 50]; the biggest if it works); the parent's guess (staged only) closes 446 programs and no colleges alone. Your guess is the ready, certain part, but the unlock is the pair.

## Decisions only Sam can make (recommended first)
1. Confirm the Dec 14 rule (a program active in COCI but missing from the catalog is set aside, never a gap) applies to the 392 across all colleges.
2. Replace "Catalog blocked: 0" with "Catalog needs a hand: 4" (recommended) or keep as is.
3. Drop "Recommended connection improvements" from 100% means (recommended).
4. Whether to ask Canyons for its outlines (new fact: the public site is gone, by request only).
5. Taft: hand-save its COR page.
