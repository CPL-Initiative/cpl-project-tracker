-- Rollback of 2026-12-02_s765_program_webcms_extract_table.sql: drops the table, and only while it holds no rows.
-- declared-rows: public.program_webcms_extract 0
--
-- Not for kb/migrations/.apply: the runner refuses any DROP TABLE of a table that existed before the file, so this
-- runs through the connector. Undo the load first (2026-12-02_s765_mtsac_webcms_pos_load_rollback.sql); nothing else
-- reads or writes this table.

do $$
begin
  if exists (select 1 from public.program_webcms_extract) then
    raise exception 'program_webcms_extract holds rows: undo the loads that filled it before dropping the table';
  end if;
end $$;

drop table if exists public.program_webcms_extract;
