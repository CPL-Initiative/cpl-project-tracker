-- ============================================================================
-- My CPL Stories: additional photos and the college logo choice (the stories manager tab, S802)
-- Session S802, 2026-12-13. Applied through supabase-migrate.yml (kb/migrations/.apply, after merge).
-- Re-runnable. Rollback: kb/migrations/2026-12-13_s802_cpl_stories_photos_logo_rollback.sql.
--
-- WHAT THIS DOES
--   Sam, 2026-12-13, in session: "upload all the photos from the ppt the same as if I dropped them in as additional
--   photos" and "Add a checkbox to add or not the smallish college logo to the story below the text of the story".
--   Two columns on public.cpl_stories:
--     photos     jsonb array of {path, source, added}: every picture on file for the story (an upload, or one taken
--                from the story deck as the deck stores it). Each path is an object under stories/ in the private
--                cpl-library bucket, whose policies already take the team phrase or a reviewer sign-in. Removing one
--                from a story takes it off this array only; the stored object stays.
--     show_logo  boolean: draw the college's logo (stories/logos/<college-slug>.<ext>, same bucket) below the story.
--   Both have constant defaults, so adding them rewrites no row and writes none (no declared-rows header).
--
-- HISTORY: cpl_stories_history files the whole prior row as jsonb (to_jsonb(old)), so it carries both columns with
--   no change of its own.
-- STUDENT DATA: neither column holds a name, an email or a release form; the photos array is held to the no-email rule
--   by its own check (the table's cpl_stories_no_email check names its text columns, frame and web).
-- GOVERNANCE (Rule 10 a3): no new table and no new writer; the gate is the table's existing policies.
-- ============================================================================

alter table public.cpl_stories add column if not exists photos jsonb not null default '[]'::jsonb;
alter table public.cpl_stories add column if not exists show_logo boolean not null default false;

alter table public.cpl_stories drop constraint if exists cpl_stories_photos_array;
alter table public.cpl_stories add constraint cpl_stories_photos_array check (jsonb_typeof(photos) = 'array');
alter table public.cpl_stories drop constraint if exists cpl_stories_photos_no_email;
alter table public.cpl_stories add constraint cpl_stories_photos_no_email
  check (photos::text !~* '[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}');
