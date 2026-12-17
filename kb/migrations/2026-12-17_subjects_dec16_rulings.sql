-- declared-rows: public.kb_curation 70
-- The Commons Subjects rulings of 2026-12-16 (D1, S1-S16; D2 writes nothing), as kb_curation rows.
-- Written by kb/_file_subjects_dec16_rulings.py from kb/reference/subjects_rulings_2026-12-16.csv and kb/reference/subjects_d1_peer_votes_2026-12-16.csv (the note docs/notes/subjects-rulings-2026-12-16.md).
-- Exact count 70, one write per row:
--   3 guarded UPDATEs add the approved title to a Dec 3 save that holds the code and no title (S9, S10, S11);
--   9 INSERTs file the S rows with no save yet (S1, S2, S3, S7, S8, S12, S13, S15, S16), as subject_decision;
--   58 INSERTs file D1's peer-agreed codes as statewide filings (_SUBJ_DISC::<CODE>); 68 disagreements held.
-- Live already, no write: S4, S5, S6, S14 (the Dec 3 saves).
-- INSERT rows md5 ab2e4fb6a24075547202d0446c2f8212, under one cohort, reviewer_email subjects-dec16@bot, ON CONFLICT DO NOTHING. The UPDATE adds only
-- local_title, title_generated and title_added, never common_code. A max cannot carry an UPDATE
-- (scripts/supabase_migrate.py), so the count is exact: where the live table differs from the read, a row takes
-- no write and the runner rolls the whole file back with nothing written; refile from a fresh read.
-- Applies from main through kb/migrations/.apply (supabase-migrate.yml) once the PR merges.
-- Privacy (Rule 10 a3): a college slug, a subject code, a title, a common code or an MQ discipline per row, and
-- the cohort id; no student or staff detail. kb/governance_surface_map.json maps both fields to DR-25.
-- RECEIPT: kb/migrations/2026-12-17_subjects_dec16_rulings_receipt.json
-- ROLLBACK: kb/migrations/2026-12-17_subjects_dec16_rulings_rollback.sql

update public.kb_curation k
   set value = (k.value::jsonb || jsonb_build_object('local_title', v.title, 'title_generated', v.gen,
                'title_added', '{"at":"2026-12-16","by":"subjects-dec16@bot","source":"the Commons Subjects rulings of 2026-12-16, approved as recommended; docs/notes/subjects-rulings-2026-12-16.md"}'::jsonb))::text
  from (values
    ('SUBJ:allan_hancock|GEOGR|credit', 'GEOG', 'Geography', true),
    ('SUBJ:allan_hancock|HUMAN|credit', 'COUN', 'Human Services', true),
    ('SUBJ:college_of_marin|H ED|credit', 'ATTR', 'Health Education', true)
  ) as v(course_id, read_common, title, gen)
 where k.field = 'subject_decision'
   and k.course_id = v.course_id
   and coalesce(k.value::jsonb->>'local_title', '') = ''
   and k.value::jsonb->>'common_code' = v.read_common
   and k.value::jsonb->'title_added' is null
   and k.reviewer_email is distinct from 'subjects-dec16@bot';

insert into public.kb_curation (course_id, field, value, reviewer_email) values
  ('SUBJ:los_angeles_city|E.S.L.|credit', 'subject_decision', '{"common_code":"ESOL","decided_at":"2026-12-16","local_title":"English as a Second Language","source":"the Commons Subjects rulings of 2026-12-16, approved as recommended; docs/notes/subjects-rulings-2026-12-16.md (S1)","title_generated":true}', 'subjects-dec16@bot'),
  ('SUBJ:los_angeles_mission|BIOL|whole', 'subject_decision', '{"carry":false,"common_code":"BIOL","decided_at":"2026-12-16","local_title":"Anatomy","source":"the Commons Subjects rulings of 2026-12-16, approved as recommended; docs/notes/subjects-rulings-2026-12-16.md (S2)","title_generated":true}', 'subjects-dec16@bot'),
  ('SUBJ:los_angeles_southwest|ENG|credit', 'subject_decision', '{"common_code":"ENGR","decided_at":"2026-12-16","local_title":"Science, Engineering and Technology","source":"the Commons Subjects rulings of 2026-12-16, approved as recommended; docs/notes/subjects-rulings-2026-12-16.md (S3)","title_generated":true}', 'subjects-dec16@bot'),
  ('SUBJ:west_los_angeles|AVIATEK|credit', 'subject_decision', '{"common_code":"AVIA","decided_at":"2026-12-16","local_title":"Aviation Technology","source":"the Commons Subjects rulings of 2026-12-16, approved as recommended; docs/notes/subjects-rulings-2026-12-16.md (S7)","title_generated":true}', 'subjects-dec16@bot'),
  ('SUBJ:west_los_angeles|THEATER|credit', 'subject_decision', '{"common_code":"THTR","decided_at":"2026-12-16","local_title":"Theater","source":"the Commons Subjects rulings of 2026-12-16, approved as recommended; docs/notes/subjects-rulings-2026-12-16.md (S8)","title_generated":true}', 'subjects-dec16@bot'),
  ('SUBJ:cypress|AC/R|credit', 'subject_decision', '{"common_code":"HVAC","decided_at":"2026-12-16","local_title":"Air Conditioning and Refrigeration","source":"the Commons Subjects rulings of 2026-12-16, approved as recommended; docs/notes/subjects-rulings-2026-12-16.md (S12)","title_generated":true}', 'subjects-dec16@bot'),
  ('SUBJ:cypress|ACR|credit', 'subject_decision', '{"common_code":"AUTB","decided_at":"2026-12-16","local_title":"Automotive Collision Repair","source":"the Commons Subjects rulings of 2026-12-16, approved as recommended; docs/notes/subjects-rulings-2026-12-16.md (S13)","title_generated":true}', 'subjects-dec16@bot'),
  ('SUBJ:glendale_community|CS/IS|credit', 'subject_decision', '{"carry":false,"common_code":"ITIS","decided_at":"2026-12-16","local_title":"Computer Science and Information Systems","source":"the Commons Subjects rulings of 2026-12-16, approved as recommended; docs/notes/subjects-rulings-2026-12-16.md (S15)","title_generated":true}', 'subjects-dec16@bot'),
  ('SUBJ:glendale_community|POL S|credit', 'subject_decision', '{"carry":false,"common_code":"POLS","decided_at":"2026-12-16","local_title":"Political Science","source":"the Commons Subjects rulings of 2026-12-16, approved as recommended; docs/notes/subjects-rulings-2026-12-16.md (S16)","title_generated":true}', 'subjects-dec16@bot'),
  ('_SUBJ_DISC::ADAP', 'subject_discipline_confirm', 'Physical Education Disabled Students', 'subjects-dec16@bot'),
  ('_SUBJ_DISC::APP', 'subject_discipline_confirm', 'Work Experience Instructors', 'subjects-dec16@bot'),
  ('_SUBJ_DISC::APWE', 'subject_discipline_confirm', 'Work Experience Instructors', 'subjects-dec16@bot'),
  ('_SUBJ_DISC::BUWE', 'subject_discipline_confirm', 'Work Experience Instructors', 'subjects-dec16@bot'),
  ('_SUBJ_DISC::CHEMISTRYCHEM', 'subject_discipline_confirm', 'Chemistry', 'subjects-dec16@bot'),
  ('_SUBJ_DISC::CHLX', 'subject_discipline_confirm', 'Chicano Studies', 'subjects-dec16@bot'),
  ('_SUBJ_DISC::CHM', 'subject_discipline_confirm', 'Chemistry', 'subjects-dec16@bot'),
  ('_SUBJ_DISC::CIMP', 'subject_discipline_confirm', 'Computer Information Systems', 'subjects-dec16@bot'),
  ('_SUBJ_DISC::CISA', 'subject_discipline_confirm', 'Computer Information Systems', 'subjects-dec16@bot'),
  ('_SUBJ_DISC::CMPSCI', 'subject_discipline_confirm', 'Computer Science', 'subjects-dec16@bot'),
  ('_SUBJ_DISC::COOP', 'subject_discipline_confirm', 'Work Experience Instructors', 'subjects-dec16@bot'),
  ('_SUBJ_DISC::COOPED', 'subject_discipline_confirm', 'Work Experience Instructors', 'subjects-dec16@bot'),
  ('_SUBJ_DISC::COSMETOLOGYCOS', 'subject_discipline_confirm', 'Cosmetology', 'subjects-dec16@bot'),
  ('_SUBJ_DISC::COTECH', 'subject_discipline_confirm', 'Electronics', 'subjects-dec16@bot'),
  ('_SUBJ_DISC::CUWE', 'subject_discipline_confirm', 'Work Experience Instructors', 'subjects-dec16@bot'),
  ('_SUBJ_DISC::EGT', 'subject_discipline_confirm', 'Work Experience Instructors', 'subjects-dec16@bot'),
  ('_SUBJ_DISC::ESLP', 'subject_discipline_confirm', 'English as a Second Language', 'subjects-dec16@bot'),
  ('_SUBJ_DISC::ESTM', 'subject_discipline_confirm', 'Construction Technology', 'subjects-dec16@bot'),
  ('_SUBJ_DISC::FDAT', 'subject_discipline_confirm', 'Fashion and Related Technologies', 'subjects-dec16@bot'),
  ('_SUBJ_DISC::FIWE', 'subject_discipline_confirm', 'Work Experience Instructors', 'subjects-dec16@bot'),
  ('_SUBJ_DISC::FLO', 'subject_discipline_confirm', 'Ornamental Horticulture', 'subjects-dec16@bot'),
  ('_SUBJ_DISC::FOTO', 'subject_discipline_confirm', 'Photography', 'subjects-dec16@bot'),
  ('_SUBJ_DISC::FRENCHFREN', 'subject_discipline_confirm', 'Foreign Languages', 'subjects-dec16@bot'),
  ('_SUBJ_DISC::FRN', 'subject_discipline_confirm', 'Foreign Languages', 'subjects-dec16@bot'),
  ('_SUBJ_DISC::FRNC', 'subject_discipline_confirm', 'Foreign Languages', 'subjects-dec16@bot'),
  ('_SUBJ_DISC::FRNH', 'subject_discipline_confirm', 'Foreign Languages', 'subjects-dec16@bot'),
  ('_SUBJ_DISC::GEDHSET', 'subject_discipline_confirm', 'Interdisciplinary-Basic Skills: Noncredit', 'subjects-dec16@bot'),
  ('_SUBJ_DISC::GERN', 'subject_discipline_confirm', 'Foreign Languages', 'subjects-dec16@bot'),
  ('_SUBJ_DISC::HTHTEK', 'subject_discipline_confirm', 'Health Information Technology', 'subjects-dec16@bot'),
  ('_SUBJ_DISC::ILA', 'subject_discipline_confirm', 'Learning Assistance or Learning Skills', 'subjects-dec16@bot'),
  ('_SUBJ_DISC::INSUR', 'subject_discipline_confirm', 'Business', 'subjects-dec16@bot'),
  ('_SUBJ_DISC::IPP', 'subject_discipline_confirm', 'Sign Language, American', 'subjects-dec16@bot'),
  ('_SUBJ_DISC::ITRN', 'subject_discipline_confirm', 'Work Experience Instructors', 'subjects-dec16@bot'),
  ('_SUBJ_DISC::JAPANESEJAPAN', 'subject_discipline_confirm', 'Foreign Languages', 'subjects-dec16@bot'),
  ('_SUBJ_DISC::LCI', 'subject_discipline_confirm', 'Foreign Languages', 'subjects-dec16@bot'),
  ('_SUBJ_DISC::LIBSKL', 'subject_discipline_confirm', 'Library Science', 'subjects-dec16@bot'),
  ('_SUBJ_DISC::MICR', 'subject_discipline_confirm', 'Biological Sciences', 'subjects-dec16@bot'),
  ('_SUBJ_DISC::MICRO', 'subject_discipline_confirm', 'Biological Sciences', 'subjects-dec16@bot'),
  ('_SUBJ_DISC::NUTF', 'subject_discipline_confirm', 'Nutritional Science/Dietetics', 'subjects-dec16@bot'),
  ('_SUBJ_DISC::OCEA', 'subject_discipline_confirm', 'Earth Science', 'subjects-dec16@bot'),
  ('_SUBJ_DISC::OCEANO', 'subject_discipline_confirm', 'Earth Science', 'subjects-dec16@bot'),
  ('_SUBJ_DISC::OCEN', 'subject_discipline_confirm', 'Earth Science', 'subjects-dec16@bot'),
  ('_SUBJ_DISC::PEL', 'subject_discipline_confirm', 'Physical Education Disabled Students', 'subjects-dec16@bot'),
  ('_SUBJ_DISC::PHAR', 'subject_discipline_confirm', 'Pharmacy Technology', 'subjects-dec16@bot'),
  ('_SUBJ_DISC::PHYSIC', 'subject_discipline_confirm', 'Physics/Astronomy', 'subjects-dec16@bot'),
  ('_SUBJ_DISC::PHYSICSPHYS', 'subject_discipline_confirm', 'Physics/Astronomy', 'subjects-dec16@bot'),
  ('_SUBJ_DISC::PM', 'subject_discipline_confirm', 'Emergency Medical Technologies', 'subjects-dec16@bot'),
  ('_SUBJ_DISC::RELS', 'subject_discipline_confirm', 'Humanities', 'subjects-dec16@bot'),
  ('_SUBJ_DISC::STEM', 'subject_discipline_confirm', 'Work Experience Instructors', 'subjects-dec16@bot'),
  ('_SUBJ_DISC::TUTR', 'subject_discipline_confirm', 'Learning Assistance or Learning Skills', 'subjects-dec16@bot'),
  ('_SUBJ_DISC::VNUR', 'subject_discipline_confirm', 'Nursing', 'subjects-dec16@bot'),
  ('_SUBJ_DISC::WEG', 'subject_discipline_confirm', 'Work Experience Instructors', 'subjects-dec16@bot'),
  ('_SUBJ_DISC::WEX', 'subject_discipline_confirm', 'Work Experience Instructors', 'subjects-dec16@bot'),
  ('_SUBJ_DISC::WINE', 'subject_discipline_confirm', 'Agricultural Production', 'subjects-dec16@bot'),
  ('_SUBJ_DISC::WKEXP', 'subject_discipline_confirm', 'Work Experience Instructors', 'subjects-dec16@bot'),
  ('_SUBJ_DISC::WKX', 'subject_discipline_confirm', 'Work Experience Instructors', 'subjects-dec16@bot'),
  ('_SUBJ_DISC::WORKEXP', 'subject_discipline_confirm', 'Work Experience Instructors', 'subjects-dec16@bot'),
  ('_SUBJ_DISC::WRKX', 'subject_discipline_confirm', 'Work Experience Instructors', 'subjects-dec16@bot')
on conflict (course_id, field) do nothing;

-- Read back (expect saves 9, filings 58, titled 3):
select json_build_object(
  'saves', count(*) filter (where reviewer_email = 'subjects-dec16@bot' and field = 'subject_decision'),
  'filings', count(*) filter (where reviewer_email = 'subjects-dec16@bot' and field = 'subject_discipline_confirm'),
  'titled', count(*) filter (where field = 'subject_decision' and value::jsonb->'title_added'->>'by' = 'subjects-dec16@bot'))
from public.kb_curation where field in ('subject_decision', 'subject_discipline_confirm');
