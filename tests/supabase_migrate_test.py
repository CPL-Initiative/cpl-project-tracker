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
             "create function wipe_u() returns void language sql as 'delete from u';")
    seq = [0]

    def run(body, expect_ok, label, after=None):
        seq[0] += 1
        db = "nets%d" % seq[0]
        psql("postgres", "drop database if exists %s" % db)
        psql("postgres", "create database %s" % db)
        psql(db, SETUP)
        rows, rw, why = M.declarations(body)
        why = why or M.transaction_control(body)
        rc, out, err = (2, "", why) if why else psql(db, M.wrap(body, rows, rw, "20261201120000"))
        ok = (rc == 0) == expect_ok
        state = after(db) if after else True
        left = psql(db, "select count(*) from pg_proc where proname like '_migrate_backup_row%'; "
                        "select count(*) from pg_trigger where tgname like 'aaa_migrate_backup%';")[1].split()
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
        lambda db: cnt(db, "select _op || ' ' || v from t_backup_m20261201120000") == "UPDATE 1")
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

if failures:
    print("FAIL: %d" % len(failures))
    sys.exit(1)
print("supabase_migrate_test.py: %d/%d checks passed" % (n[0], n[0]))
