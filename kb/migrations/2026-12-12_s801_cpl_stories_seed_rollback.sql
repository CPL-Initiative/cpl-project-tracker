-- Rollback for kb/migrations/2026-12-12_s801_cpl_stories_seed.sql (S801). Removes the seed cohort's rows that no
-- person has changed since: a save in the tab sets updated_by to the person (or "team phrase"), so those rows stay,
-- and their history keeps the seeded values. Run as the service role (delete is revoked from the API roles).
-- Undo of this rollback: rerun the seed (ON CONFLICT DO NOTHING).
delete from public.cpl_stories where updated_by = 'cpl-stories-s801@bot';
