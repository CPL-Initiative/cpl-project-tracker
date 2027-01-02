-- declared-rows: public.kb_curation 10 max
-- Ten rows for 10 local subject codes at 9 colleges, 124 credit courses, each code filed under its common subject (S881).
-- Sam's yes: Sam, January 1, 2027, 4:05 PM PT, in session: "File all 10"
-- The file refuses, with nothing written, if a row still holds the unfilled token: the last statement but one reads it back inside the transaction.
--   Batch 4, 10 rows, 124 credit courses:
--     INDA   Industrial Automation under MANU, 16 credit courses: bakersfield 16
--     PSG    Polysomnography under SONO, 14 credit courses: orange_coast 14
--     SUAG   Sustainable Agriculture under AGPR, 12 credit courses: santa_rosa_junior 12
--     ELET   Electronics Technology under ELET, 14 credit courses: bakersfield 14
--     RA     Recording Arts under MUSC, 13 credit courses: los_medanos 13
--     AQUA   Aquaculture under AGPR, 12 credit courses: santa_monica 12
--     MTFAB  Metal Fabrication under SMTL, 12 credit courses: long_beach_city 12
--     HEFR   Heat and Frost under CNST, 11 credit courses: rio_hondo 11
--     DMT    Diesel Mechanics Technology under DIES, 10 credit courses: palomar 10
--     OS     Occupational Studies under OCTA, 10 credit courses: santa_ana 10
-- The rows are COBIx's staged file (#3358): batch 4 refile.sql, sha256 2598de3c327deb490e047ecd2b177ec5c6bdeb9b3efc13aa4664ba2fff81ae4b.
-- Two fields of the value differ from it: source and decided_at carry Sam's typed yes and its day.
-- On the Subjects page 6 codes show this common subject already, and 4 show another one: bakersfield INDA ELMT to MANU, orange_coast PSG HLTH to SONO,
-- rio_hondo HEFR PLMB to CNST, palomar DMT MANU to DIES. 9 of the 10 older codes are COBI's own picks of November 28, 2026 (kb/subject_title_hunt/20261128_common_picks_tail.csv,
-- and _slate2.csv for ELET). Palomar's comes from the subject map (kb/reference/subject_discipline_map.json, line 135), which reads DMT as
-- Manufacturing Technology: De Anza prints Design and Manufacturing Technologies under those letters, and Palomar prints Diesel Mechanics Technology.
-- A saved decision is read first (kb/subject_decisions.py, resolve), so the insert alone wins over the pick and over the subject map. was keeps the older code.
-- AQUA. The list of December 16, 2026 held these letters statewide (kb/reference/subjects_d1_peer_votes_2026-12-16.csv, line 66): two
-- colleges print Aquatics under them (22 credit courses, Kinesiology) and two print Aquaculture. This row names Santa Monica's listing alone, so the
-- statewide hold stays and that file does not change.
-- The 7 noncredit courses under these codes keep what they have. No course card changes here.
-- Counted on main 849af07500: 124 credit courses, 107 of them on active programs, no count moved since the batch was staged. No earlier file on main
-- holds any of the 10 keys; the live read of the keys is in the receipt (live_read_before).
-- INSERT only, ON CONFLICT DO NOTHING: a key a person saves before the apply keeps that person's save. One cohort for the batch.
-- Privacy (Rule 10 a3): a subject code, a title and the cohort id per row; no student or staff detail. kb/governance_surface_map.json maps
-- the field to DR-25.
-- RECEIPT: kb/migrations/2027-01-01_s881_subject_codes_job8_b4_receipt.json
-- ROLLBACK: kb/migrations/2027-01-01_s881_subject_codes_job8_b4_rollback.sql

insert into public.kb_curation (course_id, field, value, reviewer_email) values
  ('SUBJ:bakersfield|INDA|credit', 'subject_decision', '{"common_code":"MANU","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Industrial Automation","source":"Subjects lightning round job 8 (codes), batch 4; owner ruling: Sam, January 1, 2027, 4:05 PM PT, in session: \"File all 10\"","was":{"common_code":"ELMT","common_source":"cobi"}}', 'subjects-lr-job8-b4-20270101@bot'),
  ('SUBJ:orange_coast|PSG|credit', 'subject_decision', '{"common_code":"SONO","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Polysomnography","source":"Subjects lightning round job 8 (codes), batch 4; owner ruling: Sam, January 1, 2027, 4:05 PM PT, in session: \"File all 10\"","was":{"common_code":"HLTH","common_source":"cobi"}}', 'subjects-lr-job8-b4-20270101@bot'),
  ('SUBJ:santa_rosa_junior|SUAG|credit', 'subject_decision', '{"common_code":"AGPR","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Sustainable Agriculture","source":"Subjects lightning round job 8 (codes), batch 4; owner ruling: Sam, January 1, 2027, 4:05 PM PT, in session: \"File all 10\"","was":{"common_code":"AGPR","common_source":"cobi"}}', 'subjects-lr-job8-b4-20270101@bot'),
  ('SUBJ:bakersfield|ELET|credit', 'subject_decision', '{"common_code":"ELET","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Electronics Technology","source":"Subjects lightning round job 8 (codes), batch 4; owner ruling: Sam, January 1, 2027, 4:05 PM PT, in session: \"File all 10\"","was":{"common_code":"ELET","common_source":"cobi"}}', 'subjects-lr-job8-b4-20270101@bot'),
  ('SUBJ:los_medanos|RA|credit', 'subject_decision', '{"common_code":"MUSC","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Recording Arts","source":"Subjects lightning round job 8 (codes), batch 4; owner ruling: Sam, January 1, 2027, 4:05 PM PT, in session: \"File all 10\"","was":{"common_code":"MUSC","common_source":"cobi"}}', 'subjects-lr-job8-b4-20270101@bot'),
  ('SUBJ:santa_monica|AQUA|credit', 'subject_decision', '{"common_code":"AGPR","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Aquaculture","source":"Subjects lightning round job 8 (codes), batch 4; owner ruling: Sam, January 1, 2027, 4:05 PM PT, in session: \"File all 10\"","was":{"common_code":"AGPR","common_source":"cobi"}}', 'subjects-lr-job8-b4-20270101@bot'),
  ('SUBJ:long_beach_city|MTFAB|credit', 'subject_decision', '{"common_code":"SMTL","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Metal Fabrication","source":"Subjects lightning round job 8 (codes), batch 4; owner ruling: Sam, January 1, 2027, 4:05 PM PT, in session: \"File all 10\"","was":{"common_code":"SMTL","common_source":"cobi"}}', 'subjects-lr-job8-b4-20270101@bot'),
  ('SUBJ:rio_hondo|HEFR|credit', 'subject_decision', '{"common_code":"CNST","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Heat and Frost","source":"Subjects lightning round job 8 (codes), batch 4; owner ruling: Sam, January 1, 2027, 4:05 PM PT, in session: \"File all 10\"","was":{"common_code":"PLMB","common_source":"cobi"}}', 'subjects-lr-job8-b4-20270101@bot'),
  ('SUBJ:palomar|DMT|credit', 'subject_decision', '{"common_code":"DIES","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Diesel Mechanics Technology","source":"Subjects lightning round job 8 (codes), batch 4; owner ruling: Sam, January 1, 2027, 4:05 PM PT, in session: \"File all 10\"","was":{"common_code":"MANU","common_source":"subject_map"}}', 'subjects-lr-job8-b4-20270101@bot'),
  ('SUBJ:santa_ana|OS|credit', 'subject_decision', '{"common_code":"OCTA","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Occupational Studies","source":"Subjects lightning round job 8 (codes), batch 4; owner ruling: Sam, January 1, 2027, 4:05 PM PT, in session: \"File all 10\"","was":{"common_code":"OCTA","common_source":"cobi"}}', 'subjects-lr-job8-b4-20270101@bot')
on conflict (course_id, field) do nothing;

-- Refuse while the yes is not filled in: the cast fails when any row just filed still holds the token, and the whole file rolls back.
select cast('refused, nothing written: the yes is not filled in, rows ' || count(*) as integer) as refused
  from public.kb_curation
 where reviewer_email in ('subjects-lr-job8-b4-20270101@bot') and value like '%SAMS_YES%'
having count(*) > 0;

-- Read back, the ten keys by name (expect batch_4 10, yes_not_filled_in 0, and beside each key the code it was filed with; the receipt's
-- done_when lists them). A key with no row reads missing; a key a person saved first reads another save stands.
with asked(key) as (values
  ('SUBJ:bakersfield|ELET|credit'),
  ('SUBJ:bakersfield|INDA|credit'),
  ('SUBJ:long_beach_city|MTFAB|credit'),
  ('SUBJ:los_medanos|RA|credit'),
  ('SUBJ:orange_coast|PSG|credit'),
  ('SUBJ:palomar|DMT|credit'),
  ('SUBJ:rio_hondo|HEFR|credit'),
  ('SUBJ:santa_ana|OS|credit'),
  ('SUBJ:santa_monica|AQUA|credit'),
  ('SUBJ:santa_rosa_junior|SUAG|credit')
)
select json_build_object(
  'batch_4', count(*) filter (where k.reviewer_email = 'subjects-lr-job8-b4-20270101@bot'),
  'yes_not_filled_in', count(*) filter (where k.value like '%SAMS_YES%'),
  'keys', json_object_agg(a.key, case when k.course_id is null then 'missing'
    when k.reviewer_email is distinct from 'subjects-lr-job8-b4-20270101@bot' then 'another save stands'
    else k.value::json->>'common_code' end order by a.key))
from asked a
left join public.kb_curation k on k.course_id = a.key and k.field = 'subject_decision';
