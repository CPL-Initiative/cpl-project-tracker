#!/usr/bin/env python3
"""Apply the Sierra chat redaction backfill through the migration runner's own nets, against a throwaway Postgres.

WHY. Sam ruled on 2026-12-09 (5:31 AM PT, ruling 4, relayed by COBIx on #4439): scrub the rows already stored, in their
own migration, with a dry-run count first and a receipt; and at 5:39 AM PT that the backup copy is deleted so no
unscrubbed copy outlives the scrub. The runner (scripts/supabase_migrate.py) copies every row an UPDATE touches into
<table>_backup_m<version> first, so that copy holds the text before the scrub. On Supabase, postgres's default
privileges grant anon and authenticated select on a new public table; this proof grants the same, so the backup checks
mean something. It runs the committed file through M.wrap() exactly as the runner does and proves:
  * the dry run counts what the backfill then scrubs, and writes nothing;
  * the backfill scrubs both tables (question, response, and the feedback note), leaves a clean row untouched, and its
    receipt reads the counts with 0 left unscrubbed;
  * the feedback row's question still equals its chat_interactions twin (the Training tab's join);
  * the backup holds the rows as they were, with RLS on and no privilege for public, anon or authenticated: anon and
    authenticated read nothing, the service role reads it;
  * the receipt is not readable by anon and has RLS on;
  * a header count off by one rolls the whole file back (the count is exact);
  * a second run scrubs nothing;
  * the header declares exactly the two tables, with the counts the file's prose states.

It needs Postgres binaries (tests/library_publishing_sql_proof.py's Cluster); with none it prints SKIP and exits 0.

Run: python3 tests/sierra_redaction_backfill_sql_proof.py
"""
import importlib.util
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def _load(name, rel):
    spec = importlib.util.spec_from_file_location(name, os.path.join(ROOT, rel))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


Cluster = _load("library_publishing_sql_proof", "tests/library_publishing_sql_proof.py").Cluster
M = _load("supabase_migrate", "scripts/supabase_migrate.py")
QUOTA = _load("sierra_chat_quota_sql_proof", "tests/sierra_chat_quota_sql_proof.py")

FEEDBACK_SQL = os.path.join(ROOT, "chatbox/supabase_sierra_feedback.sql")
FORWARD = os.path.join(ROOT, "kb/migrations/2026-12-09_sierra_chat_quota_and_privacy.sql")
DRYRUN = os.path.join(ROOT, "kb/migrations/2026-12-09_sierra_chat_redaction_backfill_dryrun.sql")
BACKFILL = os.path.join(ROOT, "kb/migrations/2026-12-09_sierra_chat_redaction_backfill.sql")
VERSION = "20261210130000"

results = []


def check(name, cond, why=""):
    results.append((name, bool(cond), why))


def with_counts(sql, chat, fb):
    """The file with its two declared counts replaced, for the sample rows here."""
    sql = re.sub(r"(?m)^-- declared-rows: public\.chat_interactions \d+$", "-- declared-rows: public.chat_interactions %d" % chat, sql)
    return re.sub(r"(?m)^-- declared-rows: public\.sierra_feedback \d+$", "-- declared-rows: public.sierra_feedback %d" % fb, sql)


def header_checks():
    body = open(BACKFILL, encoding="utf-8").read()
    rows, rw, why = M.declarations(body)
    check("the header declares exactly chat_interactions and sierra_feedback, exact counts", why is None and not rw
          and set(rows) == {("public", "chat_interactions"), ("public", "sierra_feedback")} and not M.max_tables(body), why)
    n_chat, n_fb = rows.get(("public", "chat_interactions")), rows.get(("public", "sierra_feedback"))
    check("the prose states the declared counts", n_chat and n_fb and format(n_chat, ",") in body
          and ("sierra_feedback %d of" % n_fb) in body, (n_chat, n_fb))
    check("no transaction control in the file", M.transaction_control(body) is None)
    check("the file raises when any row is left unscrubbed (COBIx #4500 note a)",
          re.search(r"if left_chat > 0 or left_fb > 0 then\s+raise exception", body) is not None)


def main():
    header_checks()
    c = Cluster()
    c.db = "sierra_backfill_proof_%d" % os.getpid()
    if not c.start():
        print("SKIP sierra_redaction_backfill_sql_proof's database checks: no Postgres server or binaries reachable")
        c.stop()
        return report()
    try:
        stub_head, stub_tail = QUOTA.STUBS.split("grant all on public.sierra_feedback")
        for name, sql in (("the stubs", stub_head), ("chatbox/supabase_sierra_feedback.sql", open(FEEDBACK_SQL).read()),
                          ("the service-role grants", "grant all on public.sierra_feedback" + stub_tail),
                          # Supabase's default: postgres-created public tables grant anon, authenticated and service_role.
                          ("Supabase's default privileges", "alter default privileges in schema public grant select "
                                                            "on tables to anon, authenticated, service_role;")):
            ok, _, err = c.psql(sql)
            check(name + " loads", ok, err[-600:])
        # Stored before the triggers: two dirty chat rows, one clean; one dirty feedback row, one clean.
        c.psql("insert into public.chat_interactions (session_id, question, response) values "
               "('s1', 'email me at old@example.com', 'ok'), ('s2', 'plain question', 'call 951-222-8000 or map@rccd.edu'), "
               "('s3', 'clean', 'clean');")
        c.psql("insert into public.sierra_feedback (turn_id, rating, question, note) values "
               "('turn-old-0001', 'down', 'email me at old@example.com', 'my id is X7654321'), "
               "('turn-old-0002', 'up', 'clean', null);")
        ok, _, err = c.psql(open(FORWARD).read())
        check("the quota-and-privacy migration loads", ok, err[-600:])

        ok, out, _ = c.psql(open(DRYRUN).read())
        got = {r["tbl"]: r["rows_to_scrub"] for r in __import__("json").loads(out)} if ok else {}
        check("the dry run counts 2 chat rows and 1 feedback row to scrub", got == {"chat_interactions": 2,
                                                                                    "sierra_feedback": 1}, out)

        body = open(BACKFILL, encoding="utf-8").read()
        clean_before = c.psql("select question || response from public.chat_interactions where session_id = 's3';")[1]

        def apply(sql):
            rows, rw, why = M.declarations(sql)
            return c.psql(M.wrap(sql, rows, rw, VERSION, {}, "", "kb/migrations/2026-12-09_sierra_chat_redaction_backfill.sql"))

        ok, _, err = apply(with_counts(body, 3, 1))
        check("a header count off by one rolls the whole file back", not ok and c.psql(
            "select count(*) from public.chat_interactions where question like '%@example.com%';")[1] == "1"
              and c.psql("select to_regclass('public.sierra_redaction_backfill_receipt') is null;")[1] == "t", err[-300:])

        ok, _, err = apply(with_counts(body, 2, 1))
        check("the backfill applies through the runner's nets", ok, err[-600:])
        check("the receipt reads 2 and 1 scrubbed, 0 left", c.psql(
            "select concat_ws(',', chat_interactions_rows_scrubbed, sierra_feedback_rows_scrubbed, "
            "chat_interactions_rows_left_unscrubbed, sierra_feedback_rows_left_unscrubbed) "
            "from public.sierra_redaction_backfill_receipt;")[1] == "2,1,0,0")
        check("the chat rows are scrubbed", c.psql(
            "select string_agg(question || ' | ' || response, ' / ' order by session_id) from public.chat_interactions "
            "where session_id in ('s1', 's2');")[1] == "email me at [email] | ok / plain question | call [phone] or [email]")
        check("the feedback note and question are scrubbed", c.psql(
            "select question || ' | ' || note from public.sierra_feedback where turn_id = 'turn-old-0001';")[1]
              == "email me at [email] | my id is [id]")
        check("the clean row is untouched", c.psql(
            "select question || response from public.chat_interactions where session_id = 's3';")[1] == clean_before)
        check("the feedback row's question still equals its chat twin", c.psql(
            "select count(*) from public.sierra_feedback f join public.chat_interactions i on i.question = f.question "
            "where f.turn_id = 'turn-old-0001';")[1] == "1")

        bk = "public.chat_interactions_backup_m" + VERSION
        fbk = "public.sierra_feedback_backup_m" + VERSION
        check("the backup holds the chat rows as they were", c.psql(
            "select count(*) from %s where question like '%%@example.com%%' or response like '%%951-222-8000%%';" % bk)[1] == "2")
        for t in (bk, fbk):
            check("%s has RLS on" % t, c.psql("select relrowsecurity from pg_class where oid = '%s'::regclass;" % t)[1] == "t")
            for role in ("anon", "authenticated"):
                check("%s holds no privilege on %s" % (role, t), c.psql(
                    "select has_table_privilege('%s', '%s', 'SELECT');" % (role, t))[1] == "f")
                check("%s reads nothing from %s" % (role, t), not c.psql("select count(*) from %s;" % t,
                                                                          "set role %s;" % role)[0])
        check("the service role reads the backup", c.psql("select count(*) from %s;" % bk, "set role service_role;")[1] == "2")
        check("anon cannot read the receipt", not c.psql("select count(*) from public.sierra_redaction_backfill_receipt;",
                                                         "set role anon;")[0])
        check("the receipt has RLS on", c.psql("select relrowsecurity from pg_class "
                                               "where oid = 'public.sierra_redaction_backfill_receipt'::regclass;")[1] == "t")

        ok, out, _ = c.psql(open(DRYRUN).read())
        check("after it, the dry run counts 0 and 0", ok and '"rows_to_scrub" : 0' in out.replace('"rows_to_scrub":0', '"rows_to_scrub" : 0')
              and "1" not in [x.strip() for x in re.findall(r'"rows_to_scrub"\s*:\s*(\d+)', out)], out)
        # A second run finds the receipt table standing, so its header must declare the one receipt row too.
        again = "-- declared-rows: public.sierra_redaction_backfill_receipt 1\n" + with_counts(body, 0, 0)
        rows, rw, _ = M.declarations(again)
        ok, _, err = c.psql(M.wrap(again, rows, rw, "20261210130100", {}, "", "x.sql"))
        check("a second run scrubs nothing (declaring 0, 0 and the receipt's 1 row)", ok and c.psql(
            "select concat_ws(',', chat_interactions_rows_scrubbed, sierra_feedback_rows_scrubbed) "
            "from public.sierra_redaction_backfill_receipt order by id desc limit 1;")[1] == "0,0", err[-300:])
    finally:
        c.stop()
    return report()


def report():
    bad = [(n, w) for n, ok, w in results if not ok]
    for n, ok, w in results:
        print("%s %s%s" % ("ok  " if ok else "FAIL", n, "" if ok or not w else "  [%s]" % str(w)[:300]))
    print("sierra_redaction_backfill_sql_proof: %d/%d checks passed" % (len(results) - len(bad), len(results)))
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
