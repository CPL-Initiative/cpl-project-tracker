-- declared-rows: public.kb_curation 1
-- Undo of kb/migrations/2026-12-16_s819_kine_m1152_keep_backfill.sql (S819). Deletes exactly the row that load
-- inserted: it carries reviewer_email keep-backfill-s819@bot. A discipline a person saved on KINE M1152, before or
-- since, carries the person's own address (a later save replaces the cohort's address on the row), so it stays.
-- Per docs/reference/data_write_rollback.md, read live first and set the declared count to the cohort's rows
-- (1 if the load inserted it and no person has saved the field since; 0 means there is nothing to undo, do not run):
--   select count(*) from public.kb_curation
--    where course_id = 'KINE M1152' and field = 'discipline' and reviewer_email = 'keep-backfill-s819@bot';
-- The runner copies the deleted row into kb_curation_backup_m<version> first.
delete from public.kb_curation
 where course_id = 'KINE M1152' and field = 'discipline' and reviewer_email = 'keep-backfill-s819@bot';
