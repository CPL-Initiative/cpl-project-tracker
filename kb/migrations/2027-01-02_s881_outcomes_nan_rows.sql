-- declared-rows: public.course_outcomes 3
-- College of the Siskiyous: two SLO lists that hold only NaN, and one course filed twice, leave (S881).
-- Load 53225022732 of January 1, 2027 posted 358 rows from read 53171442589 of the college's eLumen site.
--   243313 (EMS 2949) and 243516 (WELD2949): Work Experience. The one line is NaN, which eLumen gives in place of an outcome.
--   243304 (EDUC 670): Critical Skills Lab, a second time. The site holds the course under two codes, and EDUC 0670 (243296), the one
--     whose control number the state's file knows, holds the same line and stays.
-- "Fix a wrong rule at its source" (CLAUDE.md): EMPTY_FIELD in kb/_course_outcomes_headings.py takes NaN for an empty field from now on, so
-- no load files the first two again. The load has no rule for a course under two codes: an ordinary load of this read would file EDUC 670 again.
-- The guard: each row is found by id and must still hold its college, its course, its kind and its one line, and 243296 must still hold the
-- line of its copy. All 3 or nothing. The runner copies each row into course_outcomes_backup_m<version> in the same transaction.
-- Written from the live rows of 2027-01-02T01:58Z.
-- Merging this file applies nothing: a later one-line pull request names it in kb/migrations/.apply (supabase-migrate.yml).
-- Privacy (Rule 10 a3): published course outline text; no student or staff detail.
-- RECEIPT: kb/migrations/2027-01-02_s881_outcomes_nan_rows_receipt.json
-- ROLLBACK: kb/migrations/2027-01-02_s881_outcomes_nan_rows_rollback.sql

with was(id, college, code, kind, line, stays) as (values   -- the row each must find, and the copy that stays
  (243304, 'College of the Siskiyous', 'EDUC 670', 'slo', 'Apply reading, writing, editing, math, computer, research, or study strategies to specific course assignments.', 243296),
  (243313, 'College of the Siskiyous', 'EMS 2949', 'slo', 'NaN', null),
  (243516, 'College of the Siskiyous', 'WELD2949', 'slo', 'NaN', null)
), leaves as (
  select o.id from was w join public.course_outcomes o on o.id = w.id
  where (o.college, o.course_code, o.kind) = (w.college, w.code, w.kind) and o.outcomes = jsonb_build_array(w.line)
    and (w.stays is null or exists (select 1 from public.course_outcomes s where s.id = w.stays and s.college = o.college and s.kind = o.kind
                                      and s.course_code = 'EDUC 0670' and s.outcomes = o.outcomes))
), guard as (
  select n.gone, n.gone = 3 as ok from (select count(*) as gone from leaves) n
), removed as (
  delete from public.course_outcomes o using leaves l, guard g where g.ok and o.id = l.id returning o.id
)
select case when g.ok then jsonb_build_object('removed', (select count(*) from removed))
            else ('refused by the guard: ' || g.gone || ' of 3 rows stand as they were read')::int::text::jsonb end as result
from guard g;
