-- Rolls back 2026-12-26_s879_students_per_credential_daily.sql. The nights saved so far cannot be counted again, so they are kept under another
-- name, closed to every reader but the jobs; remove that copy by hand once nobody needs it.
drop function if exists public.save_map_credential_students_daily();
drop policy if exists map_credential_students_daily_read on public.map_credential_students_daily;
revoke all on public.map_credential_students_daily from public, anon, authenticated;
alter table public.map_credential_students_daily rename to map_credential_students_daily_kept;
