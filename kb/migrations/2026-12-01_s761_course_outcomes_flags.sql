-- course_outcomes: a batch removed by its flag, with a backup first (S761, PR 1 of COBIx's "stale notes must not hide
-- loaded records" plan, 2026-12-01).
--
-- Sam, 2026-12-01, 12:59 and 1:01 PM PT, relayed by COBIx: for every Commons collection dataset, records we already
-- hold load now with a flag and a 0-100 confidence, so one filter on the flag can remove the batch later ("Load,
-- don't hold"). 1:04 PM: one shared machinery PR first, then one load PR per dataset, each with a receipt and an undo
-- line. This file is that filter:
--   1. a GIN index on course_outcomes.flags, so `flags @> array[...]` reads by the index;
--   2. course_outcomes_flag_backup, the backup a batch delete copies each row into before it deletes it;
--   3. course_outcomes_delete_by_flag(p_flag, p_dry_run default true): the service role only; a dry run by default,
--      returning the ids it would remove; on p_dry_run = false it copies the rows to the backup, deletes them and
--      returns the ids and the undo line. It never removes a row flagged tenant_college_differs or
--      control_number_conflict, even when that row also carries p_flag: those mark a row filed under the wrong college
--      or a control number that disagrees with its course, and they are fixed by moving the row (PR 3), never by a
--      batch delete. Refused rows are listed, by id, in the result.
-- It inserts, updates and deletes no row: the function writes only when someone calls it.
--
-- The flag list (table comment below; bare snake_case, the table is the dataset; COBIx's consolidated list, Dec 1,
-- 2:45 PM PT, row 1): queue_verdict_stale, source_program_page, objectives_from_page_source, not_in_program_records,
-- control_number_conflict, held_by_objectives_reread. The reader's own flags (tenant_college_differs among them) stay
-- as the 2026-11-29 migration named them. A batch delete never removes a row flagged tenant_college_differs or
-- control_number_conflict (kb/loaded_outranks_notes.py MISFILED_FLAGS, which the Commons counts leave out).
--
-- Governance: kb/governance_surface_map.json dismisses rpc:course_outcomes_delete_by_flag and
-- table:course_outcomes_flag_backup with their reasons: the table stays public record (course outlines of record, no
-- student or staff detail), the one new writer is the service role through a reviewed PR's receipt, and no person
-- writes either. Rule 10 (b2): EXECUTE goes to service_role first (checked below with has_function_privilege), then
-- is revoked from public, anon and authenticated.
--
-- Apply: kb/migrations/.apply names this file; supabase-migrate.yml applies it from main after the PR merges, inside
-- the runner's nets (one transaction; the declared count below, 0; no drop, no truncate).
-- Rollback: kb/migrations/2026-12-01_s761_course_outcomes_flags_rollback.sql (drops the function and the index; the
-- backup table stays, because it is the undo source for any batch the function removed).
--
-- declared-rows: public.course_outcomes 0

create index if not exists course_outcomes_flags_gin on public.course_outcomes using gin (flags);

comment on table public.course_outcomes is
  'Course SLOs exactly as printed, by college and course (Sam, Open Asks Sheet 70 card 3). '
  'Written only by course_outcomes_load() on the service role, insert-only; the newest read_run '
  'per college, course and kind is current (kind since S584). Public read. '
  'Removed in batches only by course_outcomes_delete_by_flag(), backup first. '
  'Batch flags (bare snake_case, one filter removes a batch): queue_verdict_stale, source_program_page, '
  'objectives_from_page_source, not_in_program_records, control_number_conflict, held_by_objectives_reread. '
  'A row flagged tenant_college_differs or control_number_conflict is misfiled: never counted as loaded, never '
  'removed by a batch delete (S761, 2026-12-01).';

-- The backup: every column of course_outcomes, then what removed the row (_op, _at, _flag).
create table if not exists public.course_outcomes_flag_backup (like public.course_outcomes);
alter table public.course_outcomes_flag_backup
  add column if not exists _op text,
  add column if not exists _at timestamptz,
  add column if not exists _flag text;
alter table public.course_outcomes_flag_backup enable row level security;
revoke all on public.course_outcomes_flag_backup from public, anon, authenticated;
grant select, insert on public.course_outcomes_flag_backup to service_role;
comment on table public.course_outcomes_flag_backup is
  'Rows course_outcomes_delete_by_flag() removed, copied here first with _op, _at and _flag; the undo source '
  '(S761, 2026-12-01). The service role only.';

create or replace function public.course_outcomes_delete_by_flag(p_flag text, p_dry_run boolean default true)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  protected constant text[] := array['tenant_college_differs', 'control_number_conflict'];
  ids     bigint[];
  refused bigint[];
  n       int;
  stamp   timestamptz := now();
  cols    text;
begin
  if coalesce(auth.role(), '') <> 'service_role' then
    raise exception 'course_outcomes_delete_by_flag: the service role only';
  end if;
  if p_flag is null or p_flag !~ '^[a-z][a-z0-9_]{2,63}$' then
    raise exception 'course_outcomes_delete_by_flag: a bare snake_case flag is required';
  end if;
  if p_flag = any(protected) then
    raise exception 'course_outcomes_delete_by_flag: % marks a misfiled row; it is moved, never removed by a batch', p_flag;
  end if;
  select coalesce(array_agg(id order by id), '{}') into refused
    from public.course_outcomes where flags @> array[p_flag] and flags && protected;
  select coalesce(array_agg(id order by id), '{}') into ids
    from public.course_outcomes where flags @> array[p_flag] and not (flags && protected);
  if coalesce(p_dry_run, true) then
    return jsonb_build_object('flag', p_flag, 'dry_run', true, 'would_delete', cardinality(ids), 'ids', to_jsonb(ids),
                              'refused', cardinality(refused), 'refused_ids', to_jsonb(refused));
  end if;
  insert into public.course_outcomes_flag_backup
    select o.*, 'DELETE', stamp, p_flag from public.course_outcomes o where o.id = any(ids);
  get diagnostics n = row_count;
  if n <> cardinality(ids) then
    raise exception 'course_outcomes_delete_by_flag: the backup copied % of % rows; nothing removed', n, cardinality(ids);
  end if;
  delete from public.course_outcomes where id = any(ids) and not (flags && protected);
  get diagnostics n = row_count;
  if n <> cardinality(ids) then
    raise exception 'course_outcomes_delete_by_flag: % of % rows removed; rolled back', n, cardinality(ids);
  end if;
  select string_agg(quote_ident(column_name), ', ' order by ordinal_position) into cols
    from information_schema.columns where table_schema = 'public' and table_name = 'course_outcomes';
  return jsonb_build_object('flag', p_flag, 'dry_run', false, 'deleted', n, 'ids', to_jsonb(ids),
                            'refused', cardinality(refused), 'refused_ids', to_jsonb(refused), 'at', stamp,
                            'undo', format('insert into public.course_outcomes (%s) overriding system value select %s '
                                           'from public.course_outcomes_flag_backup where _flag = %L and _at = %L '
                                           'on conflict do nothing;', cols, cols, p_flag, stamp));
end
$$;

grant execute on function public.course_outcomes_delete_by_flag(text, boolean) to service_role;
revoke all on function public.course_outcomes_delete_by_flag(text, boolean) from public, anon, authenticated;

-- Rule 10 (b2), checked in the same transaction: service_role holds EXECUTE, and no Data API role but it does.
do $$
begin
  if not has_function_privilege('service_role', 'public.course_outcomes_delete_by_flag(text, boolean)', 'execute') then
    raise exception 'course_outcomes_delete_by_flag: service_role holds no EXECUTE';
  end if;
  if has_function_privilege('anon', 'public.course_outcomes_delete_by_flag(text, boolean)', 'execute')
     or has_function_privilege('authenticated', 'public.course_outcomes_delete_by_flag(text, boolean)', 'execute') then
    raise exception 'course_outcomes_delete_by_flag: anon or authenticated still holds EXECUTE';
  end if;
end $$;
