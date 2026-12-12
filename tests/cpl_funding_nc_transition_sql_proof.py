#!/usr/bin/env python3
"""Run the Priority 2 transition-support table (#4510 PR 2) through the migration runner, against a throwaway Postgres.

WHY. Colleges report a noncredit-to-credit transition-support commitment from the public funding page with no college
login (Sam approved COBIx's plan 2026-12-10, 6:36 AM PT; go-ahead 9:19 AM PT). anon writes the row, so the privacy
boundary lives in the database: the attestor's name, title and email, the course details, the role's position title
and the D text must never be readable by anon or a signed-in non-reviewer. This runs the committed forward file and
its rollback through scripts/supabase_migrate.py's wrap() exactly as supabase-migrate.yml does, over stubs of the
Supabase roles (with Supabase's default privileges, so "revoke everything first" is tested) and the funding gates,
and proves:
  * the forward file applies through the runner's nets and re-runs; the grants name only non-sensitive columns;
  * anon cannot select any protected column, and cannot update or delete; a signed-in non-reviewer changes nothing;
  * a college's insert stands as self_attested; an off-list title, a bad email, a wrong domain, a date outside
    Dec 1, 2026 to June 30, 2028, D text over 300 characters, a position title over 80, a pre-set status or review
    field, and a kind carrying another kind's fields are each refused; the period's two end dates are accepted;
  * the database stamps requested_at (no back-dating) and the reviewer's address on a review;
  * the anon view has exactly college, kind and status, leaves removed rows out, and grants SELECT alone;
  * the review RPC returns every field to a reviewer or the team phrase (Sam, S791: "phrase whould open it too"),
    and nothing to anon with no phrase or a wrong one, or to a signed-in non-reviewer;
  * a reviewer confirms, rejects, removes and deletes;
  * the rollback closes the surface and keeps the rows; the forward file restores it.

It needs Postgres binaries (tests/library_publishing_sql_proof.py's Cluster); with none it runs the static checks,
prints SKIP for the rest and exits on the static result.

Run: python3 tests/cpl_funding_nc_transition_sql_proof.py
"""
import importlib.util
import json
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

FORWARD_REL = "kb/migrations/2026-12-10_s791_funding_nc_transition.sql"
ROLLBACK_REL = "kb/migrations/2026-12-10_s791_funding_nc_transition_rollback.sql"
FORWARD = os.path.join(ROOT, FORWARD_REL)
# #4510 PR 3 (S792): the stamp trigger pins requested_at on UPDATE too (COBIx's carried note on #4536 and #4538).
PIN_REL = "kb/migrations/2026-12-10_s792_funding_nc_transition_pin_requested_at.sql"
PIN_BACK_REL = "kb/migrations/2026-12-10_s792_funding_nc_transition_pin_requested_at_rollback.sql"
ROLLBACK = os.path.join(ROOT, ROLLBACK_REL)
T = "public.cpl_funding_nc_transition"
PUBLIC_COLS = ["id", "college", "kind", "status", "requested_at", "reviewed_at"]
PROTECTED = ["attestor_name", "attestor_title", "attestor_title_text", "attestor_email", "control_number",
             "course_title", "exhibit_id", "role", "position_title", "detail", "commitment_date", "reviewed_by",
             "review_note", "source"]

# The Supabase roles with Supabase's default privileges (anon and authenticated get everything on a new public table,
# view and function), auth.jwt() from the request claims, the reviewer list, the funding door and the domain check.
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
grant execute on function auth.jwt() to anon, authenticated, service_role;
create table public.allowed_reviewers (email text primary key);
insert into public.allowed_reviewers values ('reviewer@example.org');
create table public.funding_access (email text, expires_at timestamptz, revoked_at timestamptz);
insert into public.funding_access values ('door@example.org', now() + interval '1 day', null);
create function public.is_allowed_reviewer() returns boolean language sql stable security definer set search_path = public as
  $$ select exists (select 1 from public.allowed_reviewers where lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))) $$;
create function public.is_funding_reviewer() returns boolean language sql stable security definer set search_path = public as
  $$ select public.is_allowed_reviewer() or exists (select 1 from public.funding_access fa
       where lower(fa.email) = lower(coalesce(auth.jwt() ->> 'email', '')) and fa.revoked_at is null and fa.expires_at > now()) $$;
create table public.domains (college text, domain text);
insert into public.domains values ('Example College', 'example.edu');
create function public.cpl_funding_email_domain_ok(p_key text, p_email text) returns boolean
  language sql stable security definer set search_path = '' as
  $$ select not exists (select 1 from public.domains d where d.college = p_key)
         or lower(split_part(btrim(coalesce(p_email, '')), '@', 2)) in (select d.domain from public.domains d where d.college = p_key) $$;
create table public.team_access (id text primary key, secret text);
insert into public.team_access values ('fin', 'right-phrase');
create function public.team_pass_ok() returns boolean language plpgsql stable security definer set search_path = 'public' as
  $$ declare hdr text; begin
       hdr := nullif(coalesce(nullif(current_setting('request.headers', true), ''), '{}')::json ->> 'x-team-pass', '');
       if hdr is null then return false; end if;
       return exists (select 1 from public.team_access where id = 'fin' and secret = hdr);
     end $$;
grant execute on function public.team_pass_ok() to anon, authenticated, service_role;
grant execute on function public.is_allowed_reviewer(), public.is_funding_reviewer(),
  public.cpl_funding_email_domain_ok(text, text) to anon, authenticated, service_role;
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;
"""

ANON = "set role anon; set request.jwt.claims = '{}';"
VISITOR = "set role authenticated; set request.jwt.claims = '{\"email\":\"visitor@example.org\"}';"
REVIEWER = "set role authenticated; set request.jwt.claims = '{\"email\":\"Reviewer@Example.org\"}';"
DOOR = "set role authenticated; set request.jwt.claims = '{\"email\":\"door@example.org\"}';"
PHRASE = ANON + " set request.headers = '{\"x-team-pass\":\"right-phrase\"}';"
WRONG = ANON + " set request.headers = '{\"x-team-pass\":\"wrong-phrase\"}';"

results = []


def check(name, cond, why=""):
    results.append((name, bool(cond), why))


def q(s):
    return "'" + s.replace("'", "''") + "'"


ATTESTOR = {"attestor_name": "A. Dean", "attestor_title": "VPAA", "attestor_email": "dean@example.edu"}
COURSE = {"college": "Example College", "kind": "course", "control_number": "CCC000612345",
          "course_title": "Noncredit Career Exploration", "includes_exploration": True,
          "commitment_date": "2027-01-15", "exhibit_id": "MAPON-TEST-1-001"}
COUNSEL = {"college": "Example College", "kind": "counseling_course", "control_number": "CCC000612346",
           "course_title": "College and Career Exploration", "includes_documentation": True,
           "commitment_date": "2026-12-01"}
ROLE = {"college": "Example College", "kind": "role", "role": "noncredit_counselor",
        "position_title": "Noncredit Transition Counselor", "role_develops": True, "commitment_date": "2028-06-30"}
OTHER = {"college": "Example College", "kind": "other", "detail": "x" * 300}


def insert(row, **over):
    r = dict(ATTESTOR)
    r.update(row)
    r.update(over)
    r = {k: v for k, v in r.items() if v is not None}

    def lit(v):
        if isinstance(v, bool):
            return "true" if v else "false"
        return q(str(v))
    return "insert into %s (%s) values (%s);" % (T, ", ".join(r), ", ".join(lit(v) for v in r.values()))


def run_file(c, path, rel, version):
    sql = open(path, encoding="utf-8").read()
    rows, rw, why = M.declarations(sql)
    if why:
        return False, "", why
    return c.psql(M.wrap(sql, rows, rw, version, {}, "", rel))


def static_checks():
    fwd = open(FORWARD, encoding="utf-8").read()
    rb = open(ROLLBACK, encoding="utf-8").read()
    pin = open(os.path.join(ROOT, PIN_REL), encoding="utf-8").read()
    pin_rb = open(os.path.join(ROOT, PIN_BACK_REL), encoding="utf-8").read()
    check("the S792 pin keeps requested_at on UPDATE; its rollback restores the S791 body",
          "new.requested_at := old.requested_at;" in pin and "old.requested_at" not in pin_rb
          and "revoke all on function public.cpl_funding_nc_transition_stamp() from public, anon, authenticated;" in pin)
    for name, sql in (("forward", fwd), ("rollback", rb), ("S792 pin", pin), ("S792 pin rollback", pin_rb)):
        rows, _, why = M.declarations(sql)
        check("the %s file reads for the runner: no declared writes, no transaction control" % name,
              why is None and not rows and M.transaction_control(sql) is None, why)
    m = re.search(r"grant select \(([^)]+)\)\s+on public\.cpl_funding_nc_transition to anon, authenticated;", fwd)
    cols = [s.strip() for s in m.group(1).split(",")] if m else []
    check("the column grant names the non-sensitive columns alone", cols == PUBLIC_COLS, cols)
    check("every privilege is revoked before any is granted",
          fwd.index("revoke all on public.cpl_funding_nc_transition from public, anon, authenticated;")
          < fwd.index("grant select (id, college"))
    check("the funding period is written once, in the window function",
          fwd.count("2026-12-01") == 1 and fwd.count("2028-06-30") == 1
          and "daterange(date '2026-12-01', date '2028-06-30', '[]')" in fwd)
    check("the review RPC is revoked from public first, then granted as the attestation RPC is",
          fwd.index("revoke all on function public.cpl_funding_nc_transition_review() from public, anon, authenticated;")
          < fwd.index("grant execute on function public.cpl_funding_nc_transition_review() to anon, authenticated, service_role;"))
    check("the review RPC's gate is the attestation RPC's: a funding reviewer or the team phrase",
          "if not (public.is_funding_reviewer() or public.team_pass_ok()) then\n    return;" in fwd)
    gov = json.load(open(os.path.join(ROOT, "kb", "governance_surface_map.json"), encoding="utf-8"))["mapped"]
    check("kb/governance_surface_map.json maps the table, the view and the RPC to DR-09",
          all(gov.get(k) == "DR-09" for k in ("table:cpl_funding_nc_transition", "table:cpl_funding_nc_transition_pub",
                                               "rpc:cpl_funding_nc_transition_review")))
    reg = open(os.path.join(ROOT, "kb", "governance_register.json"), encoding="utf-8").read()
    check("DR-09 in the register names the table and the reason", "cpl_funding_nc_transition" in reg)


def db_checks(c):
    ok, _, err = c.psql(STUBS)
    check("the stubs load", ok, err)
    ok, _, err = run_file(c, FORWARD, FORWARD_REL, "20261210200000")
    check("the forward file applies through the runner's nets", ok, err[-600:])
    ok, _, err = run_file(c, FORWARD, FORWARD_REL, "20261210200100")
    check("the forward file re-runs through the runner", ok, err[-600:])

    # ── a college's insert, as anon ──
    for label, row in (("A course", COURSE), ("B counseling course", COUNSEL), ("C role", ROLE), ("D other", OTHER)):
        ok, _, err = c.psql(insert(row), ANON)
        check("anon inserts a %s commitment" % label, ok, err)
    ok, out, err = c.psql("select count(*) filter (where status = 'self_attested' and source = 'self'), count(*) from %s;" % T)
    check("each insert stands as self_attested", ok and out == "4|4", out + err)
    ok, _, err = c.psql(insert(COURSE, college="Other College", attestor_email="dean@other.edu",
                               requested_at="2026-01-01T00:00:00Z"), ANON)
    ok2, out, err2 = c.psql("select count(*) from %s where requested_at < now() - interval '1 hour';" % T)
    check("requested_at is the database's clock, not the form's", ok and ok2 and out == "0", out + err + err2)

    refused = [
        ("an off-list attestor title", insert(COURSE, attestor_title="Dean")),
        ("a bad email", insert(COURSE, attestor_email="dean.example.edu")),
        ("an email on another college's domain", insert(COURSE, attestor_email="dean@gmail.com")),
        ("a date before Dec 1, 2026", insert(COURSE, commitment_date="2026-11-30")),
        ("a date after June 30, 2028", insert(ROLE, commitment_date="2028-07-01")),
        ("D text over 300 characters", insert(OTHER, detail="x" * 301)),
        ("a position title over 80 characters", insert(ROLE, position_title="p" * 81)),
        ("a pre-set status (confirmed)", insert(COURSE, status="confirmed")),
        ("a pre-set status (rejected)", insert(COURSE, status="rejected")),
        ("a pre-set reviewer", insert(COURSE, reviewed_by="dean@example.edu")),
        ("a reviewer source", insert(COURSE, source="reviewer")),
        ("a course with neither exploration nor documentation", insert(COURSE, includes_exploration=False)),
        ("a role carrying a course control number", insert(ROLE, control_number="CCC000612345")),
        ("a course carrying D text", insert(COURSE, detail="extra")),
        ("an unknown kind", insert(OTHER, kind="grant")),
        ("a missing attestor name", insert(COURSE, attestor_name=None)),
    ]
    for label, sql in refused:
        ok, _, err = c.psql(sql, ANON)
        check("anon's insert with %s is refused" % label, not ok and
              ("row-level security" in err or "check constraint" in err or "violates" in err), err[-300:])
    ok, out, _ = c.psql("select count(*) from %s;" % T)
    check("no refused insert left a row", out == "5", out)

    # ── what anon and a non-reviewer can read and change ──
    for who, label in ((ANON, "anon"), (VISITOR, "a signed-in non-reviewer")):
        for col in PROTECTED:
            ok, _, err = c.psql("select %s from %s limit 1;" % (col, T), who)
            check("%s cannot select %s" % (label, col), not ok and "permission denied" in err, err[-200:])
        ok, _, err = c.psql("select * from %s limit 1;" % T, who)
        check("%s cannot select *" % label, not ok and "permission denied" in err, err[-200:])
        ok, out, err = c.psql("select count(*) from (select %s from %s) s;" % (", ".join(PUBLIC_COLS), T), who)
        check("%s reads the non-sensitive columns" % label, ok and out == "5", out + err)
    ok, _, err = c.psql("update %s set status = 'confirmed';" % T, ANON)
    check("anon cannot update", not ok and "permission denied" in err, err)
    ok, _, err = c.psql("delete from %s;" % T, ANON)
    check("anon cannot delete", not ok and "permission denied" in err, err)
    ok, _, err = c.psql("update %s set status = 'confirmed'; delete from %s;" % (T, T), VISITOR)
    ok2, out, _ = c.psql("select count(*) filter (where status = 'self_attested') from %s;" % T)
    check("a signed-in non-reviewer's update and delete change nothing", ok and out == "5", out + err)

    # ── the view ──
    ok, out, err = c.psql("select string_agg(column_name, ',' order by ordinal_position) from information_schema.columns "
                          "where table_schema = 'public' and table_name = 'cpl_funding_nc_transition_pub';")
    check("the view has exactly college, kind and status", ok and out == "college,kind,status", out + err)
    ok, out, err = c.psql("select string_agg(privilege_type, ',' order by privilege_type) from "
                          "information_schema.role_table_grants where table_name = 'cpl_funding_nc_transition_pub' "
                          "and grantee in ('anon', 'authenticated') group by grantee;")
    check("anon and authenticated hold SELECT alone on the view", ok and out.split("\n") == ["SELECT", "SELECT"], out + err)
    ok, out, err = c.psql("select string_agg(college || '/' || kind || '/' || status, ',' order by college, kind) "
                          "from public.cpl_funding_nc_transition_pub;", ANON)
    check("anon reads the view: each college's kinds on file and their status",
          ok and out == ("Example College/counseling_course/self_attested,Example College/course/self_attested,"
                         "Example College/other/self_attested,Example College/role/self_attested,"
                         "Other College/course/self_attested"), out + err)
    ok, _, err = c.psql("insert into public.cpl_funding_nc_transition_pub values ('x', 'course', 'confirmed');", ANON)
    check("anon cannot write through the view", not ok and ("permission denied" in err or "cannot insert" in err), err)

    # ── the review RPC ──
    for who, label in ((ANON, "anon with no phrase"), (WRONG, "anon with a wrong phrase")):
        ok, out, err = c.psql("select count(*) from public.cpl_funding_nc_transition_review();", who)
        check("%s gets zero rows from the review RPC" % label, ok and out == "0", out + err)
    ok, out, err = c.psql("select count(*) || '|' || count(attestor_email) || '|' || count(position_title) "
                          "from public.cpl_funding_nc_transition_review();", PHRASE)
    check("the team phrase opens the review RPC: every row and field", ok and out == "5|5|1", out + err)
    ok, _, err = c.psql("select attestor_email from %s limit 1;" % T, PHRASE)
    check("the team phrase still cannot select attestor_email from the table", not ok and "permission denied" in err, err)
    ok, out, err = c.psql("select count(*) from public.cpl_funding_nc_transition_review();", VISITOR)
    check("a signed-in non-reviewer gets zero rows from the review RPC", ok and out == "0", out + err)
    for who, label in ((REVIEWER, "a listed reviewer"), (DOOR, "a funding-door reviewer")):
        ok, out, err = c.psql("select count(*) || '|' || count(attestor_email) || '|' || count(position_title) "
                              "from public.cpl_funding_nc_transition_review();", who)
        check("%s reads every row and field through the RPC" % label, ok and out == "5|5|1", out + err)

    # ── a reviewer confirms, rejects, removes, deletes ──
    for kind, status in (("other", "confirmed"), ("role", "rejected"), ("counseling_course", "removed")):
        ok, _, err = c.psql("update %s set status = '%s', review_note = 'checked' where kind = '%s';" % (T, status, kind),
                            REVIEWER)
        ok2, out, _ = c.psql("select status || '|' || coalesce(reviewed_by, '') || '|' || (reviewed_at is not null) "
                             "from %s where kind = '%s';" % (T, kind))
        check("a reviewer can set %s, stamped with the reviewer's address" % status,
              ok and out == "%s|Reviewer@Example.org|true" % status, out + err)
    ok, out, err = c.psql("select count(*) from public.cpl_funding_nc_transition_pub where kind = 'counseling_course';", ANON)
    check("a removed commitment leaves the view", ok and out == "0", out + err)
    ok, _, err = c.psql("update %s set commitment_date = '2026-06-30' where kind = 'role';" % T, REVIEWER)
    check("a reviewer's change is held to the funding period too", not ok and "cnt_window_chk" in err, err)
    ok, _, err = c.psql("delete from %s where college = 'Other College';" % T, REVIEWER)
    ok2, out, _ = c.psql("select count(*) from %s;" % T)
    check("a reviewer can delete", ok and out == "4", out + err)
    ok, _, err = c.psql(insert(COURSE, status="confirmed", source="reviewer"), REVIEWER)
    check("a reviewer can record a commitment on a college's behalf", ok, err)

    # ── S792: requested_at is pinned on UPDATE for every writer ──
    ok, _, err = run_file(c, os.path.join(ROOT, PIN_REL), PIN_REL, "20261210200150")
    check("the S792 pin applies through the runner's nets", ok, err[-600:])
    # The D row goes rejected and back to confirmed with a back-dated requested_at each time: the view is unchanged.
    ok, _, err = c.psql("update %s set requested_at = '2026-01-01T00:00:00Z', status = 'rejected' where kind = 'other'; "
                        "update %s set requested_at = '2026-01-01T00:00:00Z', status = 'confirmed' where kind = 'other';"
                        % (T, T), REVIEWER)
    ok2, out, _ = c.psql("select count(*) from %s where requested_at < now() - interval '1 hour';" % T)
    ok3, out3, _ = c.psql("select coalesce(reviewed_by, '') from %s where kind = 'other' and status = 'confirmed';" % T)
    check("a reviewer's UPDATE cannot rewrite requested_at, and the review stamp still lands",
          ok and ok2 and out == "0" and out3 == "Reviewer@Example.org", out + "|" + out3 + err)
    ok, _, err = run_file(c, os.path.join(ROOT, PIN_BACK_REL), PIN_BACK_REL, "20261210200160")
    ok2, out, _ = c.psql("select count(*) from %s;" % T)
    check("the S792 pin's rollback applies and keeps every row", ok and out == "5", out + err[-400:])
    ok, _, err = run_file(c, os.path.join(ROOT, PIN_REL), PIN_REL, "20261210200170")
    check("the S792 pin re-applies after its rollback", ok, err[-600:])

    # ── function closure ──
    ok, out, err = c.psql("select has_function_privilege('anon', 'public.cpl_funding_nc_transition_review()', 'execute'), "
                          "has_function_privilege('authenticated', 'public.cpl_funding_nc_transition_review()', 'execute'), "
                          "has_function_privilege('service_role', 'public.cpl_funding_nc_transition_review()', 'execute'), "
                          "has_function_privilege('anon', 'public.cpl_funding_nc_transition_stamp()', 'execute');")
    check("the RPC: anon, authenticated and service_role hold EXECUTE (the body gates); the trigger function closed",
          ok and out == "t|t|t|f", out + err)

    # ── rollback and re-apply ──
    ok, _, err = run_file(c, ROLLBACK, ROLLBACK_REL, "20261210200200")
    check("the rollback applies through the runner's nets", ok, err[-600:])
    ok, out, _ = c.psql("select count(*) from %s;" % T)
    check("the rollback keeps every row a college entered", out == "5", out)
    ok, _, err = c.psql("select college from %s limit 1;" % T, ANON)
    check("after the rollback anon reads nothing", not ok and "permission denied" in err, err)
    ok, _, err = c.psql(insert(COURSE), ANON)
    check("after the rollback anon writes nothing", not ok and "permission denied" in err, err)
    ok, out, _ = c.psql("select to_regclass('public.cpl_funding_nc_transition_pub') is null, "
                        "to_regprocedure('public.cpl_funding_nc_transition_review()') is null;")
    check("the rollback drops the view and the RPC", out == "t|t", out)
    ok, _, err = run_file(c, FORWARD, FORWARD_REL, "20261210200300")
    ok2, out, err2 = c.psql("select count(*) from public.cpl_funding_nc_transition_pub;", ANON)
    check("the forward file restores the surface after a rollback", ok and ok2 and out == "4", out + err + err2)


def main():
    static_checks()
    c = Cluster()
    c.db = "nc_transition_proof_%d" % os.getpid()
    if not c.start():
        print("SKIP cpl_funding_nc_transition_sql_proof's database checks: no Postgres server or binaries reachable")
        c.stop()
    else:
        try:
            db_checks(c)
        finally:
            c.stop()
    failed = [r for r in results if not r[1]]
    for name, ok, why in results:
        print(("PASS  " if ok else "FAIL  ") + name + ("" if ok else "\n        %s" % str(why)[:600]))
    print("\n%d/%d checks passed" % (len(results) - len(failed), len(results)))
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
