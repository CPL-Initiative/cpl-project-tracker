-- declared-rows: public.kb_curation 7
-- Rollback of kb/migrations/2026-12-31_s881_aag_issuer.sql. Per docs/reference/data_write_rollback.md, read live first: a title a person has given an
-- issuer since the apply no longer carries the cohort and stays; set the count to the rows this will touch.
delete from public.kb_curation where reviewer_email = 'aag-issuer-s881@bot' and field = 'issuing_agency_override'
  and value = 'Automotive Apprenticeship Group (AAG)'
  and course_id in (
    '_CREDENTIAL_REVIEW::Apprenticeship Engines Lab',
    '_CREDENTIAL_REVIEW::Apprenticeship Chassis',
    '_CREDENTIAL_REVIEW::Apprenticeship Chassis Lab',
    '_CREDENTIAL_REVIEW::Apprenticeship Emissions',
    '_CREDENTIAL_REVIEW::Apprenticeship Emissions Lab',
    '_CREDENTIAL_REVIEW::Apprenticeship Electrical',
    '_CREDENTIAL_REVIEW::Apprenticeship Electrical Lab'
  );
