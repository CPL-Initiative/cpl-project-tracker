-- declared-rows: public.kb_curation 1
-- The Subjects bot's audit, item 4 (S776): Sam approved the audit on 2026-12-06 at 7:13 AM PT (relayed by COBIx).
-- City College of San Francisco's local PHTC is Pharmacy Technician (7 credit courses); it took Photography (PHOT)
-- from the statewide filing _SUBJ_DISC::PHTC, which is right for Antelope Valley and Moorpark (Commercial
-- Photography) and stays. This college decision maps CCSF's PHTC to Pharmacy Technology (PHMT); it outranks the
-- statewide filing for CCSF alone (kb/subject_decisions.py). The local code stays PHTC and its printed title stays.
-- INSERT only, ON CONFLICT (course_id, field) DO NOTHING, under its own cohort, reviewer_email subjects-s776-csr-audit@bot.
-- No row exists under the key today (read live at S776). Applies from main through kb/migrations/.apply
-- (supabase-migrate.yml) once the PR merges.
-- Privacy (Rule 10 a3): a college slug, a subject code, a title and a common code, and the cohort id; no student or
-- staff detail. kb/governance_surface_map.json maps subject_decision to DR-25.
-- RECEIPT: kb/migrations/2026-12-06_s776_ccsf_phtc_pharmacy_receipt.json
-- ROLLBACK: kb/migrations/2026-12-06_s776_ccsf_phtc_pharmacy_rollback.sql

insert into public.kb_curation (course_id, field, value, reviewer_email) values
  ('SUBJ:city_of_san_francisco|PHTC|credit', 'subject_decision', '{"common_code":"PHMT","decided_at":"2026-12-06","decided_by":"Sam","local_title":"Pharmacy Technician","source":"Sam''s approval of the Subjects bot''s exhibit common-subject audit, 7:13 AM PT, 2026-12-06 (relayed by COBIx), item 4: CCSF''s local PHTC (Pharmacy Technician) maps to PHMT, not PHOT; the local code stays PHTC"}', 'subjects-s776-csr-audit@bot')
on conflict (course_id, field) do nothing;

-- Read back (expect cohort_rows 1):
select json_build_object('cohort_rows', count(*))
from public.kb_curation where reviewer_email = 'subjects-s776-csr-audit@bot' and field = 'subject_decision'
  and course_id = 'SUBJ:city_of_san_francisco|PHTC|credit';
