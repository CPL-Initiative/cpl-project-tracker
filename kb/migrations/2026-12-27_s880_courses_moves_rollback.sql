-- declared-rows: public.kb_curation 40
-- Rollback of kb/migrations/2026-12-27_s880_courses_moves.sql. Read live first (docs/reference/data_write_rollback.md) and set the count to the rows this will touch.
-- It takes out this file's 39 rows and gives the changed one its subject back; a row a person saved since carries that person's
-- address and stays. The changed row as it stood, its reviewer and time included, is in the runner's backup table, which the
-- receipt names after the apply.
delete from public.kb_curation
 where reviewer_email = 'cc-subjects-s880b@bot' and field = 'discipline' and course_id <> 'BUSI M1434';

update public.kb_curation
   set value = 'Business'
 where course_id = 'BUSI M1434' and field = 'discipline' and value = 'Accounting' and reviewer_email = 'cc-subjects-s880b@bot';
