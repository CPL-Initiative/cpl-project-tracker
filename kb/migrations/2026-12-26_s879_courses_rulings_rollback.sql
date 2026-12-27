-- declared-rows: public.kb_curation 2920
-- Rollback of kb/migrations/2026-12-26_s879_courses_rulings.sql. Read live first (docs/reference/data_write_rollback.md) and set the count to the rows this will
-- touch. It takes out this file's cohort only (cc-folds-s879@bot, cc-subjects-s879@bot); a row a person saved since under the same key carries that
-- person's address and stays.
delete from public.kb_curation
 where reviewer_email in ('cc-folds-s879@bot', 'cc-subjects-s879@bot')
   and field in ('cid_pattern_fold_look', 'cid_pattern_fold_retire', 'discipline', 'discipline_bulk_confirm');
