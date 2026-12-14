#!/usr/bin/env python3
"""Run the Library's team-only lock migration against a throwaway Postgres (S808, 2026-12-14).

WHY. docs/reference/lanes/library.md, the "Team-only lock" bullet (Sam, 2026-12-13, on the Team Library mock): "Can it
go in the Public Library?" is required at Start; No hides both publish buttons and the server refuses. A hidden button
alone does not lock anything: a phrase holder can call cpl_library_set_public() or PATCH the row with the anon key.
This runs the committed files themselves:
  kb/supabase_cpl_library.sql, kb/supabase_cpl_library_public.sql,
  kb/migrations/2026-11-19_library_publishing_model.sql (publish_target and the check records), the two that bind a
  check to its url and time (2026-11-19_library_check_binds_url.sql, 2026-11-20_library_check_after_page_change.sql),
  kb/migrations/2026-12-14_s808_library_team_only_lock.sql (twice: it is re-runnable), then its rollback,
against stubs of Supabase's auth.role(), auth.jwt(), team_pass_ok() and is_allowed_reviewer(), and proves:
  * a piece that existed before reads Yes, with no who or when;
  * an insert records who and when; a later update that does not change the answer holds them against a hand-set value;
  * with No, cpl_library_set_public() is refused for the team phrase (with a passing check in place) and for the
    service role, and a direct listing, a publish_target of 'public', and a new url at a Library Pages address are
    refused for every writer; another url is allowed;
  * an insert that is No and asks for the Public Library is refused;
  * a listed piece set to No comes off the Public Library in the same write, its publish_target back to 'internal',
    and who and when are recorded; set back to Yes, it can be listed again;
  * the trigger function is not executable by PUBLIC, anon or authenticated;
  * the rollback refuses while a piece reads No, then drops the trigger, function, checks and columns, and keeps rows.

It needs Postgres binaries (see tests/library_publishing_sql_proof.py, whose Cluster it uses); with none it prints SKIP
and exits 0.

Run: python3 tests/library_team_only_lock_sql_proof.py
"""
import importlib.util
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
_spec = importlib.util.spec_from_file_location("library_publishing_sql_proof",
                                               os.path.join(ROOT, "tests/library_publishing_sql_proof.py"))
_proof = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(_proof)
Cluster = _proof.Cluster
_rspec = importlib.util.spec_from_file_location("library_replace_sql_proof",
                                                os.path.join(ROOT, "tests/library_replace_sql_proof.py"))
_replace = importlib.util.module_from_spec(_rspec)
_rspec.loader.exec_module(_replace)
STUBS = _replace.STUBS

BASE_SQL = os.path.join(ROOT, "kb/supabase_cpl_library.sql")
PUBLIC_SQL = os.path.join(ROOT, "kb/supabase_cpl_library_public.sql")
MODEL = os.path.join(ROOT, "kb/migrations/2026-11-19_library_publishing_model.sql")
BINDS = os.path.join(ROOT, "kb/migrations/2026-11-19_library_check_binds_url.sql")
AFTER = os.path.join(ROOT, "kb/migrations/2026-11-20_library_check_after_page_change.sql")
FORWARD = os.path.join(ROOT, "kb/migrations/2026-12-14_s808_library_team_only_lock.sql")
ROLLBACK = os.path.join(ROOT, "kb/migrations/2026-12-14_s808_library_team_only_lock_rollback.sql")

PAGES = "https://cpl-initiative.github.io/cpl-project-tracker/library/"
REFUSAL = "team-only"
ANON = "set role anon; "
PHRASE = ANON + "set test.team_pass = 'on'; "
SERVICE = "set test.role = 'service_role'; "

results = []


def check(name, cond, why=""):
    results.append((name, bool(cond), why))


def main():
    c = Cluster()
    c.db = "lib_team_only_proof_%d" % os.getpid()
    if not c.start():
        print("SKIP library_team_only_lock_sql_proof: no Postgres server or binaries reachable")
        c.stop()
        return 0
    try:
        for name, sql in (("the stubs", STUBS), ("kb/supabase_cpl_library.sql", open(BASE_SQL).read()),
                          ("kb/supabase_cpl_library_public.sql", open(PUBLIC_SQL).read()),
                          ("the publishing model", open(MODEL).read()), ("the check's url", open(BINDS).read()),
                          ("the check after the page change", open(AFTER).read())):
            ok, _, err = c.psql(sql)
            check(name + " loads", ok, err[-600:])
        # A piece that exists before the lock, listed on the Public Library.
        c.psql("insert into public.cpl_library (slug, title, kind, made_on, home, url, seen_by, public_summary, versions, added_by) "
               "values ('old-flyer', 'Old flyer', 'visual', '2026-11-02', 'web', '%sold-flyer/', 'public', 'A flyer.', '[]', 'Sam');" % PAGES)
        c.psql("update public.cpl_library set public_listed = true, publish_target = 'public' where slug = 'old-flyer';", SERVICE)
        for name, sql in (("the lock migration", open(FORWARD).read()), ("the lock migration again (re-runnable)", open(FORWARD).read())):
            ok, _, err = c.psql(sql)
            check(name + " loads", ok, err[-600:])

        def val(slug, col):
            return c.psql("select %s from public.cpl_library where slug = '%s';" % (col, slug))[1]

        check("a piece that existed before reads Yes, with no who or when",
              val("old-flyer", "public_allowed") == "t" and val("old-flyer", "coalesce(public_allowed_by, '') || coalesce(public_allowed_at::text, '')") == "")
        check("and stays listed", val("old-flyer", "public_listed") == "t")

        ok, _, err = c.psql("insert into public.cpl_library (slug, title, kind, made_on, home, url, seen_by, versions, added_by, updated_by, "
                            "public_allowed) values ('team-memo', 'Team memo', 'document', '2026-12-14', 'web', "
                            "'https://example.org/team-memo/', 'team', '[]', 'Ashley', 'Ashley', false);", PHRASE)
        check("with the team phrase, a No piece is added", ok, err)
        check("the insert records who and when", val("team-memo", "public_allowed_by") == "Ashley"
              and val("team-memo", "public_allowed_at is not null") == "t", val("team-memo", "public_allowed_by"))
        at0 = val("team-memo", "public_allowed_at")
        c.psql("update public.cpl_library set public_allowed_by = 'Someone else', public_allowed_at = now() - interval '9 days', "
               "note = 'edited' where slug = 'team-memo';", PHRASE)
        check("an update that does not change the answer holds who and when against a hand-set value",
              val("team-memo", "public_allowed_by") == "Ashley" and val("team-memo", "public_allowed_at") == at0)

        mid = val("team-memo", "id")
        c.psql("insert into public.cpl_library_checks (library_id, version_key, url, standard, tool_or_reviewer, result, created_by) "
               "values ('%s', 'page', 'https://example.org/team-memo/', 'WCAG 2.1 AA', 'axe-core', 'pass', 'proof');" % mid)
        ok, _, err = c.psql("select public.cpl_library_set_public('team-memo', true, 'A memo.');", PHRASE)
        check("with No and a passing check, cpl_library_set_public() is refused for the team phrase", not ok and REFUSAL in err, err)
        ok, _, err = c.psql("select public.cpl_library_set_public('team-memo', true, 'A memo.');", PHRASE + SERVICE)
        check("and for the service role, whom the check gate exempts", not ok and REFUSAL in err, err)
        ok, _, err = c.psql("update public.cpl_library set public_listed = true, seen_by = 'public', public_summary = 'A memo.' "
                            "where slug = 'team-memo';", SERVICE)
        check("a direct listing by the service role (the check run's write) is refused", not ok and REFUSAL in err, err)
        ok, _, err = c.psql("update public.cpl_library set publish_target = 'public' where slug = 'team-memo';", PHRASE)
        check("Publish to Public Library's write (publish_target 'public') is refused", not ok and REFUSAL in err, err)
        ok, _, err = c.psql("update public.cpl_library set url = '%steam-memo/' where slug = 'team-memo';" % PAGES, SERVICE)
        check("a new url at a Library Pages address (the publish run's --finish) is refused", not ok and REFUSAL in err, err)
        check("and nothing changed", val("team-memo", "public_listed") == "f" and val("team-memo", "publish_target") == ""
              and val("team-memo", "url") == "https://example.org/team-memo/")
        ok, _, err = c.psql("update public.cpl_library set url = 'https://example.org/team-memo-2/' where slug = 'team-memo';", PHRASE)
        check("a url somewhere else is allowed", ok, err)
        ok, _, err = c.psql("update public.cpl_library set publish_target = 'internal' where slug = 'team-memo';", PHRASE)
        check("publish_target 'internal' is allowed (the database's half of Internal is the Pages url)", ok, err)

        ok, _, err = c.psql("insert into public.cpl_library (slug, title, kind, made_on, versions, added_by, public_allowed, publish_target) "
                            "values ('sneaky', 'Sneaky', 'visual', '2026-12-14', '[]', 'Ashley', false, 'public');", PHRASE)
        check("an insert that is No and asks for the Public Library is refused", not ok and REFUSAL in err, err)
        ok, _, err = c.psql("insert into public.cpl_library (slug, title, kind, made_on, versions, added_by, public_allowed, url) "
                            "values ('sneaky', 'Sneaky', 'visual', '2026-12-14', '[]', 'Ashley', false, '%ssneaky/');" % PAGES, PHRASE)
        check("an insert that is No at a Library Pages address is refused", not ok and REFUSAL in err, err)

        ok, _, err = c.psql("update public.cpl_library set public_allowed = false, updated_by = 'Jessica' where slug = 'old-flyer';", PHRASE)
        check("a listed piece can be set to No (unlisting is the safe direction)", ok, err)
        check("it comes off the Public Library in the same write, publish_target back to internal",
              val("old-flyer", "public_listed") == "f" and val("old-flyer", "publish_target") == "internal")
        check("who and when are recorded", val("old-flyer", "public_allowed_by") == "Jessica"
              and val("old-flyer", "public_allowed_at is not null") == "t")
        check("its Pages url stays (unchanged is not a new address)", val("old-flyer", "url") == PAGES + "old-flyer/")
        check("the history trigger filed the row as it was",
              c.psql("select count(*) from public.cpl_library_history h join public.cpl_library l on l.id = h.library_id "
                     "where l.slug = 'old-flyer' and (h.before ->> 'public_listed')::boolean;")[1] != "0")
        ok, _, err = c.psql("alter table public.cpl_library validate constraint cpl_library_team_only_ck;")
        check("every row meets the table check", ok, err)

        ok, _, err = c.psql("update public.cpl_library set public_allowed = true, updated_by = 'Sam' where slug = 'old-flyer';", PHRASE)
        check("set back to Yes, who and when are recorded again", ok and val("old-flyer", "public_allowed_by") == "Sam", err)
        oid = val("old-flyer", "id")
        c.psql("insert into public.cpl_library_checks (library_id, version_key, url, standard, tool_or_reviewer, result, created_by) "
               "values ('%s', 'page', '%sold-flyer/', 'WCAG 2.1 AA', 'axe-core', 'pass', 'proof');" % (oid, PAGES))
        ok, out, err = c.psql("select public_listed from public.cpl_library_set_public('old-flyer', true, 'A flyer.');", PHRASE)
        check("and it can be listed again", ok and out == "t", err)

        ok, out, _ = c.psql("select string_agg(case when a.grantee = 0 then 'PUBLIC' else r.rolname end, ',' order by 1) "
                            "from pg_proc p, aclexplode(p.proacl) a left join pg_roles r on r.oid = a.grantee "
                            "where p.proname = 'cpl_library_team_only' and a.privilege_type = 'EXECUTE';")
        have = set((out or "").split(","))
        check("the trigger function is not executable by PUBLIC, anon or authenticated",
              not ({"PUBLIC", "anon", "authenticated"} & have), out)

        rows_before = c.psql("select count(*) from public.cpl_library;")[1]
        ok, _, err = c.psql(open(ROLLBACK).read())
        check("the rollback refuses while a piece reads No, naming the count", not ok and "1 Library piece" in err, err)
        c.psql("update public.cpl_library set public_allowed = true where slug = 'team-memo';", PHRASE)
        ok, _, err = c.psql(open(ROLLBACK).read())
        check("then the rollback loads", ok, err)
        check("it drops the columns and the function",
              c.psql("select count(*) from information_schema.columns where table_name = 'cpl_library' "
                     "and column_name like 'public_allowed%';")[1] == "0"
              and c.psql("select to_regprocedure('public.cpl_library_team_only()') is null;")[1] == "t")
        check("and keeps the rows", c.psql("select count(*) from public.cpl_library;")[1] == rows_before)
        check("the rollback is re-runnable", c.psql(open(ROLLBACK).read())[0])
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
