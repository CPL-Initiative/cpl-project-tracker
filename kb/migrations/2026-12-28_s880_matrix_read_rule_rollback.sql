-- Rollback of 2026-12-28_s880_matrix_read_rule.sql: item_raci answers a read as it did before. The pages work either way, and no row changes.
drop policy if exists ir_select on public.item_raci;
create policy ir_select on public.item_raci for select using (true);
