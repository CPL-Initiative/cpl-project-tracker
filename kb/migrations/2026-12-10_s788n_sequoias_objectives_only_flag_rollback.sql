-- declared-rows: public.course_outcomes 25
-- Rollback for 2026-12-10_s788n_sequoias_objectives_only_flag.sql: takes the flag objectives_only_slo_link off the 25
-- rows it flagged, leaving every other flag as it stands. The forward run's backup table
-- (course_outcomes_backup_m<version>) holds each whole row as it stood. It touches only these ids of College of the
-- Sequoias's read 48490909051, so a row a later load or a person changed keeps its other flags.
with back as (
  update public.course_outcomes o
  set flags = array_remove(o.flags, 'objectives_only_slo_link')
  where o.id in (127050, 127540, 127785, 127786, 127787, 127796, 127797, 127798, 127799, 127800, 127801, 127802, 127803, 127804, 127805, 127806, 127807, 127808, 127819, 127822, 127823, 127824, 127825, 127826, 128021)
    and o.college = 'College of the Sequoias' and o.read_run = 48490909051
    and 'objectives_only_slo_link' = any(o.flags)
  returning o.id
)
select count(*) as restored from back;
-- Read back: expect 0.
--   select count(*) from public.course_outcomes where read_run = 48490909051
--   and 'objectives_only_slo_link' = any(flags);
