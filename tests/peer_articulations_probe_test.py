#!/usr/bin/env python3
"""The peer-articulations acceptance probe follows a curated rename (issue #4232).

The nightly credential catalog sync stopped for twelve nights because the probe pinned a title
that a rename of 2026-12-05 changed. The probe now asks the one title resolver.
"""
import json
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "kb"))
import _build_peer_articulations as B  # noqa: E402

n = ok = 0


def check(name, cond, detail=""):
    global n, ok
    n += 1
    ok += bool(cond)
    print(("  ok   " if cond else "  FAIL ") + name + ("" if cond else "  " + str(detail)))


sys.path.insert(0, os.path.join(ROOT, "kb"))
import credential_aliases  # noqa: E402

check("the probe reads the one resolver, never its own copy",
      "alias_map.json" not in open(os.path.join(ROOT, "kb", "_build_peer_articulations.py"), encoding="utf-8").read())
check("a title no rename names is kept", B.current_title("No such credential title") == "No such credential title")
check("the probe agrees with the one resolver",
      B.current_title(B.PROBE_TITLE) == credential_aliases.current_title(B.PROBE_TITLE, ROOT))
check("the pinned title was renamed, and the probe follows it", B.current_title(B.PROBE_TITLE) != B.PROBE_TITLE)

now = B.current_title(B.PROBE_TITLE)
rows, _ = B.build()
check("the probe's title, as named today, has rows in the build", any(r["unified_title"] == now for r in rows), now)

print("%d/%d checks passed" % (ok, n))
sys.exit(0 if ok == n else 1)
