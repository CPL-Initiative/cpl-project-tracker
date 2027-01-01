#!/usr/bin/env python3
"""The live half of the 551 ruled course moves, run in a throwaway Postgres (kb/_course_subject_moves_apply.py).

The committed SQL runs inside the migration runner's own nets (scripts/supabase_migrate.py, wrap()), on a table that holds the rows it was
written from, with people's rows beside them. (1) Every row lands as planned, nothing beside them moves, and the runner's backup holds
each before-row. (2) The re-key that follows leaves no row on an old number, and done_when reads as expected. (3) The undo map and then
the rollback put every row back, who saved it and when included. (4) A second run, a changed row and each later save by a person stop the
file, which names the row and no person, and changes nothing.

Every person here is invented. It needs Postgres binaries (see tests/library_publishing_sql_proof.py). With none it prints SKIP and exits 0.
Run: python3 tests/course_subject_moves_sql_proof.py
"""
import importlib.util
import json
import os
import sys

sys.dont_write_bytecode = True
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "kb"))
import _course_subject_moves_apply as A  # noqa: E402
from _two_course_moves import lit, read  # noqa: E402


def load(name, rel):
    spec = importlib.util.spec_from_file_location(name, os.path.join(ROOT, rel))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


Cluster = load("libproof", "tests/library_publishing_sql_proof.py").Cluster
R = load("supabase_migrate", "scripts/supabase_migrate.py")
SCHEMA = load("guarded", "tests/kb_curation_guarded_sql_proof.py").SCHEMA
WHO, results = "ana@example.org", []


def check(name, cond, why=""):
    results.append(cond)
    print(("PASS " if cond else "FAIL ") + name + ("" if cond else ": " + str(why)[-500:]))


def proof(c):
    sql, back, receipt = read(A.SQL), read(A.SQL_BACK), json.loads(read(A.RECEIPT))
    plan, alias = json.loads(read(A.M.PLAN)), {k: v["new_id"] for k, v in json.loads(read(A.MAP))["aliases"].items()}
    rows, was = receipt["rows"], [r for r in receipt["rows"] if r["before"]]
    single = next(r for r in rows if r["kind"] == "course")
    free = next(x["card"] for x in plan["recode"] if x["card"] in alias and not any(r["course_id"] == x["card"] for r in rows))
    home = next(x["home"] for x in plan["courses"] if "CN:" + x["control_number"] == single["course_id"])
    beside = [(free, "unified_title", "A Title", WHO), ("ZZZZ M1001", "merge_into", free, "x@bot"), ("ZZZZ M1002", "unified_title", "A Title", WHO),
              (single["course_id"], "discipline", "A Subject", WHO)]
    start = ("truncate public.kb_curation;\ninsert into public.kb_curation (course_id, field, value, reviewer_email, reviewed_at) values\n%s;\n" % ",\n".join(
        "(%s)" % ", ".join(map(lit, x)) for x in [(r["course_id"], r["field"], r["before"]["value"], r["before"]["saved_by"], r["before"]["saved_at"]) for r in was]
        + [b + ("2026-12-01T00:00:00+00:00",) for b in beside]))

    def one(q):
        ok, out, err = c.psql(q)
        assert ok, err
        return out

    def table():
        return one("select md5(jsonb_agg(to_jsonb(k) order by course_id, field)::text) from public.kb_curation k;")
    turn = [0]

    def run(text):
        turn[0] += 1
        declared, rewrites, why = R.declarations(text)
        return (False, "", why) if why else c.psql(R.wrap(text, declared, rewrites, "2027010112%04d" % turn[0]))

    def rekey(pairs):
        one("create temp table m(o text, n text); insert into m values %s; update public.kb_curation k set course_id = n from m where course_id = o;"
            "update public.kb_curation k set value = n from m where field in ('merge_into', 'honors_of') and value = o;"
            % ", ".join("(%s, %s)" % (lit(a), lit(b)) for a, b in pairs))

    def fresh(change=""):
        one(start + change)
        return table()
    base = fresh()
    aside = ("select md5(jsonb_agg(to_jsonb(k) order by course_id, field)::text) from public.kb_curation k where (course_id, field) in (%s);"
             % ", ".join("(%s, %s)" % (lit(b[0]), lit(b[1])) for b in beside))
    kept = one(aside)
    ok, _, err = run(sql)
    check("the file runs inside the runner's nets, %d rows" % len(rows), ok, err)
    now = {(a, b): (v, w) for a, b, v, w in json.loads(one("select jsonb_agg(jsonb_build_array(course_id, field, value, reviewer_email)) from public.kb_curation;"))}
    off = [r for r in rows if now.get((r["course_id"], r["field"])) != ((r["after"], A.M.COHORT) if r["after"] else None)]
    check("every row reads as planned, under the pass's own name", not off, off[:3])
    check("no row beside them moves, a person's included", one(aside) == kept)
    check("every row changed or removed is in the runner's backup", one("select count(*) from %s b;" % R._q(*R.backup_name("public", "kb_curation", "2027010112%04d" % turn[0]))) == str(len(was)))
    landed = table()
    ok, _, err = run(sql)
    check("a second run is refused, and changes nothing", not ok and "refused by the guard" in err and table() == landed, err)
    rekey(alias.items())
    done = json.loads(one(receipt["done_when"]["sql"] + ";"))
    check("after the re-key, done_when reads what the receipt expects", done == receipt["done_when"]["expect"], done)
    rekey([(n, o) for o, n in alias.items()])
    ok, _, err = run(back)
    check("the undo map and the rollback put every row back", ok and table() == base, err)

    first = was[0]
    at = "where course_id = %s and field = %s" % (lit(first["course_id"]), lit(first["field"]))
    add = "insert into public.kb_curation (course_id, field, value, reviewer_email, reviewed_at) values (%s, %s, %s, %s, now() + interval '1 day');"
    for name, change, words in (
            ("a row reads another value", "update public.kb_curation set value = 'ZZZZ M1003' %s;" % at, first["course_id"]),
            ("a person saved a row again", "update public.kb_curation set reviewer_email = %s %s;" % (lit(WHO), at), first["course_id"]),
            ("a row is gone", "delete from public.kb_curation %s;" % at, first["course_id"]),
            ("a person placed a course", add % (lit(single["course_id"]), "'merge_into'", "'ZZZZ M1003'", lit(WHO)), single["course_id"]),
            ("a person said a course belongs elsewhere", add % (lit(single["course_id"]), "'mid_member_confirm'", "'ZZZZ M1003'", lit(WHO)), single["course_id"]),
            ("a home was merged away", add % (lit(home), "'merge_into'", "'ZZZZ M1003'", lit(WHO)), home),
            ("a person saved a subject on a common course that is re-coded", add % (lit(free), "'discipline'", "'A Subject'", lit(WHO)), free)):
        before = fresh(change)
        ok, _, err = run(sql)
        check("refused when " + name + ", naming it and no person", not ok and "refused by the guard" in err and words in err and WHO not in err and table() == before, err)


def main():
    c = Cluster()
    if not c.start():
        print("SKIP - no Postgres binaries here (initdb, pg_ctl, psql); the proof runs where they are.")
        return 0
    try:
        ok, _, err = c.psql(SCHEMA)
        check("the table stands as the live one is shaped", ok, err)
        proof(c)
    finally:
        c.stop()
    print("%d of %d passed" % (sum(map(bool, results)), len(results)))
    return 0 if all(results) else 1


if __name__ == "__main__":
    sys.exit(main())
