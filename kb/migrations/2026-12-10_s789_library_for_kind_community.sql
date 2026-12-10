-- 2026-12-10, S789 (SkyKestrel): the Library's Made for list gains "Student/Community" (Sam, in session: "on the library
-- revise, can you add an audience choice 'Student/Community'"). The database value is `community`; library.js and
-- library/public_library.js show it as Student/Community (plural: Students and community). Its name is optional.
-- DDL only: it widens cpl_library_for_ck by one value, writes no rows and keeps every other clause as it was
-- (kb/supabase_cpl_library.sql carries the same definition).
-- ROLLBACK: kb/migrations/2026-12-10_s789_library_for_kind_community_rollback.sql
alter table public.cpl_library drop constraint if exists cpl_library_for_ck;
alter table public.cpl_library add constraint cpl_library_for_ck check (
  (for_kind is null or for_kind in ('college', 'district', 'agency', 'vendor', 'co', 'community', 'other'))
  and ((for_kind is not distinct from 'other') = (for_category is not null))
  and (for_name is null or for_kind is not null)
  and (for_category is null or (btrim(for_category) <> '' and char_length(for_category) <= 80))
  and (for_name is null or (btrim(for_name) <> '' and char_length(for_name) <= 200)));
