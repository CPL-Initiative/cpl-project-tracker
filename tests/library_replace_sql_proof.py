#!/usr/bin/env python3
"""Run the Library's Replace with a new version migration against a throwaway Postgres (Library part B; S782).

WHY. docs/reference/library_mock/library-mock-spec.md, "Replace a document (engineering)", item 3: a new version is
saved through database functions, never a browser read-then-write, under the same gate as every Library write. This
runs the committed files themselves:
  kb/supabase_cpl_library.sql (the table, its history trigger, its RLS and grants),
  kb/supabase_cpl_library_public.sql (the public columns, the guard and the unlist-on-new-page triggers),
  kb/migrations/2026-12-08_library_replace_version.sql (twice: it is re-runnable), then its rollback,
against stubs of Supabase's auth.role(), auth.jwt(), team_pass_ok() and is_allowed_reviewer(), as the anon role, and
proves:
  * without the team phrase, replace and restore are refused and nothing changes;
  * a stale p_expected_url is refused with "Someone changed this a moment ago; reload.";
  * a replace on a Funding-in-Motion-shaped row (kind film, a commit-pinned MP4, four versions, one "Current") keeps
    the id and slug, sets url, home, version and file_name, keeps kind film when p_kind is null, leaves the four
    entries exactly as they were, and appends one snapshot of the state it replaced (url, label, file_name, version,
    poster, date, size) with replaced_by, replaced_at, the note and the new label;
  * a record with empty versions gets its current state as the first entry;
  * the history trigger files the row as it was, once per replace;
  * a listed piece comes off the Public Library when its url changes (cpl_library_unlist_on_new_page, unchanged);
  * restore puts an earlier entry back as a recorded replace (another snapshot; file_name, version and poster back);
  * EXECUTE is held by anon, authenticated and service_role, and not PUBLIC;
  * the rollback drops the functions and keeps the rows.

It needs Postgres binaries (see tests/library_publishing_sql_proof.py, whose Cluster it uses); with none it prints SKIP
and exits 0.

Run: python3 tests/library_replace_sql_proof.py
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

BASE_SQL = os.path.join(ROOT, "kb/supabase_cpl_library.sql")
PUBLIC_SQL = os.path.join(ROOT, "kb/supabase_cpl_library_public.sql")
FORWARD = os.path.join(ROOT, "kb/migrations/2026-12-08_library_replace_version.sql")
ROLLBACK = os.path.join(ROOT, "kb/migrations/2026-12-08_library_replace_version_rollback.sql")

STUBS = """
do $$ begin
  if not exists (select 1 from pg_roles where rolname = 'anon') then create role anon nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then create role authenticated nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'service_role') then create role service_role nologin; end if;
end $$;
create schema if not exists auth;
grant usage on schema auth to anon, authenticated, service_role;
create or replace function auth.role() returns text language sql stable as
  $f$ select nullif(current_setting('test.role', true), '') $f$;
create or replace function auth.jwt() returns jsonb language sql stable as
  $f$ select case when coalesce(current_setting('test.email', true), '') = '' then '{}'::jsonb
                  else jsonb_build_object('email', current_setting('test.email', true)) end $f$;
create or replace function public.team_pass_ok() returns boolean language sql stable as
  $f$ select coalesce(current_setting('test.team_pass', true), '') = 'on' $f$;
create or replace function public.is_allowed_reviewer() returns boolean language sql stable as
  $f$ select coalesce(current_setting('test.reviewer', true), '') = 'on' $f$;
grant execute on function auth.role(), auth.jwt() to anon, authenticated, service_role;
"""

FIM = "8b406c1c-5834-4018-ab10-b7b54e363bf0"
PINNED = ("https://github.com/CPL-Initiative/cpl-project-tracker/blob/0123456789abcdef0123456789abcdef01234567/"
          "prototype/funding_video/funding_in_motion_v13.mp4?raw=true")
N2 = "https://cpl-initiative.github.io/cpl-project-tracker/prototype/funding_video/funding_in_motion_n2.html?full=1"
FOUR = [
    {"label": "v10", "date": "2026-11-20", "size": "1:30", "status": "Draft", "url": "https://github.com/x/y/v10.mp4"},
    {"label": "v11", "date": "2026-11-24", "size": "1:35", "status": "Draft", "url": "https://github.com/x/y/v11.mp4"},
    {"label": "v12", "date": "2026-11-28", "size": "1:38", "status": "Draft", "url": "https://github.com/x/y/v12.mp4"},
    {"label": "v13", "date": "2026-12-01", "size": "1:41", "status": "Current: the music cut", "url": PINNED},
]

results = []


def check(name, cond, why=""):
    results.append((name, bool(cond), why))


ANON = "set role anon; "
PHRASE = ANON + "set test.team_pass = 'on'; "


def q(s):
    return "'" + s.replace("'", "''") + "'"


def main():
    c = Cluster()
    c.db = "lib_replace_proof_%d" % os.getpid()
    if not c.start():
        print("SKIP library_replace_sql_proof: no Postgres server or binaries reachable")
        c.stop()
        return 0
    try:
        for name, sql in (("the stubs", STUBS), ("kb/supabase_cpl_library.sql", open(BASE_SQL).read()),
                          ("kb/supabase_cpl_library_public.sql", open(PUBLIC_SQL).read()),
                          ("the migration", open(FORWARD).read()), ("the migration again (re-runnable)", open(FORWARD).read())):
            ok, _, err = c.psql(sql)
            check(name + " loads", ok, err[-600:])
        c.psql("insert into public.cpl_library (id, slug, title, kind, made_on, version, extent, file_type, home, url, file_name, "
               "poster, seen_by, versions, added_by, updated_by) values (%s, 'cpl-funding-in-motion', 'CPL Funding in Motion', 'film', "
               "'2026-12-01', 'v13', '1:41', 'mp4', 'public_repo', %s, 'funding_in_motion_v13.mp4', 'prototype/funding_video/poster.png', "
               "'team', %s::jsonb, 'Sam', 'Sam');" % (q(FIM), q(PINNED), q(json.dumps(FOUR))))
        c.psql("insert into public.cpl_library (slug, title, kind, made_on, home, url, seen_by, public_summary, versions, added_by) "
               "values ('a-flyer', 'A flyer', 'visual', '2026-11-02', 'web', 'https://cpl-initiative.github.io/cpl-project-tracker/library/flyer/', "
               "'public', 'A flyer for colleges.', '[]', 'Sam');")
        fid = c.psql("select id from public.cpl_library where slug = 'a-flyer';")[1]

        def row(i, cols):
            return c.psql("select json_build_object(%s) from public.cpl_library where id = %s;" % (
                ", ".join("'%s', %s" % (k, k) for k in cols), q(i)))[1]

        def replace(i, expected, url, label="v14", note="The n2 page", by="Sam", kind="null", setup=PHRASE):
            return c.psql("select public.cpl_library_replace_version(%s, %s, %s, %s, %s, %s, %s);" % (
                q(i), "null" if expected is None else q(expected), q(url), q(label), q(note), q(by), kind), setup)

        ok, _, err = replace(FIM, PINNED, N2, setup=ANON)
        check("without the team phrase, replace is refused", not ok, err)
        ok, _, err = c.psql("select public.cpl_library_restore_version(%s, %s, 0, 'Sam');" % (q(FIM), q(PINNED)), ANON)
        check("without the team phrase, restore is refused", not ok, err)
        check("and nothing changes", json.loads(row(FIM, ["url"]))["url"] == PINNED)

        ok, _, err = replace(FIM, "https://example.org/old.mp4", N2)
        check("a stale p_expected_url is refused with the reload words", not ok and "Someone changed this a moment ago; reload." in err, err)
        check("and nothing changes", json.loads(row(FIM, ["url"]))["url"] == PINNED)
        check("a blank name for the version is refused", not replace(FIM, PINNED, N2, label=" ")[0])
        check("a link that is not https is refused", not replace(FIM, PINNED, "http://example.org/x.html")[0])
        check("no name for the person is refused", not replace(FIM, PINNED, N2, by="")[0])

        hist0 = c.psql("select count(*) from public.cpl_library_history where library_id = %s;" % q(FIM))[1]
        ok, out, err = replace(FIM, PINNED, N2)
        check("with the team phrase, as anon, replace succeeds and returns the row", ok and json.loads(out or "{}").get("url") == N2, err)
        r = json.loads(row(FIM, ["id", "slug", "url", "home", "version", "file_name", "kind", "updated_by", "versions", "poster"]))
        check("the id and the slug stay", r["id"] == FIM and r["slug"] == "cpl-funding-in-motion")
        check("url, home (the tracker site reads as public_repo, spec item 6), version and file_name follow the new link", r["url"] == N2 and r["home"] == "public_repo" and r["version"] == "v14"
              and r["file_name"] == "funding_in_motion_n2.html", json.dumps(r)[:400])
        check("kind stays film for a built page (p_kind null)", r["kind"] == "film")
        check("updated_by names the person", r["updated_by"] == "Sam")
        vs = r["versions"]
        check("the four entries stay exactly as they were", vs[:4] == FOUR, json.dumps(vs[:4])[:300])
        snap = vs[4] if len(vs) == 5 else {}
        check("one snapshot of the state it replaced is appended, labeled from its Current entry", len(vs) == 5
              and snap.get("url") == PINNED and snap.get("label") == "v13", json.dumps(snap))
        check("the snapshot holds url, label, file_name, version, poster, date and size",
              snap.get("file_name") == "funding_in_motion_v13.mp4" and snap.get("version") == "v13"
              and snap.get("poster") == "prototype/funding_video/poster.png" and snap.get("date") == "2026-12-01" and snap.get("size") == "1:41", json.dumps(snap))
        check("and replaced_by, replaced_at, the note and the new label",
              snap.get("replaced_by") == "Sam" and bool(snap.get("replaced_at")) and snap.get("note") == "The n2 page" and snap.get("new_label") == "v14", json.dumps(snap))
        hist1 = c.psql("select count(*) from public.cpl_library_history where library_id = %s;" % q(FIM))[1]
        check("the history trigger files the row as it was, once", int(hist1) == int(hist0) + 1, "%s -> %s" % (hist0, hist1))
        before = c.psql("select before ->> 'url' from public.cpl_library_history where library_id = %s order by id desc limit 1;" % q(FIM))[1]
        check("and the history row holds the old link", before == PINNED, before)

        ok, _, err = replace(FIM, PINNED, "https://example.org/v15.html")
        check("the old link as p_expected_url is now stale", not ok and "reload" in err, err)

        ok, _, err = replace(fid, "https://cpl-initiative.github.io/cpl-project-tracker/library/flyer/",
                             "https://cpl-initiative.github.io/cpl-project-tracker/library/flyer-2/", label="2", note="", kind="'deck'")
        f = json.loads(row(fid, ["versions", "kind", "version"]))
        check("a record with empty versions gets its current state as the first entry", ok and len(f["versions"]) == 1
              and f["versions"][0]["url"].endswith("/flyer/") and f["versions"][0]["date"] == "2026-11-02", err + json.dumps(f)[:300])
        check("p_kind names another valid kind and it takes", f["kind"] == "deck" and f["version"] == "2")

        # A numbered record keeps its numbering when the label is words (scripts/library_publish.py next_version).
        c.psql("insert into public.cpl_library (slug, title, kind, version, home, url, versions, added_by) values ('a-deck', 'A deck', "
               "'deck', '4', 'web', 'https://claude.ai/artifact/deck4', '[]', 'Sam');")
        did = c.psql("select id from public.cpl_library where slug = 'a-deck';")[1]
        ok, _, err = replace(did, "https://claude.ai/artifact/deck4", "https://claude.ai/artifact/deck5", label="Music cut, with captions")
        dk = json.loads(row(did, ["version", "versions"]))
        check("a numbered record moves to the next integer when the label is words, and the snapshot keeps the full label",
              ok and dk["version"] == "5" and dk["versions"][-1]["new_label"] == "Music cut, with captions" and dk["versions"][-1]["version"] == "4",
              err + json.dumps(dk)[:300])

        # A reviewer sign-in names the person from the sign-in, ahead of a typed name.
        ok, _, err = c.psql("select public.cpl_library_replace_version(%s, %s, %s, 'v6', null, 'Someone typed', null);" % (
            q(did), q("https://claude.ai/artifact/deck5"), q("https://claude.ai/artifact/deck6")),
            ANON + "set test.reviewer = 'on'; set test.email = 'reviewer@example.org';")
        check("with a reviewer sign-in, the history names the sign-in's email, not the typed name",
              ok and json.loads(row(did, ["updated_by", "versions"]))["updated_by"] == "reviewer@example.org"
              and json.loads(row(did, ["versions"]))["versions"][-1]["replaced_by"] == "reviewer@example.org", err)

        # A listed piece: listed through the service role (no check tables here), then replaced.
        ok, _, err = c.psql("select public.cpl_library_set_public('a-flyer', true, 'A flyer for colleges.');", "set test.role = 'service_role'; set test.team_pass = 'on';")
        check("(setup) the flyer lists", ok and json.loads(row(fid, ["public_listed"]))["public_listed"] is True, err)
        cur = json.loads(row(fid, ["url"]))["url"]
        ok, _, err = replace(fid, cur, "https://cpl-initiative.github.io/cpl-project-tracker/library/flyer-3/", label="3")
        g = json.loads(row(fid, ["public_listed", "url"]))
        check("a listed piece comes off the Public Library when its url changes", ok and g["public_listed"] is False, err + json.dumps(g))

        ok, _, err = c.psql("select public.cpl_library_restore_version(%s, %s, 3, 'Sam');" % (q(FIM), q(PINNED)), PHRASE)
        check("a stale p_expected_url on restore is refused with the reload words", not ok and "Someone changed this a moment ago; reload." in err, err)
        ok, out, err = c.psql("select public.cpl_library_restore_version(%s, %s, 3, 'Sam');" % (q(FIM), q(N2)), PHRASE)
        r2 = json.loads(row(FIM, ["url", "version", "file_name", "poster", "kind", "versions"]))
        check("restore puts an earlier entry back", ok and r2["url"] == PINNED, err)
        check("restore is a recorded replace: another snapshot, of the n2 page", len(r2["versions"]) == 6
              and r2["versions"][5]["url"] == N2 and r2["versions"][5]["label"] == "v14" and r2["versions"][5].get("restored_from") == 3
              and r2["versions"][5]["note"] == "Restored v13" and r2["versions"][5].get("by") == "Sam" and r2["versions"][5].get("change") == "The n2 page",
              json.dumps(r2["versions"][5:])[:500])
        check("a legacy entry restores its label as the version and its file name from the link",
              r2["version"] == "v13" and r2["file_name"] == "funding_in_motion_v13.mp4" and r2["kind"] == "film", json.dumps(r2)[:300])
        ok, out, err = c.psql("select public.cpl_library_restore_version(%s, %s, 4, 'Sam');" % (q(FIM), q(PINNED)), PHRASE)
        check("restoring the link the card opens now is refused", not ok and "the one the card opens now" in err, err)
        c.psql("update public.cpl_library set poster = null where id = %s;" % q(FIM), "set test.role = 'service_role';")
        ok, out, err = c.psql("select public.cpl_library_restore_version(%s, %s, 5, 'Sam');" % (q(FIM), q(PINNED)), PHRASE)
        r3 = json.loads(row(FIM, ["url", "version", "file_name", "poster"]))
        check("restoring a snapshot brings back its file_name, version and poster", ok and r3 == {
            "url": N2, "version": "v14", "file_name": "funding_in_motion_n2.html", "poster": "prototype/funding_video/poster.png"}, err + json.dumps(r3))
        check("a place in the history with no entry is refused",
              not c.psql("select public.cpl_library_restore_version(%s, %s, 99, 'Sam');" % (q(FIM), q(N2)), PHRASE)[0])

        for sig in ("cpl_library_replace_version", "cpl_library_restore_version"):
            ok, out, _ = c.psql("select string_agg(case when a.grantee = 0 then 'PUBLIC' else r.rolname end, ',' order by 1) "
                                "from pg_proc p, aclexplode(p.proacl) a left join pg_roles r on r.oid = a.grantee "
                                "where p.proname = '%s' and a.privilege_type = 'EXECUTE';" % sig)
            have = set((out or "").split(","))
            check(sig + " is executable by anon, authenticated and service_role, and not PUBLIC",
                  {"anon", "authenticated", "service_role"} <= have and "PUBLIC" not in have, out)
            ok, out, _ = c.psql("select prosecdef from pg_proc where proname = '%s';" % sig)
            check(sig + " runs as the caller, so cpl_library's RLS gates it", out == "f", out)

        rows_before = c.psql("select count(*) from public.cpl_library;")[1]
        ok, out, err = c.psql(open(ROLLBACK).read())
        check("the rollback loads", ok, err)
        check("the rollback drops the functions", c.psql("select to_regprocedure('public.cpl_library_replace_version(uuid, text, text, text, text, text, text)') is null "
                                                          "and to_regprocedure('public.cpl_library_restore_version(uuid, text, integer, text)') is null;")[1] == "t")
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
