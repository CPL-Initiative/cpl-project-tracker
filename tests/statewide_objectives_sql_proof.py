#!/usr/bin/env python3
"""A common course with no objectives on file shows the statewide outline's, and never outranks the college's own (S881, 2026-12-31).

WHY. The Chancellor's Office template of a common course number prints objectives that are the same at every college. 898 college courses
had none on file. This holds the migration kb/_statewide_objectives.py writes to its word, on a throwaway Postgres over invented rows:
  (1) one row for each college and common course named by the state's program list or by a catalog record, however the code is spaced;
  (2) a course that has objectives is skipped, a course with outcomes alone gains objectives, a number with no template gains nothing;
  (3) the words are the template's, word for word, and the row names the template, its flag and a read older than every real one;
  (4) a run past its limit adds nothing, a second run adds nothing, a new program adds its own course alone, and a college's own objectives read later are the newest read;
  (5) a visitor cannot run the function;
  (6) the file applies through the runner's own safety nets, twice, and the undo takes out these rows and the function alone;
  (7) the nightly run stands before the unique lists' and clear of the other jobs, and a statewide row counts for no college's collection.

With no Postgres binaries, (7) and the file's match with the reference still run and the rest prints SKIP.
Run: python3 tests/statewide_objectives_sql_proof.py
"""
import importlib.util
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MIG = os.path.join(ROOT, "kb/migrations/2026-12-31_s881_statewide_objectives")
FORWARD, ROLLBACK, SCHEDULE = (open(MIG + s, encoding="utf-8").read() for s in (".sql", "_rollback.sql", "_schedule.sql"))


def load(name, path):
    spec = importlib.util.spec_from_file_location(name, os.path.join(ROOT, path))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


S, LO = load("statewide", "kb/_statewide_objectives.py"), load("lo", "kb/loaded_outranks_notes.py")
REFERENCE = json.load(open(S.REFERENCE, encoding="utf-8"))
TEXT = {c["ccn"]: c for c in S.templates(REFERENCE)}
results = []


def check(name, cond, why=""):
    results.append((name, bool(cond), str(why)))


STUBS = """
do $$ begin
  if not exists (select 1 from pg_roles where rolname = 'anon') then create role anon nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then create role authenticated nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'service_role') then create role service_role nologin bypassrls; end if;
end $$;
grant usage on schema public to anon, authenticated, service_role;
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;
create table public.course_outcomes (id bigint generated always as identity primary key, college text not null, course_code text not null,
  course_title text, heading text, lead text, outcomes jsonb not null check (jsonb_array_length(outcomes) > 0), maps_to text,
  shape text not null check (shape in ('list', 'paragraph')), fingerprint text not null check (fingerprint ~ '^[0-9a-f]{32}$'),
  source_url text not null check (source_url ~ '^https://'), source_kind text not null check (source_kind in ('course_outline', 'catalog', 'other')),
  source_system text, read_run bigint not null, loaded_at timestamptz not null default now(),
  kind text not null check (kind in ('slo', 'objective')), confidence integer check (confidence between 0 and 100), flags text[],
  unique (college, course_code, source_url, kind, fingerprint));
create table public.coci_program_courses (college text not null, program_control_number text not null, course_code text);
create table public.program_requirement_records (college text not null, control_number text not null, record jsonb not null,
  primary key (college, control_number));
"""
lit = lambda v: "$j$%s$j$" % (v if isinstance(v, str) else json.dumps(v, ensure_ascii=False))


def listed(college, *codes):
    return "".join("insert into public.coci_program_courses values (%s, '00001', %s);" % (lit(college), lit(c)) for c in codes)


def own(college, code, kind, run, words):
    return ("insert into public.course_outcomes (college, course_code, outcomes, shape, fingerprint, source_url, source_kind, read_run, kind) "
            "values (%s, %s, %s, 'list', md5(%s), 'https://college.edu/outline', 'course_outline', %d, '%s');"
            % (lit(college), lit(code), lit([words]), lit(words), run, kind))


def against_postgres():
    lib = load("libproof", "tests/library_publishing_sql_proof.py")
    runner = load("runner", "scripts/supabase_migrate.py")
    c = lib.Cluster()
    c.db = "statewide_objectives_proof_%d" % os.getpid()
    if not c.start():
        print("SKIP the database half: no Postgres server or binaries reachable")
        c.stop()
        return
    val = lambda q: c.psql(q)[1]
    added = lambda: json.loads(val("select coalesce(jsonb_agg(jsonb_build_array(college, course_code) order by college, course_code), '[]') "
                                   "from course_outcomes where flags @> array['statewide_template'];") or "[]")
    try:
        record = {"requirements": [{"title": "Core", "courses": [{"code": "STAT-C1000"}, {"code": "ART 1"}, {"options": [{"code": "COMM C1000"}]}]}]}
        ok, _, err = c.psql(STUBS + listed("Alpha College", "BIOL C1000", " biol c1000h ", "BIOLC1000", "BIOL 105", "ENGL C1000", "MATH C9999")
                            + listed("Delta College", "PSYC C1000")
                            + "insert into public.program_requirement_records values ('Beta College', '00002', %s);" % lit(record)
                            + own("Alpha College", "ENGLC1000", "objective", 41000000000, "The college's own objective.")
                            + own("Delta College", "PSYC C1000", "slo", 41000000000, "The college's own outcome."))
        check("the stubs load", ok, err)
        rows, rewrites, why = runner.declarations(FORWARD)
        ok, _, err = c.psql(runner.wrap(FORWARD, rows, rewrites, "20261231000001"))
        check("(6) the file applies through the runner's safety nets, and adds no row by itself", ok and not why and added() == [], err or why)
        ok, _, err = c.psql("select add_statewide_objectives(4);")
        check("(4) a run that would add more than it may raises, and adds nothing", not ok and "nothing was added" in err and added() == [], err)
        got = val("select add_statewide_objectives();")
        check("(1) the first run says what it added", got == '{"added": 5, "colleges": 3}', got)
        want = [["Alpha College", "BIOL C1000"], ["Alpha College", "BIOL C1000H"], ["Beta College", "COMM C1000"], ["Beta College", "STAT C1000"],
                ["Delta College", "PSYC C1000"]]
        check("(1)(2) one row for each common course with none on file, from either list, and no other", added() == want, added())
        rows = json.loads(val("select jsonb_agg(to_jsonb(o)) from course_outcomes o where flags @> array['statewide_template'];") or "[]")
        wrong = [r["course_code"] for r in rows if (r["outcomes"], r["lead"], r["course_title"], r["source_url"]) !=
                 (TEXT[r["course_code"]]["objectives"], TEXT[r["course_code"]]["objectives_lead"], TEXT[r["course_code"]]["title"], TEXT[r["course_code"]]["template"]["url"])]
        check("(3) the words, the opening line, the title and the link are the template's", rows and not wrong, wrong)
        check("(3) each row names its source, its flag and its confidence, and its fingerprint is the loader's", all(
            (r["kind"], r["source_kind"], r["source_system"], r["flags"], r["confidence"], r["fingerprint"]) ==
            ("objective", "other", "ccn_template", ["statewide_template"], 90, S.fingerprint(r["outcomes"])) for r in rows), rows[:1])
        check("(3) and its read is older than any real read's", all(r["read_run"] < 40000000000 for r in rows))
        check("(2) the college's own rows stand as they were", val("select count(*) from course_outcomes where flags is null;") == "2")
        check("(4) a second run adds nothing", val("select add_statewide_objectives();") == '{"added": 0, "colleges": 0}')
        got = c.psql(listed("Gamma College", "SOCI C1000") + "select add_statewide_objectives();")[1]
        check("(4) a new program adds its own course alone", got == '{"added": 1, "colleges": 1}' and len(added()) == 6, got)
        c.psql(own("Alpha College", "BIOL C1000", "objective", 53000000000, "The college's newer objective."))
        check("(4) a college's own objectives, read later, are the newest read", val(
            "select outcomes ->> 0 from course_outcomes where college = 'Alpha College' and course_code = 'BIOL C1000' order by read_run desc limit 1;")
            == "The college's newer objective.")
        for role in ("anon", "authenticated"):
            ok, _, err = c.psql("select add_statewide_objectives();", "set role %s;" % role)
            check("(5) %s cannot run the function" % role, not ok and "permission denied" in err, err)
        ok, _, err = c.psql("begin;" + FORWARD + "commit;")
        check("(6) the file is safe to run twice", ok and len(added()) == 6, err)
        ok, _, err = c.psql("begin;" + ROLLBACK + "commit;")
        check("(6) the undo takes out these rows and the function, and no row of a college", ok and added() == []
              and val("select count(*) from course_outcomes;") == "3" and val("select "
              "to_regprocedure('public.add_statewide_objectives(integer)') is null;") == "t", err)
    finally:
        c.stop()


def main():
    check("the committed file is what the builder writes from the reference", S.migration(REFERENCE) == FORWARD)
    minute, hour = map(int, re.search(r"'statewide-objectives-nightly', '(\d+) (\d+) \* \* \*'", SCHEDULE).groups())
    lists = open(os.path.join(ROOT, "kb/migrations/2026-12-30_s881_outcome_statements_schedule.sql"), encoding="utf-8").read()
    after = int(re.search(r"'outcome-statements-nightly', '(\d+) 3 \* \* \*'", lists).group(1))
    check("(7) the nightly run stands before the unique lists' and clear of the other jobs and of minutes 08 to 20",
          hour == 3 and 20 < minute < after and minute not in (17, 27), (hour, minute, after))
    check("(7) a statewide row counts for no college's own collection", not LO.counts_toward_loaded(["statewide_template"]) and LO.counts_toward_loaded([]))
    against_postgres()
    bad = [r for r in results if not r[1]]
    for name, ok, why in results:
        print(("PASS " if ok else "FAIL ") + name + ("" if ok else "  [" + why[:500] + "]"))
    print("%d/%d passed" % (len(results) - len(bad), len(results)))
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
