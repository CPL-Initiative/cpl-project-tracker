---
title: "Course objectives and SLOs: the next Collect push (plan)"
created: 2026-12-31
updated: 2026-12-31
tags: [plan, commons, college-collections, course-outcomes, harvest]
kb-status: internal
related:
  - "[[missing_pieces_run_plan]]"
  - "[[blocked_sources]]"
  - "[[collection_rules]]"
  - "[[program-requirements-harvest]]"
---

# Course objectives and SLOs: the next Collect push

**The ask, in the lead's words (December 31, 2026, about 7:36 AM PT; memory row
`r-objectives-and-slos-next-collect-push-sam-2026-12-31`):** *"Make course objectives and SLOs the next Collect push.
Start with the 18 colleges that have SLOs but no college objectives (14,817 courses; Los Rios alone is 4,249), then
reopen Fresno City, Chaffey and Evergreen Valley, where an old census verdict blocks rereads of 410 courses. Courses
missing both come first. Keep the labeled statewide substitutes where a college publishes nothing. Live writes follow
the usual sign-off."*

## The short answer

1. **Seven eLumen colleges go first: 4,865 courses, 209 of them missing both.** Their catalogs print SLOs and no
   objectives. Their outlines sit in eLumen's public view, which our reader already reads at 18 other colleges, where
   17,559 of 18,329 outlines (96%) print objectives. No trial or read of these seven is on file.
2. **Los Rios cannot go first.** The district's outline site is closed to automated reading by its own robots.txt, and
   the program pages that gave us its SLOs print no objectives. One answer from the district opens all four colleges.
3. **San Joaquin Delta is second:** 969 courses, 95 missing both, an outline that prints both.
4. **At Chaffey, most of the gap needs no reread.** The outlines are on file under a joined code: GEOG 16ABC is the
   outline of GEOG 16A, 16B and 16C.
5. **A reader asks only for a report its host marks public.** At San Francisco and Feather River no such report prints
   objectives, so those two wait on the college.

## The 18 colleges

Counts: read live December 31, 7:54 AM PT, with the statement at the end of this page: courses on Active programs,
statewide substitutes left out (they stand on 8 to 36 courses at each of the 18). *Neither* is a course with no SLOs
and no objectives. The Commons shows 20 more SLO courses at Diablo Valley (935, and 52 with neither): it credits 20
courses the college renamed, whose SLOs stand under the new code. This session's network reaches none of the outline
hosts, so the *Prints objectives?* column quotes reads already filed, and step 0 below opens what is still in doubt.

| College | Active | SLOs | Neither | Where it publishes outlines | Prints objectives? | Reader |
|---|---|---|---|---|---|---|
| City College of San Francisco | 1,563 | 1,446 | 117 | CurricUNET, `ccsf.curricunet.com`, report 28 | No: 0 of 2,837 outlines. Its other reports are not marked public | Yes, SLOs |
| American River | 1,549 | 1,447 | 102 | The district's `cor.losrios.edu` | Unknown: robots.txt closes it. Its program pages print none | None, and none may be built |
| Sacramento City | 1,143 | 1,048 | 95 | The same | The same | The same |
| Cabrillo | 1,127 | 1,086 | 41 | eLumen, `cabrillo.elumenapp.com/public/` | Catalog pages: 0 of 12. Public view: untried | Yes, tenant added |
| Southwestern | 999 | 713 | 286 | CourseLeaf catalog behind a bot challenge | Unknown. Its 80 public spreadsheets hold SLOs only | None |
| Diablo Valley | 987 | 915 | 72 | eLumen, `dvc.elumenapp.com/public/` | Catalog pages: 0 of 985. Public view: untried | Yes, tenant added |
| San Joaquin Delta | 969 | 874 | 95 | CurricUNET, `delta.curricunet.com`, report 248 | Yes: 15 on ACCT 1A, the one page opened. Its public mark is not on file | The list reader fits; the index says whether the report is public |
| San Bernardino Valley | 968 | 809 | 159 | curriQunet, `valleycollege.curriqunet.com` | Unknown: it asks for a sign-in. Its public SLO list (PDF, 2024) holds none | None |
| Cosumnes River | 956 | 847 | 109 | The district's `cor.losrios.edu` | Unknown: robots.txt closes it | None, and none may be built |
| Modesto Junior | 872 | 842 | 30 | eLumen, `mjc.elumenapp.com/public/` | Catalog pages: 0 of 12. Public view: untried | Yes, tenant added |
| Folsom Lake | 601 | 592 | 9 | The district's `cor.losrios.edu` | Unknown: robots.txt closes it | None, and none may be built |
| Mission | 541 | 519 | 22 | eLumen, `mission.elumenapp.com/public/` | Catalog pages: 0 of 12. Public view: untried | Yes, tenant added |
| Hartnell | 533 | 448 | 85 | The college's own outline PDF for 2026-27, handed over December 21 | No: 0 of 579 outlines carry an objectives section | Yes, SLOs |
| Los Medanos | 491 | 471 | 20 | eLumen, `lmc.elumenapp.com/public/` | Catalog pages: 0 of 521. Public view: untried | Yes, tenant added |
| Lake Tahoe | 449 | 425 | 24 | eLumen, `ltcc.elumenapp.com/public/` | Catalog pages: 0 of 445. Public view: untried | Yes, tenant added |
| Columbia | 398 | 398 | 0 | eLumen, `gocolumbia.elumenapp.com/public/` | Catalog pages: 0 of 12. Public view: untried | Yes, tenant added |
| San Jose City | 354 | 342 | 12 | curriQunet, `sjcc.curriqunet.com`, report 352 | On 77 of 603 pages, held back unread | Yes |
| Feather River | 317 | 274 | 43 | curriQunet, `frc.curriqunet.com`, report 485 | No: 0 of 337. Its other reports are not marked public | Yes, SLOs |
| **Total** | **14,817** | **13,496** | **1,321** | | | |

**What the four Los Rios colleges share.** One district, one curriculum system (SOCRATES, open to staff on the
district's intranet), one outline address and one layout of program pages. So one answer from the district, a rule
change in robots.txt or an export of its outlines, opens 4,249 courses, 315 of them missing both.

**Public reports only.** A curriQunet or CurricUNET host lists each course's reports and marks each one public or not
(`IsPublicReport`). `kb/public_outline_reports.py` holds the one rule for the index, the reader, the census and the
queue: ask for a report only where that mark is true. An index files the mark. A host with no mark on file (Delta,
Fresno City, Chaffey, Evergreen Valley) gets an index before any read. eLumen's public view has no report list and no
such mark: it opens each course's outline record to eLumen's own guest sign-in, which the November 29 ruling covers.

## The order of work

Courses missing both come first, then the most courses for each hour. A full read of an eLumen college returns both
kinds for every course at once, so its missing courses need no separate pass.

| Step | Colleges | Active | Neither | What it takes | Machine time |
|---|---|---|---|---|---|
| 0 | Trials at the seven; the Los Rios robots.txt; the public course lists of Delta, Fresno City, Chaffey and Evergreen Valley | | | 3 outlines at each eLumen college; one page read of one file; four index runs that open no outline | 30 minutes |
| 1 | Cabrillo, Diablo Valley, Modesto, Mission, Los Medanos, Lake Tahoe, Columbia | 4,865 | 209 | One full read and one load each. Cabrillo first: its curriculum page says it is moving to Coursedog, with training in Spring 2027 | About 2.5 hours, one college at a time (De Anza's 1,786 outlines took 43 minutes) |
| 2 | San Joaquin Delta | 969 | 95 | Step 0's index; where it marks the outline report public, a 12-page trial and a full read | About 1.5 hours |
| 3 | San Jose City | 354 | 12 | No reread: the December 9 read of its public report holds 77 lists; one reading rule (a list ends where *Course Lecture Content* begins), then a load | 10 minutes |
| 4 | Fresno City | 1,122 | 237 | Step 0's index, a trial, a new-only read | About 1 hour |
| 5 | Chaffey | 887 | 152 (160 with no SLOs) | Join the family outlines on file; step 0's index for the rest | 10 minutes |
| 6 | Evergreen Valley | 403 | 13; 255 with no objectives | Step 0's index, then a reread for the objectives | 40 minutes |
| After | Contra Costa (424 courses, 8 with objectives), Siskiyous, Cerro Coso, on the same eLumen road | 1,046 | | Add their tenants to the same list | About 1 hour |

## Fresno City, Chaffey and Evergreen Valley

**The verdict.** `kb/course_outline_census/census_52141241787.json` records *outline* and `cor_prints_slos: false` for
each. The weekly census job (`kb/_course_outline_census.py`) wrote it, first on October 12 and last on December 27. No
person wrote or confirmed it, and `kb/course_outcomes/queue.json` holds no entry for the three.

**The evidence was one page each, and it was the wrong page.** Where no index of a host is on file, the census opens
the link with the shortest address, often the oldest record in the system. At Fresno City and Chaffey that is course
record number 1. At Evergreen it is ACCTG 001A, and our own filed read took SLOs from that same address: the census
looks for *Student Learning Outcomes*, and Evergreen prints *Learning Outcomes*.

**Why it blocks.** `route_of()` in `scripts/next_slo_colleges.py` turns the verdict into "no reread to offer". The
exception of December 21 (S854) needs an index of the host and a read in the folder named for it. These three were read
by other routes, so it never reaches them (hunt row `hunt-courses-census-outline-verdict-withholds-reread-s852`).

**The change** (branch `claude/queue-one-page-verdict-s881`). For a college whose SLOs are loaded, the queue sets a
one-page verdict aside and offers three steps in order: an index of the host, a 12-page trial, then a reread of the
courses with no SLOs where the trial prints them. A trial that prints none leaves the verdict standing. The queue also
counts a read by the host it names, so Evergreen's read counts under `evc.curriqunet.com`, as the reader already does.
The change edits one script and its test. It writes nothing to the database and touches no person's save; the loads
after it only add rows. Madera (54) and Imperial Valley (60) hold the same verdict and reopen with it.

**What a reread can bring**, counted from committed files (the state's course file of December 31 and the filed reads;
the live counts are a little higher):

| College | No SLOs, live | Outline on file under a joined code | Same title on file under another code | Outline opened, prints none | Nothing on file |
|---|---|---|---|---|---|
| Fresno City | 237 (231 here) | 0 | 41 | 3 | 187 |
| Chaffey | 160 (144 here) | 104 | 15 | 8 | 17 |
| Evergreen Valley | 13 (12 here) | 0 | 1 | 0 | 11, none in its public list on December 5 |

Fresno City's SLOs came from class syllabi, so a course with no public syllabus has none; its outline site was never
listed, and that is the real work. A same-title pair (CISCO 1 and ITIS 51 at Chaffey) stays a lead until the college's
own page says *Formerly*, the rule in `kb/course_key.py`.

## What waits on a college

| Who | Courses | Neither | What stops us | What would open it |
|---|---|---|---|---|
| The Los Rios district | 4,249 | 315 | robots.txt closes the outline site (recorded December 8; step 0 confirms it) | The district allows our reader, or exports its outlines |
| Southwestern | 999 | 286 | A bot challenge guards the catalog. Ruled: refuse the read | An export from the curriculum office |
| San Bernardino Valley | 968 | 159 | The outline site asks for a sign-in | A public view, or an export |
| City College of San Francisco | 1,563 | 117 | Its public outline report prints no objectives (0 of 2,837), and its other reports are not marked public | The college marks a report with objectives public, or exports them |
| Hartnell | 533 | 85 | Its outlines carry no objectives section | Nothing to read; the statewide substitutes stay |
| Feather River | 317 | 43 | Its public outline report prints no objectives (0 of 337), and its other reports are not marked public | The college marks a report with objectives public, or exports them |

Nothing goes to a college from here. The lead makes each ask; COBI drafts it. Fullerton, Cypress and North Orange stay
his own work, and Santa Monica takes no automated reads.

**Statewide substitutes stay** wherever a college publishes nothing: flag `statewide_template`, confidence 90, labeled,
left out of every count above. A college's own rows outrank them the moment they load.

## Rules each load keeps

- eLumen's guest sign-in is the one sign-in a session may use (November 29 ruling,
  [source](../rulings_sources/2026-11-29-elumen-guest.md)). The session that holds it dispatches the read. The token
  stays in memory; outline records name staff, so only the listed fields are filed.
- These 18 hold SLOs already, so a load posts objectives, and SLOs only for a course that has none.
- Every row carries its flags and a 0 to 100 confidence. Each load adds rows, never replaces one, and its receipt names
  every row and the statement that removes them.

## The live counts to read

One statement, one JSON value. Run live December 31, 7:54 AM PT. Fresno City: 885 courses with SLOs, 883 with
objectives, 237 with neither. Chaffey: 727, 735, 152. Evergreen Valley: 390, 148, 13. The statement reads no renamed
code, so Diablo Valley shows 20 fewer here than on the Commons.

```sql
with want(college, lists) as (values
  ('City College of San Francisco', true), ('American River College', false), ('Sacramento City College', false),
  ('Cabrillo College', true), ('Southwestern College', false), ('Diablo Valley College', true),
  ('San Joaquin Delta College', true), ('San Bernardino Valley College', false), ('Cosumnes River College', false),
  ('Modesto Junior College', true), ('Folsom Lake College', false), ('Mission College', true),
  ('Hartnell College', false), ('Los Medanos College', true), ('Lake Tahoe Community College', true),
  ('Columbia College', true), ('San Jose City College', true), ('Feather River College', true),
  ('Fresno City College', true), ('Chaffey College', true), ('Evergreen Valley College', true)),
act as (select college, control_number from coci_college_programs
        where status = 'Active' and college in (select college from want)),
pcr as (select distinct pc.college, upper(regexp_replace(pc.course_code, '[\s-]+', '', 'g')) raw
        from coci_program_courses pc
        join act a on a.college = pc.college and a.control_number = pc.program_control_number
        where upper(regexp_replace(coalesce(pc.course_code, ''), '[\s-]+', '', 'g')) <> ''),
ocr as (select distinct o.college, o.kind, coalesce(o.flags, '{}'::text[]) && array['statewide_template'] stand_in,
               upper(regexp_replace(o.course_code, '[\s-]+', '', 'g')) raw
        from course_outcomes o
        where o.college in (select college from want) and o.kind in ('slo', 'objective')
          and not (coalesce(o.flags, '{}'::text[]) && array['tenant_college_differs', 'control_number_conflict'])),
amb as (select college, regexp_replace(raw, '(^|[^0-9.])0+([0-9])', '\1\2', 'g') f from pcr
          group by 1, 2 having count(*) > 1
        union
        select college, regexp_replace(raw, '(^|[^0-9.])0+([0-9])', '\1\2', 'g') f
          from (select distinct college, raw from ocr where not stand_in) x group by 1, 2 having count(*) > 1),
crs as (select distinct p.college, case when m.f is null
               then regexp_replace(p.raw, '(^|[^0-9.])0+([0-9])', '\1\2', 'g') else p.raw end k
        from pcr p left join amb m on m.college = p.college
             and m.f = regexp_replace(p.raw, '(^|[^0-9.])0+([0-9])', '\1\2', 'g')),
outl as (select distinct o.college, o.kind, o.stand_in, case when m.f is null
               then regexp_replace(o.raw, '(^|[^0-9.])0+([0-9])', '\1\2', 'g') else o.raw end k
        from ocr o left join amb m on m.college = o.college
             and m.f = regexp_replace(o.raw, '(^|[^0-9.])0+([0-9])', '\1\2', 'g')),
one as (select c.college, c.k,
               exists (select 1 from outl o where o.college = c.college and o.k = c.k and o.kind = 'slo' and not o.stand_in) slo,
               exists (select 1 from outl o where o.college = c.college and o.k = c.k and o.kind = 'objective' and not o.stand_in) obj,
               exists (select 1 from outl o where o.college = c.college and o.k = c.k and o.kind = 'objective' and o.stand_in) state_obj
        from crs c)
select json_build_object('read_at', now(), 'colleges', (select json_agg(row_to_json(t) order by t.active desc) from (
  select w.college, count(o.k) active, count(o.k) filter (where o.slo) slos, count(o.k) filter (where o.obj) objectives,
         count(o.k) filter (where not o.slo and not o.obj) neither,
         count(o.k) filter (where o.state_obj and not o.obj) statewide_objectives,
         case when w.lists then string_agg(o.k, ' ' order by o.k) filter (where not o.slo and not o.obj) end neither_codes
  from want w left join one o on o.college = w.college group by w.college, w.lists) t)) as live;
```

## Decided December 31 (S881)

- A family outline counts for each course it names, where the title agrees (GEOG 16ABC for 16A, 16B and 16C). The rule
  goes in `kb/course_key.py`; 104 courses at Chaffey.
- The order is as written: step 0, then the seven with Cabrillo first, then Delta.
- `cor.losrios.edu` stays closed to our reader. Step 0 reads its robots.txt once, and nothing else there.
- The Los Rios district, Southwestern and San Bernardino Valley each get a short letter from the lead. The three drafts
  are written, outside this repository; none has gone out.

## Open questions

- Do the seven public views answer, and do they print objectives? Step 0's trials say.
- Does Delta's course list answer an anonymous visitor, as San Francisco's does, and does it mark the outline report
  public? The index run says.
- Which lines on San Jose City's 77 held pages are objectives and which are course content? 75 of the 77 run on into
  *Course Lecture Content* or *Course Lab Content*, so the list ends there; three pages need a person's eye or a rule.
