-- Rollback of kb/migrations/2026-12-10_s792_funding_nc_transition_pin_requested_at.sql (S792, #4510 PR 3).
--
-- Restores the stamp function as kb/migrations/2026-12-10_s791_funding_nc_transition.sql wrote it: requested_at is
-- stamped on INSERT only. DDL only; no row changes. The trigger cnt_stamp keeps calling the function by name.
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
