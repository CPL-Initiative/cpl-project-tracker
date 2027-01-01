#!/usr/bin/env python3
"""_collection_paths_from_receipts.py: a course-outline record in the collection-path registry follows its load.

kb/reference/college_collection_paths.json (COBIx's per-college registry, one record per college per data type) was
drafted by hand on 2026-12-09, and every outline load since left it behind: on 2026-12-20 its course SLOs and course
objectives records read "not loaded" (none found, blocked, unknown, route found, hand-over not loaded) at 25 colleges
whose rows were live (hunt-courses-collection-paths-butte-sequoias-rows; COBIx's ask 3 on #4474). Rewriting each
record by hand fixes the mistakes one by one. This step fixes the rule: a record whose path_state says not loaded,
while a load receipt and the live counts both say loaded, takes its loaded state from the receipt.

A RECORD IS REWRITTEN ONLY WHEN BOTH HOLD:
  1. the newest receipt in kb/receipts/course_outcomes_*.json with no error inserted MIN_ROWS or more rows of that
     kind for the college (fewer is a small reread or a misfiled row of another college's load: it marks no college
     loaded, and it is printed when the record it names is not loaded); and
  2. kb/status/commons_data.json (built on main from the live tables) counts collected courses of that kind for the
     college. A receipt alone never marks a college loaded: a load can be rolled back.
A record a person or a ruling holds (HELD states) is never rewritten; it is printed. Nothing is guessed: a record
whose read names a system this file does not know stays as written, is printed with that system's name, and the run
ends with exit 1. Every other record is still brought up to date: on 2026-12-31 one such record (Hartnell's, a
hand-over) stopped the run while the loads of 19 more colleges waited behind it (S881).

WHAT IS WRITTEN: path_state, automation_level, trace, missing, last_run_date, one evidence line, and `from_receipts`
(the receipt, its load run, the rows inserted, and the before value of every field changed, so a hand revert has
them). A record whose method was none or unknown, or whose reader path says "(not built)", also takes its method,
source, reader path and refresh steps from the read file the receipt names; where the method was none or unknown its
blockers (why nothing could be read) move to the before values. A record already marked loaded that still says "(not
built)" takes those fields and keeps its state. `collected` is set to null where it read 0: the live count is the Commons' to state, never this file's.
Every other hand-written field (notes, confidence, load flag, a found route's blockers) stays as it is.

  python3 kb/_collection_paths_from_receipts.py            rewrite the registry in place, print every change and skip
  python3 kb/_collection_paths_from_receipts.py --check    exit 1 when a record is behind its load
"""
from __future__ import annotations

import collections
import glob
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
REGISTRY = "kb/reference/college_collection_paths.json"
RECEIPTS = "kb/receipts/course_outcomes_*.json"
COMMONS = "kb/status/commons_data.json"
ME = "kb/_collection_paths_from_receipts.py"

MIN_ROWS = 20
DATA_TYPE = {"slo": "course SLOs", "objective": "course objectives", None: "course SLOs"}
FIELD = {"course SLOs": "slos", "course objectives": "objectives"}
LOADED = ("loaded_and_repeatable", "loaded_needs_person", "loaded_one_off", "loaded_automation_barred")
# A person's or a ruling's state, or a judgment about how much of the college a source covers: never rewritten here.
HELD = ("on_hold_by_ruling", "sam_hunting", "partial")
NO_METHOD = ("none", "unknown")

STANDARD = ["kb/_course_outline_index.py", "kb/_course_outcomes_read.py", "kb/_course_outcomes_load.py",
            ".github/workflows/course-outline-index.yml", ".github/workflows/course-outcomes-read.yml",
            ".github/workflows/course-outcomes-load.yml"]
WORD_ROAD = ["kb/_course_outcomes_word.py", "kb/college_files.py"] + STANDARD[1:3] + STANDARD[4:]
PDF_ROAD = ["kb/_course_outcomes_read.py", "kb/_course_outcomes_pdf_cut.py", "kb/_course_outcomes_load.py"]
GUEST = ["kb/_laccd_elumen_read.py", ".github/workflows/course-outcomes-read.yml", "kb/_course_outcomes_load.py"]
COURSE_SEARCH = ["kb/_vcccd_course_search_read.py", ".github/workflows/vcccd-course-search-read.yml",
                 "kb/_course_outcomes_load.py"]
SLO_REPORTS = ["kb/_course_outcomes_read.py", ".github/workflows/course-outcomes-read.yml", "kb/_course_outcomes_load.py"]
DROPPED = ["scripts/cor_drop_intake.py", ".github/workflows/cor-wave-intake.yml", "kb/_course_outcomes_load.py"]
# Read system -> (method, source words, reader path). "other" is decided by what the read parsed its rows from.
SYSTEMS = {
    "curriqunet": ("html_reader", "currIQunet public Course Outline report", STANDARD),
    "curricunet": ("html_reader", "CurricUNET public Course Outline report", STANDARD),
    "courseleaf": ("html_reader", "CourseLeaf public course outlines", STANDARD),
    "elumen_public_view": ("sign_in", "eLumen public view through eLumen's built-in guest sign-in", GUEST),
    "pdf": ("pdf_parse", "public course outline PDFs", PDF_ROAD),
    "other:pdf": ("pdf_parse", "public course outline PDFs on the college's own site", PDF_ROAD),
    "other:word": ("html_reader", "public course outlines in Word files on the college's own site", WORD_ROAD),
    "other:html": ("html_reader", "public course outline pages on the college's own site", STANDARD),
    "courseleaf_course_search": ("api", "CourseLeaf course search of the district's Course Outlines of Record", COURSE_SEARCH),
    "word": ("html_reader", "public course outlines in Word files on the college's own site", DROPPED),
    "slo_spreadsheet_pdf": ("pdf_parse", "the college's public list of SLOs (PDF)", DROPPED),
    "oats_xlsx": ("html_reader", "the college's public SLO spreadsheets", DROPPED),
    "slo_report": ("pdf_parse", "the college's public SLO reports, by subject or department (PDF)", SLO_REPORTS),
    # A hand-over names its own parser in the read file (source.parser), and read_meta puts it first in the path.
    "handover": ("handover_manual", "the college's own course outlines, handed over", ["kb/_course_outcomes_load.py"]),
}


def _load(root, rel):
    """A JSON file, or a loud stop: an unreadable input is never read as empty."""
    path = os.path.join(root, rel)
    with open(path, encoding="utf-8") as fh:
        return json.load(fh)


def _run_key(run):
    s = str(run or "")
    return (int(s) if s.isdigit() else 0, s)


def receipts(root=ROOT):
    """{(college, data_type): newest receipt summary} and the small sets of rows that mark no college loaded.

    Newest is by load run. A receipt with an error, or with no inserted keys, loads nothing and is not read.
    """
    newest, small = {}, []
    for path in sorted(glob.glob(os.path.join(root, RECEIPTS))):
        rel = os.path.relpath(path, root).replace(os.sep, "/")
        d = _load(root, rel)
        keys = d.get("inserted_keys")
        if d.get("error") or not isinstance(keys, list) or not keys:
            continue
        counts = collections.Counter((k.get("college"), k.get("kind")) for k in keys if isinstance(k, dict))
        for (college, kind), n in sorted(counts.items(), key=lambda x: (str(x[0][0]), str(x[0][1]))):
            if not college or kind not in DATA_TYPE:
                continue
            if n < MIN_ROWS:
                small.append({"college": college, "data_type": DATA_TYPE[kind], "rows": n, "receipt": rel})
                continue
            reads = [r for r in (d.get("reads") or []) if isinstance(r, str)]
            item = {"receipt": rel, "load_run": str(d.get("load_run") or ""), "host": d.get("host"), "rows": n,
                    "reads": reads}
            key = (college, DATA_TYPE[kind])
            if key not in newest or _run_key(item["load_run"]) > _run_key(newest[key]["load_run"]):
                newest[key] = item
    return newest, small


def live_collected(root=ROOT):
    """{(college, data_type): collected} from the Commons data main builds from the live tables."""
    cd = _load(root, COMMONS)
    out = {}
    for c in (cd.get("catalog_coverage") or {}).get("colleges") or []:
        for dt, field in FIELD.items():
            out[(c.get("name"), dt)] = ((c.get("fields") or {}).get(field) or {}).get("collected") or 0
    if not out:
        raise SystemExit("%s holds no catalog_coverage colleges: the live counts cannot be read" % COMMONS)
    return out


def read_meta(root, item):
    """What the receipt's first read file says of itself: system, host, date, and the shares of its rows parsed from a PDF
    and from a Word file."""
    for rel in item["reads"]:
        if not os.path.exists(os.path.join(root, rel)):
            continue
        d = _load(root, rel)
        rows = [r for r in (d.get("rows") or []) if isinstance(r, dict) and r.get("parsed_from")]
        pdf, word = (sum(1 for r in rows if r.get("parsed_from") == kind) for kind in ("pdf", "word"))
        source = d.get("source") if isinstance(d.get("source"), dict) else {}
        return {"read": rel, "system": d.get("system"), "host": d.get("host"), "at": str(d.get("at") or "")[:10] or None,
                "pdf_share": (pdf / len(rows)) if rows else None, "word_share": (word / len(rows)) if rows else None,
                "file": source.get("file"),
                "parser": source.get("parser")}
    return None


def _system_key(meta):
    system = (meta or {}).get("system")
    if system == "other":
        share = meta.get("pdf_share")
        if share is None:
            return None
        if (meta.get("word_share") or 0) >= 0.5:
            return "other:word"
        return "other:pdf" if share >= 0.5 else "other:html"
    return system


def not_built(r):
    """A reader path drafted before anyone built the reader."""
    return any("(not built)" in str(p) for p in r.get("reader_path") or [])


def plan(root=ROOT):
    """(changes, left) without writing: each change is (record index, new field values, why). An entry of left with
    `unknown_system` waits for a line in SYSTEMS; every other one is left on purpose."""
    reg = _load(root, REGISTRY)
    newest, small = receipts(root)
    live = live_collected(root)
    state = {(r.get("college"), r.get("data_type")): r.get("path_state") for r in reg.get("records") or []}
    changes, left = [], []
    for m in small:
        key = (m["college"], m["data_type"])
        if key in newest or state.get(key) in LOADED or key not in state:
            continue
        left.append(dict(m, path_state=state[key],
                         why="%d rows in the receipt, under %d: a small reread or a misfiled row of another college's "
                             "load marks no college loaded" % (m["rows"], MIN_ROWS)))
    for i, r in enumerate(reg.get("records") or []):
        key = (r.get("college"), r.get("data_type"))
        item = newest.get(key)
        loaded = r.get("path_state") in LOADED
        if item is None or (loaded and not not_built(r)):
            continue
        base = {"college": key[0], "data_type": key[1], "path_state": r.get("path_state"), "receipt": item["receipt"]}
        if r.get("path_state") in HELD:
            left.append(dict(base, why="a person's or a ruling's state; left as written"))
            continue
        if not live.get(key):
            left.append(dict(base, why="the receipt inserted %d rows and %s counts none collected: not marked loaded"
                             % (item["rows"], COMMONS)))
            continue
        meta = read_meta(root, item)
        handover = (meta or {}).get("system") == "handover" or str(item["host"] or "").endswith("_handover")
        new = {}
        if not loaded:
            new = {"path_state": "loaded_one_off" if handover else "loaded_and_repeatable",
                   "automation_level": "manual" if handover else "semi", "trace": "retraced", "missing": None}
            if meta and meta.get("at"):
                new["last_run_date"] = meta["at"]
            if r.get("collected") == 0:
                new["collected"] = None
        if r.get("method") in NO_METHOD or not_built(r):
            sk = _system_key(meta)
            if sk not in SYSTEMS:
                left.append(dict(base, unknown_system=str(sk), why="its read names a system this file does not know (%r): "
                                 "add it to SYSTEMS; nothing is guessed" % sk))
                continue
            method, words, path = SYSTEMS[sk]
            new["method"] = method
            new["source_system"] = words
            new["source_url_or_location"] = "%s ; read file %s" % (meta["file"] if sk == "handover" and meta.get("file")
                                                                   else meta["host"], meta["read"])
            new["reader_path"] = [p for p in [meta.get("parser")] + path if p and os.path.exists(os.path.join(root, p))]
            new["refresh_steps"] = ["Repeat the read and the load the receipt names: %s." % item["receipt"]]
            if r.get("method") in NO_METHOD:
                new["upgrade_path"] = []
                new["blockers"] = []   # they said why nothing could be read; the before values keep them
        changes.append((i, new, dict(base, rows=item["rows"], load_run=item["load_run"])))
    return reg, changes, left


def apply(reg, changes):
    for i, new, why in changes:
        r = reg["records"][i]
        before = {k: r.get(k) for k in new if r.get(k) != new[k]}
        before.update((r.get("from_receipts") or {}).get("before") or {})   # the first value a field held is the one kept
        r.update(new)
        line = "%s (inserted %d, load run %s)" % (why["receipt"], why["rows"], why["load_run"])
        ev = list(r.get("evidence") or [])
        if not any(str(e).startswith(why["receipt"]) for e in ev):
            ev.append(line)
        r["evidence"] = ev
        r["from_receipts"] = {"built_by": ME, "receipt": why["receipt"], "load_run": why["load_run"],
                              "rows_inserted": why["rows"], "before": before}
    return reg


def main(argv):
    check = "--check" in argv
    reg, changes, left = plan(ROOT)
    for _, new, why in changes:
        print("  %s %s, %s: %s -> %s (%s, %d rows)" % ("behind:" if check else "rewritten:", why["college"],
              why["data_type"], why["path_state"], new.get("path_state") or "its reader, built", why["receipt"], why["rows"]))
    for s in left:
        print("  left %s, %s (%s): %s" % (s["college"], s["data_type"], s["path_state"], s["why"]))
    unknown = sum(1 for s in left if s.get("unknown_system"))
    if check:
        print("%d record(s) behind a live load, %d left as written, %d of them for an unknown system"
              % (len(changes), len(left), unknown))
        return 1 if changes or unknown else 0
    if changes:
        apply(reg, changes)
        with open(os.path.join(ROOT, REGISTRY), "w", encoding="utf-8") as fh:
            json.dump(reg, fh, indent=1)   # the registry's own format: indent 1, ASCII, no final newline
    print("%d record(s) rewritten, %d left as written, %d of them for an unknown system" % (len(changes), len(left), unknown))
    return 1 if unknown else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
