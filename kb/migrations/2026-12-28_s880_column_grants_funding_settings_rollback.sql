-- Rollback of 2026-12-28_s880_column_grants_funding_settings.sql: the page's key reads the whole table again, as it did on 2026-12-28.
-- The list is taken back first, so no column grant is left behind. No row changes, and it may run twice.
revoke select on public.cpl_funding_config from anon;
grant select on public.cpl_funding_config to anon;
