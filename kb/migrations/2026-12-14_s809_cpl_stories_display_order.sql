-- ============================================================================
-- My CPL Stories: the order the stories appear in (the stories manager tab, S809)
-- Session S809, 2026-12-14. Applied through supabase-migrate.yml (kb/migrations/.apply, after merge).
-- Re-runnable. Rollback: kb/migrations/2026-12-14_s809_cpl_stories_display_order_rollback.sql.
--
-- WHAT THIS DOES
--   Sam, 2026-12-14, in session: "on the story manager, add a place i can set the order the stories appear in the
--   various views". One column on public.cpl_stories:
--     display_order  integer, a positive whole number or null: the story's place, 1 first. The manager's Order view
--                    writes it; scripts/stories_sync.py sorts the public story view by it (placed stories first,
--                    lowest first; a story with no place keeps its page order after them), and the Team Library hero,
--                    the funding page hero and the My CPL Story slide show all read that view.
--   Null by default, so adding it rewrites no row and writes none (no declared-rows header).
--
-- HISTORY: cpl_stories_history files the whole prior row as jsonb (to_jsonb(old)), so each move is recorded with no
--   change of its own.
-- STUDENT DATA: a number; it holds no name, email or release form.
-- GOVERNANCE (Rule 10 a3): no new table and no new writer; the gate is the table's existing policies.
-- ============================================================================

alter table public.cpl_stories add column if not exists display_order integer;

alter table public.cpl_stories drop constraint if exists cpl_stories_display_order_positive;
alter table public.cpl_stories add constraint cpl_stories_display_order_positive
  check (display_order is null or display_order > 0);
