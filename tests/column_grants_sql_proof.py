#!/usr/bin/env python3
"""Nine tables read by column, proven in a throwaway Postgres (kb/migrations/2026-12-27_s880_column_grants_match_page_reads.sql, and the funding
settings row in 2026-12-28_s880_column_grants_funding_settings.sql).

(1) the file applies, and applies again, with the same grants each time; (2) the page's key reads every listed column of each table, and a request for the
whole row is refused; (3) the team phrase still changes a row, adds one, and posts, edits and removes an update; (4) the signed-in role, the jobs' role and
every write grant stay as they were; (5) the rollback leaves each table's grants exactly as they were, and may run twice; (6) a table that has gained a column,
or a signed-in role that has lost its read, stops the file with nothing applied.

The tables are built from the file's own lists, so the proof holds whatever the lists say; tests/column_grants.test.js holds the lists to the pages.
It needs Postgres binaries (see tests/library_publishing_sql_proof.py). With none it prints SKIP and exits 0.

Run: python3 tests/column_grants_sql_proof.py
"""
import importlib.util
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PATHS = [os.path.join(ROOT, "kb", "migrations", "2026-12-%s_s880_column_grants_%s%%s.sql" % x) for x in (("27", "match_page_reads"), ("28", "funding_settings"))]
FORWARD, ROLLBACK = ("\n".join(open(p % x, encoding="utf-8").read() for p in PATHS) for x in ("", "_rollback"))
LISTS = {t: [c.strip() for c in cols.split(",")]
         for cols, t in re.findall(r"^grant select \(([^)]*)\)\s+on\s+public\.([a-z_]+)\s+to\s+anon;", FORWARD, re.M)}
COUNTS = {t: (int(a), int(b)) for t, a, b in re.findall(r"\('([a-z_]+)', (\d+), (\d+)\)", FORWARD)}
READ_ONLY = ("chatbox_credentials", "program_requirement_records", "program_source_registry")   # the others also take saves (live, 2026-12-27)
KINDS = {"id": "bigint generated always as identity", "raci": "jsonb", "config": "jsonb", "record": "jsonb", "checks": "jsonb", "display": "jsonb"}
STATE = """select c.relname || '|' || (select count(*) from pg_attribute a where a.attrelid = c.oid and a.attacl is not null)
    || '|' || (select string_agg(x.grantee::regrole || ' ' || x.privilege_type, ',') from aclexplode(c.relacl) x where x.grantee <> c.relowner)
  from pg_class c where c.relnamespace = 'public'::regnamespace and c.relname in (%s);""" % ", ".join("'%s'" % t for t in LISTS)

spec = importlib.util.spec_from_file_location("libproof", os.path.join(ROOT, "tests", "library_publishing_sql_proof.py"))
_lib = importlib.util.module_from_spec(spec)
spec.loader.exec_module(_lib)
results = []


def check(name, cond, why=""):
    results.append((name, bool(cond), why))


def unlisted(t):
    """Stand-ins for the columns the file leaves off a table's list, as many as it counts."""
    return ["unlisted_%d" % (i + 1) for i in range(COUNTS[t][0] - COUNTS[t][1])]


def tables():
    out = []
    for t, cols in LISTS.items():
        key = ", primary key (item_type, item_id)" if t == "item_raci" else ""
        out.append("create table public.%s (%s%s);" % (t, ", ".join("%s %s" % (c, "text" if (t, c) == ("cpl_funding_config", "id") else KINDS.get(c, "text")) for c in cols + unlisted(t)), key))
        out.append("alter table public.%s enable row level security; create policy r on public.%s for select using (true);" % (t, t))
        out.append("revoke all on public.%s from public, anon, authenticated; grant all on public.%s to service_role;" % (t, t))
        out.append("grant select%s on public.%s to anon, authenticated;" % ("" if t in READ_ONLY else ", insert, update, delete", t))
    for t in ("item_raci", "item_updates"):   # the two tables the team phrase saves to
        out.append("create policy w on public.%s for all using (public.team_pass_ok()) with check (public.team_pass_ok());" % t)
    out.append("insert into public.item_raci (item_type, item_id, raci) values ('project', '1.1', '{}');")
    # The funding settings: every reader reads the row, and a signed-in curator saves it (live, 2026-12-28).
    out.append("create policy w on public.cpl_funding_config for update to authenticated using (true) with check (true);")
    out.append("insert into public.cpl_funding_config (id, config, updated_at) values ('default', '{\"projects\":{}}', '2026-12-28');")
    return "\n".join(out)


def main():
    check("the file's lists and its counts name the same nine tables",
          len(LISTS) == 9 and {t: len(cols) for t, cols in LISTS.items()} == {t: listed for t, (_, listed) in COUNTS.items()}, COUNTS)
    c = _lib.Cluster()
    c.db = "column_grants_proof_%d" % os.getpid()
    if not c.start():
        print("SKIP - no Postgres binaries here (initdb, pg_ctl, psql); the proof runs where they are.")
        return 0

    def once(sql):
        """As the runner applies a file: one transaction, kept only when every statement holds."""
        return c.psql("begin;\n" + sql + "\ncommit;")

    def state():
        """Each table's grants: {table: (columns granted by name, {"role PRIVILEGE", …})}."""
        rows = [ln.split("|") for ln in c.psql(STATE)[1].split("\n")]
        return {t: (int(n), set(grants.split(","))) for t, n, grants in rows}

    def as_role(role, sql, phrase=None):
        return c.psql(sql, "set role %s;%s" % (role, " select set_config('request.headers', '{\"x-team-pass\":\"%s\"}', false) \\g /dev/null" % phrase if phrase else ""))
    try:
        ok, _, err = c.psql(STUBS + tables())
        check("the nine tables load, granted as they stand live", ok, err)
        before = state()
        check("the page's key reads each table whole before the file", len(before) == 9 and all(n == 0 and "anon SELECT" in g for n, g in before.values()), before)

        # (6) first, while nothing is applied
        c.psql("alter table public.cobi_nav add column later text;")
        ok, _, err = once(FORWARD)
        check("(6) a table that has gained a column stops the file", not ok and "cobi_nav has 13 columns" in err and "nothing is applied" in err, err)
        c.psql("alter table public.cobi_nav drop column later; revoke select on public.item_raci from authenticated;")
        ok, _, err = once(FORWARD)
        check("(6) so does a signed-in role that has lost its read", not ok and "item_raci no longer answers authenticated" in err, err)
        c.psql("grant select on public.item_raci to authenticated;")
        check("(6) and neither left a grant changed", state() == before, state())

        ok, _, err = once(FORWARD)
        after = state()
        check("(1) the file applies", ok, err)
        ok, _, err = once(FORWARD)
        check("(1) it applies again, and the grants are the same", ok and state() == after, err or state())
        check("(4) the page's key trades its table read for the listed columns, and no other grant moves",
              after == {t: (len(LISTS[t]), g - {"anon SELECT"}) for t, (n, g) in before.items()}, after)
        for t, cols in LISTS.items():
            ok, _, err = as_role("anon", "select %s from public.%s;" % (", ".join(cols), t))
            check("(2) %s: every listed column answers the page's key" % t, ok, err)
            no = [as_role("anon", "select %s from public.%s;" % (x, t)) for x in ["*"] + unlisted(t)]
            check("(2) %s: a request for the whole row is refused" % t, all(not r[0] and "permission denied for table " + t in r[2] for r in no), no)
            both = [as_role(r, "select * from public.%s;" % t) for r in ("authenticated", "service_role")]
            check("(4) %s: the signed-in role and the jobs' role read the whole row" % t, all(r[0] for r in both), both)

        who = unlisted("item_raci")[0]
        change = "update public.item_raci set raci = '{\"R\":[1]}', %s = '(team)' where item_type = 'project' and item_id = '%s' returning item_id;"
        ok, out, err = as_role("anon", change % (who, "1.1"), "on")
        check("(3) the team phrase changes an item's row, and the answer names it", ok and out == "1.1", err or out)
        ok, out, err = as_role("anon", change % (who, "2.2"), "on")
        check("(3) an item with no row answers empty", ok and out == "", err or out)
        ok, _, err = as_role("anon", "insert into public.item_raci (item_type, item_id, raci, %s) values ('project', '2.2', '{}', '(team)');" % who, "on")
        check("(3) and the row is added", ok, err)
        ok, _, err = as_role("anon", "insert into public.item_raci (item_type, item_id, raci, %s) values ('project', '2.2', '{}', '(team)') on conflict (item_type, item_id) "
                             "do update set raci = excluded.raci, %s = excluded.%s;" % (who, who, who), "on")
        check("(3) a merge that reads back an unlisted column is refused, so the page saves in those two steps", not ok and "permission denied" in err, err)
        ok, out, err = as_role("anon", change % (who, "1.1"), "another phrase")
        check("(3) another phrase changes nothing", ok and out == "", err or out)
        post = unlisted("item_updates")[0]
        ok, out, err = as_role("anon", "insert into public.item_updates (item_type, item_id, body, %s) values ('project', '1.1', 'A note.', '(team)') "
                               "returning id, item_type, item_id, body, created_at, edited_at;" % post, "on")
        check("(3) an update posts, and its row comes back by name", ok and out.startswith("1|project|1.1|A note."), err or out)
        ok, _, err = as_role("anon", "update public.item_updates set body = 'Edited.' where id = 1; delete from public.item_updates where id = 1;", "on")
        ok2, out, _ = c.psql("select count(*) from public.item_updates;")
        check("(3) it is edited and removed", ok and out == "0", err or out)

        for what, sql in (("the funding page", "select config, updated_at from public.cpl_funding_config where id = 'default';"),
                          ("the college briefing", "select config from public.cpl_funding_config where id = 'default';")):
            ok, out, err = as_role("anon", sql)
            check("(3) %s reads its settings row" % what, ok and "projects" in out, err or out)
        who = unlisted("cpl_funding_config")[0]
        ok, out, err = as_role("authenticated", "update public.cpl_funding_config set config = '{\"n\":2}', %s = 'a curator' where id = 'default' and updated_at = '2026-12-28' "
                               "returning *;" % who)
        check("(3) a signed-in curator saves the settings, and the whole row comes back", ok and "a curator" in out, err or out)
        ok, _, err = c.psql("update public.cpl_funding_config set %s = null;" % who)
        check("(3) and the row is put back for the rollback", ok, err)

        for n in ("once", "twice"):
            ok, _, err = once(ROLLBACK)
            check("(5) the rollback, run %s, leaves every grant as it was" % n, ok and state() == before, err or state())
        ok, _, err = as_role("anon", "".join("select * from public.%s;" % t for t in LISTS))
        check("(5) and the page's key reads each table whole again", ok, err)
    finally:
        c.stop()
    bad = [r for r in results if not r[1]]
    for name, good, why in results:
        print("%s - %s%s" % ("PASS" if good else "FAIL", name, "" if good else ": " + str(why)[-400:]))
    print("%d/%d checks passed" % (len(results) - len(bad), len(results)))
    return 1 if bad else 0


STUBS = """do $$ begin
  if not exists (select 1 from pg_roles where rolname = 'anon') then create role anon nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then create role authenticated nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'service_role') then create role service_role nologin bypassrls; end if;
end $$;
grant usage on schema public to anon, authenticated, service_role;
create or replace function public.team_pass_ok() returns boolean language sql stable as
  $$ select coalesce(nullif(current_setting('request.headers', true), '')::json ->> 'x-team-pass', '') = 'on' $$;
"""

if __name__ == "__main__":
    sys.exit(main())
