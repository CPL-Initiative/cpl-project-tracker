-- ============================================================================
-- My CPL Stories: a crop for each view (S839, 2026-12-18)
-- Session S839, 2026-12-18. Applied through supabase-migrate.yml (kb/migrations/.apply, after merge).
-- Re-runnable. Rollback: kb/migrations/2026-12-18_s839_cpl_stories_crops_rollback.sql.
--
-- WHAT THIS DOES
--   Sam, 2026-12-18 (r-stories-per-view-crop-sam-2026-12-18): one position and size for the photo did not work in
--   every view ("another way would be for me to be able to position the pic in each preview"), then "yes, that's the
--   solution. one suggested change. could we just use a tradition crop method for each view?"
--   One column on public.cpl_stories:
--     crops   jsonb object keyed by view: hero_desktop, hero_phone, story_desktop, story_phone, fact_card,
--             website_card. Each value is {x, y, w, h}, fractions of the original photo (0 to 1), the rectangle that
--             view shows. A view with no key keeps today's framing (the frame column), so nothing public changes
--             until a person crops that view.
--   A constant default, so adding it rewrites no row and writes none (no declared-rows header).
--
-- HISTORY: cpl_stories_history files the whole prior row as jsonb (to_jsonb(old)), so it carries the column with no
--   change of its own.
-- STUDENT DATA: numbers only; the no-email check below holds it to the table's rule.
-- GOVERNANCE (Rule 10 a3): no new table and no new writer; the gate is the table's existing policies. Nothing is
--   dropped: frame keeps the focus point, the signature and today's framing.
-- ============================================================================

alter table public.cpl_stories add column if not exists crops jsonb not null default '{}'::jsonb;

alter table public.cpl_stories drop constraint if exists cpl_stories_crops_object;
alter table public.cpl_stories add constraint cpl_stories_crops_object check (jsonb_typeof(crops) = 'object');
alter table public.cpl_stories drop constraint if exists cpl_stories_crops_no_email;
alter table public.cpl_stories add constraint cpl_stories_crops_no_email
  check (crops::text !~* '[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}');
