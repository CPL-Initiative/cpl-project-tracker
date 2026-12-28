#!/usr/bin/env python3
"""A college's open questions carry a plain label, proven in a throwaway Postgres
(kb/migrations/2026-12-28_s880_open_questions_plain_label.sql and its rollback).

The file runs inside the migration runner's own nets (scripts/supabase_migrate.py, wrap()), so its declared rows are proven with it.
(1) every entry that had a label reads "a curator", and no question, note, date, order, verdict id or other column moves; (2) a
college with no such entry is untouched; (3) a reviewer's Needs a fix files the label, while the verdict's own row and
procedure_by keep who saved it, and a Confirm files nothing; (4) a person who is not a reviewer is refused; (5) a third
college, or another text in the function's place, rolls the whole file back; (6) the rollback puts back both rows and the
function word for word, and leaves a row written since alone; (7) the committed file and the migration hold one text.

Every person here is invented. It needs Postgres binaries (see tests/library_publishing_sql_proof.py). With none it prints SKIP and exits 0.
Run: python3 tests/open_questions_label_sql_proof.py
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


def read(rel):
    return open(os.path.join(ROOT, rel), encoding="utf-8").read()


Cluster = load("libproof", "tests/library_publishing_sql_proof.py").Cluster
M = load("supabase_migrate", "scripts/supabase_migrate.py")
NAME = "kb/migrations/2026-12-28_s880_open_questions_plain_label"
FILE, BACK = read(NAME + ".sql"), read(NAME + "_rollback.sql")
VERDICTS, REGISTRY = read("chatbox/supabase_program_record_verdicts.sql"), read("kb/supabase_program_source_registry.sql")
results = []


def check(name, cond, why=""):
    results.append((name, bool(cond), why))


def function(text, name, last=False):
    found = re.findall(r"create or replace function public\.%s\(.*?\n\$\$;\n" % name, text, re.S)
    return found[-1 if last else 0]


WHO = "ana@example.org"
STUBS = """do $$ begin
  if not exists (select 1 from pg_roles where rolname = 'anon') then create role anon nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then create role authenticated nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'service_role') then create role service_role nologin bypassrls; end if;
end $$;
create schema auth;
grant usage on schema public, auth to anon, authenticated, service_role;
create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('test.jwt', true), ''), '{}')::jsonb $$;
create function public.is_allowed_reviewer() returns boolean language sql stable as $$ select coalesce(auth.jwt() ->> 'email', '') = '%s' $$;
create table public.program_source_registry (college text primary key, procedure jsonb, procedure_by text, procedure_at timestamptz,
  corrected_by text, corrected_at timestamptz, sequence_checked_run text, cor_checked_run text, census_run_id text, updated_at timestamptz);
create table public.program_source_registry_history (id bigint generated always as identity primary key, college text not null,
  changed_at timestamptz not null default now(), changed_by text, op text not null, old_row jsonb not null);
create table public.program_requirement_records (college text not null, control_number text not null, program_title text, record jsonb not null,
  checks jsonb, checked boolean not null default false, checked_by text, checked_at timestamptz, primary key (college, control_number));
""" % WHO


def entry(n, by=None):
    e = {"question": "Program %d (%05d): a reviewer's reading" % (n, n), "next": "The note's words, %d" % n, "on": "2026-10-10", "verdict": n}
    if by:
        e["by"] = by
    return e


PROC = {"Alder College": {"v": 4, "hosts": ["alder.example.org"], "runs": [{"by": WHO, "id": "r1"}], "open": [entry(1), entry(2, WHO), entry(3), entry(4, WHO)]},
        "Birch College": {"v": 9, "hosts": [], "open": [entry(5, "bo@example.org"), entry(6)]},
        "Cedar College": {"v": 2, "hosts": [], "open": [entry(7), entry(8)]}, "Dogwood College": {"v": 1, "hosts": []}, "Elm College": None}


def labeled(proc):
    return dict(proc, open=[dict(e, by="a curator") if "by" in e else e for e in proc["open"]]) if proc and "open" in proc else proc


def main():
    c = Cluster()
    if not c.start():
        print("SKIP - no Postgres binaries here (initdb, pg_ctl, psql); the proof runs where they are.")
        return 0
    turn = [0]

    def run(sql):
        turn[0] += 1
        rows, rewrites, why = M.declarations(sql)
        return (False, "", why) if why else c.psql(M.wrap(sql, rows, rewrites, "202612281200%02d" % turn[0]))

    def q(sql, email=None):
        return c.psql(sql, "set role authenticated; select set_config('test.jwt', '%s', false) \\g /dev/null" % json.dumps({"email": email}) if email else "")

    def one(sql):
        ok, out, err = c.psql(sql)
        assert ok, err
        return out

    def procs():
        return json.loads(one("select jsonb_object_agg(college, procedure) from public.program_source_registry;"))

    def rest():
        return one("select jsonb_agg(to_jsonb(r) - 'procedure' - 'updated_at' order by college) from public.program_source_registry r;")

    def text():
        return one("select md5(prosrc) || coalesce(proacl::text, '') from pg_proc where proname = 'program_record_verdict_add';")

    def verdict(kind, note, email):
        return q("select public.program_record_verdict_add('Cedar College', '00001', '%s', %s, public.program_record_fp((select record from public.program_requirement_records)));"
                 % (kind, "'%s'" % note if note else "null"), email)
    try:
        before_fn = function(BACK, "program_record_verdict_add") + re.search(r"revoke all on function public\.program_record_verdict_add.*?service_role;\n", BACK, re.S).group(0)
        ok, _, err = c.psql(STUBS + function(REGISTRY, "program_source_registry_keep_history", last=True) + function(REGISTRY, "program_source_procedure_set", last=True)
                            + "create trigger program_source_registry_history before delete or update on public.program_source_registry for each row execute function public.program_source_registry_keep_history();\n"
                            + VERDICTS + before_fn
                            + "insert into public.program_requirement_records (college, control_number, program_title, record, checks) values ('Cedar College', '00001', 'Welding', '{\"program\": {}, \"blocks\": []}', '{\"coverage\": true, \"invented\": true, \"arithmetic\": \"equal\"}');\n"
                            + "grant select on public.program_requirement_records to authenticated;\n"
                            + "insert into public.program_source_registry (college, procedure, procedure_by, census_run_id) values %s;" % ", ".join(
                                "('%s', %s, 'the session', 'census-1')" % (k, "'%s'" % json.dumps(v).replace("'", "''") if v else "null") for k, v in PROC.items()))
        check("the tables and functions stand as the committed files make them", ok, err[-300:])
        base_fn, base_rest, base = text(), rest(), procs()
        check("the start holds the entries as written", base == PROC)

        # (5) first, on the start: a third college, then another function in place. Each leaves everything as it was.
        c.psql("update public.program_source_registry set procedure = jsonb_set(procedure, '{open,0,by}', '\"cy@example.org\"') where college = 'Cedar College';")
        ok, _, err = run(FILE)
        check("an entry at a third college rolls the whole file back", not ok and text() == base_fn and procs()["Alder College"] == PROC["Alder College"], err[-200:])
        c.psql("update public.program_source_registry set procedure = procedure #- '{open,0,by}' where college = 'Cedar College';")
        c.psql(before_fn.replace("filed  boolean := false;", "filed  boolean := false; -- newer"))
        newer = text()
        ok, _, err = run(FILE)
        check("another text in the function's place is refused, and stays", not ok and "changed since this file was written" in err and text() == newer and procs() == PROC, err[-200:])
        c.psql(before_fn)
        check("the start is back", text() == base_fn and procs() == PROC and rest() == base_rest)

        stamp = one("select jsonb_object_agg(college, coalesce(updated_at::text, 'none')) from public.program_source_registry;")
        ok, _, err = run(FILE)
        check("the file runs inside the runner's nets, two rows and two history rows", ok, err[-300:])
        check("every entry with a label reads the plain one, and nothing else in a procedure moves", procs() == {k: labeled(v) for k, v in PROC.items()})
        check("no other column moves", rest() == base_rest)
        now = json.loads(one("select jsonb_object_agg(college, coalesce(updated_at::text, 'none')) from public.program_source_registry;"))
        was = json.loads(stamp)
        check("a college with no such entry is not written", all(now[k] == was[k] for k in ("Cedar College", "Dogwood College", "Elm College")))
        check("the function's grants stay: signed-in people and the jobs' role, never a visitor",
              one("select has_function_privilege('anon', p.oid, 'EXECUTE')::text || has_function_privilege('authenticated', p.oid, 'EXECUTE') || has_function_privilege('service_role', p.oid, 'EXECUTE') from pg_proc p where proname = 'program_record_verdict_add';") == "falsetruetrue")
        ok, _, err = run(FILE.replace("program_source_registry 2\n", "program_source_registry 0\n").replace("program_source_registry_history 2\n", "program_source_registry_history 0\n"))
        check("a second run finds nothing to change", ok and procs() == {k: labeled(v) for k, v in PROC.items()}, err[-200:])

        ok, out, err = verdict("needs_fix", "The units read 18", WHO)
        got = procs()["Cedar College"]["open"]
        check("a reviewer's Needs a fix files its note with the plain label", ok and len(got) == 3 and got[-1]["by"] == "a curator" and got[-1]["next"] == "The units read 18"
              and got[-1]["verdict"] == json.loads(out)["id"], err[-200:])
        check("the verdict's own row and the closed columns keep who saved it", one("select by_email from public.program_record_verdicts;") == WHO
              and one("select procedure_by from public.program_source_registry where college = 'Cedar College';").startswith(WHO))
        ok, _, err = verdict("confirm", None, WHO)
        check("a Confirm files no open question, and checks the record", ok and len(procs()["Cedar College"]["open"]) == 3
              and one("select checked::text from public.program_requirement_records;") == "true", err[-200:])
        ok, _, err = verdict("needs_fix", "Not mine to say", "someone@example.org")
        check("a person who is not a reviewer is refused", not ok and "not an allowed reviewer" in err)

        # (6) Birch was written since, so only Alder's row goes back.
        c.psql("update public.program_source_registry set procedure = jsonb_set(procedure, '{v}', '10') where college = 'Birch College';")
        birch = procs()["Birch College"]
        ok, _, err = run(BACK.replace("program_source_registry 2\n", "program_source_registry 1\n").replace("program_source_registry_history 2\n", "program_source_registry_history 1\n"))
        check("the rollback puts back a row that still stands as filed, and the function word for word", ok and procs()["Alder College"] == PROC["Alder College"] and text() == base_fn, err[-300:])
        check("the rollback leaves a row written since alone", procs()["Birch College"] == birch and len(procs()["Cedar College"]["open"]) == 3)
        check("the committed file and the migration hold one text", function(VERDICTS, "program_record_verdict_add") == function(FILE, "program_record_verdict_add")
              and function(BACK, "program_record_verdict_add").replace("'by', who,\n          'on'", "'by', 'a curator',\n          'on'") == function(FILE, "program_record_verdict_add"))
    finally:
        c.stop()
    bad = [r for r in results if not r[1]]
    for name, ok, why in results:
        print(("PASS " if ok else "FAIL ") + name + ("" if ok else ": " + why))
    print("%d of %d passed" % (len(results) - len(bad), len(results)))
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
