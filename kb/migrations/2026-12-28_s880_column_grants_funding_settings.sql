-- The funding settings row: column grants match what the pages read (S880). The funding page asks cpl_funding_config for config and updated_at, and
-- the college briefing asks for config, each for one id. Here the page's key is granted those columns by name, as eight other tables have since
-- 2026-12-27_s880_column_grants_match_page_reads.sql. Read live on 2026-12-28.
-- Unchanged: the row itself, the row-level rules, every write grant, and whole-table SELECT for authenticated and service_role. A curator's save and the
-- reviewed edits (kb/_funding_config_edit_apply.py) go out under those two.
-- ORDER: any time. No page asks for more than this list; tests/column_grants.test.js reads it and fails when one does.
-- It may run twice: taking the table grant back also clears the role's column grants, and the list is granted again.
-- Rollback: 2026-12-28_s880_column_grants_funding_settings_rollback.sql

revoke select on public.cpl_funding_config from anon;
grant select (id, config, updated_at) on public.cpl_funding_config to anon;

-- Read back before anything is kept: the table still has the columns this file was written against, anon reads the listed ones and no other, and
-- authenticated and service_role still read the whole table.
do $$
declare r record; n_all int; n_anon int;
begin
  for r in select * from (values ('cpl_funding_config', 4, 3)) v(t, n_columns, n_listed)
  loop
    select count(*), count(*) filter (where has_column_privilege('anon', a.attrelid, a.attnum, 'SELECT')) into n_all, n_anon
      from pg_attribute a where a.attrelid = ('public.' || r.t)::regclass and a.attnum > 0 and not a.attisdropped;
    if n_all <> r.n_columns or n_anon <> r.n_listed or has_table_privilege('anon', 'public.' || r.t, 'SELECT') then
      raise exception '% has % columns and anon reads %; this file was written for % and %: nothing is applied', r.t, n_all, n_anon, r.n_columns, r.n_listed;
    end if;
    if not has_table_privilege('authenticated', 'public.' || r.t, 'SELECT') or not has_table_privilege('service_role', 'public.' || r.t, 'SELECT') then
      raise exception '% no longer answers authenticated and service_role whole: nothing is applied', r.t;
    end if;
  end loop;
end $$;
