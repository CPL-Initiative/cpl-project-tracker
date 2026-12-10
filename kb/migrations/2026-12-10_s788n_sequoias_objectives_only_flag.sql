-- declared-rows: public.course_outcomes 25
-- College of the Sequoias course outlines (S788n, 2026-12-10): add the flag objectives_only_slo_link to the 25 live
-- objective rows whose outline (2019 or older) prints a link where its SLOs would be. Read 48490909051 put the flag
-- on those 25 courses (load_flag), and the loader carried no read row's load_flag, so load 48515232472 stored them
-- with pdf_outline_read alone (hunt-courses-load-drops-read-load-flag; COBIx's note 1 on #4488). The loader now
-- carries the flag (kb/_course_outcomes_load.py, the test in tests/course_outcomes_load_test.py); this file puts it
-- on the rows already live. Nothing is inserted or deleted, and no outcome text, code or confidence changes: flags only.
-- The guard: exactly 25 rows hold these ids, each a College of the Sequoias objective row of read 48490909051 whose
-- flags are exactly {pdf_outline_read} (live SELECT 2026-12-10, about 10:20Z). A failed guard raises, so nothing is
-- written. The runner backs each row up first (course_outcomes_backup_m<version>) and rolls back unless exactly 25
-- rows changed.
-- Privacy (Rule 10 a3): course rows and a flag; no student or staff detail.
-- ROLLBACK: kb/migrations/2026-12-10_s788n_sequoias_objectives_only_flag_rollback.sql

with target as (
  select o.id, o.flags from public.course_outcomes o
  where o.id in (127050, 127540, 127785, 127786, 127787, 127796, 127797, 127798, 127799, 127800, 127801, 127802, 127803, 127804, 127805, 127806, 127807, 127808, 127819, 127822, 127823, 127824, 127825, 127826, 128021)
    and o.college = 'College of the Sequoias' and o.read_run = 48490909051 and o.kind = 'objective'
),
guard as (
  select (select count(*) from target) = 25
     and (select count(*) from target t where t.flags = array['pdf_outline_read']::text[]) = 25 as ok,
     (select count(*) from target) as target_rows
),
moved as (
  update public.course_outcomes o
  set flags = o.flags || array['objectives_only_slo_link']::text[]
  from target t, guard g
  where g.ok and o.id = t.id
  returning o.id
)
select case when g.ok and (select count(*) from moved) = 25
            then jsonb_build_object('updated', (select count(*) from moved), 'min_id', (select min(id) from moved),
                                    'max_id', (select max(id) from moved))
            else ('refused by the guard: target rows ' || g.target_rows || ' (want 25), or a row''s flags are not '
                  || 'exactly {pdf_outline_read}')::int::text::jsonb
       end as result
from guard g;

-- Read back: expect 25.
--   select count(*) from public.course_outcomes where read_run = 48490909051
--   and 'objectives_only_slo_link' = any(flags);
