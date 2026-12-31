#!/usr/bin/env python3
"""A rebuild of the Adult Ed page must leave caep_core.json and caep_details.json in step.

The nightly run (cer-procedures.yml) writes caep_core.json. tests/adult_ed_noncredit.test.js reads the committed
files, so a builder that writes a file the test would fail still looks green until that run lands on main.
This test copies the page into a scratch folder, runs kb/_build_adult_ed_could_adopt.py there, and runs the
Adult Ed checks against the rebuilt files.

The failure it guards: refile() dropped a class of another license from a group and left that class's description
behind (PR #5914; Radiologic and X-ray technician, 8 descriptions and 2 rows).

Run from the repo root: python3 tests/adult_ed_rebuild_test.py
"""
from __future__ import annotations

import json
import os
import re
import shutil
import subprocess
import sys
import tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "kb"))
import _build_adult_ed_could_adopt as A  # noqa: E402

PAGE = os.path.join(ROOT, "library", "adult-ed-cpl-starting-points")
CHECKS = [
    os.path.join(ROOT, "tests", "adult_ed_noncredit.test.js"),
    os.path.join(ROOT, "tests", "adult_ed_show_all.test.js"),
]
fails = 0


def check(name, ok, got=None):
    global fails
    print(("PASS " if ok else "FAIL ") + name + ("" if ok else "  got %r" % (got,)))
    fails += 0 if ok else 1


def copy_page(dest):
    shutil.copytree(PAGE, dest, dirs_exist_ok=True)


def run_builder(page_dir):
    return subprocess.run(
        [sys.executable, os.path.join(ROOT, "kb", "_build_adult_ed_could_adopt.py"), "--dir", page_dir],
        cwd=ROOT, capture_output=True, text=True,
    )


def run_checks_against(page_dir):
    """The Adult Ed JS tests read the library folder; swap in the rebuilt files, then put the committed ones back."""
    names = ("caep_core.json", "caep_details.json")
    saved = {n: open(os.path.join(PAGE, n), encoding="utf-8").read() for n in names}
    try:
        for n in names:
            shutil.copy2(os.path.join(page_dir, n), os.path.join(PAGE, n))
        results = []
        for script in CHECKS:
            r = subprocess.run(["node", script], cwd=ROOT, capture_output=True, text=True)
            results.append((os.path.basename(script), r.returncode, r.stdout, r.stderr))
        return results
    finally:
        for n, text in saved.items():
            with open(os.path.join(PAGE, n), "w", encoding="utf-8") as fh:
                fh.write(text)


def in_step(page_dir):
    core = json.load(open(os.path.join(page_dir, "caep_core.json"), encoding="utf-8"))
    det = json.load(open(os.path.join(page_dir, "caep_details.json"), encoding="utf-8"))
    bad = []
    for f in core["fams"]:
        n_desc = len((det.get("desc") or {}).get(f["id"]) or [])
        if n_desc != len(f["progs"]):
            bad.append((f["id"], n_desc, len(f["progs"])))
    return bad


def reseed_other_license(page_dir):
    """Put back every class refile() would drop, with that class's description from the group that still holds it.

    After a nightly run the committed core no longer holds those classes, so a rebuild of the committed file alone
    would not exercise refile(). The scratch copy starts from the live groups and the builder's own OTHER_LICENSE
    words, never a second list of credentials.
    """
    core = json.load(open(os.path.join(page_dir, "caep_core.json"), encoding="utf-8"))
    det = json.load(open(os.path.join(page_dir, "caep_details.json"), encoding="utf-8"))
    added = 0
    for f in core["fams"]:
        words = A.OTHER_LICENSE.get(f["id"])
        if not words:
            continue
        held = {(p[0], p[1]) for p in f["progs"]}
        ds = det["desc"].setdefault(f["id"], [])
        for g in core["fams"]:
            if g is f:
                continue
            gds = (det.get("desc") or {}).get(g["id"]) or []
            for i, p in enumerate(g["progs"]):
                if re.search(words, p[1], re.I) and (p[0], p[1]) not in held:
                    f["progs"].append(list(p))
                    ds.append(gds[i] if i < len(gds) else "")
                    held.add((p[0], p[1]))
                    added += 1
        f["programs"] = len(f["progs"])
        det["desc"][f["id"]] = ds
    with open(os.path.join(page_dir, "caep_core.json"), "w", encoding="utf-8") as fh:
        fh.write(json.dumps(core, separators=(",", ":")))
    with open(os.path.join(page_dir, "caep_details.json"), "w", encoding="utf-8") as fh:
        fh.write(json.dumps(det, separators=(",", ":")))
    return added


def report_checks(label, results):
    for name, code, out, err in results:
        tail = (out or err).strip().splitlines()[-1:] or [""]
        check("%s: %s" % (label, name), code == 0, tail[0] if code else None)
        if code:
            sys.stdout.write(out)
            sys.stderr.write(err)


with tempfile.TemporaryDirectory() as scratch:
    page = os.path.join(scratch, "page")
    copy_page(page)
    built = run_builder(page)
    check("the builder writes the scratch copy", built.returncode == 0, built.stderr or built.stdout)
    if built.returncode:
        sys.stdout.write(built.stdout)
        sys.stderr.write(built.stderr)
    check("the rebuilt files keep descriptions in step with rows", in_step(page) == [], in_step(page))
    report_checks("rebuilt committed files", run_checks_against(page))

with tempfile.TemporaryDirectory() as scratch:
    page = os.path.join(scratch, "page")
    copy_page(page)
    n = reseed_other_license(page)
    check("the scratch copy holds the classes refile() moves, so a rebuild exercises it", n > 0, n)
    built = run_builder(page)
    check("the builder writes the reseeded scratch copy", built.returncode == 0, built.stderr or built.stdout)
    check("after refile, descriptions stay in step with rows", in_step(page) == [], in_step(page))
    report_checks("rebuilt after reseed", run_checks_against(page))

print("\n%s" % ("all checks passed" if not fails else "%d failed" % fails))
sys.exit(1 if fails else 0)
