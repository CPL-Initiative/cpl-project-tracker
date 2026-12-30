-- Undo of 2026-12-29_s880_program_display_facts_md5.sql: the trigger, its function and the column go. No display changes and no row is written.
-- The display step refuses to run without the column, so first put back kb/_program_requirements_display_apply.py as it stood before S880.
set local lock_timeout = '5s';
drop trigger if exists program_requirement_records_facts_md5 on public.program_requirement_records;
drop function if exists public.program_display_facts_md5();
alter table public.program_requirement_records drop column if exists display_facts_md5;
