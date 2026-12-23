-- declared-rows: public.course_outcomes 30
-- City College of San Francisco course outlines (S866n, 2026-12-23): give the stored course code of 30 live SLO rows
-- the first word of its subject. The college prints two-part subjects (F SC Fire Science, P SC Physical Science);
-- the outline index keyed them by the second word alone until #5341, so reads 44748015052 (Nov 20) and 49321901121
-- (Dec 14) filed and loaded F SC 106 as SC 106 and P SC 11 as SC 11. The rows join no course, and 28 Active-program
-- courses are counted as lacking SLOs (hunt-courses-ccsf-outline-codes-lost-first-letter-s866n). Nothing is inserted
-- or deleted and no outcome text changes: course_code only. The plan, row by row:
-- kb/course_outcomes/ccsf/code_rekey_plan_s866n.json (the loader reads it, so a later load posts the full code).
-- The guard (live SELECT 2026-12-23, 11:22Z): exactly 30 rows hold the listed ids, each a row of this college under
-- the listed cut code, read run and fingerprint; no other row of the college carries a code that starts 'SC '; and
-- no row of the college already carries a planned full code. A failed guard raises, so nothing is written. The
-- runner backs each row up first (course_outcomes_backup_m<version>) and rolls back unless exactly 30 rows changed.
-- Privacy (Rule 10 a3): course codes; no student or staff detail. No person entered these rows (a queue load).
-- ROLLBACK: kb/migrations/2026-12-23_s866n_ccsf_two_part_subject_code_rekey_rollback.sql

with plan(id, old_code, new_code, read_run, fingerprint) as (values
  (42414::bigint, 'SC 106', 'F SC 106', 44748015052::bigint, 'dafc764701e2058f1e7e6f6e4f992d02'),
  (43123, 'SC 107A', 'F SC 107A', 44748015052, 'bb7cfca19beec28980c509a389f1a7c0'),
  (42415, 'SC 107B', 'F SC 107B', 44748015052, '3573159439e9e72de3ec93b73e83b8eb'),
  (43124, 'SC 108', 'F SC 108', 44748015052, '5f911240f69e0574abdce3e9e34b4ffa'),
  (43125, 'SC 110', 'F SC 110', 44748015052, 'bac3b43ff9f7b6b784ee8d0c9f1167c6'),
  (42417, 'SC 111', 'F SC 111', 44748015052, '48cfb8b76850dbd63db2589a86702b63'),
  (43126, 'SC 120', 'F SC 120', 44748015052, '79cc28ade2e64163e1fd18279b80e7f4'),
  (42418, 'SC 125', 'F SC 125', 44748015052, 'c46f74d3a18bd4729b12d0fa8818b8de'),
  (43127, 'SC 145', 'F SC 145', 44748015052, '6b5c1636e55bbeb321b06ab90058a9c3'),
  (42419, 'SC 150', 'F SC 150', 44748015052, '5f32ef7aef24fe95bfb17b7f9a6b9b0d'),
  (43128, 'SC 17', 'F SC 17', 44748015052, '9258f5a46a766b5dc0f8801cbf31ad97'),
  (42420, 'SC 50', 'F SC 50', 44748015052, '16f0aadb7bf489fd1763822953b301f9'),
  (43129, 'SC 51A', 'F SC 51A', 44748015052, '7dd93bd8d3728e3193f18cc120e90648'),
  (42421, 'SC 52A', 'F SC 52A', 44748015052, 'c67a37f58c6b57f74412b5f185dcb601'),
  (43130, 'SC 53', 'F SC 53', 44748015052, 'eeaa4c8bbb35f889b521cb43e5e8738a'),
  (42422, 'SC 55', 'F SC 55', 44748015052, '76961a2ede922f8359f4531cd9265dd4'),
  (43131, 'SC 57', 'F SC 57', 44748015052, '81ef0e062837c9b3f600c5badecd5ff0'),
  (42423, 'SC 61A', 'F SC 61A', 44748015052, 'c986e7b9b0bbed7607d33a88953e73d7'),
  (43132, 'SC 62', 'F SC 62', 44748015052, 'd15c339bf543cd00dbc7edab0bd4aba9'),
  (42424, 'SC 63', 'F SC 63', 44748015052, '3f03ad3d0c888a78c03601d2639ee911'),
  (43133, 'SC 64', 'F SC 64', 44748015052, '8caef8226f18b86861c74ed83c1679ec'),
  (42425, 'SC 65', 'F SC 65', 44748015052, '330542753de3e97dc2ea1d64ca59df70'),
  (43134, 'SC 75A', 'F SC 75A', 44748015052, '8c760fdea3df2674c7e038b814e56430'),
  (42426, 'SC 75B', 'F SC 75B', 44748015052, '43bf0eea06e84ca04e47fc594d17f05a'),
  (43135, 'SC 75C', 'F SC 75C', 44748015052, 'd5bc5a30c733b7e662230b579ac3418b'),
  (42427, 'SC 75D', 'F SC 75D', 44748015052, '3b5de2978433591ba3fd6f336a8b49b4'),
  (43136, 'SC 75E', 'F SC 75E', 44748015052, 'd84aa039fe743ef728304119145a550a'),
  (42428, 'SC 75F', 'F SC 75F', 44748015052, '8cbfc5f11359176c12d1f34c0ba91603'),
  (42416, 'SC 11', 'P SC 11', 44748015052, 'c57b93a6d5ab28d8a8d472c5ed3cdc93'),
  (148008, 'SC 11L', 'P SC 11L', 49321901121, '4081b96160f37e0e4defa0b3ccb97805')
),
target as (
  select o.id, p.new_code
  from public.course_outcomes o join plan p on p.id = o.id
  where o.college = 'City College of San Francisco' and o.course_code = p.old_code and o.read_run = p.read_run
    and o.fingerprint = p.fingerprint and o.kind = 'slo' and o.source_system = 'curricunet'
),
cut as (
  select count(*) as n from public.course_outcomes o
  where o.college = 'City College of San Francisco' and o.course_code like 'SC %'
),
taken as (
  select count(*) as n from public.course_outcomes o join plan p on p.new_code = o.course_code
  where o.college = 'City College of San Francisco'
),
guard as (
  select (select count(*) from target) = 30 and (select n from cut) = 30 and (select n from taken) = 0 as ok,
     (select count(*) from target) as target_rows, (select n from cut) as cut_rows, (select n from taken) as taken_rows
),
moved as (
  update public.course_outcomes o
  set course_code = t.new_code
  from target t, guard g
  where g.ok and o.id = t.id
  returning o.id
)
select case when g.ok and (select count(*) from moved) = 30
            then jsonb_build_object('updated', (select count(*) from moved),
                                    'ids', (select jsonb_agg(id order by id) from moved))
            else ('refused by the guard: target rows ' || g.target_rows || ' (want 30), rows of the college under an '
                  || 'SC code ' || g.cut_rows || ' (want 30), rows already at a planned full code ' || g.taken_rows
                  || ' (want 0)')::int::text::jsonb
       end as result
from guard g;

-- Read back: expect 30 and 0.
--   select count(*) filter (where course_code ~ '^[FP] SC ') full_code, count(*) filter (where course_code like 'SC %') cut
--   from public.course_outcomes where college = 'City College of San Francisco';
