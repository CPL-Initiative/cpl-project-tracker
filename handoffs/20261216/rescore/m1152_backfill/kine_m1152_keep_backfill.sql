-- KINE M1152 Keep backfill (issue #3447 pattern). Handoff for Sky; not applied.
-- A Keep ruling on KINE M1152 (2026-11-09, in kb/ccr_procedures.json requests, state "to_write") never saved its
-- discipline row, the same failure as KINE M1524 and KINE M1847, which were backfilled on 2026-12-02
-- (kb/receipts/sam_rulings_kine_doubt_2026-12-02_s766.sql). The card's discipline stays Kinesiology; only the
-- missing row is written. reviewed_at carries the ruling's own time.
-- Before writing, read: select course_id, field, value, reviewer_email, reviewed_at from public.kb_curation
--   where course_id = 'KINE M1152';  Expected today: no discipline row (overlay holds only unified_title).
insert into public.kb_curation (course_id, field, value, reviewer_email, reviewed_at) values
  ('KINE M1152', 'discipline', 'Kinesiology', 'keep-backfill-3447@bot', '2026-11-09T14:57:00Z')
on conflict (course_id, field) do nothing;

-- Rollback: delete from public.kb_curation where course_id = 'KINE M1152' and field = 'discipline'
--   and reviewer_email = 'keep-backfill-3447@bot';
