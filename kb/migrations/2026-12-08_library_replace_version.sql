-- The Library's Replace with a new version (Library part B; SkyWombat S782, 2026-12-08).
--
-- Sam approved the Library mock on Dec 2, 2026, and the Replace engineering rides it (docs/reference/library_mock/
-- library-mock-spec.md, "Replace a document (engineering)", COBIx's Dec 2 note, items 1-9). Item 3: the tab saves a
-- new version through database functions, never a browser read-then-write:
--   cpl_library_replace_version(p_id, p_expected_url, p_url, p_label, p_note, p_by, p_kind)
--   cpl_library_restore_version(p_id, p_expected_url, p_index, p_by)
--
-- What each does:
--   * It runs as the caller (security invoker), so cpl_library's own RLS gates it, and it states the same gate first:
--     the team phrase or a reviewer sign-in (team_pass_ok() or is_allowed_reviewer()); the service role passes.
--   * Replace and Restore refuse a stale p_expected_url with "Someone changed this a moment ago; reload."
--   * The history names the person: a reviewer sign-in's email when there is one, else the typed p_by (team phrase).
--   * It snapshots the record's current state (url, label, file_name, version, poster, date, size, kind) into
--     cpl_library.versions, appended last, with replaced_by, replaced_at and note, and the label it was replaced by.
--     A record with empty versions gets that snapshot as its first entry. Earlier entries are left exactly as they are.
--   * Then it sets url, home (tracker github.io pages read as the public tracker repo, spec item 6), version (the
--     next integer when the record is numbered and the label is not), file_name, kind (only when p_kind names another
--     valid kind) and updated_by.
--     The id and the slug stay. Restore is the same recorded replace, back to entry p_index (0-based), and also brings
--     back that entry's file_name, version and poster.
--   * The existing triggers do the rest unchanged: cpl_library_history_trg files the row as it was, and
--     cpl_library_unlist_new_page_trg takes a listed piece off the Public Library when its url changes (publish_target
--     stays 'public', so the check run checks the new page and lists it again once it passes).
-- The label of the current state reads, in order: the label the last replace gave it, a "Current..." entry filed after
-- the last replace (the publish run's form), the record's version, or "Earlier version".
--
-- Decision rights (Rule 10 a3; kb/governance_surface_map.json dismisses both functions with the reason): the same
-- writers under the same gate as a PATCH of cpl_library's url from Edit, which these replace; no new decision right.
-- Unlisting is the safe direction any writer may already cause. Disclosure: a version entry holds links, labels, a date,
-- a size, a typed name and a note a teammate types; no student detail (adr-student-detail-aggregate-disclosure-control).
--
-- Apply after merge: point kb/migrations/.apply here (supabase-migrate.yml), a separate step:
--   file=kb/migrations/2026-12-08_library_replace_version.sql
--   name=s782_library_replace_version
-- It writes no rows. Re-runnable. Rollback: kb/migrations/2026-12-08_library_replace_version_rollback.sql.

-- The record's home from its link: the same rule as homeForUrl() in library.js.
create or replace function public.cpl_library_home_for_url(p_url text) returns text
  language sql immutable set search_path = public as $$
  select case
    when p_url ~* '^https://[a-z0-9-]+\.sharepoint\.com/' then 'drive'
    when p_url ~* '^https://(drive|docs)\.google\.com/' then 'drive'
    when p_url ~* '^https://(github\.com|raw\.githubusercontent\.com)/CPL-Initiative/cpl-project-tracker/' then 'public_repo'
    when p_url ~* '^https://cpl-initiative\.github\.io/cpl-project-tracker/' then 'public_repo'
    when p_url ~* '^https://github\.com/samueltlee/CPLBrain/' then 'vault'
    else 'web' end
$$;
revoke execute on function public.cpl_library_home_for_url(text) from public, anon, authenticated;
grant execute on function public.cpl_library_home_for_url(text) to anon, authenticated, service_role;

-- The current state as a version entry: what the record names now, and the replace that put it in place, if any.
create or replace function public.cpl_library_version_now(l public.cpl_library) returns jsonb
  language plpgsql stable set search_path = public as $$
declare
  v_last jsonb;
  v_label text;
  v_by text;
  v_change text;
  v_date text;
begin
  -- The latest entry that says what is current: a snapshot (it names the label it was replaced by) or a "Current" entry.
  select e into v_last
    from jsonb_array_elements(coalesce(l.versions, '[]'::jsonb)) with ordinality as x(e, i)
   where e ? 'replaced_at' or coalesce(e ->> 'status', '') ~ '^Current'
   order by i desc limit 1;
  if v_last ? 'replaced_at' then
    v_label := v_last ->> 'new_label';
    v_by := v_last ->> 'replaced_by';
    v_change := v_last ->> 'note';
    v_date := left(v_last ->> 'replaced_at', 10);
  elsif v_last is not null then
    v_label := v_last ->> 'label';
    v_date := coalesce(v_last ->> 'date', left(v_last ->> 'filed_at', 10));
  end if;
  v_label := coalesce(nullif(btrim(v_label), ''),
    case when l.version ~ '^\d+$' then 'Version ' || l.version else nullif(btrim(l.version), '') end, 'Earlier version');
  -- file_name, version and poster stay even when null, so a restore brings back exactly what the record had.
  return jsonb_strip_nulls(jsonb_build_object(
    'label', v_label, 'url', l.url,
    'date', coalesce(v_date, l.made_on::text, left(l.updated_at::text, 10)), 'size', l.extent, 'kind', l.kind,
    'status', 'Replaced', 'by', v_by, 'change', v_change))
    || jsonb_build_object('file_name', l.file_name, 'version', l.version, 'poster', l.poster);
end $$;
revoke execute on function public.cpl_library_version_now(public.cpl_library) from public, anon, authenticated;
grant execute on function public.cpl_library_version_now(public.cpl_library) to anon, authenticated, service_role;

create or replace function public.cpl_library_replace_version(
  p_id uuid, p_expected_url text, p_url text, p_label text,
  p_note text default null, p_by text default null, p_kind text default null)
returns jsonb
  language plpgsql security invoker set search_path = public as $$
declare
  l public.cpl_library;
  v_by text;
  v_label text;
  v_url text := btrim(coalesce(p_url, ''));
  v_snap jsonb;
begin
  if not (public.team_pass_ok() or public.is_allowed_reviewer() or coalesce(auth.role(), '') = 'service_role') then
    raise exception 'Replacing a file needs the team phrase or a reviewer sign-in';
  end if;
  select * into l from public.cpl_library where id = p_id and retired_at is null for update;
  if not found then raise exception 'No current Library piece with id %', p_id; end if;
  if l.url is distinct from nullif(btrim(coalesce(p_expected_url, '')), '') then
    raise exception 'Someone changed this a moment ago; reload.';
  end if;
  if v_url !~ '^https://' or char_length(v_url) > 2000 then
    raise exception 'The link must start with https://.';
  end if;
  if v_url = l.url then raise exception 'That is the link the card opens now.'; end if;
  v_label := left(btrim(coalesce(p_label, '')), 120);
  if v_label = '' then raise exception 'Name this version.'; end if;
  -- A reviewer sign-in names the person from the sign-in itself; the typed name serves the team-phrase path only.
  v_by := left(case when public.is_allowed_reviewer() then coalesce(nullif(btrim(auth.jwt() ->> 'email'), ''), nullif(btrim(p_by), ''))
                    else coalesce(nullif(btrim(p_by), ''), auth.jwt() ->> 'email') end, 120);
  if v_by is null then raise exception 'Add your name, so the history says who replaced it.'; end if;

  v_snap := public.cpl_library_version_now(l) || jsonb_strip_nulls(jsonb_build_object(
    'replaced_by', v_by, 'replaced_at', now(), 'note', nullif(left(btrim(coalesce(p_note, '')), 600), ''),
    'new_label', v_label));
  update public.cpl_library set
    url        = v_url,
    home       = public.cpl_library_home_for_url(v_url),
    -- A numbered record keeps its numbering (scripts/library_publish.py next_version): a label that is not a number
    -- moves version to the next integer, and the snapshot keeps the full label.
    version    = case when l.version ~ '^\d+$' and v_label !~ '^\d+$' then (l.version::numeric + 1)::text
                      else left(nullif(btrim(regexp_replace(v_label, '[^A-Za-z0-9 ._-]+', ' ', 'g')), ''), 40) end,
    file_name  = left(nullif(substring(split_part(split_part(v_url, '#', 1), '?', 1) from '[^/]+$'), ''), 600),
    kind       = case when p_kind in ('deck', 'film', 'document', 'spreadsheet', 'visual') then p_kind else kind end,
    versions   = coalesce(versions, '[]'::jsonb) || jsonb_build_array(v_snap),
    updated_by = v_by
  where id = p_id
  returning * into l;
  return to_jsonb(l);
end $$;
-- anon holds EXECUTE on purpose, as on cpl_library_set_public(): a phrase holder calls it with the anon key and the
-- x-team-pass header, and the gate inside (and cpl_library's RLS, since it runs as the caller) refuses everyone else.
revoke execute on function public.cpl_library_replace_version(uuid, text, text, text, text, text, text) from public, anon, authenticated;
grant execute on function public.cpl_library_replace_version(uuid, text, text, text, text, text, text) to anon, authenticated, service_role;

-- An earlier draft of this file had no p_expected_url; drop that signature so only the guarded one stays.
drop function if exists public.cpl_library_restore_version(uuid, integer, text);
create or replace function public.cpl_library_restore_version(
  p_id uuid, p_expected_url text, p_index integer, p_by text default null)
returns jsonb
  language plpgsql security invoker set search_path = public as $$
declare
  l public.cpl_library;
  e jsonb;
  v_by text;
  v_url text;
  v_label text;
  v_snap jsonb;
begin
  if not (public.team_pass_ok() or public.is_allowed_reviewer() or coalesce(auth.role(), '') = 'service_role') then
    raise exception 'Restoring a version needs the team phrase or a reviewer sign-in';
  end if;
  select * into l from public.cpl_library where id = p_id and retired_at is null for update;
  if not found then raise exception 'No current Library piece with id %', p_id; end if;
  if l.url is distinct from nullif(btrim(coalesce(p_expected_url, '')), '') then
    raise exception 'Someone changed this a moment ago; reload.';
  end if;
  e := case when p_index >= 0 then l.versions -> p_index end;
  v_url := btrim(coalesce(e ->> 'url', ''));
  if e is null or v_url !~ '^https://' then raise exception 'No earlier version with a link at that place in the history.'; end if;
  if v_url = l.url then raise exception 'That version is the one the card opens now.'; end if;
  -- A reviewer sign-in names the person from the sign-in itself; the typed name serves the team-phrase path only.
  v_by := left(case when public.is_allowed_reviewer() then coalesce(nullif(btrim(auth.jwt() ->> 'email'), ''), nullif(btrim(p_by), ''))
                    else coalesce(nullif(btrim(p_by), ''), auth.jwt() ->> 'email') end, 120);
  if v_by is null then raise exception 'Add your name, so the history says who restored it.'; end if;
  v_label := left(coalesce(nullif(btrim(e ->> 'label'), ''), 'Earlier version'), 120);

  v_snap := public.cpl_library_version_now(l) || jsonb_build_object(
    'replaced_by', v_by, 'replaced_at', now(), 'note', left('Restored ' || v_label, 600),
    'new_label', v_label, 'restored_from', p_index);
  update public.cpl_library set
    url        = v_url,
    home       = public.cpl_library_home_for_url(v_url),
    version    = case when e ? 'version' then e ->> 'version'
                      else left(nullif(btrim(regexp_replace(v_label, '[^A-Za-z0-9 ._-]+', ' ', 'g')), ''), 40) end,
    file_name  = case when e ? 'file_name' then e ->> 'file_name'
                      else left(nullif(substring(split_part(split_part(v_url, '#', 1), '?', 1) from '[^/]+$'), ''), 600) end,
    poster     = case when e ? 'poster' then e ->> 'poster' else poster end,
    kind       = case when e ->> 'kind' in ('deck', 'film', 'document', 'spreadsheet', 'visual') then e ->> 'kind' else kind end,
    versions   = coalesce(versions, '[]'::jsonb) || jsonb_build_array(v_snap),
    updated_by = v_by
  where id = p_id
  returning * into l;
  return to_jsonb(l);
end $$;
revoke execute on function public.cpl_library_restore_version(uuid, text, integer, text) from public, anon, authenticated;
grant execute on function public.cpl_library_restore_version(uuid, text, integer, text) to anon, authenticated, service_role;

select json_build_object(
  'replace', to_regprocedure('public.cpl_library_replace_version(uuid, text, text, text, text, text, text)') is not null,
  'restore', to_regprocedure('public.cpl_library_restore_version(uuid, text, integer, text)') is not null) as library_replace;
