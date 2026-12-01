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
