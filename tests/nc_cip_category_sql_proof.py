#!/usr/bin/env python3
"""Run the noncredit category table's migration against a throwaway Postgres.

WHY. The table waited from 2026-11-07 for its picker (nc_cip_picker.js), and in that time its list of categories and the
picker's list parted: the table said elementary_secondary_basic_skills where kb/noncredit_cip_categories.json says
basic_skills, so every Basic Skills save would have been refused. This runs the committed files themselves and proves:
  (1) the table takes each of the ten categories the picker offers, and no other;
  (2) only a reviewer's sign-in writes; the team phrase reads; the anon key sees nothing;
  (3) the name and time come from the sign-in, whatever the page sends;
  (4) the second code is required on Short-Term Vocational and refused elsewhere;
  (5) a change files the row it replaced, a change that names an older save lands on nothing, and nobody can delete;
  (6) the rollback removes both tables.

It reuses tests/library_publishing_sql_proof.py's throwaway cluster; with no Postgres binaries it prints SKIP and
exits 0.

Run: python3 tests/nc_cip_category_sql_proof.py
"""
import importlib.util
import json
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def read(p):
    return open(os.path.join(ROOT, p), encoding="utf-8").read()


MIG = "kb/migrations/2026-11-07_nc_cip_category_decisions"
IDS = [c["id"] for c in json.loads(read("kb/noncredit_cip_categories.json"))["categories"]]
_spec = importlib.util.spec_from_file_location("libproof", os.path.join(ROOT, "tests/library_publishing_sql_proof.py"))
_lib = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(_lib)

STUBS = """
do $$ begin
  if not exists (select 1 from pg_roles where rolname = 'anon') then create role anon nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then create role authenticated nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'service_role') then create role service_role nologin bypassrls; end if;
end $$;
create schema if not exists auth;
create or replace function auth.jwt() returns jsonb language sql stable as
  $$ select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb $$;
grant usage on schema auth, public to anon, authenticated, service_role;
create function public.is_allowed_reviewer() returns boolean language sql stable as
  $$ select coalesce(auth.jwt() ->> 'email', '') like '%@example.org' $$;
create function public.team_pass_ok() returns boolean language sql stable as
  $$ select coalesce(current_setting('test.team_pass', true), '') = 'on' $$;
alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
"""
ANON = "set role anon;"
PHRASE = "set role anon; set test.team_pass = 'on';"
VISITOR = "set role authenticated; set request.jwt.claims = '{\"email\":\"visitor@elsewhere.net\"}';"


def reviewer(who):
    return "set role authenticated; set request.jwt.claims = '{\"email\":\"%s@example.org\"}';" % who


T = "public.nc_cip_category_decisions"
results = []


def check(name, cond, why=""):
    results.append((name, bool(cond), str(why)))


def add(key, cat, second="null"):
    return (f"insert into {T} (program_key, college, category, primary_cip, secondary_cip, confirmed_by) "
            f"values ('{key}', 'TEST', '{cat}', '32.0109', {second}, 'someone.else@example.org');")


def main():
    c = _lib.Cluster()
    c.db = "nc_cip_category_proof_%d" % os.getpid()
    if not c.start():
        print("SKIP - no Postgres binaries here (initdb, pg_ctl, psql); the proof runs where they are.")
        return 0
    try:
        ok, _, err = c.psql(STUBS)
        check("the stand-ins load", ok, err)
        for n in ("applies", "applies a second time"):
            ok, _, err = c.psql(read(MIG + ".sql"))
            check("the migration " + n, ok, err)
        ann = reviewer("ann")

        bad = [i for i in IDS if not c.psql(add("K|" + i, i, "'01.0605'" if i == "short_term_vocational" else "null"), ann)[0]]
        check("(1) each of the picker's ten categories saves", len(IDS) == 10 and not bad, bad)
        check("(1) a category the picker does not have is refused", not c.psql(add("K|x", "elementary_secondary_basic_skills"), ann)[0])

        for who, setup in (("the anon key", ANON), ("the team phrase", PHRASE), ("a signed-in person who is not a reviewer", VISITOR)):
            check(f"(2) {who} cannot add a row", not c.psql(add("K|no", "esl"), setup)[0])
            ok, out, err = c.psql(f"with u as (update {T} set note = 'x' returning 1) select count(*) from u;", setup)
            check(f"(2) {who} cannot change a row", not ok or out == "0", out or err)
        check("(2) the anon key sees no row", c.psql(f"select count(*) from {T};", ANON)[1] == "0")
        check("(2) the team phrase reads the rows", c.psql(f"select count(*) from {T};", PHRASE)[1] == "10")

        check("(3) the row carries the person who signed in, not the name the page sent",
              c.psql(f"select distinct confirmed_by from {T};", ann)[1] == "ann@example.org")

        check("(4) Short-Term Vocational without a second code is refused", not c.psql(add("K|s", "short_term_vocational"), ann)[0])
        check("(4) a second code on another category is refused", not c.psql(add("K|e", "esl", "'01.0605'"), ann)[0])

        at = c.psql(f"select confirmed_at from {T} where program_key = 'K|esl';", ann)[1]
        change = (f"with u as (update {T} set category = 'workforce_preparation', primary_cip = '32.0107' "
                  f"where program_key = 'K|esl' and confirmed_at = '{at}' returning 1) select count(*) from u;")
        check("(5) a change that names the save it read lands", c.psql(change, reviewer("bo"))[1] == "1")
        check("(5) the same change again names an older save and lands on nothing", c.psql(change, ann)[1] == "0")
        H = "public.nc_cip_category_decisions_history"
        check("(5) the row it replaced is filed, with who changed it",
              c.psql(f"select before ->> 'category', before ->> 'confirmed_by', changed_by from {H};", ann)[1] == "esl|ann@example.org|bo@example.org")
        check("(5) a reviewer cannot delete a row", not c.psql(f"delete from {T};", ann)[0])
        check("(5) a reviewer cannot write the history", not c.psql(f"insert into {H} (program_key, before) values ('x', '{{}}');", ann)[0])

        ok, _, err = c.psql(read(MIG + "_rollback.sql"))
        gone = c.psql(f"select to_regclass('{T}') is null and to_regclass('{H}') is null;")[1]
        check("(6) the rollback removes both tables", ok and gone == "t", err)
    finally:
        c.stop()
    bad = [r for r in results if not r[1]]
    for name, good, why in results:
        print(("PASS " if good else "FAIL ") + name + ("" if good else "  -- " + why))
    print(f"\n{len(results) - len(bad)}/{len(results)} passed")
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
