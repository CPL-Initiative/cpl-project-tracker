-- Enable pg_cron (S789, 2026-12-10), step 1 of the Sierra chat retention Sam ruled on 2026-12-09 (90 days, #4439).
-- The retention file schedules its jobs with cron.schedule, which inserts into cron.job. The migration runner backs up
-- every declared table before the file runs, so cron.job must exist first: this file creates the extension alone and
-- writes no rows (no header needed). The retention file follows in its own .apply once a live read confirms cron.job
-- exists and the migration role may create the runner's backup table in the cron schema.
-- Live read before this file: pg_cron not installed, version 1.6.4 available.
-- Undo: drop extension if exists pg_cron;  (safe while no job is scheduled)
create extension if not exists pg_cron with schema pg_catalog;
