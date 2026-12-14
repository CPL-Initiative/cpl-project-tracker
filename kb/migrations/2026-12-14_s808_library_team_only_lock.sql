-- ============================================================================
-- Library: the team-only lock ("Can it go in the Public Library?")
-- Session S808, 2026-12-14. Applied through supabase-migrate.yml (kb/migrations/.apply), from main only, after the PR
-- merges. Re-runnable. Rollback: kb/migrations/2026-12-14_s808_library_team_only_lock_rollback.sql.
--
-- WHAT THIS DOES (Sam, 2026-12-13, in session, on the Team Library mock; docs/reference/lanes/library.md, the
-- "Team-only lock" bullet: "Can it go in the Public Library?" is required at Start; No hides both publish buttons and
-- the server refuses; a reset to Yes asks to confirm; the record keeps who and when; existing pieces read Yes)
--   cpl_library.public_allowed     the answer. Not null, default true, so every existing piece reads Yes.
--   cpl_library.public_allowed_by  who gave the answer, and
--   cpl_library.public_allowed_at  when: both stamped by the trigger below on an insert and whenever the answer
--                                  changes, and held at their old values on any other update, so no writer sets them
--                                  by hand. Null on every existing row (never asked).
--   cpl_library_team_only_trg      BEFORE INSERT OR UPDATE, for every writer, the service role included:
--     * refuses a write that lists a piece (public_listed false to true) or asks for the Public Library
--       (publish_target to 'public') while its answer is No. cpl_library_set_public() makes its listing through an
--       UPDATE of public_listed, so this trigger refuses it too, with the words below; the check run
--       (scripts/library_check.py --list) lists with the same UPDATE as the service role and is refused the same way.
--     * refuses a new url at a Library Pages address (cpl-initiative.github.io/cpl-project-tracker/library/...) while
--       the answer is No: both publish buttons put the page there, where anyone with the address can open it, and
--       scripts/library_publish.py --finish moves the record to that url. The publish run itself writes no Pages copy
--       of a team-only piece (team_only() in that script); this is the database's half.
--     * when the answer becomes No on a listed piece, takes it off the Public Library in the same write and sets
--       publish_target 'public' back to 'internal'. Unlisting is the safe direction, so any writer may cause it.
--   cpl_library_team_only_ck       the same rule as a table check: a No row is never listed and never waits to be.
--   Trigger order (name order): cpl_library_guard_public_trg, ..._page_changed_trg, ..._publish_target_trg,
--   ..._team_only_trg, ..._touch_trg, ..._unlist_new_page_trg. The guard trigger sees only the writer's own change, so
--   this trigger's unlisting never trips it; it sets publish_target itself because ..._publish_target_trg fired first.
--
-- WRITES NO ROWS: three columns with defaults (no table rewrite), one function, one trigger, one check. No
-- declared-rows header.
--
-- GOVERNANCE (Rule 10 a3): no new writer and no new write surface. The answer is one more column of cpl_library,
--   written by the same audience under the same RLS (the team phrase or a reviewer sign-in) as every other column the
--   Library tab writes, and the history trigger files every prior row. The change narrows who can list: no route lists
--   a No piece. kb/governance_surface_map.json (table:cpl_library) names the columns.
-- PRIVACY: a yes or no, a teammate's name or email as updated_by already carries, and a time. No student detail.
-- WHO SEES IT: nobody outside the team. The public read cpl_library_public() is unchanged and never returns these
--   columns; a No piece can never reach it, because it can never be listed.
--
-- UNDO: run the rollback file. It refuses while any piece reads No (dropping the lock would let a team-only piece be
-- published); set those back to Yes on purpose first. It then drops the trigger, function, check and columns.
-- ============================================================================

alter table public.cpl_library
  add column if not exists public_allowed    boolean not null default true,
  add column if not exists public_allowed_by text,
  add column if not exists public_allowed_at timestamptz;

alter table public.cpl_library drop constraint if exists cpl_library_public_allowed_by_ck;
alter table public.cpl_library add constraint cpl_library_public_allowed_by_ck
  check (coalesce(char_length(public_allowed_by), 0) <= 120);

-- A No piece is never listed and never waits to be (publish_target 'public').
alter table public.cpl_library drop constraint if exists cpl_library_team_only_ck;
alter table public.cpl_library add constraint cpl_library_team_only_ck
  check (public_allowed or (not public_listed and publish_target is distinct from 'public'));

create or replace function public.cpl_library_team_only() returns trigger
  language plpgsql set search_path = public as $$
declare
  v_who text := left(coalesce(nullif(btrim(new.updated_by), ''), nullif(btrim(new.added_by), ''), auth.jwt() ->> 'email',
                              case when coalesce(auth.role(), '') = 'service_role' then 'service role'
                                   when public.is_allowed_reviewer() then 'reviewer' else 'team phrase' end), 120);
  v_pages boolean := coalesce(new.url, '') ~* '^https://cpl-initiative\.github\.io/cpl-project-tracker/library/';
begin
  if tg_op = 'INSERT' then
    new.public_allowed_by := v_who;
    new.public_allowed_at := now();
    if not new.public_allowed and (new.public_listed or new.publish_target = 'public' or v_pages) then
      raise exception 'This piece is team-only ("Can it go in the Public Library?" reads No), so it cannot be published';
    end if;
    return new;
  end if;

  if new.public_allowed is distinct from old.public_allowed then
    new.public_allowed_by := v_who;
    new.public_allowed_at := now();
  else
    new.public_allowed_by := old.public_allowed_by;
    new.public_allowed_at := old.public_allowed_at;
  end if;

  if not new.public_allowed then
    if (new.public_listed and not old.public_listed)
       or (new.publish_target = 'public' and old.publish_target is distinct from 'public')
       or (v_pages and new.url is distinct from old.url) then
      raise exception 'This piece is team-only ("Can it go in the Public Library?" reads No), so it cannot be published';
    end if;
    -- The answer became No (or stays No): nothing of it stays listed or waits to list.
    new.public_listed := false;
    if new.publish_target = 'public' then
      new.publish_target := 'internal';
    end if;
  end if;
  return new;
end $$;
revoke execute on function public.cpl_library_team_only() from public, anon, authenticated;

drop trigger if exists cpl_library_team_only_trg on public.cpl_library;
create trigger cpl_library_team_only_trg before insert or update on public.cpl_library
  for each row execute function public.cpl_library_team_only();

select json_build_object('records', count(*), 'public_allowed_yes', count(*) filter (where public_allowed),
                         'public_allowed_no', count(*) filter (where not public_allowed)) as cpl_library
  from public.cpl_library;
