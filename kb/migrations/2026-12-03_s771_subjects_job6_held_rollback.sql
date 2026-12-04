-- declared-rows: public.kb_curation 3
-- Rollback of kb/migrations/2026-12-03_s771_subjects_job6_held.sql (S771). Per docs/reference/data_write_rollback.md, read live first; set the count to the
-- rows this will delete. It deletes the cohort's rows on the three keys only; a row a person saved under the
-- same key (their own reviewer_email) stays, and the job 6 cohort (subjects-s771@bot) is not touched.
delete from public.kb_curation where reviewer_email = 'subjects-s771-held@bot'
  and field = 'subject_decision'
  and course_id in ('SUBJ:glendale_community|AD ST|credit', 'SUBJ:los_angeles_trade_technical|DEISLTK|whole', 'SUBJ:los_angeles_trade_technical|DIESEL|whole');
