-- Rollback for kb/supabase_map_dash_reports_daily.sql (dash source fix 2b, #4271; COBIx's note 6).
--
-- That file only creates new objects, so this undo drops exactly those and nothing else: the comparison view,
-- the two gated service-role functions, the staging table and the three tables. No person-entered data lives in
-- any of them; every row was written by the nightly Custom Report load (kb/_sync_map_dash_reports.py), which logs
-- a missing table and skips, so the load keeps running after this undo. map_dashboard_feed_daily (fix 1) and
-- map_student_credit are not touched.
--
-- The map_data_loads audit rows stay on purpose (COBIx's note on #4271): the promote function writes one row there
-- per load, and this undo leaves them, so the load audit trail still shows what ran before the rollback. Only the
-- daily report tables, the view and the functions dropped below go.
--
-- Run it as one transaction, in this order (the view reads the tables; the functions write staging and live).

begin;

drop view if exists public.map_feed_vs_report_daily;

drop function if exists public.map_promote_student_aggregated_values(date, bigint, bigint);
drop function if exists public.map_clear_student_aggregated_staging();

drop table if exists public.map_dash_student_totals_daily;
drop table if exists public.map_student_aggregated_values;
drop table if exists public.stg_map_student_aggregated_values;
drop table if exists public.map_credit_distribution_daily;

commit;
