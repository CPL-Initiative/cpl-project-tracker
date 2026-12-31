#!/usr/bin/env python3
"""Run the fast set's selected Python tests: serial writers first, then four at a time.

The fast job used to run every selected Python test one after another. The jsdom tests beside them already
run four at once. This runner keeps the same selection (the `py` list in the JSON scripts/ci_fast_select.py
prints) and the same pass/fail rule (any red test fails the job). Tests named in the serial list run alone
first, because they write inside the working tree or move the git index. The rest run in a process pool.
After the parallel batch the working tree and index must match the snapshot taken just before it; a change
means a writer ran in parallel, and the job fails with the list to add it to.

Usage:
  python3 scripts/ci_fast_py.py FAST.json [--root DIR] [--serial-list PATH] [--workers N]
"""
from __future__ import annotations

import argparse
import json
import os
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor, as_completed

DEFAULT_SERIAL = os.path.join("scripts", "ci_fast_py_serial.txt")
DEFAULT_WORKERS = 4
GUARD_MSG = (
    "the working tree or git index changed during the parallel Python tests. "
    "Add the offending test to scripts/ci_fast_py_serial.txt so it runs alone first."
)


def load_serial(path: str) -> list[str]:
    """Paths from the serial list, comments and blanks dropped, order kept, duplicates dropped."""
    out, seen = [], set()
    with open(path, encoding="utf-8") as fh:
        for raw in fh:
            line = raw.split("#", 1)[0].strip()
            if not line or line in seen:
                continue
            seen.add(line)
            out.append(line)
    return out


def split(selected: list[str], serial: list[str]) -> tuple[list[str], list[str]]:
    """(serial tests that were selected, the rest), each in selection order. Unselected serial names are ignored."""
    want = set(serial)
    first = [t for t in selected if t in want]
    rest = [t for t in selected if t not in want]
    return first, rest


def porcelain(root: str) -> str:
    return subprocess.check_output(["git", "status", "--porcelain"], cwd=root, text=True)


def run_one(root: str, test: str) -> tuple[str, int, str]:
    proc = subprocess.run(
        [sys.executable, test], cwd=root, capture_output=True, text=True,
    )
    return test, proc.returncode, (proc.stdout or "") + (proc.stderr or "")


def report(test: str, rc: int, output: str) -> None:
    print("::group::%s" % test)
    if output:
        sys.stdout.write(output if output.endswith("\n") else output + "\n")
    if rc != 0:
        print("::error::%s failed" % test)
    print("::endgroup::")


def run_serial(root: str, tests: list[str]) -> list[str]:
    failed = []
    for test in tests:
        name, rc, output = run_one(root, test)
        report(name, rc, output)
        if rc != 0:
            failed.append(name)
    return failed


def run_parallel(root: str, tests: list[str], workers: int) -> list[str]:
    if not tests:
        return []
    workers = max(1, min(workers, len(tests)))
    results = {}
    with ThreadPoolExecutor(max_workers=workers) as pool:
        futs = {pool.submit(run_one, root, test): test for test in tests}
        for fut in as_completed(futs):
            name, rc, output = fut.result()
            results[name] = (rc, output)
    failed = []
    for test in tests:
        rc, output = results[test]
        report(test, rc, output)
        if rc != 0:
            failed.append(test)
    return failed


def main(argv=None) -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("fast_json", help="JSON from scripts/ci_fast_select.py")
    ap.add_argument("--root", default=".")
    ap.add_argument("--serial-list", default=None)
    ap.add_argument("--workers", type=int, default=DEFAULT_WORKERS)
    ap.add_argument("--split-only", action="store_true", help="print the serial/parallel split as JSON and exit")
    a = ap.parse_args(argv)
    root = os.path.abspath(a.root)
    serial_path = a.serial_list or os.path.join(root, DEFAULT_SERIAL)
    data = json.load(open(a.fast_json, encoding="utf-8"))
    selected = list(data.get("py") or [])
    serial_names = load_serial(serial_path)
    first, rest = split(selected, serial_names)
    if a.split_only:
        print(json.dumps({"serial": first, "parallel": rest, "workers": a.workers}))
        return 0
    print("%d serial, %d parallel, %d worker(s)" % (len(first), len(rest), a.workers))
    failed = run_serial(root, first)
    before = porcelain(root)
    failed.extend(run_parallel(root, rest, a.workers))
    after = porcelain(root)
    if after != before:
        print("::error::%s" % GUARD_MSG)
        print(after if after else "(clean)")
        return 1
    if failed:
        print("%d python test(s) failed: %s" % (len(failed), ", ".join(failed)))
        return 1
    print("%d python test(s) passed" % len(selected))
    return 0


if __name__ == "__main__":
    sys.exit(main())
