-- 2026-12-26 (S879): a daily limit on the rows the public forms add.
--
-- WHY. Three forms take words from anyone: a credential to add, a credential to put first, and a rating of a Sierra answer. Each already checks the
-- length of what it is sent. This keeps one day's rows to many times what people send: no credential form has filled a day yet, and the most
-- ratings in one day are 57.
-- WHAT. One trigger function, rows_in_a_day(), on the three tables. It runs after a new row, counts the last 24 hours, and refuses the row past the
-- limit. The page is answered 429 (too many requests), so it can say to come back tomorrow. A changed rating is not a new row, so it still saves.
-- NOTHING HERE CHANGES A PERMISSION, A FORM'S OWN CHECKS OR A ROW THAT EXISTS TODAY.
-- ROLLBACK: kb/migrations/2026-12-26_s879_form_day_limits_rollback.sql

create function public.rows_in_a_day() returns trigger
language plpgsql
set search_path to ''
as $$
declare
  most integer := tg_argv[0]::integer;
  n integer;
begin
  execute format('select count(*) from (select 1 from %I.%I where created_at > now() - interval ''1 day'' limit %s) d',
                 tg_table_schema, tg_table_name, most + 1) into n;
  if n > most then
    raise exception 'today is full here, so please send it again tomorrow' using errcode = 'PT429';
  end if;
  return null;
end $$;
comment on function public.rows_in_a_day() is
  'Refuses a new row once a table has taken its limit in 24 hours; the limit is the trigger''s argument. For the forms anyone can send.';
revoke all on function public.rows_in_a_day() from public, anon, authenticated;

create trigger rows_in_a_day after insert on public.credential_submissions
  for each row execute function public.rows_in_a_day('200');
create trigger rows_in_a_day after insert on public.credential_priority_requests
  for each row execute function public.rows_in_a_day('500');
create trigger rows_in_a_day after insert on public.sierra_feedback
  for each row execute function public.rows_in_a_day('1000');

select 'form day limits' as migration, count(*) as triggers from pg_trigger where tgname = 'rows_in_a_day' and not tgisinternal;
