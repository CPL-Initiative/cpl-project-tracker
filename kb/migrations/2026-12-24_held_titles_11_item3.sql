-- declared-rows: public.kb_curation 11 max
-- Sam's rulings on the 11 held exhibit titles (kb/exhibits_review.json held list): his Dec 17, 2026 rulings on six of them
-- (held exhibit titles E1 to E6, docs/reference/sam_rulings.md), and the Dec 24 morning brief item 3, "3 y", to accept the clean
-- pre-fills and fix any outliers. Asked which titles the six take, Sam confirmed on Dec 24, 2026 at 7:46 AM PT:
-- "yes, keep my dec 17 rulings". At 8:10 AM PT he left the way to stage them to COBIx: "not sure on your request. just do what seems best."
-- One `_UNCLASSIFIED::<raw>` unified_title_assignment row per title, reviewer_email slee@cccco.edu, so the nightly CER
-- sync and fold read them as his saves. None of the 11 raws has an entry in kb/unified_titles.json, so a
-- kb/cer_decisions_out plan would hold every row; this follows the Dec 14 load of the 103 held titles instead.
-- INSERT only, ON CONFLICT (course_id, field) DO NOTHING: a row saved on a key first stays as saved, and the receipt names it. Add-only.
-- APPLIED live by COBIx (Supabase execute_sql) on 2026-12-24 16:52Z (8:52 AM PT), on Sam's 8:50 AM PT sign-off "Go on 2 and 3";
-- 11 of 11 rows read back. kb/migrations/.apply is NOT pointed at this file, so a merge does not run it again.
-- ROLLBACK: kb/migrations/2026-12-24_held_titles_11_item3_rollback.sql
-- Pre-read (COBIx, live, 2026-12-24 16:11Z, Supabase, read only): no kb_curation row on any of the 11 keys, exact or
-- case-insensitive, and no unified_title_merge_* row names any of the 11 ruled titles.
-- Privacy (Rule 10 a3): an exhibit title and a common title per row; no student or staff detail. The curators' existing write.
-- RECEIPT: kb/migrations/2026-12-24_held_titles_11_item3_receipt.json

insert into public.kb_curation (course_id, field, value, reviewer_email, reviewed_at) values
  ('_UNCLASSIFIED::Incident Commander- Cal OES', 'unified_title_assignment', 'Incident Commander- Cal OES', 'slee@cccco.edu', '2026-12-24T15:46:00Z'),
  ('_UNCLASSIFIED::Industry Training Evidence for CNT 8001', 'unified_title_assignment', 'Computer Networking Training Portfolio', 'slee@cccco.edu', '2026-12-24T15:46:00Z'),
  ('_UNCLASSIFIED::Portfolio - Materials Of Construction', 'unified_title_assignment', 'Materials of Construction Portfolio', 'slee@cccco.edu', '2026-12-24T15:46:00Z'),
  ('_UNCLASSIFIED::Portfolio - O.S.H.A. Based Safety Standards: Construction & Industry', 'unified_title_assignment', 'OSHA-Based Safety Standards: Construction and Industry Portfolio', 'slee@cccco.edu', '2026-12-24T15:46:00Z'),
  ('_UNCLASSIFIED::Visual Media Design Skills', 'unified_title_assignment', 'Visual Media Design Skills Portfolio', 'slee@cccco.edu', '2026-12-24T15:46:00Z'),
  ('_UNCLASSIFIED::Wildland Fire Basic Training - S-130, S-190, L-180, IS -100, IS-700', 'unified_title_assignment', 'Wildland Fire Basic Training - S-130, S-190, L-180, IS -100, IS-700', 'slee@cccco.edu', '2026-12-24T15:46:00Z'),
  ('_UNCLASSIFIED::Baldy View ROP Emergency Medical Technician Certification', 'unified_title_assignment', 'Emergency Medical Technician', 'slee@cccco.edu', '2026-12-24T15:46:00Z'),
  ('_UNCLASSIFIED::Fire Officer 3', 'unified_title_assignment', 'Fire Officer 3', 'slee@cccco.edu', '2026-12-24T15:46:00Z'),
  ('_UNCLASSIFIED::Fire Officer 4 - Formerly Executive Chief Officer', 'unified_title_assignment', 'Fire Officer 4', 'slee@cccco.edu', '2026-12-24T15:46:00Z'),
  ('_UNCLASSIFIED::Plan Examiner', 'unified_title_assignment', 'Plans Examiner', 'slee@cccco.edu', '2026-12-24T15:46:00Z'),
  ('_UNCLASSIFIED::Portfolio: Fire Fighter', 'unified_title_assignment', 'Wildland Fire Control', 'slee@cccco.edu', '2026-12-24T15:46:00Z')
on conflict (course_id, field) do nothing;

-- Read back (expect up to 11 rows):
--   select course_id, value, reviewer_email, reviewed_at from public.kb_curation
--   where field = 'unified_title_assignment' and reviewer_email = 'slee@cccco.edu'
--     and reviewed_at::timestamptz = '2026-12-24T15:46:00Z'
--     and course_id like '\_UNCLASSIFIED::%';
