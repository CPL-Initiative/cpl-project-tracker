-- Rollback for kb/migrations/2026-12-19_s841n_programs_list_read_indexes.sql (S841n, 2026-12-19).
-- Drops the two indexes the migration added. No row is touched; the two reads go back to the plans they had.
drop index if exists public.program_requirement_records_checked;
drop index if exists public.coci_college_programs_active_key;
