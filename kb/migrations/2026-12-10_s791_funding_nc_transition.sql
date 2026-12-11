-- ============================================================================
-- Implementation Funding, Priority 2 (noncredit): transition-support commitments
-- Session S791 SkyWren, 2026-12-10. Issue #4510, PR 2 (database only). Applied through supabase-migrate.yml
-- (kb/migrations/.apply, pointed here by #4538, before #4510 PR 1's cpl_type migration; nothing here depends on
-- PR 1). Re-runnable. Rollback: kb/migrations/2026-12-10_s791_funding_nc_transition_rollback.sql.
--
-- WHAT THIS DOES
--   Sam approved COBIx's plan on 2026-12-10 at 6:36 AM PT ("good on all!") and the go-ahead at 9:19 AM PT. A
--   college reports a completed noncredit-to-credit CPL transition-support commitment from the public funding page,
--   with no college login, as it attests its Noncredit CPL Lead (cpl_funding_nc_attestation). One row per
--   commitment, of four kinds:
--     course            (A) a noncredit CPL course: control number, title, exploration and/or documentation,
--                           curriculum approval date, optional MAP exhibit ID;
--     counseling_course (B) a college and career exploration counseling course: the same fields;
--     role              (C) a designated noncredit counselor or transition staff member, by role and position
--                           title only (never a person's name), designation date, develops and/or facilitates;
--     other             (D) up to 300 characters, counted by the builder only after a reviewer confirms.
--   No fiscal year: a commitment counts across the funding period, Dec 1, 2026 to June 30, 2028 (Sam), which
--   public.cpl_funding_nc_transition_window() holds in one place and a check constraint enforces.
--   ATTEST-FIRST, as the participation opt-in and the Lead attestation: a college's row stands at once
--   ('self_attested'); a signed-in funding reviewer (is_funding_reviewer()) confirms, rejects, changes or removes.
--
-- GOVERNANCE (Rule 10 a3): folded into DR-09, the implementation funding decision (kb/governance_register.json;
--   kb/governance_surface_map.json maps the table, the view and the RPC to it). The CO decides; a college attests.
--
-- PRIVACY (adr-student-detail-aggregate-disclosure-control, adr-funding-priority-metrics-privacy):
--   No student data is collected: no student count, no student record. The C kind takes a role and a position
--   title, never a staff name.
--     * Readable by anon and authenticated (column grants): id, college, kind, status, requested_at, reviewed_at.
--     * Published through cpl_funding_nc_transition_pub: college, kind and status alone, removed rows left out.
--     * Never readable outside the review RPC (a signed-in funding reviewer or the team phrase): the attestor's name, title and email, the course control number
--       and title, the exhibit ID, the role and position title, the D text, the dates, the reviewer and the note.
--   Every privilege is revoked first (Supabase's default privileges grant anon and authenticated everything on a
--   new public table and view), then granted back column by column. anon can WRITE a commitment it cannot read
--   back (the form posts with Prefer: return=minimal).
-- ============================================================================

-- 1. the funding period, in one place ----------------------------------------------------------------------------
create or replace function public.cpl_funding_nc_transition_window()
returns daterange language sql immutable set search_path = ''
as $$ select daterange(date '2026-12-01', date '2028-06-30', '[]') $$;
-- The check constraint calls it as the writer, so the API roles keep EXECUTE; it returns two constants.
revoke all on function public.cpl_funding_nc_transition_window() from public, anon, authenticated;
grant execute on function public.cpl_funding_nc_transition_window() to anon, authenticated, service_role;

-- 2. the table ---------------------------------------------------------------------------------------------------
create table if not exists public.cpl_funding_nc_transition (
  id                     uuid primary key default gen_random_uuid(),
  college                text not null,
  kind                   text not null,
  status                 text not null default 'self_attested',
  source                 text not null default 'self',
  control_number         text,          -- A, B: the course's COCI control number
  course_title           text,          -- A, B
  includes_exploration   boolean,       -- A, B
  includes_documentation boolean,       -- A, B
  commitment_date        date,          -- A, B: curriculum approval date; C: designation date; D: optional
  exhibit_id             text,          -- A, B: optional MAP exhibit ID
  role                   text,          -- C only: the role, never a person
  position_title         text,          -- C only, at most 80 characters
  role_develops          boolean,       -- C: develops CPL petitions and requests
  role_facilitates       boolean,       -- C: facilitates them
  detail                 text,          -- D only, at most 300 characters
  attestor_name          text,
  attestor_title         text,
  attestor_title_text    text,          -- the attestor's own title when the list's 'Other' is picked
  attestor_email         text,
  requested_at           timestamptz not null default now(),
  reviewed_at            timestamptz,
  reviewed_by            text,
  review_note            text
);
alter table public.cpl_funding_nc_transition enable row level security;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'cnt_kind_chk') then
    alter table public.cpl_funding_nc_transition add constraint cnt_kind_chk
      check (kind in ('course', 'counseling_course', 'role', 'other'));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'cnt_status_chk') then
    alter table public.cpl_funding_nc_transition add constraint cnt_status_chk
      check (status in ('self_attested', 'confirmed', 'rejected', 'removed'));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'cnt_source_chk') then
    alter table public.cpl_funding_nc_transition add constraint cnt_source_chk
      check (source in ('self', 'reviewer'));
  end if;
  -- Dates inside the funding period (Sam: Dec 1, 2026 to June 30, 2028).
  if not exists (select 1 from pg_constraint where conname = 'cnt_window_chk') then
    alter table public.cpl_funding_nc_transition add constraint cnt_window_chk
      check (commitment_date is null or commitment_date <@ public.cpl_funding_nc_transition_window());
  end if;
  if not exists (select 1 from pg_constraint where conname = 'cnt_len_chk') then
    alter table public.cpl_funding_nc_transition add constraint cnt_len_chk check (
      char_length(college) between 1 and 120
      and (control_number      is null or char_length(control_number)      <= 40)
      and (course_title        is null or char_length(course_title)        <= 200)
      and (exhibit_id          is null or char_length(exhibit_id)          <= 60)
      and (role                is null or char_length(role)                <= 60)
      and (position_title      is null or char_length(position_title)      <= 80)
      and (detail              is null or char_length(detail)              <= 300)
      and (attestor_name       is null or char_length(attestor_name)       <= 120)
      and (attestor_title      is null or char_length(attestor_title)      <= 60)
      and (attestor_title_text is null or char_length(attestor_title_text) <= 80)
      and (attestor_email      is null or char_length(attestor_email)      <= 160)
      and (reviewed_by         is null or char_length(reviewed_by)         <= 160)
      and (review_note         is null or char_length(review_note)         <= 500)
    );
  end if;
  -- What each kind carries, and nothing of another kind's.
  if not exists (select 1 from pg_constraint where conname = 'cnt_shape_chk') then
    alter table public.cpl_funding_nc_transition add constraint cnt_shape_chk check (
      case kind
        when 'course' then
          control_number is not null and btrim(control_number) <> ''
          and course_title is not null and btrim(course_title) <> ''
          and (coalesce(includes_exploration, false) or coalesce(includes_documentation, false))
          and commitment_date is not null
          and role is null and position_title is null and role_develops is null and role_facilitates is null
          and detail is null
        when 'counseling_course' then
          control_number is not null and btrim(control_number) <> ''
          and course_title is not null and btrim(course_title) <> ''
          and (coalesce(includes_exploration, false) or coalesce(includes_documentation, false))
          and commitment_date is not null
          and role is null and position_title is null and role_develops is null and role_facilitates is null
          and detail is null
        when 'role' then
          role is not null and btrim(role) <> ''
          and position_title is not null and btrim(position_title) <> ''
          and (coalesce(role_develops, false) or coalesce(role_facilitates, false))
          and commitment_date is not null
          and control_number is null and course_title is null and exhibit_id is null
          and includes_exploration is null and includes_documentation is null
          and detail is null
        when 'other' then
          detail is not null and btrim(detail) <> ''
          and control_number is null and course_title is null and exhibit_id is null
          and includes_exploration is null and includes_documentation is null
          and role is null and position_title is null and role_develops is null and role_facilitates is null
        else false
      end
    );
  end if;
end $$;
create index if not exists cnt_college_idx on public.cpl_funding_nc_transition (college);

-- 3. the database stamps the times and the reviewer -------------------------------------------------------------
-- A college cannot back-date its row, and a review carries the signed-in reviewer's address, not a typed one.
create or replace function public.cpl_funding_nc_transition_stamp()
returns trigger language plpgsql set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    new.requested_at := now();
  elsif new.status is distinct from old.status then
    new.reviewed_at := now();
    new.reviewed_by := coalesce(nullif(auth.jwt() ->> 'email', ''), new.reviewed_by);
  end if;
  return new;
end;
$$;
revoke all on function public.cpl_funding_nc_transition_stamp() from public, anon, authenticated;
drop trigger if exists cnt_stamp on public.cpl_funding_nc_transition;
create trigger cnt_stamp before insert or update on public.cpl_funding_nc_transition
  for each row execute function public.cpl_funding_nc_transition_stamp();

-- 4. grants: revoke everything first, then grant back the non-sensitive columns ----------------------------------
revoke all on public.cpl_funding_nc_transition from public, anon, authenticated;
grant select (id, college, kind, status, requested_at, reviewed_at)
  on public.cpl_funding_nc_transition to anon, authenticated;
grant insert on public.cpl_funding_nc_transition to anon, authenticated;
-- A reviewer signs in (authenticated); anon holds no UPDATE or DELETE at all.
grant update, delete on public.cpl_funding_nc_transition to authenticated;
grant all on public.cpl_funding_nc_transition to service_role;

-- 5. policies ----------------------------------------------------------------------------------------------------
drop policy if exists cnt_select on public.cpl_funding_nc_transition;
create policy cnt_select on public.cpl_funding_nc_transition
  for select to anon, authenticated using (true);

-- A college's own commitment: the constrained public insert (the form), as cna_insert_self.
drop policy if exists cnt_insert_self on public.cpl_funding_nc_transition;
create policy cnt_insert_self on public.cpl_funding_nc_transition
  for insert to anon, authenticated
  with check (
    status = 'self_attested' and source = 'self'
    and reviewed_at is null and reviewed_by is null and review_note is null
    and char_length(btrim(college)) between 1 and 120
    and attestor_name is not null and btrim(attestor_name) <> ''
    and attestor_title in ('VPAA', 'VPSS', 'CEO', 'NCDEAN', 'Other')
    and attestor_email is not null
        and attestor_email ~* '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'
    and public.cpl_funding_email_domain_ok(college, attestor_email)
  );

-- The CO: record one on a college's behalf, confirm, reject, change, remove.
drop policy if exists cnt_insert_reviewer on public.cpl_funding_nc_transition;
create policy cnt_insert_reviewer on public.cpl_funding_nc_transition
  for insert to authenticated with check (public.is_funding_reviewer());
drop policy if exists cnt_update on public.cpl_funding_nc_transition;
create policy cnt_update on public.cpl_funding_nc_transition
  for update to authenticated
  using (public.is_funding_reviewer()) with check (public.is_funding_reviewer());
drop policy if exists cnt_delete on public.cpl_funding_nc_transition;
create policy cnt_delete on public.cpl_funding_nc_transition
  for delete to authenticated using (public.is_funding_reviewer());

-- 6. the published view: which kinds each college has on file, and their status ---------------------------------
-- security_invoker: the reader's own column grants apply, so the view can never show a column the table hides.
create or replace view public.cpl_funding_nc_transition_pub
  with (security_invoker = true) as
  select distinct t.college, t.kind, t.status
  from public.cpl_funding_nc_transition t
  where t.status <> 'removed';
revoke all on public.cpl_funding_nc_transition_pub from public, anon, authenticated;
grant select on public.cpl_funding_nc_transition_pub to anon, authenticated, service_role;

-- 7. the CO's read: every field, to a signed-in funding reviewer or the team phrase ----------------------------
-- The gate and the grants are cpl_funding_nc_attestation_review()'s (Sam, S791, 2026-12-10: "phrase whould open it
-- too"): is_funding_reviewer() or team_pass_ok(). The phrase reaches it through the anon key, so anon holds EXECUTE
-- and the body answers everyone else with zero rows. The table's column grants do not widen.
drop function if exists public.cpl_funding_nc_transition_review();
create or replace function public.cpl_funding_nc_transition_review()
returns table (
  id uuid, college text, kind text, status text, source text,
  control_number text, course_title text, includes_exploration boolean, includes_documentation boolean,
  commitment_date date, exhibit_id text, role text, position_title text,
  role_develops boolean, role_facilitates boolean, detail text,
  attestor_name text, attestor_title text, attestor_title_text text, attestor_email text,
  requested_at timestamptz, reviewed_at timestamptz, reviewed_by text, review_note text)
language plpgsql stable security definer set search_path = ''
as $$
begin
  -- Anyone else gets zero rows, never a name, an email or a course detail.
  if not (public.is_funding_reviewer() or public.team_pass_ok()) then
    return;
  end if;
  return query
    select t.id, t.college, t.kind, t.status, t.source,
           t.control_number, t.course_title, t.includes_exploration, t.includes_documentation,
           t.commitment_date, t.exhibit_id, t.role, t.position_title,
           t.role_develops, t.role_facilitates, t.detail,
           t.attestor_name, t.attestor_title, t.attestor_title_text, t.attestor_email,
           t.requested_at, t.reviewed_at, t.reviewed_by, t.review_note
    from public.cpl_funding_nc_transition t
    order by (t.status = 'self_attested') desc, t.requested_at desc;
end;
$$;
revoke all on function public.cpl_funding_nc_transition_review() from public, anon, authenticated;
grant execute on function public.cpl_funding_nc_transition_review() to anon, authenticated, service_role;
