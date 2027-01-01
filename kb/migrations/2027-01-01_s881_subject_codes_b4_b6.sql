-- declared-rows: public.kb_curation 44 max
-- Thirty local subject codes, 44 colleges' rows, 881 credit courses, each printed name filed under its common subject (S881).
-- Sam's yes: __SAMS_YES__
-- The file refuses, with nothing written, while that token stands in a row: the last statement but one reads it back inside the transaction.
--   Batch 4, 11 rows, 104 credit courses:
--     FN         Food and Nutrition under FDNT: 1 college, 8 credit courses
--     FST        Fire Service Technology under FIRE: 1 college, 33 credit courses
--     FST        Film Studies under FTVE: 2 colleges, 7 credit courses
--     AT         Anesthesia Technology under HLTH: 1 college, 11 credit courses
--     ELCT       Electrical Technology under ELEC: 1 college, 7 credit courses
--     IS         International Studies under SOCS: 1 college, 5 credit courses
--     RT         Radiological Technician under RADT: 1 college, 2 credit courses
--     VETT       Veterinary Technician under VETT: 1 college, 2 credit courses
--     EMTC       Emergency Medical Technician under EMST: 1 college, 4 credit courses
--     IT         Computer Information Systems under ITIS: 1 college, 25 credit courses
--   Batch 5, 22 rows, 381 credit courses:
--     ET         Entertainment Technology under MULT: 1 college, 15 credit courses
--     RT         Respiratory Care under RSPT: 1 college, 14 credit courses
--     IS         Interdisciplinary Studies under IDST: 4 colleges, 11 credit courses
--     A-CON      Construction Technology: Apprenticeship under PLMB: 1 college, 10 credit courses
--     FN         Culinary Arts under CULN: 1 college, 10 credit courses
--     C H        Contemporary Health under HLTH: 1 college, 3 credit courses
--     FAM & CS   Family and Consumer Studies under FCSH: 1 college, 1 credit course
--     ID         Interior Design under INTD: 10 colleges, 180 credit courses
--     LINC       Learning in New Media Classrooms under EDTC: 1 college, 77 credit courses
--     CFT        Cabinet and Furniture Technology under WWKF: 1 college, 60 credit courses
--   Batch 6, 11 rows, 396 credit courses:
--     DMT        Design and Manufacturing Technologies under MANU: 1 college, 115 credit courses
--     ANCT       Animal Care and Training under ANTM: 1 college, 45 credit courses
--     R-TV / RTV Radio & Television / Radio-Television under BRDC: 2 colleges, 42 credit courses
--     BCST       Broadcast Electronic Media under BRDC: 1 college, 36 credit courses
--     MCAG       Mechanized Agriculture under AGEN: 1 college, 13 credit courses
--     CIMA       Computer Info Management Applications under BSOT: 1 college, 14 credit courses
--     IWAP       Field Ironworkers under CNST: 1 college, 26 credit courses
--     ENVMT      Environmental Management & Technology under ENVS: 1 college, 42 credit courses
--     ICS        Intercultural Studies under IDST: 1 college, 39 credit courses
--     WINE       Wine Studies under AGPR: 1 college, 24 credit courses
-- The rows are COBIx's staged files (#3358): batch 4 refile.sql, sha256 f8740c7c958b7c819bbe261ae0aa8f4c43d2256dd850b6c7d5b3eb148749c9be;
-- batch 5 refile.sql, sha256 19a43b5f92ebaca31bc0d3317b7b2c01d86f8b3ce07a7aba882668199ca88157;
-- batch 6 refile.sql, sha256 47e98979a18aa8b503481925d55022e317f2882519cf0c0d35c75fcee23389ca. Two fields of the value differ from them: source and
-- decided_at carry Sam's typed yes and its day.
-- On the Subjects page 22 codes show no common subject today, 15 show this one already, and 7 show another one, each COBI's own pick of
-- November 28, 2026 (kb/subject_title_hunt/20261128_common_picks_slate2.csv and _tail.csv): foothill LINC MULT to EDTC, palomar CFT WWKC to WWKF,
-- moorpark ANCT AGRI to ANTM, bakersfield MCAG AGRI to AGEN, saddleback CIMA ITIS to BSOT, cerritos IWAP WELD to CNST, de_anza ICS ITIS to IDST. A saved decision is
-- read first (kb/subject_decisions.py, resolve), so the insert alone wins over the pick and over the subject map. was keeps the older code.
-- Cerro Coso EMTC takes a row of its own; the saved title on SUBJ:cerro_coso_community|EMTCC|credit stays as it is.
-- Bakersfield MCAG takes a credit row; the saved noncredit decision SUBJ:bakersfield|MCAG|nc:short-term-vocational stays as it is.
-- The 55 noncredit courses under these codes keep what they have. No course card changes here.
-- Counted on main f5147a9820: 881 credit courses, no count moved since the batches were staged. No earlier file on main holds any of the 44 keys;
-- the live read of the keys is in the receipt (live_read_before).
-- INSERT only, ON CONFLICT DO NOTHING: a key a person saves before the apply keeps that person's save. One cohort for each batch.
-- Privacy (Rule 10 a3): a subject code, a title and the cohort id per row; no student or staff detail. kb/governance_surface_map.json maps
-- the field to DR-25.
-- RECEIPT: kb/migrations/2027-01-01_s881_subject_codes_b4_b6_receipt.json
-- ROLLBACK: kb/migrations/2027-01-01_s881_subject_codes_b4_b6_rollback.sql

insert into public.kb_curation (course_id, field, value, reviewer_email) values
  ('SUBJ:fresno_city|FN|credit', 'subject_decision', '{"common_code":"FDNT","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Food and Nutrition","source":"Subjects lightning round job 7 (codes), batch 4; owner ruling: __SAMS_YES__","was":{"common_code":null,"common_source":null}}', 'subjects-lr-job7-b4-20270101@bot'),
  ('SUBJ:las_positas|FST|credit', 'subject_decision', '{"common_code":"FIRE","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Fire Service Technology","source":"Subjects lightning round job 7 (codes), batch 4; owner ruling: __SAMS_YES__","was":{"common_code":null,"common_source":null}}', 'subjects-lr-job7-b4-20270101@bot'),
  ('SUBJ:riverside_city|FST|credit', 'subject_decision', '{"common_code":"FTVE","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Film Studies","source":"Subjects lightning round job 7 (codes), batch 4; owner ruling: __SAMS_YES__","was":{"common_code":null,"common_source":null}}', 'subjects-lr-job7-b4-20270101@bot'),
  ('SUBJ:moreno_valley|FST|credit', 'subject_decision', '{"common_code":"FTVE","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Film Studies","source":"Subjects lightning round job 7 (codes), batch 4; owner ruling: __SAMS_YES__","was":{"common_code":null,"common_source":null}}', 'subjects-lr-job7-b4-20270101@bot'),
  ('SUBJ:pasadena_city|AT|credit', 'subject_decision', '{"common_code":"HLTH","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Anesthesia Technology","source":"Subjects lightning round job 7 (codes), batch 4; owner ruling: __SAMS_YES__","was":{"common_code":null,"common_source":null}}', 'subjects-lr-job7-b4-20270101@bot'),
  ('SUBJ:barstow_community|ELCT|credit', 'subject_decision', '{"common_code":"ELEC","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Electrical Technology","source":"Subjects lightning round job 7 (codes), batch 4; owner ruling: __SAMS_YES__","was":{"common_code":null,"common_source":null}}', 'subjects-lr-job7-b4-20270101@bot'),
  ('SUBJ:american_river|IS|credit', 'subject_decision', '{"common_code":"SOCS","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"International Studies","source":"Subjects lightning round job 7 (codes), batch 4; owner ruling: __SAMS_YES__","was":{"common_code":null,"common_source":null}}', 'subjects-lr-job7-b4-20270101@bot'),
  ('SUBJ:allan_hancock|RT|credit', 'subject_decision', '{"common_code":"RADT","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Radiological Technician","source":"Subjects lightning round job 7 (codes), batch 4; owner ruling: __SAMS_YES__","was":{"common_code":null,"common_source":null}}', 'subjects-lr-job7-b4-20270101@bot'),
  ('SUBJ:modesto_junior|VETT|credit', 'subject_decision', '{"common_code":"VETT","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Veterinary Technician","source":"Subjects lightning round job 7 (codes), batch 4; owner ruling: __SAMS_YES__","was":{"common_code":null,"common_source":null}}', 'subjects-lr-job7-b4-20270101@bot'),
  ('SUBJ:cerro_coso_community|EMTC|credit', 'subject_decision', '{"common_code":"EMST","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Emergency Medical Technician","source":"Subjects lightning round job 7 (codes), batch 4; owner ruling: __SAMS_YES__","was":{"common_code":null,"common_source":null}}', 'subjects-lr-job7-b4-20270101@bot'),
  ('SUBJ:orange_coast|IT|credit', 'subject_decision', '{"common_code":"ITIS","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Computer Information Systems","source":"Subjects lightning round job 7 (codes), batch 4; owner ruling: __SAMS_YES__","was":{"common_code":null,"common_source":null}}', 'subjects-lr-job7-b4-20270101@bot')
on conflict (course_id, field) do nothing;

insert into public.kb_curation (course_id, field, value, reviewer_email) values
  ('SUBJ:santa_monica|ET|credit', 'subject_decision', '{"common_code":"MULT","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Entertainment Technology","source":"Subjects lightning round job 7 (codes), batch 5; owner ruling: __SAMS_YES__","was":{"common_code":null,"common_source":null}}', 'subjects-lr-job7-b5-20270101@bot'),
  ('SUBJ:butte|RT|credit', 'subject_decision', '{"common_code":"RSPT","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Respiratory Care","source":"Subjects lightning round job 7 (codes), batch 5; owner ruling: __SAMS_YES__","was":{"common_code":null,"common_source":null}}', 'subjects-lr-job7-b5-20270101@bot'),
  ('SUBJ:ohlone|IS|credit', 'subject_decision', '{"common_code":"IDST","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Interdisciplinary Studies","source":"Subjects lightning round job 7 (codes), batch 5; owner ruling: __SAMS_YES__","was":{"common_code":null,"common_source":null}}', 'subjects-lr-job7-b5-20270101@bot'),
  ('SUBJ:college_of_the_sequoias|IS|credit', 'subject_decision', '{"common_code":"IDST","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Interdisciplinary Studies","source":"Subjects lightning round job 7 (codes), batch 5; owner ruling: __SAMS_YES__","was":{"common_code":null,"common_source":null}}', 'subjects-lr-job7-b5-20270101@bot'),
  ('SUBJ:coalinga|IS|credit', 'subject_decision', '{"common_code":"IDST","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Interdisciplinary Studies","source":"Subjects lightning round job 7 (codes), batch 5; owner ruling: __SAMS_YES__","was":{"common_code":null,"common_source":null}}', 'subjects-lr-job7-b5-20270101@bot'),
  ('SUBJ:lemoore|IS|credit', 'subject_decision', '{"common_code":"IDST","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Interdisciplinary Studies","source":"Subjects lightning round job 7 (codes), batch 5; owner ruling: __SAMS_YES__","was":{"common_code":null,"common_source":null}}', 'subjects-lr-job7-b5-20270101@bot'),
  ('SUBJ:san_joaquin_delta|A-CON|credit', 'subject_decision', '{"common_code":"PLMB","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Construction Technology: Apprenticeship","source":"Subjects lightning round job 7 (codes), batch 5; owner ruling: __SAMS_YES__","was":{"common_code":null,"common_source":null}}', 'subjects-lr-job7-b5-20270101@bot'),
  ('SUBJ:saddleback|FN|credit', 'subject_decision', '{"common_code":"CULN","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Culinary Arts","source":"Subjects lightning round job 7 (codes), batch 5; owner ruling: __SAMS_YES__","was":{"common_code":null,"common_source":null}}', 'subjects-lr-job7-b5-20270101@bot'),
  ('SUBJ:el_camino|C H|credit', 'subject_decision', '{"common_code":"HLTH","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Contemporary Health","source":"Subjects lightning round job 7 (codes), batch 5; owner ruling: __SAMS_YES__","was":{"common_code":null,"common_source":null}}', 'subjects-lr-job7-b5-20270101@bot'),
  ('SUBJ:west_los_angeles|FAM & CS|credit', 'subject_decision', '{"common_code":"FCSH","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Family and Consumer Studies","source":"Subjects lightning round job 7 (codes), batch 5; owner ruling: __SAMS_YES__","was":{"common_code":null,"common_source":null}}', 'subjects-lr-job7-b5-20270101@bot'),
  ('SUBJ:mt_san_antonio|ID|credit', 'subject_decision', '{"common_code":"INTD","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Interior Design","source":"Subjects lightning round job 7 (codes), batch 5; owner ruling: __SAMS_YES__","was":{"common_code":"INTD","common_source":"subject_map"}}', 'subjects-lr-job7-b5-20270101@bot'),
  ('SUBJ:orange_coast|ID|credit', 'subject_decision', '{"common_code":"INTD","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Interior Design","source":"Subjects lightning round job 7 (codes), batch 5; owner ruling: __SAMS_YES__","was":{"common_code":"INTD","common_source":"subject_map"}}', 'subjects-lr-job7-b5-20270101@bot'),
  ('SUBJ:saddleback|ID|credit', 'subject_decision', '{"common_code":"INTD","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Interior Design","source":"Subjects lightning round job 7 (codes), batch 5; owner ruling: __SAMS_YES__","was":{"common_code":"INTD","common_source":"subject_map"}}', 'subjects-lr-job7-b5-20270101@bot'),
  ('SUBJ:college_of_the_canyons|ID|credit', 'subject_decision', '{"common_code":"INTD","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Interior Design","source":"Subjects lightning round job 7 (codes), batch 5; owner ruling: __SAMS_YES__","was":{"common_code":"INTD","common_source":"subject_map"}}', 'subjects-lr-job7-b5-20270101@bot'),
  ('SUBJ:chaffey|ID|credit', 'subject_decision', '{"common_code":"INTD","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Interior Design","source":"Subjects lightning round job 7 (codes), batch 5; owner ruling: __SAMS_YES__","was":{"common_code":"INTD","common_source":"subject_map"}}', 'subjects-lr-job7-b5-20270101@bot'),
  ('SUBJ:ohlone|ID|credit', 'subject_decision', '{"common_code":"INTD","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Interior Design","source":"Subjects lightning round job 7 (codes), batch 5; owner ruling: __SAMS_YES__","was":{"common_code":"INTD","common_source":"subject_map"}}', 'subjects-lr-job7-b5-20270101@bot'),
  ('SUBJ:chabot|ID|credit', 'subject_decision', '{"common_code":"INTD","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Interior Design","source":"Subjects lightning round job 7 (codes), batch 5; owner ruling: __SAMS_YES__","was":{"common_code":"INTD","common_source":"subject_map"}}', 'subjects-lr-job7-b5-20270101@bot'),
  ('SUBJ:san_joaquin_delta|ID|credit', 'subject_decision', '{"common_code":"INTD","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Interior Design","source":"Subjects lightning round job 7 (codes), batch 5; owner ruling: __SAMS_YES__","was":{"common_code":"INTD","common_source":"subject_map"}}', 'subjects-lr-job7-b5-20270101@bot'),
  ('SUBJ:palomar|ID|credit', 'subject_decision', '{"common_code":"INTD","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Interior Design","source":"Subjects lightning round job 7 (codes), batch 5; owner ruling: __SAMS_YES__","was":{"common_code":"INTD","common_source":"subject_map"}}', 'subjects-lr-job7-b5-20270101@bot'),
  ('SUBJ:santa_barbara_city|ID|credit', 'subject_decision', '{"common_code":"INTD","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Interior Design","source":"Subjects lightning round job 7 (codes), batch 5; owner ruling: __SAMS_YES__","was":{"common_code":"INTD","common_source":"subject_map"}}', 'subjects-lr-job7-b5-20270101@bot'),
  ('SUBJ:foothill|LINC|credit', 'subject_decision', '{"common_code":"EDTC","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Learning in New Media Classrooms","source":"Subjects lightning round job 7 (codes), batch 5; owner ruling: __SAMS_YES__","was":{"common_code":"MULT","common_source":"cobi"}}', 'subjects-lr-job7-b5-20270101@bot'),
  ('SUBJ:palomar|CFT|credit', 'subject_decision', '{"common_code":"WWKF","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Cabinet and Furniture Technology","source":"Subjects lightning round job 7 (codes), batch 5; owner ruling: __SAMS_YES__","was":{"common_code":"WWKC","common_source":"cobi"}}', 'subjects-lr-job7-b5-20270101@bot')
on conflict (course_id, field) do nothing;

insert into public.kb_curation (course_id, field, value, reviewer_email) values
  ('SUBJ:de_anza|DMT|credit', 'subject_decision', '{"common_code":"MANU","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Design and Manufacturing Technologies","source":"Subjects lightning round job 7 (codes), batch 6; owner ruling: __SAMS_YES__","was":{"common_code":"MANU","common_source":"subject_map"}}', 'subjects-lr-job7-b6-20270101@bot'),
  ('SUBJ:moorpark|ANCT|credit', 'subject_decision', '{"common_code":"ANTM","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Animal Care and Training","source":"Subjects lightning round job 7 (codes), batch 6; owner ruling: __SAMS_YES__","was":{"common_code":"AGRI","common_source":"cobi"}}', 'subjects-lr-job7-b6-20270101@bot'),
  ('SUBJ:mt_san_antonio|R-TV|credit', 'subject_decision', '{"common_code":"BRDC","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Radio & Television","source":"Subjects lightning round job 7 (codes), batch 6; owner ruling: __SAMS_YES__","was":{"common_code":null,"common_source":null}}', 'subjects-lr-job7-b6-20270101@bot'),
  ('SUBJ:college_of_the_desert|RTV|credit', 'subject_decision', '{"common_code":"BRDC","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Radio-Television","source":"Subjects lightning round job 7 (codes), batch 6; owner ruling: __SAMS_YES__","was":{"common_code":"BRDC","common_source":"cobi"}}', 'subjects-lr-job7-b6-20270101@bot'),
  ('SUBJ:city_of_san_francisco|BCST|credit', 'subject_decision', '{"common_code":"BRDC","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Broadcast Electronic Media","source":"Subjects lightning round job 7 (codes), batch 6; owner ruling: __SAMS_YES__","was":{"common_code":"BRDC","common_source":"subject_map"}}', 'subjects-lr-job7-b6-20270101@bot'),
  ('SUBJ:bakersfield|MCAG|credit', 'subject_decision', '{"common_code":"AGEN","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Mechanized Agriculture","source":"Subjects lightning round job 7 (codes), batch 6; owner ruling: __SAMS_YES__","was":{"common_code":"AGRI","common_source":"cobi"}}', 'subjects-lr-job7-b6-20270101@bot'),
  ('SUBJ:saddleback|CIMA|credit', 'subject_decision', '{"common_code":"BSOT","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Computer Info Management Applications","source":"Subjects lightning round job 7 (codes), batch 6; owner ruling: __SAMS_YES__","was":{"common_code":"ITIS","common_source":"cobi"}}', 'subjects-lr-job7-b6-20270101@bot'),
  ('SUBJ:cerritos|IWAP|credit', 'subject_decision', '{"common_code":"CNST","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Field Ironworkers","source":"Subjects lightning round job 7 (codes), batch 6; owner ruling: __SAMS_YES__","was":{"common_code":"WELD","common_source":"cobi"}}', 'subjects-lr-job7-b6-20270101@bot'),
  ('SUBJ:merritt|ENVMT|credit', 'subject_decision', '{"common_code":"ENVS","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Environmental Management & Technology","source":"Subjects lightning round job 7 (codes), batch 6; owner ruling: __SAMS_YES__","was":{"common_code":"ENVS","common_source":"cobi"}}', 'subjects-lr-job7-b6-20270101@bot'),
  ('SUBJ:de_anza|ICS|credit', 'subject_decision', '{"common_code":"IDST","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Intercultural Studies","source":"Subjects lightning round job 7 (codes), batch 6; owner ruling: __SAMS_YES__","was":{"common_code":"ITIS","common_source":"cobi"}}', 'subjects-lr-job7-b6-20270101@bot'),
  ('SUBJ:santa_rosa_junior|WINE|credit', 'subject_decision', '{"common_code":"AGPR","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Wine Studies","source":"Subjects lightning round job 7 (codes), batch 6; owner ruling: __SAMS_YES__","was":{"common_code":"AGPR","common_source":"cobi"}}', 'subjects-lr-job7-b6-20270101@bot')
on conflict (course_id, field) do nothing;

-- Refuse while the yes is not filled in: the cast fails when any row just filed still holds the token, and the whole file rolls back.
select cast('refused, nothing written: the yes is not filled in, rows ' || count(*) as integer) as refused
  from public.kb_curation
 where reviewer_email in ('subjects-lr-job7-b4-20270101@bot', 'subjects-lr-job7-b5-20270101@bot', 'subjects-lr-job7-b6-20270101@bot') and value like '%SAMS_YES%'
having count(*) > 0;

-- Read back (expect batch_4 11, batch_5 22, batch_6 11):
select json_build_object(
  'batch_4', count(*) filter (where reviewer_email = 'subjects-lr-job7-b4-20270101@bot'),
  'batch_5', count(*) filter (where reviewer_email = 'subjects-lr-job7-b5-20270101@bot'),
  'batch_6', count(*) filter (where reviewer_email = 'subjects-lr-job7-b6-20270101@bot'))
from public.kb_curation where field = 'subject_decision';
