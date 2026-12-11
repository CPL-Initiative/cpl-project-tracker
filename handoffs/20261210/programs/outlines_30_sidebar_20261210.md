# The 30 colleges with no outlines collected: which need a priority sidebar card

Prepared Dec 10, 2026, about 5:45 PM PT. Read-only. Basis: origin/main 1e9b4d78e (Dec 10, 5:33 PM PT). The live Commons files (commons_data.json written 3:58 PM PT, priority_items.json, collect_hunts.json, commons_front.js) match main byte for byte at 5:41 PM PT. All 30 still show 0 SLOs and 0 objectives on Active-program courses in the live data, so the list from the earlier 44 check still holds.

## Answer

**No college in the 30 needs a new priority sidebar card. Bucket D is empty.** Every one of the 30 already has an outline hunt row in kb/status/collect_hunts.json with an owner and a recheck date, so each should show as waiting.

| Bucket | Count | Colleges |
|---|---|---|
| A: Already requested or in progress: show as waiting, no card | 6 | Cañada College, Hartnell College, MiraCosta College, Ohlone College, Pasadena City College, Skyline College |
| B: Held with Sam: show as waiting on Sam, no card | 3 | Cypress College, Fullerton College, North Orange Continuing Education |
| C: Has a hunt row with an owner and recheck date: show as waiting, no card | 21 | Barstow Community College, Calbright College, Chaffey College, Coalinga College, College of the Canyons, Compton College, Copper Mountain College, Glendale Community College, Imperial Valley College, Madera College, Mendocino College, Merced College, Moorpark College, Napa Valley College, Oxnard College, Santa Monica College, Taft College, Ventura College, Victor Valley College, Woodland Community College, Yuba College |
| D: Needs a priority sidebar card | 0 | none |

Rule used: B first (held with Sam), then A (a request or read already made), then C (a hunt row with an owner and recheck date), else D.

## (A) Already requested or in progress (6)

| College | Show as | Where |
|---|---|---|
| Cañada College | Waiting on the San Mateo district's reply to the export request Sam sent Dec 9 | commons_data.json cor_needed none_found :24852 ; college_collection_paths.json course SLOs :2048 ; collect_hunts.json outline_source :1751] owner=COBI (the source hunt: nothing public found yet) recheck=2026-12-13 ; collect_hunts.json outline_by_hand :7562] owner=Sam's lightning round recheck=2026-12-17 ; cor_source_rulings.json keep_hunting :207 ; COBIx note /workspace/cobix/notes/20261210-sidebar-fresh-sky-note.md:13 (Sam's Dec 9 export requests he sent himself to MiraCosta, Ohlone, San Mateo district and Hartnell); Courses /workspace/commons-bots/courses/top500-queue-priority-2026-12-10.md:87. Not filed on main. |
| Hartnell College | Waiting on Hartnell's reply to the export request Sam sent Dec 9 | commons_data.json cor_needed no_slos_link :24548 ; college_collection_paths.json course SLOs :10767 ; collect_hunts.json outline_source :1296] owner=COBI (the source hunt: nothing public found yet) recheck=2026-12-13 ; COBIx note /workspace/cobix/notes/20261210-sidebar-fresh-sky-note.md:13 (Sam's Dec 9 export requests he sent himself to MiraCosta, Ohlone, San Mateo district and Hartnell); Courses /workspace/commons-bots/courses/top500-queue-priority-2026-12-10.md:87. Not filed on main. |
| MiraCosta College | Waiting on MiraCosta's reply to the export request Sam sent Dec 9 | commons_data.json cor_needed none_found :24830 ; college_collection_paths.json course SLOs :15284 ; collect_hunts.json outline_source :1119] owner=COBI (the source hunt: nothing public found yet) recheck=2026-12-13 ; cor_source_rulings.json keep_hunting :174 ; COBIx note /workspace/cobix/notes/20261210-sidebar-fresh-sky-note.md:13 (Sam's Dec 9 export requests he sent himself to MiraCosta, Ohlone, San Mateo district and Hartnell); Courses /workspace/commons-bots/courses/top500-queue-priority-2026-12-10.md:87. Not filed on main. |
| Ohlone College | Waiting on Ohlone's reply to the export request Sam sent Dec 9 | commons_data.json cor_needed blocked :23552 ; college_collection_paths.json course SLOs :17645 ; collect_hunts.json outline_source :1204] owner=COBI (the source hunt: the site blocks our reader) recheck=2026-12-13 ; collect_hunts.json outline_blocked_site :9077] owner=COBI (a public route first; if none answers, a hand fetch in Sam's Collect lightning round) recheck=2026-12-09 ; COBIx note /workspace/cobix/notes/20261210-sidebar-fresh-sky-note.md:13 (Sam's Dec 9 export requests he sent himself to MiraCosta, Ohlone, San Mateo district and Hartnell); Courses /workspace/commons-bots/courses/top500-queue-priority-2026-12-10.md:87. Not filed on main. |
| Pasadena City College | Waiting on Pasadena City College's reply to the access request Sam sent Dec 7 | commons_data.json cor_needed blocked :23539 ; college_collection_paths.json course SLOs :18725 ; collect_hunts.json outline_source :500] owner=COBI (the source hunt: the site blocks our reader) recheck=2026-12-13 ; kb/reference/rulings_waiting.json:758-772 (signin, "i already sent the note to pcc", done_at null); kb/status/priority_items.json signin item sam_acted |
| Skyline College | Waiting on the San Mateo district's reply to the export request Sam sent Dec 9 | commons_data.json cor_needed none_found :24874 ; college_collection_paths.json course SLOs :23305 ; collect_hunts.json outline_source :1519] owner=COBI (the source hunt: nothing public found yet) recheck=2026-12-13 ; cor_source_rulings.json keep_hunting :229 ; COBIx note /workspace/cobix/notes/20261210-sidebar-fresh-sky-note.md:13 (Sam's Dec 9 export requests he sent himself to MiraCosta, Ohlone, San Mateo district and Hartnell); Courses /workspace/commons-bots/courses/top500-queue-priority-2026-12-10.md:87. Not filed on main. |

Caveat on five of these: the Dec 9 export requests Sam sent himself to MiraCosta, Ohlone, the San Mateo district (Skyline and Cañada) and Hartnell are recorded in a COBIx note and a Courses note on the box, not in any committed file on main. On main alone, those five would fall to C, because each has a COBI hunt row with recheck Dec 13. Either way they show as waiting and get no card. Pasadena is filed on main.

## (B) Held with Sam (3)

| College | What Sam is holding | Where |
|---|---|---|
| Cypress College | North Orange district curriculum: "Sam is trying it himself" (Sam's spec, Nov 29, group G). Hunt row owner: Sam (hunting a source), recheck Dec 13. | commons_data.json cor_needed sam :23252 ; college_collection_paths.json course SLOs :7564 ; collect_hunts.json outline_source :676] owner=Sam (hunting a source) recheck=2026-12-13 ; kb/cor_routes.json sam group :12 |
| Fullerton College | North Orange district curriculum: "Sam is trying it himself" (Sam's spec, Nov 29, group G). Hunt row owner: Sam (hunting a source), recheck Dec 13. | commons_data.json cor_needed sam :23239 ; college_collection_paths.json course SLOs :9723 ; collect_hunts.json outline_source :472] owner=Sam (hunting a source) recheck=2026-12-13 ; collect_hunts.json outline_by_hand :6955] owner=Sam's lightning round recheck=2026-12-17 ; collect_hunts.json outline_blocked_site :9137] owner=COBI (a public route first; if none answers, a hand fetch in Sam's Collect lightning round) recheck=2026-12-09 ; kb/cor_routes.json sam group :13 |
| North Orange Continuing Education | North Orange district curriculum: "Sam is trying it himself" (Sam's spec, Nov 29, group G). Hunt row owner: Sam (hunting a source), recheck Dec 13. | commons_data.json cor_needed sam :23265 ; college_collection_paths.json course SLOs :17446 ; collect_hunts.json outline_source :2050] owner=Sam (hunting a source) recheck=2026-12-13 ; collect_hunts.json outline_blocked_site :8988] owner=COBI (a public route first; if none answers, a hand fetch in Sam's Collect lightning round) recheck=2026-12-09 ; kb/cor_routes.json sam group :14 |

Fullerton and North Orange CE also have an outline_blocked_site row (bot challenge or robots). Fullerton also has a one- or two-course outline_by_hand row for Sam's lightning round (recheck Dec 17).

Not counted as held: kb/reference/rulings_waiting.json has subject-decision entries for Skyline, Glendale, Santa Monica and Moorpark (SUBJ:...), which are about subject codes, not outlines. Its only outline-related entry among the 30 is Pasadena (A).

## (C) Hunt row with an owner and recheck date (21)

| College | Active-program courses | Outline route | Hunt rows (kb/status/collect_hunts.json) | Blocked / robots | Show as |
|---|---|---|---|---|---|
| Barstow Community College | 302 | eLumen possible view; address not confirmed; hunt says the census found no course outline system | outline_source L[1723] owner=COBI (the source hunt) recheck=2026-12-13 |  | Waiting on COBI (source hunt): confirm an eLumen address |
| Calbright College | 30 | eLumen trial shell, guest sign-in by COBI as Sam's delegate; never run | outline_elumen_guest L[3690] owner=COBI, as Sam's eLumen delegate recheck=2026-12-09 |  | Waiting on COBI as Sam's eLumen delegate: try the eLumen trial shell (recheck Dec 9 has passed) |
| Chaffey College | 887 | Source found, not built: public currIQunet Course Outline report 225 prints SLOs and objectives; queue.json still holds the stale Oct 13 verdict none | outline_verdict L[1060] owner=COBI (the source hunt) recheck=2026-12-09 |  | Waiting on COBI: build the currIQunet index and read report 225; clear the stale queue verdict (recheck Dec 9 has passed) |
| Coalinga College | 271 | eLumen trial shell, guest sign-in by COBI as Sam's delegate; never run | outline_source_found L[1985] owner=COBI (load PR) recheck=2026-12-13 |  | Waiting on COBI (load PR row): try the eLumen trial shell as Sam's delegate |
| College of the Canyons | 1188 | No public COR found; CORs reportedly in eLumen (unconfirmed) | outline_source L[615] owner=COBI (the source hunt: nothing public found yet) recheck=2026-12-13 |  | Waiting on COBI (source hunt); Sam ruled Nov 30 that COBI keeps hunting |
| Compton College | 491 | eLumen trial shell, guest sign-in by COBI as Sam's delegate; never run | outline_source_found L[1386] owner=COBI (load PR) recheck=2026-12-13 |  | Waiting on COBI (load PR row): try the eLumen trial shell as Sam's delegate |
| Copper Mountain College | 192 | Blocked: census recorded refused at cmccd.curriqunet.com (Courses Dec 9: host robots.txt Disallow: /) | outline_source L[2022] owner=COBI (the source hunt: the site blocks our reader) recheck=2026-12-13 | refused host; robots Disallow per Courses unblock-pass Dec 9 | Waiting on COBI (source hunt): site blocks our reader (robots) |
| Glendale Community College | 1004 | Unresolved: eLumen trial shell per Sam's spec; census reads Coursedog list only | outline_source L[704] owner=COBI (the source hunt) recheck=2026-12-09 |  | Waiting on COBI (source hunt): settle eLumen trial shell vs Coursedog (recheck Dec 9 has passed) |
| Imperial Valley College | 560 | Source found: Simple Syllabus tenant (34 public syllabi, about 19 of 560 match); currIQunet no-SLO-heading verdict not re-tested | outline_source_found L[1355] owner=COBI (load PR) recheck=2026-12-13 ; outline_by_hand L[7854] owner=Sam's lightning round recheck=2026-12-17 |  | Waiting on COBI (load PR row): read the Simple Syllabus route (partial) |
| Madera College | 471 | Source known: currIQunet outline; census said no SLO heading (not re-tested) | outline_source L[1547] owner=COBI (the source hunt) recheck=2026-12-13 |  | Waiting on COBI (source hunt): re-test the no-SLO-heading verdict |
| Mendocino College | 537 | eLumen possible view; address not confirmed | outline_source L[1460] owner=COBI (the source hunt) recheck=2026-12-13 |  | Waiting on COBI (source hunt): confirm an eLumen address |
| Merced College | 618 | Unresolved: eLumen trial shell per Sam's spec; census reads Coursedog list only | outline_source L[991] owner=COBI (the source hunt) recheck=2026-12-09 |  | Waiting on COBI (source hunt): settle eLumen trial shell vs Coursedog (recheck Dec 9 has passed) |
| Moorpark College | 845 | Source found, not built: VCCCD Course Outlines of Record search (API); reader not built | outline_source_found L[963] owner=COBI (load PR) recheck=2026-12-13 |  | Waiting on COBI/Sky: build the VCCCD course-search reader; Sam ruled Nov 30 that COBI keeps hunting |
| Napa Valley College | 445 | Blocked: census recorded refused at nextcat.napavalley.edu | outline_reread L[1695] owner=COBI (the source hunt) recheck=2026-12-13 | refused host | Waiting on COBI (source hunt): host refused our reader |
| Oxnard College | 510 | Source found, not built: VCCCD Course Outlines of Record search (API); reader not built | outline_source_found L[1235] owner=COBI (load PR) recheck=2026-12-13 |  | Waiting on COBI/Sky: build the VCCCD course-search reader; Sam ruled Nov 30 that COBI keeps hunting |
| Santa Monica College | 1343 | No source found; santamonica.curriqunet.com robots-disallowed; Sam: no automated reads of Santa Monica | outline_source L[528] owner=COBI (the source hunt: nothing public found yet) recheck=2026-12-13 | robots-disallowed; blocked_hosts.json:6 | Waiting on COBI (source hunt); robots-blocked; Sam ruled Nov 30 that COBI keeps hunting |
| Taft College | 356 | No source found; COR page behind a client challenge (not bypassed) | outline_source L[1668] owner=COBI (the source hunt: nothing public found yet) recheck=2026-12-13 | client challenge on COR page | Waiting on COBI (source hunt); COR page behind a client challenge; Sam ruled Nov 30 that COBI keeps hunting |
| Ventura College | 867 | Source found, not built: VCCCD Course Outlines of Record search (API); reader not built | outline_source_found L[932] owner=COBI (load PR) recheck=2026-12-13 |  | Waiting on COBI/Sky: build the VCCCD course-search reader; Sam ruled Nov 30 that COBI keeps hunting |
| Victor Valley College | 842 | Source known: currIQunet outline; census said no SLO heading (not re-tested) | outline_source L[901] owner=COBI (the source hunt) recheck=2026-12-13 |  | Waiting on COBI (source hunt): re-test the no-SLO-heading verdict |
| Woodland Community College | 242 | eLumen possible view; hunt says its eLumen catalog is not the catalog its harvest capture names | outline_source L[2109] owner=COBI (the source hunt) recheck=2026-12-13 |  | Waiting on COBI (source hunt): eLumen catalog mismatch |
| Yuba College | 443 | eLumen possible view; address not found | outline_source L[1575] owner=COBI (the source hunt) recheck=2026-12-13 |  | Waiting on COBI (source hunt): eLumen catalog mismatch |

Notes on C:
- Four C rows have a recheck date of Dec 9 that has passed: Calbright, Chaffey, Glendale, Merced. They still have an owner, so they stay waiting, but they are overdue for a recheck.
- Sam's Nov 30 keep_hunting rulings (kb/reference/cor_source_rulings.json) cover Santa Monica, College of the Canyons, Ventura, Moorpark, MiraCosta, Oxnard, Cañada, Taft and Skyline. These put the hunt with COBI; they are not holds with Sam.
- Ventura, Moorpark and Oxnard: the VCCCD course-search source was found Dec 9 (Sam saved a page), but the reader is not built. The Courses note of Dec 10 (top500-queue-priority) proposes moving them to the front of a hand-run wave like w2a/w2b. That is a proposal, not a request. The COR wave drops so far (w1, w2a, w2b) hold none of the 30.
- Chaffey: a public source is found and prints SLOs, but kb/course_outcomes/queue.json:6 still holds the stale Oct 13 verdict "none", which keeps the nightly read from picking it.
- Cañada, Fullerton and Imperial Valley have outline_by_hand rows for Sam's lightning round (one or a few M-ID courses, recheck Dec 17). These are single-course asks, not a college-wide request.
- No branch committed since Dec 6 carries outline reads for any of the 30. The outline reader work Sam queued (docs/session_792_handoff.md:89) is for Cuyamaca, Sierra, San Mateo and C-ID pages, none in the 30.

## (D) Needs a priority sidebar card (0)

None. No next step or paid cost is proposed, because no card is needed. For reference, the CSV carries a rough paid cost column at $0.0707 per Active-program course; it is not a recommendation.

## Live check of the closest candidates for D

Since D is empty, I opened the three C colleges that look most like candidates for a card on the live site files (fetched 5:41 PM PT):
- **Chaffey College**: source found (live commons_data cor_needed group source_found, "Found (html reader); not loaded yet"), 0 SLOs and 0 objectives loaded, 887 Active-program courses. Live hunt row outline_verdict, owner COBI (the source hunt), recheck Dec 9 (passed). Has an owner, so not D.
- **Taft College**: no source found (group none_found), COR page behind a client challenge, 356 courses. Live hunt row outline_source, owner COBI (the source hunt: nothing public found yet), recheck Dec 13. Has an owner, so not D.
- **Napa Valley College**: blocked (group blocked, "Its CourseLeaf CIM refused automated reading"), 445 courses. Live hunt row outline_reread, owner COBI (the source hunt), recheck Dec 13. Has an owner, so not D.

## Files

- /workspace/programs/outlines_30_sidebar_20261210.csv: one row per college, with bucket, what to show, route, blocked/robots, hunt rows, and sources.
