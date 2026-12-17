#!/usr/bin/env python3
"""No migration carries its own BEGIN, COMMIT or ROLLBACK (S819, COBIx on #4925: "fix it higher").

scripts/supabase_migrate.py runs a file inside one transaction of its own and refuses a file with transaction
control (transaction_control(): a COMMIT inside would end the transaction before the safety nets are read). The
refusal used to surface only at apply time, after the merge. This runs the runner's own check over every
kb/migrations/*.sql, so a pull request fails instead.

Three older files carry transaction control and are listed by name: each predates the check or was applied another
way, and none is to be applied through the runner again. A new file never joins the list; remove its BEGIN and COMMIT.

Run from repo root: python3 tests/migration_no_transaction_control_test.py
"""
import glob
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "scripts"))
import supabase_migrate as M  # noqa: E402

KNOWN = {
    "2026-11-05_security_step2_phrase_lockout_orphans_team_members.sql",
    "2026-11-05_security_step2_phrase_lockout_orphans_team_members_rollback.sql",
    "2026-11-12_chatbox_exhibits_refresh_rollback.sql",
}

failures, n = [], [0]


def check(cond, msg):
    n[0] += 1
    print(("  ok   " if cond else "  FAIL ") + msg)
    if not cond:
        failures.append(msg)


files = sorted(glob.glob(os.path.join(ROOT, "kb", "migrations", "*.sql")))
carry = {}
for f in files:
    why = M.transaction_control(open(f, encoding="utf-8").read())
    if why:
        carry[os.path.basename(f)] = why
new = sorted(set(carry) - KNOWN)
check(len(files) > 100, "the migrations are found (%d files)" % len(files))
check(not new, "no migration carries its own transaction control (the runner would refuse it)"
      + ("" if not new else ": " + "; ".join("%s: %s" % (b, carry[b]) for b in new)))
check(set(carry) >= KNOWN and len(KNOWN) <= 3,
      "the listed exceptions are the three older files and still carry it (drop a name here when its file is fixed)")
check(M.transaction_control("begin;\ncreate table t (a int);\ncommit;") is not None
      and M.transaction_control("create function f() returns int language sql as $$ select 1 $$;") is None
      and M.transaction_control("-- begin;\ncreate table t (a int);") is None,
      "the check itself: a BEGIN is refused, a function body and a comment are not")

if failures:
    print("FAIL: %d" % len(failures))
    sys.exit(1)
print("migration_no_transaction_control_test.py: %d/%d checks passed" % (n[0], n[0]))
