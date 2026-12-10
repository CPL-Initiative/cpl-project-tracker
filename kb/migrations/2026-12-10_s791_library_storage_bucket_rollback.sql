-- Rollback of kb/migrations/2026-12-10_s791_library_storage_bucket.sql (the Library's private bucket, S791).
--
-- It closes the bucket at once and keeps every file. A Library file is person-entered data, so this file writes no
-- row: it drops the three policies, which leaves the bucket answering the service role alone, and puts the home check
-- back. It refuses while any record has home `library`, so no record is left pointing at a value the check no longer
-- holds: re-file those records first.
--
-- The bucket itself stays. Supabase refuses a direct delete from its storage tables; to remove it, read the files out
-- with the service key, then empty and delete it through the Storage API (POST /storage/v1/bucket/cpl-library/empty,
-- then DELETE /storage/v1/bucket/cpl-library) on a person's word.

do $$
begin
  if exists (select 1 from public.cpl_library where home = 'library') then
    raise exception 'cpl_library holds records filed in the cpl-library bucket; re-file them before this rollback';
  end if;
end $$;

drop policy if exists "cpl library read" on storage.objects;
drop policy if exists "cpl library add" on storage.objects;
drop policy if exists "cpl library change" on storage.objects;

alter table public.cpl_library drop constraint if exists cpl_library_home_ck;
alter table public.cpl_library add constraint cpl_library_home_ck
  check (home in ('drive', 'public_repo', 'vault', 'web', 'not_filed'));
