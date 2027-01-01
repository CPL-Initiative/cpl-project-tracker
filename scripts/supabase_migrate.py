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
  - a change, not a write-back: a declared table whose file updated rows, every one of which still stands in the table
    exactly as its backup copy, raises (the count nets cannot see an old row written back; COBIx on #4092);
  - no drop, no truncate: a table that existed before the file and is gone after it (DROP TABLE, DROP SCHEMA), or
    whose storage was replaced (TRUNCATE, or a rewrite such as ALTER COLUMN TYPE, unless a `-- rewrites:
    <schema.table>` line names it), raises. Tables the file creates itself are its own to fill or drop.
A file that writes no rows needs no header. The backup table stays (an empty one is dropped); the receipt names it.

AN ADD-ONLY LOAD DECLARES A MAXIMUM (Sam, 2026-12-01, 2:59 and 3:01 PM PT, relayed by COBIx): `-- declared-rows:
<schema.table> <N> max`. One save a person makes by hand between the dry run and the apply must not roll back a whole
load, so the runner accepts any count from 0 to N there:
  - add-only, checked before it runs (insert_only()): a `max` file carries no UPDATE, DELETE, MERGE, TRUNCATE, DROP,
    ALTER, DO block, function body or CALL, and each INSERT into a `max` table ends `on conflict (<key columns>) do
    nothing`. Those columns are the key the receipt names; a file with no such target is refused, never guessed at;
  - skipped rows named: a BEFORE INSERT trigger the runner adds records every row the file proposes (its key, and
    whether a row with that key is already present), an AFTER INSERT trigger records every row the database inserted, and
    skipped = proposed - inserted, by key, each with its reason;
  - rows past N go to public.load_overflow (kb/migrations/2026-12-01_s761_load_overflow.sql), flagged with the load's
    name, version and reason, never to the live table: the BEFORE trigger counts the rows that would insert and
    returns NULL for each one past N after copying it there. A literal VALUES file that lists more than N rows is a
    wrong header, caught before merge (static_overflow(), run by tests/supabase_migrate_test.py on every committed
    migration);
  - at the nets, a `max` table must show no update or delete, at most N inserts, and as many inserts as the runner's
    own trigger saw; load_overflow may hold exactly the rows diverted. The report (loaded, skipped, overflow) is the
    transaction's last result, and the receipt carries it whole.
Every other declared table keeps its exact count and rolls back on any mismatch.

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
        if (len(parts) not in (2, 3) or not parts[1].isdigit() or not _table(parts[0])
                or (len(parts) == 3 and parts[2] != "max")):
            return {}, set(), ("a declared-rows line reads `-- declared-rows: <schema.table> <N>`, or `<schema.table> "
                               "<N> max` for an add-only load, one per table written; got %r" % line[:80])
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


def _code(sql: str, dollar: str = " x ") -> str:
    """The file with comments, quoted strings, quoted identifiers and dollar-quoted bodies blanked, so a statement's
    first word can be read without parsing SQL. `dollar` is what a dollar-quoted body becomes (insert_only() marks
    them, since a body hides its statements from the scan)."""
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
            out.append(dollar)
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


MAX_FORBIDDEN = re.compile(r"\b(update|delete|merge|truncate|drop|alter|call)\b")
MAX_STMT_FORBIDDEN = re.compile(r"^(do|create\s+(or\s+replace\s+)?(function|procedure|trigger|rule))\b")
INSERT_INTO = re.compile(r"\binsert\s+into\s+([a-z_][a-z0-9_]*(?:\s*\.\s*[a-z_][a-z0-9_]*)?)")
CONFLICT = re.compile(r"\bon\s+conflict\b")
CONFLICT_NOTHING = re.compile(r"\bon\s+conflict\s*\(\s*([a-z_][a-z0-9_]*(?:\s*,\s*[a-z_][a-z0-9_]*)*)\s*\)\s*"
                              r"do\s+nothing\b")


def max_tables(sql: str) -> set:
    """The tables a `-- declared-rows: <schema.table> <N> max` line names (an add-only load's ceiling)."""
    out = set()
    for line in DECLARED.findall(sql or ""):
        parts = line.split()
        if len(parts) == 3 and parts[2] == "max" and _table(parts[0]):
            out.add(_table(parts[0]))
    return out


def _inserts(code: str):
    """(statement, target table, the text after the target) for each INSERT INTO a plainly named table."""
    for stmt in code.split(";"):
        for m in INSERT_INTO.finditer(stmt):
            yield stmt, _table(re.sub(r"\s+", "", m.group(1))), stmt[m.end():]


def insert_only(sql: str, maxes: set) -> tuple[dict, str | None]:
    """({(schema, table): (key columns)}, why a `max` file may not run). A `max` declaration is for an add-only load
    (Sam, 2026-12-01): the file may only insert, each INSERT into a `max` table ends `on conflict (<columns>) do
    nothing`, and those columns are the key the receipt names a skipped row by. Read statically with comments, strings
    and quoted identifiers blanked; a dollar-quoted body (a DO block, a function) is refused because it hides its
    statements. Anything the scan cannot read refuses, never guesses."""
    if not maxes:
        return {}, None
    code = _code(sql or "", dollar=" $body$ ").lower()
    if "$body$" in code:
        return {}, "a `max` file is add-only and may not carry a dollar-quoted body (a DO block or a function)"
    for stmt in code.split(";"):
        m = MAX_STMT_FORBIDDEN.match(stmt.strip())
        if m:
            return {}, "a `max` file is add-only and may not carry `%s`" % " ".join(m.group(1).split()).upper()
    m = MAX_FORBIDDEN.search(code)
    if m:
        what = "ON CONFLICT DO UPDATE" if re.search(r"\bdo\s+update\b", code) else m.group(1).upper()
        return {}, ("a `max` file is add-only: it carries %s, so it declares an exact count "
                    "(`-- declared-rows: <schema.table> <N>`)" % what)
    keys = {}
    for stmt, table, _rest in _inserts(code):
        if table not in maxes:
            continue
        c = CONFLICT_NOTHING.search(stmt)
        if len(CONFLICT.findall(stmt)) != 1 or not c:
            return {}, ("an INSERT into %s.%s, declared `max`, must end `on conflict (<key columns>) do nothing`; "
                        "the runner names each skipped row by those columns" % table)
        cols = tuple(x.strip() for x in c.group(1).split(","))
        if keys.setdefault(table, cols) != cols:
            return {}, "the INSERTs into %s.%s name different conflict keys" % table
    for table in sorted(maxes - set(keys)):
        return {}, ("%s.%s is declared `max` and the file has no INSERT INTO it with a conflict target the runner "
                    "can read (a quoted name, a function or dynamic SQL)" % table)
    return keys, None


def _values_rows(rest: str) -> int | None:
    """The rows a literal `[(<columns>)] values (...), (...)` lists, or None when the INSERT is not literal."""
    i, n = 0, len(rest)

    def group(i):
        depth = 0
        while i < n:
            depth += {"(": 1, ")": -1}.get(rest[i], 0)
            i += 1
            if depth == 0:
                return i
        return None
    rest = rest.lstrip()
    n = len(rest)
    if rest.startswith("("):
        i = group(0)
        if i is None:
            return None
    tail = rest[i:].lstrip()
    if re.match(r"default\s+values\b", tail):
        return 1
    m = re.match(r"values\b", tail)
    if not m:
        return None
    rest, n, i, count = tail, len(tail), m.end(), 0
    while True:
        while i < n and rest[i].isspace():
            i += 1
        if i >= n or rest[i] != "(":
            return count or None
        i = group(i)
        if i is None:
            return None
        count += 1
        while i < n and rest[i].isspace():
            i += 1
        if i < n and rest[i] == ",":
            i += 1
            continue
        return count


def literal_rows(sql: str, table: tuple) -> int | None:
    """The rows the file's literal VALUES lists insert into table in all, or None when any INSERT into it is not a
    literal VALUES list (an INSERT ... SELECT, whose count only the database knows)."""
    total, seen = 0, False
    for _stmt, t, rest in _inserts(_code(sql or "").lower()):
        if t != table:
            continue
        k = _values_rows(rest)
        if k is None:
            return None
        total, seen = total + k, True
    return total if seen else None


def static_overflow(sql: str) -> list:
    """Why a `max` file's header is wrong before it merges: a literal VALUES file listing more rows than its declared
    max (Sam, 2026-12-01: rows past the max never touch the live table; from a literal file they are a wrong header,
    caught at review). An INSERT ... SELECT is counted at the apply instead."""
    rows, _rw, why = declarations(sql)
    if why:
        return [why]
    out = []
    for t in sorted(max_tables(sql)):
        k = literal_rows(sql, t)
        if k is not None and k > rows[t]:
            out.append("%s.%s lists %d rows in VALUES and declares at most %d: fix the header" % (t + (k, rows[t])))
    return out


def count_lint(sql: str) -> list:
    """Why a migration's declared counts are wrong before it merges (tests/migration_declared_rows_test.py, a lints
    step; COBIx's consolidated list, PR 18). Literal VALUES rows are counted per table on _code()'s blanking:
      - a `max` table: the file must read as add-only (insert_only()); a literal count above the max fails
        (static_overflow()); an INSERT ... SELECT into it is computed and must name its dry-run receipt
        (`-- requires-check-receipt:`, which the runner enforces at the apply);
      - an exact table, in a file that only inserts: a literal count that differs from N fails (fewer than N when the
        INSERT skips conflicts), and a computed INSERT ... SELECT fails, since a computed load declares `max`.
    A file that also updates, deletes or runs a body is counted by the database at the apply, not here."""
    rows, _rw, why = declarations(sql)
    if why:
        return [why]
    maxes = max_tables(sql)
    out = list(static_overflow(sql))
    # A table the file creates has no rows to back up, and the nets do not count it, so a declared count on it fails
    # at the apply (the backup's `like` finds no table). Say so at review (COBIx on #4061): fill it in a second file.
    made = {(m.group(1) or "public", m.group(2))
            for m in re.finditer(r"\bcreate\s+table\s+(?:if\s+not\s+exists\s+)?(?:\"?(\w+)\"?\.)?\"?(\w+)\"?",
                                 _code(sql or "").lower())}
    for t in sorted(rows):
        if tuple(t) in made:
            out.append("%s.%s is created by this file: a declared count on it fails at the apply; create it here and "
                       "fill it in a second file" % tuple(t))
    if maxes:
        why = insert_only(sql, maxes)[1]
        if why:
            out.append(why)
    code = _code(sql or "", dollar=" $body$ ").lower()
    only_inserts = "$body$" not in code and not MAX_FORBIDDEN.search(code) and not any(
        MAX_STMT_FORBIDDEN.match(st.strip()) for st in code.split(";"))
    for t in sorted(rows):
        ins = [(stmt, rest) for stmt, tt, rest in _inserts(code) if tt == t]
        if not ins:
            continue
        computed = any(_values_rows(rest) is None for _stmt, rest in ins)
        if t in maxes:
            if computed and not RECEIPT_LINE.search(sql or ""):
                out.append("%s.%s is loaded by INSERT ... SELECT: a computed load names its dry-run receipt "
                           "(`-- requires-check-receipt: <path>`)" % t)
            continue
        if not only_inserts:
            continue
        if computed:
            out.append("%s.%s is loaded by INSERT ... SELECT under an exact count: a computed load declares `max` "
                       "(`-- declared-rows: %s.%s <N> max`) and names its dry-run receipt" % (t + t))
            continue
        k = literal_rows(sql, t)
        skips = any(CONFLICT.search(stmt) for stmt, _rest in ins)
        if (k < rows[t]) if skips else (k != rows[t]):
            out.append("%s.%s lists %d rows in VALUES and declares exactly %d: fix the header%s"
                       % (t + (k, rows[t], ", or declare `max` for an add-only load" if skips else "")))
    return out


def backup_name(schema: str, table: str, version: str) -> tuple[str, str]:
    suffix = "_backup_m" + version
    return schema, table[:63 - len(suffix)] + suffix


def _q(schema: str, table: str) -> str:
    return '"%s"."%s"' % (schema, table)


def _lit(s: str) -> str:
    return "'" + s.replace("'", "''") + "'"


LOAD_FN = """create function %(fn)s() returns trigger language plpgsql as $mig_load$
declare v_k jsonb; v_existed boolean; v_n bigint; v_w bigint; v_id bigint;
begin
  -- tg_argv: the declared table's label, its key columns, its quoted name, the load's name, its version, its file.
  select jsonb_object_agg(c, to_jsonb(new) -> c) into v_k from unnest(tg_argv[1]::text[]) c;
  if tg_when = 'AFTER' then
    insert into _mig_load (tbl, key, kind) values (tg_argv[0], v_k, 'inserted');
    return null;
  end if;
  execute format('select exists (select 1 from %%s x where (%%s) = (%%s))', tg_argv[2],
                 (select string_agg(format('x.%%I', c), ', ') from unnest(tg_argv[1]::text[]) c),
                 (select string_agg(format('($1).%%I', c), ', ') from unnest(tg_argv[1]::text[]) c))
    into v_existed using new;
  if v_existed then
    insert into _mig_load (tbl, key, kind, reason) values (tg_argv[0], v_k, 'proposed', 'key already present');
    return new;
  end if;
  update _mig_cap set n = n + 1 where tbl = tg_argv[0] returning _mig_cap.n, _mig_cap.want into v_n, v_w;
  if v_n > v_w then
    if to_regclass('public.load_overflow') is null then
      raise exception 'supabase-migrate: %% has rows past its declared max of %% and public.load_overflow does not exist: apply kb/migrations/2026-12-01_s761_load_overflow.sql first', tg_argv[0], v_w;
    end if;
    insert into public.load_overflow (load_name, load_version, file, target_table, key, row, reason)
      values (tg_argv[3], tg_argv[4], tg_argv[5], tg_argv[0], v_k, to_jsonb(new), 'over_declared_max')
      returning id into v_id;
    insert into _mig_load (tbl, key, kind, reason, overflow_id)
      values (tg_argv[0], v_k, 'overflow', 'over_declared_max', v_id);
    return null;
  end if;
  insert into _mig_load (tbl, key, kind) values (tg_argv[0], v_k, 'proposed');
  return new;
end $mig_load$;"""

# A temp table lasts for the session, and the report is read after commit, so the next load on a pooled connection
# would find it (COBIx on #4061): drop it first, inside the transaction.
REPORT = """drop table if exists pg_temp._mig_report;
create temp table _mig_report as
with p as (select tbl, key, reason, seq, row_number() over (partition by tbl, key order by seq) rn
           from _mig_load where kind = 'proposed'),
     i as (select tbl, key, row_number() over (partition by tbl, key order by seq) rn
           from _mig_load where kind = 'inserted')
select jsonb_build_object(
  'max', (select jsonb_object_agg(tbl, want) from _mig_cap),
  'loaded', (select jsonb_object_agg(c.tbl, (select count(*) from _mig_load l where l.tbl = c.tbl and l.kind = 'inserted'))
             from _mig_cap c),
  'skipped', coalesce((select jsonb_agg(jsonb_build_object('table', p.tbl, 'key', p.key, 'reason',
                        coalesce(p.reason, 'not inserted: a row with this key was written while the load ran')) order by p.seq)
                       from p left join i on i.tbl = p.tbl and i.key = p.key and i.rn = p.rn where i.tbl is null), '[]'),
  'inserted', coalesce((select jsonb_agg(jsonb_build_object('table', tbl, 'key', key) order by seq)
                        from _mig_load where kind = 'inserted'), '[]'),
  'overflow', coalesce((select jsonb_agg(jsonb_build_object('table', tbl, 'key', key, 'load_overflow_id', overflow_id,
                        'reason', reason) order by seq) from _mig_load where kind = 'overflow'), '[]')) as migrate_report;"""


def wrap(sql: str, rows: dict, rewrites: set, version: str, keys: dict | None = None, load: str = "",
         file: str = "") -> str:
    """The file between the nets, as one transaction (see THE SAFETY NETS above). Every name here comes from the
    header's checked `<schema.table>` form, never from the file's SQL. keys, from insert_only(), names the tables
    declared `max` and their conflict columns; with none, the wrap is the exact-count one."""
    keys = keys or {}
    fn = "public._migrate_backup_row_m" + version
    lfn = "public._migrate_load_row_m" + version
    vals = ", ".join("(%s, %s, %d, %s, %s, %s)" % (_lit(s), _lit(t), n, _lit(backup_name(s, t, version)[0]),
                                                  _lit(backup_name(s, t, version)[1]), "true" if (s, t) in keys else "false")
                     for (s, t), n in sorted(rows.items()))
    declared = ("(values %s) d(sch, tbl, want, bsch, btbl, ismax)" % vals if vals else
                "(select null::text sch, null::text tbl, null::bigint want, null::text bsch, null::text btbl, "
                "null::boolean ismax where false) d")
    rw = ", ".join("(%s, %s)" % (_lit(s), _lit(t)) for s, t in sorted(rewrites)) or "(null::text, null::text)"
    pre = ["begin;",
           "create temp table _mig_before on commit drop as select c.oid as relid, c.relfilenode, n.nspname, c.relname "
           "from pg_class c join pg_namespace n on n.oid = c.relnamespace where c.relkind in ('r', 'p') "
           "and n.nspname not in ('pg_catalog', 'information_schema') and n.nspname !~ '^pg_(toast|temp)';",
           "create function %s() returns trigger language plpgsql as $mig_fn$ begin "
           "execute format('insert into %%s select ($1).*, $2, now()', tg_argv[0]) using old, tg_op; "
           "if tg_op = 'DELETE' then return old; end if; return new; end $mig_fn$;" % fn]
    post = []
    if keys:
        pre += ["create temp table _mig_load (seq bigserial, tbl text, key jsonb, kind text, reason text, "
                "overflow_id bigint) on commit drop;",
                "create temp table _mig_cap (tbl text primary key, want bigint, n bigint) on commit drop;",
                "insert into _mig_cap values %s;" % ", ".join("(%s, %d, 0)" % (_lit("%s.%s" % k), rows[k])
                                                            for k in sorted(keys)),
                LOAD_FN % {"fn": lfn}]
        for (s, t), cols in sorted(keys.items()):
            args = ", ".join(_lit(a) for a in ("%s.%s" % (s, t), "{%s}" % ",".join(cols), _q(s, t), load, version,
                                                file))
            pre += ["create trigger zzz_migrate_cap_m%s before insert on %s for each row execute function %s(%s);"
                    % (version, _q(s, t), lfn, args),
                    "create trigger zzz_migrate_seen_m%s after insert on %s for each row execute function %s(%s);"
                    % (version, _q(s, t), lfn, args)]
            post += ["drop trigger zzz_migrate_cap_m%s on %s;" % (version, _q(s, t)),
                     "drop trigger zzz_migrate_seen_m%s on %s;" % (version, _q(s, t))]
        post.append("drop function %s();" % lfn)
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
declare bad text := ''; r record; nb bigint; ni bigint; nu bigint; nm bigint;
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
    select d.sch, d.tbl, d.want, d.bsch, d.btbl, d.ismax, x.relid from %(declared)s,
           lateral (select format('%%I.%%I', d.sch, d.tbl)::regclass::oid as relid
                    union select pt.relid from pg_partition_tree(format('%%I.%%I', d.sch, d.tbl)::regclass) pt) x;
  for r in select d.sch, d.tbl, d.want, d.bsch, d.btbl, d.ismax, coalesce(sum(t.n), 0) as got,
                  coalesce(sum(t.changed), 0) as changed
           from (select distinct sch, tbl, want, bsch, btbl, ismax from _mig_tree) d
           left join _mig_tree x on x.sch = d.sch and x.tbl = d.tbl left join _mig_touched t on t.relid = x.relid
           group by d.sch, d.tbl, d.want, d.bsch, d.btbl, d.ismax loop
    if r.ismax then
      if r.got > r.want then
        bad := bad || format('%%I.%%I touched %%s rows, declared at most %%s; ', r.sch, r.tbl, r.got, r.want);
      end if;
      if r.changed > 0 then
        bad := bad || format('%%I.%%I is declared max (add-only) and had %%s rows updated or deleted; ', r.sch, r.tbl, r.changed);
      end if;
      execute 'select count(*) from _mig_load where tbl = $1 and kind = $2' into ni using r.sch || '.' || r.tbl, 'inserted';
      if ni <> r.got then
        bad := bad || format('%%I.%%I: the runner saw %%s of %%s inserted rows; ', r.sch, r.tbl, ni, r.got);
      end if;
    elsif r.got <> r.want then
      bad := bad || format('%%I.%%I touched %%s rows, declared %%s; ', r.sch, r.tbl, r.got, r.want);
    end if;
    execute format('select count(*) from %%I.%%I', r.bsch, r.btbl) into nb;
    if nb < r.changed then
      bad := bad || format('%%I.%%I backed up %%s of %%s updated or deleted rows; ', r.sch, r.tbl, nb, r.changed);
    end if;
    -- An UPDATE that wrote every old row back changed nothing, though n_tup_upd counts it (COBIx on #4092, S765's
    -- ASL save): fail when the file updated rows and every backed-up UPDATE row still stands, unchanged, in the table.
    execute format('select count(*) from %%I.%%I where _op = $1', r.bsch, r.btbl) into nu using 'UPDATE';
    if nu > 0 then
      execute format('select count(*) from (select to_jsonb(b) - %%L - %%L as j from %%I.%%I b where b._op = $1) b '
                     'where not exists (select 1 from %%I.%%I l where to_jsonb(l) = b.j)', '_op', '_at',
                     r.bsch, r.btbl, r.sch, r.tbl) into nm using 'UPDATE';
      if nm = 0 then
        bad := bad || format('%%I.%%I updated %%s rows and none changed (each old row was written back); ', r.sch, r.tbl, nu);
      end if;
    end if;
    if nb = 0 then execute format('drop table %%I.%%I', r.bsch, r.btbl); end if;
  end loop;
  for r in select t.nspname, t.relname, t.n from _mig_touched t where t.n <> 0 and t.relid not in (select relid from _mig_tree)
           %(overflow)s loop
    bad := bad || format('%%I.%%I touched %%s rows, declared none; ', r.nspname, r.relname, r.n);
  end loop;
  if bad <> '' then
    raise exception 'supabase-migrate safety nets, rolled back: %%', bad;
  end if;
end $mig_check$;""" % {"rw": rw, "declared": declared, "overflow": (
        "and not coalesce(t.relid = to_regclass('public.load_overflow') and t.n = (select count(*) from _mig_load "
        "where kind = 'overflow'), false)" if keys else "")}
    if keys:
        # The report is the transaction's last result: a temp table without ON COMMIT DROP outlives the commit for
        # the one select after it, which the Management API returns as its response.
        return ("\n".join(pre) + "\n-- the file\n" + sql.rstrip().rstrip(";") + ";\n-- the nets\n" + "\n".join(post)
                + "\n" + check + "\n" + REPORT + "\ncommit;\nselect migrate_report from _mig_report;\n")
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


def load_report(body: str) -> dict:
    """The add-only load's report (loaded, skipped, overflow) from the response: the transaction's last result, one
    row with one column, migrate_report. Kept whole, never cut to the response's 4000 characters."""
    try:
        res = json.loads(body)
        rows = res if isinstance(res, list) else [res]
        for row in reversed(rows):
            if isinstance(row, dict) and isinstance(row.get("migrate_report"), dict):
                return row["migrate_report"]
    except ValueError:
        pass
    return {"unread": "the response carried no migrate_report row; the load committed, and its skipped and overflow "
                      "rows are not listed here: read public.load_overflow for this load's version"}


def receipt_name(name: str, run, version: str, attempt=None) -> str:
    """The receipt's file name. A run started again keeps its run id, and GitHub gives it the next attempt number: the
    first attempt's file may be on main already, so a later attempt adds `_a<attempt>` and never meets it."""
    n = int(attempt) if str(attempt or "").isdigit() else 1
    return "migration_%s_%s%s.json" % (name, run or version, "_a%d" % n if run and n > 1 else "")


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
    keys, why_max = insert_only(sql, max_tables(sql)) if not why else ({}, None)
    why = why or why_max
    if why:
        print("refused: " + why)
        return 2
    version = time.strftime("%Y%m%d%H%M%S", time.gmtime())
    receipt = {"what": "supabase-migrate: one committed SQL file applied through the Management API",
               "file": t["file"], "name": t["name"], "version": version,
               "sha256": hashlib.sha256(sql.encode()).hexdigest(), "run": os.environ.get("GITHUB_RUN_ID"),
               "attempt": os.environ.get("GITHUB_RUN_ATTEMPT"),
               "project": t.get("project", "work-plan"), "project_ref": project_ref(t),
               "nets": {"one_transaction": True,
                        "declared_rows": {"%s.%s" % k: v for k, v in sorted(rows.items())},
                        "rewrites": sorted("%s.%s" % k for k in rewrites),
                        "backup_tables": {"%s.%s" % k: "%s.%s" % backup_name(k[0], k[1], version) for k in sorted(rows)},
                        "note": "a backup table with no rows is dropped; one that holds rows is the undo's source"}}
    if keys:
        receipt["nets"]["declared_max"] = {
            "%s.%s" % k: {"max": rows[k], "key": list(c), "literal_rows": literal_rows(sql, k)}
            for k, c in sorted(keys.items())}
        receipt["nets"]["max_note"] = ("add-only: any count from 0 to the max loads; each skipped row is named with "
                                       "its reason under load.skipped; rows past the max went to public.load_overflow, "
                                       "never the live table, and are named under load.overflow")
    if a.dry:
        for k in sorted(rows):
            print("declared: %s.%s %s" % (k + ("max %d" % rows[k] if k in keys else "exactly %d" % rows[k],)))
        print(json.dumps(receipt, indent=1))
        if a.print_sql:
            print(wrap(sql, rows, rewrites, version, keys, t["name"], t["file"]))
        return 0
    token = os.environ.get("SUPABASE_ACCESS_TOKEN", "")
    if not token.startswith("sbp_"):
        print("refused: SUPABASE_ACCESS_TOKEN is not a personal access token (sbp_)")
        return 2
    ref = project_ref(t)
    status, body = post(wrap(sql, rows, rewrites, version, keys, t["name"], t["file"]), token, ref)
    receipt.update(status=status, response=body[:4000])
    if keys and status < 300:
        receipt["load"] = load_report(body)
    if status < 300:
        lstatus, lbody = post(ledger_sql(version, t["name"], sql), token, ref)
        receipt.update(ledger_status=lstatus, ledger_response=lbody[:1000])
    os.makedirs(RECEIPTS, exist_ok=True)
    path = os.path.join(RECEIPTS, receipt_name(t["name"], receipt["run"], version, receipt["attempt"]))
    json.dump(receipt, open(path, "w"), indent=1)
    print(json.dumps({k: v for k, v in receipt.items() if k != "response"}, indent=1))
    print(body[:2000])
    return 0 if status < 300 else 1


if __name__ == "__main__":
    sys.exit(main())
