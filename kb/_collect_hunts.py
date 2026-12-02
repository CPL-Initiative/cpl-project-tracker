#!/usr/bin/env python3
"""_collect_hunts.py: every source COBI cannot reach or read by machine, as one dated list of Collect hunt rows.

Sam, 2026-12-02 (relayed by COBIx): 3:31 AM PT, "We don't want any rules that cause sources to go silent or dormant or
on hold and then forgotten"; any wait longer than a few hours needs a visible reason and a recheck date. 4:37 AM:
anything COBI can't reach or read by machine gets a visible hunt row in the Commons sidebar. 4:38 AM: each hunt row is
a Collect item in his Collect, Curate, Connect queue, ranked by how many courses or records it would free, showing the
source, the reason it can't be read, the date found and a recheck date; it leaves only when a read succeeds or he
resolves it, and it counts in the Collect total.

This first build reads two committed sources, so every row is derived, dated and never hand-kept:
  scripts/next_slo_colleges.py   each college the nightly SLO read cannot take: a census skip (dated by the census
                                 file that holds its row), a queue.json verdict (dated by its `on`), a loaded
                                 college with a gap and no reread to offer, and (PR 20) a newest read with a read
                                 fault or three rereads in a row that found nothing new (recheck: the next nightly)
  kb/status/outline_hunt.json    the course outlines worth finding by hand, one row per college
A row's recheck date is RECHECK_DAYS after the date its reason was recorded; the page marks a passed date as due.
Later builds add the other areas' hunts (subjects, exhibits, CRs, programs) to the same file.

Usage:  python3 kb/_collect_hunts.py           write kb/status/collect_hunts.json
        python3 kb/_collect_hunts.py --check   exit 1 if the committed file is behind its inputs
"""
from __future__ import annotations

import datetime as dt
import glob
import importlib.util
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
OUT = os.path.join("kb", "status", "collect_hunts.json")
RECHECK_DAYS = 7
NIGHTLY = 1                 # a read fault or a hunt flag is rechecked by the next nightly read (Sam, 2026-12-02)
OWNER = {"outline_source": "COBI (the nightly SLO read)", "outline_reread": "COBI (the nightly SLO read)",
         "outline_verdict": "COBI (the nightly SLO read)", "outline_read_fault": "COBI (the reader)",
         "outline_no_gain": "COBI (the source hunt)", "outline_by_hand": "Sam's lightning round"}
ACTIONS = ["Paste a URL", "Name a contact", "Needs a sign-in", "No source"]


def _scheduler():
    spec = importlib.util.spec_from_file_location("next_slo_colleges", os.path.join(ROOT, "scripts", "next_slo_colleges.py"))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def census_dates(kb):
    """College name -> the date of the newest census file that holds its row (the row the scheduler reads)."""
    out = {}
    paths = glob.glob(os.path.join(kb, "course_outline_census", "census_*.json"))
    paths.sort(key=lambda p: int("".join(ch for ch in os.path.basename(p) if ch.isdigit()) or 0))
    for p in paths:
        with open(p, encoding="utf-8") as f:
            d = json.load(f)
        for r in d.get("rows") or []:
            out[r.get("college")] = str(d.get("at") or "")[:10]
    return out


def recheck(day, days=RECHECK_DAYS):
    try:
        return (dt.date.fromisoformat(day) + dt.timedelta(days=days)).isoformat()
    except (TypeError, ValueError):
        return None


def outline_rows(kb):
    path = os.path.join(kb, "status", "outline_hunt.json")
    if not os.path.exists(path):
        return []
    with open(path, encoding="utf-8") as f:
        d = json.load(f)
    by = {}
    for c in d.get("courses") or []:
        by.setdefault(c["college"], []).append(c)
    rows = []
    for college, cs in by.items():
        rows.append({"kind": "outline_by_hand", "college": college,
                     "source": "The course outline of record for " + ", ".join(c["code"] for c in cs[:5])
                               + (" and %d more" % (len(cs) - 5) if len(cs) > 5 else ""),
                     "reason": "No machine read reaches these outlines; one more district's outline makes each M-ID "
                               "comparable (" + ", ".join(sorted({c["mid"] for c in cs})[:3]) + ")",
                     "found_on": None, "frees": {"n": len(cs), "what": "courses"},
                     "examples": ["%s (%s)" % (c["code"], c["mid"]) for c in cs[:3]],
                     "from": "kb/status/outline_hunt.json"})
    return rows


def failed_pages(kb, run, slug, n=3):
    """Up to n course codes whose page in this read did not answer HTTP 200, with the status (the read's own rows)."""
    out = []
    for p in sorted(glob.glob(os.path.join(kb, "course_outcomes", "*", "read_%s_p*.json" % run))):
        with open(p, encoding="utf-8") as f:
            d = json.load(f)
        for r in d.get("rows") or []:
            if r.get("status") not in (200, None) and (not r.get("named_by") or slug in r["named_by"]):
                out.append("%s (HTTP %s)" % (r.get("code"), r.get("status")))
                if len(out) >= n:
                    return out
    return out


def build(root=ROOT):
    kb = os.path.join(root, "kb")
    S = _scheduler()
    rows, _census = S.queue(kb)
    cdates = census_dates(kb)
    notes = S.ledger(kb)
    gains = S.reread_gains(kb) if hasattr(S, "reread_gains") else {}
    codes_of = S._record_codes(kb)
    out = []
    for r in rows:
        name, why, state = r["college"], r.get("why") or "", r["state"]
        g = gains.get(r.get("slug")) or {}
        newest = (g.get("reads") or [{}])[-1]
        if state == "gap" and r.get("trigger") and ("shows a read fault" in why or r.get("hunt")):
            fault = "shows a read fault" in why
            out.append({"kind": "outline_read_fault" if fault else "outline_no_gain", "college": name,
                        "source": "Course outlines, read run %s" % newest.get("run"),
                        "reason": why.split("; ", 1)[-1] if "; " in why else why,
                        "found_on": (newest.get("at") or "")[:10] or None, "recheck_days": NIGHTLY,
                        "frees": {"n": r.get("gap") or 0, "what": "courses"},
                        "from": "scripts/next_slo_colleges.py reread_gains() over the filed reads and load receipts"})
            if fault:
                out[-1]["examples"] = failed_pages(kb, newest.get("run"), r.get("slug"))
            continue
        if state in S.VERDICTS:
            v = notes.get(r["slug"]) or {}
            out.append({"kind": "outline_verdict", "college": name, "source": "Course outlines (SLOs and objectives)",
                        "reason": why, "found_on": str(v.get("on") or "")[:10] or None,
                        "frees": {"n": r.get("courses") or 0, "what": "courses"}, "from": "kb/course_outcomes/queue.json"})
        elif state == "skip" and (why.startswith("the census") or why.startswith("the read has no reader")):
            out.append({"kind": "outline_source", "college": name, "source": "Course outlines (SLOs and objectives)",
                        "reason": why, "found_on": cdates.get(name),
                        "frees": {"n": r.get("courses") or 0, "what": "courses"},
                        "from": "scripts/next_slo_colleges.py over kb/course_outline_census/"})
        elif state == "gap" and not r.get("trigger") and "no reread to offer" in why:
            out.append({"kind": "outline_reread", "college": name, "source": "Course outlines (SLOs and objectives)",
                        "reason": "SLOs are loaded with courses left, and " + why.split("no reread to offer: ", 1)[-1],
                        "found_on": cdates.get(name), "frees": {"n": r.get("gap") or 0, "what": "courses"},
                        "from": "scripts/next_slo_colleges.py over kb/status/commons_data.json"})
    out.extend(outline_rows(kb))
    slug_of = {r["college"]: r.get("slug") for r in rows}
    for x in out:
        x["recheck_on"] = recheck(x["found_on"], x.pop("recheck_days", RECHECK_DAYS)) if x["found_on"] else None
        x["owner"] = OWNER.get(x["kind"], "COBI")
        if "examples" not in x:
            slug = slug_of.get(x["college"])
            x["examples"] = sorted((codes_of([slug]).get(slug) or []))[:3] if slug else []
        x["actions"] = ACTIONS
        x["key"] = "%s|%s" % (x["kind"], x["college"])
    out.sort(key=lambda x: (-x["frees"]["n"], x["college"], x["kind"]))
    kinds = {}
    for x in out:
        k = kinds.setdefault(x["kind"], {"rows": 0, "frees": 0})
        k["rows"] += 1
        k["frees"] += x["frees"]["n"]
    return {"_what": "Every source COBI cannot reach or read by machine: one Collect hunt row each, with its reason, the "
                     "date the reason was recorded, a recheck date and what it frees (Sam, 2026-12-02, 3:31, 4:37 and "
                     "4:38 AM PT). Written by kb/_collect_hunts.py from committed files; nothing here is hand-kept.",
            "_rule": "A row leaves when a read succeeds (its source stops naming it) or a person resolves it. A recheck "
                     "date is %d days after the reason was recorded; a row with no recorded date says so." % RECHECK_DAYS,
            "totals": {"rows": len(out), "frees": sum(x["frees"]["n"] for x in out), "kinds": kinds},
            "rows": out}


def dump(doc):
    return json.dumps(doc, ensure_ascii=False, indent=1) + "\n"


def main(argv):
    text = dump(build())
    path = os.path.join(ROOT, OUT)
    if "--check" in argv:
        if not os.path.exists(path) or open(path, encoding="utf-8").read() != text:
            print("STALE: %s. Run python3 kb/_collect_hunts.py" % OUT)
            return 1
        print("ok: %s is current" % OUT)
        return 0
    with open(path, "w", encoding="utf-8") as f:
        f.write(text)
    d = json.loads(text)
    print("%d hunt rows, freeing %d; %s" % (d["totals"]["rows"], d["totals"]["frees"], json.dumps(d["totals"]["kinds"])))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
