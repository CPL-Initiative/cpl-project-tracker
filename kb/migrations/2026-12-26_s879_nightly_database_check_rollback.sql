-- Undo of 2026-12-26_s879_nightly_database_check.sql: the check and its reviewed list go; no permission or row that stood before it changes.
drop function if exists public.database_check();
drop function if exists public.database_check_accept(text);
drop table if exists public.database_check_reviewed;
