-- declared-rows: public.kb_curation 3
-- Sam's answers in session S764, 2026-12-02 ("1&2 yes to your recs"), on two Exhibits titles his own saves left
-- unfolded (found by the Exhibits List's supersedes fold, claude/s764-exhibits-followups):
--   1. "American Sign Language Beginner Level - Credit by Exam": his Oct 31 save files it under "American Sign
--      Language 1", a title his later saves replace with "Elementary American Sign Language 1". It moves there.
--   2. "American Sign Language Intermediate": three of his saves each mark it replaced, by Intermediate American Sign
--      Language 1 (ASL 003 Cx), 2 (ASL 004 Cx) and "Intermediate American Sign Language" (Credit by Exam). His pick is
--      Intermediate American Sign Language 1, so the other two replacement marks come off; each row's own title
--      filing stays as he saved it.
-- A guarded UPDATE of one row and a guarded DELETE of two, each matched on its key, field, value and reviewer, so a
-- row changed since the 2026-12-02 live read is left alone and the declared count stops the apply. The runner copies
-- each row into public.kb_curation_backup_m<version> first; the receipt's undo line restores them.
-- RECEIPT: kb/migrations/2026-12-02_s764_asl_saves_receipt.json
-- ROLLBACK: kb/migrations/2026-12-02_s764_asl_saves_rollback.sql

update public.kb_curation set value = 'Elementary American Sign Language 1'
 where course_id = '_UNCLASSIFIED::American Sign Language Beginner Level - Credit by Exam' and field = 'unified_title_assignment'
   and value = 'American Sign Language 1' and reviewer_email = 'slee@cccco.edu';

delete from public.kb_curation
 where field = 'unified_title_supersedes' and value = 'American Sign Language Intermediate'
   and reviewer_email = 'slee@cccco.edu'
   and course_id in ('_UNCLASSIFIED::Intermediate American Sign Language II ASL 004 Cx', '_UNCLASSIFIED::American Sign Language Intermediate Level - Credit by Exam');
