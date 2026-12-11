-- declared-rows: public.program_requirement_records 11
-- Rollback for kb/migrations/2026-12-11_s793_calbright_catalog_records.sql (S793), NOT applied. Before it runs, put the
-- forward run's version (its migrate receipt, backup_tables) in place of VERSION below: the runner's backup table holds
-- each of the 10 updated rows whole as it stood. The forward UPDATE's returned "before" holds the same values.
-- It restores a row only while its extracted_run still equals its backup copy's (the forward run leaves that run
-- unchanged, so this stops a restore over a later re-read, not over a later edit) and no person checked it since,
-- and it deletes 42338 only while it is unchecked at run
-- 20261211. It writes all 11 or raises.
with r as (
update public.program_requirement_records t
   set program_title = b.program_title, award = b.award, catalog_year = b.catalog_year, source_url = b.source_url,
       measure = b.measure, total_min = b.total_min, total_max = b.total_max, record = b.record, checks = b.checks
  from public.program_requirement_records_backup_mVERSION b
 where t.college = 'Calbright College Credit' and b.college = t.college and b.control_number = t.control_number
   and t.control_number in ('38571', '38572', '38573', '41516', '43231', '43528', '43529', '44618', '44851', '46233') and t.checked is not true and t.extracted_run = b.extracted_run
returning t.control_number),
d as (
delete from public.program_requirement_records
 where college = 'Calbright College Credit' and control_number in ('42338')
   and checked is not true and extracted_run = 20261211
returning control_number)
select case when (select count(*) from r) = 10 and (select count(*) from d) = 1
            then json_build_object('restored', (select json_agg(control_number) from r),
                                   'deleted', (select json_agg(control_number) from d))
            else ('s793 rollback: ' || (select count(*) from r) || ' of 10 restored, '
                  || (select count(*) from d) || ' of 1 deleted')::int::text::json end as returned;
