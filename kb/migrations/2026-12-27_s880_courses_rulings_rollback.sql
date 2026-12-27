-- declared-rows: public.kb_curation 754
-- Rollback of kb/migrations/2026-12-27_s880_courses_rulings.sql. Read live first (docs/reference/data_write_rollback.md) and set the count to the rows this will
-- touch. It takes out this file's cohort only (cc-subjects-s880@bot); a row a person saved since under the same key carries that
-- person's address and stays.
delete from public.kb_curation
 where reviewer_email in ('cc-subjects-s880@bot')
   and field in ('cross_listed_disciplines', 'discipline', 'discipline_bulk_confirm');
