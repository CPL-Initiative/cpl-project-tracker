-- The Team & RACI matrix by name (S880). item_raci_names gives each row of the matrix with the names of the people on it, for every reader of the
-- page. An editor who has signed in or entered the team phrase reads item_raci itself, where each person also has an address.
-- WHAT. (1) item_raci_names_rows() makes the rows and the view item_raci_names is what a page asks for. The rows come from a function so the view keeps
--   the reader's own rights, as the nightly check asks of every view (2026-12-26_s879_nightly_database_check.sql); the function joins that check's list.
--   (2) item_raci_people_carry_email: each person on a row of item_raci has an `email` field, blank when there is none, so a record of names alone is
--   refused whichever page or tool saves it. Every row holds to it (read 2026-12-28).
-- ORDER. First of three: this file, then the pages that ask for the view, then 2026-12-28_s880_matrix_read_rule.sql.
-- No row of item_raci changes. The one row written is the nightly check's own.
-- declared-rows: public.database_check_reviewed 1
-- Rollback: 2026-12-28_s880_matrix_names_view_rollback.sql

create function public.item_raci_names_rows()
returns table (item_type text, item_id text, raci jsonb, scope text, updated_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select i.item_type, i.item_id,
         (select jsonb_object_agg(k.role, coalesce((
             select jsonb_agg(jsonb_build_object('name', shown.name) order by p.n)
               from jsonb_path_query(i.raci -> k.role, '$[*]') with ordinality p (person, n)
              -- a name is its words; a word with an @ in it is an address, and an entry with no other word is left out
              cross join lateral (
                select string_agg(t.word, ' ' order by t.n) as name from string_to_table(p.person ->> 'name', ' ') with ordinality t (word, n)
                 where t.word !~ '@' and t.word <> '') shown
              where shown.name is not null), '[]'))
            from unnest(array['R', 'A', 'C', 'I']) k (role)),
         i.scope, i.updated_at
    from public.item_raci i
$$;
revoke all on function public.item_raci_names_rows() from public, anon, authenticated;
grant execute on function public.item_raci_names_rows() to anon, authenticated, service_role;
comment on function public.item_raci_names_rows() is 'The rows of item_raci_names: who is on each row of the Team & RACI matrix, by name (S880).';

create view public.item_raci_names with (security_invoker = true) as
  select item_type, item_id, raci, scope, updated_at from public.item_raci_names_rows();
revoke all on public.item_raci_names from public, anon, authenticated, service_role;
grant select on public.item_raci_names to anon, authenticated, service_role;
comment on view public.item_raci_names is
  'The Team & RACI matrix by name, for every reader (S880). Read only. Edits read and write item_raci, where each person also has an address.';

alter table public.item_raci add constraint item_raci_people_carry_email
  check (not jsonb_path_exists(raci, '$.*[*] ? (!exists (@.email))'));
comment on constraint item_raci_people_carry_email on public.item_raci is
  'Each person has an email field, blank when there is none, so a record of names alone never stands in for the full one (S880).';

select public.database_check_accept('the Team & RACI matrix by name, for every reader (S880)');

-- Read back before anything is kept: three roles read the view and none writes to it, it holds every row with everyone on it, no name in it is an
-- address, and the nightly check's list gained this function and nothing else.
do $$
begin
  if exists (select 1 from unnest(array['anon', 'authenticated', 'service_role']) r (who)
              where not has_table_privilege(r.who, 'public.item_raci_names', 'SELECT')
                 or has_table_privilege(r.who, 'public.item_raci_names', 'INSERT, UPDATE, DELETE, TRUNCATE')
                 or not has_function_privilege(r.who, 'public.item_raci_names_rows()', 'EXECUTE')) then
    raise exception 'item_raci_names is not read only for anon, authenticated and service_role: nothing is applied';
  end if;
  if exists (select 1 from public.item_raci i left join public.item_raci_names v using (item_type, item_id)
              where v.item_id is null or v.raci::text ~ '@'
                 or (select count(*) from jsonb_path_query(v.raci, '$.*[*]')) <> (select count(*) from jsonb_path_query(i.raci, '$.*[*]'))) then
    raise exception 'item_raci_names does not hold every row with everyone on it by name: nothing is applied';
  end if;
  if (select array_agg(name) from public.database_check_reviewed where note = 'the Team & RACI matrix by name, for every reader (S880)')
       is distinct from array['item_raci_names_rows()'] then
    raise exception 'something else was open and unreviewed; review it first: nothing is applied';
  end if;
end $$;
