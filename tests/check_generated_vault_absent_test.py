#!/usr/bin/env python3
"""check_generated.sh's open-asks coverage line when the vault is not beside the tracker (S761, 2026-12-01).

#4050, the first PR CI ran through the fast job, failed its data checks on one line: "open-asks sheet coverage
NOT RUN", because a GitHub runner holds only the tracker. The full set never ran check_generated.sh, so nothing had
met it. The fast job now sets CPL_VAULT_CHECKED_ELSEWHERE=1 (the vault's own CI runs that check), and only that
setting turns the line into a notice: a session with no vault, and no setting, still fails.

Failure modes guarded:
1. The fast job fails every PR again: its data-check step stops setting the variable.
2. The escape widens: a missing vault passes without the variable, or the variable passes a vault that IS present
   (it must still run the check then).

Run from repo root: python3 tests/check_generated_vault_absent_test.py
"""
import os
import re
import subprocess
import sys
import tempfile

import yaml

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
results = []


def check(name, ok, detail=None):
    results.append((name, bool(ok), detail))


sh = open(os.path.join(ROOT, "scripts/check_generated.sh")).read()
m = re.search(r'\nSHEETS=""\n.*?\nfi\n', sh, re.S)
check("the vault block is found in check_generated.sh", m is not None)
block = m.group(0) if m else ""


def run_block(env_extra, vault):
    """Run the vault block alone from a scratch tracker dir; return (fail, stdout)."""
    with tempfile.TemporaryDirectory() as d:
        tracker = os.path.join(d, "tracker")
        os.makedirs(tracker)
        if vault:
            ds = os.path.join(d, "CPLBrain", "decision-sheets")
            os.makedirs(ds)
            with open(os.path.join(ds, "_build_open_asks_decision_sheet.py"), "w") as f:
                f.write("import sys; sys.exit(0)\n")
        script = ('fail=0\nrun() { printf "%%-46s " "$1"; if eval "$2" >/dev/null 2>&1; then echo ok; '
                  'else echo STALE; fail=1; fi; }\n%s\necho "fail=$fail"\n') % block
        env = {k: v for k, v in os.environ.items() if k not in ("CPL_VAULT_ROOT", "CPL_VAULT_CHECKED_ELSEWHERE")}
        env.update(env_extra)
        out = subprocess.run(["bash", "-c", script], cwd=tracker, env=env, capture_output=True, text=True).stdout
        return ("fail=1" in out), out


fail, out = run_block({}, vault=False)
check("no vault and no setting: the line reads NOT RUN and fails", fail and "NOT RUN" in out, out)
fail, out = run_block({"CPL_VAULT_CHECKED_ELSEWHERE": "1"}, vault=False)
check("no vault, CPL_VAULT_CHECKED_ELSEWHERE=1: a notice, and it passes", not fail and "notice only" in out, out)
fail, out = run_block({"CPL_VAULT_CHECKED_ELSEWHERE": "yes"}, vault=False)
check("only the value 1 opens the notice", fail, out)
fail, out = run_block({"CPL_VAULT_CHECKED_ELSEWHERE": "1"}, vault=True)
check("with the vault beside it, the setting still runs the check", not fail and re.search(r"coverage\s+ok", out), out)

wf = yaml.safe_load(open(os.path.join(ROOT, ".github/workflows/js-tests.yml")))
fast = (wf.get("jobs") or {}).get("fast") or {}
steps = [s for s in fast.get("steps") or [] if "scripts/check_generated.sh" in str(s.get("run", ""))]
check("the fast job runs check_generated.sh once", len(steps) == 1, len(steps))
check("the fast job's data-check step sets CPL_VAULT_CHECKED_ELSEWHERE=1",
      steps and str((steps[0].get("env") or {}).get("CPL_VAULT_CHECKED_ELSEWHERE")) == "1", steps)
pip = [i for i, s in enumerate(fast.get("steps") or []) if "pip install" in str(s.get("run", "")) and "openpyxl" in str(s.get("run", ""))]
dc = [i for i, s in enumerate(fast.get("steps") or []) if "scripts/check_generated.sh" in str(s.get("run", ""))]
check("the fast job installs openpyxl before the data checks", pip and dc and pip[0] < dc[0], (pip, dc))

failed = [r for r in results if not r[1]]
for name, ok, detail in results:
    print(("  ok   " if ok else "  FAIL ") + name + ("" if ok or detail is None else "  -> %s" % (str(detail)[:400],)))
print("check_generated_vault_absent_test.py: %d/%d checks passed" % (len(results) - len(failed), len(results)))
sys.exit(1 if failed else 0)
