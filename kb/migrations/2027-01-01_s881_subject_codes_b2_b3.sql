-- declared-rows: public.kb_curation 37 max
-- Twenty local subject codes, 37 colleges' rows, 849 credit courses, each printed name filed under its common subject (S881).
-- Sam's yes: __SAMS_YES__
-- The file refuses, with nothing written, while that token stands in a row: the last statement but one reads it back inside the transaction.
--   Batch 2, 15 rows, 412 credit courses:
--     NS        Nursing Science under NRSR: 4 colleges, 99 credit courses
--     RT / R T  Radiologic Technology under RADT: 2 colleges, 78 credit courses
--     A-IND     Industrial Apprenticeship under MANU: 1 college, 29 credit courses
--     FS        Film and Media Studies under FTVE: 1 college, 29 credit courses
--     RT        Respiratory Therapist under RSPT: 1 college, 45 credit courses
--     ET        Environmental Technology under ENVS: 1 college, 28 credit courses
--     ET        Electronic Technology under ELET: 2 colleges, 26 credit courses
--     FS        Fire Science Technology under FIRE: 1 college, 32 credit courses
--     HOSP      Culinary Arts/Hospitality under CULN: 1 college, 23 credit courses
--     ELCT      Electricity -- Electronics under ELCT: 1 college, 23 credit courses
--   Batch 3, 22 rows, 437 credit courses:
--     PEAC      Physical Education Activity under KINE: 1 college, 99 credit courses
--     ET        Engineering Technology under ENGT: 3 colleges, 42 credit courses
--     A-ELE     Electrical Apprenticeship under ELEC: 1 college, 17 credit courses
--     FS        Fire Technology under FIRE: 1 college, 88 credit courses
--     IT        Industrial Technology under INDT: 7 colleges, 43 credit courses
--     ELCT      Electrician under ELEC: 1 college, 25 credit courses
--     AT        Automotive under AUTO: 1 college, 20 credit courses
--     ELCT      Electricity under ELEC: 1 college, 14 credit courses
--     HS        Health Sciences under HLTH: 5 colleges, 44 credit courses
--     ELCT      Electronics and Computer Technology under ELCT: 1 college, 45 credit courses
-- The rows are COBIx's staged files (#3358): batch 2 refile.sql, sha256 339ec850c93fb0112f57ae3ec35b88112a06e33e79378233f8d9c795e05c1527;
-- batch 3 refile.sql, sha256 7730a7c78aa0451ba0a637b1e76f4c342e8adea8288aa9e1ba5cac238638a3cc. Two fields of the value differ from them: source and
-- decided_at carry Sam's typed yes and its day.
-- Chabot PEAC takes a row of its own; the saved title on SUBJ:chabot|PEACBTC|credit stays as it is.
-- The 13 noncredit courses under these codes keep what they have. No course card changes here.
-- Read live at 2027-01-01T12:03:13Z: kb_curation holds none of the 37 keys. Counted on main 7f5240d0c6: all 37 codes stand with no common subject,
-- 849 credit courses, no count moved since the batches were staged.
-- INSERT only, ON CONFLICT DO NOTHING: a key a person saves before the apply keeps that person's save. One cohort for each batch.
-- Privacy (Rule 10 a3): a subject code, a title and the cohort id per row; no student or staff detail. kb/governance_surface_map.json maps
-- the field to DR-25.
-- RECEIPT: kb/migrations/2027-01-01_s881_subject_codes_b2_b3_receipt.json
-- ROLLBACK: kb/migrations/2027-01-01_s881_subject_codes_b2_b3_rollback.sql

insert into public.kb_curation (course_id, field, value, reviewer_email) values
  ('SUBJ:glendale_community|NS|credit', 'subject_decision', '{"common_code":"NRSR","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Nursing Science","source":"Subjects lightning round job 7 (codes), batch 2; owner ruling: __SAMS_YES__","was":{"common_code":null,"common_source":null}}', 'subjects-lr-job7-b2-20261231@bot'),
  ('SUBJ:moorpark|NS|credit', 'subject_decision', '{"common_code":"NRSR","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Nursing Science","source":"Subjects lightning round job 7 (codes), batch 2; owner ruling: __SAMS_YES__","was":{"common_code":null,"common_source":null}}', 'subjects-lr-job7-b2-20261231@bot'),
  ('SUBJ:ventura|NS|credit', 'subject_decision', '{"common_code":"NRSR","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Nursing Science","source":"Subjects lightning round job 7 (codes), batch 2; owner ruling: __SAMS_YES__","was":{"common_code":null,"common_source":null}}', 'subjects-lr-job7-b2-20261231@bot'),
  ('SUBJ:antelope_valley|NS|credit', 'subject_decision', '{"common_code":"NRSR","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Nursing Science","source":"Subjects lightning round job 7 (codes), batch 2; owner ruling: __SAMS_YES__","was":{"common_code":null,"common_source":null}}', 'subjects-lr-job7-b2-20261231@bot'),
  ('SUBJ:cabrillo|RT|credit', 'subject_decision', '{"common_code":"RADT","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Radiologic Technology","source":"Subjects lightning round job 7 (codes), batch 2; owner ruling: __SAMS_YES__","was":{"common_code":null,"common_source":null}}', 'subjects-lr-job7-b2-20261231@bot'),
  ('SUBJ:foothill|R T|credit', 'subject_decision', '{"common_code":"RADT","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Radiologic Technology","source":"Subjects lightning round job 7 (codes), batch 2; owner ruling: __SAMS_YES__","was":{"common_code":null,"common_source":null}}', 'subjects-lr-job7-b2-20261231@bot'),
  ('SUBJ:san_joaquin_delta|A-IND|credit', 'subject_decision', '{"common_code":"MANU","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Industrial Apprenticeship","source":"Subjects lightning round job 7 (codes), batch 2; owner ruling: __SAMS_YES__","was":{"common_code":null,"common_source":null}}', 'subjects-lr-job7-b2-20261231@bot'),
  ('SUBJ:santa_barbara_city|FS|credit', 'subject_decision', '{"common_code":"FTVE","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Film and Media Studies","source":"Subjects lightning round job 7 (codes), batch 2; owner ruling: __SAMS_YES__","was":{"common_code":null,"common_source":null}}', 'subjects-lr-job7-b2-20261231@bot'),
  ('SUBJ:ohlone|RT|credit', 'subject_decision', '{"common_code":"RSPT","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Respiratory Therapist","source":"Subjects lightning round job 7 (codes), batch 2; owner ruling: __SAMS_YES__","was":{"common_code":null,"common_source":null}}', 'subjects-lr-job7-b2-20261231@bot'),
  ('SUBJ:rio_hondo|ET|credit', 'subject_decision', '{"common_code":"ENVS","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Environmental Technology","source":"Subjects lightning round job 7 (codes), batch 2; owner ruling: __SAMS_YES__","was":{"common_code":null,"common_source":null}}', 'subjects-lr-job7-b2-20261231@bot'),
  ('SUBJ:irvine_valley|ET|credit', 'subject_decision', '{"common_code":"ELET","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Electronic Technology","source":"Subjects lightning round job 7 (codes), batch 2; owner ruling: __SAMS_YES__","was":{"common_code":null,"common_source":null}}', 'subjects-lr-job7-b2-20261231@bot'),
  ('SUBJ:saddleback|ET|credit', 'subject_decision', '{"common_code":"ELET","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Electronic Technology","source":"Subjects lightning round job 7 (codes), batch 2; owner ruling: __SAMS_YES__","was":{"common_code":null,"common_source":null}}', 'subjects-lr-job7-b2-20261231@bot'),
  ('SUBJ:southwestern|FS|credit', 'subject_decision', '{"common_code":"FIRE","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Fire Science Technology","source":"Subjects lightning round job 7 (codes), batch 2; owner ruling: __SAMS_YES__","was":{"common_code":null,"common_source":null}}', 'subjects-lr-job7-b2-20261231@bot'),
  ('SUBJ:diablo_valley|HOSP|credit', 'subject_decision', '{"common_code":"CULN","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Culinary Arts/Hospitality","source":"Subjects lightning round job 7 (codes), batch 2; owner ruling: __SAMS_YES__","was":{"common_code":null,"common_source":null}}', 'subjects-lr-job7-b2-20261231@bot'),
  ('SUBJ:merced|ELCT|credit', 'subject_decision', '{"common_code":"ELCT","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Electricity -- Electronics","source":"Subjects lightning round job 7 (codes), batch 2; owner ruling: __SAMS_YES__","was":{"common_code":null,"common_source":null}}', 'subjects-lr-job7-b2-20261231@bot')
on conflict (course_id, field) do nothing;

insert into public.kb_curation (course_id, field, value, reviewer_email) values
  ('SUBJ:chabot|PEAC|credit', 'subject_decision', '{"common_code":"KINE","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Physical Education Activity","source":"Subjects lightning round job 7 (codes), batch 3; owner ruling: __SAMS_YES__","was":{"common_code":null,"common_source":null}}', 'subjects-lr-job7-b3-20261231@bot'),
  ('SUBJ:allan_hancock|ET|credit', 'subject_decision', '{"common_code":"ENGT","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Engineering Technology","source":"Subjects lightning round job 7 (codes), batch 3; owner ruling: __SAMS_YES__","was":{"common_code":null,"common_source":null}}', 'subjects-lr-job7-b3-20261231@bot'),
  ('SUBJ:city_of_san_francisco|ET|credit', 'subject_decision', '{"common_code":"ENGT","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Engineering Technology","source":"Subjects lightning round job 7 (codes), batch 3; owner ruling: __SAMS_YES__","was":{"common_code":null,"common_source":null}}', 'subjects-lr-job7-b3-20261231@bot'),
  ('SUBJ:el_camino|ET|credit', 'subject_decision', '{"common_code":"ENGT","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Engineering Technology","source":"Subjects lightning round job 7 (codes), batch 3; owner ruling: __SAMS_YES__","was":{"common_code":null,"common_source":null}}', 'subjects-lr-job7-b3-20261231@bot'),
  ('SUBJ:san_joaquin_delta|A-ELE|credit', 'subject_decision', '{"common_code":"ELEC","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Electrical Apprenticeship","source":"Subjects lightning round job 7 (codes), batch 3; owner ruling: __SAMS_YES__","was":{"common_code":null,"common_source":null}}', 'subjects-lr-job7-b3-20261231@bot'),
  ('SUBJ:lassen|FS|credit', 'subject_decision', '{"common_code":"FIRE","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Fire Technology","source":"Subjects lightning round job 7 (codes), batch 3; owner ruling: __SAMS_YES__","was":{"common_code":null,"common_source":null}}', 'subjects-lr-job7-b3-20261231@bot'),
  ('SUBJ:allan_hancock|IT|credit', 'subject_decision', '{"common_code":"INDT","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Industrial Technology","source":"Subjects lightning round job 7 (codes), batch 3; owner ruling: __SAMS_YES__","was":{"common_code":null,"common_source":null}}', 'subjects-lr-job7-b3-20261231@bot'),
  ('SUBJ:madera|IT|credit', 'subject_decision', '{"common_code":"INDT","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Industrial Technology","source":"Subjects lightning round job 7 (codes), batch 3; owner ruling: __SAMS_YES__","was":{"common_code":null,"common_source":null}}', 'subjects-lr-job7-b3-20261231@bot'),
  ('SUBJ:college_of_the_redwoods|IT|credit', 'subject_decision', '{"common_code":"INDT","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Industrial Technology","source":"Subjects lightning round job 7 (codes), batch 3; owner ruling: __SAMS_YES__","was":{"common_code":null,"common_source":null}}', 'subjects-lr-job7-b3-20261231@bot'),
  ('SUBJ:lassen|IT|credit', 'subject_decision', '{"common_code":"INDT","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Industrial Technology","source":"Subjects lightning round job 7 (codes), batch 3; owner ruling: __SAMS_YES__","was":{"common_code":null,"common_source":null}}', 'subjects-lr-job7-b3-20261231@bot'),
  ('SUBJ:el_camino|IT|credit', 'subject_decision', '{"common_code":"INDT","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Industrial Technology","source":"Subjects lightning round job 7 (codes), batch 3; owner ruling: __SAMS_YES__","was":{"common_code":null,"common_source":null}}', 'subjects-lr-job7-b3-20261231@bot'),
  ('SUBJ:palomar|IT|credit', 'subject_decision', '{"common_code":"INDT","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Industrial Technology","source":"Subjects lightning round job 7 (codes), batch 3; owner ruling: __SAMS_YES__","was":{"common_code":null,"common_source":null}}', 'subjects-lr-job7-b3-20261231@bot'),
  ('SUBJ:reedley|IT|credit', 'subject_decision', '{"common_code":"INDT","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Industrial Technology","source":"Subjects lightning round job 7 (codes), batch 3; owner ruling: __SAMS_YES__","was":{"common_code":null,"common_source":null}}', 'subjects-lr-job7-b3-20261231@bot'),
  ('SUBJ:santiago_canyon|ELCT|credit', 'subject_decision', '{"common_code":"ELEC","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Electrician","source":"Subjects lightning round job 7 (codes), batch 3; owner ruling: __SAMS_YES__","was":{"common_code":null,"common_source":null}}', 'subjects-lr-job7-b3-20261231@bot'),
  ('SUBJ:lassen|AT|credit', 'subject_decision', '{"common_code":"AUTO","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Automotive","source":"Subjects lightning round job 7 (codes), batch 3; owner ruling: __SAMS_YES__","was":{"common_code":null,"common_source":null}}', 'subjects-lr-job7-b3-20261231@bot'),
  ('SUBJ:san_diego_city|ELCT|credit', 'subject_decision', '{"common_code":"ELEC","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Electricity","source":"Subjects lightning round job 7 (codes), batch 3; owner ruling: __SAMS_YES__","was":{"common_code":null,"common_source":null}}', 'subjects-lr-job7-b3-20261231@bot'),
  ('SUBJ:college_of_the_desert|HS|credit', 'subject_decision', '{"common_code":"HLTH","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Health Sciences","source":"Subjects lightning round job 7 (codes), batch 3; owner ruling: __SAMS_YES__","was":{"common_code":null,"common_source":null}}', 'subjects-lr-job7-b3-20261231@bot'),
  ('SUBJ:rio_hondo|HS|credit', 'subject_decision', '{"common_code":"HLTH","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Health Sciences","source":"Subjects lightning round job 7 (codes), batch 3; owner ruling: __SAMS_YES__","was":{"common_code":null,"common_source":null}}', 'subjects-lr-job7-b3-20261231@bot'),
  ('SUBJ:copper_mountain|HS|credit', 'subject_decision', '{"common_code":"HLTH","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Health Sciences","source":"Subjects lightning round job 7 (codes), batch 3; owner ruling: __SAMS_YES__","was":{"common_code":null,"common_source":null}}', 'subjects-lr-job7-b3-20261231@bot'),
  ('SUBJ:moorpark|HS|credit', 'subject_decision', '{"common_code":"HLTH","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Health Sciences","source":"Subjects lightning round job 7 (codes), batch 3; owner ruling: __SAMS_YES__","was":{"common_code":null,"common_source":null}}', 'subjects-lr-job7-b3-20261231@bot'),
  ('SUBJ:ventura|HS|credit', 'subject_decision', '{"common_code":"HLTH","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Health Sciences","source":"Subjects lightning round job 7 (codes), batch 3; owner ruling: __SAMS_YES__","was":{"common_code":null,"common_source":null}}', 'subjects-lr-job7-b3-20261231@bot'),
  ('SUBJ:victor_valley|ELCT|credit', 'subject_decision', '{"common_code":"ELCT","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Electronics and Computer Technology","source":"Subjects lightning round job 7 (codes), batch 3; owner ruling: __SAMS_YES__","was":{"common_code":null,"common_source":null}}', 'subjects-lr-job7-b3-20261231@bot')
on conflict (course_id, field) do nothing;

-- Refuse while the yes is not filled in: the cast fails when any row just filed still holds the token, and the whole file rolls back.
select cast('refused, nothing written: the yes is not filled in, rows ' || count(*) as integer) as refused
  from public.kb_curation
 where reviewer_email in ('subjects-lr-job7-b2-20261231@bot', 'subjects-lr-job7-b3-20261231@bot') and value like '%SAMS_YES%'
having count(*) > 0;

-- Read back (expect batch_2 15, batch_3 22):
select json_build_object(
  'batch_2', count(*) filter (where reviewer_email = 'subjects-lr-job7-b2-20261231@bot'),
  'batch_3', count(*) filter (where reviewer_email = 'subjects-lr-job7-b3-20261231@bot'))
from public.kb_curation where field = 'subject_decision';
