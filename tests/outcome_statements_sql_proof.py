#!/usr/bin/env python3
"""Each outcome statement stands once, counted by the courses or programs that use it (S881, 2026-12-30).

WHY. College Collections' two unique lists printed one row for each course or program, so one statement repeated. The
migration folds them into public.outcome_statements. This holds the file itself to what Sam asked for:
  (1) the wording rule, read from the SQL file and never restated here: "1. Analyze", "a) Analyze", a bullet and capitals
      with a full stop fold into one, and two statements that differ by a word stay apart;
  against a throwaway Postgres, over invented rows:
  (2) a statement stands once with the spelling most courses or programs use, one vote each, its count of courses and of colleges; one course's two
      outlines, or one statement twice in a course, count once; objectives and empty lines stay out;
  (3) used_ids holds as many as used_in, the newest outline speaks for a course, and first_names stops at 8;
  (4) a second refresh writes nothing, a changed source writes only its own rows, and a statement no source holds goes;
  (5) a source that reads empty raises and leaves the rows as they were;
  (6) a visitor reads the table, writes nothing and cannot run the refresh; the service role can run it;
  (7) the file applies through the runner's own safety nets, twice, and the rollback leaves neither table nor function.

With no Postgres binaries, (1) still runs and the rest prints SKIP.
Run: python3 tests/outcome_statements_sql_proof.py
"""
import importlib.util
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MIG = os.path.join(ROOT, "kb/migrations/2026-12-30_s881_outcome_statements")
FORWARD, ROLLBACK, SCHEDULE = (open(MIG + s, encoding="utf-8").read() for s in (".sql", "_rollback.sql", "_schedule.sql"))
SAME = ["1. Analyze a primary source.", "a) Analyze a primary source.", "• Analyze a primary source.",
        "ANALYZE A PRIMARY  SOURCE .", "Analyze a primary source", "(12) analyze a primary source;"]
APART = ["Analyze a secondary source.", "Analyze primary source.", "A primary source."]


def load(name, path):
    spec = importlib.util.spec_from_file_location(name, os.path.join(ROOT, path))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


results = []


def check(name, cond, why=""):
    results.append((name, bool(cond), str(why)))


def expression(mark, end):
    """The SQL expression the file marks with /* mark */, as it stands there."""
    return re.search(r"/\* %s \*/ (.+?) as %s\b" % (mark, end), FORWARD, re.S).group(1)


def in_python(line):
    """The file's own three patterns, run by Python: spaces, the mark at the head, the marks at the end."""
    spaces, head = re.findall(r"'((?:\\s\+)|(?:\^.+?))'", expression("wording", "t2"))
    tail = re.search(r"'(\[.+?\]\+\$)'", expression("folded", "fold")).group(1)
    return re.sub(tail, "", re.sub(head, "", re.sub(spaces, " ", line).strip(" "), count=1)).lower()


STUBS = """
do $$ begin
  if not exists (select 1 from pg_roles where rolname = 'anon') then create role anon nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then create role authenticated nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'service_role') then create role service_role nologin bypassrls; end if;
end $$;
create extension if not exists pg_trgm;
grant usage on schema public to anon, authenticated, service_role;
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;
create table public.course_outcomes (id bigint generated always as identity primary key, college text not null,
  course_code text not null, course_title text, outcomes jsonb not null, kind text not null default 'slo');
create table public.program_requirement_records (college text not null, control_number text not null, program_title text not null,
  award text, record jsonb not null, primary key (college, control_number));
"""


def lit(v):
    return "$j$%s$j$" % (v if isinstance(v, str) else json.dumps(v, ensure_ascii=False))


def course(college, code, title, outs, kind="slo"):
    return "insert into public.course_outcomes (college, course_code, course_title, outcomes, kind) values (%s, %s, %s, %s, '%s');" % (
        lit(college), lit(code), lit(title), lit(outs), kind)


def program(college, number, title, award, outs):
    return "insert into public.program_requirement_records values (%s, %s, %s, %s, %s);" % (
        lit(college), lit(number), lit(title), lit(award), lit({"program": {"outcomes": outs}}))


def against_postgres():
    lib = load("libproof", "tests/library_publishing_sql_proof.py")
    runner = load("runner", "scripts/supabase_migrate.py")
    c = lib.Cluster()
    c.db = "outcome_statements_proof_%d" % os.getpid()
    if not c.start():
        print("SKIP the database half: no Postgres server or binaries reachable")
        c.stop()
        return
    val = lambda q: c.psql(q)[1]
    row = lambda words: json.loads(val("select coalesce(jsonb_agg(to_jsonb(s)), '[]') from outcome_statements s where lower(statement) like '%s%%';" % words))
    try:
        rows = [course("Alpha College", "HIST %d" % i, "History %d" % i, [s]) for i, s in enumerate(SAME)]
        rows += [course("Beta College", "HIST 9", "World History", [SAME[0], SAME[4], "  ", "..."]),
                 course("Beta College", "HIST 9", "World History, revised", [SAME[4]]),
                 course("Beta College", "HIST 8", "Research", APART),
                 course("Beta College", "HIST 7", "Aims", ["An aim of the course."], "objective")]
        rows += [course("Gamma College", "DRFT 1", "Drafting, outline %d" % i, ["Read a blueprint."]) for i in range(3)]
        rows += [course("Gamma College", "DRFT %d" % i, "Drafting", ["READ A BLUEPRINT"]) for i in (2, 3)]
        rows += [course("Gamma College", "ART %02d" % i, "Art", ["Draw from life."]) for i in range(11)]
        rows += [program("Alpha College", "00001", "Welding", "A.S. Degree", ["Work safely.", "1) Work safely"]),
                 program("Beta College", "00001", "Welding", "Certificate", ["WORK SAFELY"]),
                 program("Beta College", "00002", "Baking", "Certificate", None)]
        ok, _, err = c.psql(STUBS + "\n".join(rows))
        check("the stubs load", ok, err)
        wrapped = runner.wrap(FORWARD, {}, set(), "20261230000001")
        ok, _, err = c.psql(wrapped)
        check("(7) the file applies through the runner's safety nets", ok, err)

        got = row("analyze a primary")
        check("(1)(2) the six spellings are one statement, in the spelling most courses use",
              len(got) == 1 and got[0]["statement"] == "Analyze a primary source.", got)
        s = got[0] if got else {}
        check("(2) it counts seven courses at two colleges: two outlines of one course, and a repeat inside one, count once",
              s.get("used_in") == 7 and s.get("colleges") == 2, s)
        newest = val("select max(id) from course_outcomes where course_code = 'HIST 9';")
        check("(3) used_ids holds one id for each course, the newest outline's", len(s.get("used_ids", [])) == 7
              and s["used_ids"][-1] == int(newest) and s["first_names"][-1] == ["HIST 9", "World History, revised", "Beta College"], s)
        draft = row("read a blueprint")
        check("(2) a course has one vote on the spelling: three outlines of one course do not outvote two other courses",
              len(draft) == 1 and draft[0]["statement"] == "READ A BLUEPRINT" and draft[0]["used_in"] == 3, draft)
        art = row("draw from life")[0]
        check("(3) the first names stop at 8 and the ids do not", len(art["first_names"]) == 8 and len(art["used_ids"]) == 11 == art["used_in"], art)
        check("(3) everywhere, as many ids as the count says", val("select count(*) from outcome_statements where jsonb_array_length(used_ids) <> used_in;") == "0")
        check("(1) statements that differ by a word stay apart", val(
            "select count(*) from outcome_statements where kind = 'slo';") == "6", val("select statement from outcome_statements;"))
        check("(2) no objective and no empty line", val("select count(*) from outcome_statements where statement ~* 'aim' or btrim(statement) in ('', '...');") == "0")
        p = row("work safely")
        check("(2) programs the same way, a control number told apart by its college", len(p) == 1 and p[0]["kind"] == "plo" and p[0]["used_in"] == 2
              and p[0]["used_ids"] == [["Alpha College", "00001"], ["Beta College", "00001"]] and p[0]["first_names"][0] == ["Welding", "A.S. Degree", "Alpha College"], p)

        stamp = "select string_agg(xmin::text || ctid::text, ',' order by kind, statement_key) from outcome_statements;"
        before = val(stamp)
        ran = lambda: json.loads(val("select refresh_outcome_statements();") or "{}")
        n = ran()
        check("(4) a refresh with nothing new writes no row", (n.get("new"), n.get("changed"), n.get("gone")) == (0, 0, 0) and val(stamp) == before, n)
        c.psql(course("Delta College", "HIST 1", "History", [SAME[2], "Name a new thing."]) + "delete from course_outcomes where course_code = 'HIST 8';")
        n = ran()
        check("(4) a changed source writes only its own rows", (n.get("new"), n.get("changed"), n.get("gone")) == (1, 1, 3) and row("analyze a primary")[0]["used_in"] == 8, n)
        before = val(stamp)
        ok, _, err = c.psql("begin; delete from course_outcomes; select refresh_outcome_statements(); commit;")
        check("(5) a source that reads empty raises, and the rows stand", not ok and "nothing was changed" in err and val(stamp) == before, err)

        check("(6) a visitor reads every row", c.psql("select count(*) from outcome_statements;", "set role anon;")[1] == val("select count(*) from outcome_statements;") != "0")
        for role in ("anon", "authenticated"):
            for what, sql in (("write", "delete from outcome_statements;"), ("run the refresh", "select refresh_outcome_statements();")):
                ok, _, err = c.psql(sql, "set role %s;" % role)
                check("(6) %s cannot %s" % (role, what), not ok and "permission denied" in err, err)
        ok, _, err = c.psql("select refresh_outcome_statements();", "set role service_role;")
        check("(6) the service role runs the refresh", ok, err)

        ok, _, err = c.psql("begin;" + FORWARD + "commit;")
        check("(7) the file is safe to run twice", ok, err)
        ok, _, err = c.psql("begin;" + ROLLBACK + "commit;")
        check("(7) the rollback leaves neither table nor function", ok and val(
            "select to_regclass('public.outcome_statements') is null and to_regprocedure('public.refresh_outcome_statements()') is null;") == "t", err)
    finally:
        c.stop()


def main():
    folds = {in_python(s) for s in SAME}
    check("(1) the file's patterns fold the six spellings into one", folds == {"analyze a primary source"}, folds)
    check("(1) and keep statements that differ by a word apart", len(folds | {in_python(s) for s in APART}) == 1 + len(APART), [in_python(s) for s in APART])
    minute, hour = re.search(r"'outcome-statements-nightly', '(\d+) (\d+) \* \* \*'", SCHEDULE).groups()
    check("the nightly job keeps clear of minutes 08 to 20 and of the jobs at 3:17 and 3:27", not 8 <= int(minute) <= 20 and (hour, minute) != ("3", "27"), (hour, minute))
    against_postgres()
    bad = [r for r in results if not r[1]]
    for name, ok, why in results:
        print(("PASS " if ok else "FAIL ") + name + ("" if ok else "  [" + why[:600] + "]"))
    print("%d/%d passed" % (len(results) - len(bad), len(results)))
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
