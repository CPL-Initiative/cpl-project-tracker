-- declared-rows: public.kb_curation 148
-- Rollback of kb/migrations/2026-12-01_s761_subjects_college_saves.sql (S761). Per docs/reference/data_write_rollback.md, read live first and hold out any
-- row changed since the apply. Deletes only the cohort's rows, so a row a person saved under the same key
-- (their own reviewer_email) stays. The 5 North Orange CE ACAR course moves are a person's and are not touched.
-- The declared count is the rows the forward file loaded: 148, the apply receipt's loaded (kb/receipts/migration_s761_subjects_college_saves_46786135819.json). Read the cohort's count first
-- and set it to that number when a person took one of these rows back since the apply.
delete from public.kb_curation where reviewer_email = 'subjects-s761@bot'
  and ((field = 'subject_decision' and course_id like 'SUBJ:%') or (field = 'course_subject_decision' and course_id like 'CRS:%'));
