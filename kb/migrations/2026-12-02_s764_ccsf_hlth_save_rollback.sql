-- declared-rows: public.kb_curation 1
-- Rollback of kb/migrations/2026-12-02_s764_ccsf_hlth_save.sql (S764). Per docs/reference/data_write_rollback.md, read live first and hold out any row
-- changed since the apply. Deletes only the cohort's row, so a row a person saved under the same key stays.
-- The declared count is the row the forward file loads: 1, or the apply receipt's loaded once it is on main.
delete from public.kb_curation where reviewer_email = 'subjects-s764@bot'
  and field = 'subject_decision' and course_id = 'SUBJ:city_of_san_francisco|HLTH|nc:short-term-vocational';
