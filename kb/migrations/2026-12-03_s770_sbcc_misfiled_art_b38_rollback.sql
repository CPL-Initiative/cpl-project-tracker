-- declared-rows: public.course_outcomes 2
-- Rollback of kb/migrations/2026-12-03_s770_sbcc_misfiled_art_b38.sql (S770): puts both rows back as the S770 live read
-- found them. Per docs/reference/data_write_rollback.md, read live first and hold out a row changed since the apply.
update public.course_outcomes
   set college = 'Santa Barbara City College', flags = array['tenant_college_differs', 'no_code_match']
 where id in (77379, 77380) and college = 'Bakersfield College' and course_code = 'ART B38'
   and read_run = 46306454606;
