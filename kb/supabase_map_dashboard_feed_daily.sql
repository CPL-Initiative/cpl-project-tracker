-- map_dashboard_feed_daily — the MAP dashboard feed, one row per college per day.
--
-- Dash source fix 1 of 2 (COBIx relayed, Sam approved, 2026-12-06). The daily
-- run's fetch_dashboard_feed.py reads the public potential-savings API and
-- upserts the day's rows here on (feed_date, college_id): every college row
-- (Sorder 2) under its MAP CollegeID, and the ALL COLLEGES row under
-- college_id 0. The feed's "Count" row (all zeros) stays in the file only.
-- Until this file is applied the step logs "table not there yet" and skips.
--
-- The feed's Workforce population is NonMilitary (non_military_credits,
-- transcribed_non_military_units). The populations overlap: military plus
-- workforce does not equal units.
--
-- Values are as received, never rounded. One column per numeric feed field;
-- the map from feed field to column is NUMERIC_COLUMNS in
-- fetch_dashboard_feed.py, and tests/dashboard_feed_test.py holds the two to
-- one list.
--
-- Access: reviewer-only read, the map_student_credit gate
-- (docs/map_student_credit_reload.md, SQL 6): RLS on, one SELECT policy for
-- authenticated through is_allowed_reviewer(), no write policies. anon gets
-- nothing. The service key writes (the daily run).
--
-- Applied the way the other kb/supabase_*.sql files are, through COBIx; not by
-- the session that wrote it. Re-runnable.

create table if not exists public.map_dashboard_feed_daily (
  feed_date                         date        not null,
  scraped_at                        timestamptz not null,
  college_id                        int         not null,
  college                           text,
  sorder                            smallint,
  savings                           numeric,
  year_impact                       numeric,
  units                             numeric,
  students                          numeric,
  combined                          numeric,
  average_units                     numeric,
  military_credits                  numeric,
  non_military_credits              numeric,
  apprenticeship_credits            numeric,
  transcribed_units                 numeric,
  transcribed_military_units        numeric,
  transcribed_non_military_units    numeric,
  transcribed_apprenticeship_units  numeric,
  military_students                 numeric,
  non_military_students             numeric,
  apprentice_students               numeric,
  area_credits                      numeric,
  course_credits                    numeric,
  elective_credits                  numeric,
  transcribed_average               numeric,
  enrolled_military_students        numeric,
  veterans_with_jsts                numeric,
  star_college_count                numeric,
  enrolled_to_jst_ratio             numeric,
  more_jsts_than_enrolled           numeric,
  primary key (feed_date, college_id)
);

comment on table public.map_dashboard_feed_daily is
  'The MAP dashboard potential-savings feed, one row per college per day (college_id 0 = ALL COLLEGES), as received. Written by fetch_dashboard_feed.py in the daily run. Reviewer-only read.';

alter table public.map_dashboard_feed_daily enable row level security;

drop policy if exists map_dashboard_feed_daily_read on public.map_dashboard_feed_daily;
create policy map_dashboard_feed_daily_read
  on public.map_dashboard_feed_daily for select
  to authenticated
  using (public.is_allowed_reviewer());

-- No grant to anon. authenticated reads through the reviewer policy alone;
-- service_role writes. Explicit, because from 2026-10-30 Supabase grants the
-- API roles nothing on a new table (tests/supabase_table_grants_test.py).
revoke all on public.map_dashboard_feed_daily from public, anon, authenticated;
grant select on public.map_dashboard_feed_daily to authenticated;
grant select, insert, update, delete on public.map_dashboard_feed_daily to service_role;
