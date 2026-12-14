-- Rollback of 2026-12-14_s808_library_team_only_lock.sql. Refuses while any piece reads No: without the lock a
-- team-only piece could be published, so a person sets each one back to Yes on purpose first (the Library tab, or a
-- guarded update with the service key). The history trigger keeps every earlier answer in cpl_library_history.
-- Then it drops the trigger, its function, the two checks and the three columns. Writes no rows.
do $$
declare n integer;
begin
  if exists (select 1 from information_schema.columns
              where table_schema = 'public' and table_name = 'cpl_library' and column_name = 'public_allowed') then
    execute 'select count(*) from public.cpl_library where not public_allowed' into n;
    if n > 0 then
      raise exception 'Rollback refused: % Library piece(s) read No for "Can it go in the Public Library?"; set them to Yes first', n;
    end if;
  end if;
end $$;

drop trigger if exists cpl_library_team_only_trg on public.cpl_library;
drop function if exists public.cpl_library_team_only();
alter table public.cpl_library drop constraint if exists cpl_library_team_only_ck;
alter table public.cpl_library drop constraint if exists cpl_library_public_allowed_by_ck;
alter table public.cpl_library
  drop column if exists public_allowed_at,
  drop column if exists public_allowed_by,
  drop column if exists public_allowed;
