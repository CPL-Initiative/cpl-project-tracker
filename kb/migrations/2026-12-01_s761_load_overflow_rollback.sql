-- Rollback of 2026-12-01_s761_load_overflow.sql: drops the holding table, and only while it holds no rows.
-- declared-rows: public.load_overflow 0
--
-- Not for kb/migrations/.apply: the runner refuses any DROP TABLE of a table that existed before the file, so this
-- runs through the connector. A held row is a row some load could not take; promote or export it first, never drop
-- it with the table.

do $$
begin
  if exists (select 1 from public.load_overflow) then
    raise exception 'load_overflow holds rows: promote or export them before dropping the table';
  end if;
end $$;

drop table if exists public.load_overflow;
