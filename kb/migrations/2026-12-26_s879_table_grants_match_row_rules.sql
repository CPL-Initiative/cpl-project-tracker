-- Table grants match the row-level rules (S879; Sam, 2026-12-26: mend what can be mended now). A second barrier under row-level security, which is on
-- for every table: a write that no rule allows is refused by the grant as well. Nothing the site, a reviewer or a job does today changes: a save that
-- goes through a rule keeps its grant (the team phrase, the request forms, a signed-in reviewer), and every kb/*.py write uses service_role, which is
-- untouched. Same fix as 2026-11-08_student_grain_revoke_writes.sql and 2026-11-09_kb_curation_revoke_writes.sql, for the tables they left.
-- The list is read from the catalog when this runs and kept in a table only the jobs can read, which the undo reads back.
-- Rollback: 2026-12-26_s879_table_grants_match_row_rules_rollback.sql
create table if not exists public.table_grants_backup_m20261226 (
  table_name text not null, role_name text not null, privilege text not null, removed_at timestamptz not null default now(),
  primary key (table_name, role_name, privilege));
alter table public.table_grants_backup_m20261226 enable row level security;
revoke all on public.table_grants_backup_m20261226 from public, anon, authenticated;
grant select, insert on public.table_grants_backup_m20261226 to service_role;

do $$
declare r record; n int := 0;
begin
  for r in
    select c.relname, x.p, g.role
      from pg_class c join pg_namespace s on s.oid = c.relnamespace
      cross join (values ('INSERT'), ('UPDATE'), ('DELETE')) x(p) cross join (values ('anon'), ('authenticated')) g(role)
     where s.nspname = 'public' and c.relkind in ('r', 'p') and c.relrowsecurity and has_table_privilege(g.role, c.oid, x.p)
       and not exists (select 1 from pg_policies q where q.schemaname = 'public' and q.tablename = c.relname
                        and q.cmd in (x.p, 'ALL') and q.roles && array[g.role, 'public']::name[])
     order by 1, 2, 3
  loop
    n := n + 1;
    if n > 460 then raise exception 'more grants to remove than the 460 this change declares: nothing is applied'; end if;
    insert into public.table_grants_backup_m20261226 (table_name, role_name, privilege) values (r.relname, r.role, r.p) on conflict do nothing;
    execute format('revoke %s on public.%I from %I', r.p, r.relname, r.role);
  end loop;
  raise notice 'table grants matched to the row-level rules: %', n;
end $$;

-- And at the source: a new table no longer arrives with write grants for the browser roles. Every table this repo's SQL creates names its own grants
-- already (tests/supabase_table_grants_test.py). SELECT is left as it is; the row-level rules govern it.
alter default privileges for role postgres in schema public revoke insert, update, delete, maintain on tables from anon, authenticated;

-- Read back: the query in the loop above, counted, returns 0.
