#!/usr/bin/env python3
"""A course that lacks SLOs or objectives takes them from its college's outline of the same title under another code (S881,
2027-01-01): San Joaquin Delta's ELECT 112, noncredit, from ELECT 12, and El Camino's BUS 11 from BUS 126, its number in the
catalog of today. same_title_rows (kb/_course_outcomes_load.py) files the rows once, by host=same_title_outlines, and
SAME_TITLE_PAIRS (kb/course_key.py) holds the measure its confidence rests on. The failure this guards is the opposite one: a
level's list on another level's page (Saddleback's MATH 3A and MATH 3C), or a copy copied again.

Needs openpyxl for the three checks marked STATE (the state's course list is a spreadsheet); all read committed files alone.
"""
from __future__ import annotations

import contextlib
import glob
import importlib.util
import io
import json
import os
import sys
import tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "kb"))
spec = importlib.util.spec_from_file_location("load", os.path.join(ROOT, "kb", "_course_outcomes_load.py"))
load = importlib.util.module_from_spec(spec)
spec.loader.exec_module(load)
from course_key import (BOTH_NONCREDIT, CREDIT_AND_NONCREDIT, LEVELS, OTHER_SUBJECT, OTHER_UNITS, SAME_SUBJECT,  # noqa: E402
                        SAME_TITLE_PAIRS, SAME_UNITS, UNITS_UNKNOWN, fold, raw_key, renumbered, same_title_class,
                        same_title_confidence, same_title_pairs, same_title_percent)

checks = []
HX = "Hx College"
TITLE = "Solid State Devices"
REAL_UNITS, REAL_PAGES, REAL_CODES = load._course_units, load.catalog_pages, load._state_codes


def check(name):
    def wrap(fn):
        checks.append((name, fn))
        return fn
    return wrap


def row(i, code, kind="slo", flags=(), title=TITLE, text="Explain a thing.", confidence=90, system="elumen", college=HX,
        at="2026-12-01T00:00:00+00:00"):
    return {"id": i, "college": college, "course_code": code, "course_title": title, "kind": kind, "heading": "SLOs", "lead": None,
            "outcomes": [text], "maps_to": None, "shape": "paragraph", "fingerprint": load.fingerprint([text]), "flags": list(flags),
            "source_url": "https://x/%s" % code, "source_kind": "course_outline", "source_system": system, "read_run": 7,
            "loaded_at": at, "confidence": confidence}


def table_of(rows):
    """rows as the table: answers a read by college or by id, as PostgREST does for the two the load asks."""
    def get(path, key, start):
        if start:
            return []
        if "&id=in.(" in path:
            ids = {int(x) for x in path.split("&id=in.(")[1].rstrip(")").split(",")}
            fields = path.split("select=")[1].split("&")[0].split(",")
            return [{f: r.get(f) for f in fields} for r in rows if r["id"] in ids]
        return [dict(r) for r in rows]
    return get


def college(active, units, pages=(), name=HX, listed=()):
    """One college for the load: active [(code, title)], units {code: units}, pages [(codes printed, codes the state lists and the
    page does not print)], listed [(code, title)] of the state's course list."""
    st = load.state_codes([{"college": name, "course_code": c, "course_control_number": "CCC%d" % i, "course_title": t}
                           for i, (c, t) in enumerate(active)], [],
                          [(name, "CCC%d" % (900 + i), c, t) for i, (c, t) in enumerate(listed)])
    by = {fold(raw_key(c)): u for c, u in units.items()}
    load._state_codes = lambda: st
    load._course_units = lambda: lambda college, code: by.get(fold(raw_key(code)))
    key = lambda codes: {fold(raw_key(c)) for c in codes}  # noqa: E731
    load.catalog_pages = lambda: {name: [({k: {None} for k in key(a)}, key(b)) for a, b in pages]}


def filed(rows):
    """({(course, kind): the code of the outline it takes}, the rows, what was left out)."""
    load._get_page = table_of(rows)
    live = load.live_courses([{"college": r["college"]} for r in rows[:1]], "x")
    out, left = load.same_title_rows(load.current_rows(live), live)
    return {(r["course_code"], r["kind"]): load.outline_of(r["flags"]) for r in out}, out, left


BOTH = [("ELECT 12", TITLE), ("ELECT 112", TITLE)]


@check("a noncredit course takes its credit twin's lists, both kinds, with the twin's link, source and read; the row says which code "
       "the outline prints, and its flags name the batch and the class")
def _():
    college(BOTH, {"ELECT 12": 4, "ELECT 112": 0})
    got, rows, left = filed([row(1, "ELECT 12", flags=["public_outline_read", "no_code_match"]), row(2, "ELECT 12", "objective")])
    assert got == {("ELECT 112", "slo"): "ELECT 12", ("ELECT 112", "objective"): "ELECT 12"} and not left, (got, left)
    assert rows[1]["flags"] == ["public_outline_read", "same_title_outline", "same_title_credit_and_noncredit", "outline_of:ELECT 12"], rows[1]
    assert {(r["source_url"], r["read_run"], r["confidence"]) for r in rows} == {("https://x/ELECT 12", "7", 60)}, rows


@check("GUARD: levels of one title take nothing from each other (one subject, the same units), and the receipt says why")
def _():
    college([("DANC 10A", "Ballet"), ("DANC 10B", "Ballet")], {"DANC 10A": 1, "DANC 10B": 1},
            [(["DANC 10A", "DANC 10B"], [])])
    got, _, left = filed([row(1, "DANC 10B", title="Ballet")])
    assert got == {} and left[0]["why"].startswith("one subject and the same units"), (got, left)
    assert same_title_confidence(*LEVELS, False) is None
    # Nor where the units differ, nor where no file holds them.
    for units, why in ((2, OTHER_UNITS), (None, UNITS_UNKNOWN)):
        college([("DANC 10A", "Ballet")], {"DANC 10A": 1, "DANC 10B": units})
        got, _, left = filed([row(1, "DANC 10B", title="Ballet")])
        assert got == {} and why in left[0]["why"], (got, left)


@check("GUARD: a list that is itself a copy is never copied again; neither is the state's own text, nor an outline that names "
       "another course")
def _():
    college(BOTH, {"ELECT 12": 4, "ELECT 112": 0})
    for flag in ("renamed_outline", "family_outline", "same_title_outline", "statewide_template", "label_names_another_course",
                 "control_other_course", "control_number_conflict"):
        assert filed([row(1, "ELECT 12", flags=[flag])])[0] == {}, flag
    assert load.SAME_TITLE_OUTLINE in load.SHARED_FLAGS


@check("GUARD: a course with a list of its own keeps it, by kind; the state's text and an earlier copy count as one, a misfiled row "
       "does not")
def _():
    college(BOTH, {"ELECT 12": 4, "ELECT 112": 0})
    source = [row(1, "ELECT 12"), row(2, "ELECT 12", "objective")]
    for flags in ([], ["statewide_template"], ["renamed_outline"], ["same_title_outline"]):
        got = filed(source + [row(3, "ELECT 112", flags=flags, text="Its own.")])[0]
        assert got == {("ELECT 112", "objective"): "ELECT 12"}, (flags, got)
    got = filed(source + [row(3, "ELECT 112", flags=["control_number_conflict"], text="Another's.")])[0]
    assert len(got) == 2, got


@check("GUARD: of several outlines of the title, one is taken where their lists are word for word the same, and none where they "
       "differ")
def _():
    college([("HUM 9", TITLE)], {"HUM 9": 3, "ART 9": 3, "ART 90": 3, "PHIL 9": 3})
    got, rows, _ = filed([row(1, "ART 90"), row(2, "PHIL 9")])
    assert got == {("HUM 9", "slo"): "PHIL 9"} and rows[0]["confidence"] == 65, "the pair with one number speaks"
    got, _, left = filed([row(1, "ART 9"), row(2, "PHIL 9", text="Another thing.")])
    assert got == {} and "their lists differ" in left[0]["why"], (got, left)


@check("the confidence: the class's percentage less 15, down to a 5; less where the numbers differ; and never above the outline's own")
def _():
    college([("HUM 9", TITLE)], {"HUM 9": 3, "ART 9": 3, "ART 7": 3})
    for code, own, want in (("ART 9", 90, 65), ("ART 9", None, 65), ("ART 9", 30, 30), ("ART 7", 90, 50)):
        rows = filed([row(1, code, confidence=own)])[1]
        assert [r["confidence"] for r in rows] == [want], (code, own, rows)
        assert ("same_title_other_number" in rows[0]["flags"]) == (code == "ART 7"), rows[0]["flags"]
    table = {(OTHER_SUBJECT, SAME_UNITS, True): ((15, 20), (0, 0)), (SAME_SUBJECT, OTHER_UNITS, True): ((74, 100), (0, 0))}
    assert same_title_confidence(OTHER_SUBJECT, SAME_UNITS, True, table) == 60, "75 percent loads"
    assert same_title_confidence(SAME_SUBJECT, OTHER_UNITS, True, table) is None, "74 percent does not"


CATALOG = [(["BUS 126", "BUS 150"], ["BUS 11"])]
BUS = [("BUS 11", "Accounting for Small Business"), ("BUS 126", "Accounting for Small Business")]


@check("a course its college renumbered takes the new number's outline where the catalog on file prints the new number where the "
       "state lists the old, and the old one nowhere")
def _():
    units, source = {"BUS 11": 3, "BUS 126": 3}, [row(1, "BUS 126", "objective", title=BUS[0][1], confidence=70)]
    college(BUS, units, CATALOG)
    got, rows, _ = filed(source)
    assert got == {("BUS 11", "objective"): "BUS 126"} and rows[0]["confidence"] == 70, (got, rows)
    assert "same_title_renumbered_in_catalog" in rows[0]["flags"]
    for pages in ([], [(["BUS 126"], [])], [(["BUS 150"], ["BUS 11"])], CATALOG + [(["BUS 11"], [])]):
        college(BUS, units, pages)
        assert filed(source)[0] == {}, pages
    assert not renumbered("BUS 126", "BUS 11", [({"BUS126"}, {"BUS11"})]), "never the other way"


@check("GUARD: two courses of one title that fit one outline take nothing (Saddleback's MATH 3A and MATH 3B, and MATH 3C)")
def _():
    calculus = [("MATH 3%s" % x, "Calculus") for x in "ABC"]
    college(calculus, {c: 5 for c, _ in calculus}, [(["MATH 3C"], ["MATH 3A", "MATH 3B"])])
    got, _, left = filed([row(1, "MATH 3C", title="Calculus")])
    assert got == {} and [x["why"] for x in left] == ["two courses of one subject and title fit the outline"] * 2, (got, left)


@check("a renumbered course that shows a dated report's SLOs alone takes the current outline's above them; an outline's SLOs stay, "
       "and so does a report's where the catalog proves nothing")
def _():
    units, source = {"BUS 11": 3, "BUS 126": 3}, row(1, "BUS 126", title=BUS[0][1])
    old = dict(title=None, text="An older line.", confidence=55, at="2026-12-31T00:00:00+00:00")
    college(BUS, units, CATALOG)
    assert filed([source, row(2, "BUS 11", system="slo_report", **old)])[0] == {("BUS 11", "slo"): "BUS 126"}
    assert filed([source, row(2, "BUS 11", system="pdf", **old)])[0] == {}
    assert filed([source, row(2, "BUS 11", system="slo_report", **old), row(3, "BUS 11", system="pdf", **old)])[0] == {}
    college(BUS, units)
    assert filed([source, row(2, "BUS 11", system="slo_report", **old)])[0] == {}
    college([("HUM 9", TITLE)], {"HUM 9": 3, "ART 9": 3})
    assert filed([row(1, "ART 9"), row(2, "HUM 9", system="slo_report", **old)])[0] == {}, "only a renumbered course"


@check("GUARD: a statewide common number takes no local course's outline, a prefixed Palomar code no other code's, and a title that "
       "names a form of study is each department's own")
def _():
    college([("ARTH C1100", TITLE)], {"ARTH C1100": 3, "ART 101": 3})
    assert filed([row(1, "ART 101")])[0] == {}
    college([("AP C 701", TITLE)], {"AP C 701": 1, "AC 701": 1}, name="Palomar College")
    assert filed([row(1, "AC 701", college="Palomar College")])[0] == {}
    for title, takes in (("Work Experience", 0), ("Cooperative Work Experience Education", 0), ("Independent Study", 0),
                         ("Work-Based Learning", 0), ("Special Topics in Automotive Technology", 1)):
        college([("HUM 9", title)], {"HUM 9": 3, "ART 9": 3})
        assert len(filed([row(1, "ART 9", title=title)])[0]) == takes, title


@check("an outline filed with no title is known by the state's title for its code, and by no other")
def _():
    college([("DES 10", TITLE)], {"DES 10": 3, "BI 8": 3, "BI 9": 3}, listed=[("BI 8", TITLE), ("BI 9", "Another Title")])
    assert filed([row(1, "BI 0008", title=None), row(2, "BI 0009", title=None)])[0] == {("DES 10", "slo"): "BI 0008"}


@check("a course's own outline, read later, stands above the copy: no load holds it back, and a rename the files prove does too")
def _():
    live = {(HX, "ELECT 112", "slo"): [dict(row(9, "ELECT 112", flags=["same_title_outline"]), read_run="7")]}
    own = dict(row(1, "ELECT 112", text="Its own."), read_run="5")
    post, held, _ = load.other_read_split([own], live, {"5": (load._when("2026-11-01T00:00:00+00:00"), 5)})
    assert post == [own] and not held and load.own_outlines(live) == set(), held
    load._state_codes = lambda: load.state_codes(
        [{"college": HX, "course_code": "HIS 2", "course_control_number": "C", "course_title": TITLE}], [(HX, "C", "HIST2", TITLE, True)], [])
    live = {(HX, "HIS 2", "slo"): [row(9, "HIS 2", flags=["same_title_outline"])]}
    assert [load.outline_of(r["flags"]) for r in load.renamed_rows([row(1, "HIST 2")], live)[0]] == ["HIST 2"]


@check("the sample: same_title_pairs() rebuilds its table from the pairs, and every class of SAME_TITLE_PAIRS is in it")
def _():
    with open(os.path.join(ROOT, "tests", "fixtures", "same_title_pairs_sample.json"), encoding="utf-8") as f:
        d = json.load(f)
    got = same_title_pairs([p[1:] for p in d["pairs"]], load.common_numbers())
    assert got == {tuple(c[:3]): (tuple(c[3]), tuple(c[4])) for c in d["cells"]}, got
    assert set(got) == set(SAME_TITLE_PAIRS) and sum(n[1] for v in SAME_TITLE_PAIRS.values() for n in v) == 4784
    assert all(x[0] <= y[0] and x[1] <= y[1] for k in got for x, y in zip(got[k], SAME_TITLE_PAIRS[k]))
    loads = {(s, u): round(same_title_percent(s, u)) for s, u, _ in SAME_TITLE_PAIRS if same_title_confidence(s, u, True)}
    assert loads == {(OTHER_SUBJECT, SAME_UNITS): 81, (OTHER_SUBJECT, CREDIT_AND_NONCREDIT): 77, (OTHER_SUBJECT, BOTH_NONCREDIT): 92,
                     (OTHER_SUBJECT, UNITS_UNKNOWN): 79, (SAME_SUBJECT, CREDIT_AND_NONCREDIT): 79}, loads
    assert set(loads) | {LEVELS} == set(load.SAME_TITLE_BY), "each class that loads has a flag"
    assert same_title_class("COMM 103", "COMM C1004", 3, 3, load.common_numbers())[:2] == LEVELS, "the C belongs to the number"


def run_main(rows, *argv):
    """load.main over that table: (exit, the receipt, the rows posted, the log)."""
    tmp, sent, out = tempfile.mkdtemp(prefix="same_title_"), [], io.StringIO()
    saved = (load.RECEIPTS, load._rpc, load._get_page, load._probe, os.environ.get("SUPABASE_SERVICE_KEY"))

    def rpc(body, key):
        sent.extend(body["p_rows"])
        return {"inserted_keys": [{"id": 900 + i} for i, _ in enumerate(body["p_rows"])], "kept": 0}
    load.RECEIPTS, load._rpc, load._get_page, load._probe = tmp, rpc, table_of(rows), lambda path, key: 200
    os.environ["SUPABASE_SERVICE_KEY"] = "dummy"
    try:
        with contextlib.redirect_stdout(out):
            code = load.main(["--host", "same_title_outlines", *argv])
    finally:
        load.RECEIPTS, load._rpc, load._get_page, load._probe = saved[:4]
        os.environ.pop("SUPABASE_SERVICE_KEY") if saved[4] is None else os.environ.update(SUPABASE_SERVICE_KEY=saved[4])
    files = glob.glob(os.path.join(tmp, "*.json"))
    return code, json.load(open(files[0])) if files else None, sent, out.getvalue()


@check("host=same_title_outlines posts the outline's whole row under the course's code; the receipt counts by class and college, prints "
       "the measure, and undoes by id; a dry run posts nothing, and neither does a plan wider than the one that was read")
def _():
    college(BOTH + [("DANC 10A", "Ballet")], {"ELECT 12": 4, "ELECT 112": 0, "DANC 10A": 1, "DANC 10B": 1})
    rows = [row(1, "ELECT 12"), row(2, "ELECT 12", "objective", text="Name a part."), row(3, "DANC 10B", title="Ballet")]
    code, rec, sent, log = run_main(rows, "--run", "1234567")
    assert code == 0 and sorted((r["course_code"], r["kind"], r["outcomes"][0], r["confidence"]) for r in sent) == [
        ("ELECT 112", "objective", "Name a part.", 60), ("ELECT 112", "slo", "Explain a thing.", 60)], (code, log)
    assert all("id" not in r and r["source_url"] == "https://x/ELECT 12" for r in sent), sent
    said = rec["same_title_outlines"]
    one = {"courses": 1, "slo": 1, "objective": 1}
    assert said["by_college"] == {HX: one} and said["by_class"]["same_title_credit_and_noncredit"] == one, said
    assert said["left_out"][0]["examples"] == [HX + " DANC 10A, DANC 10B"], said["left_out"]
    assert len(said["measure"]) == len({k[:2] for k in SAME_TITLE_PAIRS}) and all(m["percent"] for m in said["measure"])
    assert rec["rollback"] == "delete from public.course_outcomes where id in (900, 901);", rec["rollback"]
    code, rec, sent, log = run_main(rows, "--dry")
    assert code == 0 and rec is None and not sent and "ELECT 112 (slo) from ELECT 12, 60" in log, log
    was, load.SAME_TITLE_CEILING = load.SAME_TITLE_CEILING, 1
    try:
        code, rec, sent, log = run_main(rows, "--run", "1234567")
        assert code == 2 and rec is None and not sent and "load refused: 2 rows" in log, log
    finally:
        load.SAME_TITLE_CEILING = was


@check("STATE: the units behind the sample are the files' own, and the units of a course only its college's catalog prints come from that page")
def _():
    load.catalog_pages = REAL_PAGES
    units = REAL_UNITS()
    with open(os.path.join(ROOT, "tests", "fixtures", "same_title_pairs_sample.json"), encoding="utf-8") as f:
        pairs = json.load(f)["pairs"]
    same = sum(units(c, a) == u and units(c, b) == v for c, a, b, u, v, _, _ in pairs)
    assert same >= 0.9 * len(pairs), (same, len(pairs))
    assert units("San Joaquin Delta College", "ELECT 112") == 0 and units("San Joaquin Delta College", "ELECT 12") == 4
    assert units("Irvine Valley College", "ENGL 20") == 3, "a code the state's files do not hold"


@check("STATE: the courses asked for stand on Active, Approved and teach-out programs: Las Positas's KIN AF1 is on Approved ones "
       "alone, and Ventura's ART V05 on one being taught out")
def _():
    codes = REAL_CODES()
    assert fold(raw_key("KIN AF1")) in codes["Las Positas College"]["active"]
    assert fold(raw_key("ART V05")) in codes["Ventura College"]["active"]


@check("STATE: El Camino's catalog on file has BUS 126 in BUS 11's place; Saddleback's and Fresno City's levels prove nothing")
def _():
    pages = REAL_PAGES()
    assert renumbered("BUS 11", "BUS 126", pages["El Camino College"])
    assert not renumbered("PHYS 4A", "PHYS 4C", pages["Fresno City College"])
    assert not renumbered("BUS 126", "BUS 11", pages["El Camino College"])


def main():
    only = sys.argv[1:] and sys.argv[1]
    ran = bad = 0
    for name, fn in checks:
        if only and only not in name:
            continue
        ran += 1
        try:
            fn()
            print("ok   " + name)
        except Exception as exc:  # every check reports
            bad += 1
            print("FAIL %s\n     %s: %s" % (name, type(exc).__name__, str(exc)[:600]))
    print("same_title_outline_test.py: %d/%d checks passed" % (ran - bad, ran))
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
