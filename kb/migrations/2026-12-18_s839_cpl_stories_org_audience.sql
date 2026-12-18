-- ============================================================================
-- My CPL Stories: each story's organization and audiences, and the audience list Sam grows (S839, items F and G)
-- Session S839 SkyShearwater, 2026-12-18. Applied through supabase-migrate.yml (kb/migrations/.apply, after merge).
-- Re-runnable. Rollback: kb/migrations/2026-12-18_s839_cpl_stories_org_audience_rollback.sql.
--
-- WHAT THIS DOES
--   Sam's testing of the stories manager, relayed by COBIx on #5045 (2026-12-18T13:28Z), items F and G; Sam, in
--   session the same day: "don't wait on #5045, start Stories F and G now."
--     organization  text, one per story; the list opens on CPL Initiative. The tab offers five (CPL Initiative,
--                   Finance, Communications, Academic Affairs, Chancellor's Office); the column takes any short name,
--                   so a sixth is a code change, not a migration.
--     audiences     text[], the slugs of every audience the story is for (several at once); the Cards gallery shows
--                   one audience at #cpl-stories/cards/<slug>.
--     public.cpl_story_audiences   the audience list, one row per audience, seeded with the eight Sam named. Sam adds
--                   to it from the tab (Add audience), so the list grows without a migration. Insert only from the tab.
--   Adding the two columns with constant defaults rewrites no row (Postgres 11 and later store the default), so the
--   file writes no cpl_stories row and needs no declared-rows header. The eight seed rows go into a table this file
--   creates, which the runner's nets do not count; a re-run inserts nothing (ON CONFLICT DO NOTHING).
--
-- HISTORY: cpl_stories_history files the whole prior row as jsonb (to_jsonb(old)), so each change of organization
--   or audience is recorded with no change of its own. An audience row is never updated or deleted from the tab.
-- STUDENT DATA: a name of an organization and a list of audience names; neither holds a name, email or release form.
-- GATE: cpl_story_audiences is read and added to under the team phrase or a reviewer sign-in, the same audience as
--   cpl_stories (team_pass_ok() or is_allowed_reviewer()); no update or delete policy; no anon read without the phrase.
-- GOVERNANCE (Rule 10 a3): kb/governance_surface_map.json maps table:cpl_story_audiences with its reason.
-- ============================================================================

alter table public.cpl_stories add column if not exists organization text not null default 'CPL Initiative';
alter table public.cpl_stories add column if not exists audiences text[] not null default '{}';

alter table public.cpl_stories drop constraint if exists cpl_stories_organization_shape;
alter table public.cpl_stories add constraint cpl_stories_organization_shape
  check (char_length(organization) between 1 and 80 and organization !~* '[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}');
alter table public.cpl_stories drop constraint if exists cpl_stories_audiences_shape;
alter table public.cpl_stories add constraint cpl_stories_audiences_shape
  check (cardinality(audiences) <= 60
         and array_to_string(audiences, ',') ~ '^([a-z0-9][a-z0-9-]{0,59}(,[a-z0-9][a-z0-9-]{0,59})*)?$');

create table if not exists public.cpl_story_audiences (
  slug      text primary key check (slug ~ '^[a-z0-9][a-z0-9-]{0,59}$'),
  label     text not null unique check (char_length(label) between 1 and 80
                                        and label !~* '[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}'),
  sort      integer not null default 1000,
  added_by  text not null default '' check (char_length(added_by) <= 120),
  added_at  timestamptz not null default now()
);

insert into public.cpl_story_audiences (slug, label, sort, added_by) values
  ('prospective-cpl-students', 'Prospective CPL students', 10, 'cpl-stories-s839@bot'),
  ('current-cpl-students', 'Current CPL students', 20, 'cpl-stories-s839@bot'),
  ('faculty-counselors', 'Faculty and counselors', 30, 'cpl-stories-s839@bot'),
  ('college-administrators', 'College administrators', 40, 'cpl-stories-s839@bot'),
  ('general-public', 'General public', 50, 'cpl-stories-s839@bot'),
  ('adult-ed-noncredit', 'Adult ed / non-credit', 60, 'cpl-stories-s839@bot'),
  ('apprenticeship-journeyworker', 'Apprenticeship and journey worker', 70, 'cpl-stories-s839@bot'),
  ('high-school', 'High school', 80, 'cpl-stories-s839@bot')
on conflict (slug) do nothing;

-- RLS: the team phrase or a reviewer sign-in, as cpl_stories.
alter table public.cpl_story_audiences enable row level security;

drop policy if exists cpl_story_audiences_read on public.cpl_story_audiences;
create policy cpl_story_audiences_read on public.cpl_story_audiences for select
  using (public.team_pass_ok() or public.is_allowed_reviewer());
drop policy if exists cpl_story_audiences_insert on public.cpl_story_audiences;
create policy cpl_story_audiences_insert on public.cpl_story_audiences for insert
  with check (public.team_pass_ok() or public.is_allowed_reviewer());

-- Data API grants, stated here (tests/supabase_table_grants_test.py). No function is created, so Rule 10 b2 has
-- nothing to close.
grant select, insert on public.cpl_story_audiences to anon, authenticated;
grant select, insert, update, delete on public.cpl_story_audiences to service_role;
revoke update, delete on public.cpl_story_audiences from anon, authenticated;
revoke truncate, references, trigger on public.cpl_story_audiences from anon, authenticated;
