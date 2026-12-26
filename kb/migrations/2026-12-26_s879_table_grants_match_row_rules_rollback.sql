-- ROLLBACK of kb/migrations/2026-12-26_s879_table_grants_match_row_rules.sql (S879): gives back every grant it removed, from the list it kept.
do $$
declare r record;
begin
  for r in select table_name, role_name, privilege from public.table_grants_backup_m20261226 where privilege in ('INSERT', 'UPDATE', 'DELETE') loop
    execute format('grant %s on public.%I to %I', r.privilege, r.table_name, r.role_name);
  end loop;
end $$;
alter default privileges for role postgres in schema public grant insert, update, delete, maintain on tables to anon, authenticated;
