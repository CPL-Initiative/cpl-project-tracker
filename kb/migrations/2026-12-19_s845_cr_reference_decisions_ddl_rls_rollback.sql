-- Rollback of 2026-12-19_s845_cr_reference_decisions_ddl_rls.sql: the write policies and anon's grants as read live
-- from pg_policies and information_schema on 2026-12-19, before the change. The table and SELECT policy are untouched
-- by the forward file, so nothing else is restored.

drop policy if exists crd_insert on public.cr_reference_decisions;
drop policy if exists crd_update on public.cr_reference_decisions;
drop policy if exists crd_delete on public.cr_reference_decisions;

create policy crd_insert on public.cr_reference_decisions for insert to public
  with check (public.is_allowed_reviewer() or public.team_pass_ok());

create policy crd_update on public.cr_reference_decisions for update to public
  using (public.is_allowed_reviewer() or public.team_pass_ok())
  with check (public.is_allowed_reviewer() or public.team_pass_ok());

grant insert, update, delete on public.cr_reference_decisions to anon;
