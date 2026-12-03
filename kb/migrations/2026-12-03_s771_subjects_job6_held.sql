-- declared-rows: public.kb_curation 3
-- Subjects job 6, the three codes kb/_file_subjects_job6_saves.py held, as kb_curation rows (S771): Sam ruled
-- them at 2:56 PM PT on 2026-12-03 (relayed by COBIx), accepting the course moves each fold carries:
--   B1 glendale_community AD ST|credit (Addiction Studies) folds onto ADST, common COUN
--   B111 los_angeles_trade_technical DEISLTK|whole (Diesel and Related Technology) folds onto DIESLTK, common DIES
--   B112 los_angeles_trade_technical DIESEL|whole (Diesel and Related Technology) folds onto DIESLTK, common DIES
-- Glendale ADST's 13 credit courses move ADDS -> COUN; LATTC DIESLTK's 38 credit courses and their mint routing
-- move AUTO -> DIES. The receipt names each course.
-- Written by kb/_file_subjects_job6_held.py from kb/reference/subjects_job6_2026-12-03.csv; rows md5 8fdf169c34d64f97ed2c0bde84252653.
-- INSERT only, ON CONFLICT (course_id, field) DO NOTHING, under its own cohort, reviewer_email subjects-s771-held@bot, so the
-- job 6 rollback (subjects-s771@bot) and this one each delete only their own rows. The count is exact: a key a
-- person saved first takes no insert, and the runner rolls the whole file back with nothing written.
-- Applies from main through kb/migrations/.apply (supabase-migrate.yml) once the PR merges, after the job 6
-- filing (kb/migrations/2026-12-03_s771_subjects_job6_saves.sql) has applied.
-- Privacy (Rule 10 a3): a college slug, a subject code, a title and a common code per row, and the cohort id;
-- no student or staff detail. kb/governance_surface_map.json maps subject_decision to DR-25.
-- RECEIPT: kb/migrations/2026-12-03_s771_subjects_job6_held_receipt.json
-- ROLLBACK: kb/migrations/2026-12-03_s771_subjects_job6_held_rollback.sql

insert into public.kb_curation (course_id, field, value, reviewer_email) values
  ('SUBJ:glendale_community|AD ST|credit', 'subject_decision', '{"common_code":"COUN","decided_at":"2026-12-03","decided_by":"Sam","local_title":"Addiction Studies","source":"Sam''s ruling of 2:56 PM PT, 2026-12-03 (relayed by COBIx): file the three held job 6 codes as approved and accept the course moves; docs/notes/subjects-job6-2026-12-03.md","title_generated":true}', 'subjects-s771-held@bot'),
  ('SUBJ:los_angeles_trade_technical|DEISLTK|whole', 'subject_decision', '{"common_code":"DIES","decided_at":"2026-12-03","decided_by":"Sam","local_title":"Diesel and Related Technology","note":"probable typo of DIESLTK: its one course is GIS for Transportation; not read, no COCI match","source":"Sam''s ruling of 2:56 PM PT, 2026-12-03 (relayed by COBIx): file the three held job 6 codes as approved and accept the course moves; docs/notes/subjects-job6-2026-12-03.md","title_generated":true}', 'subjects-s771-held@bot'),
  ('SUBJ:los_angeles_trade_technical|DIESEL|whole', 'subject_decision', '{"common_code":"DIES","decided_at":"2026-12-03","decided_by":"Sam","local_title":"Diesel and Related Technology","note":"probable typo: Co-op Education Diesel course printed under DIESEL instead of DIESLTK; sibling DIESLTK is AUTO, which also looks off","source":"Sam''s ruling of 2:56 PM PT, 2026-12-03 (relayed by COBIx): file the three held job 6 codes as approved and accept the course moves; docs/notes/subjects-job6-2026-12-03.md","title_generated":true}', 'subjects-s771-held@bot')
on conflict (course_id, field) do nothing;

-- Read back (expect cohort_rows 3):
select json_build_object('cohort_rows', count(*))
from public.kb_curation where reviewer_email = 'subjects-s771-held@bot' and field = 'subject_decision'
  and course_id in ('SUBJ:glendale_community|AD ST|credit', 'SUBJ:los_angeles_trade_technical|DEISLTK|whole', 'SUBJ:los_angeles_trade_technical|DIESEL|whole');
