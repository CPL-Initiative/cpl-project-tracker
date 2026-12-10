-- Rollback of kb/migrations/2026-12-10_s791_funding_nc_transition.sql (S791, #4510 PR 2).
--
-- Closes the surface and keeps every row a college entered: the view, the review RPC, the policies and the stamp
-- trigger go, and the API roles lose every privilege on the table, so nothing outside service_role reads or writes
-- it. The table, its constraints, its rows and the window function stay (the runner refuses a dropped table, and a
-- delete of college-entered data needs its own receipt). Running the forward file again restores the surface.
drop view if exists public.cpl_funding_nc_transition_pub;
drop function if exists public.cpl_funding_nc_transition_review();

drop policy if exists cnt_select on public.cpl_funding_nc_transition;
drop policy if exists cnt_insert_self on public.cpl_funding_nc_transition;
drop policy if exists cnt_insert_reviewer on public.cpl_funding_nc_transition;
drop policy if exists cnt_update on public.cpl_funding_nc_transition;
drop policy if exists cnt_delete on public.cpl_funding_nc_transition;

drop trigger if exists cnt_stamp on public.cpl_funding_nc_transition;
drop function if exists public.cpl_funding_nc_transition_stamp();

revoke all on public.cpl_funding_nc_transition from public, anon, authenticated;
grant all on public.cpl_funding_nc_transition to service_role;
