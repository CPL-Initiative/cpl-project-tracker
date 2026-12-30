-- declared-rows: public.kb_curation 37
-- Rollback of kb/migrations/2026-12-29_s880_disciplines_to_confirm.sql. Read live first (docs/reference/data_write_rollback.md) and set the count to the rows this will touch.
-- It takes out this file's own rows; a row a person saved since carries that person's address and stays.
delete from public.kb_curation
 where reviewer_email = 'cc-subjects-s880c@bot' and field in ('discipline', 'discipline_bulk_confirm');
