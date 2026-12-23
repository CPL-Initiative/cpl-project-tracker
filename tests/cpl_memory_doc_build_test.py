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
verified = {"pr-edit-generator-not-html", "p-never-force-push-main", "r-pipe-in-title"}
kept, left = mod.select(rows, verified | {"f-kpi-history-no-gaps", "d-old-naming", "d-contact-in-title", "d-on-the-rulings-page"},
                        {"d-on-the-rulings-page"})
text = mod.render(kept, updated="2026-12-20")

check("loads the fixture rows", len(rows) == 8, len(rows))
check("lists only verified decisions and pitfalls",
      sorted(r["slug"] for r in kept) == ["p-never-force-push-main", "r-pipe-in-title"], [r["slug"] for r in kept])
check("a proposed or superseded row is left out", left["not verified"] == 2 and "d-old-naming" not in text, left)
check("a slug no committed file names is left out", left["not public yet"] == 1 and "d-internal-only" not in text, left)
check("a ruling on the rulings page is left out", left["already on the rulings page"] == 1, left)
check("a title with an email address is left out", left["a contact detail in the title"] == 1 and "example.org" not in text, left)
check("shows no summary", "one cell break" not in text and "Pages serves from main" not in text)
check("escapes a pipe inside a title", "Keep A \\| B" in text)
british = mod.render([dict(kept[0], slug="d-the-colour-rule", title="The colour rule")], updated="2026-12-20")
check("a title prints in American spelling and its slug is untouched",
      "The color rule" in british and "`d-the-colour-rule`" in british, british[-300:])
check("frontmatter names the generator", "kb/_build_cpl_memory_doc.py" in text)

with tempfile.TemporaryDirectory() as tmp:
    subprocess.check_call(["git", "init", "-q"], cwd=tmp)
    os.makedirs(os.path.join(tmp, "docs", "memory"))
    for rel, body in (("a.md", "see `d-one-two`"), ("docs/memory/cpl_memory.md", "`d-only-in-the-digest`"),
                      ("b.json", '{"slug": "d-long-slug-with-tail"}'), ("c.txt", "d-in-a-text-file")):
        with open(os.path.join(tmp, rel), "w") as fh:
            fh.write(body)
    subprocess.check_call(["git", "add", "-A"], cwd=tmp)
    with open(os.path.join(tmp, "new.md"), "w") as fh:
        fh.write("`d-not-committed`")
    got = mod.public_slugs({"d-one-two", "d-only-in-the-digest", "d-in-a-text-file", "d-not-committed",
                            "d-long-slug", "d-long-slug-with-tail"}, tmp)
    check("public means a tracked file other than the digest", got == {"d-one-two", "d-long-slug-with-tail"}, got)

# MCP envelope
envelope = {"result": "ok " + json.dumps(rows)}
with tempfile.NamedTemporaryFile("w", suffix=".json", delete=False) as fh:
    json.dump(envelope, fh)
    env_path = fh.name
try:
    check("accepts the MCP result envelope", len(mod.load_rows(env_path)) == 8)
finally:
    os.unlink(env_path)

with tempfile.TemporaryDirectory() as tmp:
    out = os.path.join(tmp, "cpl_memory.md")
    rc = subprocess.call(
        [sys.executable, SCRIPT, "--from-json", FIXTURE, "--out", out, "--updated", "2026-12-20"]
    )
    check("write mode exits 0", rc == 0, rc)
    written = open(out, encoding="utf-8").read()
    check("write mode wrote the digest", written.startswith("---\ntitle: CPL unified memory"))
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
