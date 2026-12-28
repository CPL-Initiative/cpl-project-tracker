-- The Team & RACI matrix reads by the Team Directory's rule (S880). item_raci answers a signed-in reviewer or the team phrase, the rule team_members has
-- (tm_select, 2026-11-05_security_step2_phrase_lockout_orphans_team_members.sql). Every other reader's page shows the matrix by name from item_raci_names.
-- A rule decides, and no grant moves: the team phrase arrives as a request header under the page's own key, so the role alone does not tell the two apart.
-- ORDER. Last of three: 2026-12-28_s880_matrix_names_view.sql, then the pages that ask for the view, live on Pages, then this file. It stops when the view is
-- not there. The pages went first, by hours: a window opened before they changed asks the table alone and shows an empty matrix until it is reloaded, so an
-- editor reloads before a save. The matrix was last edited on 2026-10-15, and the file goes in overnight, ahead of the team's day.
-- The rule for saves (ir_write) and every row stay as they are. It may run twice.
-- Rollback: 2026-12-28_s880_matrix_read_rule_rollback.sql
do $$
begin
  if to_regclass('public.item_raci_names') is null or not has_table_privilege('anon', 'public.item_raci_names', 'SELECT') then
    raise exception 'run 2026-12-28_s880_matrix_names_view.sql first: nothing is applied';
  end if;
end $$;

drop policy if exists ir_select on public.item_raci;
create policy ir_select on public.item_raci for select to anon, authenticated
  using (public.is_allowed_reviewer() or public.team_pass_ok());

-- Read back before anything is kept: the read rule is the Team Directory's, word for word and for the same roles, no other rule on the table lets a
-- row be read more widely, and the row rules are on.
do $$
declare want record;
begin
  select roles, qual into strict want from pg_policies where schemaname = 'public' and tablename = 'team_members' and policyname = 'tm_select';
  if not exists (select 1 from pg_policies p where p.schemaname = 'public' and p.tablename = 'item_raci' and p.policyname = 'ir_select'
                  and p.permissive = 'PERMISSIVE' and p.roles = want.roles and p.qual = want.qual)
     or exists (select 1 from pg_policies p where p.schemaname = 'public' and p.tablename = 'item_raci' and p.cmd in ('SELECT', 'ALL')
                  and p.qual is distinct from want.qual)
     or not (select relrowsecurity from pg_class where oid = 'public.item_raci'::regclass) then
    raise exception 'item_raci does not read by the Team Directory''s rule: nothing is applied';
  end if;
end $$;
