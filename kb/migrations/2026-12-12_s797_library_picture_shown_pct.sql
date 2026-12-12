-- ============================================================================
-- Library pictures: a size on the page (`shown_pct`), set from the card
-- Session S797, 2026-12-12. Applied through supabase-migrate.yml (kb/migrations/.apply), from main only, after the PR
-- merges. Re-runnable. Rollback: kb/migrations/2026-12-12_s797_library_picture_shown_pct_rollback.sql.
--
-- WHAT THIS DOES (Sam, 2026-12-12, ask (d) on the New Exhibit Module guide, then "build it" in session S797;
-- cpl_memory d-library-picture-width-column-sam-2026-12-12)
--   A teammate resizes a picture on a draft (drag or the arrow keys, snapping at 25, 50, 75 and 100 percent) and
--   the size is saved. One nullable column holds it: `shown_pct`, the picture's shown size as a percent of the size
--   it shows at by default (its own pixels, capped at a slide's size by PICTURE_CSS in pictures.mjs). Null reads as
--   100. The size lives on the row, never in the page, so a redraft keeps it and the figure markup is unchanged:
--   the draft view and scripts/library_publish.py apply it when they show or publish the page.
--
-- WRITES NO ROWS: one column and its check. No declared-rows header. Every existing row reads null (100 percent).
--
-- GOVERNANCE (Rule 10 a3): no new write surface. The update policy and the table-level update grant on this table
--   already let the team phrase or a reviewer sign-in change a picture (cover, crop, leave it out); a size is one
--   more change of the same picture by the same audience. kb/governance_surface_map.json (table:cpl_library_pictures)
--   names the column.
-- PRIVACY: no student or staff data; a number from 25 to 100.
--
-- UNDO: run the rollback file. It drops the column; every picture shows at its default size again.
-- ============================================================================

alter table public.cpl_library_pictures add column if not exists shown_pct integer;

alter table public.cpl_library_pictures drop constraint if exists cpl_library_pictures_shown_pct_check;
alter table public.cpl_library_pictures add constraint cpl_library_pictures_shown_pct_check
  check (shown_pct is null or shown_pct in (25, 50, 75, 100));

comment on column public.cpl_library_pictures.shown_pct is
  'The picture''s size on the page as a percent of its default shown size (25, 50, 75 or 100); null reads as 100. Set from the Library card (S797, 2026-12-12).';
