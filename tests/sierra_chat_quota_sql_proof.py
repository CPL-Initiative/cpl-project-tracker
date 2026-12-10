#!/usr/bin/env python3
"""Run the Sierra hardening migrations (#4439) against a throwaway Postgres.

WHY. Sam ruled on 2026-12-09 (5:31 AM PT, relayed by COBIx on #4439): 600 turns a day statewide and 150 per IP hash,
chat text kept 90 days with personal details scrubbed by triggers on both chat_interactions and sierra_feedback, and a
scrub of the rows already stored after a dry-run count. This runs the committed files themselves:
  chatbox/supabase_sierra_feedback.sql over a stub chat_interactions (its create table is not in the repo), then
  kb/migrations/2026-12-09_sierra_chat_quota_and_privacy.sql, its rollback, the backfill dry run and the retention file,
against stubs of the Supabase roles and gates, and proves:
  * the per-IP limit refuses at the limit and a refused turn is not counted;
  * a statewide refusal hands the IP turn back; a new day starts at zero; bad arguments raise;
  * anon and authenticated can neither execute chat_quota_take nor read chat_quota; service_role can; RLS is on;
  * each redaction pattern is replaced, and course codes, TOP codes, years and comma-grouped figures pass unchanged;
    null stays null;
  * both triggers fire on insert and update, for the service role, the anon INSERT policy and the feedback RPC, and a
    feedback row's question still equals its chat_interactions twin (the Training tab's join);
  * the dry run returns counts only and writes nothing;
  * the rollback drops the triggers and functions and keeps the rows and chat_quota; the forward file re-applies;
  * the retention file enables pg_cron itself, and where it cannot, refuses and changes nothing;
  * the reference doc names the deployed model and limit and drops the retired limitations (no Postgres needed).

It needs Postgres binaries (see tests/library_publishing_sql_proof.py, whose Cluster it uses); with none it prints SKIP
and exits 0.

Run: python3 tests/sierra_chat_quota_sql_proof.py
"""
import importlib.util
import json
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
_spec = importlib.util.spec_from_file_location("library_publishing_sql_proof",
                                               os.path.join(ROOT, "tests/library_publishing_sql_proof.py"))
_proof = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(_proof)
Cluster = _proof.Cluster

FEEDBACK_SQL = os.path.join(ROOT, "chatbox/supabase_sierra_feedback.sql")
FORWARD = os.path.join(ROOT, "kb/migrations/2026-12-09_sierra_chat_quota_and_privacy.sql")
ROLLBACK = os.path.join(ROOT, "kb/migrations/2026-12-09_sierra_chat_quota_and_privacy_rollback.sql")
DRYRUN = os.path.join(ROOT, "kb/migrations/2026-12-09_sierra_chat_redaction_backfill_dryrun.sql")
RETENTION = os.path.join(ROOT, "kb/migrations/2026-12-09_sierra_chat_retention.sql")
DOC = os.path.join(ROOT, "docs/sierra_technical_reference.md")

# The Supabase roles and gates the files call, and chat_interactions with the columns the edge function writes and an
# anon INSERT policy (chatbox/supabase_sierra_feedback.sql: "the anon INSERT policy is untouched").
STUBS = """
do $$ begin
  if not exists (select 1 from pg_roles where rolname = 'anon') then create role anon nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then create role authenticated nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'service_role') then create role service_role nologin bypassrls; end if;
end $$;
grant usage on schema public to anon, authenticated, service_role;
create or replace function public.team_pass_ok() returns boolean language sql stable as
  $f$ select coalesce(current_setting('test.team_pass', true), '') = 'on' $f$;
create or replace function public.is_allowed_reviewer() returns boolean language sql stable as
  $f$ select coalesce(current_setting('test.reviewer', true), '') = 'on' $f$;
create table public.chat_interactions (
  id uuid primary key default gen_random_uuid(), created_at timestamptz not null default now(), session_id text,
  question text, response text, source_sections jsonb, top_similarity double precision, response_tokens integer,
  topic_match boolean);
alter table public.chat_interactions enable row level security;
create policy chat_interactions_anon_insert on public.chat_interactions for insert to anon with check (true);
grant insert on public.chat_interactions to anon;
grant all on public.chat_interactions to service_role;
grant all on public.sierra_feedback to service_role;
"""

results = []


def check(name, cond, why=""):
    results.append((name, bool(cond), why))


def q(s):
    return "'" + s.replace("'", "''") + "'"


REDACT = [
    ("write to jane.doe@student.rccd.edu please", "write to [email] please"),
    ("my SSN is 123-45-6789", "my SSN is [ssn]"),
    ("call (951) 222-8000 today", "call [phone] today"),
    ("call 951-222-8000", "call [phone]"),
    ("call 951.222.8000", "call [phone]"),
    ("call +1 951 222 8000", "call [phone]"),
    ("call 9512228000", "call [phone]"),
    ("my student id is X1234567", "my student id is [id]"),
    ("id 12345678", "id [id]"),
]
UNCHANGED = ["CIS 72 and MATH 1A", "TOP code 0948.00", "in 2025 and 2026", "C-ID ENGL 100",
             "$35,000,000 statewide", "Title 5 section 55050", "3 units, 54 hours"]


def doc_checks():
    """The reference doc names the deployed model and limit, exact matching, the quota and the redaction, and no
    longer lists the three limitations these fixes retire. Runs with or without Postgres."""
    doc = open(DOC, encoding="utf-8").read()
    check("the doc names claude-sonnet-5 and max_tokens 8192",
          "claude-sonnet-5  (stream, max_tokens 8192)" in doc and "`max_tokens: 8192`" in doc
          and "claude-sonnet-4-6  (stream" not in doc)
    check("the doc no longer lists the retired limitations",
          all(x not in doc for x in ("No cost ceiling", "Rate limit is porous", "CORS list contains")))
    check("the doc describes exact matching, the daily quota and the redaction",
          "Matching is **exact**" in doc and "**Daily quota**" in doc and "**Chat log privacy**" in doc)
    check("the doc lists no localhost origin", "http://localhost" not in doc.split("### 3.5", 1)[1].split("### 3.6", 1)[0])


def main():
    doc_checks()
    c = Cluster()
    c.db = "sierra_quota_proof_%d" % os.getpid()
    if not c.start():
        print("SKIP sierra_chat_quota_sql_proof's database checks: no Postgres server or binaries reachable")
        c.stop()
        bad = [n for n, ok, _ in results if not ok]
        for n in bad:
            print("  FAIL " + n)
        return 1 if bad else 0
    try:
        # Order: roles and the chat table (the feedback file alters it), then the feedback file, then the grants.
        stub_head, stub_tail = STUBS.split("grant all on public.sierra_feedback")
        for name, sql in (("the stubs", stub_head), ("chatbox/supabase_sierra_feedback.sql", open(FEEDBACK_SQL).read()),
                          ("the service-role grants", "grant all on public.sierra_feedback" + stub_tail)):
            ok, _, err = c.psql(sql)
            check(name + " loads", ok, err[-600:])

        # Rows stored before the migration, holding personal details: the dry run must count them.
        c.psql("insert into public.chat_interactions (question, response) values "
               "('email me at old@example.com', 'ok'), ('plain question', 'call 951-222-8000'), ('clean', 'clean');")
        c.psql("insert into public.sierra_feedback (turn_id, rating, question, note) values "
               "('turn-old-0001', 'down', 'clean', 'my id is X7654321'), ('turn-old-0002', 'up', 'clean', null);")

        for name in ("the migration", "the migration again (re-runnable)"):
            ok, _, err = c.psql(open(FORWARD).read())
            check(name + " loads", ok, err[-600:])

        # ── the dry run ──
        before = c.psql("select md5(string_agg(coalesce(question,'')||coalesce(response,''), '|' order by id::text)) "
                        "from public.chat_interactions;")[1]
        ok, out, err = c.psql(open(DRYRUN).read())
        check("the dry run runs", ok, err)
        try:
            got = {r["tbl"]: r for r in json.loads(out)}
        except ValueError:
            got = {}
        check("the dry run counts the chat rows to scrub",
              got.get("chat_interactions", {}).get("rows_to_scrub") == 2
              and got.get("chat_interactions", {}).get("rows_total") == 3, out)
        check("the dry run counts the feedback rows to scrub",
              got.get("sierra_feedback", {}).get("rows_to_scrub") == 1, out)
        check("the dry run returns no text", "example.com" not in out and "951" not in out and "X7654321" not in out)
        check("the dry run writes nothing", c.psql("select md5(string_agg(coalesce(question,'')||coalesce(response,''), "
                                                   "'|' order by id::text)) from public.chat_interactions;")[1] == before)

        # ── the quota ──
        svc = "set role service_role;"

        def take(day, ip, ipl, gl, role=svc):
            return c.psql("select public.chat_quota_take('%s', '%s', %d, %d);" % (day, ip, ipl, gl), role)

        r = [take("2026-12-09", "aaaa", 2, 100)[1] for _ in range(3)]
        check("the per-IP limit refuses at the limit", r == ["ok", "ok", "ip"], r)
        check("a refused turn is not counted", c.psql("select turns from public.chat_quota where day = '2026-12-09' "
                                                      "and scope = 'ip' and key = 'aaaa';")[1] == "2")
        check("the statewide row counts only the turns taken", c.psql(
            "select turns from public.chat_quota where day = '2026-12-09' and scope = 'global';")[1] == "2")
        r = [take("2026-12-09", "bbbb", 10, 3)[1], take("2026-12-09", "cccc", 10, 3)[1]]
        check("the statewide limit refuses past its cap", r == ["ok", "global"], r)
        check("a statewide refusal hands the IP turn back", c.psql(
            "select turns from public.chat_quota where day = '2026-12-09' and scope = 'ip' and key = 'cccc';")[1] == "0")
        check("a new day starts at zero", take("2026-12-10", "aaaa", 2, 100)[1] == "ok" and c.psql(
            "select turns from public.chat_quota where day = '2026-12-10' and scope = 'ip' and key = 'aaaa';")[1] == "1")
        check("bad arguments raise", not take("2026-12-09", "aaaa", 0, 100)[0])
        for role in ("anon", "authenticated"):
            check("%s cannot execute chat_quota_take" % role, not take("2026-12-09", "dddd", 5, 5, "set role %s;" % role)[0])
            check("%s cannot read chat_quota" % role,
                  not c.psql("select count(*) from public.chat_quota;", "set role %s;" % role)[0])
            check("%s cannot call sierra_redact_pii directly" % role,
                  not c.psql("select public.sierra_redact_pii('x');", "set role %s;" % role)[0])
        check("service_role reads chat_quota", c.psql("select count(*) from public.chat_quota;", svc)[0])
        check("chat_quota has RLS on", c.psql("select relrowsecurity from pg_class "
                                              "where oid = 'public.chat_quota'::regclass;")[1] == "t")
        check("PUBLIC holds no EXECUTE on chat_quota_take", c.psql(
            "select not exists (select 1 from information_schema.routine_privileges where routine_name = "
            "'chat_quota_take' and grantee in ('PUBLIC', 'anon', 'authenticated'));")[1] == "t")

        # ── redaction ──
        for raw, want in REDACT:
            got_ = c.psql("select public.sierra_redact_pii(%s);" % q(raw))[1]
            check("redacts: %s" % want, got_ == want, got_)
        for raw in UNCHANGED:
            got_ = c.psql("select public.sierra_redact_pii(%s);" % q(raw))[1]
            check("passes unchanged: %s" % raw, got_ == raw, got_)
        check("null stays null", c.psql("select public.sierra_redact_pii(null) is null;")[1] == "t")

        # ── the triggers, every writer ──
        ok, _, err = c.psql("insert into public.chat_interactions (session_id, question, response) values "
                            "('s-svc', 'I am at a@b.edu', 'call 951-222-8000');", svc)
        check("service-role insert loads", ok, err)
        check("the trigger redacts a service-role insert", c.psql(
            "select question || ' / ' || response from public.chat_interactions where session_id = 's-svc';")[1]
            == "I am at [email] / call [phone]")
        ok, _, err = c.psql("insert into public.chat_interactions (session_id, question) values ('s-anon', 'SSN 123-45-6789');",
                            "set role anon;")
        check("anon insert loads through its policy", ok, err)
        check("the trigger redacts an anon insert", c.psql(
            "select question from public.chat_interactions where session_id = 's-anon';")[1] == "SSN [ssn]")
        c.psql("update public.chat_interactions set response = 'mail x@y.org' where session_id = 's-anon';", svc)
        check("the trigger redacts an update", c.psql(
            "select response from public.chat_interactions where session_id = 's-anon';")[1] == "mail [email]")

        raw_q = "Can I get credit? My email is pat@student.edu"
        c.psql("insert into public.chat_interactions (session_id, question, response) values ('s-join', %s, 'yes');" % q(raw_q), svc)
        ok, _, err = c.psql("select public.sierra_feedback_upsert('turn-join-0001', 'down', 's-join', 'sierra', null, %s, 'yes', null);"
                            % q(raw_q), "set role anon;")
        check("the feedback RPC loads as anon", ok, err)
        check("the trigger redacts the feedback question", c.psql(
            "select question from public.sierra_feedback where turn_id = 'turn-join-0001';")[1]
            == "Can I get credit? My email is [email]")
        ok, _, err = c.psql("select public.sierra_feedback_upsert('turn-join-0001', 'down', null, null, null, null, null, "
                            "'reach me at 951-222-8000');", "set role anon;")
        check("a note upsert loads as anon", ok, err)
        check("the trigger redacts a note added by upsert", c.psql(
            "select note from public.sierra_feedback where turn_id = 'turn-join-0001';")[1] == "reach me at [phone]")
        check("the feedback-to-turn join still matches", c.psql(
            "select count(*) from public.sierra_feedback f join public.chat_interactions c "
            "on lower(trim(f.question)) = lower(trim(c.question)) where f.turn_id = 'turn-join-0001';")[1] == "1")
        ok, _, err = c.psql("select public.sierra_feedback_set_status('turn-join-0001', 'triaged');",
                            "set role anon; set test.team_pass = 'on';")
        check("the triage status write still works", ok, err)

        # ── retention where pg_cron cannot be installed (S789: the file now enables it itself) ──
        n = c.psql("select count(*) from public.chat_interactions;")[1]
        ok, _, err = c.psql(open(RETENTION).read())
        check("the retention file enables pg_cron in the file, and refuses where it cannot",
              "create extension if not exists pg_cron" in open(RETENTION).read() and not ok and "pg_cron" in err, err)
        check("and changes nothing", c.psql("select count(*) from public.chat_interactions;")[1] == n)

        # ── rollback ──
        quota_rows = c.psql("select count(*) from public.chat_quota;")[1]
        ok, _, err = c.psql(open(ROLLBACK).read())
        check("the rollback loads", ok, err)
        check("the rollback drops the functions", c.psql(
            "select to_regprocedure('public.chat_quota_take(date, text, integer, integer)') is null "
            "and to_regprocedure('public.sierra_redact_pii(text)') is null "
            "and to_regprocedure('public.chat_interactions_redact()') is null "
            "and to_regprocedure('public.sierra_feedback_redact()') is null;")[1] == "t")
        check("the rollback drops the triggers", c.psql(
            "select count(*) from pg_trigger where tgname in ('chat_interactions_redact', 'sierra_feedback_redact');")[1] == "0")
        check("the rollback keeps the rows and chat_quota",
              c.psql("select count(*) from public.chat_interactions;")[1] == n
              and c.psql("select count(*) from public.chat_quota;")[1] == quota_rows)
        check("the rollback is re-runnable", c.psql(open(ROLLBACK).read())[0])
        ok, _, err = c.psql(open(FORWARD).read())
        check("the migration re-applies after the rollback", ok, err)
    finally:
        c.stop()

    bad = 0
    for name, ok, why in results:
        print(("  ok   " if ok else "  FAIL ") + name + ("" if ok else "  -- " + str(why)[:400]))
        bad += 0 if ok else 1
    print("%d of %d passed" % (len(results) - bad, len(results)))
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
