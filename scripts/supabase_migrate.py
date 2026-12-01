#!/usr/bin/env python3
"""Apply one committed SQL file to the live database from a runner, with a receipt.

WHY. A session reaches Supabase only through the MCP connector, and its
apply_migration timed out on every try from 23:19Z on 2026-10-12 (nine times on
2026-10-13), with reads still working. Each structure change then went to Sam as
a paste. Sam, 2026-10-13: "Build the runner with or without my approvals". This
applies a committed file through the Supabase Management API
(POST /v1/projects/<ref>/database/query) with the SUPABASE_ACCESS_TOKEN secret the
chat deploy already uses, records it in supabase_migrations.schema_migrations the
way apply_migration does, and writes a receipt the workflow commits.

The trigger is kb/migrations/.apply, two lines and an optional third:
    file=chatbox/supabase_course_outcomes.sql
    name=course_outcomes_table
    project=budget-support        (optional; default work-plan)
`project` names one of PROJECTS below and nothing else: the budget project's
apply_migration prompt timed out twice on 2026-11-07 (S603, COBIx item 10), and
Rule 10 (c) sends a timed-out migration here.
A file whose header names `-- requires-check-receipt: <path>` runs only beside a committed receipt that names
its sha256 and the payload it was checked on (check_receipt).
The workflow (supabase-migrate.yml) runs the apply job in the GitHub environment
"database": with Sam as its required reviewer each apply waits for his approval;
with no protection rule it runs at once. The file is the receipt of what ran;
the receipt names its sha256, the response and the ledger row.

THE SAFETY NETS (Sam, S760, 2026-12-01: "each migration runs in one transaction, the affected rows are backed up
first, and it rolls back if the rows touched don't match the declared count or if it drops or truncates a table").
The runner reads no SQL to find the writes; the database reports them (wrap()):
  - one transaction: the file runs between the runner's own `begin;` and `commit;`, and a file that carries its own
    transaction control is refused (transaction_control());
  - a backup first: each table a `-- declared-rows: <schema.table> <N>` header line names gets a backup table,
    `<table>_backup_m<version>`, and a BEFORE UPDATE OR DELETE row trigger that copies each old row into it before the
    row changes, so ON CONFLICT DO UPDATE, MERGE, a function call and dynamic SQL are backed up the same way;
  - the declared count: after the file, pg_stat_xact_user_tables gives the rows each table had inserted, updated or
    deleted in this transaction; a declared table whose count differs, a write to a table the header does not name,
    or a backup holding fewer rows than were updated and deleted raises, and the whole file rolls back;
  - no drop, no truncate: a table that existed before the file and is gone after it (DROP TABLE, DROP SCHEMA), or
    whose storage was replaced (TRUNCATE, or a rewrite such as ALTER COLUMN TYPE, unless a `-- rewrites:
    <schema.table>` line names it), raises. Tables the file creates itself are its own to fill or drop.
A file that writes no rows needs no header. The backup table stays (an empty one is dropped); the receipt names it.

Usage (runner): python3 scripts/supabase_migrate.py --trigger kb/migrations/.apply
                python3 scripts/supabase_migrate.py --trigger kb/migrations/.apply --dry
"""
from __future__ import annotations

import argparse
import hashlib
import json
import os
import re
import sys
import time
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
# The only projects a trigger may name. Work Plan is the default.
PROJECTS = {"work-plan": "hvuwhnbuahrtptokpqfh", "budget-support": "mdxutmbpoqjtdcwjscux"}
PROJECT_REF = PROJECTS["work-plan"]
API = "https://api.supabase.com/v1/projects/%s/database/query"
RECEIPTS = os.path.join(ROOT, "kb", "receipts")
SQL_DIRS = ("chatbox/", "kb/", "supabase/")
NAME = re.compile(r"^[a-z0-9][a-z0-9_]{2,80}$")


def parse_trigger(text: str) -> dict:
    """The trigger file's key=value lines."""
    out = {}
    for line in (text or "").splitlines():
        line = line.strip()
        if line and not line.startswith("#") and "=" in line:
            k, v = line.split("=", 1)
            out[k.strip()] = v.strip()
    return out


def check_trigger(t: dict, exists=os.path.exists) -> str | None:
    """Why this trigger may not run, or None."""
    f, name = t.get("file") or "", t.get("name") or ""
    if not f.endswith(".sql") or ".." in f or f.startswith("/") or not f.startswith(SQL_DIRS):
        return "file must be a .sql under %s, got %r" % (", ".join(SQL_DIRS), f)
    if not exists(os.path.join(ROOT, f)):
        return "no such file: %s" % f
    if not NAME.match(name):
        return "name must be snake_case (3-81 characters), got %r" % name
    if t.get("project", "work-plan") not in PROJECTS:
        return "project must be one of %s, got %r" % (", ".join(sorted(PROJECTS)), t.get("project"))
    return None


RECEIPT_LINE = re.compile(r"^-- requires-check-receipt: (\S+)$", re.M)
RECEIPT_NEAR = re.compile(r"requires?\W{0,3}checks?\W{0,3}receipts?|check\W{0,3}receipt\W{0,3}:", re.I)
# Files that must carry a check receipt whatever their header says: deleting the header line never skips the gate
# (#3315's anchors review). The Honors rows first.
REQUIRES_RECEIPT = ("kb/migrations/2026-11-14_s653_honors_of_rows.sql",)


def _inside(root: str, rel: str) -> str | None:
    """The real path of rel under root, or None when it leaves root (.., an absolute path, a symlink out)."""
    if not rel or rel.startswith("/") or ".." in rel.replace("\\", "/").split("/"):
        return None
    real, top = os.path.realpath(os.path.join(root, rel)), os.path.realpath(root)
    return real if real == top or real.startswith(top + os.sep) else None


def check_receipt(sql: str, root: str = ROOT, trigger_file: str | None = None,
                  main_head: str | None = None) -> str | None:
    """Why a file that names a check receipt may not run, or None. A migration whose header carries
    `-- requires-check-receipt: <path>` runs only when that receipt exists inside the repo, names this file (the
    trigger's file) and its sha256, names the sha256 of each payload file as the checkout holds it now, and was
    written at main's head as it stands at the apply (COBIx on #3315, 2026-11-14 18:47Z; #3315's fourth review: a cron
    that lands on main between the check and the apply refuses it). A near-miss spelling of the header line refuses
    rather than skipping the check. A file with no such line is not read this way."""
    sql = sql or ""
    m = RECEIPT_LINE.search(sql)
    near = [ln for ln in sql.splitlines() if RECEIPT_NEAR.search(ln)]
    if not m:
        if near:
            return ("the header names a check receipt in a form the runner does not read (%r): write "
                    "'-- requires-check-receipt: <path>' exactly" % near[0][:80])
        if trigger_file in REQUIRES_RECEIPT:
            return "%s must carry a check receipt, and its header names none" % trigger_file
        return None
    if len(near) != 1:
        return "the file names a check receipt %d times; it must name one" % len(near)
    rel = m.group(1)
    path = _inside(root, rel)
    if not path or not rel.endswith(".json"):
        return "the receipt path must be a .json inside the repo, got %r" % rel
    if not os.path.exists(path):
        return "the file requires its check receipt, and %s is not committed: run the check and commit it" % rel
    try:
        rec = json.load(open(path, encoding="utf-8"))
    except (OSError, ValueError) as e:
        return "the check receipt %s does not read: %s" % (rel, e)
    if trigger_file is not None and rec.get("sql") != trigger_file:
        return "the check receipt %s was written for %r, not the trigger's %r" % (rel, rec.get("sql"), trigger_file)
    if rec.get("sql_sha256") != hashlib.sha256(sql.encode()).hexdigest():
        return "the check receipt %s was written for another version of this file: run the check again" % rel
    if not main_head or rec.get("origin_main_head") != main_head:
        return ("the check receipt %s was written at main %s, and main is at %s now: merge main, run the check "
                "again" % (rel, (rec.get("origin_main_head") or "?")[:8], (main_head or "unreadable")[:12]))
    payload = rec.get("payload") or {}
    if not payload:
        return "the check receipt %s names no payload" % rel
    for p, digest in sorted(payload.items()):
        f = _inside(root, p)
        if not f or not os.path.exists(f) or hashlib.sha256(open(f, "rb").read()).hexdigest() != digest:
            return "%s has moved since the check receipt %s was written: run the check again" % (p, rel)
    return None


def main_head_now() -> str | None:
    """main's head on origin, as the apply runs (the runner's checkout has origin)."""
    import subprocess
    try:
        out = subprocess.run(["git", "-C", ROOT, "ls-remote", "origin", "refs/heads/main"], capture_output=True,
                             text=True, timeout=60).stdout.split()
        return out[0] if out else None
    except (OSError, ValueError, subprocess.SubprocessError):
        return None


def project_ref(t: dict) -> str:
    """The project ref a checked trigger names."""
    return PROJECTS[t.get("project", "work-plan")]


DECLARED = re.compile(r"^--[ \t]*declared-rows:[ \t]*(.*?)[ \t]*$", re.M | re.I)
REWRITES = re.compile(r"^--[ \t]*rewrites:[ \t]*(.*?)[ \t]*$", re.M | re.I)
TABLE = re.compile(r"^(?:([a-z_][a-z0-9_]*)\.)?([a-z_][a-z0-9_]*)$")
TXN = re.compile(r"^(begin|commit|rollback|end|abort|start\s+transaction|prepare\s+transaction)\b", re.I)


def _table(name: str) -> tuple[str, str] | None:
    m = TABLE.match((name or "").strip().lower())
    return (m.group(1) or "public", m.group(2)) if m else None


def declarations(sql: str) -> tuple[dict, set, str | None]:
    """({(schema, table): rows}, {(schema, table) a rewrite is declared for}, why the header does not read).
    `-- declared-rows: public.kb_curation 373` names a table the file writes and the rows it inserts, updates or
    deletes there in all; one line per table."""
    rows, rewrites = {}, set()
    for line in DECLARED.findall(sql or ""):
        parts = line.split()
        if len(parts) != 2 or not parts[1].isdigit() or not _table(parts[0]):
            return {}, set(), ("a declared-rows line reads `-- declared-rows: <schema.table> <N>`, one per table "
                               "written; got %r" % line[:80])
        t = _table(parts[0])
        if t in rows:
            return {}, set(), "%s.%s is declared twice" % t
        rows[t] = int(parts[1])
    for line in REWRITES.findall(sql or ""):
        t = _table(line)
        if not t:
            return {}, set(), "a rewrites line reads `-- rewrites: <schema.table>`; got %r" % line[:80]
        rewrites.add(t)
    return rows, rewrites, None


def _code(sql: str) -> str:
    """The file with comments, quoted strings, quoted identifiers and dollar-quoted bodies blanked, so a statement's
    first word can be read without parsing SQL."""
    out, i, n = [], 0, len(sql)
    while i < n:
        c, two = sql[i], sql[i:i + 2]
        if two == "--":
            j = sql.find("\n", i)
            i = n if j < 0 else j
        elif two == "/*":
            depth, i = 1, i + 2
            while i < n and depth:
                if sql[i:i + 2] == "/*":
                    depth, i = depth + 1, i + 2
                elif sql[i:i + 2] == "*/":
                    depth, i = depth - 1, i + 2
                else:
                    i += 1
            out.append(" ")
        elif c in "'\"":
            j = i + 1
            while j < n:
                if sql[j] == c and sql[j + 1:j + 2] == c:
                    j += 2
                elif sql[j] == "\\" and c == "'" and i and sql[i - 1] in "eE":
                    j += 2
                elif sql[j] == c:
                    break
                else:
                    j += 1
            out.append(" x ")
            i = j + 1
        elif c == "$" and re.match(r"\$([A-Za-z_][A-Za-z0-9_]*)?\$", sql[i:]):
            tag = re.match(r"\$([A-Za-z_][A-Za-z0-9_]*)?\$", sql[i:]).group(0)
            j = sql.find(tag, i + len(tag))
            out.append(" x ")
            i = n if j < 0 else j + len(tag)
        else:
            out.append(c)
            i += 1
    return "".join(out)


def transaction_control(sql: str) -> str | None:
    """Why the file cannot run inside the runner's one transaction: a statement of its own that begins, commits or
    rolls back (a COMMIT inside would end the transaction before the nets are read)."""
    for stmt in _code(sql).split(";"):
        m = TXN.match(stmt.strip())
        if m:
            return ("the file carries its own `%s`: the runner runs it in one transaction of its own, so remove its "
                    "transaction control" % " ".join(m.group(1).split()).upper())
    return None


def backup_name(schema: str, table: str, version: str) -> tuple[str, str]:
    suffix = "_backup_m" + version
    return schema, table[:63 - len(suffix)] + suffix


def _q(schema: str, table: str) -> str:
    return '"%s"."%s"' % (schema, table)


def _lit(s: str) -> str:
    return "'" + s.replace("'", "''") + "'"


def wrap(sql: str, rows: dict, rewrites: set, version: str) -> str:
    """The file between the nets, as one transaction (see THE SAFETY NETS above). Every name here comes from the
    header's checked `<schema.table>` form, never from the file's SQL."""
    fn = "public._migrate_backup_row_m" + version
    vals = ", ".join("(%s, %s, %d, %s, %s)" % (_lit(s), _lit(t), n, _lit(backup_name(s, t, version)[0]),
                                              _lit(backup_name(s, t, version)[1])) for (s, t), n in sorted(rows.items()))
    declared = ("(values %s) d(sch, tbl, want, bsch, btbl)" % vals if vals else
                "(select null::text sch, null::text tbl, null::bigint want, null::text bsch, null::text btbl where false) d")
    rw = ", ".join("(%s, %s)" % (_lit(s), _lit(t)) for s, t in sorted(rewrites)) or "(null::text, null::text)"
    pre = ["begin;",
           "create temp table _mig_before on commit drop as select c.oid as relid, c.relfilenode, n.nspname, c.relname "
           "from pg_class c join pg_namespace n on n.oid = c.relnamespace where c.relkind in ('r', 'p') "
           "and n.nspname not in ('pg_catalog', 'information_schema') and n.nspname !~ '^pg_(toast|temp)';",
           "create function %s() returns trigger language plpgsql as $mig_fn$ begin "
           "execute format('insert into %%s select ($1).*, $2, now()', tg_argv[0]) using old, tg_op; "
           "return old; end $mig_fn$;" % fn]
    post = []
    for (s, t) in sorted(rows):
        bs, bt = backup_name(s, t, version)
        pre += ["create table %s (like %s);" % (_q(bs, bt), _q(s, t)),
                "alter table %s add column _op text, add column _at timestamptz;" % _q(bs, bt),
                "create trigger aaa_migrate_backup_m%s before update or delete on %s for each row execute function "
                "%s(%s);" % (version, _q(s, t), fn, _lit(_q(bs, bt)))]
        post.append("drop trigger aaa_migrate_backup_m%s on %s;" % (version, _q(s, t)))
    pre.append("create temp table _mig_stat0 on commit drop as select relid, n_tup_ins + n_tup_upd + n_tup_del as n "
               "from pg_stat_xact_user_tables;")
    post.append("drop function %s();" % fn)
    check = """do $mig_check$
declare bad text := ''; r record; nb bigint;
begin
  for r in select b.nspname, b.relname from _mig_before b left join pg_class c on c.oid = b.relid where c.oid is null loop
    bad := bad || format('dropped %%I.%%I; ', r.nspname, r.relname);
  end loop;
  for r in select b.nspname, b.relname from _mig_before b join pg_class c on c.oid = b.relid
           where c.relfilenode <> b.relfilenode and (b.nspname, b.relname) not in (select * from (values %(rw)s) w(s, t) where s is not null) loop
    bad := bad || format('truncated or rewrote %%I.%%I; ', r.nspname, r.relname);
  end loop;
  create temp table _mig_touched on commit drop as
    select s.relid, b.nspname, b.relname, (s.n_tup_ins + s.n_tup_upd + s.n_tup_del) - coalesce(z.n, 0) as n,
           s.n_tup_upd + s.n_tup_del as changed
    from pg_stat_xact_user_tables s join _mig_before b on b.relid = s.relid left join _mig_stat0 z on z.relid = s.relid;
  create temp table _mig_tree on commit drop as
    select d.sch, d.tbl, d.want, d.bsch, d.btbl, x.relid from %(declared)s,
           lateral (select format('%%I.%%I', d.sch, d.tbl)::regclass::oid as relid
                    union select pt.relid from pg_partition_tree(format('%%I.%%I', d.sch, d.tbl)::regclass) pt) x;
  for r in select d.sch, d.tbl, d.want, d.bsch, d.btbl, coalesce(sum(t.n), 0) as got, coalesce(sum(t.changed), 0) as changed
           from (select distinct sch, tbl, want, bsch, btbl from _mig_tree) d
           left join _mig_tree x on x.sch = d.sch and x.tbl = d.tbl left join _mig_touched t on t.relid = x.relid
           group by d.sch, d.tbl, d.want, d.bsch, d.btbl loop
    if r.got <> r.want then
      bad := bad || format('%%I.%%I touched %%s rows, declared %%s; ', r.sch, r.tbl, r.got, r.want);
    end if;
    execute format('select count(*) from %%I.%%I', r.bsch, r.btbl) into nb;
    if nb < r.changed then
      bad := bad || format('%%I.%%I backed up %%s of %%s updated or deleted rows; ', r.sch, r.tbl, nb, r.changed);
    end if;
    if nb = 0 then execute format('drop table %%I.%%I', r.bsch, r.btbl); end if;
  end loop;
  for r in select t.nspname, t.relname, t.n from _mig_touched t where t.n <> 0 and t.relid not in (select relid from _mig_tree) loop
    bad := bad || format('%%I.%%I touched %%s rows, declared none; ', r.nspname, r.relname, r.n);
  end loop;
  if bad <> '' then
    raise exception 'supabase-migrate safety nets, rolled back: %%', bad;
  end if;
end $mig_check$;""" % {"rw": rw, "declared": declared}
    return "\n".join(pre) + "\n-- the file\n" + sql.rstrip().rstrip(";") + ";\n-- the nets\n" + "\n".join(post) + "\n" + check + "\ncommit;\n"


def ledger_sql(version: str, name: str, sql: str) -> str:
    """The schema_migrations row apply_migration would write, dollar-quoted."""
    tag = "m" + hashlib.md5(sql.encode()).hexdigest()[:12]
    return ("insert into supabase_migrations.schema_migrations (version, name, statements, created_by) "
            "values ('%s', '%s', array[$%s$%s$%s$], 'supabase-migrate.yml') "
            "on conflict (version) do nothing;" % (version, name, tag, sql, tag))


def post(query: str, token: str, ref: str = PROJECT_REF) -> tuple[int, str]:
    req = urllib.request.Request(API % ref, data=json.dumps({"query": query}).encode(), method="POST",
                                 headers={"Authorization": "Bearer " + token,
                                          "Content-Type": "application/json"})
    try:
        with urllib.request.urlopen(req, timeout=300) as r:
            return r.status, r.read().decode("utf-8", "replace")
    except urllib.error.HTTPError as e:
        return e.code, e.read().decode("utf-8", "replace")


def main(argv=None) -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--trigger", required=True)
    ap.add_argument("--dry", action="store_true")
    ap.add_argument("--print-sql", action="store_true", help="with --dry: print the wrapped transaction")
    a = ap.parse_args(argv)
    t = parse_trigger(open(os.path.join(ROOT, a.trigger)).read())
    why = check_trigger(t)
    if why:
        print("refused: " + why)
        return 2
    sql = open(os.path.join(ROOT, t["file"]), encoding="utf-8").read()
    needs = RECEIPT_NEAR.search(sql) or t["file"] in REQUIRES_RECEIPT
    why = check_receipt(sql, ROOT, t["file"], main_head_now() if needs else None)
    if why:
        print("refused: " + why)
        return 2
    rows, rewrites, why = declarations(sql)
    why = why or transaction_control(sql)
    if why:
        print("refused: " + why)
        return 2
    version = time.strftime("%Y%m%d%H%M%S", time.gmtime())
    receipt = {"what": "supabase-migrate: one committed SQL file applied through the Management API",
               "file": t["file"], "name": t["name"], "version": version,
               "sha256": hashlib.sha256(sql.encode()).hexdigest(), "run": os.environ.get("GITHUB_RUN_ID"),
               "project": t.get("project", "work-plan"), "project_ref": project_ref(t),
               "nets": {"one_transaction": True,
                        "declared_rows": {"%s.%s" % k: v for k, v in sorted(rows.items())},
                        "rewrites": sorted("%s.%s" % k for k in rewrites),
                        "backup_tables": {"%s.%s" % k: "%s.%s" % backup_name(k[0], k[1], version) for k in sorted(rows)},
                        "note": "a backup table with no rows is dropped; one that holds rows is the undo's source"}}
    if a.dry:
        print(json.dumps(receipt, indent=1))
        if a.print_sql:
            print(wrap(sql, rows, rewrites, version))
        return 0
    token = os.environ.get("SUPABASE_ACCESS_TOKEN", "")
    if not token.startswith("sbp_"):
        print("refused: SUPABASE_ACCESS_TOKEN is not a personal access token (sbp_)")
        return 2
    ref = project_ref(t)
    status, body = post(wrap(sql, rows, rewrites, version), token, ref)
    receipt.update(status=status, response=body[:4000])
    if status < 300:
        lstatus, lbody = post(ledger_sql(version, t["name"], sql), token, ref)
        receipt.update(ledger_status=lstatus, ledger_response=lbody[:1000])
    os.makedirs(RECEIPTS, exist_ok=True)
    path = os.path.join(RECEIPTS, "migration_%s_%s.json" % (t["name"], receipt["run"] or version))
    json.dump(receipt, open(path, "w"), indent=1)
    print(json.dumps({k: v for k, v in receipt.items() if k != "response"}, indent=1))
    print(body[:2000])
    return 0 if status < 300 else 1


if __name__ == "__main__":
    sys.exit(main())
