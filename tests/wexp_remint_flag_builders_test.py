#!/usr/bin/env python3
"""kb/_wexp_remint.py names the four era-keyed flag builders in its post-apply "Next:" message (S785).

WHAT THIS GUARDS: COBIx's block on #4404 (S784) was an apply PR that left the four era-keyed flag files to the daily
build. The playbook (docs/coursecontrolnumber_remint.md) says to rerun them in the apply PR; the script's own message
is what the applying session reads, so it must name every one, and each named builder must exist.
Run from repo root: python3 tests/wexp_remint_flag_builders_test.py
"""
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, os.path.join(ROOT, "kb"))
import _wexp_remint as W  # noqa: E402

fails = []
expected = {"kb/_build_not_applicable.py", "kb/_build_inactive_cards.py", "kb/_build_retired_cards.py",
            "kb/_build_noncredit_mirror_pairs.py"}
if set(W.FLAG_BUILDERS) != expected:
    fails.append(f"FLAG_BUILDERS is {sorted(W.FLAG_BUILDERS)}, expected {sorted(expected)}")
for b in W.FLAG_BUILDERS:
    if not os.path.exists(os.path.join(ROOT, b)):
        fails.append(f"{b} does not exist")
src = open(os.path.join(ROOT, "kb", "_wexp_remint.py")).read()
msg = src[src.index('print(f"APPLIED'):]
if "FLAG_BUILDERS" not in msg[:600]:
    fails.append("the APPLIED Next: message does not name FLAG_BUILDERS")
for f in fails:
    print("FAIL", f)
print("PASS" if not fails else f"{len(fails)} failure(s)")
sys.exit(1 if fails else 0)
