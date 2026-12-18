-- Rollback for kb/migrations/2026-12-18_s839_cpl_stories_org_audience.sql (S839). Drops the two columns, their checks
-- and the audience list. Before running it on rows that hold a choice, copy them out to a receipt:
--   select json_agg(json_build_object('story_key', story_key, 'organization', organization, 'audiences', audiences)
--          order by story_key)
--   from public.cpl_stories where organization <> 'CPL Initiative' or cardinality(audiences) > 0;
--   select json_agg(a order by sort) from public.cpl_story_audiences a;
-- cpl_stories_history keeps each prior row whole. The tab hides both fields again once the columns are gone.
alter table public.cpl_stories drop constraint if exists cpl_stories_organization_shape;
alter table public.cpl_stories drop constraint if exists cpl_stories_audiences_shape;
alter table public.cpl_stories drop column if exists organization;
alter table public.cpl_stories drop column if exists audiences;
drop table if exists public.cpl_story_audiences;
