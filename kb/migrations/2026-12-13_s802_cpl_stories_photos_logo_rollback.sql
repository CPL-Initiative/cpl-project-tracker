-- Rollback for kb/migrations/2026-12-13_s802_cpl_stories_photos_logo.sql (S802). Drops the two columns and their
-- checks. Before running it on rows that hold additional photos or a logo choice, copy them out:
--   select json_agg(json_build_object('story_key', story_key, 'photos', photos, 'show_logo', show_logo))
--   from public.cpl_stories where photos <> '[]'::jsonb or show_logo;
-- saved to a receipt. The bucket objects the photos name stay; cpl_stories_history keeps each prior row whole.
alter table public.cpl_stories drop constraint if exists cpl_stories_photos_no_email;
alter table public.cpl_stories drop constraint if exists cpl_stories_photos_array;
alter table public.cpl_stories drop column if exists show_logo;
alter table public.cpl_stories drop column if exists photos;
