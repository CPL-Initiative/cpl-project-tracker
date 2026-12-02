-- declared-rows: public.kb_curation 1 max
-- Sam's Subjects job-1 save for City College of San Francisco HLTH, dated 2026-12-02 (COBIx addendum relayed by
-- Sam; handoff 764 item 7), as one kb_curation row (S764).
-- SUBJ:city_of_san_francisco|HLTH|nc:short-term-vocational to HLSN: the code's Short-term Vocational noncredit
-- courses (HLTH 5000 CPR, CCC000613705, held today) take Health & Safety's common code. Rows md5 8ebf1790e990defe181f325c4f4f5bf0.
-- The other two job-1 saves need no row: Coastline SPED's band save to DSPN is live (S761), and Berkeley City
-- MM/DI 550 releases by Sam's Dec 1 band save to VOCE once the pile mint routes noncredit courses by band (#4082).
-- Rule 10: INSERT only, ON CONFLICT (course_id, field) DO NOTHING, under one cohort, reviewer_email subjects-s764@bot.
-- An add-only load declares a max: any count from 0 to 1 loads; a key a person saved first keeps their row.
-- Applies from main through kb/migrations/.apply (supabase-migrate.yml).
-- Privacy (Rule 10 a3): a college slug, a subject code, a common code and the cohort id; no student or staff detail.
-- kb/governance_surface_map.json maps the field to DR-25.
-- RECEIPT: kb/migrations/2026-12-02_s764_ccsf_hlth_save_receipt.json
-- ROLLBACK: kb/migrations/2026-12-02_s764_ccsf_hlth_save_rollback.sql

insert into public.kb_curation (course_id, field, value, reviewer_email) values
  ('SUBJ:city_of_san_francisco|HLTH|nc:short-term-vocational', 'subject_decision', '{"common_code":"HLSN","decided_at":"2026-12-02","decided_by":"Sam","source":"Sam''s save, dated 2026-12-02 (the Subjects job-1 saves, COBIx addendum relayed by Sam); handoff 764 item 7"}', 'subjects-s764@bot')
on conflict (course_id, field) do nothing;
