-- declared-rows: public.kb_curation 3
-- Rollback of kb/migrations/2026-12-02_s764_asl_saves.sql (S764): puts Sam's three rows back exactly as the 2026-12-02 live read found them.
-- Per docs/reference/data_write_rollback.md, read live first and hold out any row changed since the apply.
update public.kb_curation set value = 'American Sign Language 1'
 where course_id = '_UNCLASSIFIED::American Sign Language Beginner Level - Credit by Exam' and field = 'unified_title_assignment'
   and value = 'Elementary American Sign Language 1' and reviewer_email = 'slee@cccco.edu';

insert into public.kb_curation (course_id, field, value, reviewer_email) values
  ('_UNCLASSIFIED::Intermediate American Sign Language II ASL 004 Cx', 'unified_title_supersedes', 'American Sign Language Intermediate', 'slee@cccco.edu'),
  ('_UNCLASSIFIED::American Sign Language Intermediate Level - Credit by Exam', 'unified_title_supersedes', 'American Sign Language Intermediate', 'slee@cccco.edu')
on conflict (course_id, field) do nothing;
