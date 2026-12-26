#!/usr/bin/env python3
"""Run the credential-volume migration (S876) against a throwaway Postgres.

WHY. The three views behind Sierra's students-per-credential answers were refreshed by hand and stood still from
August to December 2026 (356 students for AP Psychology). They now refresh inside the nightly MAP load. This runs the
committed files themselves, over invented students, and proves:
  (1) the migration's text is the SQL of record's, so the two cannot part;
  (2) an exhibit takes its credential by exact title or by variant; where a renamed credential's old row still stands,
      the students land on the new name; the two catch-all credit-by-exam exhibits count under no credential;
  (3) a whole promotion refreshes the three views in the same transaction, so a new pull's students show at once;
  (4) a count under 10 is never published, and a lone hidden college never stands beside a published total;
  (5) a view that broke the k=10 rule makes the promotion raise, and the live rows stay exactly as they were;
  (6) anon reads the views and can run neither function; service_role can run both;
  (7) no student row is deleted by any of it, and the rollback restores the hand-refreshed state.
  (8) the nightly count by credential (S879) holds one row per credential with a student, small ones true; a rerun writes over
      its own night alone; visitors cannot read it, nobody signed in can write it; its undo keeps the nights saved.

It reuses tests/library_publishing_sql_proof.py's throwaway cluster; with no Postgres binaries it prints SKIP and
exits 0.

Run: python3 tests/credential_volume_refresh_sql_proof.py
"""
import importlib.util
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def read(p):
    return open(os.path.join(ROOT, p), encoding="utf-8").read()


MIG = "kb/migrations/2026-12-25_s876_credential_volume_nightly_refresh"
FORWARD, ROLLBACK = read(MIG + ".sql"), read(MIG + "_rollback.sql")
DAILY = "kb/migrations/2026-12-26_s879_students_per_credential_daily"
RECORD, PROMOTE = read("kb/supabase_credential_volume.sql"), read("kb/supabase_map_promote_custom_reports.sql")

_spec = importlib.util.spec_from_file_location("libproof", os.path.join(ROOT, "tests/library_publishing_sql_proof.py"))
_lib = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(_lib)

CR = ("college_id int, source_code text, exhibit_id text, credit_rec text, college_course text, cpl_status_plan text, "
      "catalog_year text, course_type text, distinct_students int, sum_potential_credits numeric, "
      "sum_articulated_credits numeric, sum_applied_credits numeric, sum_transcribed_credits numeric")
ST = ("source_row_id bigint, student_key int, college_id int, exhibit_id text, course_type text, catalog_year text, "
      "credit_rec text, cpl_status_plan text, status text, cpl_plan_status text, potential_credits numeric, "
      "credits_in_review numeric, applied_credits numeric, transcribed_credits numeric, articulated_credits numeric, "
      "military_credits numeric, non_military_credits numeric, apprenticeship_credits numeric")
GATED = ("map_cleanup_worklist", "map_transcribed_gap", "map_college_credit_bucket", "map_college_exhibit_credit")
STUBS = """
do $$ begin
  if not exists (select 1 from pg_roles where rolname = 'anon') then create role anon nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then create role authenticated nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'service_role') then create role service_role nologin bypassrls; end if;
end $$;
grant usage on schema public to anon, authenticated, service_role;
alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;
create function public.is_allowed_reviewer() returns boolean language sql stable as $$ select false $$;
create function public.team_pass_ok() returns boolean language sql stable as $$ select false $$;
""" + "".join(f"create table public.{p}map_college_cr_unit ({CR}); create table public.{p}map_student_credit ({ST});"
              f"create table public.{p}map_ace_exhibit_titles (exhibit_id text, title text, cpl_type_code text);"
              for p in ("", "stg_")) + """
create table public.map_college_goal2 (college_id int, dest text, suppressed boolean, students int, rows_n int);
create table public.map_data_loads (table_name text, source_rows bigint, loaded_rows bigint, reconciled boolean, note text, loaded_at timestamptz not null default now());
create table public.map_colleges (college_id int primary key, college_name text);
insert into public.map_colleges values (1, 'North'), (2, 'South'), (3, 'East');
create table public.chatbox_exhibits (exhibit_id text, exhibit_title text);
create table public.chatbox_credentials (unified_title text primary key, issuer text, discipline text, cpl_types text[],
  statewide boolean, ccc_rec text, adopter_colleges text[], potential_colleges text[], n_articulation_lines int,
  raw_variants text[]);
insert into public.chatbox_credentials (unified_title, n_articulation_lines, raw_variants) values
  ('AP Psychology', 9, '{"AP Psychology - Score of 3 or higher"}'),
  ('Welding & Cutting', 50, '{"WELD 1 Cx"}'),
  ('Welding and Cutting', 5, '{"WELD 1 Cx","Welding & Cutting"}'),
  ('Basic Computer Keyboarding', 36, '{"Credit By Exam at Mesa"}'),
  ('Small Program', 1, null);
insert into public.chatbox_exhibits values
  ('PSY-EXACT', 'ap psychology '), ('PSY-VAR', 'AP Psychology - Score of 3 or higher'),
  ('WELD', 'WELD 1 Cx'), ('MAPCBES-CBEA-1-001', 'Credit By Exam at Mesa'), ('SMALL', 'Small Program'), ('NONE', 'Unknown');
""" + "".join(f"create function public.{f}() returns void language sql as $$ select $$;" for f in (
    "rebuild_map_college_goal2", "rebuild_map_college_credit_summary", "rebuild_map_college_credit_sources",
    "rebuild_map_cleanup_worklist", "rebuild_map_transcribed_gap", "rebuild_map_cx_exhibit_guidance")) + "".join(
    f"create table public.{t} (x int); alter table public.{t} enable row level security; create policy p on public.{t} "
    f"for select using (is_allowed_reviewer() or team_pass_ok());" for t in GATED)

SERVICE, ANON = "set role service_role;", "set role anon;"
results = []


def check(name, cond, why=""):
    results.append((name, bool(cond), str(why)))


def fill(prefix, groups):
    """groups: (exhibit, college, first student, last student). Keys stay dense from 1 so gate G5 passes."""
    sql = f"truncate public.{prefix}map_student_credit; truncate public.{prefix}map_college_cr_unit;" \
          f"insert into public.{prefix}map_college_cr_unit (college_id) select 1 from generate_series(1, 5);"
    for ex, col, a, b in groups:
        sql += (f"insert into public.{prefix}map_student_credit (student_key, college_id, exhibit_id, cpl_status_plan, "
                f"potential_credits) select g, {col}, '{ex}', 'Needs Action', 3 from generate_series({a}, {b}) g;")
    return sql


DAY1 = [("PSY-EXACT", 1, 1, 12), ("NONE", 2, 1, 1), ("NONE", 3, 1, 1)]
# Psychology: North 12 + South 15 published, East 4 hidden. A lone hidden cell takes the smallest published one with it.
DAY2 = [("PSY-EXACT", 1, 1, 12), ("PSY-VAR", 2, 13, 27), ("PSY-VAR", 3, 28, 31), ("WELD", 1, 1, 20),
        ("MAPCBES-CBEA-1-001", 2, 1, 31), ("SMALL", 1, 1, 9)]


def main():
    views = RECORD[RECORD.index("-- ── Layer 1:"):RECORD.index("-- ── Route CRED-VOLUME")]
    fn = RECORD[RECORD.index("create or replace function public.refresh_map_credential_volume()"):RECORD.index("-- ── Probe set")]
    i = PROMOTE.index("create or replace function public.map_promote_custom_reports()")
    promote = PROMOTE[i:PROMOTE.index("end $$;", i) + 7]
    check("the migration carries the SQL of record's views", views in FORWARD)
    check("the migration carries the SQL of record's refresh function", fn.strip() in FORWARD)
    check("the migration carries the SQL of record's promotion", promote in FORWARD)

    c = _lib.Cluster()
    c.db = "credential_volume_proof_%d" % os.getpid()
    if not c.start():
        print("SKIP credential_volume_refresh_sql_proof: no Postgres server or binaries reachable")
        c.stop()
        return 0
    one = lambda q, who="": c.psql(q, who)
    val = lambda q: c.psql(q)[1]
    try:
        ok, _, err = one(STUBS + fill("", DAY1))
        check("the stubs load", ok, err)
        ok, _, err = one("begin;" + ROLLBACK + "commit;")
        check("the earlier definitions build", ok, err)
        ok, _, err = one("begin;" + FORWARD + "commit;")
        check("the migration applies over them", ok, err)
        st = "select coalesce(students::text, 'hidden') from map_credential_volume where unified_title = '%s';"
        check("day 1 reads 12 for AP Psychology", val(st % "AP Psychology") == "12", val(st % "AP Psychology"))

        one(fill("stg_", DAY2))
        ok, out, err = one("select map_promote_custom_reports();", SERVICE)
        check("the service role promotes the next pull", ok and '"promoted": true' in out, out + err)
        check("the same promotion moved Sierra's count to 31, exact title and variant together",
              val(st % "AP Psychology") == "31", val(st % "AP Psychology"))
        check("no student row was deleted: live holds the pull", val("select count(*) from map_student_credit;") == "91",
              val("select count(*) from map_student_credit;"))
        check("students land on the renamed credential's current name",
              val(st % "Welding and Cutting") == "20" and val(st % "Welding & Cutting") == "hidden",
              val("select * from map_exhibit_credential;"))
        check("a catch-all exhibit counts under no credential",
              val("select count(*) from map_exhibit_credential where exhibit_id = 'MAPCBES-CBEA-1-001';") == "0")
        check("9 students stay hidden", val(st % "Small Program") == "hidden", val(st % "Small Program"))
        cells = val("select string_agg(college_id || ':' || coalesce(students::text, 'hidden'), ' ' order by college_id) "
                    "from map_credential_student_rollup where unified_title = 'AP Psychology';")
        check("a lone hidden college takes the smallest published one with it", cells == "1:hidden 2:15 3:hidden", cells)

        ok, out, err = one("select count(*) from map_credential_volume;", ANON)
        check("anon reads the view", ok and out == "5", out + err)
        for f in ("refresh_map_credential_volume()", "map_promote_custom_reports()"):
            out = val(f"select has_function_privilege('anon', 'public.{f}', 'execute'), has_function_privilege("
                      f"'authenticated', 'public.{f}', 'execute'), has_function_privilege('service_role', 'public.{f}', 'execute');")
            check(f"{f}: closed to anon and authenticated, open to service_role", out == "f|f|t", out)

        # (8) The nightly count by credential, from the committed file itself.
        ok, _, err = one("begin;" + read(DAILY + ".sql") + "commit;")
        check("the nightly count applies and saves its first set", ok, err)
        rows = ("select coalesce(string_agg(unified_title || ':' || students, ', ' order by unified_title), 'none') "
                "from map_credential_students_daily where load_date %s '2026-01-01';")
        check("one row per credential with a student, a small count kept true",
              val(rows % ">") == "AP Psychology:31, Small Program:9, Welding and Cutting:20", val(rows % ">"))
        one("insert into map_credential_students_daily (load_date, unified_title, students, colleges_with_students) "
            "values ('2026-01-01', 'AP Psychology', 5, 1); delete from map_student_credit where exhibit_id = 'WELD';")
        ok, out, err = one("select save_map_credential_students_daily();", SERVICE)
        check("the same night writes over itself", ok and '"credentials": 2' in out and '"written_over": 3' in out, out + err)
        check("a credential with no student left has no row, and the other night stands as it was",
              val(rows % ">") == "AP Psychology:31, Small Program:9" and val(rows % "=") == "AP Psychology:5", val(rows % ">"))
        t, f = "'public.map_credential_students_daily'", "'public.save_map_credential_students_daily()'"
        out = val(f"select has_table_privilege('anon', {t}, 'select'), has_table_privilege('authenticated', {t}, 'insert'), "
                  f"has_table_privilege('authenticated', {t}, 'select'), has_function_privilege('anon', {f}, 'execute'), "
                  f"has_function_privilege('authenticated', {f}, 'execute'), has_function_privilege('service_role', {f}, 'execute');")
        check("closed to visitors, read only when signed in, written by the jobs alone", out == "f|f|t|f|f|t", out)
        ok, out, err = one("select count(*) from map_credential_students_daily;", SERVICE.replace("service_role", "authenticated"))
        check("a signed-in account that is no reviewer reads no row", ok and out == "0", out + err)
        one("truncate map_data_loads;")
        ok, _, err = one("select save_map_credential_students_daily();", SERVICE)
        check("with no promoted load on file it saves nothing", not ok and "no promoted load" in err, err)
        ok, _, err = one("begin;" + read(DAILY + "_rollback.sql") + "commit;")
        check("its undo keeps the nights saved", ok and val("select count(*) from map_credential_students_daily_kept;") == "3", err)

        # (5) Break the rule the way a careless edit would, and promote.
        for label, old, new, word in (
                ("without the paired cell", "or (f.n_supp = 1 and not f.base_supp and f.rn_in_band = 1)", "", "subtraction"),
                ("at a floor of 5", "(g.students < 10) as supp from grain g", "(g.students < 5) as supp from grain g",
                 "under 10 students")):
            check(f"the edit {label} finds its text", FORWARD.count(old) == 1, FORWARD.count(old))
            one("begin;" + FORWARD.replace(old, new) + "commit;")
            one("truncate map_data_loads;" + fill("", DAY2) + fill("stg_", DAY2 + [("NONE", 1, 1, 3)]))
            ok, _, err = one("select map_promote_custom_reports();", SERVICE)
            check(f"a view {label} makes the promotion refuse", not ok and word in err and "REFUSING" in err, err)
            check(f"and the live rows stand as they were ({label})",
                  val("select count(*) from map_student_credit;") == "91" and val("select count(*) from map_data_loads;") == "0")

        ok, _, err = one("begin;" + ROLLBACK + "commit;")
        check("the rollback applies", ok, err)
        check("the rollback removes the refresh function",
              val("select count(*) from pg_proc where proname = 'refresh_map_credential_volume';") == "0")
        ok, out, err = one("select map_promote_custom_reports();", SERVICE)
        check("the load still promotes after the rollback", ok and '"promoted": true' in out, out + err)
    finally:
        c.stop()

    failed = [r for r in results if not r[1]]
    for name, ok, why in results:
        print(("PASS  " if ok else "FAIL  ") + name + ("" if ok else f"\n        {why[:600]}"))
    print(f"\n{len(results) - len(failed)}/{len(results)} checks passed")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
