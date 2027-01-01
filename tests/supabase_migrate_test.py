#!/usr/bin/env python3
"""The runner-applied migration (scripts/supabase_migrate.py) applies only a committed
.sql file under the repo's SQL folders, under a snake_case name, and records it in the
migrations ledger the way apply_migration does. Sam, 2026-10-13: "Build the runner with
or without my approvals". No network: the pure functions, and the safety nets against a local
Postgres where one can start.

Run from repo root: python3 tests/supabase_migrate_test.py
"""
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "scripts"))
import supabase_migrate as M  # noqa: E402

failures, n = [], [0]


def check(cond, msg):
    n[0] += 1
    print(("  ok   " if cond else "  FAIL ") + msg)
    if not cond:
        failures.append(msg)


t = M.parse_trigger("# a comment\nfile=chatbox/supabase_course_outcomes.sql\nname = course_outcomes_table\n")
check(t == {"file": "chatbox/supabase_course_outcomes.sql", "name": "course_outcomes_table"},
      "the trigger reads key=value lines, comments and spaces aside")
yes = lambda p: True  # noqa: E731
check(M.check_trigger(t, yes) is None, "a .sql under chatbox/ with a snake_case name may run")
check(M.check_trigger({"file": "../etc/x.sql", "name": "abc"}, yes)
      and M.check_trigger({"file": "/tmp/x.sql", "name": "abc"}, yes)
      and M.check_trigger({"file": "docs/x.sql", "name": "abc"}, yes)
      and M.check_trigger({"file": "chatbox/x.txt", "name": "abc"}, yes),
      "a path outside the SQL folders, climbing out, absolute, or not .sql is refused")
check(M.check_trigger({"file": "chatbox/x.sql", "name": "Bad Name"}, yes)
      and M.check_trigger({"file": "chatbox/x.sql", "name": "x"}, yes),
      "a name that is not snake_case is refused")
check(M.check_trigger({"file": "chatbox/missing.sql", "name": "abc"}, lambda p: False),
      "a file that is not committed is refused")
check(M.check_trigger(dict(t, project="budget-support"), yes) is None
      and M.project_ref(dict(t, project="budget-support")) == "mdxutmbpoqjtdcwjscux"
      and M.project_ref(t) == "hvuwhnbuahrtptokpqfh",
      "project= names the budget project; with none the trigger runs on Work Plan")
check(M.check_trigger(dict(t, project="some-other-ref"), yes)
      and M.check_trigger(dict(t, project="hvuwhnbuahrtptokpqfh"), yes),
      "a project outside the allowlist, or a raw ref, is refused")
sql = "create table t (a text); -- it's a comment with $x$ in it"
led = M.ledger_sql("20261013150000", "course_outcomes_table", sql)
tag = led.split("array[$")[1].split("$")[0]
check(led.startswith("insert into supabase_migrations.schema_migrations (version, name, statements, created_by)")
      and "'20261013150000', 'course_outcomes_table'" in led and ("$%s$%s$%s$" % (tag, sql, tag)) in led
      and "on conflict (version) do nothing" in led,
      "the ledger row carries the version, the name and the file as its one statement, dollar-quoted")

# A file that names a check receipt runs only beside a receipt for this file and this payload (COBIx on #3315,
# 2026-11-14 18:47Z: "have --check write a small receipt ... and have the runner refuse the .apply line unless a
# receipt for the current head exists"). The Honors rows migration names one; every other file is untouched.
import hashlib  # noqa: E402
import json  # noqa: E402
import tempfile  # noqa: E402

check(M.check_receipt("insert into t values (1);", "/nonexistent") is None,
      "a file that names no check receipt is not read for one")
HEAD = "a" * 40
TRIG = "kb/migrations/x.sql"
with tempfile.TemporaryDirectory() as td:
    os.makedirs(os.path.join(td, "kb", "out"))
    pay = os.path.join(td, "kb", "payload.json")
    open(pay, "w").write('{"a": 1}')
    body = "-- requires-check-receipt: kb/out/check_receipt.json\ninsert into t values (1);\n"
    rp = os.path.join(td, "kb", "out", "check_receipt.json")

    def cr(sql_text=body, head=HEAD, trig=TRIG):
        return M.check_receipt(sql_text, td, trig, head)
    check(cr() and "not committed" in cr(), "a file that names a receipt is refused while the receipt is missing")

    def write(sql_text, payload_text, head=HEAD, sql_path=TRIG, payload_key="kb/payload.json"):
        json.dump({"sql": sql_path, "sql_sha256": hashlib.sha256(sql_text.encode()).hexdigest(),
                   "origin_main_head": head,
                   "payload": {payload_key: hashlib.sha256(payload_text.encode()).hexdigest()}}, open(rp, "w"))
    write(body, '{"a": 1}')
    check(cr() is None, "a receipt naming this file, this payload and main's head lets it run")
    write(body + "-- edited\n", '{"a": 1}')
    check(cr() and "another version" in cr(), "a receipt written for another version of the file is refused")
    write(body, '{"a": 2}')
    check(cr() and "has moved" in cr(), "a receipt whose payload has moved since (a daily run, a merge of main) is refused")
    write(body, '{"a": 1}')
    check(cr(head="b" * 40) and "main is at" in cr(head="b" * 40),
          "main moved after the check (a cron between --check and the apply), the branch's payload unchanged: refused")
    check(cr(head=None) and "unreadable" in cr(head=None), "main's head unreadable at the apply: refused")
    write(body, '{"a": 1}', sql_path="kb/migrations/other.sql")
    check(cr() and "not the trigger's" in cr(), "a receipt written for another file than the trigger's is refused")
    json.dump({"sql": TRIG, "sql_sha256": hashlib.sha256(body.encode()).hexdigest(), "origin_main_head": HEAD},
              open(rp, "w"))
    check(cr() and "names no payload" in cr(), "a receipt that names no payload is refused")
    write(body, '{"a": 1}', payload_key="../outside.json")
    check(cr() and "has moved" in cr(), "a payload path that climbs out of the repo is refused")
    os.symlink(pay, os.path.join(td, "kb", "link.json"))
    os.makedirs(os.path.join(td, "elsewhere"))
    outside = tempfile.mkdtemp()
    open(os.path.join(outside, "p.json"), "w").write('{"a": 1}')
    os.symlink(os.path.join(outside, "p.json"), os.path.join(td, "kb", "out.json"))
    write(body, '{"a": 1}', payload_key="kb/out.json")
    check(cr() and "has moved" in cr(), "a payload symlink that points outside the repo is refused")
    check(cr(body.replace("kb/out/", "../")), "a receipt path that climbs out is refused")
    near = body.replace("-- requires-check-receipt:", "-- Requires-Check-Receipt:")
    check(M.check_receipt(near, td, TRIG, HEAD) and "form the runner does not read" in M.check_receipt(near, td, TRIG, HEAD),
          "a near-miss spelling of the header line refuses rather than skipping the check")
    check(M.check_receipt("-- requires check receipt kb/x.json\nselect 1;", td, TRIG, HEAD),
          "a header line without the colon form refuses too")
    check(M.check_receipt("-- requires-checks-receipt: kb/out/check_receipt.json\nselect 1;", td, TRIG, HEAD),
          "a plural near-miss (requires-checks-receipt) refuses too")
    req = M.REQUIRES_RECEIPT[0]
    why = M.check_receipt("insert into t values (1);", td, req, HEAD)
    check(why and "must carry a check receipt" in why,
          "a file on the runner's list refuses when its header line is deleted")
rows_sql = os.path.join(ROOT, "kb", "migrations", "2026-11-14_s653_honors_of_rows.sql")
if os.path.exists(rows_sql):
    src = open(rows_sql, encoding="utf-8").read()
    check(M.RECEIPT_LINE.search(src) and len([ln for ln in src.splitlines() if M.RECEIPT_NEAR.search(ln)]) == 1,
          "the Honors rows migration names its check receipt once, in the exact form")

# COBIx on #4043 (S760): the workflow applies only a commit that came from a merged PR into main, never a direct push.
_wf = open(os.path.join(ROOT, ".github", "workflows", "supabase-migrate.yml"), encoding="utf-8").read()
_gate = _wf[_wf.index("\n  gate:"):_wf.index("\n  apply:")]
check("commits/$GITHUB_SHA/pulls" in _gate and 'select(.merged_at != null and .base.ref == "main")' in _gate
      and "pull-requests: read" in _gate and _gate.index("merged_at") < _gate.index('echo "go=1"'),
      "a push of .apply applies only when its commit came from a merged PR into main (a direct push applies nothing)")
_on = _wf[_wf.index("\non:"):_wf.index("\npermissions:")]
check("branches: [main]" in _on and "claude/**" not in _on,
      "the workflow runs on main only, never on a claude/** push")

# The safety nets (Sam, S760, 2026-12-01): one transaction, a backup first, the declared count, no drop or truncate.
rows, rw, why = M.declarations("-- declared-rows: public.kb_curation 373\n-- declared-rows: course_outcomes 2\n-- rewrites: public.t\nselect 1;")
check(why is None and rows == {("public", "kb_curation"): 373, ("public", "course_outcomes"): 2} and rw == {("public", "t")},
      "the header declares rows per table (an unqualified table is public) and the rewrites it allows")
check(M.declarations("-- declared-rows: 373\n")[2] and M.declarations("-- declared-rows: a.b 1\n-- declared-rows: a.b 2\n")[2],
      "a bare count, or a table declared twice, is refused (the count names its table)")
for body, word in (("begin;\ndelete from t;\ncommit;", "BEGIN"), ("delete from t; COMMIT;", "COMMIT"),
                   ("start transaction; select 1;", "START TRANSACTION"), ("select 1;\n  rollback ;", "ROLLBACK")):
    why = M.transaction_control(body)
    check(why and word in why, "a file with its own %s is refused: the runner owns the transaction" % word)
check(M.transaction_control("-- begin;\n/* commit; */ select 'begin; commit;';\ndo $$ begin perform 1; end $$;\n"
                            "create function f() returns int language plpgsql as $f$ begin return 1; end $f$;") is None,
      "begin and commit inside a comment, a string or a dollar-quoted body are not transaction control")
check(len(M.backup_name("public", "x" * 70, "20261201120000")[1]) <= 63, "a backup table name fits Postgres's 63 characters")
W = M.wrap("delete from t where id = 1", {("public", "t"): 1}, set(), "20261201120000")
check(W.startswith("begin;") and W.rstrip().endswith("commit;") and W.count("begin;") == 1
      and "pg_stat_xact_user_tables" in W and "relfilenode" in W and "before update or delete" in W,
      "the wrap is one transaction: snapshot, backup trigger, the file, the count and drop checks, commit")

# An add-only load declares a maximum (Sam, 2026-12-01, 2:59 and 3:01 PM PT, relayed by COBIx): `<schema.table> <N> max`
# accepts 0..N, names each skipped row, and sends rows past N to public.load_overflow. Every other file keeps exact counts.
rows, rw, why = M.declarations("-- declared-rows: public.subjects 148 max\n-- declared-rows: public.t 2\nselect 1;")
check(why is None and rows == {("public", "subjects"): 148, ("public", "t"): 2}
      and M.max_tables("-- declared-rows: public.subjects 148 max\n-- declared-rows: public.t 2\n") == {("public", "subjects")},
      "a `max` line reads its table and ceiling; an exact line beside it stays exact")
check(M.declarations("-- declared-rows: public.t 3 maximum\n")[2] and M.declarations("-- declared-rows: public.t max 3\n")[2],
      "a `max` line in any other form is refused, never read as exact")
ADD = "-- declared-rows: public.c 3 max\ninsert into c (subj, college, title) values ('MATH', 'A', 'x; y'), ('ENGL', 'A', 'e'), ('HIST', 'A', 'h')\n  on conflict (subj, college) do nothing;"
keys, why = M.insert_only(ADD, M.max_tables(ADD))
check(why is None and keys == {("public", "c"): ("subj", "college")},
      "a `max` file whose INSERT ends `on conflict (<key>) do nothing` runs, keyed by those columns")
check(M.insert_only("insert into c values (1) on conflict (subj) do update set title = 'x';", set()) == ({}, None),
      "a file with no `max` line is not read for add-only (its exact count governs)")
for body, word in (("update c set title = 'x' where subj = 'MATH';", "UPDATE"),
                   ("delete from c where subj = 'MATH';", "DELETE"),
                   ("truncate u;", "TRUNCATE"), ("drop table u;", "DROP"), ("alter table u add column z int;", "ALTER"),
                   ("merge into u using c on false when not matched then do nothing;", "MERGE"),
                   ("do $$ begin delete from c; end $$;", "dollar-quoted"),
                   ("select 1;\ncreate function f() returns int language sql as 'select 1';", "CREATE FUNCTION")):
    why = M.insert_only(ADD + "\n" + body, M.max_tables(ADD))[1]
    check(why and word in why, "a `max` file that also carries %s is refused before it runs" % word)
up = ADD.replace("do nothing", "do update set title = excluded.title")
why = M.insert_only(up, M.max_tables(up))[1]
check(why and "ON CONFLICT DO UPDATE" in why, "a `max` file whose INSERT is an upsert (ON CONFLICT DO UPDATE) is refused")
check(M.insert_only("-- update the doc; delete nothing\n" + ADD + "\nselect 'drop table u';", M.max_tables(ADD))[1] is None,
      "UPDATE, DELETE or DROP in a comment or a string does not refuse an add-only file")
for body, word in (("insert into c values ('A', 'B', 'c');", "on conflict"),
                   ("insert into c values ('A', 'B', 'c') on conflict do nothing;", "on conflict"),
                   ("insert into c values ('A', 'B', 'c') on conflict on constraint c_pkey do nothing;", "on conflict"),
                   ('insert into "c" values (\'A\', \'B\', \'c\') on conflict (subj, college) do nothing;', "no INSERT INTO it"),
                   ("select 1;", "no INSERT INTO it")):
    f = "-- declared-rows: public.c 1 max\n" + body
    why = M.insert_only(f, M.max_tables(f))[1]
    check(why and word in why, "a `max` file with no conflict target the runner can read is refused: %s" % body[:48])
f = ("-- declared-rows: public.c 2 max\ninsert into c values ('A', 'B', 'c') on conflict (subj, college) do nothing;\n"
     "insert into c values ('D', 'E', 'f') on conflict (subj) do nothing;")
check("different conflict keys" in (M.insert_only(f, M.max_tables(f))[1] or ""),
      "two INSERTs into one `max` table with different conflict keys are refused")
check(M.literal_rows(ADD, ("public", "c")) == 3 and M.static_overflow(ADD) == [],
      "the static check counts a literal VALUES list (a semicolon inside a string aside) and passes it at its max")
over = ADD.replace("('HIST', 'A', 'h')", "('HIST', 'A', 'h'), ('ARTS', 'A', 'a')")
check(M.static_overflow(over) and "lists 4 rows in VALUES and declares at most 3" in M.static_overflow(over)[0],
      "the static check fails a VALUES file listing N+1 rows under max N (a wrong header, caught before merge)")
sel = "-- declared-rows: public.c 2 max\ninsert into c select s, 'B', s from src on conflict (subj, college) do nothing;"
check(M.literal_rows(sel, ("public", "c")) is None and M.static_overflow(sel) == [],
      "an INSERT ... SELECT is not counted statically: the apply diverts its rows past the max")
check(M.literal_rows("-- declared-rows: public.c 1 max\ninsert into c (subj) values (lower('X')), (('Y'));",
                     ("public", "c")) == 2, "a function call or nested parentheses inside a VALUES row count as one row")
Wx = M.wrap("insert into t values (11, 11)", {("public", "t"): 1}, set(), "20261201120000")
check("zzz_migrate_cap" not in Wx and "migrate_report" not in Wx and "load_overflow" not in Wx,
      "an exact-count file's wrap is unchanged: no add-only trigger, no report, no holding table")
Wm = M.wrap(ADD, {("public", "c"): 3}, set(), "20261201120000", {("public", "c"): ("subj", "college")}, "test_load")
check("zzz_migrate_cap_m20261201120000 before insert" in Wm and Wm.rstrip().endswith("select migrate_report from _mig_report;"),
      "a `max` file's wrap adds the add-only triggers and ends with the report, after its commit")
rec = M.load_report('[{"migrate_report": {"loaded": {"public.c": 2}, "skipped": [{"key": {"subj": "MATH"}}]}}]')
check(rec.get("skipped") == [{"key": {"subj": "MATH"}}] and "unread" in M.load_report("not json"),
      "the receipt keeps the report whole, and says so when the response carries none")
_lo = open(os.path.join(ROOT, "kb", "migrations", "2026-12-01_s761_load_overflow.sql"), encoding="utf-8").read()
_gov = json.load(open(os.path.join(ROOT, "kb", "governance_surface_map.json"), encoding="utf-8"))
check("enable row level security" in _lo and "from public, anon, authenticated" in _lo
      and "to service_role" in _lo and "has_table_privilege('service_role'" in _lo
      and len(_gov["dismissed"].get("table:load_overflow", "")) > 200,
      "load_overflow: RLS on, revoked from public, anon and authenticated, the service role granted and checked, "
      "and the governance map says why it adds no decision right (Rule 10 a3, b2)")
_rb = open(os.path.join(ROOT, "kb", "migrations", "2026-12-01_s761_load_overflow_rollback.sql"), encoding="utf-8").read()
# Before its merge the trigger names the migration; once supabase-migrate.yml applied it from main, its receipt stands
# for it and .apply moves on (as course_outcomes_delete_by_flag_sql_test does for the flags migration).
import glob as _glob
_apply = open(os.path.join(ROOT, "kb", "migrations", ".apply")).read()
_lo_receipts = [json.load(open(f)) for f in _glob.glob(os.path.join(ROOT, "kb", "receipts", "migration_s761_load_overflow_*.json"))]
check(("2026-12-01_s761_load_overflow.sql" in _apply
       or any(r.get("file") == "kb/migrations/2026-12-01_s761_load_overflow.sql" and r.get("name") == "s761_load_overflow" for r in _lo_receipts))
      and "rollback" not in _apply
      and M.declarations(_rb)[0] == {("public", "load_overflow"): 0},
      "the trigger names the load_overflow migration (or its receipt shows it applied), never its rollback, which declares its rows like any file")


# A run started again files its own receipt (run 53128444733, 2027-01-01: the first attempt's refusal stood on main under
# the same name, so attempt 4 wrote the data and could not file its receipt). main() runs here as the workflow runs it,
# with the database's answer given: a refusal, then a success, then two attempts more.
import contextlib, io  # noqa: E401,E402


def _attempts(answers):
    """main() once for each (attempt, HTTP status), into one receipts folder: {file name: receipt}."""
    saved, old = {k: os.environ.get(k) for k in ("GITHUB_RUN_ID", "GITHUB_RUN_ATTEMPT", "SUPABASE_ACCESS_TOKEN")}, (M.RECEIPTS, M.post)
    with tempfile.TemporaryDirectory() as td:
        open(os.path.join(td, "apply"), "w").write("file=kb/migrations/2026-12-01_s761_load_overflow.sql\nname=again_and_again\n")
        try:
            M.RECEIPTS = os.path.join(td, "receipts")
            os.environ["SUPABASE_ACCESS_TOKEN"] = "sbp_test"
            for attempt, status in answers:
                for k, v in (("GITHUB_RUN_ID", "53128444733"), ("GITHUB_RUN_ATTEMPT", attempt)):
                    os.environ.pop(k, None) if v is None else os.environ.__setitem__(k, v)
                M.post = lambda sql, token, ref, _s=status: (_s, "[]" if _s < 300 else '{"message":"Unauthorized"}')
                with contextlib.redirect_stdout(io.StringIO()):
                    M.main(["--trigger", os.path.join(td, "apply")])
            return {f: json.load(open(os.path.join(M.RECEIPTS, f))) for f in sorted(os.listdir(M.RECEIPTS))}
        finally:
            M.RECEIPTS, M.post = old
            for k, v in saved.items():
                os.environ.pop(k, None) if v is None else os.environ.__setitem__(k, v)


_first = "migration_again_and_again_53128444733"
_got = _attempts([("1", 401), ("2", 201), ("3", 201)])
check(list(_got) == [_first + ".json", _first + "_a2.json", _first + "_a3.json"],
      "each attempt files its own receipt, the first under today's name, and they sort oldest first: %s" % list(_got))
check([(r.get("attempt"), r.get("status")) for r in _got.values()] == [("1", 401), ("2", 201), ("3", 201)],
      "a later attempt leaves the earlier receipt as it was filed, and each says its attempt and its own answer")
check(list(_attempts([(None, 201)])) == [_first + ".json"] and M.receipt_name("x_y", None, "20270101000000", "2") == "migration_x_y_20270101000000.json",
      "with no attempt given, or outside a run, the name is today's")


# The nets against a real Postgres: CI's runner has the server installed (initdb as its own user); a local run uses
# PGTEST_HOST/PGTEST_PORT when set. Skipped, and said so, where neither is available.
def _postgres():
    import glob, shutil, subprocess, tempfile, atexit  # noqa: E401
    if os.environ.get("PGTEST_HOST"):
        return {"host": os.environ["PGTEST_HOST"], "port": os.environ.get("PGTEST_PORT", "5432")}
    initdb = sorted(glob.glob("/usr/lib/postgresql/*/bin/initdb"))
    if not initdb or not shutil.which("psql") or os.geteuid() == 0:
        return None
    bindir, tmp = os.path.dirname(initdb[-1]), tempfile.mkdtemp()
    data = os.path.join(tmp, "data")
    subprocess.run([os.path.join(bindir, "initdb"), "-D", data, "-U", "postgres", "-A", "trust"], check=True,
                   capture_output=True)
    subprocess.run([os.path.join(bindir, "pg_ctl"), "-D", data, "-w", "-l", os.path.join(tmp, "log"), "-o",
                    "-k %s -p 54331 -c listen_addresses=''" % tmp, "start"], check=True, capture_output=True)
    atexit.register(lambda: subprocess.run([os.path.join(bindir, "pg_ctl"), "-D", data, "-m", "immediate", "stop"],
                                           capture_output=True))
    return {"host": tmp, "port": "54331"}


PG = _postgres()
if PG is None:
    print("  skip the Postgres checks: no server (set PGTEST_HOST, or run where initdb runs as a non-root user)")
    check(not os.environ.get("CI"), "CI starts a Postgres for the safety nets (a skip there would leave them untested)")
else:
    import subprocess

    def psql(db, sql):
        r = subprocess.run(["psql", "-h", PG["host"], "-p", PG["port"], "-U", "postgres", "-d", db, "-X", "-q", "-At",
                            "-v", "ON_ERROR_STOP=1", "-c", sql], capture_output=True, text=True)
        return r.returncode, r.stdout.strip(), r.stderr.strip()

    SETUP = ("create table t (id int primary key, v int); insert into t select g, g from generate_series(1, 10) g;"
             "create table u (id int primary key); insert into u values (1), (2);"
             "create schema s; create table s.k (id int); insert into s.k values (1);"
             "create table p (id int, r int) partition by range (r);"
             "create table p1 partition of p for values from (0) to (5); create table p2 partition of p for values from (5) to (10);"
             "insert into p select g, g from generate_series(0, 9) g;"
             "create function wipe_u() returns void language sql as 'delete from u';"
             "create table c (subj text, college text, title text, primary key (subj, college));"
             "insert into c values ('MATH', 'A', 'x');")
    seq = [0]

    OVERFLOW_SQL = open(os.path.join(ROOT, "kb", "migrations", "2026-12-01_s761_load_overflow.sql"), encoding="utf-8").read()
    for _role in ("anon", "authenticated", "service_role"):
        psql("postgres", "create role %s" % _role)
    last = {}

    def run(body, expect_ok, label, after=None, overflow_table=True):
        seq[0] += 1
        db = "nets%d" % seq[0]
        psql("postgres", "drop database if exists %s" % db)
        psql("postgres", "create database %s" % db)
        psql(db, SETUP)
        if overflow_table:
            rc0, _o, e0 = psql(db, OVERFLOW_SQL)
            check(rc0 == 0, "the load_overflow migration applies%s" % ("" if rc0 == 0 else ": " + e0[-200:]))
        rows, rw, why = M.declarations(body)
        why = why or M.transaction_control(body)
        keys, why_max = M.insert_only(body, M.max_tables(body)) if not why else ({}, None)
        why = why or why_max
        rc, out, err = (2, "", why) if why else psql(db, M.wrap(body, rows, rw, "20261201120000", keys, "test_load",
                                                                   "kb/migrations/x.sql"))
        last["out"] = out
        ok = (rc == 0) == expect_ok
        state = after(db) if after else True
        left = psql(db, "select count(*) from pg_proc where proname like '\\_migrate\\_%\\_row\\_m%'; "
                        "select count(*) from pg_trigger where tgname like '%migrate\\_%\\_m2026%';")[1].split()
        check(ok and state and left == ["0", "0"], "%s%s" % (label, "" if ok else "  [rc=%s %s]" % (rc, err[-200:])))
        return err

    cnt = lambda db, q: psql(db, q)[1]  # noqa: E731
    run("-- declared-rows: public.t 3\ndelete from t where id <= 3;", True,
        "commits: 3 rows deleted as declared, each backed up first (DELETE in _op)",
        lambda db: cnt(db, "select count(*) from t") == "7"
        and cnt(db, "select count(*) || ' ' || min(_op) from t_backup_m20261201120000") == "3 DELETE")
    e = run("-- declared-rows: public.t 2\ndelete from t where id <= 3;", False,
            "rolls back: 3 rows touched against 2 declared, and nothing stays (no rows gone, no backup table)",
            lambda db: cnt(db, "select count(*) from t") == "10" and cnt(db, "select to_regclass('t_backup_m20261201120000')") == "")
    check("touched 3 rows, declared 2" in e, "the refusal names the table, the rows touched and the rows declared")
    run("-- declared-rows: public.t 1\nupdate t set v = 0 where id = 1;\nupdate u set id = 9 where id = 2;", False,
        "rolls back: a write to a table the header does not name")
    run("-- declared-rows: public.t 0\ntruncate t;", False, "rolls back: TRUNCATE (the table's storage was replaced)",
        lambda db: cnt(db, "select count(*) from t") == "10")
    run("drop table u;", False, "rolls back: DROP TABLE", lambda db: cnt(db, "select count(*) from u") == "2")
    run("drop schema s cascade;", False, "rolls back: DROP SCHEMA takes its tables with it")
    run("do $$ begin execute 'tru' || 'ncate u'; end $$;", False, "rolls back: a TRUNCATE built in dynamic SQL")
    run("-- declared-rows: public.t 2\ndo $$ begin execute 'del' || 'ete from t where id <= 2'; end $$;", True,
        "commits: a dynamic delete is counted and backed up like any other",
        lambda db: cnt(db, "select count(*) from t_backup_m20261201120000") == "2")
    run("-- declared-rows: public.u 2\nselect wipe_u();", True, "commits: a function's writes count, and are backed up",
        lambda db: cnt(db, "select count(*) from u_backup_m20261201120000") == "2")
    run("select wipe_u();", False, "rolls back: a function that writes a table the header does not name")
    run("-- declared-rows: public.t 2\ninsert into t values (1, 100), (11, 11) on conflict (id) do update set v = excluded.v;",
        True, "commits: an upsert counts its insert and its update; the updated row is backed up with its old value",
        lambda db: cnt(db, "select _op || ' ' || v from t_backup_m20261201120000") == "UPDATE 1"
        and cnt(db, "select v from t where id = 1") == "100")
    # S765: the backup trigger returned OLD on UPDATE, so Postgres wrote the old row back and a guarded UPDATE did
    # nothing while its count and backup said it ran (#4090's ASL save). The live row must take the new value.
    run("-- declared-rows: public.c 1\nupdate c set title = 'y' where subj = 'MATH' and title = 'x';", True,
        "commits: a guarded UPDATE changes the live row (the backup trigger returns NEW on UPDATE), and backs up the old",
        lambda db: cnt(db, "select title from c where subj = 'MATH'") == "y"
        and cnt(db, "select _op || ' ' || title from c_backup_m20261201120000") == "UPDATE x")
    # COBIx on #4092: n_tup_upd counts an UPDATE that writes the old row back, so the count nets pass it. The runner
    # now fails a file whose updated rows all still stand unchanged; an UPDATE where some rows already held the value
    # (an idempotent set) still commits, since at least one row changed.
    e = run("-- declared-rows: public.c 1\nupdate c set title = 'x' where subj = 'MATH';", False,
            "rolls back: an UPDATE whose every row was written back unchanged",
            lambda db: cnt(db, "select to_regclass('c_backup_m20261201120000')") == "")
    check("updated 1 rows and none changed" in e, "the refusal names the table and says no updated row changed")
    run("-- declared-rows: public.t 2\nupdate t set v = 2 where id in (1, 2);", True,
        "commits: an UPDATE where one row already held the value and one changed",
        lambda db: cnt(db, "select count(*) from t where v = 2") == "2")
    run("-- declared-rows: public.t 5\ninsert into t select g, g from generate_series(11, 15) g;", True,
        "commits: an insert-only file; its empty backup table is dropped",
        lambda db: cnt(db, "select to_regclass('t_backup_m20261201120000')") == "")
    run("create table w (id int); insert into w values (1); drop table w; alter table t add column note text;", True,
        "commits: a file's own table is its own to fill and drop, and adding a column writes no rows")
    run("alter table t alter column v type text;", False, "rolls back: a table rewrite the header does not name")
    run("-- rewrites: public.t\nalter table t alter column v type text;", True, "commits: a rewrite the header names")
    run("-- declared-rows: public.p 3\ndelete from p where r in (1, 6, 7);", True,
        "commits: a partitioned table counts its partitions' rows",
        lambda db: cnt(db, "select count(*) from p_backup_m20261201120000") == "3")
    run("-- declared-rows: public.t 1\nset local session_replication_role = replica;\ndelete from t where id = 1;", False,
        "rolls back: a write the backup trigger did not see (backed up 0 of 1)")
    run("begin;\ndelete from t where id = 1;\ncommit;", False, "refused before it runs: its own BEGIN and COMMIT",
        lambda db: cnt(db, "select count(*) from t") == "10")

    # An add-only load with a maximum (Sam, 2026-12-01).
    def report():
        try:
            return json.loads(last["out"].splitlines()[-1])
        except (ValueError, IndexError):
            return {}
    NEW3 = ("-- declared-rows: public.c 3 max\ninsert into c values ('ENGL', 'A', 'e'), ('HIST', 'A', 'h'), ('ARTS', 'A', 'a')"
            " on conflict (subj, college) do nothing;")
    run(NEW3, True, "max: all rows new, the load takes all N", lambda db: cnt(db, "select count(*) from c") == "4")
    check(report().get("loaded") == {"public.c": 3} and report().get("skipped") == [] and report().get("overflow") == [],
          "max: the report says 3 loaded, none skipped, none held")
    ONE = ("-- declared-rows: public.c 3 max\ninsert into c values ('MATH', 'A', 'a person''s save stands'), "
           "('ENGL', 'A', 'e'), ('HIST', 'A', 'h') on conflict (subj, college) do nothing;")
    run(ONE, True, "max: one key already stands (a person's save), the load commits N-1 and leaves the save alone",
        lambda db: cnt(db, "select count(*) from c") == "3" and cnt(db, "select title from c where subj = 'MATH'") == "x")
    rp = report()
    check(rp.get("loaded") == {"public.c": 2} and len(rp.get("skipped") or []) == 1
          and rp["skipped"][0].get("key") == {"subj": "MATH", "college": "A"}
          and rp["skipped"][0].get("reason") == "key already present" and rp["skipped"][0].get("reason", ""),
          "max: the receipt names the skipped key and why (key already present)")
    run("-- declared-rows: public.c 3\ninsert into c values ('MATH', 'A', 'y'), ('ENGL', 'A', 'e'), ('HIST', 'A', 'h')"
        " on conflict (subj, college) do nothing;", False,
        "exact: the same file without `max` still rolls back on 2 touched against 3 declared",
        lambda db: cnt(db, "select count(*) from c") == "1")
    run("-- declared-rows: public.c 2\ninsert into c values ('ENGL', 'A', 'e'), ('HIST', 'A', 'h');", True,
        "exact: an exact header that matches commits as before, with no report and no holding table written",
        lambda db: cnt(db, "select count(*) from c") == "3" and cnt(db, "select count(*) from load_overflow") == "0")
    check("migrate_report" not in last["out"], "exact: the wrap returns no add-only report")
    SEL = ("-- declared-rows: public.c 2 max\ninsert into c select s, 'B', lower(s) from (values ('A1'), ('A2'), ('A3')) v(s)"
           " on conflict (subj, college) do nothing;")
    run(SEL, True, "max: an INSERT ... SELECT past its max loads N and holds the rest in load_overflow, not the live table",
        lambda db: cnt(db, "select count(*) from c where college = 'B'") == "2"
        and cnt(db, "select count(*) || ' ' || min(load_name) || ' ' || min(load_version) || ' ' || min(target_table) "
                    "|| ' ' || min(file) || ' ' || min(reason) || ' ' || min(key ->> 'college') from load_overflow")
        == "1 test_load 20261201120000 public.c kb/migrations/x.sql over_declared_max B"
        and cnt(db, "select row->>'title' from load_overflow") in ("a1", "a2", "a3"))
    rp = report()
    check(len(rp.get("overflow") or []) == 1 and rp["overflow"][0].get("load_overflow_id")
          and rp["overflow"][0].get("reason") == "over_declared_max" and rp.get("loaded") == {"public.c": 2},
          "max: the receipt lists the held row, its load_overflow id and why")
    e = run(SEL, False, "max: past the max with no load_overflow table, the load rolls back whole and names the file",
            lambda db: cnt(db, "select count(*) from c") == "1", overflow_table=False)
    check("2026-12-01_s761_load_overflow.sql" in e, "the refusal names the migration that creates load_overflow")
    run("-- declared-rows: public.c 1 max\ninsert into c values ('Z', 'A', 'z') on conflict (subj, college) do nothing;\n"
        "insert into load_overflow (load_name, load_version, file, target_table, key, row, reason) values ('x', 'y', 'f', 'z', '{}', '{}', 'r');",
        False, "max: a write to load_overflow beyond the rows the runner diverted is still an undeclared write")
    e = run("-- declared-rows: public.c 1 max\nset local session_replication_role = replica;\n"
            "insert into c values ('Q', 'A', 'q'), ('R', 'A', 'r') on conflict (subj, college) do nothing;", False,
            "max: inserts the runner's trigger did not see (2 against at most 1) roll back",
            lambda db: cnt(db, "select count(*) from c") == "1")
    check("touched 2 rows, declared at most 1" in e and "the runner saw 0 of 2 inserted rows" in e,
          "max: the refusal names both nets, the ceiling and the trigger's own count")
    run("-- declared-rows: public.c 1 max\ninsert into c values ('Q', 'A', 'q') on conflict (subj, college) do nothing;\n"
        "update c set title = 'gone' where subj = 'MATH';", False,
        "max: a file that also updates is refused before it runs", lambda db: cnt(db, "select title from c") == "x")

    # Two `max` loads on one session (a pooled connection): the second finds no report table left by the first.
    seq[0] += 1
    db2 = "nets%d" % seq[0]
    psql("postgres", "drop database if exists %s" % db2)
    psql("postgres", "create database %s" % db2)
    psql(db2, SETUP)
    psql(db2, OVERFLOW_SQL)
    two = []
    for i, k in enumerate(("S1", "S2")):
        body = "-- declared-rows: public.c 1 max\ninsert into c values ('%s', 'A', 's') on conflict (subj, college) do nothing;" % k
        r, rw2, _w = M.declarations(body)
        kk = M.insert_only(body, M.max_tables(body))[0]
        two.append(M.wrap(body, r, rw2, "2026120112000%d" % i, kk, "test_load_%d" % i, "kb/migrations/x%d.sql" % i))
    rc2, out2, err2 = psql(db2, "\n".join(two))
    check(rc2 == 0 and cnt(db2, "select count(*) from c where subj in ('S1','S2')") == "2",
          "two max loads back to back on one session both commit (the report table is dropped first)%s"
          % ("" if rc2 == 0 else ": " + err2[-200:]))

if failures:
    print("FAIL: %d" % len(failures))
    sys.exit(1)
print("supabase_migrate_test.py: %d/%d checks passed" % (n[0], n[0]))
