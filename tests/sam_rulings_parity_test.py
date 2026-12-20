#!/usr/bin/env python3
"""Unit tests for kb/_check_sam_rulings_parity.py.

CI has no Supabase credentials, so every classification case reads the
fixture rulings page and snapshot under tests/fixtures/sam_rulings_parity/.
A second group reads the live docs/reference/sam_rulings.md only to confirm
the CCSF HLTH 5000 slug spelling; it does not need the database.

Run: python3 tests/sam_rulings_parity_test.py
"""
import importlib.util
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SCRIPT = os.path.join(ROOT, "kb", "_check_sam_rulings_parity.py")
FIXTURE_DIR = os.path.join(ROOT, "tests", "fixtures", "sam_rulings_parity")
LIVE_RULINGS = os.path.join(ROOT, "docs", "reference", "sam_rulings.md")

spec = importlib.util.spec_from_file_location("_check_sam_rulings_parity", SCRIPT)
mod = importlib.util.module_from_spec(spec)
spec.loader.exec_module(mod)

results = []


def check(name, cond, detail=""):
    results.append((name, bool(cond)))
    print(("PASS " if cond else "FAIL ") + name + ("" if cond else "  " + str(detail)[:240]))


rulings = mod.parse_rulings(os.path.join(FIXTURE_DIR, "sam_rulings.md"))
memory = mod.load_rows(os.path.join(FIXTURE_DIR, "snapshot.json"))
report = mod.check_parity(rulings, memory)
counts = report["counts"]

check("parses six dated fixture rows", counts["dated_rows"] == 6, counts)
check("matched-by-slug finds the verification ruling", counts["matched_by_slug"] == 1, counts)
check(
    "matched-by-text-missing-slug finds the force-push row",
    counts["matched_by_text_missing_slug"] >= 1,
    report["matched_by_text_missing_slug"],
)
check(
    "missing slug reports the CCSF typo",
    any(i["slug"] == "r-ccsf-hlth-5000-only-sam-2026-12-02" for i in report["missing_slug"]),
    report["missing_slug"],
)
check(
    "drifted slug reports the superseded merge rule",
    any(i["slug"] == "r-old-merge-rule-sam" for i in report["drifted_slug"]),
    report["drifted_slug"],
)
check(
    "unbacked reports the xyzzy ruling",
    any("xyzzy" in i["words"] for i in report["unbacked"]),
    report["unbacked"],
)
check(
    "escaped pipes stay inside one cell",
    any("city_of_san_francisco|HLTH|5000" in r["words"] for r in rulings),
    [r["words"] for r in rulings],
)
check("checker source never writes sam_rulings.md", "open(" in open(SCRIPT, encoding="utf-8").read())
src = open(SCRIPT, encoding="utf-8").read()
check("checker has no write of the rulings page", "sam_rulings.md\", \"w\"" not in src and "DEFAULT_RULINGS, \"w\"" not in src)

# Live page: the slug typo this PR fixes.
live = open(LIVE_RULINGS, encoding="utf-8").read()
check(
    "live sam_rulings.md names the HLSN slug",
    "`r-ccsf-hlth-5000-only-hlsn-sam-2026-12-02`" in live,
)
check(
    "live sam_rulings.md no longer names the slug without hlsn",
    "`r-ccsf-hlth-5000-only-sam-2026-12-02`" not in live,
)

# Live lessons files: leftover archive stubs are gone.
for rel, archives in (
    (
        "docs/program_requirements_harvest_lessons.md",
        ["program_requirements_harvest_lessons_archive.md"],
    ),
    ("docs/commons_lessons.md", ["commons_lessons_archive.md", "commons_lessons_archive_2.md"]),
):
    body = open(os.path.join(ROOT, rel), encoding="utf-8").read()
    stub_heads = [
        line
        for line in body.splitlines()
        if line.startswith("## ")
        and ("moved to the archive" in line.lower() or "moved to archive" in line.lower() or line.endswith("(moved)"))
    ]
    check("%s has no leftover archive stub headings" % rel, stub_heads == [], stub_heads)
    for archive in archives:
        check("%s still links %s" % (rel, archive), archive in body)

failed = [n for n, ok in results if not ok]
print("%d/%d passed" % (len(results) - len(failed), len(results)))
sys.exit(1 if failed else 0)
