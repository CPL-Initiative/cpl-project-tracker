-- APPLIED 2026-12-10 ~15:35Z by S789 through the Supabase apply_migration tool (Sam approved the prompt), as
-- s789_sierra_redaction_backup_drop. Not for kb/migrations/.apply: supabase_migrate.py refuses to drop a table that
-- existed before its file runs, by design, and the scrub file could not drop its own backups (the runner reads them
-- after the file). This file is the record of what ran.
--
-- Why: Sam's Dec 9 ruling (5:39 AM PT, COBIx on #4439 item 4): scrub existing Sierra chat rows, then delete the
-- backup once the scrub's receipt shows 0 rows left unscrubbed, so no unscrubbed copy outlives the scrub.
-- Scrub: #4500 (file) + #4509 (apply, run 48580415887). Receipt public.sierra_redaction_backfill_receipt id 1:
-- chat_interactions 8132 scrubbed, sierra_feedback 90 scrubbed, 0 and 0 left unscrubbed.
-- The backups were RLS-on and revoked from public, anon and authenticated from creation until this drop.
-- After: a live read found 0 tables named chat_interactions_backup_m% or sierra_feedback_backup_m%.
-- Undo: none, by intent. The drop is the point of the ruling; the scrubbed rows stay in the live tables.
do $$
begin
  if coalesce((select chat_interactions_rows_left_unscrubbed + sierra_feedback_rows_left_unscrubbed
                 from public.sierra_redaction_backfill_receipt
                where migration = '2026-12-09_sierra_chat_redaction_backfill' order by id desc limit 1), -1) <> 0 then
    raise exception 'the scrub receipt does not read 0 and 0; nothing dropped';
  end if;
end $$;
drop table public.chat_interactions_backup_m20261210152821;
drop table public.sierra_feedback_backup_m20261210152821;
