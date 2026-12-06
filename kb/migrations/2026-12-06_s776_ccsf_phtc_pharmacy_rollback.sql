-- declared-rows: public.kb_curation 1
-- Rollback of kb/migrations/2026-12-06_s776_ccsf_phtc_pharmacy.sql (S776). Per docs/reference/data_write_rollback.md,
-- read live first. It deletes the cohort's one row; a row a person saved under the same key stays.
delete from public.kb_curation where reviewer_email = 'subjects-s776-csr-audit@bot'
  and field = 'subject_decision'
  and course_id = 'SUBJ:city_of_san_francisco|PHTC|credit';
