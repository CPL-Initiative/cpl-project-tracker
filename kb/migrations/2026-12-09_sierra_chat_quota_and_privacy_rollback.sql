-- Undo of 2026-12-09_sierra_chat_quota_and_privacy.sql (#4439). Writes no rows. Re-runnable.
-- Redacted rows stay redacted: the removed text is gone by design.
-- The edge function fails OPEN when chat_quota_take is missing, so the function keeps answering after this runs.
-- public.chat_quota is kept: it holds only salted per-day digests and counts, and the migration runner refuses to drop
-- a table that existed before the file (the safety nets in scripts/supabase_migrate.py). To remove it as well, run
-- `drop table if exists public.chat_quota;` by hand under a reviewed plan.
drop trigger if exists chat_interactions_redact on public.chat_interactions;
drop trigger if exists sierra_feedback_redact on public.sierra_feedback;
drop function if exists public.chat_interactions_redact();
drop function if exists public.sierra_feedback_redact();
drop function if exists public.sierra_redact_pii(text);
drop function if exists public.chat_quota_take(date, text, integer, integer);
drop index if exists public.chat_interactions_created_at_idx;
