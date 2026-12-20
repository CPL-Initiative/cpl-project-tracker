#!/usr/bin/env python3
"""Unit tests for kb/_build_cpl_memory_doc.py.

CI has no Supabase credentials, so every case reads the fixture snapshot
under tests/fixtures/cpl_memory_doc/. The live table is never opened.

Run: python3 tests/cpl_memory_doc_build_test.py
"""
import importlib.util
import json
import os
import subprocess
import sys
import tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SCRIPT = os.path.join(ROOT, "kb", "_build_cpl_memory_doc.py")
FIXTURE = os.path.join(ROOT, "tests", "fixtures", "cpl_memory_doc", "snapshot.json")

spec = importlib.util.spec_from_file_location("_build_cpl_memory_doc", SCRIPT)
mod = importlib.util.module_from_spec(spec)
spec.loader.exec_module(mod)

results = []


def check(name, cond, detail=""):
    results.append((name, bool(cond)))
    print(("PASS " if cond else "FAIL ") + name + ("" if cond else "  " + str(detail)[:240]))


rows = mod.load_rows(FIXTURE)
text = mod.render(rows, updated="2026-12-20")

check("loads five fixture rows", len(rows) == 5, len(rows))
check("default digest omits superseded rows", "d-old-naming" not in text)
check("keeps a proposed row, labeled", "`f-kpi-history-no-gaps`" in text and "| proposed |" in text)
check("keeps a verified procedure", "`pr-edit-generator-not-html`" in text)
check("escapes a pipe inside a summary", "Keep A \\| B as two labels" in text)
check("frontmatter names the generator", "kb/_build_cpl_memory_doc.py" in text)
check("groups procedures before facts", text.index("## Procedures") < text.index("## Facts"))
check("does not dump superseded heading content", "must not appear in the default digest" not in text)

with_super = mod.render(rows, include_superseded=True, updated="2026-12-20")
check("include-superseded keeps the retired row", "d-old-naming" in with_super)

# MCP envelope
envelope = {"result": "ok " + json.dumps(rows)}
with tempfile.NamedTemporaryFile("w", suffix=".json", delete=False) as fh:
    json.dump(envelope, fh)
    env_path = fh.name
try:
    check("accepts the MCP result envelope", len(mod.load_rows(env_path)) == 5)
finally:
    os.unlink(env_path)

with tempfile.TemporaryDirectory() as tmp:
    out = os.path.join(tmp, "cpl_memory.md")
    rc = subprocess.call(
        [sys.executable, SCRIPT, "--from-json", FIXTURE, "--out", out, "--updated", "2026-12-20"]
    )
    check("write mode exits 0", rc == 0, rc)
    written = open(out, encoding="utf-8").read()
    check("write mode matches render()", written == text)
    rc_ok = subprocess.call(
        [sys.executable, SCRIPT, "--from-json", FIXTURE, "--out", out, "--updated", "2026-12-20", "--check"]
    )
    check("--check passes on a matching file", rc_ok == 0, rc_ok)
    with open(out, "a", encoding="utf-8") as fh:
        fh.write("drift\n")
    rc_stale = subprocess.call(
        [sys.executable, SCRIPT, "--from-json", FIXTURE, "--out", out, "--updated", "2026-12-20", "--check"]
    )
    check("--check fails when the file drifted", rc_stale == 1, rc_stale)

failed = [n for n, ok in results if not ok]
print("%d/%d passed" % (len(results) - len(failed), len(results)))
sys.exit(1 if failed else 0)
