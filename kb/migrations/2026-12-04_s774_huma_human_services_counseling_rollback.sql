-- declared-rows: public.kb_curation 8
-- Rollback of kb/migrations/2026-12-04_s774_huma_human_services_counseling.sql (S774). Per docs/reference/data_write_rollback.md, read live first; set the count to the rows this
-- will delete. Deletes the cohort's discipline rows on the 8 keys only; a row a person saved under the same key stays.
delete from public.kb_curation where reviewer_email = 'subjects-s774-c4@bot' and field = 'discipline'
  and course_id in ('HUMA M1001', 'HUMA M10AD', 'HUMA M10AG', 'HUMA M10AM', 'HUMA M10BH', 'HUMA M10BI', 'HUMA M10BJ', 'HUMA M10BK');
