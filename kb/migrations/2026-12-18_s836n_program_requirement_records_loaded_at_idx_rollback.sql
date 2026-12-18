-- Rollback for kb/migrations/2026-12-18_s836n_program_requirement_records_loaded_at_idx.sql (S836n, 2026-12-18).
-- Drops the one index the migration added. No row is touched; the day-window counts go back to a sequential scan.
drop index if exists public.program_requirement_records_loaded_at;
