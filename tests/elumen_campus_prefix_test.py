#!/usr/bin/env python3
"""Guards for the campus-letter join in kb/_laccd_elumen_read.py (S781n, 2026-12-08).

De Anza's eLumen tenant prints "ACCT D001A" and "ACCT D052." where the catalog and the program records print
"ACCT 1A" and "ACCT 52". The failure modes pinned: a De Anza outline left at no_code_match though an Active-program
course carries its code; the letter dropped at a college that has none; a subject's own last letter dropped; and
the join's self-recall on the filed read (46312672023) falling back. No network. Pure-stdlib python.
"""
import collections
import importlib.util
import json
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
spec = importlib.util.spec_from_file_location("laccd_read", os.path.join(ROOT, "kb", "_laccd_elumen_read.py"))
R = importlib.util.module_from_spec(spec)
spec.loader.exec_module(R)
checks = []


def check(name):
    def wrap(fn):
        checks.append((name, fn))
        return fn
    return wrap


ACT = {"de_anza": {"by_key": {"ACCT|1A": "ACCT 1A", "ACCT|52": "ACCT 52", "DANC|22": "DANC 22"}, "by_norm": {}},
       "foothill": {"by_key": {"ACCT|1A": "ACCT 1A"}, "by_norm": {}}}
REF = {"slugs": {}, "ctrl_college": {}, "mis_of_slug": {}}


@check("the campus letter and the padding are dropped, the period too")
def _():
    assert R.campus_key("ACCT D001A", "de_anza") == "ACCT|1A"
    assert R.campus_key("ACCT D052.", "de_anza") == "ACCT|52"
    assert R.campus_key("E S D062A", "de_anza") == "ES|62A"


@check("a code without the letter, and a college without one, give no key")
def _():
    assert R.campus_key("ACCT 1A", "de_anza") is None
    assert R.campus_key("DANC 22", "de_anza") is None      # the subject's own D stays
    assert R.campus_key("ACCT D001A", "foothill") is None
    assert R.campus_key(None, "de_anza") is None


@check("a De Anza outline joins its record code and says how")
def _():
    m = R.confidence_of("ACCT D001A", "Financial Accounting I", None, "de_anza", ACT, REF)
    assert m["record_code"] == "ACCT 1A" and m["match"] == "code", m
    assert "campus_prefix_dropped" in m["flags"] and "no_code_match" not in m["flags"], m
    assert m["confidence"] <= R.CONF_NO_CONTROL, m           # no control number: never above 70


@check("the same code at a college with no campus letter stays no_code_match")
def _():
    m = R.confidence_of("ACCT D001A", "Financial Accounting I", None, "foothill", ACT, REF)
    assert m["match"] == "none" and "no_code_match" in m["flags"], m


@check("a plain code join is tried first and carries no flag")
def _():
    m = R.confidence_of("DANC 22", "Body Awareness", None, "de_anza", ACT, REF)
    assert m["record_code"] == "DANC 22" and "campus_prefix_dropped" not in m["flags"], m


@check("self-recall on the filed De Anza read: the rows it left unmatched join, and no joined row is lost")
def _():
    folder = os.path.join(ROOT, "kb", "course_outcomes", "elumen_deanza")
    rows = []
    for name in sorted(os.listdir(folder)):
        if name.startswith("read_46312672023_"):
            rows += json.load(open(os.path.join(folder, name)))["rows"]
    assert len(rows) == 1786, len(rows)
    act, c = R.active_courses(("de_anza",)), collections.Counter()
    for x in rows:
        m = R.confidence_of(x["code_printed"], x["title"], None, "de_anza", act, REF)
        was = x["match"] != "none"
        c["%s -> %s" % ("joined" if was else "none", "joined" if m["match"] != "none" else "none")] += 1
    # 853 on 2026-12-08; the floor leaves room for a program record's reread (records change nightly).
    assert c["none -> joined"] >= 800, c
    assert c["joined -> none"] <= 40, c                     # the control-number joins this check does not replay
    print("    filed read 46312672023 by code alone:", dict(c))


if __name__ == "__main__":
    bad = 0
    for name, fn in checks:
        try:
            fn()
            print("ok   " + name)
        except Exception as e:  # noqa: BLE001
            bad += 1
            print("FAIL " + name + ": " + repr(e)[:400])
    print("%d of %d passed" % (len(checks) - bad, len(checks)))
    sys.exit(1 if bad else 0)
