-- ROLLBACK of kb/migrations/2026-12-27_s880_column_grants_match_page_reads.sql (S880): anon reads the eight tables whole again, as it did on
-- 2026-12-27 before it. Taking the grant back first clears the column list, so the tables end exactly as they were. It may run twice.
revoke select on public.chatbox_credentials, public.cobi_nav, public.factsheet_overrides, public.item_raci, public.item_updates,
  public.program_requirement_records, public.program_source_registry, public.project_lifecycle from anon;
grant select on public.chatbox_credentials, public.cobi_nav, public.factsheet_overrides, public.item_raci, public.item_updates,
  public.program_requirement_records, public.program_source_registry, public.project_lifecycle to anon;
