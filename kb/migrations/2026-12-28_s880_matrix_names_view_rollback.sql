-- Rollback of 2026-12-28_s880_matrix_names_view.sql: the view, its function and the check on each person's entry go, with the nightly check's line for them.
-- ORDER. 2026-12-28_s880_matrix_read_rule_rollback.sql runs before this one. While item_raci answers editors alone, the view is every other reader's matrix,
-- so this file stops. The pages need no change: they ask for the table when the view is not there.
-- No row of item_raci changes.
-- declared-rows: public.database_check_reviewed 1
do $$
begin
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'item_raci' and cmd = 'SELECT' and qual = 'true') then
    raise exception 'run 2026-12-28_s880_matrix_read_rule_rollback.sql first: nothing is applied';
  end if;
end $$;

alter table public.item_raci drop constraint item_raci_people_carry_email;
drop view public.item_raci_names;
drop function public.item_raci_names_rows();
delete from public.database_check_reviewed where kind = 'open_function' and name = 'item_raci_names_rows()';
