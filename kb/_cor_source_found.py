#!/usr/bin/env python3
"""_cor_source_found.py: the colleges whose course outline source was found and is not loaded yet.

Issue #4455 (COBIx, Dec 9; the Courses bot's freshness spec, fix 1, in kb/reference/college_collection_paths/):
a source found on a branch, in a hand-over or in a bot note never reached a file the Commons builders read, so
Monterey Peninsula, San Joaquin Delta and 11 more read "no COR source found" for days. This file is that state.

GENERATED, never hand-edited: one entry per college, from kb/reference/college_collection_paths.json (COBIx's
per-college registry, one record per college per data type). The course SLOs record decides; a college whose SLOs
record is not in a found state takes its course objectives record if that one is, so there is one entry, not two.
An entry carries only evidence a reader can open: an https link or a path that exists in this repo (where a
record cites only a bot's working notes, the committed hand-over note that names the college). A record in a
found state with neither is skipped, and the skip is printed with its reason (nothing drops silently).

READERS: kb/_cor_still_needed.py (the Commons "COR source found, not loaded" group) and kb/_collect_hunts.py (the
outline_source_found hunt kind). Both ignore an entry once the college has live SLOs, so nobody has to remove one.

  python3 kb/_cor_source_found.py            write kb/reference/cor_source_found.json
  python3 kb/_cor_source_found.py --check    exit 1 when the committed file differs from a fresh build
"""
from __future__ import annotations

import json
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
REGISTRY = "kb/reference/college_collection_paths.json"
OUT = "kb/reference/cor_source_found.json"
# The registry's path_state values that mean "a source is known and its outlines are not loaded".
FOUND = ("handover_not_loaded", "read_not_loaded", "route_found_not_built", "route_known_never_run")
ORDER = ("course SLOs", "course objectives")
# The Courses bot's and COBIx's hand-over notes, committed beside the registry (#4455). Where a record's own evidence
# is a path outside this repo (a bot's working notes), a committed note that names the college stands in for it.
NOTES = "kb/reference/college_collection_paths"


def _link(root, item):
    """An evidence item a reader can open: an https URL, or a repo path that exists (a trailing note dropped)."""
    s = str(item or "").strip()
    m = re.match(r"https://\S+", s)
    if m:
        return m.group(0).rstrip(").,;")
    path = re.split(r"\s+\(|\s+@|\s+\|", s, maxsplit=1)[0].strip()
    if path and not path.startswith("/") and os.path.exists(os.path.join(root, path)):
        return path
    return None


def build(root=ROOT):
    reg = json.load(open(os.path.join(root, REGISTRY), encoding="utf-8"))
    by_college = {}
    for r in reg.get("records") or []:
        if r.get("data_type") in ORDER:
            by_college.setdefault(r["college"], {})[r["data_type"]] = r
    entries, skipped = [], []
    for college in sorted(by_college):
        rec = next((by_college[college][t] for t in ORDER
                    if (by_college[college].get(t) or {}).get("path_state") in FOUND), None)
        if not rec:
            continue
        links = []
        for e in rec.get("evidence") or []:
            x = _link(root, e)
            if x and x not in links:
                links.append(x)
        basis = "record" if links else "note"
        if not links:
            d = os.path.join(root, NOTES)
            for f in sorted(os.listdir(d)) if os.path.isdir(d) else []:
                if f.endswith(".md") and college in open(os.path.join(d, f), encoding="utf-8").read():
                    links.append(NOTES + "/" + f)
        if not links:
            skipped.append({"college": college, "data_type": rec["data_type"], "path_state": rec["path_state"],
                            "why": "no evidence link: every evidence item is a path outside this repo or a note"})
            continue
        conf = rec.get("confidence") or {}
        entries.append({
            "college": college, "college_id": rec.get("college_id"), "slug": rec.get("slug"),
            "data_type": rec["data_type"], "state": rec["path_state"], "method": rec.get("method"),
            "found": rec.get("source_url_or_location"),
            "found_on": rec.get("last_run_date"),
            "fields": rec.get("fields_given") or [],
            "confidence": conf.get("score") if isinstance(conf.get("score"), (int, float)) else None,
            "blockers": rec.get("blockers") or [],
            "evidence": links,
            # COBIx on #4472: a note that only names the college does not say what was found, so the record's own
            # evidence lines travel beside it, verbatim, and the basis says which kind the links are.
            "evidence_basis": basis,
            "evidence_text": [str(e).strip() for e in rec.get("evidence") or [] if str(e).strip()],
        })
    doc = {
        "about": "Colleges whose course outline source was found and is not loaded yet. Generated by "
                 "kb/_cor_source_found.py from " + REGISTRY + "; do not edit by hand. An entry stops counting "
                 "once the college has live SLOs.",
        "source": REGISTRY,
        "registry_basis": reg.get("basis") if isinstance(reg.get("basis"), (str, type(None))) else None,
        "found_states": list(FOUND),
        "count": len(entries),
        "entries": entries,
        "skipped": skipped,
    }
    return doc


def load(root=ROOT):
    """The readers' view: {college name: entry}. A missing file reads as none found."""
    p = os.path.join(root, OUT)
    if not os.path.exists(p):
        return {}
    return {e["college"]: e for e in (json.load(open(p, encoding="utf-8")).get("entries") or [])}


def dump(doc):
    return json.dumps(doc, indent=1, ensure_ascii=False) + "\n"


def main(argv):
    doc = build()
    text = dump(doc)
    p = os.path.join(ROOT, OUT)
    if "--check" in argv:
        cur = open(p, encoding="utf-8").read() if os.path.exists(p) else ""
        if cur != text:
            print("%s is stale: run python3 kb/_cor_source_found.py" % OUT)
            return 1
        print("%s is current (%d entries, %d skipped)" % (OUT, doc["count"], len(doc["skipped"])))
        return 0
    open(p, "w", encoding="utf-8").write(text)
    print("wrote %s: %d entries" % (OUT, doc["count"]))
    for s in doc["skipped"]:
        print("  skipped %s (%s, %s): %s" % (s["college"], s["data_type"], s["path_state"], s["why"]))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
