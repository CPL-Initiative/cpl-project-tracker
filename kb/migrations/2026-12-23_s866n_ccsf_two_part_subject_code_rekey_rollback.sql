-- declared-rows: public.course_outcomes 30
-- Rollback for 2026-12-23_s866n_ccsf_two_part_subject_code_rekey.sql: puts the cut course code back on the 30 City College of San Francisco
-- SLO rows it moved (F SC 106 to SC 106, P SC 11 to SC 11). The forward run's backup table
-- (course_outcomes_backup_m<version>) holds each whole row as it stood; this file restores the one column from the
-- plan. It touches only a listed id that still carries its planned full code. If a later load or a person has
-- changed one of the 30, fewer rows match, and the runner refuses the whole file on the declared count: lower the
-- count to the rows that still match, or restore from the backup table. Remove
-- kb/course_outcomes/ccsf/code_rekey_plan_s866n.json in the same PR, or the loader keeps posting the full code.
with plan(id, new_code, old_code) as (values
  (42414::bigint, 'F SC 106', 'SC 106'),
  (43123, 'F SC 107A', 'SC 107A'),
  (42415, 'F SC 107B', 'SC 107B'),
  (43124, 'F SC 108', 'SC 108'),
  (43125, 'F SC 110', 'SC 110'),
  (42417, 'F SC 111', 'SC 111'),
  (43126, 'F SC 120', 'SC 120'),
  (42418, 'F SC 125', 'SC 125'),
  (43127, 'F SC 145', 'SC 145'),
  (42419, 'F SC 150', 'SC 150'),
  (43128, 'F SC 17', 'SC 17'),
  (42420, 'F SC 50', 'SC 50'),
  (43129, 'F SC 51A', 'SC 51A'),
  (42421, 'F SC 52A', 'SC 52A'),
  (43130, 'F SC 53', 'SC 53'),
  (42422, 'F SC 55', 'SC 55'),
  (43131, 'F SC 57', 'SC 57'),
  (42423, 'F SC 61A', 'SC 61A'),
  (43132, 'F SC 62', 'SC 62'),
  (42424, 'F SC 63', 'SC 63'),
  (43133, 'F SC 64', 'SC 64'),
  (42425, 'F SC 65', 'SC 65'),
  (43134, 'F SC 75A', 'SC 75A'),
  (42426, 'F SC 75B', 'SC 75B'),
  (43135, 'F SC 75C', 'SC 75C'),
  (42427, 'F SC 75D', 'SC 75D'),
  (43136, 'F SC 75E', 'SC 75E'),
  (42428, 'F SC 75F', 'SC 75F'),
  (42416, 'P SC 11', 'SC 11'),
  (148008, 'P SC 11L', 'SC 11L')
),
back as (
  update public.course_outcomes o
  set course_code = p.old_code
  from plan p
  where o.id = p.id and o.college = 'City College of San Francisco' and o.course_code = p.new_code
  returning o.id
)
select count(*) as restored from back;
-- Read back: expect 30.
--   select count(*) from public.course_outcomes where college = 'City College of San Francisco' and course_code like 'SC %';
