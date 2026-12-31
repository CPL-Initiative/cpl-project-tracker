#!/usr/bin/env python3
"""The records of a missing-records round, against the words the page reader printed (S880): what each round's test shares.

Not a test of its own: tests/missing_records_s880f_test.py and tests/missing_records_s880g_test.py each call run() with
their round's file, its batch, the lines each record was read from, a reader for each of their colleges, and how many
courses, outcomes and careers the records hold.

WHAT GOES RED. Each college's lines are read again by the calling test's own reader, which knows nothing of the record,
and the two readings have to agree:
  1. a course code, its units, the courses that stand for it or the order of a list
  2. a list's name, what it asks for (all, so many courses, so many units, recommended), its figure and the lists it
     stands beside as another way to meet them
  3. a heading, a total, a degree's figures, an outcome or a career; an outcome the page prints and the record leaves out
  4. the page, the run and the score a record was filed with
Each guard is also run on spoiled copies of the records (SPOILS), so a check that passes everything is red too.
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
import _program_piles_s714_ccsf as LIVE  # noqa: E402
import _program_requirements_hand_filed as HF  # noqa: E402
import _program_requirements_reconcile as R  # noqa: E402
import _program_requirements_score as S  # noqa: E402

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


def a_list(name, rule="all", minimum=None, figure=None, group=None):
    return {"name": name, "rule": rule, "minimum": minimum, "figure": figure, "group": group, "courses": []}


COUNT = {word: n for n, word in enumerate("one two three four five six seven eight nine ten eleven twelve".split(), 1)}
NO_DEGREE = {"degree": None, "general education": None, "electives": None}     # the figures of a degree, where a page prints them


def as_filed(rec):
    """The record in the reader's own form."""
    pair = lambda t: None if t["min"] is None else (float(t["min"]), float(t["max"]))
    unit = lambda u: None if u is None else float(u)
    row = lambda e: (e["code"], unit(e["units"]), unit(e["units_max"])) + ((e["together"], unit(e["together_units"])) if e.get("together") else ())
    p = rec["program"]
    return {"heading": p["section_heading"], "total": pair(p["total_units"]), "outcomes": p["outcomes"], "degree": pair(p["degree_total"]),
            "general education": pair(p["ge_units"]), "electives": pair(p["degree_elective_units"]),
            "lists": [{"name": b["name"], "rule": b["rule"], "minimum": b["minimum"], "figure": pair(b["stated"]), "group": b["option_group"],
                       "courses": [[row(e) for e in [c] + c["alternatives"]] for c in b["courses"]]} for b in rec["blocks"]]}


def differs(filed, page, reader):
    """Every way a record and the lines it was read from disagree."""
    mine, theirs, out = as_filed(filed["record"]), reader(page["lines"]), []
    for k in ("heading", "total", "outcomes") + tuple(NO_DEGREE):
        out += [] if mine[k] == theirs[k] else ["%s: the record says %r, the page %r" % (k, mine[k], theirs[k])]
    if [b["name"] for b in mine["lists"]] != [b["name"] for b in theirs["lists"]]:
        return out + ["the lists: the record names %r, the page %r" % ([b["name"] for b in mine["lists"]], [b["name"] for b in theirs["lists"]])]
    for a, b in zip(mine["lists"], theirs["lists"]):
        out += ["%s under %r: the record says %r, the page %r" % (k, a["name"], a[k], b[k])
                for k in ("rule", "minimum", "figure", "group", "courses") if a[k] != b[k]]
    text = " ".join(page["lines"])
    text += "\n" + re.sub(r"(?<=[a-z])- (?=[a-z])|(?<=[a-z]/) (?=[a-z])", "", text)      # a word, or a pair of words, that breaks at a line's end
    return out + ["the career %r stands on no line" % c for c in filed["record"]["program"]["careers"] if c not in text]


def seen_by_rounds(entry, ours, batch):
    """The records of a later read that a round of outcomes counted, {(slug, control number): True where the round came after the read}, and the
    ones the round does not see as it found them. A round before the read looked at the page and the outcomes of the record the read took the
    place of, and held none where it added them itself. A round after it (_program_outcomes_add.SEEN) looked at the record on file, less what
    the round added. entry is {control number: (slug, college, the manifest's row)}, ours the files by control number."""
    import _program_outcomes_add as O
    recs = {slug: O.records(slug) for slug in {slug for slug, _, _ in entry.values()} if slug in O.COLLEGES}
    counted, wrong = {}, []
    for cn, (slug, _, r) in entry.items():
        rec = recs.get(slug, {}).get(cn)
        if not rec:
            continue
        after = counted[slug, cn] = batch in O.SEEN.get(slug, ())
        was = O.before_round(slug, ours[cn]) if after else r["before"]
        outcomes = O.held(was) if after else [] if "plo_handover" in ours[cn] or "plo_handover" in was else was["outcomes"]
        wrong += [] if (rec["source_url"], O.held(rec)) == (was["source_url"], outcomes) else [(slug, cn)]
    return counted, wrong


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
    "a list that stands for another": lambda r: r["blocks"][0].update(option_group="Another way"),
    "a list left out": lambda r: r["blocks"].pop(),
    "a degree's total no line prints": lambda r: r["program"]["degree_total"].update(min=99, max=99),
    "general education units no line prints": lambda r: r["program"]["ge_units"].update(min=99, max=99),
    "an outcome in other words": lambda r: r["program"]["outcomes"].append("Learn more."),
    "an outcome left out": lambda r: r["program"]["outcomes"].pop(),
    "a career the page does not name": lambda r: r["program"]["careers"].append("astronauts"),
}


def run(round_, batch, pages, readers, size, part="programs"):
    """Every guard on the records that one batch filed for a round; the exit code of the test that calls it. A record that waited because the loader's
    own rule left it out was filed later, by HELD_3, a batch of more than one round: its lines are the fixture's other part, aside."""
    printed, D = read(pages)[part], read(round_)
    verdict, reads = {r["cn"]: r for r in D["programs"]}, {x["run"] for x in D["reads"]}
    ours = {r["control_number"]: read(os.path.join("kb", "program_requirements_college", slug, "records", "%s.json" % r["control_number"]))
            for slug, col in read(HF.manifest_path(batch))["colleges"].items() for r in col["records"] if r["control_number"] in verdict}
    runs = lambda text: set(text.split(", "))
    pdfs = {(x["url"], x["sha256"]) for x in D["reads"]}

    def named(page, on_verdict):
        """A verdict names a page by its address and its bytes, or, in a catalog that is one PDF, by its number there."""
        pdf, _, number = page["url"].partition("#page=")
        return any(isinstance(z, dict) and (z["url"], z["sha256"]) == (page["url"], page["sha256"]) for z in on_verdict) or (
            number.isdigit() and int(number) in on_verdict and (pdf, page["sha256"]) in pdfs)
    check(set(printed) == set(ours) and all(
              page["pages"][0]["url"] == ours[cn]["source_url"] and runs(page["run"]) <= reads and runs(page["run"]) <= runs(verdict[cn]["run"])
              and all(named(y, verdict[cn]["pages"]) for y in page["pages"]) for cn, page in printed.items()),
          "each of the %d has its printed lines on file, from the page and the run its verdict names" % len(ours))
    wrong = {cn: differs(filed, printed[cn], readers[printed[cn]["slug"]]) for cn, filed in ours.items()}
    held = collections.Counter()
    for filed in ours.values():
        rec = filed["record"]
        held.update(courses=sum(1 + len(c["alternatives"]) for b in rec["blocks"] for c in b["courses"]),
                    outcomes=len(rec["program"]["outcomes"]), careers=len(rec["program"]["careers"]))
    check(not any(wrong.values()) and held == size, "the page and the record read the same, list by list (%r): %r"
          % (dict(held), {k: v[:3] for k, v in wrong.items() if v}))
    check({p["slug"] for p in printed.values()} == set(readers), "each reader has a college's records to read")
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
                kept += [] if differs(bad, printed[cn], readers[printed[cn]["slug"]]) else [cn]
        check(n and not kept, "red on %s, in each of the %d records it can be tried on: %r" % (what, n, kept))
    # The state's list of a program is the one its live table holds: active courses, each under its full code. Where that
    # holds none it is the state file's own rows, inactive ones included: {control number: {CrsId: row}}, in file order.
    state = collections.defaultdict(dict)
    with gzip.open(os.path.join("kb", "reference", "coci_program_course_file.csv.gz"), "rt", encoding="utf-8-sig", newline="") as fh:
        for r in csv.DictReader(fh):
            state[r["ProgramControlNumber"].strip()][r["CrsId"].strip()] = {"code": r["CrsId"].strip(), "units": None}
    other = []
    for cn, filed in ours.items():
        again = S.score(filed["record"], LIVE.closed_list(filed["college"], cn) or list(state[cn].values()), "\n".join(printed[cn]["lines"]), filed["award"],
                        R.prefix_aliases(filed["college"], year="2026-2027"), R.packed_codes(filed["college"]))
        other += [] if json.loads(json.dumps(again)) == filed["score"] else [cn]
    check(not other, "the scorer, run again on the printed lines, gives each record the score it was filed with: %r" % other)
    print("\n%d checks, %d failed" % (N[0], len(FAILS)))
    return 1 if FAILS else 0
