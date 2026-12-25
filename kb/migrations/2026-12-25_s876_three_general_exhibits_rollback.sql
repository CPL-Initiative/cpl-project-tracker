-- declared-rows: public.kb_curation 6
-- Rollback of kb/migrations/2026-12-25_s876_three_general_exhibits.sql (S876). Each row returns to its value and time of 2026-11-09, only while it still
-- holds exactly what the forward file wrote; read live first and lower the count if a row has changed since.
update public.kb_curation k
   set value = b.value, reviewed_at = b.reviewed_at::timestamptz
  from (values
      ('_UNCLASSIFIED::Credit By Exam San Diego City College', 'unified_title_assignment', 'Basic Refrigeration & AC Lab', '2026-11-09T12:01:59.127+00:00', 'Generic Credit by Exam: San Diego City College', '2026-12-25T01:08:00Z'),
      ('_UNCLASSIFIED::Credit By Exam San Diego City College', 'unified_title_supersedes', 'Credit by Exam', '2026-11-09T12:01:59.127+00:00', 'Basic Refrigeration and AC Lab', '2026-12-25T01:08:00Z'),
      ('_UNCLASSIFIED::Credit By Exam at Mesa', 'unified_title_assignment', 'Basic Computer Keyboarding', '2026-11-09T12:01:48.824+00:00', 'Generic Credit by Exam: San Diego Mesa College', '2026-12-25T01:08:00Z'),
      ('_UNCLASSIFIED::Credit By Exam at Mesa', 'unified_title_supersedes', 'Credit by Exam', '2026-11-09T12:01:48.824+00:00', 'Basic Computer Keyboarding', '2026-12-25T01:08:00Z'),
      ('_UNCLASSIFIED::Credit By Exam at Saddleback College', 'unified_title_assignment', 'Plant Propagation', '2026-11-09T12:01:55.704+00:00', 'Generic Credit by Exam: Saddleback College', '2026-12-25T01:27:00Z'),
      ('_UNCLASSIFIED::Credit By Exam at Saddleback College', 'unified_title_supersedes', 'Credit by Exam', '2026-11-09T12:01:55.704+00:00', 'Plant Propagation', '2026-12-25T01:27:00Z')
  ) b(course_id, field, value, reviewed_at, wrote, wrote_at)
 where k.course_id = b.course_id and k.field = b.field and k.value = b.wrote
   and k.reviewer_email = 'slee@cccco.edu' and k.reviewed_at::timestamptz = b.wrote_at::timestamptz;
