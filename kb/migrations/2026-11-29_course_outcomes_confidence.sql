-- course_outcomes.confidence and .flags: the no-gate reads' 0-100 bar and their flags (S755, 2026-11-29).
--
-- Sam, 2026-11-28 (cpl_memory r-slo-gates-to-bars-restart-nightly-sam-2026-11-28): no hard gates on an outline read;
-- every outline is kept with a confidence 0-100 and flags. kb/_laccd_elumen_read.py files them on each row (95 the
-- COCI control number joins an active-program course, 90 the code and title, 70 the code alone, 30 no_code_match;
-- flags such as missing_slos, missing_objectives, title_differs); kb/_course_outcomes_load.py posts them. A row from
-- any other read carries neither, and both stay null: no reader filters on them, so nothing changes for the loaded
-- rows. The load function is unchanged but for reading the two keys.
--
-- Governance: unchanged. The table stays public record (course outlines of record, no student detail), dismissed in
-- kb/governance_surface_map.json with that reason; the one writer is still course_outcomes_load() on the service role.
--
-- Apply: point kb/migrations/.apply here (supabase-migrate.yml):
--   file=kb/migrations/2026-11-29_course_outcomes_confidence.sql
--   name=s755_course_outcomes_confidence
-- Apply it before the first LACCD load, or the load's confidence and flags are dropped (the old function ignores
-- the keys; the rows still load).
-- Rollback: kb/migrations/2026-11-29_course_outcomes_confidence_rollback.sql (restores the 2026-11-05 function and
-- drops the two columns; every row stays).

alter table public.course_outcomes
  add column if not exists confidence smallint,
  add column if not exists flags text[];

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'course_outcomes_confidence_check') then
    alter table public.course_outcomes add constraint course_outcomes_confidence_check
      check (confidence is null or confidence between 0 and 100);
  end if;
end $$;

comment on column public.course_outcomes.confidence is
  'A no-gate read''s 0-100 match confidence (Sam, 2026-11-28); null for reads filed before it.';
comment on column public.course_outcomes.flags is
  'A no-gate read''s flags (no_code_match, missing_slos, missing_objectives, title_differs, ...); null before it.';

create or replace function public.course_outcomes_load(p_run text, p_rows jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  r     jsonb;
  new_id bigint;
  ins   jsonb := '[]'::jsonb;
  kept  int := 0;
begin
  if coalesce(auth.role(), '') <> 'service_role' then
    raise exception 'course_outcomes_load: the service role only';
  end if;
  if p_run is null or p_run !~ '^[0-9]{6,}$' then
    raise exception 'course_outcomes_load: a numeric run id is required';
  end if;
  for r in select * from jsonb_array_elements(coalesce(p_rows, '[]'::jsonb)) loop
    if not exists (select 1 from public.program_source_registry where college = r->>'college') then
      raise exception 'course_outcomes_load: % is not a registry college', r->>'college';
    end if;
    if coalesce(r->>'read_run', '') !~ '^[0-9]{6,}$' then
      raise exception 'course_outcomes_load: % at % carries no numeric read run',
        r->>'course_code', r->>'college';
    end if;
    insert into public.course_outcomes (
      college, course_code, course_title, heading, lead, outcomes, maps_to, shape, fingerprint,
      source_url, source_kind, source_system, read_run, kind, confidence, flags)
    values (
      r->>'college', r->>'course_code', r->>'course_title', r->>'heading', r->>'lead',
      r->'outcomes', case when jsonb_typeof(r->'maps_to') = 'array' then r->'maps_to' end,
      r->>'shape', r->>'fingerprint',
      r->>'source_url', coalesce(r->>'source_kind', 'course_outline'), r->>'source_system',
      (r->>'read_run')::bigint, coalesce(r->>'kind', 'slo'),
      case when jsonb_typeof(r->'confidence') = 'number' then (r->>'confidence')::smallint end,
      case when jsonb_typeof(r->'flags') = 'array'
           then array(select jsonb_array_elements_text(r->'flags')) end)
    on conflict (college, course_code, source_url, kind, fingerprint) do nothing
    returning id into new_id;
    if found then
      ins := ins || jsonb_build_object('id', new_id, 'college', r->>'college', 'course_code', r->>'course_code',
                                       'kind', coalesce(r->>'kind', 'slo'));
    else
      kept := kept + 1;
    end if;
  end loop;
  return jsonb_build_object('run', p_run, 'inserted', jsonb_array_length(ins), 'kept', kept,
                            'inserted_keys', ins);
end
$$;

revoke all on function public.course_outcomes_load(text, jsonb) from public, anon, authenticated;
grant execute on function public.course_outcomes_load(text, jsonb) to service_role;
