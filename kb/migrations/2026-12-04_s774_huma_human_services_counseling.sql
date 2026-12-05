-- declared-rows: public.kb_curation 8
-- Subjects job 6, request C4 (S774): Allan Hancock's Human Services courses (local subject HUMAN, printed HU SER,
-- TOP 2104.00) sit on the Humanities discipline under HUMA M-IDs. Sam ruled Dec 4, 2026, 7:30 AM PT: move HUMA
-- M10AA through M10BK, M1001 and M10BH to Counseling/Human Services after checking other colleges' members for true
-- Humanities, keep those in Humanities, and leave college local subject codes unchanged.
-- Saved as a field=discipline ruling, never a validated_at PATCH (issue #3447: the reseed reverts a PATCH).
-- Discipline value: Counseling, where the 38 other TOP 2104.00 M-IDs already sit (unified_courses_data.js, 2026-12-04).
-- The 8 keys are the live M-IDs whose members are all Hancock HUMAN courses (unified_courses_members.js, 2026-12-04
-- 06:25). HUMA M10AA, AB, AC, AE, AF, AI, AJ, AK and AX are merge_into HUMA M1001 (live kb_curation, S774), so
-- they follow M1001 and take no row of their own.
-- Kept in Humanities (other colleges' true Humanities, or not Human Services), no row written:
--   HUMA M10AH Allan Hancock SPCOM 1291F (TOP 1506.00, speech communication, not the HUMAN code)
--   HUMA M10AL De Anza ELIT 047A World Literature: Antiquity to the 1500s
--   HUMA M10AN, M10AO College of the Canyons HUMAN 115, 116 Survey of Humanities I, II
--   HUMA M10AR MiraCosta HUMN 201 Cultural Eras in the Humanities
--   HUMA M10AV Irvine Valley HUM 4 The Culture of the Modern World
--   HUMA M10BA, M10BB CCSF LGBT 11, 75 (LGBTQ+ film history)
--   HUMA M10BC, M10BD Citrus HUM 102H, 102 Humanities from the Renaissance (M10BC is honors_of M10BD)
--   HUMA M10BG Cosumnes River PHI 495
--   HUMA M10AT, M10AU (merged into HUMA M1111) and M10BE, M10BF (merged into ENGL M1312) are outside the move.
-- Live read before this file (S774): no discipline row on any of the 8 keys; no pending merge confirm on them.
-- INSERT only, ON CONFLICT (course_id, field) DO NOTHING, cohort reviewer_email subjects-s774-c4@bot. A key a person saves first
-- takes no insert, and the runner rolls the file back when the count is short of 8.
-- Privacy (Rule 10 a3): an M-ID and a discipline name per row; no student or staff detail. field=discipline is the
-- curators' existing write on this table.
-- RECEIPT: kb/migrations/2026-12-04_s774_huma_human_services_counseling_receipt.json
-- ROLLBACK: kb/migrations/2026-12-04_s774_huma_human_services_counseling_rollback.sql

insert into public.kb_curation (course_id, field, value, reviewer_email) values
  ('HUMA M1001', 'discipline', 'Counseling', 'subjects-s774-c4@bot'),
  ('HUMA M10AD', 'discipline', 'Counseling', 'subjects-s774-c4@bot'),
  ('HUMA M10AG', 'discipline', 'Counseling', 'subjects-s774-c4@bot'),
  ('HUMA M10AM', 'discipline', 'Counseling', 'subjects-s774-c4@bot'),
  ('HUMA M10BH', 'discipline', 'Counseling', 'subjects-s774-c4@bot'),
  ('HUMA M10BI', 'discipline', 'Counseling', 'subjects-s774-c4@bot'),
  ('HUMA M10BJ', 'discipline', 'Counseling', 'subjects-s774-c4@bot'),
  ('HUMA M10BK', 'discipline', 'Counseling', 'subjects-s774-c4@bot')
on conflict (course_id, field) do nothing;

-- Read back (expect cohort_rows 8):
select json_build_object('cohort_rows', count(*))
from public.kb_curation where reviewer_email = 'subjects-s774-c4@bot' and field = 'discipline'
  and course_id in ('HUMA M1001', 'HUMA M10AD', 'HUMA M10AG', 'HUMA M10AM', 'HUMA M10BH', 'HUMA M10BI', 'HUMA M10BJ', 'HUMA M10BK');
