-- declared-rows: public.kb_curation 7 max
-- The issuer of Las Positas College's eight apprenticeship exhibits (S881). Sam, December 31, 2026, 2:33 PM PT, in session: "Yes, all four",
-- the Las Positas issuer among them. Sam's words on the same day, relayed by COBIx (#3358, comment 8265282373): "If it looks like they're AAG,
-- go ahead and put the issuer on... they always come without an issuer from MAP because we haven't asked the colleges to begin selecting issuers".
-- An exhibit's issuer is a saved row on its canonical title (field issuing_agency_override). The eight exhibits stand under seven titles:
--   MAPICA-ITEF-1-001 and MAPICA-ITEF1-1-001   Apprenticeship Engines Lab
--   MAPICA-ITEF2-1-001                         Apprenticeship Chassis
--   MAPICA-ITEF3-1-001                         Apprenticeship Chassis Lab
--   MAPICA-ITEF4-1-001                         Apprenticeship Emissions
--   MAPICA-ITEF5-1-001                         Apprenticeship Emissions Lab
--   MAPICA-ITEF6-1-001                         Apprenticeship Electrical
--   MAPICA-ITEF7-1-001                         Apprenticeship Electrical Lab
-- No other college's exhibit stands under any of the seven, so the save reaches these eight and no other.
-- Read live at 3:30 PM PT on 2026-12-31: kb_curation holds no issuer for any of the seven titles, and this spelling of the name already stands there.
-- INSERT only, ON CONFLICT DO NOTHING: a title a person gives an issuer before the apply keeps that person's save.
-- Left alone: the old title AAG Industry Recognized Training, which names no exhibit in MAP today.
-- Privacy (Rule 10 a3): a credential title, an issuer's name and the cohort id per row; no student or staff detail.
-- RECEIPT: kb/migrations/2026-12-31_s881_aag_issuer_receipt.json
-- ROLLBACK: kb/migrations/2026-12-31_s881_aag_issuer_rollback.sql
insert into public.kb_curation (course_id, field, value, reviewer_email) values
  ('_CREDENTIAL_REVIEW::Apprenticeship Engines Lab', 'issuing_agency_override', 'Automotive Apprenticeship Group (AAG)', 'aag-issuer-s881@bot'),
  ('_CREDENTIAL_REVIEW::Apprenticeship Chassis', 'issuing_agency_override', 'Automotive Apprenticeship Group (AAG)', 'aag-issuer-s881@bot'),
  ('_CREDENTIAL_REVIEW::Apprenticeship Chassis Lab', 'issuing_agency_override', 'Automotive Apprenticeship Group (AAG)', 'aag-issuer-s881@bot'),
  ('_CREDENTIAL_REVIEW::Apprenticeship Emissions', 'issuing_agency_override', 'Automotive Apprenticeship Group (AAG)', 'aag-issuer-s881@bot'),
  ('_CREDENTIAL_REVIEW::Apprenticeship Emissions Lab', 'issuing_agency_override', 'Automotive Apprenticeship Group (AAG)', 'aag-issuer-s881@bot'),
  ('_CREDENTIAL_REVIEW::Apprenticeship Electrical', 'issuing_agency_override', 'Automotive Apprenticeship Group (AAG)', 'aag-issuer-s881@bot'),
  ('_CREDENTIAL_REVIEW::Apprenticeship Electrical Lab', 'issuing_agency_override', 'Automotive Apprenticeship Group (AAG)', 'aag-issuer-s881@bot')
on conflict (course_id, field) do nothing;

-- Read back (expect aag_titles 7):
select json_build_object('aag_titles', (select count(*) from public.kb_curation
  where reviewer_email = 'aag-issuer-s881@bot' and field = 'issuing_agency_override' and value = 'Automotive Apprenticeship Group (AAG)')) as after;
