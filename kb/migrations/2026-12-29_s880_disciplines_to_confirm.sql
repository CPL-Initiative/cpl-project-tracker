-- declared-rows: public.kb_curation 37
-- The 37 cards on Disciplines to confirm, ruled December 29, 2026 in two batches (21 and 16): 35 stay in the subject they show,
-- KINE M1864 goes to Sociology and ENVR M1027 to Ecology. WELD M1137 stays in Welding, as ruled.
-- From kb/reference/disciplines_to_confirm_rulings_2026-12-29.csv; rows md5 fc0b301be33408cc592a7f1a0167da4a.
-- INSERT only, ON CONFLICT DO NOTHING, cohort cc-subjects-s880c@bot. A card a person saves first leaves the count short, and the exact count
-- then rolls the whole file back with nothing written; refile from a fresh read.
-- A card's own discipline row outranks its group's confirm. A card in another common subject keeps its number until the next
-- re-mint (docs/coursecontrolnumber_remint.md).
-- Merging this file applies nothing: a later pull request names it in kb/migrations/.apply (supabase-migrate.yml).
-- Privacy (Rule 10 a3): a course number and a subject name per row; no student or staff detail.
-- RECEIPT: kb/migrations/2026-12-29_s880_disciplines_to_confirm_receipt.json
-- ROLLBACK: kb/migrations/2026-12-29_s880_disciplines_to_confirm_rollback.sql

insert into public.kb_curation (course_id, field, value, reviewer_email) values
  ('KINE M1864', 'discipline', 'Sociology', 'cc-subjects-s880c@bot'),
  ('ENVR M1027', 'discipline', 'Ecology', 'cc-subjects-s880c@bot'),
  ('ASTR M1033', 'discipline_bulk_confirm', 'Astronomy', 'cc-subjects-s880c@bot'),
  ('MACH M1022', 'discipline_bulk_confirm', 'Machine Tool Technology', 'cc-subjects-s880c@bot'),
  ('DANC M1223', 'discipline_bulk_confirm', 'Dance', 'cc-subjects-s880c@bot'),
  ('DANC M1367', 'discipline_bulk_confirm', 'Dance', 'cc-subjects-s880c@bot'),
  ('ARTS M9026', 'discipline_bulk_confirm', 'Art', 'cc-subjects-s880c@bot'),
  ('BIOL M9017', 'discipline_bulk_confirm', 'Biological Sciences', 'cc-subjects-s880c@bot'),
  ('RECR M1011', 'discipline_bulk_confirm', 'Recreation Administration', 'cc-subjects-s880c@bot'),
  ('FTVE M1036', 'discipline_bulk_confirm', 'Film and Media Studies', 'cc-subjects-s880c@bot'),
  ('HORT M1110', 'discipline_bulk_confirm', 'Ornamental Horticulture', 'cc-subjects-s880c@bot'),
  ('KINE M2030', 'discipline_bulk_confirm', 'Kinesiology', 'cc-subjects-s880c@bot'),
  ('KINE M2031', 'discipline_bulk_confirm', 'Kinesiology', 'cc-subjects-s880c@bot'),
  ('KINE M2032', 'discipline_bulk_confirm', 'Kinesiology', 'cc-subjects-s880c@bot'),
  ('KINE M2016', 'discipline_bulk_confirm', 'Kinesiology', 'cc-subjects-s880c@bot'),
  ('KINE M1795', 'discipline_bulk_confirm', 'Kinesiology', 'cc-subjects-s880c@bot'),
  ('KINE M1939', 'discipline_bulk_confirm', 'Kinesiology', 'cc-subjects-s880c@bot'),
  ('KINE M1874', 'discipline_bulk_confirm', 'Kinesiology', 'cc-subjects-s880c@bot'),
  ('ATHL M1071', 'discipline_bulk_confirm', 'Kinesiology', 'cc-subjects-s880c@bot'),
  ('MUSI M9053', 'discipline_bulk_confirm', 'Music', 'cc-subjects-s880c@bot'),
  ('MUSI M9012', 'discipline_bulk_confirm', 'Music', 'cc-subjects-s880c@bot'),
  ('MUSI M1001', 'discipline_bulk_confirm', 'Music', 'cc-subjects-s880c@bot'),
  ('NRSR M1036', 'discipline_bulk_confirm', 'Nursing', 'cc-subjects-s880c@bot'),
  ('DENT M1063', 'discipline_bulk_confirm', 'Dental Technology', 'cc-subjects-s880c@bot'),
  ('DENT M1132', 'discipline_bulk_confirm', 'Dental Technology', 'cc-subjects-s880c@bot'),
  ('DENT M1141', 'discipline_bulk_confirm', 'Dental Technology', 'cc-subjects-s880c@bot'),
  ('AUTO M1172', 'discipline_bulk_confirm', 'Automotive Technology', 'cc-subjects-s880c@bot'),
  ('AUTO M1250', 'discipline_bulk_confirm', 'Automotive Technology', 'cc-subjects-s880c@bot'),
  ('AUTO M1274', 'discipline_bulk_confirm', 'Automotive Technology', 'cc-subjects-s880c@bot'),
  ('PARA M1042', 'discipline_bulk_confirm', 'Legal Assisting', 'cc-subjects-s880c@bot'),
  ('RSPT M1066', 'discipline_bulk_confirm', 'Respiratory Technologies', 'cc-subjects-s880c@bot'),
  ('AVIA M1057', 'discipline_bulk_confirm', 'Aviation', 'cc-subjects-s880c@bot'),
  ('BRDC M1024', 'discipline_bulk_confirm', 'Broadcasting Technology', 'cc-subjects-s880c@bot'),
  ('ENGL M1198', 'discipline_bulk_confirm', 'English', 'cc-subjects-s880c@bot'),
  ('BUSI M1430', 'discipline_bulk_confirm', 'Business', 'cc-subjects-s880c@bot'),
  ('BUSI M9087', 'discipline_bulk_confirm', 'Business', 'cc-subjects-s880c@bot'),
  ('WELD M1137', 'discipline_bulk_confirm', 'Welding', 'cc-subjects-s880c@bot')
on conflict do nothing;
