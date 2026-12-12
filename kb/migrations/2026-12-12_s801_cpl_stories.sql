-- ============================================================================
-- My CPL Stories: the team's story records (the stories manager tab, S801)
-- Session S801 SkyHeron, 2026-12-12. Applied through supabase-migrate.yml (kb/migrations/.apply, after merge).
-- Re-runnable. Rollback: kb/migrations/2026-12-12_s801_cpl_stories_rollback.sql.
--
-- WHAT THIS DOES
--   Sam, 2026-12-12, in session: "I want to create the manager board as fully functional ... but gray out the pii
--   collecting fields so we can't store data there yet (full name, email)", then "add it as a cobi view accessible
--   from the side menu to team phrase on majic link only". One row per My CPL Story: the student's first name and
--   last initial as published, college, path, units, the stories (short, long, full), the quote, the credential
--   fields, the 1-5 feature rating (team only; r-story-feature-rating-numbers-team-only-sam-2026-12-12), status,
--   the permission flags, and the photo with its framing. Owner Sam; Kristen uses it most
--   (r-my-cpl-stories-mock-owner-sam-user-kristen-2026-12-12).
--
-- STUDENT DATA HELD OUT (r-story-permission-page-held-pii-team-library-sam-2026-12-12):
--   No column holds a full or legal name, an email, a phone number or a signed release form; the tab shows those
--   fields grayed. display_name must read as published ("Brody", "Matthew M.", "Santiago V., Jr."): a full surname is
--   refused (a Jr., Sr., II, III or IV suffix is set aside first). No text
--   field may hold an email address. Adding any of them later is a new migration, after Sam's decision.
--
-- GATE: read, add and change under the team phrase or a reviewer sign-in (team_pass_ok() or is_allowed_reviewer()),
--   the same audience as cpl_library. No anon read. No delete policy; delete and truncate revoked. Retire with
--   status 'Hidden'. Every change files the prior row in cpl_stories_history (Rule 10 a2).
--
-- PHOTOS: an uploaded photo is an object under stories/ in the private cpl-library bucket (its policies already
--   take the team phrase or a reviewer sign-in); photo_url holds a public picture already on the MAP website.
--
-- GOVERNANCE (Rule 10 a3): kb/governance_surface_map.json dismisses the two tables with the reason.
-- PRIVACY (adr-student-detail-aggregate-disclosure-control): one story per consenting student, as published on the
--   MAP website or the College CPL Success Stories deck; no counts, no records from MAP, no student detail beyond
--   what the student's own published story says.
-- ============================================================================

create table if not exists public.cpl_stories (
  id                 uuid primary key default gen_random_uuid(),
  story_key          text not null unique check (story_key ~ '^[a-z0-9][a-z0-9-]{0,59}$'),
  display_name       text not null check (char_length(display_name) between 1 and 40
                                         and regexp_replace(display_name, ',?\s(Jr|Sr|II|III|IV)\.?$', '')
                                             !~ '\s[[:alpha:]''-]{2,}\.?$'),
  college            text not null default '' check (char_length(college) <= 120),
  path               text not null default '' check (char_length(path) <= 200),
  units              text check (units is null or units ~ '^[0-9]{1,3}(\.[0-9]{1,2})?$'),
  units_label        text not null default '' check (char_length(units_label) <= 80),
  units_note         text not null default '' check (char_length(units_note) <= 300),
  headline           text not null default '' check (char_length(headline) <= 200),
  short_story        text not null default '' check (char_length(short_story) <= 400),
  story              text not null default '' check (char_length(story) <= 1200),
  full_story         text not null default '' check (char_length(full_story) <= 2400),
  quote              text not null default '' check (char_length(quote) <= 600),
  agency             text not null default '' check (char_length(agency) <= 160),
  issuer             text not null default '' check (char_length(issuer) <= 160),
  transfer           text not null default '' check (char_length(transfer) <= 160),
  include_credential boolean not null default false,
  rating             smallint check (rating between 1 and 5),
  status             text not null default 'Draft'
                     check (status in ('Published', 'Draft', 'Needs a look', 'Waiting on permission', 'Hidden')),
  status_why         text not null default '' check (char_length(status_why) <= 300),
  look               text[] not null default '{}',
  consent            text not null default 'Not recorded'
                     check (consent in ('Not recorded', 'Asked', 'Given', 'Declined', 'Withdrawn')),
  consent_date       date,
  release            jsonb not null default '{"name": false, "photo": false, "story": false, "video": false}'::jsonb
                     check (jsonb_typeof(release) = 'object'),
  release_how        text not null default '' check (char_length(release_how) <= 120),
  photo_path         text check (photo_path is null or photo_path ~ '^stories/[A-Za-z0-9._/-]{1,200}$'),
  photo_url          text check (photo_url is null or photo_url ~ '^https://[A-Za-z0-9.-]+/'),
  original_path      text check (original_path is null or original_path ~ '^stories/[A-Za-z0-9._/-]{1,200}$'),
  frame              jsonb not null default '{}'::jsonb check (jsonb_typeof(frame) = 'object'),
  web                jsonb not null default '{}'::jsonb check (jsonb_typeof(web) = 'object'),
  source             text not null default '' check (char_length(source) <= 300),
  updated_by         text not null default '' check (char_length(updated_by) <= 120),
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now(),
  -- No email address in any text field: the student-data hold, enforced where a person types.
  constraint cpl_stories_no_email check (
    concat_ws(' ', display_name, college, path, units_label, units_note, headline, short_story, story, full_story,
              quote, agency, issuer, transfer, status_why, release_how, source, array_to_string(look, ' '),
              web::text, frame::text) !~* '[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}')
);

create table if not exists public.cpl_stories_history (
  id         bigserial primary key,
  story_id   uuid not null,
  filed_at   timestamptz not null default now(),
  prior      jsonb not null
);
create index if not exists cpl_stories_history_story on public.cpl_stories_history (story_id, filed_at desc);

create or replace function public.cpl_stories_touch() returns trigger
  language plpgsql set search_path = public as
$$ begin new.updated_at := now(); return new; end $$;

create or replace function public.cpl_stories_file_history() returns trigger
  language plpgsql security definer set search_path = public as
$$ begin insert into public.cpl_stories_history (story_id, prior) values (old.id, to_jsonb(old)); return new; end $$;

-- Trigger functions only (Rule 10 b2: PUBLIC holds EXECUTE from creation, and anon is granted by name).
revoke execute on function public.cpl_stories_touch() from public, anon, authenticated;
revoke execute on function public.cpl_stories_file_history() from public, anon, authenticated;

drop trigger if exists cpl_stories_touch_trg on public.cpl_stories;
create trigger cpl_stories_touch_trg before update on public.cpl_stories
  for each row execute function public.cpl_stories_touch();
drop trigger if exists cpl_stories_history_trg on public.cpl_stories;
create trigger cpl_stories_history_trg after update on public.cpl_stories
  for each row execute function public.cpl_stories_file_history();

-- RLS: the team phrase or a reviewer sign-in, as cpl_library.
alter table public.cpl_stories         enable row level security;
alter table public.cpl_stories_history enable row level security;

drop policy if exists cpl_stories_read on public.cpl_stories;
create policy cpl_stories_read on public.cpl_stories for select
  using (public.team_pass_ok() or public.is_allowed_reviewer());
drop policy if exists cpl_stories_insert on public.cpl_stories;
create policy cpl_stories_insert on public.cpl_stories for insert
  with check (public.team_pass_ok() or public.is_allowed_reviewer());
drop policy if exists cpl_stories_update on public.cpl_stories;
create policy cpl_stories_update on public.cpl_stories for update
  using (public.team_pass_ok() or public.is_allowed_reviewer())
  with check (public.team_pass_ok() or public.is_allowed_reviewer());
drop policy if exists cpl_stories_history_read on public.cpl_stories_history;
create policy cpl_stories_history_read on public.cpl_stories_history for select
  using (public.team_pass_ok() or public.is_allowed_reviewer());

-- Data API grants, stated here (tests/supabase_table_grants_test.py).
grant select, insert, update on public.cpl_stories to anon, authenticated;
grant select, insert, update, delete on public.cpl_stories to service_role;
grant select on public.cpl_stories_history to anon, authenticated;
grant select, insert on public.cpl_stories_history to service_role;
grant usage, select on sequence public.cpl_stories_history_id_seq to service_role;
revoke delete on public.cpl_stories from anon, authenticated;
revoke insert, update, delete on public.cpl_stories_history from anon, authenticated;
revoke usage, select on sequence public.cpl_stories_history_id_seq from anon, authenticated;
revoke truncate, references, trigger on public.cpl_stories from anon, authenticated;
revoke truncate, references, trigger on public.cpl_stories_history from anon, authenticated;
