#!/usr/bin/env python3
"""The records of the missing-records round s880f, against the words the page reader printed (S880).

kb/program_requirements_college/hand_filed_20261229_missing_6.json holds the programs of Pasadena that had no record and
that its 2026-27 catalog prints. Their verdicts stand in kb/reference/programs/catalog_check_round_s880f_2026-12-29.json
(tests/catalog_check_round_s880_test.py guards the round and the batch). tests/fixtures/missing_records_s880f_pages.json
holds the lines each record was read from.

WHAT GOES RED HERE. Each college's lines are read again by a reader of this file's own (READERS), which knows nothing of
the record, and the two readings have to agree:
  1. a course code, its units, the courses that stand for it or the order of a list
  2. a list's name, what it asks for (all, so many courses, so many units, recommended) and its figure
  3. a heading, a total, an outcome or a career; an outcome the page prints and the record leaves out
  4. the page, the run and the score a record was filed with
Each guard is also run on spoiled copies of the records (SPOILS), so a check that passes everything is red too.

Offline, no network. tests/catalog_check_round_test.py runs this file (tests/every_test_runs_test.py UNRUN).
"""
import collections
import copy
import csv
import gzip
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(ROOT)
sys.path.insert(0, os.path.join(ROOT, "kb"))
import _program_requirements_hand_filed as HF  # noqa: E402
import _program_requirements_reconcile as R  # noqa: E402
import _program_requirements_score as S  # noqa: E402

ROUND = os.path.join("kb", "reference", "programs", "catalog_check_round_s880f_2026-12-29.json")
PAGES = os.path.join("tests", "fixtures", "missing_records_s880f_pages.json")
SIZE = {"courses": 42, "outcomes": 20, "careers": 14}      # what the records hold, all together
FAILS, N = [], [0]


def check(ok, what):
    N[0] += 1
    print(("ok    " if ok else "FAIL  ") + what)
    if not ok:
        FAILS.append(what)


def read(path):
    with open(path, encoding="utf-8") as fh:
        return json.load(fh)


def ends(low, high=None):
    """A printed figure as its two ends: '5-6', or '3' as the same end twice."""
    if high is None:
        low, _, high = low.partition("-")
    return (float(low), float(high or low))


def a_list(name, rule="all", minimum=None, figure=None):
    return {"name": name, "rule": rule, "minimum": minimum, "figure": figure, "courses": []}


COUNT = {"one": 1, "two": 2, "three": 3, "four": 4, "five": 5}


# ── one reader a college: the printed lines to a heading, its lists, its total and its outcomes ──
def pasadena(lines):
    """A program page: a term's rows under 'Semester I', a list to choose from under 'Select two of the following: 5-6',
    whose rows print a code alone and its title on the next line."""
    out = {"heading": lines[0], "lists": [], "total": None, "outcomes": []}
    at = lines.index("Program Outcomes") + 1
    end = lines.index("Requirements for the Certificate of Achievement")
    out["outcomes"] = [x for x in lines[at:end] if not x.endswith("Curriculum") and not x.startswith("Note: ")]
    for x in lines[end:]:
        row = re.match(r"^([A-Z]{2,5} \d{3}[A-Z]?)(?:\t[^\t]*\t(\d+(?:\.\d+)?)(?:-(\d+(?:\.\d+)?))?)?$", x)
        pick = re.match(r"^(Select (\w+) of the following):\t([\d-]+)$", x)
        if x.startswith("Semester "):
            out["lists"].append(a_list(x))
        elif pick:
            out["lists"].append(a_list(pick.group(1), "choose_courses", COUNT[pick.group(2)], ends(pick.group(3))))
        elif row:
            out["lists"][-1]["courses"].append([(row.group(1),) + tuple(float(u) if u else None for u in row.groups()[1:])])
        elif x.startswith("Total Units\t"):
            out["total"] = ends(x.split("\t")[1])
    out["lists"] = [b for b in out["lists"] if b["courses"]]       # a term whose one line is a list to choose from
    return out


READERS = {"pasadena_city": pasadena}


def as_filed(rec):
    """The record in the reader's own form."""
    pair = lambda t: None if t["min"] is None else (float(t["min"]), float(t["max"]))
    unit = lambda u: None if u is None else float(u)
    row = lambda e: (e["code"], unit(e["units"]), unit(e["units_max"]))
    return {"heading": rec["program"]["section_heading"], "total": pair(rec["program"]["total_units"]), "outcomes": rec["program"]["outcomes"],
            "lists": [{"name": b["name"], "rule": b["rule"], "minimum": b["minimum"], "figure": pair(b["stated"]),
                       "courses": [[row(e) for e in [c] + c["alternatives"]] for c in b["courses"]]} for b in rec["blocks"]]}


def differs(filed, page):
    """Every way a record and the lines it was read from disagree."""
    mine, theirs, out = as_filed(filed["record"]), READERS[page["slug"]](page["lines"]), []
    for k in ("heading", "total", "outcomes"):
        out += [] if mine[k] == theirs[k] else ["%s: the record says %r, the page %r" % (k, mine[k], theirs[k])]
    if [b["name"] for b in mine["lists"]] != [b["name"] for b in theirs["lists"]]:
        return out + ["the lists: the record names %r, the page %r" % ([b["name"] for b in mine["lists"]], [b["name"] for b in theirs["lists"]])]
    for a, b in zip(mine["lists"], theirs["lists"]):
        out += ["%s under %r: the record says %r, the page %r" % (k, a["name"], a[k], b[k])
                for k in ("rule", "minimum", "figure", "courses") if a[k] != b[k]]
    text = " ".join(page["lines"])
    return out + ["the career %r stands on no line" % c for c in filed["record"]["program"]["careers"] if c not in text]


SPOILS = {   # what a copy loses or gains
    "another course code": lambda r: r["blocks"][0]["courses"][0].update(code="ZZZ 999"),
    "a course left out": lambda r: r["blocks"][-1]["courses"].pop(),
    "two courses that change places": lambda r: r["blocks"][0]["courses"].reverse(),
    "units no line prints": lambda r: r["blocks"][0]["courses"][0].update(units=99.0),
    "a course that stands for another": lambda r: r["blocks"][0]["courses"][0]["alternatives"].append(
        {"code": "ZZZ 999", "units": None, "units_max": None, "catalog_addition": True}),
    "a total no line prints": lambda r: r["program"]["total_units"].update(min=99, max=99),
    "another heading": lambda r: r["program"].update(section_heading="Another Program"),
    "another list name": lambda r: r["blocks"][0].update(name="Core Courses"),
    "a list's figure no line prints": lambda r: r["blocks"][0]["stated"].update(min=99, max=99),
    "a list that asks for one course": lambda r: r["blocks"][0].update(rule="choose_courses", minimum=1),
    "a list left out": lambda r: r["blocks"].pop(),
    "an outcome in other words": lambda r: r["program"]["outcomes"].append("Learn more."),
    "an outcome left out": lambda r: r["program"]["outcomes"].pop(),
    "a career the page does not name": lambda r: r["program"]["careers"].append("astronauts"),
}

if __name__ == "__main__":
    printed, D = read(PAGES)["programs"], read(ROUND)
    verdict, reads = {r["cn"]: r for r in D["programs"]}, {x["run"] for x in D["reads"]}
    ours = {r["control_number"]: read(os.path.join("kb", "program_requirements_college", slug, "records", "%s.json" % r["control_number"]))
            for slug, col in read(HF.manifest_path(HF.MISSING_6))["colleges"].items() for r in col["records"]}
    runs = lambda text: set(text.split(", "))
    check(set(printed) == set(ours) and all(
              page["pages"][0]["url"] == ours[cn]["source_url"] and runs(page["run"]) <= reads and runs(page["run"]) <= runs(verdict[cn]["run"])
              and all({"url": y["url"], "sha256": y["sha256"]} in verdict[cn]["pages"] or any(
                  isinstance(z, dict) and (z["url"], z["sha256"]) == (y["url"], y["sha256"]) for z in verdict[cn]["pages"]) for y in page["pages"])
              for cn, page in printed.items()),
          "each of the %d has its printed lines on file, from the page and the run its verdict names" % len(ours))
    wrong = {cn: differs(filed, printed[cn]) for cn, filed in ours.items()}
    size = collections.Counter()
    for filed in ours.values():
        rec = filed["record"]
        size.update(courses=sum(1 + len(c["alternatives"]) for b in rec["blocks"] for c in b["courses"]),
                    outcomes=len(rec["program"]["outcomes"]), careers=len(rec["program"]["careers"]))
    check(not any(wrong.values()) and size == SIZE, "the page and the record read the same, list by list (%r): %r"
          % (dict(size), {k: v[:3] for k, v in wrong.items() if v}))
    check({p["slug"] for p in printed.values()} == set(READERS), "each reader has a college's records to read")
    for what, change in SPOILS.items():
        kept, n = [], 0
        for cn, filed in ours.items():
            bad = copy.deepcopy(filed)
            try:
                change(bad["record"])
            except IndexError:       # nothing of the kind in this record
                continue
            if bad["record"] != filed["record"]:
                n += 1
                kept += [] if differs(bad, printed[cn]) else [cn]
        check(n and not kept, "red on %s, in each of the %d records it can be tried on: %r" % (what, n, kept))
    state = collections.defaultdict(dict)       # {control number: {CrsId: row}}, in the state file's own order
    with gzip.open(os.path.join("kb", "reference", "coci_program_course_file.csv.gz"), "rt", encoding="utf-8-sig", newline="") as fh:
        for r in csv.DictReader(fh):
            state[r["ProgramControlNumber"].strip()][r["CrsId"].strip()] = {"code": r["CrsId"].strip(), "units": None}
    other = []
    for cn, filed in ours.items():
        again = S.score(filed["record"], list(state[cn].values()), "\n".join(printed[cn]["lines"]), filed["award"],
                        R.prefix_aliases(filed["college"], year="2026-2027"), R.packed_codes(filed["college"]))
        other += [] if json.loads(json.dumps(again)) == filed["score"] else [cn]
    check(not other, "the scorer, run again on the printed lines, gives each record the score it was filed with: %r" % other)
    print("\n%d checks, %d failed" % (N[0], len(FAILS)))
    sys.exit(1 if FAILS else 0)
