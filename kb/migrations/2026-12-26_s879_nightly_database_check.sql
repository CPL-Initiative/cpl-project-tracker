-- 2026-12-26 (S879): the database's permissions are checked every night.
--
-- WHY. Sam, 2026-12-26: "if the security and privacy vulnerabilities can be mended now or soon, perhaps that's the way to go". The permissions
-- were matched to their row rules today; this keeps them that way, so a later table, view or function that opens wider than it should turns a
-- nightly run red the next morning.
-- WHAT. (1) database_check_reviewed: the functions, stored views and file stores that are open on purpose, as reviewed today. database_check_accept() fills it
-- from the database itself, so no name stands in this public file. (2) database_check(): eight counts, each 0 when all is well. It reads catalogs and
-- dates, and never a person's row.
-- WHO. The service role alone, for the nightly job (.github/workflows/database-check.yml, scripts/database_check.py) and for a session.
-- NOTHING HERE CHANGES A PERMISSION OR A ROW THAT EXISTS TODAY.
-- ROLLBACK: kb/migrations/2026-12-26_s879_nightly_database_check_rollback.sql

create table public.database_check_reviewed (
  kind        text not null check (kind in ('open_function', 'stored_view', 'file_store')),
  name        text not null,
  reviewed_at timestamptz not null default now(),
  note        text,
  primary key (kind, name)
);
comment on table public.database_check_reviewed is
  'What is open on purpose: functions visitors or signed-in accounts may run with the owner''s rights, stored views they may read (these carry no row rules), and public file stores. database_check() counts anything open that is not here. Written by a migration or a session with a reviewed reason.';
alter table public.database_check_reviewed enable row level security;
revoke all on table public.database_check_reviewed from public, anon, authenticated;
grant select, insert, update, delete on table public.database_check_reviewed to service_role;

-- What is open now joins the list, with the reason. A migration that opens something on purpose ends with this call; nothing else fills the list.
create or replace function public.database_check_accept(why text) returns integer
language sql volatile security definer set search_path = '' as $$
  with people as (select oid from pg_catalog.pg_roles where rolname in ('anon', 'authenticated')),
  open_now (kind, name) as (
    -- a function is named by its argument types, never by regprocedure, whose text changes with the search path
    select 'open_function', p.proname || '(' || coalesce((select string_agg(y.typname, ', ' order by a.n) from unnest(p.proargtypes::oid[]) with ordinality a (o, n) join pg_catalog.pg_type y on y.oid = a.o), '') || ')'
      from pg_catalog.pg_proc p
     where p.pronamespace = 'public'::regnamespace and p.prosecdef and exists (select 1 from people r where pg_catalog.has_function_privilege(r.oid, p.oid, 'EXECUTE'))
    union all
    select 'stored_view', c.relname::text from pg_catalog.pg_class c
     where c.relnamespace = 'public'::regnamespace and c.relkind = 'm' and exists (select 1 from people r where pg_catalog.has_table_privilege(r.oid, c.oid, 'SELECT'))
    union all
    select 'file_store', b.id from storage.buckets b where b.public),
  added as (insert into public.database_check_reviewed (kind, name, note) select kind, name, why from open_now on conflict do nothing returning 1)
  select count(*)::integer from added
$$;
revoke all on function public.database_check_accept(text) from public, anon, authenticated;
grant execute on function public.database_check_accept(text) to service_role;

create or replace function public.database_check() returns jsonb
language sql stable security definer set search_path = '' as $$
  with people as (select oid, rolname from pg_catalog.pg_roles where rolname in ('anon', 'authenticated')),
  things as (select c.oid, c.relname::text as name, c.relkind, c.relrowsecurity, coalesce(array_to_string(c.reloptions, ','), '') as opts
               from pg_catalog.pg_class c where c.relnamespace = 'public'::regnamespace and c.relkind in ('r', 'p', 'v', 'm')),
  writes (word, letter) as (values ('INSERT', 'a'), ('UPDATE', 'w'), ('DELETE', 'd')),
  open_functions as (
    select p.oid, p.proname || '(' || coalesce((select string_agg(y.typname, ', ' order by a.n) from unnest(p.proargtypes::oid[]) with ordinality a (o, n) join pg_catalog.pg_type y on y.oid = a.o), '') || ')' as name, coalesce(array_to_string(p.proconfig, ','), '') as config
      from pg_catalog.pg_proc p
     where p.pronamespace = 'public'::regnamespace and p.prosecdef
       and exists (select 1 from people r where pg_catalog.has_function_privilege(r.oid, p.oid, 'EXECUTE')))
  select pg_catalog.jsonb_build_object(
    'write_grants_without_rule', (
      select count(*) from things t cross join people r cross join writes w
       where t.relkind in ('r', 'p') and pg_catalog.has_table_privilege(r.oid, t.oid, w.word)
         and (not t.relrowsecurity or not exists (
               select 1 from pg_catalog.pg_policy p
                where p.polrelid = t.oid and p.polcmd::text in (w.letter, '*') and (0 = any (p.polroles) or r.oid = any (p.polroles))))),
    'tables_without_row_rules', (select count(*) from things t where t.relkind in ('r', 'p') and not t.relrowsecurity),
    'views_with_owner_rights', (
      select count(*) from things t
       where t.relkind = 'v' and t.opts !~* 'security_invoker=(true|on|1)'
         and exists (select 1 from people r where pg_catalog.has_table_privilege(r.oid, t.oid, 'SELECT, INSERT, UPDATE, DELETE'))),
    'stored_views_not_reviewed', (
      select count(*) from things t
       where t.relkind = 'm' and exists (select 1 from people r where pg_catalog.has_table_privilege(r.oid, t.oid, 'SELECT'))
         and not exists (select 1 from public.database_check_reviewed k where k.kind = 'stored_view' and k.name = t.name)),
    'open_functions_not_reviewed', (
      select count(*) from open_functions f
       where not exists (select 1 from public.database_check_reviewed k where k.kind = 'open_function' and k.name = f.name)),
    'open_functions_without_fixed_path', (select count(*) from open_functions f where f.config !~ 'search_path'),
    'public_file_stores_not_reviewed', (
      select count(*) from storage.buckets b
       where b.public and not exists (select 1 from public.database_check_reviewed k where k.kind = 'file_store' and k.name = b.id)),
    'loads_without_a_saved_count', (
      -- the night of the latest load, dated in Pacific time as save_map_credential_students_daily() dates it
      select case when max(l.loaded_at) is null then 0
                  when exists (select 1 from public.map_credential_students_daily d where d.load_date = (max(l.loaded_at) at time zone 'America/Los_Angeles')::date) then 0
                  else 1 end
        from public.map_data_loads l where l.table_name = 'map_custom_report_promote'),
    'checked_at', pg_catalog.now())
$$;
revoke all on function public.database_check() from public, anon, authenticated;
grant execute on function public.database_check() to service_role;
comment on function public.database_check() is
  'Eight counts of permissions and saves that should each be 0 (S879). Read every night by .github/workflows/database-check.yml.';

select public.database_check_accept('open when the check began, 2026-12-26');
