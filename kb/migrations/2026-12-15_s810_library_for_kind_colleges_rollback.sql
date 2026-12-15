-- Rollback of 2026-12-15_s810_library_for_kind_colleges.sql: back to the seven Made for values. It refuses while any
-- record is made for `colleges`, so no person's choice is dropped: re-file those records first.
do $$
begin
  if exists (select 1 from public.cpl_library where for_kind = 'colleges') then
    raise exception 'cpl_library holds records made for all colleges; re-file them before this rollback';
  end if;
end $$;
alter table public.cpl_library drop constraint if exists cpl_library_for_ck;
alter table public.cpl_library add constraint cpl_library_for_ck check (
  (for_kind is null or for_kind in ('college', 'district', 'agency', 'vendor', 'co', 'community', 'other'))
  and ((for_kind is not distinct from 'other') = (for_category is not null))
  and (for_name is null or for_kind is not null)
  and (for_category is null or (btrim(for_category) <> '' and char_length(for_category) <= 80))
  and (for_name is null or (btrim(for_name) <> '' and char_length(for_name) <= 200)));
