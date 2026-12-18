-- Rollback for kb/migrations/2026-12-18_s839_cpl_stories_crops.sql (S839). Drops the column and its checks. Before
-- running it on rows that hold a crop, copy them out:
--   select json_agg(json_build_object('story_key', story_key, 'crops', crops))
--   from public.cpl_stories where crops <> '{}'::jsonb;
-- saved to a receipt. cpl_stories_history keeps each prior row whole. The tab hides its crop controls once the column
-- is gone, and every view draws today's framing again.
alter table public.cpl_stories drop constraint if exists cpl_stories_crops_no_email;
alter table public.cpl_stories drop constraint if exists cpl_stories_crops_object;
alter table public.cpl_stories drop column if exists crops;
