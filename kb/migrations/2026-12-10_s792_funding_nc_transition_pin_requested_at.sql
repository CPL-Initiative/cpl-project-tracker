-- ============================================================================
-- Implementation Funding, Priority 2 (noncredit): pin requested_at on UPDATE
-- Session S792 SkyFinch, 2026-12-10. Issue #4510, PR 3 (COBIx's carried note on #4536 and #4538). Applied through
-- supabase-migrate.yml from main, after a later PR points kb/migrations/.apply here, as #4538 did for PR 2's file.
-- Re-runnable. Rollback: kb/migrations/2026-12-10_s792_funding_nc_transition_pin_requested_at_rollback.sql.
--
-- WHAT THIS DOES
--   kb/migrations/2026-12-10_s791_funding_nc_transition.sql stamps requested_at on INSERT, so a college cannot
--   back-date its row, but a reviewer's UPDATE could still rewrite it. This keeps the promise for every writer: on
--   UPDATE, requested_at stays what the INSERT stamped. The review stamp (reviewed_at, reviewed_by on a status
--   change) is unchanged. DDL only: one function body; no row is read, written or deleted.
-- ============================================================================

create or replace function public.cpl_funding_nc_transition_stamp()
returns trigger language plpgsql set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    new.requested_at := now();
  else
    new.requested_at := old.requested_at;
    if new.status is distinct from old.status then
      new.reviewed_at := now();
      new.reviewed_by := coalesce(nullif(auth.jwt() ->> 'email', ''), new.reviewed_by);
    end if;
  end if;
  return new;
end;
$$;
revoke all on function public.cpl_funding_nc_transition_stamp() from public, anon, authenticated;
