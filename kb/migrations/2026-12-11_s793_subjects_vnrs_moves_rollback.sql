-- declared-rows: public.kb_curation 25
-- Rollback of kb/migrations/2026-12-11_s793_subjects_vnrs_moves.sql (S793). Per docs/reference/data_write_rollback.md, read live first and hold out any
-- row changed since the apply. Deletes only the cohort's VNRS rows (the cohort is shared by the
-- MUSC, VNRS and ACCT moves, so the common_code filter keeps the other subjects' rows), and a row a person
-- saved under the same key (their own reviewer_email) stays. The count is the rows the forward file lists;
-- read the cohort's VNRS count first and set it to the apply receipt's loaded when that differs.
delete from public.kb_curation where reviewer_email = 'subjects-s793@bot'
  and field = 'subject_decision' and course_id like 'SUBJ:%' and value::jsonb->>'common_code' = 'VNRS';
