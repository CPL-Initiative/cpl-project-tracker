#!/usr/bin/env python3
"""The newer read wins by its date, never by the run number's size (Sam, 2026-11-30 1:55 PM PT, relayed by COBIx:
r-cor-read-ranking-newer-read-wins-sam-2026-11-30).

A Grok COR wave files runs of 14 digits; tracker reads file GitHub run ids of 11. Ranking by int(run) let any Grok read
outrank every later tracker reread. This guards the failure, both where the loader picks a host's slices
(kb/_course_outcomes_load.py) and where the builders pick a course's newest read in course_outcomes
(kb/_outcome_read_order.py, used by _build_adopt_align, _mid_outcomes_compare and _build_exhibit_slo_neighbors).
Made-up records, no network. Pure-stdlib python.
"""
import json
import os
import subprocess
import sys
import tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "kb"))
import _course_outcomes_load as L  # noqa: E402
from _outcome_read_order import newest_runs, read_ranks, row_rank  # noqa: E402

GROK, TRACKER = "20261130120000", "46520468806"   # a 14-digit Grok run, an 11-digit tracker run
results = []


def check(name, ok):
    results.append(ok)
    print(("PASS " if ok else "FAIL ") + name)


def write(dirpath, run, at, part=1, of=1, slugs="alpha"):
    path = os.path.join(dirpath, "read_%s_p%dof%d.json" % (run, part, of))
    json.dump({"run": run, "at": at, "part": part, "of": of, "slugs": slugs, "complete": True, "rows": []},
              open(path, "w"))
    return path


with tempfile.TemporaryDirectory() as tmp:
    L.OUT_DIR = tmp
    host = os.path.join(tmp, "h")
    os.makedirs(host)
    # (1) The tracker reread is the newer read: it wins although its run number is smaller.
    write(host, GROK, "2026-11-30T12:00:00Z")
    newer = write(host, TRACKER, "2026-12-02T08:00:00Z")
    check("(1) a later 11-digit tracker read outranks an earlier 14-digit Grok read",
          L.read_files("h") == [newer])
    # (2) The Grok read is the newer read: it wins.
    host2 = os.path.join(tmp, "h2")
    os.makedirs(host2)
    write(host2, TRACKER, "2026-11-29T08:00:00Z")
    grok = write(host2, GROK, "2026-11-30T12:00:00Z")
    check("(2) a later Grok read outranks an earlier tracker read", L.read_files("h2") == [grok])
    # (3) The parts of one read share one rank: part 2 written hours after part 1 still stands with part 1, and the
    #     whole-run check sees one whole read.
    host3 = os.path.join(tmp, "h3")
    os.makedirs(host3)
    p1 = write(host3, TRACKER, "2026-12-01T01:00:00Z", 1, 2)
    p2 = write(host3, TRACKER, "2026-12-01T05:00:00Z", 2, 2)
    got = L.read_files("h3")
    check("(3) one read's parts share its date", sorted(got) == sorted([p1, p2])
          and L.whole_run_problem("h3", None, got) is None)
    # (4) A slice with no readable `at` stops the load rather than fall back to its run number.
    host4 = os.path.join(tmp, "h4")
    os.makedirs(host4)
    write(host4, TRACKER, "not a date")
    try:
        L.read_files("h4")
        check("(4) a read with no readable `at` stops the load", False)
    except SystemExit as e:
        check("(4) a read with no readable `at` stops the load", "`at`" in str(e))
    # (5) The same date: the run number breaks the tie.
    r = read_ranks([("a", {"run": "5", "at": "2026-11-01T00:00:00Z"}), ("b", {"run": "7", "at": "2026-11-01T00:00:00Z"})])
    check("(5) on one date the larger run breaks the tie", r["7"] > r["5"])

# (6) The builders: a course's newest read in course_outcomes is the later load, whatever the run's size.
rows = [{"college": "Alpha College", "course_code": "WELD 1", "read_run": int(GROK), "loaded_at": "2026-11-30T20:00:00+00:00"},
        {"college": "Alpha College", "course_code": "WELD 1", "read_run": int(TRACKER), "loaded_at": "2026-12-02T09:00:00.5+00:00"},
        {"college": "Beta College", "course_code": "WELD 1", "read_run": int(TRACKER), "loaded_at": "2026-11-20T09:00:00+00:00"},
        {"college": "Beta College", "course_code": "WELD 1", "read_run": int(GROK), "loaded_at": "2026-11-30T20:00:00.123456+00:00"}]
got = newest_runs(rows, lambda r: (r["college"], r["course_code"]))
check("(6) newest_runs takes the later load at each college", got == {("Alpha College", "WELD 1"): int(TRACKER),
                                                                 ("Beta College", "WELD 1"): int(GROK)})
check("(7) a row with no loaded_at ranks below one with it",
      row_rank({"read_run": 1, "loaded_at": "2026-01-01T00:00:00Z"}) > row_rank({"read_run": 99}))

# (8) No builder or loader ranks reads by the run number's size any more.
ROOT = os.path.join(HERE, "..")
bad = []
for f in ("kb/_course_outcomes_load.py", "kb/_build_adopt_align.py", "kb/_mid_outcomes_compare.py",
          "kb/_build_exhibit_slo_neighbors.py"):
    s = open(os.path.join(ROOT, f)).read()
    for pat in ('int(d["run"]) >', "int(run) > int(", '(r.get("read_run") or 0) >=', "max(newest.get(k, -1), run)",
                "run >= newest.get(k, -1)"):
        if pat in s:
            bad.append("%s: %s" % (f, pat))
check("(8) no run-size ranking is left" + (": " + "; ".join(bad) if bad else ""), not bad)

# A college's own newest read comes first; where it has none, a sister college's may stand in (kb/_sister_outcomes.py).
sister = subprocess.run([sys.executable, os.path.join(ROOT, "tests", "sister_outcomes_test.py")])
check("(9) tests/sister_outcomes_test.py passes", sister.returncode == 0)

print("outcome_read_order_test.py: %d/%d checks passed" % (sum(results), len(results)))
sys.exit(0 if all(results) else 1)
