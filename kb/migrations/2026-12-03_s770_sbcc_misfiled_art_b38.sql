-- declared-rows: public.course_outcomes 2
-- S770, 2026-12-03: two course_outcomes rows filed under Santa Barbara City College belong to Bakersfield College.
-- Bakersfield's eLumen read 46306454606 printed ART B38 "Survey of Art – Asian Art" (tenant bakersfield.elumenapp.com);
-- COCI files its control number under SBCC, so the reader's route() moved it there (flag tenant_college_differs).
-- SBCC's codes carry no B and its records hold no ART B38; Bakersfield's records hold ART B38. The reader fix in the
-- same PR (scored() in kb/_laccd_elumen_read.py) keeps such a row with its tenant, flagged coci_control_elsewhere.
-- Live read before this file (S770): ids 77379 (objective) and 77380 (slo), college 'Santa Barbara City College',
-- flags {tenant_college_differs,no_code_match}, confidence 30; Bakersfield holds no ART B38 row, so no unique clash.
-- Guarded on id, college, code and read run, so a row changed since the read is left alone.
-- RECEIPT: kb/migrations/2026-12-03_s770_sbcc_misfiled_art_b38_receipt.json
-- ROLLBACK: kb/migrations/2026-12-03_s770_sbcc_misfiled_art_b38_rollback.sql

update public.course_outcomes
   set college = 'Bakersfield College',
       flags = array_append(array_remove(array_remove(flags, 'tenant_college_differs'), 'no_code_match'), 'coci_control_elsewhere')
 where id in (77379, 77380) and college = 'Santa Barbara City College' and course_code = 'ART B38'
   and read_run = 46306454606;
