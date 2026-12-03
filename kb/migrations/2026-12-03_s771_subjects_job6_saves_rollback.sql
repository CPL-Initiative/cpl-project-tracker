-- declared-rows: public.kb_curation 131
-- Rollback of kb/migrations/2026-12-03_s771_subjects_job6_saves.sql (S771). Per docs/reference/data_write_rollback.md, read live first and hold out any
-- row changed since the apply. Deletes only the cohort's rows, so a row a person saved under the same key
-- (their own reviewer_email) stays.
-- The declared count is the rows the forward file loaded: 131, the max, until the apply receipt is on main. Read the cohort's count first
-- and set it to that number when a person took one of these rows back since the apply.
delete from public.kb_curation where reviewer_email = 'subjects-s771@bot'
  and field = 'subject_decision' and course_id like 'SUBJ:%';
