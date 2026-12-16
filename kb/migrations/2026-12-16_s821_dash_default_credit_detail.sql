-- ============================================================================
-- The dash tables' source: the default military credit itself, by title (College Activity table, S821)
-- Session S821, 2026-12-16. Applied through supabase-migrate.yml (kb/migrations/.apply, after merge).
-- Re-runnable. Rollback: kb/migrations/2026-12-16_s821_dash_default_credit_detail_rollback.sql.
--
-- WHAT THIS DOES
--   Sam, 2026-12-16, in session: "In the Default military credit column, show MAP's own default credit as course and
--   units, like 'HEAL 100 3u and PE 100 2u', or '6u elective' when there's no course." One column on
--   public.map_dash_student_totals_daily:
--     default_credit_detail  jsonb, an array or null: the default credit most of a college's students carry on their
--                            Default Credit / Credit for Basic Military Service rows in MAP, one entry per row of
--                            that set: {"name": MAP's title for the row or null, "units": number,
--                            "kind": "area" | "course" | "elective"}. kb/_sync_map_dash_reports.py writes it in the
--                            nightly Custom Report load, beside default_spec_units; the daily dashboard run reads it
--                            for the College Activity table's column.
--   Null by default, so adding it rewrites no row and writes none (no declared-rows header). Rows already loaded keep
--   null; the column fills from the next nightly load on.
--
-- STUDENT DATA: none. The value is a college's setup (titles and units), the most common set across its students;
--   it holds no student key, name or count.
-- GOVERNANCE (Rule 10 a3): no new table and no new writer; the nightly sync already writes this table and its
--   reviewer-only read policy is unchanged.
-- ============================================================================

alter table public.map_dash_student_totals_daily add column if not exists default_credit_detail jsonb;

alter table public.map_dash_student_totals_daily drop constraint if exists map_dash_student_totals_daily_detail_is_array;
alter table public.map_dash_student_totals_daily add constraint map_dash_student_totals_daily_detail_is_array
  check (default_credit_detail is null or jsonb_typeof(default_credit_detail) = 'array');

comment on column public.map_dash_student_totals_daily.default_credit_detail is
  'The default military credit a college has set up in MAP, by title: the set of Default Credit / Credit for Basic Military Service rows most of its students carry, [{name, units, kind}]. name is MAP''s own title for the row, or null where MAP holds none. Written by kb/_sync_map_dash_reports.py; null where no default is set up or the row predates 2026-12-16.';
