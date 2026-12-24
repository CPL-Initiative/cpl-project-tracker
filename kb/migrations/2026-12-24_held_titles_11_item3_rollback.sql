-- declared-rows: public.kb_curation 11
-- Undo of kb/migrations/2026-12-24_held_titles_11_item3.sql. Deletes only the rows that load inserted, and only while each still holds exactly
-- what it wrote (same key, field, value, reviewer_email slee@cccco.edu and reviewed_at). A row changed since, or a
-- row that was already on a key before the load, is left alone. Per docs/reference/data_write_rollback.md, read live
-- first and set the declared count to the rows still as written (11 if none changed since the load).
-- The nightly fold does not unfold a raw it already filed: after this, revert that run's kb/unified_titles.json entries
-- for these raws.
delete from public.kb_curation k
 using (values
  ('_UNCLASSIFIED::Incident Commander- Cal OES', 'Incident Commander- Cal OES', 'slee@cccco.edu', '2026-12-24T15:46:00Z'),
  ('_UNCLASSIFIED::Industry Training Evidence for CNT 8001', 'Computer Networking Training Portfolio', 'slee@cccco.edu', '2026-12-24T15:46:00Z'),
  ('_UNCLASSIFIED::Portfolio - Materials Of Construction', 'Materials of Construction Portfolio', 'slee@cccco.edu', '2026-12-24T15:46:00Z'),
  ('_UNCLASSIFIED::Portfolio - O.S.H.A. Based Safety Standards: Construction & Industry', 'OSHA-Based Safety Standards: Construction and Industry Portfolio', 'slee@cccco.edu', '2026-12-24T15:46:00Z'),
  ('_UNCLASSIFIED::Visual Media Design Skills', 'Visual Media Design Skills Portfolio', 'slee@cccco.edu', '2026-12-24T15:46:00Z'),
  ('_UNCLASSIFIED::Wildland Fire Basic Training - S-130, S-190, L-180, IS -100, IS-700', 'Wildland Fire Basic Training - S-130, S-190, L-180, IS -100, IS-700', 'slee@cccco.edu', '2026-12-24T15:46:00Z'),
  ('_UNCLASSIFIED::Baldy View ROP Emergency Medical Technician Certification', 'Emergency Medical Technician', 'slee@cccco.edu', '2026-12-24T15:46:00Z'),
  ('_UNCLASSIFIED::Fire Officer 3', 'Fire Officer 3', 'slee@cccco.edu', '2026-12-24T15:46:00Z'),
  ('_UNCLASSIFIED::Fire Officer 4 - Formerly Executive Chief Officer', 'Fire Officer 4', 'slee@cccco.edu', '2026-12-24T15:46:00Z'),
  ('_UNCLASSIFIED::Plan Examiner', 'Plans Examiner', 'slee@cccco.edu', '2026-12-24T15:46:00Z'),
  ('_UNCLASSIFIED::Portfolio: Fire Fighter', 'Wildland Fire Control', 'slee@cccco.edu', '2026-12-24T15:46:00Z')
 ) d(course_id, value, reviewer_email, reviewed_at)
 where k.course_id = d.course_id and k.field = 'unified_title_assignment'
   and k.value = d.value and k.reviewer_email = d.reviewer_email
   and k.reviewed_at::timestamptz = d.reviewed_at::timestamptz;
