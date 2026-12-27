#!/usr/bin/env python3
"""Run the statewide totals' migration against a throwaway Postgres.

WHY. collection_totals() counts the statements inside each course and program record, and the slide deck prints what it answers beside the
consolidated counts. This runs the committed files themselves over invented rows and proves:
  (1) the nine keys are the ones kb/_build_commons_data_status.py keeps, and each count is right: every statement counts, a wording counts once
      however often it is repeated, and wordings that differ by one letter's case are two;
  (2) course objectives are not counted, and a program with no outcomes, an empty list or anything but a list is passed over without an error;
  (3) the service role alone may run it: visitors and signed-in accounts are refused, though this project grants new functions to both by default;
  (4) it only reads, and it carries its own time limit, above the 8 seconds the job's connection allows;
  (5) it can be applied twice, and the rollback removes it.

It reuses tests/library_publishing_sql_proof.py's throwaway cluster; with no Postgres binaries it prints SKIP and exits 0.

Run: python3 tests/collection_totals_sql_proof.py
"""
import importlib.util
import json
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def load(name, path):
    spec = importlib.util.spec_from_file_location(name, os.path.join(ROOT, path))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def read(p):
    return open(os.path.join(ROOT, p), encoding="utf-8").read()


MIG = "kb/migrations/2026-12-26_s879_collection_totals"
sys.path.insert(0, os.path.join(ROOT, "kb"))
_lib = load("libproof", "tests/library_publishing_sql_proof.py")
KEYS = load("build_cdd", "kb/_build_commons_data_status.py").LIVE_TOTALS
CALL = "select public.collection_totals();"

STUBS = """
do $$ begin
  if not exists (select 1 from pg_roles where rolname = 'anon') then create role anon nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then create role authenticated nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'service_role') then create role service_role nologin bypassrls; end if;
end $$;
grant usage on schema public to anon, authenticated, service_role;
alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;
create table public.chatbox_college_courses (id int primary key, college text);
create table public.course_outcomes (id int primary key, college text not null, kind text not null, outcomes jsonb not null);
create table public.program_requirement_records (college text, control_number text, record jsonb not null, checked_by text, primary key (college, control_number));
grant select on public.chatbox_college_courses, public.course_outcomes, public.program_requirement_records to service_role;
insert into public.chatbox_college_courses values (1, 'North'), (2, 'North'), (3, 'South'), (4, 'East'), (5, 'East');
insert into public.course_outcomes values
  (1, 'North', 'slo', '["Weld a joint", "Read a print"]'), (2, 'North', 'slo', '["Weld a joint"]'),
  (3, 'South', 'slo', '["weld a joint", "Weld a joint"]'), (4, 'East', 'objective', '["Practice cutting", "Practice fitting"]');
insert into public.program_requirement_records values
  ('North', 'A1', '{"program": {"outcomes": ["Lead a crew", "Plan a job", "Lead a crew"]}}', 'Pat Person'), ('South', 'A1', '{"program": {"outcomes": ["Plan a job"]}}', null),
  ('East', 'E1', '{"program": {"outcomes": []}}', null), ('East', 'E2', '{"program": {}}', null), ('East', 'E3', '{"blocks": []}', null),
  ('East', 'E4', '{"program": {"outcomes": "See the catalog"}}', null), ('East', 'E5', '{"program": {"outcomes": null}}', null),
  ('East', 'E6', '{"program": {"outcomes": {"1": "Plan a job"}}}', null);
"""
WANT = {"local_courses": 5, "slo_statements": 5, "slo_courses": 3, "slo_colleges": 2, "slo_wordings": 3,
        "plo_statements": 4, "plo_programs": 2, "plo_colleges": 2, "plo_wordings": 2}
results = []


def check(name, cond, why=""):
    results.append((name, bool(cond), str(why)))


def main():
    c = _lib.Cluster()
    c.db = "collection_totals_proof_%d" % os.getpid()
    if not c.start():
        print("SKIP - no Postgres binaries here (initdb, pg_ctl, psql); the proof runs where they are.")
        return 0
    try:
        ok, _, err = c.psql(STUBS)
        check("the stand-ins load", ok, err)
        for n in ("applies", "applies a second time"):
            ok, _, err = c.psql(read(MIG + ".sql"))
            check("(5) the migration " + n, ok, err)
        ok, out, err = c.psql(CALL, "set role service_role; set default_transaction_read_only = on;")
        got = json.loads(out) if ok else {}
        check("(1) it answers the nine keys the committed file keeps, and nothing else", sorted(got) == sorted(KEYS), err or got)
        check("(1) (2) every count is right, and a record without a list of outcomes is passed over", got == WANT, err or got)
        for who in ("anon", "authenticated"):
            ok, out, err = c.psql(CALL, "set role %s;" % who)
            check("(3) %s is refused" % who, not ok and "permission denied for function" in err, out or err)
        ok, conf, err = c.psql("select concat_ws(' ', provolatile, prosecdef, array_to_string(proconfig, ' ')) from pg_proc where proname = 'collection_totals';")
        check("(4) it is marked as a read, runs with the caller's own rights and a fixed empty path, and carries its own time limit",
              conf == 's f search_path="" statement_timeout=120s', err or conf)
        ok, _, err = c.psql(read(MIG + "_rollback.sql"))
        check("(5) the rollback removes it", ok and c.psql("select count(*) from pg_proc where proname = 'collection_totals';")[1] == "0", err)
    finally:
        c.stop()
    bad = [r for r in results if not r[1]]
    for name, good, why in results:
        print(("PASS " if good else "FAIL ") + name + ("" if good else "  -- " + why))
    print("\n%d/%d passed" % (len(results) - len(bad), len(results)))
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
