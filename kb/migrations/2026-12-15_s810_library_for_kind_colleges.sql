-- 2026-12-15, S810 (SkyGodwit): the Library's Made for list gains "All colleges" (Sam, in session: "the Made for
-- dropdown should have a choice All Colleges and the 'College' choice should be 'A Specific College'"). The database
-- value is `colleges`, and it takes no name; library.js shows it as All colleges and `college` as A specific college.
-- DDL only: it widens cpl_library_for_ck by one value, writes no rows and keeps every other clause as it was
-- (kb/supabase_cpl_library.sql carries the same definition).
-- ROLLBACK: kb/migrations/2026-12-15_s810_library_for_kind_colleges_rollback.sql
alter table public.cpl_library drop constraint if exists cpl_library_for_ck;
alter table public.cpl_library add constraint cpl_library_for_ck check (
  (for_kind is null or for_kind in ('colleges', 'college', 'district', 'agency', 'vendor', 'co', 'community', 'other'))
  and ((for_kind is not distinct from 'other') = (for_category is not null))
  and (for_name is null or for_kind is not null)
  and (for_category is null or (btrim(for_category) <> '' and char_length(for_category) <= 80))
  and (for_name is null or (btrim(for_name) <> '' and char_length(for_name) <= 200)));
