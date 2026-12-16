-- declared-rows: public.kb_curation 1 max
-- KINE M1152 Keep backfill (S819; the issue #3447 pattern; COBIx's hand-over of 2026-12-16,
-- cobix/handoff-20261216-rescore at 1ccd14cf24, handoffs/20261216/rescore/m1152_backfill/).
-- A Keep ruling on KINE M1152, Anatomy and Physiology for Yoga Teachers (2026-11-09, kb/ccr_procedures.json requests,
-- state "to_write"), never saved its discipline row: a Keep then PATCHed validated_at only. KINE M1524 and KINE M1847
-- had the same gap and were backfilled on 2026-12-02 (kb/receipts/sam_rulings_kine_doubt_2026-12-02_s766.sql). The
-- card's discipline stays Kinesiology; the one missing row is written, and reviewed_at carries the ruling's own time.
-- INSERT only, ON CONFLICT (course_id, field) DO NOTHING: if KINE M1152 already holds a discipline row, a person's
-- or any other, this file writes nothing and that row stands. It names no other field, so the card's unified_title
-- row and anything else saved on it are untouched. Add-only: no UPDATE, no DELETE.
-- No count on the Commons moves: the auditor already credits the ruling in full through kb/ccr_procedures.json
-- (kb/_row_audit.py _load_receipts, step 3). The row makes the saved record match the ruling.
-- Dry run before the apply (expected: no row with field discipline; the overlay holds unified_title alone):
--   select course_id, field, value, reviewer_email, reviewed_at from public.kb_curation where course_id = 'KINE M1152';
-- Privacy (Rule 10 a3): one common course's discipline; no student or staff detail. The Courses List's existing write.
-- ROLLBACK: kb/migrations/2026-12-16_s819_kine_m1152_keep_backfill_rollback.sql
-- RECEIPT: kb/migrations/2026-12-16_s819_kine_m1152_keep_backfill_receipt.json

insert into public.kb_curation (course_id, field, value, reviewer_email, reviewed_at) values
  ('KINE M1152', 'discipline', 'Kinesiology', 'keep-backfill-s819@bot', '2026-11-09T14:57:00Z')
on conflict (course_id, field) do nothing;
