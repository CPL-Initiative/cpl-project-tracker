-- declared-rows: public.kb_curation 3
-- Three statewide subject filings Sam ruled and COBI owed (kb/reference/subject_filings_owed.json; S836n, 2026-12-18):
--   local subject KIN     is filed under common subject KINE Kinesiology     (Sam, 2026-12-16, 7:19 AM PT, relayed by COBIx on #4923);
--   local subject ART     is filed under common subject ARTS Art             (Sam, 2026-12-16, 7:19 AM PT, relayed by COBIx on #4923);
--   local subject CHICANO is filed under common subject ETHN Ethnic Studies  (Sam, 2026-12-15, 4:46 PM PT, "Yes, ETHN"; docs/reference/sam_rulings.md).
-- Each is the row a save on #commons/subjects/statewide writes: _SUBJ_DISC::<CODE>, field subject_discipline_confirm,
-- value the MQ discipline. The values are the ones Sam's own saves of 2026-11-24 carry for the common codes
-- (_SUBJ_DISC::KINE 'Kinesiology', _SUBJ_DISC::ARTS 'Art', _SUBJ_DISC::ETHN 'Ethnic Studies'; read live 2026-12-18).
-- Read live at 12:25Z on 2026-12-18: kb_curation holds no row for _SUBJ_DISC::KIN, _SUBJ_DISC::ART or _SUBJ_DISC::CHICANO.
-- INSERT only, one cohort, reviewer_email subjects-s836n@bot, ON CONFLICT DO NOTHING. The count is exact: if a person
-- saves one of the three keys before the apply, that row takes no write, the count reads 2 and the runner rolls the
-- whole file back with nothing written; the person's save stands and this file is refiled without that key.
-- Privacy (Rule 10 a3): a subject code, an MQ discipline and the cohort id per row; no student or staff detail.
-- kb/governance_surface_map.json maps kb_curation.subject_discipline_confirm to DR-25.
-- RECEIPT: kb/migrations/2026-12-18_s836n_subject_filings_kin_art_chicano_receipt.json
-- ROLLBACK: kb/migrations/2026-12-18_s836n_subject_filings_kin_art_chicano_rollback.sql

insert into public.kb_curation (course_id, field, value, reviewer_email) values
  ('_SUBJ_DISC::ART', 'subject_discipline_confirm', 'Art', 'subjects-s836n@bot'),
  ('_SUBJ_DISC::CHICANO', 'subject_discipline_confirm', 'Ethnic Studies', 'subjects-s836n@bot'),
  ('_SUBJ_DISC::KIN', 'subject_discipline_confirm', 'Kinesiology', 'subjects-s836n@bot')
on conflict (course_id, field) do nothing;

-- Read back (expect filings 3):
select json_build_object(
  'filings', count(*) filter (where reviewer_email = 'subjects-s836n@bot' and field = 'subject_discipline_confirm'))
from public.kb_curation where field = 'subject_discipline_confirm';
