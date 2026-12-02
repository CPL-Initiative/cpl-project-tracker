-- public.load_overflow: the holding table for rows an add-only load could not take (S761, 2026-12-01).
--
-- Sam, 2026-12-01, 3:01 PM PT, relayed by COBIx: "If an INSERT-only load would insert more rows than it declared,
-- the declared rows still load, and the extra rows never touch the live table. They go into a holding table (for
-- example `load_overflow`), flagged with the load ID and the reason, and the receipt lists them. A person or bot
-- reviews them later, and they get promoted into the live table by a normal reviewed load. Nothing is thrown away and
-- nothing waits."
--
-- The one writer is scripts/supabase_migrate.py's add-only trigger, inside a migration that declares
-- `<schema.table> <N> max` in its declared-rows header: each row past N is copied here whole (`row`, as jsonb), with
-- the load's name (kb/migrations/.apply), its version and file, the live table it was bound for, its key (the
-- INSERT's conflict columns), and the reason `over_declared_max`. A row leaves only by a normal reviewed load that
-- inserts it into its live table (and declares its own counts).
--
-- Governance: service role only. RLS on with no policy; every grant revoked from public, anon and authenticated
-- (Rule 10 b2), and the service role granted by name. It holds rows bound for curated reference tables, never student
-- detail; mapped in kb/governance_surface_map.json under table:load_overflow.
--
-- Apply: kb/migrations/.apply names this file in the PR that adds it, so it applies when that PR merges
-- (supabase-migrate.yml):
--   file=kb/migrations/2026-12-01_s761_load_overflow.sql
--   name=s761_load_overflow
-- Until it is applied, an add-only load that stays within its max runs as usual; one that goes past it rolls back
-- whole and names this file.
-- Rollback: kb/migrations/2026-12-01_s761_load_overflow_rollback.sql (drops the empty table; the runner refuses a
-- drop, so it runs through the connector, and only while the table holds no rows).

create table if not exists public.load_overflow (
  id bigserial primary key,
  load_name text not null,
  load_version text not null,
  file text not null,
  target_table text not null,
  key jsonb not null,
  row jsonb not null,
  reason text not null,
  created_at timestamptz not null default now()
);

create index if not exists load_overflow_load_idx on public.load_overflow (load_name, load_version);
create index if not exists load_overflow_target_idx on public.load_overflow (target_table);

comment on table public.load_overflow is
  'Rows an add-only load (declared-rows ... max) carried past its declared max: held here, never in the live table, '
  'until a reviewed load promotes them. Written only by scripts/supabase_migrate.py. Service role only.';

alter table public.load_overflow enable row level security;
revoke all on table public.load_overflow from public, anon, authenticated;
revoke all on sequence public.load_overflow_id_seq from public, anon, authenticated;
grant select, insert, update, delete on table public.load_overflow to service_role;
grant usage, select on sequence public.load_overflow_id_seq to service_role;

do $$
begin
  if not has_table_privilege('service_role', 'public.load_overflow', 'insert')
     or not has_table_privilege('service_role', 'public.load_overflow', 'select') then
    raise exception 'load_overflow: the service role must hold select and insert';
  end if;
  if has_table_privilege('anon', 'public.load_overflow', 'select')
     or has_table_privilege('authenticated', 'public.load_overflow', 'select')
     or has_table_privilege('anon', 'public.load_overflow', 'insert')
     or has_table_privilege('authenticated', 'public.load_overflow', 'insert') then
    raise exception 'load_overflow: anon and authenticated must hold nothing';
  end if;
end $$;
