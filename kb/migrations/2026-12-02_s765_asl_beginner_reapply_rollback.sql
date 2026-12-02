-- declared-rows: public.kb_curation 1
-- Rollback of kb/migrations/2026-12-02_s765_asl_beginner_reapply.sql (S765): puts the Beginner row back as the S765 live
-- read found it. Per docs/reference/data_write_rollback.md, read live first and hold out a row changed since the apply.
update public.kb_curation set value = 'American Sign Language 1'
 where course_id = '_UNCLASSIFIED::American Sign Language Beginner Level - Credit by Exam' and field = 'unified_title_assignment'
   and value = 'Elementary American Sign Language 1' and reviewer_email = 'slee@cccco.edu';
