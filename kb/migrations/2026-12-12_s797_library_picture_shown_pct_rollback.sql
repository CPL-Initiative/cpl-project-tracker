-- Rollback of 2026-12-12_s797_library_picture_shown_pct.sql. Drops the size column: every picture shows at its
-- default size again. Record the sizes first if they are wanted back:
--   select id, library_id, n, shown_pct from public.cpl_library_pictures where shown_pct is not null;
alter table public.cpl_library_pictures drop constraint if exists cpl_library_pictures_shown_pct_check;
alter table public.cpl_library_pictures drop column if exists shown_pct;
