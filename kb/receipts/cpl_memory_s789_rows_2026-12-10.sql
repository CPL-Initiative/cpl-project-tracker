-- DRAFTED, NOT RUN. The S789 conductor runs it through the Supabase MCP and records the result on this line.
-- cpl_memory rows for SkyKestrel (S789, Sam's session, 2026-12-10), the Rule 9 checkpoint's step 10, prepared by the documents worker.
-- INSERT ... ON CONFLICT (slug) DO NOTHING, then the cpl_memory_log append, then the verify (one call, three statements).
-- Eight rows: three decisions Sam made (verified, Sam's words verbatim where the brief carries them), one milestone,
-- two pitfalls, one fact and one risk (proposed). Already written this run and not repeated here:
-- r-ask-cobix-directly-sam-2026-12-10 and d-library-upload-only-supabase-storage-s789. Every summary at most 400 characters.
-- ROLLBACK (by slug; never delete by author):
-- delete from cpl_memory_log where memory_id in (select id from cpl_memory where slug in
--   ('d-sierra-scrub-go-sam-2026-12-10','d-library-made-for-student-community-s789','d-library-redesign-build-order-s789',
--    'm-sierra-chat-scrub-done-s789','p-sierra-retention-needs-pg-cron-first-s789','f-sierra-xff-forgery-held-s789',
--    'p-queue-lock-help-took-the-lock-s789','r-old-backup-tables-hold-anon-grants-s789'));
-- delete from cpl_memory where slug in (same list);
insert into cpl_memory (slug,kind,title,summary,tags,status,source,verified_by,verified_at,author,event_date) values
('d-sierra-scrub-go-sam-2026-12-10','decision','Sam re-affirmed the scrub of Sierra''s stored chat rows','Sam, 2026-12-10, in session: "Go", re-affirming his Dec 9 ruling to scrub contact details from rows already stored in chat_interactions and sierra_feedback, not only new ones. Filed as #4500, applied by #4509.',array['sierra','privacy','retention'],'verified','#4500; #4509','Sam',now(),'SkyKestrel (S789)','2026-12-10'),
('d-library-made-for-student-community-s789','decision','The Library''s Made for choice offers Student/Community','Sam''s call, S789 (2026-12-10): the Library''s Made for list offers Student/Community. #4502 merged; migration applied by supabase-migrate run 48569641857, and a live read shows the constraint includes ''community''.',array['library','audience'],'verified','#4502; run 48569641857','Sam',now(),'SkyKestrel (S789)','2026-12-10'),
('d-library-redesign-build-order-s789','decision','The Library redesign''s build order','Agreed with Sam, S789: #4456 first, then the wash and buttons, full-width bottom sections, upload-only storage (Replace takes a dropped file), the hero after COBIx''s assets, and topic chips (a new shared table, its governance entry first). Sam: "yes, ask cobix and start on #4456". #4507 (d2f0f1bc) built #4456. Redesign: issue #4501.',array['library','redesign','ui'],'verified','#4501; #4507','Sam',now(),'SkyKestrel (S789)','2026-12-10'),
('m-sierra-chat-scrub-done-s789','milestone','Sierra''s stored chat rows are scrubbed: 8,132 and 90, none left','#4509 (run 48580415887) scrubbed chat_interactions 8,132 and sierra_feedback 90; receipt public.sierra_redaction_backfill_receipt id 1 reads 0 and 0 left, and the apply raises if any row is left. Every match was a college CPL contact email in Sierra''s answers; none in visitor questions. Both backup tables dropped via apply_migration; #4514 records the file.',array['sierra','privacy','receipts'],'proposed','#4509; #4514; run 48580415887',null,null,'SkyKestrel (S789)','2026-12-10'),
('p-sierra-retention-needs-pg-cron-first-s789','pitfall','Sierra''s retention cannot apply in one file: pg_cron must exist first','pg_cron is not installed live, and supabase_migrate.py backs up each declared table (cron.job) before the file runs, so one file cannot create the extension and schedule the job. #4515 enables pg_cron alone; step 2 applies 2026-12-09_sierra_chat_retention.sql once a live read shows cron.job and the role can create the backup in cron. First run deletes 3,324 rows.',array['sierra','retention','migrations'],'proposed','#4515; docs/kb-notes/playbook-a-declared-table-must-exist-before-the-file-runs.md',null,null,'SkyKestrel (S789)','2026-12-10'),
('f-sierra-xff-forgery-held-s789','fact','A forged x-forwarded-for does not escape Sierra''s limiter or daily quota','Measured S789: forging x-forwarded-for escapes neither the per-minute limiter nor the daily quota (runs 48551191799, 48551597636). Smoke mode 16x guards it (#4499 merged), and kb/_model_run_gate.py now knows the free smoke modes. Smoke 7t and 7v pass, so #4466''s hunt rows for them close.',array['sierra','security','smoke'],'proposed','#4499; runs 48551191799, 48551597636',null,null,'SkyKestrel (S789)','2026-12-10'),
('p-queue-lock-help-took-the-lock-s789','pitfall','queue_lock.py --help once took the queue lock','S789 ran queue_lock.py --help at 12:52:05Z 2026-12-10 and it took the lock (released 12:52:41Z). #4498 makes an unknown command exit 2 without touching the lock; #4503 documents exit 2 in scheduled_sessions.md. Open: the script''s docstring still lists only exits 0 and 3.',array['queue','scheduled-sessions','pitfall'],'proposed','#4498; #4503',null,null,'SkyKestrel (S789)','2026-12-10'),
('r-old-backup-tables-hold-anon-grants-s789','risk','Older migrate backup tables still grant anon and authenticated','COBIx''s non-blocking note on the S789 scrub: older backup tables (course_outcomes, kb_curation) still hold anon and authenticated grants, behind RLS. A later cleanup revokes them. Also open from COBIx: a behavioral test for the scrub''s raise-if-left check.',array['security','migrations','backups'],'proposed','#4509 COBIx note',null,null,'SkyKestrel (S789)','2026-12-10')
on conflict (slug) do nothing;
insert into public.cpl_memory_log (memory_id, actor, action, note, after)
select id, 'SkyKestrel (S789)', 'create', 'checkpoint auto-write (S789, 2026-12-10)', to_jsonb(m)
from public.cpl_memory m where m.slug in
  ('d-sierra-scrub-go-sam-2026-12-10','d-library-made-for-student-community-s789','d-library-redesign-build-order-s789',
   'm-sierra-chat-scrub-done-s789','p-sierra-retention-needs-pg-cron-first-s789','f-sierra-xff-forgery-held-s789',
   'p-queue-lock-help-took-the-lock-s789','r-old-backup-tables-hold-anon-grants-s789')
  and not exists (select 1 from public.cpl_memory_log l where l.memory_id = m.id and l.action = 'create');
select m.slug, count(l.id) filter (where l.action = 'create') as creates
from public.cpl_memory m left join public.cpl_memory_log l on l.memory_id = m.id
where m.slug in
  ('d-sierra-scrub-go-sam-2026-12-10','d-library-made-for-student-community-s789','d-library-redesign-build-order-s789',
   'm-sierra-chat-scrub-done-s789','p-sierra-retention-needs-pg-cron-first-s789','f-sierra-xff-forgery-held-s789',
   'p-queue-lock-help-took-the-lock-s789','r-old-backup-tables-hold-anon-grants-s789')
group by m.slug order by m.slug;
