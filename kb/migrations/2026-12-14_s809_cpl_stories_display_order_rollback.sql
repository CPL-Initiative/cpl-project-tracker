-- Rollback for kb/migrations/2026-12-14_s809_cpl_stories_display_order.sql (S809). Drops the column and its check.
-- Before running it on rows that hold an order, copy it out:
--   select json_agg(json_build_object('story_key', story_key, 'display_order', display_order) order by display_order)
--   from public.cpl_stories where display_order is not null;
-- saved to a receipt. cpl_stories_history keeps each prior row whole. The public pages keep the order the sync last
-- wrote until the next run.
alter table public.cpl_stories drop constraint if exists cpl_stories_display_order_positive;
alter table public.cpl_stories drop column if exists display_order;
