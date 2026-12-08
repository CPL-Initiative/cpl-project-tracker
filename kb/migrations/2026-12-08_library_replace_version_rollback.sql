-- Rollback of kb/migrations/2026-12-08_library_replace_version.sql (Library part B; SkyWombat S782, 2026-12-08).
--
-- Drops the four functions it created. It writes no rows. Version entries and history rows a replace or restore already
-- wrote stay: each one is a record of a change a person made, and cpl_library_history holds every row as it was before,
-- so a record goes back to an earlier link from its history row.
-- Re-runnable.
drop function if exists public.cpl_library_restore_version(uuid, text, integer, text);
drop function if exists public.cpl_library_restore_version(uuid, integer, text);
drop function if exists public.cpl_library_replace_version(uuid, text, text, text, text, text, text);
drop function if exists public.cpl_library_version_now(public.cpl_library);
drop function if exists public.cpl_library_home_for_url(text);

select json_build_object(
  'replace', to_regprocedure('public.cpl_library_replace_version(uuid, text, text, text, text, text, text)') is not null,
  'restore', to_regprocedure('public.cpl_library_restore_version(uuid, text, integer, text)') is not null) as library_replace;
