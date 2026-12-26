#!/usr/bin/env python3
"""The daily limit on the public forms, proven in a throwaway Postgres (kb/migrations/2026-12-26_s879_form_day_limits.sql).

(1) a form takes rows up to its limit for the day and refuses the next one with 429; (2) rows older than a day free their place; (3) one full
table stops no other; (4) a changed rating still saves on a full day; (5) nobody new may call the function, and the forms' own checks stand;
(6) the rollback leaves no trace.

It needs Postgres binaries (see tests/library_publishing_sql_proof.py). With none it prints SKIP and exits 0.

Run: python3 tests/form_day_limits_sql_proof.py
"""
import importlib.util
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
M = os.path.join(ROOT, "kb", "migrations")
FORWARD, ROLLBACK = (open(os.path.join(M, "2026-12-26_s879_form_day_limits%s.sql" % x), encoding="utf-8").read() for x in ("", "_rollback"))
BASE = [open(os.path.join(M, f), encoding="utf-8").read() for f in ("2026-11-06_credential_priority_requests.sql", "2026-11-06_credential_submissions.sql")]
# The ratings table and its writer, as they stand live (read 2026-12-26); no file in kb/migrations creates them.
RATINGS = """create table public.sierra_feedback (turn_id text primary key, rating text not null, note text, created_at timestamptz not null default now());
create function public.sierra_feedback_upsert(p_turn_id text, p_rating text, p_note text default null) returns void language plpgsql security definer set search_path to 'public' as $f$
begin
  insert into public.sierra_feedback (turn_id, rating, note) values (p_turn_id, p_rating, p_note)
  on conflict (turn_id) do update set rating = excluded.rating, note = coalesce(excluded.note, sierra_feedback.note);
end $f$;
grant execute on function public.sierra_feedback_upsert(text, text, text) to anon;"""

spec = importlib.util.spec_from_file_location("libproof", os.path.join(ROOT, "tests", "library_publishing_sql_proof.py"))
_lib = importlib.util.module_from_spec(spec)
spec.loader.exec_module(_lib)
results = []


def check(name, cond, why=""):
    results.append((name, bool(cond), why))


def main():
    c = _lib.Cluster()
    c.db = "form_day_limits_proof_%d" % os.getpid()
    if not c.start():
        print("SKIP - no Postgres binaries here (initdb, pg_ctl, psql); the proof runs where they are.")
        return 0
    anon = "set role anon;"
    try:
        ok, _, err = c.psql(STUBS)
        check("the stand-ins load", ok, err)
        for sql in BASE + [RATINGS]:
            ok, _, err = c.psql(sql)
            check("a form's table applies as it stands", ok, err)
        ok, out, err = c.psql(FORWARD)
        check("the limits apply, one on each table", ok and "form day limits|3" in out, err or out)

        def fill(table, cols, vals, n, age="0 hours"):
            return c.psql("insert into public.%s (%s, created_at) select %s, now() - interval '%s' from generate_series(1, %d) g;" % (table, cols, vals, age, n))

        def add(name):
            return c.psql(anon + "select public.credential_submission_add('%s', 'An Issuer', 'badge', 'https://a.example/x');" % name)

        ok, _, err = fill("credential_submissions", "name, issuer, kind, link", "'Old ' || g, 'An Issuer', 'badge', 'https://a.example/x'", 150, "25 hours")
        check("(2) yesterday's rows are on file", ok, err)
        ok, _, err = fill("credential_submissions", "name, issuer, kind, link", "'New ' || g, 'An Issuer', 'badge', 'https://a.example/x'", 199)
        check("(1) 199 of today's rows are taken", ok, err)
        ok, out, err = add("The two hundredth")
        check("(1) the form takes the 200th row of the day", ok and out.endswith("t"), err or out)
        ok, _, err = c.psql("\\set VERBOSITY verbose\n" + anon + "select public.credential_submission_add('One more', 'An Issuer', 'badge', 'https://a.example/x');")
        check("(1) and refuses the 201st with 429, in words a person can act on", not ok and "PT429" in err and "send it again tomorrow" in err, err)
        ok, out, _ = c.psql("select count(*) from public.credential_submissions where name in ('The two hundredth', 'One more');")
        check("(1) the refused row left nothing behind", out == "1", out)
        ok, _, err = add("x")
        check("(5) a form's own check still answers first", not ok and "2 to 200 characters" in err, err)
        ok, _, err = c.psql(anon + "select public.credential_priority_request('A credential');")
        check("(3) the other form still takes a request", ok, err)
        c.psql("update public.credential_submissions set created_at = now() - interval '25 hours' where name = 'New 1';")
        ok, _, err = add("The day after")
        check("(2) a place frees as a row passes a day", ok, err)

        ok, _, err = fill("sierra_feedback", "turn_id, rating", "'turn-' || g, 'up'", 1000)
        check("(4) the ratings fill their day", ok, err)
        ok, _, err = c.psql(anon + "select public.sierra_feedback_upsert('turn-7', 'down', 'It missed my question');")
        ok2, out, _ = c.psql("select rating || '|' || note from public.sierra_feedback where turn_id = 'turn-7';")
        check("(4) a changed rating still saves on a full day", ok and out == "down|It missed my question", err or out)
        ok, _, err = c.psql(anon + "select public.sierra_feedback_upsert('turn-new', 'up');")
        check("(4) a new rating waits for tomorrow", not ok and "today is full" in err, err)

        ok, out, _ = c.psql("select string_agg(r || ':' || has_function_privilege(r, 'public.rows_in_a_day()', 'execute'), ',' order by r) from unnest(array['anon','authenticated']) r;")
        check("(5) no visitor may call the function", out == "anon:false,authenticated:false", out)
        ok, _, err = c.psql(ROLLBACK)
        ok2, out, _ = c.psql("select (select count(*) from pg_trigger where tgname = 'rows_in_a_day') || '|' || (select count(*) from pg_proc where proname = 'rows_in_a_day') || '|' || (select count(*) from public.sierra_feedback);")
        check("(6) the rollback takes the limit away and keeps every row", ok and out == "0|0|1000", err or out)
        ok, _, err = c.psql(anon + "select public.sierra_feedback_upsert('turn-new', 'up');")
        check("(6) and the form takes rows as before", ok, err)
    finally:
        c.stop()
    bad = [r for r in results if not r[1]]
    for name, good, why in results:
        print("%s - %s%s" % ("PASS" if good else "FAIL", name, "" if good else ": " + str(why)[-300:]))
    print("%d/%d checks passed" % (len(results) - len(bad), len(results)))
    return 1 if bad else 0


STUBS = """do $$ begin
  if not exists (select 1 from pg_roles where rolname = 'anon') then create role anon nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then create role authenticated nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'service_role') then create role service_role nologin bypassrls; end if;
end $$;
grant usage on schema public to anon, authenticated, service_role;
create schema if not exists auth;
create or replace function auth.jwt() returns jsonb language sql stable as $$ select '{}'::jsonb $$;
create or replace function auth.uid() returns uuid language sql stable as $$ select null::uuid $$;
create or replace function auth.role() returns text language sql stable as $$ select current_user::text $$;
create or replace function public.is_allowed_reviewer() returns boolean language sql stable as $$ select false $$;
create or replace function public.team_pass_ok() returns boolean language sql stable as $$ select false $$;"""

if __name__ == "__main__":
    sys.exit(main())
