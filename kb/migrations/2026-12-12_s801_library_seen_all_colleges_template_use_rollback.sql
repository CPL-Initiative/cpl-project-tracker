-- Rollback of 2026-12-12_s801_library_seen_all_colleges_template_use.sql.
-- Record what it changes first, if it is wanted back:
--   select id, slug, seen_by, template_use from public.cpl_library where seen_by = 'all_colleges' or template_use is not null;
-- A row reading all_colleges goes back to colleges (the nearest older value) so the three-value check holds again; the
-- history trigger files each row as it was before, in cpl_library_history. Then template_use is dropped.
update public.cpl_library set seen_by = 'colleges', updated_by = 'library-s801-rollback@bot' where seen_by = 'all_colleges';
alter table public.cpl_library drop constraint if exists cpl_library_seen_ck;
alter table public.cpl_library add constraint cpl_library_seen_ck
  check (seen_by is null or seen_by in ('team', 'colleges', 'public'));
alter table public.cpl_library drop constraint if exists cpl_library_template_use_ck;
alter table public.cpl_library drop column if exists template_use;
