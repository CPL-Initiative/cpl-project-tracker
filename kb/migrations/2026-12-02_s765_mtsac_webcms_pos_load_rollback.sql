-- Rollback of 2026-12-02_s765_mtsac_webcms_pos_load.sql: removes the rows that load inserted, by its run.
-- declared-rows: public.program_webcms_extract 284
--
-- The load is add-only under a declared max of 284; before applying this file, set the count above to the receipt's
-- `load.loaded` (kb/receipts/ names the supabase-migrate receipt for s765_mtsac_webcms_pos_load), so the runner's
-- exact count matches the rows the load put in. The runner backs every deleted row up to
-- program_webcms_extract_backup_m<version> first. The dry-run receipt:
-- kb/migrations/2026-12-02_s765_mtsac_webcms_pos_load_receipt.json.

delete from public.program_webcms_extract where college = 'Mt. San Antonio College' and read_run = 2026120201;
