-- Rollback for kb/migrations/2026-12-17_s824_college_star_doors.sql: the function only, no rows.
drop function if exists public.map_college_star_doors();
