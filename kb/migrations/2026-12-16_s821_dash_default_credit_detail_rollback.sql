-- Rollback for kb/migrations/2026-12-16_s821_dash_default_credit_detail.sql (S821, 2026-12-16).
-- Drops the one column the migration added to public.map_dash_student_totals_daily, and its check. The column is
-- derived nightly from map_student_credit, so nothing a person entered is lost; the College Activity table falls back
-- to the units by kind (default_spec_area, _course, _elective). Revert the sync's write of the column first
-- (kb/_sync_map_dash_reports.py), or the next nightly load fails on the missing column.
alter table public.map_dash_student_totals_daily drop constraint if exists map_dash_student_totals_daily_detail_is_array;
alter table public.map_dash_student_totals_daily drop column if exists default_credit_detail;
