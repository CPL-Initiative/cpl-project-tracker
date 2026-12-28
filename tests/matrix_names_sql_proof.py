#!/usr/bin/env python3
"""The Team & RACI matrix by name, proven in a throwaway Postgres (kb/migrations/2026-12-28_s880_matrix_names_view.sql, then ..._matrix_read_rule.sql).

Each file runs inside the migration runner's own nets (scripts/supabase_migrate.py, wrap()), so its declared rows are proven with it.
(1) the view holds every row, everyone on it by name and in order, and no address however an entry is written; (2) every role reads it and none writes to it;
(3) the table refuses a record of names alone from every role, and takes what the pages save; (4) the table answers the page's key with the team phrase and
gives it no row without, answers a signed-in reviewer and the jobs' role whole, and gives a signed-in person who is not a reviewer no row; (5) saves need what
they needed; (6) the nightly check (2026-12-26_s879_nightly_database_check.sql) reads zero before, between and after; (7) a file run out of its order stops, and
so does one that finds the Team Directory's rule changed; (8) each rollback leaves what stood before its file; (9) the read rule holds beside named column grants.

The rule compared with is read from the file that made it for team_members. Every person here is invented. It needs Postgres binaries (see
tests/library_publishing_sql_proof.py). With none it prints SKIP and exits 0.

Run: python3 tests/matrix_names_sql_proof.py
"""
import importlib.util
import json
import os
import re
import sys

sys.dont_write_bytecode = True
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def load(name, rel):
    spec = importlib.util.spec_from_file_location(name, os.path.join(ROOT, rel))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def read(name):
    return open(os.path.join(ROOT, "kb", "migrations", name), encoding="utf-8").read()


Cluster = load("libproof", "tests/library_publishing_sql_proof.py").Cluster
M = load("supabase_migrate", "scripts/supabase_migrate.py")
VIEW, VIEW_BACK, RULE, RULE_BACK = (read("2026-12-28_s880_matrix_%s.sql" % x) for x in ("names_view", "names_view_rollback", "read_rule", "read_rule_rollback"))
NIGHTLY = read("2026-12-26_s879_nightly_database_check.sql")
TM_SELECT = re.search(r"create policy tm_select on public\.team_members[^;]*;", read("2026-11-05_security_step2_phrase_lockout_orphans_team_members.sql")).group(0)
results = []


def check(name, cond, why=""):
    results.append((name, bool(cond), why))


def person(name, email=None):
    return {"name": name, "email": "%s@example.org" % name.split()[0].lower() if email is None else email}


ANA, BO, CY, DEE = person("Ana Example"), person("Bo Sample-Jones"), person("Cy O'Test"), person("Dee Example", "")
ROWS = {("activity", "1"): {"R": [ANA], "A": [BO], "C": [], "I": [CY, DEE]}, ("project", "1.1"): {"R": [CY, ANA, BO], "A": [ANA], "C": [DEE], "I": []},
        ("project", "1.2"): {"R": [], "A": [], "C": [], "I": []}, ("project", "1.3"): {"R": [BO]}}


def by_name(raci):
    return {k: [{"name": p["name"]} for p in raci.get(k, [])] for k in "RACI"}


def lit(value):
    return "'%s'" % json.dumps(value).replace("'", "''")


STUBS = """do $$ begin
  if not exists (select 1 from pg_roles where rolname = 'anon') then create role anon nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then create role authenticated nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'service_role') then create role service_role nologin bypassrls; end if;
end $$;
grant usage on schema public to anon, authenticated, service_role;
-- as Supabase grants a new table and view
alter default privileges in schema public grant select on tables to anon, authenticated;
alter default privileges in schema public grant all on tables to service_role;
create function public.team_pass_ok() returns boolean language sql stable as
  $$ select coalesce(nullif(current_setting('request.headers', true), '')::json ->> 'x-team-pass', '') = 'the phrase' $$;
create function public.is_allowed_reviewer() returns boolean language sql stable as $$ select coalesce(current_setting('test.who', true), '') = 'a reviewer' $$;
create table public.team_members (id int primary key, name text not null, email text, nudge boolean not null default true);
create table public.item_raci (item_type text not null check (item_type in ('activity', 'project')), item_id text not null, raci jsonb not null default '{}',
  scope text not null default 'cpl-initiative', updated_at timestamptz not null default now(), updated_by text, primary key (item_type, item_id));
alter table public.team_members enable row level security;
alter table public.item_raci enable row level security;
create policy tm_write on public.team_members for all using (public.is_allowed_reviewer() or public.team_pass_ok()) with check (public.is_allowed_reviewer() or public.team_pass_ok());
create policy ir_select on public.item_raci for select using (true);
create policy ir_write on public.item_raci for all using (public.is_allowed_reviewer() or public.team_pass_ok()) with check (public.is_allowed_reviewer() or public.team_pass_ok());
grant insert, update, delete on public.team_members, public.item_raci to anon, authenticated;
-- the live ensure_rls event trigger: a new table starts with its row rules on, the runner's backup copy of a deleted row included
create function public.rls_auto_enable() returns event_trigger language plpgsql as $$
declare r record;
begin
  for r in select object_identity from pg_event_trigger_ddl_commands() where object_type = 'table' and schema_name = 'public' loop
    execute format('alter table %s enable row level security', r.object_identity);
  end loop;
end $$;
create event trigger ensure_rls on ddl_command_end when tag in ('CREATE TABLE') execute function public.rls_auto_enable();
-- what the nightly check reads beside the catalogs
create schema storage;
create table storage.buckets (id text primary key, public boolean not null);
create table public.map_data_loads (table_name text, loaded_at timestamptz);
create table public.map_credential_students_daily (load_date date);
"""
# Everything the two files may touch: the table's rules, grants, checks and rows; the views and functions there are; the nightly check's list.
STATE = """select jsonb_build_object(
  'rules', (select jsonb_agg(to_jsonb(p) order by p.policyname) from pg_policies p where p.schemaname = 'public' and p.tablename = 'item_raci'),
  'grants', (select relacl::text from pg_class where oid = 'public.item_raci'::regclass),
  'checks', (select jsonb_agg(conname || ' ' || pg_get_constraintdef(oid) order by conname) from pg_constraint where conrelid = 'public.item_raci'::regclass),
  'views', (select jsonb_agg(relname || coalesce(relacl::text, '') order by relname) from pg_class where relnamespace = 'public'::regnamespace and relkind in ('v', 'm')),
  'functions', (select jsonb_agg(oid::regprocedure::text || coalesce(proacl::text, '') order by oid::regprocedure::text) from pg_proc where pronamespace = 'public'::regnamespace),
  'reviewed', (select jsonb_agg(kind || ' ' || name order by name) from public.database_check_reviewed),
  'rows', (select jsonb_agg(to_jsonb(i) order by i.item_type, i.item_id) from public.item_raci i));"""


def main():
    c = Cluster()
    c.db = "matrix_names_proof_%d" % os.getpid()
    if not c.start():
        print("SKIP - no Postgres binaries here (initdb, pg_ctl, psql); the proof runs where they are.")
        return 0
    turn = [0]

    def run(sql):
        """As the migration runner applies a file."""
        rows, rewrites, why = M.declarations(sql)
        turn[0] += 1
        return (False, "", why) if why else c.psql(M.wrap(sql, rows, rewrites, "202612281200%02d" % turn[0]))

    def ask(role, sql, phrase=None, who=None):
        head = {"x-team-pass": phrase} if phrase else {}
        return c.psql(sql, "set role %s; select set_config('request.headers', %s, false), set_config('test.who', '%s', false) \\g /dev/null" % (role, lit(head), who or ""))

    def matrix(relation, role, **by):
        """{(item_type, item_id): raci} as a reader gets it, or the refusal."""
        ok, out, err = ask(role, "select coalesce(jsonb_agg(jsonb_build_array(item_type, item_id, raci) order by item_type, item_id), '[]') from public.%s;" % relation, **by)
        return {(t, i): r for t, i, r in json.loads(out)} if ok else err

    def state():
        ok, out, err = c.psql(STATE)
        return json.loads(out) if ok else err

    def nightly():
        got = json.loads(c.psql("select public.database_check();")[1] or "{}")
        got.pop("checked_at", None)
        return len(got) == 8 and not any(got.values()), got

    KEY, PHRASE = dict(role="anon"), dict(role="anon", phrase="the phrase")
    REVIEWER, SIGNED_IN, JOBS = dict(role="authenticated", who="a reviewer"), dict(role="authenticated", who="someone else"), dict(role="service_role")
    try:
        ok, _, err = c.psql(STUBS + TM_SELECT + "insert into public.item_raci (item_type, item_id, raci) values %s;" % ", ".join("('%s', '%s', %s)" % (t, i, lit(r)) for (t, i), r in ROWS.items()))
        check("the two tables load as they stand", ok, err)
        ok, _, err = c.psql(NIGHTLY)
        check("(6) the nightly check loads, and reads zero", ok and nightly()[0], err or nightly()[1])
        start = state()

        before = start
        ok, _, err = run(RULE)
        check("(7) the read rule stops while the view is not there, and changes nothing", not ok and "matrix_names_view.sql first" in err and state() == before, err)

        # ── the view ──
        c.psql("create function public.unreviewed() returns int language sql security definer set search_path = '' as 'select 1';")
        ok, _, err = run(VIEW)
        check("(7) the view's file stops when anything else is open and unreviewed", not ok and "something else was open" in err, err)
        c.psql("drop function public.unreviewed();")
        c.psql("insert into public.item_raci (item_type, item_id, raci) values ('project', '9.9', %s);" % lit({"R": [{"name": "Ana Example"}]}))
        ok, _, err = run(VIEW)
        check("(3) it stops when a row on file already holds a name alone", not ok and "item_raci_people_carry_email" in err, err)
        c.psql("delete from public.item_raci where item_id = '9.9';")
        check("(7) and neither left anything behind", state() == start, state())
        ok, _, err = run(VIEW)
        check("the view applies through the runner's nets, with the one row it declares", ok, err)
        viewed = state()
        check("(8) it adds a view, a function and a check, and moves no rule, grant or row of the table", all(viewed[k] == start[k] for k in ("rules", "grants", "rows"))
              and [len(viewed[k] or []) - len(start[k] or []) for k in ("views", "functions", "checks", "reviewed")] == [1, 1, 1, 1], viewed)
        check("(6) the nightly check still reads zero", nightly()[0], nightly()[1])

        names = {k: by_name(r) for k, r in ROWS.items()}
        for who, by in (("the page's key", KEY), ("the key with the team phrase", PHRASE), ("a signed-in reviewer", REVIEWER), ("anyone signed in", SIGNED_IN), ("the jobs' role", JOBS)):
            got = matrix("item_raci_names", **by)
            check("(1) %s reads every row, everyone on it by name and in order" % who, got == names, got)
            no = [ask(sql=s, **by) for s in ("insert into public.item_raci_names (item_type, item_id, raci) values ('project', '7.7', '{}');", "update public.item_raci_names set raci = '{}';",
                                              "delete from public.item_raci_names;")]
            check("(2) %s writes nothing through it" % who, not any(r[0] for r in no), no)
        ok, out, err = ask("anon", "select string_agg(attname, ',' order by attnum) from pg_attribute where attrelid = 'public.item_raci_names'::regclass and attnum > 0;")
        check("(1) it has the five columns the design names", out == "item_type,item_id,raci,scope,updated_at", err or out)
        check("(4) until the read rule changes, the table answers as it did", matrix("item_raci", **KEY) == ROWS, matrix("item_raci", **KEY))

        odd = {"R": [person("ana@example.org", "ana@example.org"), person("Bo  Sample <bo@example.org>", "bo@example.org"), person(" ", ""), {"email": "cy@example.org"}, {"name": None, "email": ""},
                     dict(person("Dee Example"), phone="951-555-0100")], "A": person("Eve Example"), "Z": [person("Fay Example")]}
        ok, _, err = c.psql("insert into public.item_raci (item_type, item_id, raci) values ('project', '8.8', %s);" % lit(odd))
        got = matrix("item_raci_names", **KEY).get(("project", "8.8"))
        check("(1) an entry shows its name's words and nothing else: no address, no other field, no other list, and no entry that is only an address or has no name",
              ok and got == {"R": [{"name": "Bo Sample"}, {"name": "Dee Example"}], "A": [{"name": "Eve Example"}], "C": [], "I": []}, err or got)
        c.psql("delete from public.item_raci where item_id = '8.8';")

        # ── what the table takes ──
        def save(raci, **by):
            return ask(sql="update public.item_raci set raci = %s where item_type = 'project' and item_id = '1.1' returning item_id;" % lit(raci), **by)
        for who, by in (("the team phrase", PHRASE), ("a signed-in reviewer", REVIEWER), ("the jobs' role", JOBS)):
            for what, raci in (("a record of names alone", names[("project", "1.1")]), ("one name alone among full entries", {"R": [CY, {"name": "Ana Example"}], "A": [ANA], "C": [], "I": []}),
                               ("a bare name", {"R": ["Ana Example"]})):
                ok, _, err = save(raci, **by)
                # the refusal shows a browser nothing of the row; the jobs' role, which row rules do not hold, is told which row
                check("(3) %s cannot save %s" % (who, what), not ok and "item_raci_people_carry_email" in err and ("@" not in err or by is JOBS), err)
        check("(3) and the row stands", matrix("item_raci", **JOBS) == ROWS)

        # ── the read rule ──
        c.psql("drop policy tm_select on public.team_members; create policy tm_select on public.team_members for select to anon, authenticated using (public.is_allowed_reviewer());")
        ok, _, err = run(RULE)
        check("(7) the read rule stops when the Team Directory's is another", not ok and "Team Directory" in err and state() == viewed, err)
        c.psql("drop policy tm_select on public.team_members; " + TM_SELECT + " create policy wide on public.item_raci for select using (item_type = 'activity');")
        ok, _, err = run(RULE)
        check("(7) and when another rule would read more widely", not ok and "Team Directory" in err, err)
        c.psql("drop policy wide on public.item_raci;")
        ok, _, err = run(RULE)
        ruled = state()
        check("the read rule applies through the runner's nets, writing no row", ok, err)
        ok, _, err = run(RULE)
        check("and applies again to the same end", ok and state() == ruled, err)
        check("(8) it moves that one rule and nothing else", {k: v for k, v in ruled.items() if k != "rules"} == {k: v for k, v in viewed.items() if k != "rules"}
              and [r for r in ruled["rules"] if r["policyname"] != "ir_select"] == [r for r in start["rules"] if r["policyname"] != "ir_select"], ruled["rules"])
        check("(6) the nightly check still reads zero", nightly()[0], nightly()[1])

        check("(4) the page's key without the phrase gets no row from the table", matrix("item_raci", **KEY) == {}, matrix("item_raci", **KEY))
        check("(4) nor with another phrase", matrix("item_raci", role="anon", phrase="an old phrase") == {})
        check("(4) nor does a signed-in person who is not a reviewer", matrix("item_raci", **SIGNED_IN) == {})
        for who, by in (("the key with the team phrase", PHRASE), ("a signed-in person with the team phrase", dict(SIGNED_IN, phrase="the phrase")), ("a signed-in reviewer", REVIEWER), ("the jobs' role", JOBS)):
            check("(4) %s reads the table whole" % who, matrix("item_raci", **by) == ROWS, matrix("item_raci", **by))
        for who, by in (("the page's key", KEY), ("anyone signed in", SIGNED_IN)):
            check("(4) %s still reads the view" % who, matrix("item_raci_names", **by) == names, matrix("item_raci_names", **by))

        fuller = {"R": [CY, ANA, BO, person("Eve Example")], "A": [ANA], "C": [DEE], "I": []}
        for who, by in (("the team phrase", PHRASE), ("a signed-in reviewer", REVIEWER)):
            ok, out, err = save(fuller, **by)
            check("(5) %s saves a full record, and the answer names the row" % who, ok and out == "1.1" and matrix("item_raci", **by)[("project", "1.1")] == fuller, err or out)
            ok, _, err = ask(sql="insert into public.item_raci (item_type, item_id, raci, updated_by) values ('project', '6.6', %s, '(team)');" % lit({"R": [ANA]}), **by)
            check("(5) %s adds a row" % who, ok, err)
            c.psql("delete from public.item_raci where item_id = '6.6'; update public.item_raci set raci = %s where item_id = '1.1' and item_type = 'project';" % lit(ROWS[("project", "1.1")]))
        for who, by in (("the page's key", KEY), ("another phrase", dict(role="anon", phrase="an old phrase")), ("a signed-in person who is not a reviewer", SIGNED_IN)):
            ok, out, _ = save(fuller, **by)
            no, _, err = ask(sql="insert into public.item_raci (item_type, item_id, raci) values ('project', '6.6', '{}');", **by)
            check("(5) %s changes no row and adds none" % who, ok and out == "" and not no and "row-level security" in err and "@" not in err, err or out)

        # ── beside named column grants ──
        c.psql("revoke select on public.item_raci from anon; grant select (item_type, item_id, raci, scope, updated_at) on public.item_raci to anon;")
        check("(9) with the table's columns granted by name, the phrase reads what the page asks for and the key alone gets no row",
              matrix("item_raci", **PHRASE) == ROWS and matrix("item_raci", **KEY) == {} and matrix("item_raci_names", **KEY) == names)
        ok, out, err = save(fuller, **PHRASE)
        check("(9) and it still saves", ok and out == "1.1", err or out)
        c.psql("update public.item_raci set raci = %s where item_id = '1.1' and item_type = 'project'; revoke select (item_type, item_id, raci, scope, updated_at) on public.item_raci from anon; "
               "grant select on public.item_raci to anon;" % lit(ROWS[("project", "1.1")]))

        # ── the way back ──
        def same(a, b):
            """Every part of the two states; a row's updated_at and the order a grant is listed in are not part of it."""
            def plain(s):
                return dict(s, grants=sorted(s["grants"].strip("{}").split(",")), rows=[{k: v for k, v in r.items() if k != "updated_at"} for r in s["rows"]])
            return plain(a) == plain(b)
        ok, _, err = run(VIEW_BACK)
        check("(7) the view's rollback stops while the read rule stands", not ok and "matrix_read_rule_rollback.sql first" in err and matrix("item_raci_names", **KEY) == names, err)
        ok, _, err = run(RULE_BACK)
        check("(8) the read rule's rollback leaves what stood before it", ok and same(state(), viewed) and matrix("item_raci", **KEY) == ROWS, err or state())
        ok, _, err = run(VIEW_BACK)
        check("(8) the view's rollback, with the one row it declares, leaves what stood before it", ok and same(state(), start), err or state())
        check("(6) and the nightly check reads zero", nightly()[0], nightly()[1])
        ok, _, err = run(VIEW)
        ok2, _, err2 = run(RULE)
        check("(8) both apply again after their rollbacks", ok and ok2 and same(state(), ruled), err or err2 or state())
    except Exception as e:      # a file that did not apply leaves nothing to ask: the checks above say which, so print them
        check("the proof runs to its end", False, "%s at line %d: %s" % (type(e).__name__, e.__traceback__.tb_lineno, e))
    finally:
        c.stop()
    bad = [r for r in results if not r[1]]
    for name, good, why in results:
        print("%s - %s%s" % ("PASS" if good else "FAIL", name, "" if good else ": " + str(why)[-500:]))
    print("%d/%d checks passed" % (len(results) - len(bad), len(results)))
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
