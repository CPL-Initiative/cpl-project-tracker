-- Commons views retirement plan, step P0.2a (#5140, section 3a, COBIx's answer). S845, 2026-12-19.
--
-- cr_reference_decisions had no DDL in the repo. This file commits it as read live today and tightens its writes to
-- kb_curation's rules, so the one writer (commons_save.js, #5144) and the table agree:
--   * INSERT and UPDATE: signed-in allowed reviewers only, and updated_by must be the signed-in email.
--     Before: is_allowed_reviewer() OR team_pass_ok(), for any role, with updated_by unbound (a team-phrase
--     session could save under any name).
--   * DELETE: a new crd_delete policy, own rows only. Before: no delete policy, so a take-back deleted nothing.
--   * SELECT: unchanged (is_allowed_reviewer() OR team_pass_ok()). The daily build and the legacy tab read it.
--   * anon loses INSERT, UPDATE and DELETE on the table. service_role (COBIx, the daily build, migrations) keeps all.
--
-- Read live before (2026-12-19): 1,932 rows; no row by a page save. The 92 rows by a person-shaped name are
-- "sam@cobix" (COBIx filing Sam's saves, service role); no updated_by is "(team)"; the rest are @bot cohorts.
-- So no live writer loses a path. RLS was already on; the key is the primary key on group_key.
-- Rollback: 2026-12-19_s845_cr_reference_decisions_ddl_rls_rollback.sql (the policies and grants as read before).

create table if not exists public.cr_reference_decisions (
  group_key  text primary key,
  decision   text not null default 'confirmed',
  canonical  text,
  members    jsonb not null default '[]'::jsonb,
  excluded   jsonb not null default '[]'::jsonb,
  note       text,
  updated_by text,
  updated_at timestamptz not null default now()
);
alter table public.cr_reference_decisions enable row level security;

drop policy if exists crd_insert on public.cr_reference_decisions;
drop policy if exists crd_update on public.cr_reference_decisions;
drop policy if exists crd_delete on public.cr_reference_decisions;

create policy crd_insert on public.cr_reference_decisions for insert to authenticated
  with check (public.is_allowed_reviewer() and lower(updated_by) = lower(auth.jwt() ->> 'email'));

create policy crd_update on public.cr_reference_decisions for update to authenticated
  using (public.is_allowed_reviewer())
  with check (public.is_allowed_reviewer() and lower(updated_by) = lower(auth.jwt() ->> 'email'));

create policy crd_delete on public.cr_reference_decisions for delete to authenticated
  using (public.is_allowed_reviewer() and lower(updated_by) = lower(auth.jwt() ->> 'email'));

-- Grants as read live, written out so the file stands alone; anon keeps only SELECT.
grant select, insert, update, delete on public.cr_reference_decisions to authenticated;
grant select, insert, update, delete on public.cr_reference_decisions to service_role;
grant select on public.cr_reference_decisions to anon;
revoke insert, update, delete on public.cr_reference_decisions from anon;

-- Done means live: this SELECT runs after the apply and its answer goes on the PR.
select policyname, cmd, array_to_string(roles, ',') as roles, qual, with_check
from pg_policies where schemaname = 'public' and tablename = 'cr_reference_decisions' order by policyname;
