-- declared-rows: public.kb_curation 374
-- Undo of kb/migrations/2026-12-15_s814_left_map_keep_374.sql (S814). Deletes exactly that load's cohort: the rows it inserted carry
-- reviewer_email left-map-keep-s814@bot, and a decision a person saved (before or since) carries the person's own address, so it
-- stays. Per docs/reference/data_write_rollback.md, read live first and set the declared count to the cohort's rows
-- (374 if none was skipped on a conflict at the load):
--   select count(*) from public.kb_curation where reviewer_email = 'left-map-keep-s814@bot' and field = 'left_map_decision'
--     and course_id like '\_LEFT\_MAP::%';
-- A keep changed no link, so nothing in kb/unified_titles.json needs reverting after this.
delete from public.kb_curation
 where reviewer_email = 'left-map-keep-s814@bot' and field = 'left_map_decision' and course_id like '\_LEFT\_MAP::%';
