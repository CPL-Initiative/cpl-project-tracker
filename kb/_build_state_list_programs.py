#!/usr/bin/env python3
"""Programs with no catalog record, for CPL Pathways: the state's course list, with each course's credit.

The state lists every active program and its courses. Where no catalog page has been read for a program, CPL Pathways had
nothing to show. This builds those programs from the state's Program Course File with the display build's own code
(kb/_build_roep_display.py, build(state_only=True)), so a course carries the same credit here as on any other program page.
Each one says that its courses are not matched with the college's catalog yet (Sam, 2026-12-30, on Citrus College's Cal-GETC).

It writes kb/status/state_list_programs/index.json (every such program, in one small row) and one file per college, which
cpl_pathways.js reads when a program is opened. A program leaves both once its catalog record is filed. It reads committed
files alone, and writes no table. The nightly build (scripts/daily_build.sh) rebuilds the files, and the page skips a program
whose record was filed since, so a pull request that files records does not rebuild them.

    python3 kb/_build_state_list_programs.py          write the files
    python3 kb/_build_state_list_programs.py --check  exit 1 when they are out of date
"""
import argparse
import glob
import json
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "status", "state_list_programs")
NOTE = ("Active programs with no catalog record, from the state's Program Course File. Built by "
        "kb/_build_state_list_programs.py; cpl_pathways.js reads it.")


def slug(college: str) -> str:
    return re.sub(r"[^a-z0-9]+", "_", college.lower().replace("\u00f1", "n")).strip("_")


# The two general education patterns that Cal-GETC replaced in fall 2025. A catalog that still prints one has a record of its own.
RETIRED = re.compile(r"\bIGETC\b|\bCSU\b|California State University|Intersegmental", re.I)


def chosen(programs: list, absent: set) -> tuple[list, dict]:
    """The programs CPL Pathways lists, and why each other one stays off: its college's current catalog does not print it (the
    page lists it with that note already), the state lists no course for it, or Cal-GETC replaced it."""
    keep, why = [], {"not in the current catalog": 0, "no course on the state's list": 0, "replaced by Cal-GETC": 0}
    for p in programs:
        if (p["college"], p["control_number"]) in absent:
            why["not in the current catalog"] += 1
        elif not p["display"]["counts"]["courses"]:
            why["no course on the state's list"] += 1
        elif RETIRED.search(p["title"]) and not re.search(r"cal-?getc", p["title"], re.I):
            why["replaced by Cal-GETC"] += 1
        else:
            keep.append(p)
    return keep, why


def files(built: dict) -> dict:
    """{file name: its content} from the display build's programs. A program's row and record keep the names the table's
    columns have, so the page reads both the same way."""
    by, index = {}, []
    for p in built["programs"]:
        shown = {k: v for k, v in p["display"].items() if k not in ("build", "built")}
        row = {"college": p["college"], "control_number": p["control_number"], "program_title": p["title"], "award": p["award"]}
        by.setdefault(p["college"], []).append(dict(row, catalog_year=None, source_url=None, measure=p["measure"],
                                                    record=p["record"], display=shown))
        n = shown["counts"]
        index.append([p["college"], p["control_number"], p["title"], p["award"], n["courses"], n["here"], n["adopt"], n["consider"]])
    slugs = {c: slug(c) for c in sorted(by)}
    assert len(set(slugs.values())) == len(slugs), "two colleges share a file name"
    out = {"index.json": {"_note": NOTE, "columns": ["college", "control_number", "program_title", "award", "courses", "here",
                                                     "adopt", "consider"], "files": slugs, "programs": index}}
    for c, rows in by.items():
        out[slugs[c] + ".json"] = {"college": c, "programs": rows}
    return out


def text(content: dict) -> str:
    return json.dumps(content, ensure_ascii=False, separators=(",", ":"), sort_keys=False) + "\n"


def stale(want: dict) -> list:
    have = {os.path.basename(f) for f in glob.glob(os.path.join(OUT, "*.json"))}
    old = sorted(have - set(want))
    return old + [n for n in sorted(want) if n not in have or open(os.path.join(OUT, n), encoding="utf-8").read() != text(want[n])]


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--check", action="store_true", help="exit 1 when the files are out of date; write nothing")
    args = ap.parse_args(argv)
    sys.path.insert(0, HERE)
    import _build_pathways_index as listed
    import _build_roep_display as display
    built = display.build(state_only=True)
    absent = {(p["college"], p["control_number"]) for p in listed.absent_programs()}
    built["programs"], why = chosen(built["programs"], absent)
    want = files(built)
    changed = stale(want)
    n = want["index.json"]["programs"]
    print("programs %d, with courses %d, colleges %d, files to change %d" % (len(n), sum(1 for r in n if r[4]), len(want) - 1, len(changed)))
    print("left off: " + ", ".join("%s %d" % (k, v) for k, v in why.items()))
    if args.check:
        return 1 if changed else 0
    os.makedirs(OUT, exist_ok=True)
    for name in changed:
        path = os.path.join(OUT, name)
        if name in want:
            open(path, "w", encoding="utf-8").write(text(want[name]))
        else:
            os.remove(path)
    return 0


if __name__ == "__main__":
    sys.exit(main())
