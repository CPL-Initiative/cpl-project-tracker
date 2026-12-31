#!/usr/bin/env python3
"""The fast set's test list for a pull request (S759, 2026-12-01).

The ask, in session 2026-12-01: "Every push runs a fast set: gate, the lints that match the changed paths, and the
suites that touch the changed files. The full 13-job set runs only in the merge queue. PRs that only add data,
receipts, or records under kb/ get just the fast set plus the data checks."

Reads changed paths (one per line) on stdin and prints JSON:
  {"mode": "fast" | "full", "why": str, "data_only": bool, "py": [tests/*.py], "js": [tests/*.test.js]}
"full" means the change reaches the test harness or CI itself, so only the whole set can answer for it.
A test is selected when it is one of the changed files, or its text names a changed file by repo path, by its
basename (a code file's, at least 8 characters), by its module name (kb/_x.py read as `_x`), or names a changed
data file's folder. The selection is the fast set; scripts/check_generated.sh runs beside it in the job as the
data checks (it covers CI's generator --check steps).

Usage: git diff --name-only BASE HEAD | python3 scripts/ci_fast_select.py [--root DIR] [--mode-only]
"""
from __future__ import annotations

import argparse
import json
import os
import re
import sys

# A change to any of these reaches every test, so the fast set cannot stand for the full one.
FULL_PATHS = ("tests/run.js", "tests/lib/", "package.json", "package-lock.json",
              "scripts/js_suite_gate.sh", "scripts/check_generated.sh", "scripts/ci_fast_select.py",
              # COBIx on #4043 (finding 3): every workflow, the merge and carry scripts, and every migration.
              ".github/", "scripts/pr_change_same.py", "scripts/cobix_merge.py")
# A migration's SQL (its forward, proof and rollback) runs the full set; a receipt JSON beside it is data.
FULL_SUFFIX_UNDER = (("kb/migrations/", ".sql"),)
# A changed file here that no test names by path is read indirectly (a builder's --check, a census), so only the
# full set answers for it (COBIx on #4043, finding 4: kb/status/collected_first_listed.json selected nothing, and
# commons_phase1_widget.test.js reads it through kb/_collected_first_listed.py --check).
INDIRECT = ("kb/status/", "kb/reference/")
DATA_SUFFIXES = (".json", ".jsonl", ".csv", ".tsv", ".sql", ".md", ".txt", ".gz", ".html", ".xml")
CODE_SUFFIXES = (".py", ".js", ".mjs", ".html", ".css", ".sh", ".yml", ".yaml", ".sql")
MIN_BASENAME = 8
# A change to any file directly under tests/ (added, edited or deleted) also runs the census of test files (S836n,
# 2026-12-18). #5049 added tests/victor_valley_numbered_outline_test.py with no pull-request step naming it; the fast
# set ran the new file alone and passed, the census failed on main's full run, and main was red for 3 hours 43 minutes
# (hunt-queue-new-test-file-passes-pr-test-then-reddens-main-s836n). #4925 failed the same way on Dec 17.
CENSUS = "tests/every_test_runs_test.py"
# Two checks read every file in the repository, so no changed file's name leads to them. The Pages list is one: a new
# file fails it until someone decides whether the file is public. #5714 added kb/cert_graduate_first.json with no line in
# .github/pages_allowlist.txt; its fast set passed and main went red for an hour (S880, 2026-12-29). It takes 5 seconds,
# so every pull request runs it. (The census of test files, above, is the other.)
ALWAYS = ("tests/pages_allowlist.test.js",)
SHARED_FOLDERS = {"kb/status", "kb/reference", "kb/receipts", "kb/migrations", "kb/receipts/index"}
# A data file a kb builder reads also selects the tests that name that builder (friction #5445: #5435 moved one record
# in kb/coci_articulations.json, the fast set skipped tests/ccr_cpl_payload_test.py, which imports _build_ccr_cpl and
# checks prototype/ccr_cpl.json is a fresh build of it, and main went red). One hop, builders only (kb/_build_*.py).
BUILDER_PREFIX = "_build_"
# A list that another script builds from a changed file: the tests that read the list run too. #5958 added a row to the
# seeds; its fast set skipped tests/commons_hunts.test.js, which reads the built list, and main went red (S881, 2026-12-31).
BUILT_FROM = {"kb/reference/area_hunt_seeds.json": "kb/status/collect_hunts.json"}


def is_data(path: str) -> bool:
    """Data, receipts and records under kb/ (no code), or docs-shaped files."""
    if path.startswith(("docs/", ".claude/")) or (path.endswith(".md") and "/" not in path):
        return True
    return path.startswith("kb/") and path.endswith(DATA_SUFFIXES) and not path.endswith((".py", ".js"))


def needles(path: str) -> list[str]:
    out = [path]
    base = os.path.basename(path)
    stem, ext = os.path.splitext(base)
    if ext in CODE_SUFFIXES and len(base) >= MIN_BASENAME:
        out.append(base)
    if ext == ".py" and path.startswith(("kb/", "scripts/")) and len(stem) >= 6:
        out.append(stem)                              # `import _course_outcomes_load` / `from _x import`
    if is_data(path) and path.startswith("kb/"):
        folder = os.path.dirname(path)
        # A record folder a reader globs (kb/course_outcomes/<host>/, kb/program_requirements_college/...), never
        # bare kb/ or a shared folder whose files are read one by one by name (measured 2026-12-01: kb/status/
        # alone reached 92 tests, kb/reference/ 63, kb/migrations/ 32 and kb/receipts/ 29).
        if folder.count("/") >= 1 and folder not in SHARED_FOLDERS:
            out.append(folder + "/")
            out.append(folder + '"')
    return out


def builders_reading(path: str, root: str) -> list[str]:
    """Module names of kb/_build_*.py files whose text names a changed kb data file by repo path."""
    if not (is_data(path) and path.startswith("kb/")):
        return []
    d = os.path.join(root, "kb")
    out = []
    for name in sorted(os.listdir(d)) if os.path.isdir(d) else []:
        if name.startswith(BUILDER_PREFIX) and name.endswith(".py"):
            try:
                text = open(os.path.join(d, name), encoding="utf-8", errors="replace").read()
            except OSError:
                continue
            if path in text:
                out.append(name[:-3])
    return out


def tests(root: str) -> dict[str, str]:
    out = {}
    tdir = os.path.join(root, "tests")
    for name in sorted(os.listdir(tdir)):
        p = os.path.join(tdir, name)
        if not os.path.isfile(p) or name.startswith(("_", ".")):
            continue
        if name.endswith((".test.js", "_test.py", "_sql_proof.py")):
            try:
                out["tests/" + name] = open(p, encoding="utf-8", errors="replace").read()
            except OSError:
                continue
    return out


def reaches_full(p: str) -> bool:
    return p.startswith(FULL_PATHS) or p in FULL_PATHS or any(p.startswith(d) and p.endswith(x) for d, x in FULL_SUFFIX_UNDER)


def mode(paths: list[str]) -> str:
    """fast or full, from the paths alone."""
    paths = [p.strip() for p in paths if p.strip()]
    return "full" if not paths or any(reaches_full(p) for p in paths) else "fast"


def select(paths: list[str], root: str = ".") -> dict:
    paths = [p.strip() for p in paths if p.strip()]
    if not paths:
        return {"mode": "full", "why": "the diff could not be measured", "data_only": False, "py": [], "js": []}
    hit = [p for p in paths if reaches_full(p)]
    if hit:
        return {"mode": "full", "why": "the change reaches the harness or CI: " + ", ".join(hit[:5]),
                "data_only": False, "py": [], "js": []}
    T = tests(root)
    chosen = set()
    for p in paths:
        if p in T:
            chosen.add(p)
            continue
        ns = needles(p) + builders_reading(p, root) + ([BUILT_FROM[p]] if p in BUILT_FROM else [])
        for name, text in T.items():
            if any(n in text for n in ns):
                chosen.add(name)
    if any(p.startswith("tests/") and p.count("/") == 1 for p in paths):
        chosen.add(CENSUS)
    chosen.update(ALWAYS)
    chosen = sorted(c for c in chosen if os.path.exists(os.path.join(root, c)))
    unread = [p for p in paths if p.startswith(INDIRECT) and not any(p in T[c] for c in chosen if c in T)]
    if unread:
        return {"mode": "full", "why": "no test names %s by path (it is read indirectly)" % ", ".join(unread[:3]),
                "data_only": False, "py": [], "js": []}
    return {"mode": "fast", "why": "%d changed file(s), %d test(s) touch them" % (len(paths), len(chosen)),
            "data_only": all(is_data(p) for p in paths),
            "py": [c for c in chosen if c.endswith(".py")], "js": [c for c in chosen if c.endswith(".test.js")]}


def main(argv=None) -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--root", default=".")
    ap.add_argument("--mode-only", action="store_true", help="print fast or full alone (the gate has no tests/)")
    a = ap.parse_args(argv)
    paths = sys.stdin.read().splitlines()
    if a.mode_only:
        # The gate's question; with tests/ beside it (the gate checks out main's), the indirect-read rule applies too.
        has_tests = os.path.isdir(os.path.join(a.root, "tests"))
        print(select(paths, a.root)["mode"] if has_tests and mode(paths) == "fast" else mode(paths))
        return 0
    print(json.dumps(select(paths, a.root)))
    return 0


if __name__ == "__main__":
    sys.exit(main())
