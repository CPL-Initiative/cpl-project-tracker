-- Undo of 2026-12-26_s879_form_day_limits.sql: the three triggers and their function go. No row and no permission changes.
drop trigger if exists rows_in_a_day on public.credential_submissions;
drop trigger if exists rows_in_a_day on public.credential_priority_requests;
drop trigger if exists rows_in_a_day on public.sierra_feedback;
drop function if exists public.rows_in_a_day();
