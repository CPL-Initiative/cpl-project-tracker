#!/usr/bin/env python3
"""The fingerprint beside each program's CPL facts, and the display step that reads it, proven in a throwaway Postgres
(kb/migrations/2026-12-29_s880_program_display_facts_md5.sql, kb/_program_requirements_display_apply.py).

The table is built from its own committed files. The step's own code runs against it: request() below turns each request into
the SQL PostgREST makes of it, as the jobs' role. (1) the migration writes no row and opens nothing new to a visitor;
(2) the trigger's value is the one the step works out in Python, under any build's marks, whatever a writer sends;
(3) the step's first run fills the fingerprints and rewrites no display; (4) a build with one changed program rewrites one
row, and finding it opens no display; (5) a person's confirm still stands after all of it; (6) without the column the step
writes nothing and names the migration; (7) the undo leaves the table as it was.

It needs Postgres binaries (see tests/library_publishing_sql_proof.py). With none it prints SKIP and exits 0.

Run: python3 tests/program_display_facts_sql_proof.py
"""
import hashlib
import importlib.util
import json
import os
import re
import shutil
import sys
import tempfile
import urllib.error
import urllib.parse

sys.dont_write_bytecode = True
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "kb"))
import _program_requirements_display_apply as A  # noqa: E402


def load(name, rel):
    spec = importlib.util.spec_from_file_location(name, os.path.join(ROOT, rel))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def read(rel):
    return open(os.path.join(ROOT, rel), encoding="utf-8").read()


Cluster = load("libproof", "tests/library_publishing_sql_proof.py").Cluster
M = load("supabase_migrate", "scripts/supabase_migrate.py")
FORWARD, UNDO = read(A.MIGRATION), read(A.MIGRATION.replace(".sql", "_rollback.sql"))
T = "public.program_requirement_records"
STUBS = """do $$ begin
  if not exists (select 1 from pg_roles where rolname = 'anon') then create role anon nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then create role authenticated nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'service_role') then create role service_role nologin bypassrls; end if;
end $$;
grant usage on schema public to anon, authenticated, service_role;
create schema auth;
create function auth.jwt() returns jsonb language sql stable as $$ select '{}'::jsonb $$;
create function public.is_allowed_reviewer() returns boolean language sql stable as $$ select false $$;
create table public.program_source_registry (college text primary key, procedure jsonb);
"""
# The table as it stands live: its own files, then the column grants a visitor has since 2026-12-27.
TABLE = [read("chatbox/supabase_%s.sql" % x) for x in (
    "program_requirement_records", "program_record_verdicts", "program_requirement_records_index_columns_2026_10_17_s405")] + [
    "revoke select on %s from anon; grant select (college, control_number, display) on %s to anon;" % (T, T)]
STATE = """select jsonb_build_object(
  'columns', (select jsonb_agg(column_name || ' ' || data_type order by ordinal_position) from information_schema.columns
               where table_schema = 'public' and table_name = 'program_requirement_records'),
  'triggers', (select jsonb_agg(pg_get_triggerdef(oid) order by tgname) from pg_trigger where tgrelid = '%s'::regclass and not tgisinternal),
  'functions', (select jsonb_agg(oid::regprocedure::text || coalesce(proacl::text, '') order by oid::regprocedure::text) from pg_proc
                 where pronamespace = 'public'::regnamespace),
  'rows', (select jsonb_agg(jsonb_build_array(college, control_number, md5(display::text), checked, idx_fp, idx_display_here) order by 1)
             from %s));""" % (T, T)
results = []


def check(name, cond, why=""):
    results.append((name, bool(cond), why))


def lit(v):
    return "'%s'" % v.replace("'", "''")


def values(expr):
    return [json.loads('"%s"' % x) for x in re.findall(r'"((?:[^"\\]|\\.)*)"', expr)]


def request_of(c, seen):
    """The display step's request(method, path_qs, body) on this server; `seen` takes each (method, path)."""
    def request(method, path_qs, body=None):
        seen.append((method, urllib.parse.unquote(path_qs)))
        cols, where, tail = "", [], ""
        for name, v in urllib.parse.parse_qsl(path_qs.split("?", 1)[1], keep_blank_values=True):
            if name == "select":
                cols = ", ".join("%s as %s" % (re.sub(r"->>(\w+)$", r"->>'\1'", x.partition(":")[2] or x), x.partition(":")[0]) for x in v.split(","))
            elif name == "order":
                tail += " order by " + v.replace(".", " ")
            elif name == "limit":
                tail += " limit %d" % int(v)
            elif name == "or":
                college, same, after = values(v)
                where.append("(college > %s or (college = %s and control_number > %s))" % (lit(college), lit(same), lit(after)))
            else:
                op, _, x = v.partition(".")
                where.append("%s %s" % (name, {"eq": "= " + lit(x), "gt": "> " + lit(x), "gte": ">= " + lit(x), "is": "is " + x,
                                               "not": "is not null", "in": "in (%s)" % ", ".join(map(lit, values(x)))}[op]))
        if method == "GET":
            sql = "select %s from %s where %s%s" % (cols, T, " and ".join(where) or "true", tail)
        else:
            col, = body
            sql = "update %s set %s = b.%s from json_to_record(%s) as b(%s %s) where %s returning %s" % (
                T, col, col, lit(json.dumps(body)), col, "jsonb" if col == "display" else "text",
                " and ".join("program_requirement_records." + w for w in where), re.sub(r"(?<![\w.])(\w+)( as|->)", r"program_requirement_records.\1\2", cols))
        ok, got, err = c.psql("with q as (%s) select coalesce(json_agg(q), '[]') from q;" % sql, "set role service_role;")
        if not ok:
            raise urllib.error.HTTPError(path_qs, 400, 'Bad Request {"code":"42703","message":"%s"}' % err.split("ERROR:  ")[-1].split("\n")[0], None, None)
        return json.loads(got)
    return request


# Large values Postgres keeps out of line, as the live ones are, and text a JSON printer can get wrong.
ODD = {"é": 1, "zz": "a \"quote\", a \\ and a tab\t and a line\n", "a": [1, 2.5, 12.0, 0.1, -3, None, True, {}], "bb": {"y": [], "x": "…✓", "aaa": 0},
       "ab": "", "aa": "\u0007\u007f", "n": 12345678901234567890}


def facts(i, note=""):
    wide = "".join(hashlib.sha256(b"%d %d" % (i, j)).hexdigest() for j in range(120))
    return dict(ODD, i=i, note=note, wide=wide, counts={"here": i}, checks={"arithmetic": "ok", "reviewer": "none"})


def main():
    c = Cluster()
    c.db = "program_display_facts_proof_%d" % os.getpid()
    if not c.start():
        print("SKIP - no Postgres binaries here (initdb, pg_ctl, psql); the proof runs where they are.")
        return 0
    turn, tmp = [0], tempfile.mkdtemp()

    def one(sql, setup=""):
        ok, got, err = c.psql(sql, setup)
        return got if ok else "ERROR " + err

    def migrate(sql):
        turn[0] += 1
        rows, rewrites, why = M.declarations(sql)
        return (False, "", why) if why else c.psql(M.wrap(sql, rows, rewrites, "202612291200%02d" % turn[0]))

    def step(build, displays, name, lose=0):
        """One run of the display step: the receipt's rows are every key with its new facts, under this build's marks.
        Its first `lose` writes land and lose their answers."""
        rows = [{"college": k[0], "control_number": k[1], "display": dict(d, build=build, built="2026-12-29")} for k, d in displays.items()]
        path = os.path.join(tmp, name)
        open(path, "w").write("a receipt\n")
        seen, answer = [], None

        def request(method, path_qs, body=None):
            got = answer(method, path_qs, body)
            if method == "PATCH" and sum(m == "PATCH" for m, _ in seen) <= lose:
                raise TimeoutError("timed out")
            return got
        answer = request_of(c, seen)
        rec = A.apply(rows, build, path, name, request=request, sleep=lambda s: None, log=lambda *a: None)
        return rec, seen

    versions = "select json_object_agg(college || '|' || control_number, xmin::text || ' ' || ctid::text) from %s;" % T
    toast = "select pg_relation_size(reltoastrelid) from pg_class where oid = '%s'::regclass;" % T
    opened = "select toast_blks_hit + toast_blks_read from pg_statio_user_tables where relid = '%s'::regclass;" % T
    try:
        for sql in [STUBS] + TABLE:
            ok, _, err = c.psql(sql)
            check("the table's own files load", ok, err)
        keys = [("College %s" % "ABC"[i % 3], "%05d" % i) for i in range(24)] + [('Coll, "Odd" (Two).', "00001"), ("Women's College", "N'1")]
        old = {k: facts(i) for i, k in enumerate(keys)}
        bare = keys[5]
        c.psql("insert into %s (college, control_number, program_title, measure, record, checks, display) values %s;" % (T, ", ".join(
            "(%s, %s, 'A program', 'units', '{\"program\": {}, \"blocks\": []}', '{}', %s)" % (lit(k[0]), lit(k[1]), "null" if k == bare else
                lit(json.dumps(dict(d, build="aaaaaaaaaaaa", built="2026-12-01"))) + "::jsonb") for k, d in old.items())))
        # A person's confirm, as the page files it; the row's next write carries it onto the row.
        c.psql("insert into public.program_record_verdicts (college, control_number, verdict, requirements_fp, checked_after, by_email) "
               "select college, control_number, 'confirm', idx_fp, true, 'reviewer@example.org' from %s where control_number = '00002'; update %s "
               "set checks = '{\"coverage\": true, \"invented\": true, \"arithmetic\": \"equal\"}' where control_number = '00002';" % (T, T))
        checked = one("select checked from %s where control_number = '00002';" % T)
        stood, versions_0 = one(STATE), one(versions)
        check("the table holds its %d rows, one confirmed by a person" % len(keys), len(json.loads(stood)["rows"]) == len(keys) and checked == "t", stood[:200] + checked)

        # (6) first, as it stands today: the step without the column.
        rec, seen = step("bbbbbbbbbbbb", old, "none")
        check("without the column the step writes nothing and names the migration", rec["state"] == "not started" and len(seen) == 1
              and "apply %s first" % A.MIGRATION in rec["errors"][0]["error"] and one(versions) == versions_0, rec["errors"])

        # (1) the migration, in the runner's own nets.
        ok, got, err = migrate(FORWARD)
        check("the migration applies", ok, err or got)
        check("it writes no row and fills nothing", one(versions) == versions_0 and one("select count(display_facts_md5) from %s;" % T) == "0")
        check("a visitor may not read the column, nor anyone call the function", one("select display_facts_md5 from %s;" % T, "set role anon;").startswith("ERROR")
              and one("select string_agg(r, ',') from unnest(array['anon','authenticated','service_role']) r where has_function_privilege(r, 'public.program_display_facts_md5()', 'execute');") == "")
        ok, _, err = migrate(FORWARD)
        check("it may be applied twice", ok and one(versions) == versions_0, err)

        # (3) the first run: fingerprints filled, no display rewritten, though the first fill's answer is lost.
        size = one(toast)
        rec, seen = step("bbbbbbbbbbbb", {k: d for k, d in old.items() if k != bare}, "fill", lose=1)
        check("the first run fills each fingerprint and has nothing to write, a lost answer or not", rec["state"] == "confirmed" and rec["filled"] == rec["already"] == len(keys) - 1
              and rec["planned"] == 0 and rec["rollback"]["to_null"] == [] and one("select count(*) from %s where display_facts_md5 is null;" % T) == "1", rec)
        check("it rewrites no display: their storage has not grown by a byte", one(toast) == size and int(size) > 100000, (size, one(toast)))
        # (2) Postgres's value is Python's for every row, odd names and text included.
        got = json.loads(one("select json_object_agg(college || '|' || control_number, display_facts_md5) from %s where display is not null;" % T))
        check("the trigger's value is the one the step works out", got == {"|".join(k): A.facts_md5(d) for k, d in old.items() if k != bare}, str(got)[:300])

        # (4) a new build: one program changed, one gains its first figures, every other row's facts are the same.
        new = dict(old)
        new[keys[7]] = facts(7, "a new credential")
        was = json.loads(one(versions))
        rec, seen = step("cccccccccccc", new, "changed")
        now = json.loads(one(versions))
        check("a build with one changed program and one new one rewrites those two rows and no other",
              {k for k in now if now[k] != was[k]} == {"|".join(keys[7]), "|".join(bare)} and rec["written"] == 2 and rec["already"] == len(keys) - 2, rec)
        check("its record sends one back to the build it held and one to no figures", rec["rollback"]["reapply"] == {"aaaaaaaaaaaa": ["|".join(keys[7])]}
              and rec["rollback"]["to_null"] == ["|".join(bare)], rec["rollback"])
        check("a row left alone keeps its older mark", one("select display->>'build' from %s where control_number = '00003';" % T) == "aaaaaaaaaaaa")
        blocks = int(one(opened))
        rec, seen = step("dddddddddddd", new, "same")
        check("a build that changes nothing writes nothing and opens no display", rec["planned"] == 0 and json.loads(one(versions)) == now
              and int(one(opened)) == blocks, (rec["planned"], blocks, one(opened)))
        one("select display->>'build' from %s;" % T)
        check("the same count sees a read that does open them", int(one(opened)) > blocks)

        # (2) again: the marks are not facts, a writer's own value never stands, and no write of another column touches it.
        fp = "select display_facts_md5 from %s where control_number = '00003';" % T
        held = one(fp)
        one("update %s set display = display || '{\"build\": \"eeeeeeeeeeee\", \"built\": \"2027-01-01\"}' where control_number = '00003';" % T)
        check("a new mark on the same facts is the same fingerprint", one(fp) == held and len(held) == 32, one(fp))
        one("update %s set display_facts_md5 = 'made up' where control_number = '00003';" % T)
        check("a value a writer sends is replaced by the right one", one(fp) == held, one(fp))
        one("update %s set program_title = 'Another title' where control_number = '00003';" % T)
        check("a write that names neither column leaves it", one(fp) == held)
        one("update %s set display = jsonb_set(display, '{note}', '\"changed outside any build\"') where control_number = '00003';" % T)
        check("facts changed outside any build change it", one(fp) not in (held, "") and not one(fp).startswith("ERROR"), one(fp))
        for v in ("null", "'[1]'", "'\"text\"'", "'null'"):
            got = one("update %s set display = %s where control_number = '00003' returning coalesce(display_facts_md5, 'none');" % (T, v))
            check("only a row with no display has no fingerprint (%s)" % v, got == "none" if v == "null" else re.fullmatch("[0-9a-f]{32}", got), got)
        # What the step may not put back it leaves alone: this row now holds a display that names no build.
        rec, seen = step("dddddddddddd", new, "unmarked")
        check("a display that names no build is left as it is and named", rec["planned"] == 0 and [e["key"] for e in rec["errors"]] == [k for k in map("|".join, keys) if k.endswith("|00003")]
              and one("select display from %s where control_number = '00003';" % T) == "null", rec["errors"])

        # (5) and (7)
        check("the person's confirm stands", one("select checked, checked_by from %s where control_number = '00002';" % T) == "t|reviewer@example.org")
        before = json.loads(one(STATE))
        ok, _, err = migrate(UNDO)
        after = json.loads(one(STATE))
        first = json.loads(stood)
        check("the undo leaves the columns, triggers and functions that stood before", ok and all(after[k] == first[k] for k in ("columns", "triggers", "functions")), err)
        check("the undo changes no row", after["rows"] == before["rows"])
        ok, _, err = migrate(UNDO)
        check("the undo may run twice, and the migration applies again after it", ok and migrate(FORWARD)[0], err)
    finally:
        c.stop()
        shutil.rmtree(tmp, ignore_errors=True)
    bad = [r for r in results if not r[1]]
    for name, _, why in bad:
        print("FAIL: %s\n      %s" % (name, str(why)[:600]))
    print("%s: program display facts proof (%d of %d checks)" % ("FAIL" if bad else "ok", len(results) - len(bad), len(results)))
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
