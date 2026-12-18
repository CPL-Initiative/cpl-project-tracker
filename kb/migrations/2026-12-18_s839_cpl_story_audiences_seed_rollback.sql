-- Rollback for kb/migrations/2026-12-18_s839_cpl_story_audiences_seed.sql (S839). Removes only the eight seed rows
-- (added_by 'cpl-stories-s839@bot'); an audience a person added from the tab carries that person's added_by and stays.
-- Run as the service role (delete is revoked from the API roles). Undo of this rollback: rerun the seed (ON CONFLICT
-- DO NOTHING).
delete from public.cpl_story_audiences where added_by = 'cpl-stories-s839@bot';
