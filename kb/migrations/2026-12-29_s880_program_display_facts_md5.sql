-- 2026-12-29 (S880): a fingerprint of each program's CPL facts, so a display run writes only the programs whose facts changed.
--
-- WHY. A program's display holds its facts and two marks: the build that wrote it and that build's date. On 2026-12-29 a build that added 14
-- programs set out to write 20,411 rows again, because each row's mark was older, and the database stopped answering (run 52635073220).
-- Comparing the facts themselves would open 197 MB of JSON, so the run compares a short value stored beside them.
-- WHAT. One text column, display_facts_md5: the md5 of display without its two marks, as Postgres prints it; null where display is null, and
-- nowhere else once a row is filled. A trigger works it out on every insert and on every update that names display or this column, so no writer
-- can leave it behind, and a value a writer sends is replaced by the right one.
-- NOTHING HERE WRITES A ROW, so no declared-rows line. The column starts empty. The display step (kb/_program_requirements_display_apply.py) fills
-- it on its first run, 50 rows a request with a pause after each, and never opens those facts again.
-- WHO READS IT: the display step, with the service key. No page does, so anon gets no grant on it.
-- LOCK. An empty column and a trigger hold the table for an instant. Behind a long query they would hold every reader too, so the file gives up
-- after five seconds: apply it again.
-- ROLLBACK: kb/migrations/2026-12-29_s880_program_display_facts_md5_rollback.sql
set local lock_timeout = '5s';

alter table public.program_requirement_records add column if not exists display_facts_md5 text;
comment on column public.program_requirement_records.display_facts_md5 is
  'md5 of display without its build and built marks, kept by the trigger program_requirement_records_facts_md5. The display step writes a program only when this differs from the new build''s facts (S880).';

create or replace function public.program_display_facts_md5() returns trigger
language plpgsql
set search_path to ''
as $$
begin
  new.display_facts_md5 := md5((case when jsonb_typeof(new.display) = 'object' then new.display - 'build' - 'built' else new.display end)::text);
  return new;
end $$;
comment on function public.program_display_facts_md5() is
  'Fills display_facts_md5 from display on every write that names either (S880).';
revoke all on function public.program_display_facts_md5() from public, anon, authenticated;

create or replace trigger program_requirement_records_facts_md5
  before insert or update of display, display_facts_md5 on public.program_requirement_records
  for each row execute function public.program_display_facts_md5();

select 'program display facts md5' as migration, count(*) as triggers from pg_trigger
 where tgname = 'program_requirement_records_facts_md5' and not tgisinternal;
