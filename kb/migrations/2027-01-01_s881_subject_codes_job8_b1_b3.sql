-- declared-rows: public.kb_curation 30 max
-- Thirty rows for 13 local subject codes at 27 colleges, 406 credit courses, each code filed under its common subject (S881).
-- Sam's yes: Sam, January 1, 2027, 3:18 PM PT, in session: "File all 30"
-- The file refuses, with nothing written, if a row still holds the unfilled token: the last statement but one reads it back inside the transaction.
--   Batch 1, 10 rows, 149 credit courses:
--     HOSP   Hospitality under CULN, 47 credit courses: monterey_peninsula 29, pasadena_city 18
--     OT     Office Technology under BSOT, 38 credit courses: reedley 23, solano_community 15
--     HOSP   Hospitality / Hospitality Management under HOSP, 49 credit courses: san_diego_mesa 14, shasta 11, porterville 10, college_of_marin 7, college_of_the_canyons 7
--     FN     Foods & Nutrition under FDNT, 15 credit courses: orange_coast 15
--   Batch 2, 10 rows, 72 credit courses:
--     HOSP   Hospitality / Hospitality Management under HOSP, 28 credit courses: santa_rosa_junior 7, miracosta 9, moorpark 7, san_bernardino_valley 5
--     THARTS (no printed name) under THES, 6 credit courses: crafton_hills 6
--     OT     Office Technology under BSOT, 14 credit courses: madera 14
--     FN     Foods and Nutrition under FDNT, 16 credit courses: butte 8, san_bernardino_valley 5, reedley 3
--     CA     Computer Applications under BSOT, 8 credit courses: lassen 8
--   Batch 3, 10 rows, 185 credit courses:
--     HOSP   Hospitality Management under RMGT, 6 credit courses: allan_hancock 6
--     FN     Foods and Nutrition under FDNT, 2 credit courses: madera 2
--     REC    Recording Technology under MUSC, 16 credit courses: citrus 16
--     KUMY   Kumeyaay Studies under ETHA, 15 credit courses: cuyamaca 15
--     WMT    Woodworking Manufacturing Technologies under WWKF, 67 credit courses: cerritos 67
--     PSYCT  Psychiatric Technology under NURP, 17 credit courses: yuba 17
--     HTL    Histotechnology under HTEC, 14 credit courses: mt_san_antonio 14
--     ARTPH  Art Photography under PHOT, 18 credit courses: american_river 18
--     DMPOST Digital Media Post-Production under MULT, 17 credit courses: santa_monica 17
--     SONOG  Diagnostic Medical Sonography under SONO, 13 credit courses: cosumnes_river 13
-- The rows are COBIx's staged files (#3358): batch 1 refile.sql, sha256 63d1834b3295b064bca85b9d7f4ab757dea7e1b52eea7e69deac45ce1715de2b;
-- batch 2 refile.sql, sha256 36a4ef06bbf2c053125edccfa75021544a7bba31125c278d5811ac601b05af96;
-- batch 3 refile.sql, sha256 ea7dfda082c397b88ba8b3dad6a2cba0d08b1b2bacec5fd1ae8c49ff3cb4b289. Two fields of the value differ from them: source and
-- decided_at carry Sam's typed yes and its day. One row differs in its subject: porterville HOSP goes to HOSP Hotel and Motel Services, where
-- COBIx's file had CULN. Sam ruled so on January 1, 2027, in session: eight of its ten courses teach hotel and hospitality management, two teach cooking.
-- HOSP. Sam's condition, in batch 2: "on all the hosp just make sure they aren't specifically culinary at the colleges". The cooking courses among each
-- listing's credit courses, read from titles and catalog descriptions on this main (one that teaches cooking, baking or culinary technique):
--   under HOSP: san_diego_mesa 0 of 14, shasta 0 of 11, college_of_marin 1 of 7, college_of_the_canyons 0 of 7,
--     santa_rosa_junior 0 of 7, miracosta 0 of 9, moorpark 0 of 7, san_bernardino_valley 1 of 5, porterville 2 of 10;
--   under CULN: monterey_peninsula 14 of 29, pasadena_city 7 of 18; under RMGT: allan_hancock 0 of 6.
-- On the Subjects page 22 codes show no common subject today, 6 show this one already, and 2 show another one. The 8 are COBI's own picks of
-- November 28, 2026 (kb/subject_title_hunt/20261128_common_picks_tail.csv, and _slate2.csv for SONOG); the two that change: cuyamaca KUMY ETHS to ETHA, cerritos WMT WWKC to WWKF.
-- A saved decision is read first (kb/subject_decisions.py, resolve), so the insert alone wins over the pick and over the subject map. was keeps the older code.
-- crafton_hills THARTS has no printed name on file: its row saves no title, and the page keeps the generated one, Theatre Arts.
-- cosumnes_river SONOG stood on COBIx's own list of held codes (#3358, December 31, 2026). No file on main holds it, so the row is all it takes.
-- The 47 noncredit courses under these codes keep what they have. No course card changes here.
-- Counted on main 2a173406c1: 406 credit courses, 283 of them on active programs, no count moved since the batches were staged. No earlier file on main
-- holds any of the 30 keys; the live read of the keys is in the receipt (live_read_before).
-- INSERT only, ON CONFLICT DO NOTHING: a key a person saves before the apply keeps that person's save. One cohort for each batch.
-- Privacy (Rule 10 a3): a subject code, a title and the cohort id per row; no student or staff detail. kb/governance_surface_map.json maps
-- the field to DR-25.
-- RECEIPT: kb/migrations/2027-01-01_s881_subject_codes_job8_b1_b3_receipt.json
-- ROLLBACK: kb/migrations/2027-01-01_s881_subject_codes_job8_b1_b3_rollback.sql

insert into public.kb_curation (course_id, field, value, reviewer_email) values
  ('SUBJ:monterey_peninsula|HOSP|credit', 'subject_decision', '{"common_code":"CULN","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Hospitality","source":"Subjects lightning round job 8 (codes), batch 1; owner ruling: Sam, January 1, 2027, 3:18 PM PT, in session: \"File all 30\"","was":{"common_code":null,"common_source":null}}', 'subjects-lr-job8-b1-20270101@bot'),
  ('SUBJ:reedley|OT|credit', 'subject_decision', '{"common_code":"BSOT","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Office Technology","source":"Subjects lightning round job 8 (codes), batch 1; owner ruling: Sam, January 1, 2027, 3:18 PM PT, in session: \"File all 30\"","was":{"common_code":null,"common_source":null}}', 'subjects-lr-job8-b1-20270101@bot'),
  ('SUBJ:pasadena_city|HOSP|credit', 'subject_decision', '{"common_code":"CULN","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Hospitality","source":"Subjects lightning round job 8 (codes), batch 1; owner ruling: Sam, January 1, 2027, 3:18 PM PT, in session: \"File all 30\"","was":{"common_code":null,"common_source":null}}', 'subjects-lr-job8-b1-20270101@bot'),
  ('SUBJ:san_diego_mesa|HOSP|credit', 'subject_decision', '{"common_code":"HOSP","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Hospitality","source":"Subjects lightning round job 8 (codes), batch 1; owner ruling: Sam, January 1, 2027, 3:18 PM PT, in session: \"File all 30\"","was":{"common_code":null,"common_source":null}}', 'subjects-lr-job8-b1-20270101@bot'),
  ('SUBJ:orange_coast|FN|credit', 'subject_decision', '{"common_code":"FDNT","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Foods & Nutrition","source":"Subjects lightning round job 8 (codes), batch 1; owner ruling: Sam, January 1, 2027, 3:18 PM PT, in session: \"File all 30\"","was":{"common_code":null,"common_source":null}}', 'subjects-lr-job8-b1-20270101@bot'),
  ('SUBJ:solano_community|OT|credit', 'subject_decision', '{"common_code":"BSOT","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Office Technology","source":"Subjects lightning round job 8 (codes), batch 1; owner ruling: Sam, January 1, 2027, 3:18 PM PT, in session: \"File all 30\"","was":{"common_code":null,"common_source":null}}', 'subjects-lr-job8-b1-20270101@bot'),
  ('SUBJ:shasta|HOSP|credit', 'subject_decision', '{"common_code":"HOSP","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Hospitality","source":"Subjects lightning round job 8 (codes), batch 1; owner ruling: Sam, January 1, 2027, 3:18 PM PT, in session: \"File all 30\"","was":{"common_code":null,"common_source":null}}', 'subjects-lr-job8-b1-20270101@bot'),
  ('SUBJ:porterville|HOSP|credit', 'subject_decision', '{"common_code":"HOSP","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Hospitality","source":"Subjects lightning round job 8 (codes), batch 1; owner ruling: Sam, January 1, 2027, 3:18 PM PT, in session: \"File all 30\"","was":{"common_code":null,"common_source":null}}', 'subjects-lr-job8-b1-20270101@bot'),
  ('SUBJ:college_of_marin|HOSP|credit', 'subject_decision', '{"common_code":"HOSP","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Hospitality","source":"Subjects lightning round job 8 (codes), batch 1; owner ruling: Sam, January 1, 2027, 3:18 PM PT, in session: \"File all 30\"","was":{"common_code":null,"common_source":null}}', 'subjects-lr-job8-b1-20270101@bot'),
  ('SUBJ:college_of_the_canyons|HOSP|credit', 'subject_decision', '{"common_code":"HOSP","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Hospitality Management","source":"Subjects lightning round job 8 (codes), batch 1; owner ruling: Sam, January 1, 2027, 3:18 PM PT, in session: \"File all 30\"","was":{"common_code":null,"common_source":null}}', 'subjects-lr-job8-b1-20270101@bot')
on conflict (course_id, field) do nothing;

insert into public.kb_curation (course_id, field, value, reviewer_email) values
  ('SUBJ:santa_rosa_junior|HOSP|credit', 'subject_decision', '{"common_code":"HOSP","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Hospitality","source":"Subjects lightning round job 8 (codes), batch 2; owner ruling: Sam, January 1, 2027, 3:18 PM PT, in session: \"File all 30\"","was":{"common_code":null,"common_source":null}}', 'subjects-lr-job8-b2-20270101@bot'),
  ('SUBJ:miracosta|HOSP|credit', 'subject_decision', '{"common_code":"HOSP","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Hospitality","source":"Subjects lightning round job 8 (codes), batch 2; owner ruling: Sam, January 1, 2027, 3:18 PM PT, in session: \"File all 30\"","was":{"common_code":null,"common_source":null}}', 'subjects-lr-job8-b2-20270101@bot'),
  ('SUBJ:moorpark|HOSP|credit', 'subject_decision', '{"common_code":"HOSP","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Hospitality","source":"Subjects lightning round job 8 (codes), batch 2; owner ruling: Sam, January 1, 2027, 3:18 PM PT, in session: \"File all 30\"","was":{"common_code":null,"common_source":null}}', 'subjects-lr-job8-b2-20270101@bot'),
  ('SUBJ:crafton_hills|THARTS|credit', 'subject_decision', '{"common_code":"THES","decided_at":"2027-01-01","decided_by":"Sam","local_title":null,"source":"Subjects lightning round job 8 (codes), batch 2; owner ruling: Sam, January 1, 2027, 3:18 PM PT, in session: \"File all 30\"","was":{"common_code":null,"common_source":null}}', 'subjects-lr-job8-b2-20270101@bot'),
  ('SUBJ:madera|OT|credit', 'subject_decision', '{"common_code":"BSOT","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Office Technology","source":"Subjects lightning round job 8 (codes), batch 2; owner ruling: Sam, January 1, 2027, 3:18 PM PT, in session: \"File all 30\"","was":{"common_code":null,"common_source":null}}', 'subjects-lr-job8-b2-20270101@bot'),
  ('SUBJ:butte|FN|credit', 'subject_decision', '{"common_code":"FDNT","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Foods and Nutrition","source":"Subjects lightning round job 8 (codes), batch 2; owner ruling: Sam, January 1, 2027, 3:18 PM PT, in session: \"File all 30\"","was":{"common_code":null,"common_source":null}}', 'subjects-lr-job8-b2-20270101@bot'),
  ('SUBJ:san_bernardino_valley|HOSP|credit', 'subject_decision', '{"common_code":"HOSP","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Hospitality Management","source":"Subjects lightning round job 8 (codes), batch 2; owner ruling: Sam, January 1, 2027, 3:18 PM PT, in session: \"File all 30\"","was":{"common_code":null,"common_source":null}}', 'subjects-lr-job8-b2-20270101@bot'),
  ('SUBJ:san_bernardino_valley|FN|credit', 'subject_decision', '{"common_code":"FDNT","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Foods and Nutrition","source":"Subjects lightning round job 8 (codes), batch 2; owner ruling: Sam, January 1, 2027, 3:18 PM PT, in session: \"File all 30\"","was":{"common_code":null,"common_source":null}}', 'subjects-lr-job8-b2-20270101@bot'),
  ('SUBJ:reedley|FN|credit', 'subject_decision', '{"common_code":"FDNT","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Foods and Nutrition","source":"Subjects lightning round job 8 (codes), batch 2; owner ruling: Sam, January 1, 2027, 3:18 PM PT, in session: \"File all 30\"","was":{"common_code":null,"common_source":null}}', 'subjects-lr-job8-b2-20270101@bot'),
  ('SUBJ:lassen|CA|credit', 'subject_decision', '{"common_code":"BSOT","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Computer Applications","source":"Subjects lightning round job 8 (codes), batch 2; owner ruling: Sam, January 1, 2027, 3:18 PM PT, in session: \"File all 30\"","was":{"common_code":null,"common_source":null}}', 'subjects-lr-job8-b2-20270101@bot')
on conflict (course_id, field) do nothing;

insert into public.kb_curation (course_id, field, value, reviewer_email) values
  ('SUBJ:allan_hancock|HOSP|credit', 'subject_decision', '{"common_code":"RMGT","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Hospitality Management","source":"Subjects lightning round job 8 (codes), batch 3; owner ruling: Sam, January 1, 2027, 3:18 PM PT, in session: \"File all 30\"","was":{"common_code":null,"common_source":null}}', 'subjects-lr-job8-b3-20270101@bot'),
  ('SUBJ:madera|FN|credit', 'subject_decision', '{"common_code":"FDNT","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Foods and Nutrition","source":"Subjects lightning round job 8 (codes), batch 3; owner ruling: Sam, January 1, 2027, 3:18 PM PT, in session: \"File all 30\"","was":{"common_code":null,"common_source":null}}', 'subjects-lr-job8-b3-20270101@bot'),
  ('SUBJ:citrus|REC|credit', 'subject_decision', '{"common_code":"MUSC","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Recording Technology","source":"Subjects lightning round job 8 (codes), batch 3; owner ruling: Sam, January 1, 2027, 3:18 PM PT, in session: \"File all 30\"","was":{"common_code":"MUSC","common_source":"cobi"}}', 'subjects-lr-job8-b3-20270101@bot'),
  ('SUBJ:cuyamaca|KUMY|credit', 'subject_decision', '{"common_code":"ETHA","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Kumeyaay Studies","source":"Subjects lightning round job 8 (codes), batch 3; owner ruling: Sam, January 1, 2027, 3:18 PM PT, in session: \"File all 30\"","was":{"common_code":"ETHS","common_source":"cobi"}}', 'subjects-lr-job8-b3-20270101@bot'),
  ('SUBJ:cerritos|WMT|credit', 'subject_decision', '{"common_code":"WWKF","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Woodworking Manufacturing Technologies","source":"Subjects lightning round job 8 (codes), batch 3; owner ruling: Sam, January 1, 2027, 3:18 PM PT, in session: \"File all 30\"","was":{"common_code":"WWKC","common_source":"cobi"}}', 'subjects-lr-job8-b3-20270101@bot'),
  ('SUBJ:yuba|PSYCT|credit', 'subject_decision', '{"common_code":"NURP","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Psychiatric Technology","source":"Subjects lightning round job 8 (codes), batch 3; owner ruling: Sam, January 1, 2027, 3:18 PM PT, in session: \"File all 30\"","was":{"common_code":"NURP","common_source":"cobi"}}', 'subjects-lr-job8-b3-20270101@bot'),
  ('SUBJ:mt_san_antonio|HTL|credit', 'subject_decision', '{"common_code":"HTEC","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Histotechnology","source":"Subjects lightning round job 8 (codes), batch 3; owner ruling: Sam, January 1, 2027, 3:18 PM PT, in session: \"File all 30\"","was":{"common_code":"HTEC","common_source":"cobi"}}', 'subjects-lr-job8-b3-20270101@bot'),
  ('SUBJ:american_river|ARTPH|credit', 'subject_decision', '{"common_code":"PHOT","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Art Photography","source":"Subjects lightning round job 8 (codes), batch 3; owner ruling: Sam, January 1, 2027, 3:18 PM PT, in session: \"File all 30\"","was":{"common_code":"PHOT","common_source":"cobi"}}', 'subjects-lr-job8-b3-20270101@bot'),
  ('SUBJ:santa_monica|DMPOST|credit', 'subject_decision', '{"common_code":"MULT","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Digital Media Post-Production","source":"Subjects lightning round job 8 (codes), batch 3; owner ruling: Sam, January 1, 2027, 3:18 PM PT, in session: \"File all 30\"","was":{"common_code":"MULT","common_source":"cobi"}}', 'subjects-lr-job8-b3-20270101@bot'),
  ('SUBJ:cosumnes_river|SONOG|credit', 'subject_decision', '{"common_code":"SONO","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Diagnostic Medical Sonography","source":"Subjects lightning round job 8 (codes), batch 3; owner ruling: Sam, January 1, 2027, 3:18 PM PT, in session: \"File all 30\"","was":{"common_code":"SONO","common_source":"cobi"}}', 'subjects-lr-job8-b3-20270101@bot')
on conflict (course_id, field) do nothing;

-- Refuse while the yes is not filled in: the cast fails when any row just filed still holds the token, and the whole file rolls back.
select cast('refused, nothing written: the yes is not filled in, rows ' || count(*) as integer) as refused
  from public.kb_curation
 where reviewer_email in ('subjects-lr-job8-b1-20270101@bot', 'subjects-lr-job8-b2-20270101@bot', 'subjects-lr-job8-b3-20270101@bot') and value like '%SAMS_YES%'
having count(*) > 0;

-- Read back (expect batch_1 10, batch_2 10, batch_3 10):
select json_build_object(
  'batch_1', count(*) filter (where reviewer_email = 'subjects-lr-job8-b1-20270101@bot'),
  'batch_2', count(*) filter (where reviewer_email = 'subjects-lr-job8-b2-20270101@bot'),
  'batch_3', count(*) filter (where reviewer_email = 'subjects-lr-job8-b3-20270101@bot'))
from public.kb_curation where field = 'subject_decision';
