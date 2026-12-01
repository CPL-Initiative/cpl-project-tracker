---
title: "Course key collisions: the codes the leading-zero fold leaves apart"
created: 2026-12-01
tags: [report, course-key, commons]
kb-status: internal
---

# Course key collisions

**DECIDED** `d-course-key-folded-s761` (S761, a session decision, 2026-12-01; supersedes `d-course-key-normalized-s648`; `kb/course_key.py`): the one course key folds
leading zeros in each numeric run of a course code, so `ACCT 1` and `ACCT 001` are one course. Where two distinct
codes in one source at one college fold to the same key, the fold is not one to one: both keep their raw key, stay two
courses, and match only exactly. The sweep of 2026-12-01 counted **85** such pairs among Active-program courses, live
(finding 1, [`hidden_blockers_sky_sweep_2026-12-01`](hidden_blockers_sky_sweep_2026-12-01.md)).

**Where the count lives.** The nightly live read counts them per college as `program_courses.key_collisions` in
`kb/status/commons_data.json` (a count only: that export carries no rows, COBIx's condition on #3222).

**The list.** A session has no direct database read, so the list is a read-only SELECT the conductor runs and files
below. It is the same key as `scripts/queue_status.py`'s harvest SQL (`COURSE_KEY_SQL`, `FOLD_SQL`):

```sql
with act as (select college, control_number from coci_college_programs where status = 'Active'),
pcr as (select distinct pc.college, upper(regexp_replace(pc.course_code, '[\s-]+', '', 'g')) raw
        from coci_program_courses pc join act a on a.college = pc.college and a.control_number = pc.program_control_number
        where upper(regexp_replace(coalesce(pc.course_code, ''), '[\s-]+', '', 'g')) <> ''),
amb as (select college, regexp_replace(raw, '(^|[^0-9.])0+([0-9])', '\1\2', 'g') f, array_agg(raw order by raw) raws
        from pcr group by 1, 2 having count(*) > 1)
select json_build_object('pairs', (select count(*) from amb),
  'list', (select json_agg(json_build_object('college', college, 'key', f, 'codes', raws) order by college, f) from amb));
```

The committed Program Course File (`kb/reference/coci_program_course_file.csv.gz`, export 2026-07-16) spells codes
as `CrsId` and shows 3 such pairs (HORT 96V at college 551, OBT 50 at 731, VOCED 60CE at 749); the live
`coci_program_courses.course_code` spelling is the one the counts read.

## The live list (2026-12-01)

Filed by the conductor from the SELECT above.

Read 2026-12-01 at about 23:05 UTC: **85 pairs at 15 colleges.** Every pair is one code printed two ways at the
same college, padded and unpadded (`AMT066` and `AMT66`), so most are likely one course listed twice in the Program
Course File, not two courses. They stay unfolded, the safe side, until a college's own catalog says otherwise. The same
read found 14 `course_outcomes` rows flagged `tenant_college_differs` and none flagged `control_number_conflict`.

| College | Pairs | Keys (each is `<code>` and `<code>` padded with zeros) |
|---|---:|---|
| College of Alameda | 5 | AMT66, BUS10, DMECH11, DMECH12, POSCI35 |
| College of the Canyons | 1 | ARCHT84 |
| College of the Desert | 41 | AGEH1, AGPS1, AIS6, AIS72, BI14, BI15, BI4, BUAC10, BUHM50, BUHM51, BUMA10, BUMA27, BUMA3, CART10, CART20, CART21, CART40, CART42, CART43, CART44, CART45, CART46, CART60, CART64, CART73, CART74, CH5, CIS10, COMM13, COMM17, COMM21, COMM25, COMM5, ENG21, HS13, KINE94, KINE96, NR1, PHIL10, PS2, SOC4 |
| De Anza College | 1 | JOUR2 |
| Feather River College | 2 | ENVR41, ENVR42 |
| Lemoore College | 1 | GEOG1 |
| Los Angeles Trade Technical College | 9 | AFROAM4, AFROAM5, BLDGCTQ12, FASHMER10, FASHMER25, FASHMER30, FASHMER35, FASHMER50, LABRST21 |
| Los Medanos College | 1 | MUSIC82 |
| Mission College | 1 | FDR75 |
| San Joaquin Delta College | 1 | HORT96V |
| Santiago Canyon College | 1 | AMW39 |
| Sierra College | 4 | ANTH7, FIRE150, HSCI7, MATH13 (padded to four digits: ANTH0007) |
| Solano Community College | 1 | THEA3 |
| West Los Angeles College | 13 | ACCTG2, ALDHTH21, BUS5, CHDEV46, CHDEV47, FINANCE1, FINANCE2, MGMT1, REALES1, REALES10, REALES7, REALES9, VOCED60CE |
| West Valley College | 3 | ARTS55, ETHN1, PMGT11 |
