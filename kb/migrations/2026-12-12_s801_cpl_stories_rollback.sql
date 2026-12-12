-- Rollback for kb/migrations/2026-12-12_s801_cpl_stories.sql (S801). Drops the two new tables and their trigger
-- functions. Before running it on a table that holds rows, copy them out: select * from public.cpl_stories and
-- public.cpl_stories_history, saved to a receipt. Nothing else depends on them.
drop table if exists public.cpl_stories_history;
drop table if exists public.cpl_stories;
drop function if exists public.cpl_stories_file_history();
drop function if exists public.cpl_stories_touch();
