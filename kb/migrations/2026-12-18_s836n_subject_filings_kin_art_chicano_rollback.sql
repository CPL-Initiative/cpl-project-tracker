-- declared-rows: public.kb_curation 3
-- Rollback of kb/migrations/2026-12-18_s836n_subject_filings_kin_art_chicano.sql. Per docs/reference/data_write_rollback.md,
-- read live first: a key a person has saved since the apply no longer carries the cohort's reviewer_email and stays;
-- set the count to the rows this will touch. It deletes the cohort's three statewide filings and nothing else.
delete from public.kb_curation where reviewer_email = 'subjects-s836n@bot'
  and field = 'subject_discipline_confirm'
  and course_id in ('_SUBJ_DISC::ART', '_SUBJ_DISC::CHICANO', '_SUBJ_DISC::KIN');
