#!/usr/bin/env python3
"""Run kb/supabase_map_dash_reports_daily.sql against a throwaway Postgres (dash source fix 2).

Proves, on the committed file itself:
  (1) it loads, after fix 1's kb/supabase_map_dashboard_feed_daily.sql, and is re-runnable;
  (2) the new tables are reviewer-only: anon reads nothing and is refused, a signed-in non-reviewer
      sees no row, a reviewer reads, and no API role writes; staging is closed to every API role;
  (3) the promotion of Student Aggregated Values is one gated transaction: a short pull (staging
      below live, or below MAP's dataCount), a wrong row count, a stray load_date and a non-dense
      surrogate are each refused and leave live exactly as it was; a clean pull replaces live;
  (4) the two functions are closed to anon and authenticated and open to service_role;
  (5) a second load of the same load_date is an upsert on (load_date, college_id);
  (6) map_feed_vs_report_daily joins the feed on (date, college_id), and with no feed table the
      file still applies, the feed columns null.

It reuses tests/library_publishing_sql_proof.py's throwaway cluster. With no Postgres binaries it
prints SKIP and exits 0.

Run: python3 tests/map_dash_reports_sql_proof.py
"""
import importlib.util
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SQL = os.path.join(ROOT, "kb/supabase_map_dash_reports_daily.sql")
FEED_SQL = os.path.join(ROOT, "kb/supabase_map_dashboard_feed_daily.sql")

_spec = importlib.util.spec_from_file_location("libproof", os.path.join(ROOT, "tests/library_publishing_sql_proof.py"))
_lib = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(_lib)

STUBS = """
do $$ begin
  if not exists (select 1 from pg_roles where rolname = 'anon') then create role anon nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then create role authenticated nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'service_role') then create role service_role nologin bypassrls; end if;
end $$;
create schema if not exists auth;
create or replace function auth.jwt() returns jsonb language sql stable as
  $$ select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb $$;
grant usage on schema auth, public to anon, authenticated, service_role;
create table public.allowed_reviewers (email text primary key);
insert into public.allowed_reviewers values ('reviewer@example.org');
create function public.is_allowed_reviewer() returns boolean language sql security definer set search_path = public as
  $$ select exists (select 1 from public.allowed_reviewers where lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))) $$;
grant execute on function public.is_allowed_reviewer() to anon, authenticated, service_role;
create table public.map_data_loads (id serial primary key, table_name text, source_rows bigint, loaded_rows bigint,
  reconciled boolean, note text, loaded_at timestamptz default now());
grant all on public.map_data_loads, public.map_data_loads_id_seq to service_role;
alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
"""

ANON = "set role anon; set request.jwt.claims = '{}';"
VISITOR = "set role authenticated; set request.jwt.claims = '{\"email\":\"visitor@example.org\"}';"
REVIEWER = "set role authenticated; set request.jwt.claims = '{\"email\":\"Reviewer@Example.org\"}';"
SERVICE = "set role service_role;"
TABLES = ("map_credit_distribution_daily", "map_student_aggregated_values", "map_dash_student_totals_daily")

results = []


def check(name, cond, why=""):
    results.append((name, bool(cond), why))


def stage(c, n, load_date="2026-12-06", keys=None):
    keys = keys or list(range(1, n + 1))
    vals = ",".join(f"('{load_date}', {i + 1}, {k}, 72, 'Los Angeles Pierce College', 3.0, true, false)"
                    for i, k in enumerate(keys))
    return c.psql("select public.map_clear_student_aggregated_staging();"
                  "insert into public.stg_map_student_aggregated_values (load_date, source_row_id, student_key, "
                  f"college_id, college, military_credits, potential_student, test_student) values {vals};", SERVICE)


def promote(c, expected, data_count="null", load_date="2026-12-06"):
    return c.psql(f"select public.map_promote_student_aggregated_values('{load_date}', {expected}, {data_count});",
                  SERVICE)


def live(c):
    return c.psql("select count(*) || '/' || count(distinct student_key) from public.map_student_aggregated_values;")[1]


def main():
    c = _lib.Cluster()
    c.db = "dash_reports_proof_%d" % os.getpid()
    if not c.start():
        print("SKIP map_dash_reports_sql_proof: no Postgres server or binaries reachable")
        c.stop()
        return 0
    try:
        ok, _, err = c.psql(STUBS)
        check("the stubs load", ok, err)
        ok, _, err = c.psql(open(SQL).read())
        check("the file applies before fix 1's feed table exists", ok, err)
        ok, out, err = c.psql("select feed_units is null from public.map_feed_vs_report_daily limit 1; "
                              "select count(*) from information_schema.columns "
                              "where table_name = 'map_feed_vs_report_daily' and column_name = 'feed_units';")
        check("with no feed table the view carries null feed columns", ok and out.endswith("1"), out + err)
        ok, _, err = c.psql(open(FEED_SQL).read())
        check("fix 1's feed table loads", ok, err)
        ok, _, err = c.psql(open(SQL).read())
        check("the file is re-runnable, and the re-run joins the feed", ok, err)

        # (2) reviewer-only
        c.psql("insert into public.map_credit_distribution_daily (load_date, college_id, college, students_awarded, "
               "applied_credits, transcribed_credits) values ('2026-12-06', 72, 'Los Angeles Pierce College', 10, 100, 40);"
               "insert into public.map_dash_student_totals_daily (load_date, college_id, college, students, "
               "jst_students, applied_units, transcribed_units, default_credit_status, default_credit_units, "
               "no_default_credit) values ('2026-12-06', 72, 'Los Angeles Pierce College', 12, 9, 100, 40, "
               "'set_up', 0, false);")
        for t in TABLES:
            ok, out, err = c.psql(f"select count(*) from public.{t};", ANON)
            check(f"anon cannot read {t}", not ok and "permission denied" in err, out + err)
            ok, out, err = c.psql(f"select count(*) from public.{t};", VISITOR)
            check(f"a signed-in non-reviewer sees no row of {t}", ok and out == "0", out + err)
            ok, _, err = c.psql(f"delete from public.{t};", REVIEWER)
            check(f"a reviewer cannot write {t}", not ok and "permission denied" in err, err)
        ok, out, err = c.psql("select count(*) from public.map_dash_student_totals_daily;", REVIEWER)
        check("a reviewer reads the snapshot", ok and out == "1", out + err)
        for who, label in ((ANON, "anon"), (REVIEWER, "a reviewer")):
            ok, _, err = c.psql("select count(*) from public.stg_map_student_aggregated_values;", who)
            check(f"{label} cannot read staging", not ok and "permission denied" in err, err)
        ok, out, err = c.psql("select count(*) from public.map_feed_vs_report_daily;", ANON)
        check("anon cannot read the comparison view", not ok and "permission denied" in err, out + err)

        # (4) functions closed to the API roles
        for fn in ("map_clear_student_aggregated_staging()",
                   "map_promote_student_aggregated_values(date, bigint, bigint)"):
            ok, out, err = c.psql(f"select has_function_privilege('anon', 'public.{fn}', 'execute'), "
                                  f"has_function_privilege('authenticated', 'public.{fn}', 'execute'), "
                                  f"has_function_privilege('service_role', 'public.{fn}', 'execute');")
            check(f"{fn}: anon and authenticated closed, service_role open", ok and out == "f|f|t", out + err)

        # (3) the gated promotion
        ok, _, err = stage(c, 10)
        check("the service role fills staging", ok, err)
        ok, out, err = promote(c, 10, 10)
        check("a clean pull promotes", ok and '"promoted": true' in out, out + err)
        check("live holds the pull", live(c) == "10/10", live(c))
        stage(c, 8)
        ok, _, err = promote(c, 8, 8)
        check("A4: a pull >10% below live is refused", not ok and "A4" in err, err)
        check("and live is untouched", live(c) == "10/10", live(c))
        stage(c, 10)
        ok, _, err = promote(c, 10, 12)
        check("A2: a pull short of MAP's dataCount is refused", not ok and "A2" in err and "dataCount" in err, err)
        ok, _, err = promote(c, 11, "null")
        check("A2: a row count unlike what the loader sent is refused", not ok and "A2" in err, err)
        ok, _, err = promote(c, 10, 10, load_date="2026-12-07")
        check("A3: a stray load_date is refused", not ok and "A3" in err, err)
        stage(c, 10, keys=[1, 2, 3, 4, 5, 6, 7, 8, 9, 4000000])
        ok, _, err = promote(c, 10, 10)
        check("A6: a non-dense surrogate (a MAP id reaching the table) is refused", not ok and "A6" in err, err)
        c.psql("select public.map_clear_student_aggregated_staging();", SERVICE)
        ok, _, err = promote(c, 0, 0)
        check("A1: empty staging is refused", not ok and "A1" in err, err)
        check("after every refusal live is exactly the last clean pull", live(c) == "10/10", live(c))
        stage(c, 11)
        ok, out, err = promote(c, 11, 11)
        check("a larger clean pull replaces live", ok and live(c) == "11/11", out + err + live(c))
        ok, out, err = c.psql("select count(*) from public.map_data_loads where table_name = 'map_student_aggregated_values';")
        check("each promotion writes its map_data_loads row", ok and out == "2", out + err)

        # (5) upsert on the primary key
        up = ("insert into public.map_dash_student_totals_daily (load_date, college_id, students, default_credit_units) "
              "values ('2026-12-06', 72, %d, 0) on conflict (load_date, college_id) do update set students = excluded.students;")
        ok1, _, e1 = c.psql(up % 13, SERVICE)
        ok2, _, e2 = c.psql(up % 14, SERVICE)
        ok, out, err = c.psql("select count(*) || '/' || max(students) from public.map_dash_student_totals_daily "
                              "where load_date = '2026-12-06' and college_id = 72;")
        check("a second load of the same load_date upserts, one row", ok1 and ok2 and out == "1/14", out + e1 + e2 + err)
        ok, _, err = c.psql("insert into public.map_dash_student_totals_daily (load_date, college_id, "
                            "default_credit_status) values ('2026-12-06', 5, 'maybe');", SERVICE)
        check("default_credit_status takes set_up, not_set_up or unknown only", not ok and "check" in err.lower(), err)

        # (6) the comparison view joins the feed
        c.psql("insert into public.map_dashboard_feed_daily (feed_date, scraped_at, college_id, college, units, "
               "transcribed_units, students, military_students) values "
               "('2026-12-06', now(), 72, 'Los Angeles Pierce College', 100, 41, 15, 9);")
        ok, out, err = c.psql("select feed_units || '|' || applied_units || '|' || transcribed_gap || '|' || students_gap "
                              "from public.map_feed_vs_report_daily where college_id = 72;", REVIEWER)
        check("the view joins feed and report on (date, college_id)", ok and out == "100|100|-1|-1", out + err)
    finally:
        c.stop()

    failed = [r for r in results if not r[1]]
    for name, ok, why in results:
        print(("PASS  " if ok else "FAIL  ") + name + ("" if ok else f"\n        {why[:600]}"))
    print(f"\n{len(results) - len(failed)}/{len(results)} checks passed")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
