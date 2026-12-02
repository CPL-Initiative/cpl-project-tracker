-- declared-rows: public.kb_curation 1
-- S765: re-applies the one UPDATE of kb/migrations/2026-12-02_s764_asl_saves.sql (#4090, run 46976095990). That run
-- deleted the two supersede rows, but the runner's backup trigger returned OLD on UPDATE, so Postgres wrote the old row
-- back and the Beginner row still read "American Sign Language 1" at the S765 live read (backup table
-- public.kb_curation_backup_m20261202213846 holds it). The runner fix ships in the same PR, so this file applies with it.
-- Sam's answer in session S764, 2026-12-02 ("1&2 yes to your recs"): the Beginner Credit by Exam title moves to
-- "Elementary American Sign Language 1". Guarded on key, field, value and reviewer, so a row changed since the
-- S765 read is left alone and the declared count stops the apply.
-- RECEIPT: kb/migrations/2026-12-02_s765_asl_beginner_reapply_receipt.json
-- ROLLBACK: kb/migrations/2026-12-02_s765_asl_beginner_reapply_rollback.sql

update public.kb_curation set value = 'Elementary American Sign Language 1'
 where course_id = '_UNCLASSIFIED::American Sign Language Beginner Level - Credit by Exam' and field = 'unified_title_assignment'
   and value = 'American Sign Language 1' and reviewer_email = 'slee@cccco.edu';
