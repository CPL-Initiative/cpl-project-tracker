#!/usr/bin/env python3
"""A course its college renamed takes the outline on file under the newer code (S881, 2027-01-01).

About 550 courses on Active programs read as having no objectives or SLOs while their college's outline was on file under the
course's newer code: Riverside City College's HIS 2 and HIST 2, World History since 1500. renamed_evidence (kb/course_key.py)
says when one is the other, renamed_rows (kb/_course_outcomes_load.py) files the rows, and host=renamed_outlines does it once
for the outlines already on file. The failure this guards is the opposite one: an outline filed under another course.

Needs openpyxl for the checks marked STATE (the state's course list is a spreadsheet); they read committed files alone.
"""
from __future__ import annotations

import collections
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
from course_key import (COLLEGE_PAGE, COMMON_NUMBER_RE, CONTROL_NUMBER, TITLE_AND_NUMBER, common_number, fold,  # noqa: E402
                        prefixes_for, raw_key, renamed_evidence, state_spelling, title_words)

checks = []


def check(name):
    def wrap(fn):
        checks.append((name, fn))
        return fn
    return wrap


HX = "Hx College"


def state(active, newer=(), listed=None, reported=(), pages=()):
    """One college's state from short lists: active and listed hold (code, control number, title), newer the same with the
    course's code of today, reported the same as the MIS course file has it, pages (old code, new code, its title). The
    course list holds the Active courses too, as it does."""
    rows = [{"college": HX, "course_code": c, "course_control_number": n, "course_title": t} for c, n, t in active]
    listed = [(HX, n, c, t) for c, n, t in list(active) + list(listed or ())]
    return load.state_codes(rows, [(HX, n, c, t, True) for c, n, t in newer], listed,
                            [(HX, n, c, t) for c, n, t in reported], [(HX, *x) for x in pages])


def filed(st, outlines, live=None):
    """{(course, kind): (the outline's code, evidence)} that renamed_rows files for outlines [(code, title[, flags])]."""
    load._state_codes = lambda: st
    rows = [{"college": HX, "course_code": o[0], "course_title": o[1], "kind": k, "flags": list(o[2] if len(o) > 2 else ()),
             "confidence": 90, "outcomes": ["Explain a thing."], "fingerprint": "f", "source_url": "https://x/" + o[0],
             "source_kind": "course_outline", "source_system": "elumen", "read_run": "7"} for o in outlines for k in load.ONE_KIND]
    out, left = load.renamed_rows(rows, live or {})
    flag = {v: k for k, v in load.RENAMED_BY.items()}
    return {(r["course_code"], r["kind"]): (load.outline_of(r["flags"]), next(flag[f] for f in r["flags"] if f in flag))
            for r in out}, out, left


WORLD = "World History since 1500"


@check("HIS 2 takes HIST 2's outline by the state's control number: both kinds, its own link, source and read, at 90, and the "
       "row says which code the outline prints")
def _():
    st = state([("HIS 2", "CCC1", WORLD)], [("HIST2", "CCC1", "World History Since 1500")])
    got, rows, left = filed(st, [("HIST 2", "World History Since 1500", ("public_outline_read", "no_code_match"))])
    assert got == {("HIS 2", k): ("HIST 2", CONTROL_NUMBER) for k in load.ONE_KIND} and not left, (got, left)
    for r in rows:
        assert (r["source_url"], r["source_system"], r["read_run"], r["confidence"]) == ("https://x/HIST 2", "elumen", "7", 90), r
        assert r["flags"] == ["public_outline_read", "renamed_outline", "renamed_by_control_number", "outline_of:HIST 2"], r
    assert load.flag_counts(rows) == {"public_outline_read": 2, "renamed_outline": 2, "renamed_by_control_number": 2}
    assert load.outline_of(["renamed_outline"]) is None and load.outline_of(None) is None


@check("GUARD: a pair whose control numbers differ is two courses, whatever the title and the number say")
def _():
    st = state([("HIS 2", "CCC1", WORLD)], [("HIS2", "CCC1", WORLD), ("HIST2", "CCC2", WORLD)])
    got, _, left = filed(st, [("HIST 2", WORLD)])
    assert got == {} and {x["why"] for x in left} == {"the outline's code is another course's, by its control number"}, (got, left)
    # The course list knows it and the newer file does not: another course's all the same.
    assert filed(state([("HIS 2", "CCC1", WORLD)], listed=[("HIST 2", "CCC2", WORLD)]), [("HIST 2", WORLD)])[0] == {}


@check("with no control number to ask, the title and the number file it at 80 where the two subjects are one name spelled two "
       "ways, or the state shows the college moving from one to the other")
def _():
    st = state([("DANC 110", "CCC1", "Dance History")])
    got, rows, _ = filed(st, [("DANCE 110", "Dance History")])
    assert got[("DANC 110", "slo")] == ("DANCE 110", TITLE_AND_NUMBER) and rows[0]["confidence"] == 80, got
    lit = [("LIT 16", "CCC1", "World Literature"), ("LIT 20", "CCC2", "Poetry")]
    assert filed(state(lit), [("ENGL 16", "World Literature")])[0] == {}, "two subjects, and nothing shows a move"
    moved = state(lit, [("ENGL20", "CCC2", "Poetry")])
    assert filed(moved, [("ENGL 16", "World Literature")])[0][("LIT 16", "slo")] == ("ENGL 16", TITLE_AND_NUMBER)
    beside = state(lit, [("ENGL20", "CCC2", "Poetry")], [("LIT 30", "CCC3", "Drama"), ("ENGL 30", "CCC4", "Drama")])
    assert filed(beside, [("ENGL 16", "World Literature")])[0] == {}, "the college has LIT 30 and ENGL 30 side by side"


@check("GUARD: two outlines that fit one course file nothing unless a control number proves one; neither do two courses that "
       "fit one outline")
def _():
    two = [("DANCE 110", "Dance History"), ("DANCES 110", "Dance History")]
    assert filed(state([("DANC 110", "CCC1", "Dance History")]), two)[0] == {}
    st = state([("DANC 110", "CCC1", "Dance History")], [("DANCE110", "CCC1", "Dance History")])
    assert filed(st, two)[0][("DANC 110", "slo")] == ("DANCE 110", CONTROL_NUMBER)
    both = state([("DANC 110", "CCC1", "Dance History"), ("DNCE 110", "CCC2", "Dance History")])
    got, _, left = filed(both, two[:1])
    assert got == {} and left, (got, left)


@check("GUARD: a course with an outline of its own keeps it, by kind; a statewide substitute and an older renamed row are not one")
def _():
    st = state([("HIS 2", "CCC1", WORLD)], [("HIST2", "CCC1", WORLD)])

    def live(flags):
        return {(HX, "HIS 002", "slo"): [{"id": 1, "flags": flags, "course_title": WORLD}]}
    assert set(filed(st, [("HIST 2", WORLD)], live([]))[0]) == {("HIS 2", "objective")}
    assert set(filed(st, [("HIST 2", WORLD)], live(["family_outline"]))[0]) == {("HIS 2", "objective")}
    for gives_way in (["statewide_template"], ["renamed_outline", "outline_of:HIST 2"]):
        assert len(filed(st, [("HIST 2", WORLD)], live(gives_way))[0]) == 2, gives_way
    assert filed(st, [("HIST 2", WORLD), ("HIS 2", WORLD)])[0] == {}, "its own outline is in this very load"
    # And its own outline, read later, is never held back by the renamed row under it.
    own = {"college": HX, "course_code": "HIS 2", "kind": "slo", "flags": [], "fingerprint": "own", "read_run": "5",
           "source_url": "u", "outcomes": ["x"]}
    table = {(HX, "HIS 2", "slo"): [{"id": 9, "flags": ["renamed_outline"], "fingerprint": "f", "read_run": "7",
                                     "source_url": "v", "loaded_at": "2027-01-01T00:00:00+00:00"}]}
    post, held, _ = load.other_read_split([own], table, {"5": (load._when("2026-11-01T00:00:00+00:00"), 5)})
    assert post == [own] and not held, held
    assert load.own_outlines(table) == set() and load.own_keys(table), "a kind=missing load still posts its own outline"


@check("GUARD: a title that differs by a word is another course (West Valley's MATH 3BC, Just-in-Time Support for Calculus)")
def _():
    title = "Calculus and Analytical Geometry"
    st = state([("MATH 3B", "CCC1", title)], [("MATHS3B", "CCC1", title)])
    assert filed(st, [("MATHS 3B", "Just-in-Time Support for " + title)])[0] == {}
    assert renamed_evidence("MATH 3B", "MATHS 3B", "Just-in-Time Support for " + title, st[HX])[0] is None, "the rule itself"
    assert filed(st, [("MATHS 3B", title)])[0], "the same pair with the same title"


@check("the slash: the Program Course File drops it, so FTV 2A is F/TV 2A; CSIS 211 and CS/IS 211 are not, where the course list "
       "gives each its own control number")
def _():
    cinema, data = "History of Cinema", "Data Structures"
    st = state([("F TV 2A", "CCC1", cinema)], [("FTV2A", "CCC1", cinema)])
    assert filed(st, [("F/TV 2A", cinema)])[0][("F TV 2A", "slo")] == ("F/TV 2A", CONTROL_NUMBER)
    st = state([("CSIS 211", "CCC1", data)], [("CSIS211", "CCC1", data)], [("CS/IS 211", "CCC2", data)])
    assert filed(st, [("CS/IS 211", data)])[0] == {}


@check("the common course number: ANTH 110 takes ANTH C1001L by its control number or, unknown to the state, by title and "
       "subject; any other change of number needs the control number")
def _():
    lab = "Biological Anthropology Lab"
    st = state([("ANTH 110", "CCC1", lab)], [("ANTHC1001L", "CCC1", lab)])
    assert filed(st, [("ANTH C1001L", lab)])[0][("ANTH 110", "slo")] == ("ANTH C1001L", CONTROL_NUMBER)
    st = state([("ANTH 110", "CCC1", lab)])
    assert filed(st, [("ANTH C1001L", lab)])[0][("ANTH 110", "slo")] == ("ANTH C1001L", TITLE_AND_NUMBER)
    assert filed(st, [("BIOL C1001L", lab)])[0] == {}, "another subject"
    assert filed(st, [("ANTH 210", lab)])[0] == {}, "another number"
    st = state([("AUTO 771", "CCC1", "Team Building")], [("AUTO77", "CCC1", "Team Building")])
    assert filed(st, [("AUTO 77", "Team Building")])[0][("AUTO 771", "slo")] == ("AUTO 77", CONTROL_NUMBER)


@check("GUARD: an outline flagged misfiled, as another course's, as the state's own text, or itself filed under another "
       "course's code gives nothing")
def _():
    st = state([("HIS 2", "CCC1", WORLD)], [("HIST2", "CCC1", WORLD)])
    for flag in ("control_number_conflict", "label_names_another_course", "control_other_course", "statewide_template",
                 "family_outline", "renamed_outline"):
        assert filed(st, [("HIST 2", WORLD, (flag,))])[0] == {}, flag
    assert filed(st, [("HIST 2", WORLD, ("listed_by_sister_college",))])[0], "any other flag"


@check("GUARD: the state's code under two titles proves nothing (Glendale's MATH 102+, filed by the state as MATH 102)")
def _():
    st = state([("MATH 102+", "CCC1", "Trigonometry with Support")], [("MATH102", "CCC1", "Trigonometry with Support")],
               [("MATH 102", "CCC2", "Trigonometry")])
    assert filed(st, [("MATH 102", "Trigonometry with Support")])[0] == {}
    st = state([("MAT 102", "CCC1", "Trigonometry")], [("MATH102", "CCC1", "Trigonometry"), ("MATH102", "CCC2", "Plane Geometry")])
    assert filed(st, [("MATH 102", "Trigonometry")])[0] == {}


@check("a page of the college that shows the rename files it at 90, under the title the page prints with the new code; one "
       "outline can be two courses' own, as Coastline's CHEM C180C is its lecture's and its laboratory's")
def _():
    gone, now = "Cooperative Work Experience, Forestry", "Work Experience Education, Forestry"
    st = state([("NR 19V", "CCC1", gone)], pages=[("NR 19V", "FOR 19", now)])
    got, rows, _ = filed(st, [("FOR 19", now)])
    assert got == {("NR 19V", k): ("FOR 19", COLLEGE_PAGE) for k in load.ONE_KIND} and rows[0]["confidence"] == 90, got
    assert rows[0]["flags"] == ["renamed_outline", "renamed_by_college_page", "outline_of:FOR 19"], rows[0]["flags"]
    assert filed(st, [("FOR 19", gone)])[0], "the course's own title"
    lecture = state([("CHEM C180", "CCC1", "General Chemistry A"), ("CHEM C180L", "CCC2", "General Chemistry A Lab")],
                    pages=[(c, "CHEM C180C", "General Chemistry A") for c in ("CHEM C180", "CHEM C180L")])
    assert {c for c, _ in filed(lecture, [("CHEM C180C", "General Chemistry A")])[0]} == {"CHEM C180", "CHEM C180L"}
    st = state([("HIS 2", "CCC1", WORLD)], [("HIST2", "CCC1", WORLD)], pages=[("HIS 2", "HIST 2", WORLD)])
    assert filed(st, [("HIST 2", WORLD)])[0][("HIS 2", "slo")] == ("HIST 2", CONTROL_NUMBER), "the control number speaks first"


@check("the pages: every matched row of the two files gives one rename and names its public page; a row that names none gives none")
def _():
    rows = [r for name in load.RENAMED_PAGES for r in json.load(open(os.path.join(ROOT, "kb", "reference", name)))["rows"]]
    matched, pairs = [r for r in rows if r["status"] == "matched"], load.renamed_on_pages()
    assert len(pairs) == len(matched) == 104 < len(rows) and all(r["source_url"].startswith("https://") for r in matched), len(pairs)
    assert ("Coastline Community College", "CHEM C180L", "CHEM C180C", "General Chemistry A") in pairs
    assert all("prints Formerly" in r["source_note"] and r["old_code"] in r["source_note"] for r in matched
               if r["college"] == "Coastline Community College"), "Coastline's course pages print the old code after Formerly"
    saved = load.RENAMED_PAGES
    with tempfile.TemporaryDirectory() as d:
        load.RENAMED_PAGES = (os.path.join(d, "one.json"),)
        try:
            for gone in ({}, {"source_url": None}, {"status": "unmatched"}):
                with open(load.RENAMED_PAGES[0], "w") as f:
                    json.dump({"rows": [dict(matched[0], **gone)]}, f)
                assert len(load.renamed_on_pages()) == (not gone), gone
        finally:
            load.RENAMED_PAGES = saved


@check("GUARD: a page proves nothing for an outline of another title or of none, a code the state gives another control number, "
       "or a course with an outline of its own")
def _():
    page = [("ENGL 2", "ENGL 20", "Critical Thinking")]
    course = [("ENGL 2", "CCC1", "Critical Reading")]
    st = state(course, pages=page)
    assert filed(st, [("ENGL 20", "Critical Thinking")])[0], "the pair itself"
    for title, why in (("Critical Thinking through Literature", "the titles differ"), (None, "the outline prints no title")):
        got, _, left = filed(st, [("ENGL 20", title)])
        assert got == {} and {x["why"] for x in left} == {why}, (title, left)
        rows = [("ENGL 20", title), ("ENGL-20", "Critical Thinking")]
        for o in (rows, rows[::-1]):
            got, _, left = filed(st, o)
            assert got[("ENGL 2", "slo")][1] == COLLEGE_PAGE and left == [], "the row under the page's title speaks for the code"
    got, _, left = filed(state(course, [("ENGL20", "CCC2", "Critical Thinking")], pages=page), [("ENGL 20", "Critical Thinking")])
    assert got == {} and {x["why"] for x in left} == {"the outline's code is another course's, by its control number"}, (got, left)
    own = {(HX, "ENGL 2", "slo"): [{"id": 1, "flags": [], "course_title": "Critical Reading"}]}
    assert set(filed(st, [("ENGL 20", "Critical Thinking")], own)[0]) == {("ENGL 2", "objective")}
    assert filed(st, [("ENGL 2", "Critical Reading"), ("ENGL 20", "Critical Thinking")])[0] == {}


@check("a common course number brings the state's common title: ANTH B1, Physical Anthropology, takes ANTH C1001's outline by "
       "its control number and that title; a local number whose title changed proves nothing")
def _():
    old, new = "Physical Anthropology", "Introduction to Biological Anthropology"
    st = state([("ANTH B1", "CCC1", old)], [("ANTHC1001", "CCC1", new)])
    got, rows, _ = filed(st, [("ANTH C1001", new)])
    assert got[("ANTH B1", "slo")] == ("ANTH C1001", CONTROL_NUMBER) and rows[0]["confidence"] == 90, got
    assert filed(st, [("ANTH C1001", "Human Origins")])[0] == {}, "a title the state does not print with the code"
    assert filed(st, [("ANTH C1000", new)])[0] == {}, "the title under another code"
    both = filed(st, [("ANTH C1001", new), ("ANTH B 1", old), ("ANTH 1", old)], {})
    assert both[0] == {}, "the college still holds the course's own outline, under its own code"
    two = state([("ANTH B1", "CCC1", old)], [("ANTHC1001", "CCC1", new), ("ANTH1", "CCC1", old)])
    assert filed(two, [("ANTH C1001", new), ("ANTH 1", old)])[0][("ANTH B1", "slo")] == ("ANTH 1", CONTROL_NUMBER), (
        "an outline under the course's own title speaks before one whose title changed")
    # Los Angeles Harbor's one control number carries two courses.
    two = state([("HUMAN 2", "CCC1", "Studies in Selected Cultures")], [("HUMAN8", "CCC1", "Great Women in the Humanities")])
    assert filed(two, [("HUMAN 8", "Great Women in the Humanities")])[0] == {}
    assert renamed_evidence("HUMAN 2", "HUMAN 8", "Great Women in the Humanities", two[HX])[0] is None, "the rule itself"
    assert [common_number(c) for c in ("ARTH C1100H", "BIOL C1001LH", "MATH-C2210", "SOC 4401", "CHEM C180", "MUS C1401", None)] == [
        True, True, True, False, False, False, False]


@check("an outline that prints no title is named by a common course number alone: Napa Valley's SOCI C1000 is SOCI 120's, by the "
       "state's control number; under a local number, or one the state gives another course, it files nothing")
def _():
    course = [("SOCI 120", "CCC1", "Introduction to Sociology")]
    for title in (None, ""):
        st = state(course, [("SOCIC1000", "CCC1", "Introduction to Sociology")])
        got, rows, _ = filed(st, [("SOCI C1000", title)])
        assert got == {("SOCI 120", k): ("SOCI C1000", CONTROL_NUMBER) for k in load.ONE_KIND} and rows[0]["confidence"] == 90, got
        got, _, left = filed(state(course, [("SOC1", "CCC1", "Introduction to Sociology")]), [("SOC 1", title)])
        assert got == {} and left == [], "a local number, which no one need look at"
        for newer in ((), [("SOCIC1000", "CCC2", "Introduction to Sociology")],
                      [("SOCIC1000", "CCC1", "Introduction to Sociology"), ("SOCIC1000", "CCC2", "Social Problems")]):
            assert filed(state(course, newer), [("SOCI C1000", title)])[0] == {}, newer
        assert renamed_evidence("SOCI 120", "SOCI C1000", title, state(course)[HX]) == (None, "the outline prints no title"), (
            "the state has no number for the code, and a title is what the other proof needs")
        assert filed(state([("ART 1", "CCC1", None)]), [("ART 2", title)])[1:] == ([], []), "two with no title are not one course"
    # Of two outlines that fit, the one under the course's own title; and the order of the rows on file changes nothing.
    old, new = "Physical Anthropology", "Biological Anthropology"
    two = state([("ANTH B1", "CCC1", old)], [("ANTHC1001", "CCC1", new), ("ANTH1", "CCC1", old)])
    assert filed(two, [("ANTH C1001", None), ("ANTH 1", old)])[0][("ANTH B1", "slo")] == ("ANTH 1", CONTROL_NUMBER)
    same = state([("ANTH B1", "CCC1", new)], [("ANTHC1001", "CCC1", new), ("ANTH1", "CCC1", new)])
    rows = [("ANTH C1001", None), ("ANTHC1001", new), ("ANTH 1", new)]
    assert filed(same, rows)[0] == filed(same, rows[::-1])[0] == {}, "both fit under the course's own title, and none is proven"


@check("GUARD: a course with its common course number never takes the outline of the local number it replaced")
def _():
    title = "Introduction to Literature"
    st = state([("ENGL C1002", "CCC1", title)], [("ENGL122", "CCC1", title)])
    got, _, left = filed(st, [("ENGL 122", title)])
    assert got == {} and left and "older local one" in left[0]["why"], (got, left)
    assert filed(st, [("ENGL C 1002", title)])[0] == {}, "its own outline is its own"


@check("the fall 2025 MIS file proves a code the two newer files do not know, and refutes one there; where a newer file knows the "
       "code, it says nothing")
def _():
    title, course = "Introduction to Kinesiology", [("KIN 1401", "CCC1", "Introduction to Kinesiology")]
    st = state(course, reported=[("KIN 101", "CCC1", "Intro to Kinesiology")])
    assert filed(st, [("KIN 101", title)])[0][("KIN 1401", "slo")] == ("KIN 101", CONTROL_NUMBER)
    assert filed(st, [("KIN 101", "Weight Training")])[0] == {}, "the title is asked all the same"
    newer = state(course, [("KIN101", "CCC2", title)], reported=[("KIN 101", "CCC1", title)])
    assert filed(newer, [("KIN 101", title)])[0] == {}, "a newer file gives the code a number of its own"
    alike = [("DANC 110", "CCC1", "Dance History")]
    assert filed(state(alike), [("DANCE 110", "Dance History")])[0], "by title and number, with no file to ask"
    other = state(alike, reported=[("DANCE 110", "CCC2", "Dance Hist")])
    assert filed(other, [("DANCE 110", "Dance History")])[0] == {}, "the MIS file gives the code to another course"


@check("Palomar's prefixed codes: AP AC 701 takes AC 701 alone, though AP C 701 and DL 701 share its title and number")
def _():
    title = "Orientation"
    st = {"Palomar College": state([("AP AC 701", "CCC1", title), ("AP C 701", "CCC2", title)])[HX]}["Palomar College"]
    pre = prefixes_for(["Palomar College"])
    assert pre and renamed_evidence("AP AC 701", "AC 701", title, st, pre)[0] == TITLE_AND_NUMBER
    assert renamed_evidence("AP C 701", "AC 701", title, st, pre)[0] is None
    assert renamed_evidence("AP AC 701", "DL 701", title, st, pre)[0] is None


def _table(rows):
    """rows as the table: answers a read by college, by run or by id, as PostgREST does for the three the load asks."""
    def get(path, key, start):
        if start:
            return []
        if "&id=in.(" in path:
            ids = {int(x) for x in path.split("&id=in.(")[1].rstrip(")").split(",")}
            fields = path.split("select=")[1].split("&")[0].split(",")
            return [{f: r.get(f) for f in fields} for r in rows if r["id"] in ids]
        return [dict(r) for r in rows]
    return get


def _run_main(rows, *argv):
    """load.main over that table: (exit, the receipt, the rows posted, the log)."""
    tmp, sent, out = tempfile.mkdtemp(prefix="renamed_"), [], io.StringIO()
    saved = (load.RECEIPTS, load._rpc, load._get_page, load._probe, load.college_of, os.environ.get("SUPABASE_SERVICE_KEY"))

    def rpc(body, key):
        sent.extend(body["p_rows"])
        return {"inserted_keys": [{"id": 900 + i, "kind": r["kind"], "college": r["college"], "course_code": r["course_code"]}
                                  for i, r in enumerate(body["p_rows"])], "kept": 0}
    load.RECEIPTS, load._rpc, load._get_page, load._probe = tmp, rpc, _table(rows), lambda path, key: 200
    load.college_of = lambda slug: HX
    os.environ["SUPABASE_SERVICE_KEY"] = "dummy"
    try:
        with contextlib.redirect_stdout(out):
            code = load.main(list(argv))
    finally:
        load.RECEIPTS, load._rpc, load._get_page, load._probe, load.college_of = saved[:5]
        os.environ.pop("SUPABASE_SERVICE_KEY") if saved[5] is None else os.environ.update(SUPABASE_SERVICE_KEY=saved[5])
    files = glob.glob(os.path.join(tmp, "*.json"))
    return code, json.load(open(files[0])) if files else None, sent, out.getvalue()


def _row(i, code, kind="slo", flags=None, run=7, at="2026-12-01T00:00:00+00:00", title=WORLD, text="Explain a thing."):
    return {"id": i, "college": HX, "course_code": code, "course_title": title, "kind": kind, "heading": "SLOs", "lead": None,
            "outcomes": [text], "maps_to": None, "shape": "paragraph", "fingerprint": load.fingerprint([text]), "flags": flags,
            "source_url": "https://x/%s" % code, "source_kind": "course_outline", "source_system": "elumen", "read_run": run,
            "loaded_at": at, "confidence": None}


@check("host=renamed_outlines files each outline's current read from the table, and nothing a second time a course holds its own; "
       "the receipt names every id, and its undo deletes them")
def _():
    load._state_codes = lambda: state([("HIS 2", "CCC1", WORLD)], [("HIST2", "CCC1", WORLD)])
    table = [_row(1, "HIST 2", text="An older read.", run=5, at="2026-10-01T00:00:00+00:00"), _row(2, "HIST 2"),
             _row(3, "HIST 2", "objective", ["public_outline_read"]), _row(4, "HIS 2", "objective"), _row(5, "ART 1", title="Art")]
    code, rec, sent, log = _run_main(table, "--host", "renamed_outlines", "--run", "1234567")
    assert code == 0 and len(sent) == 1, (code, sent)
    r = sent[0]
    assert (r["course_code"], r["kind"], r["outcomes"], r["source_url"], r["read_run"]) == (
        "HIS 2", "slo", ["Explain a thing."], "https://x/HIST 2", "7") and "id" not in r, r
    assert r["flags"] == ["renamed_outline", "renamed_by_control_number", "outline_of:HIST 2"] and r["confidence"] == 90, r
    assert rec["host"] == "renamed_outlines" and rec["inserted"] == 1 and rec["renamed_outlines"]["posted"] == 1, rec
    assert rec["rollback"] == "delete from public.course_outcomes where id in (900);", rec["rollback"]
    assert "HIS 2 (slo) from HIST 2" in log, log
    code, rec, sent, log = _run_main(table, "--host", "renamed_outlines", "--dry")
    assert code == 0 and rec is None and not sent and "HIS 2 (slo) from HIST 2" in log, log


@check("one code on file in two spellings is one outline: Cabrillo's SLO read has ECONC 2002 with no title, its objectives read "
       "ECONC2002 with one, and ECON 1A takes both; of two reads of one kind it takes the newer")
def _():
    macro = "Principles of Macroeconomics"
    load._state_codes = lambda: state([("ECON 1A", "CCC1", macro)], [("ECONC2002", "CCC1", macro)])
    table = [_row(1, "ECONC2002", "objective", title=macro), _row(2, "ECONC 2002", title=None, run=9), _row(3, "ECONC2002", title=macro, text="An older read.")]
    for rows in (table, table[::-1]):
        code, _, sent, log = _run_main(rows, "--host", "renamed_outlines", "--run", "1234567")
        assert code == 0 and sorted((r["course_code"], r["kind"], r["source_url"], r["outcomes"][0]) for r in sent) == [
            ("ECON 1A", "objective", "https://x/ECONC2002", "Explain a thing."), ("ECON 1A", "slo", "https://x/ECONC 2002", "Explain a thing.")], log
    # A pair left out is said of each kind on file, whatever spelling the kind's read has.
    load._state_codes = lambda: state([("ECON 1A", "CCC1", macro)], [("ECONC2002", "CCC2", macro)])
    _, _, left = filed(load._state_codes(), [("ECONC2002", macro), ("ECONC 2002", None)])
    assert sorted((x["course_code"], x["kind"]) for x in left) == [("ECON 1A", "objective"), ("ECON 1A", "slo")], left


@check("GUARD: a plan with more rows than the one that was read files nothing, and its dry run says so too")
def _():
    load._state_codes = lambda: state([("HIS 2", "CCC1", WORLD)], [("HIST2", "CCC1", WORLD)])
    table = [_row(1, "HIST 2"), _row(2, "HIST 2", "objective", text="Name a source.")]
    was, load.RENAMED_CEILING = load.RENAMED_CEILING, 1
    try:
        for argv in (["--run", "1234567"], ["--dry"]):
            code, rec, sent, log = _run_main(table, "--host", "renamed_outlines", *argv)
            assert code == 2 and rec is None and not sent and "load refused: 2 rows" in log, (argv, code, sent, log)
    finally:
        load.RENAMED_CEILING = was


@check("the load job opens the state's spreadsheet before the load runs, and needs no other change for host=renamed_outlines")
def _():
    wf = open(os.path.join(ROOT, ".github", "workflows", "course-outcomes-load.yml")).read()
    assert wf.index("pip install --quiet openpyxl") < wf.index("python3 kb/_course_outcomes_load.py --host"), "openpyxl comes late"
    src = open(os.path.join(ROOT, "kb", "_course_outcomes_load.py")).read()
    body = src[src.index("def main("):]
    at = [body.find(x) for x in ("live = live_courses(", "renamed_rows(", "= posted(rows, a.run, key)")]
    assert -1 not in at and at == sorted(at), "every load files the renamed courses of its rows, once the table has been read"


STATE = {}


def real():
    if not STATE:
        STATE.update(REAL())
    return STATE


REAL = load._state_codes


@check("STATE: Riverside's HIS 2 is HIST 2 and Glendale's OBT 14 is not STV 14, by the state's own files")
def _():
    st = real()
    assert renamed_evidence("HIS 2", "HIST 2", WORLD, st["Riverside City College"])[0] == CONTROL_NUMBER
    assert renamed_evidence("F TV 2AW", "F/TV 2AW", "History of Cinema (1895-1950)", st["De Anza College"])[0]
    how, why = renamed_evidence("OBT 14", "STV 14", "Keyboarding for High School Credit", st["Glendale Community College"])
    assert how is None and "control number" in why, (how, why)
    how, _ = renamed_evidence("NCMEA208", "MEA-208", "Advanced Screenwriting", st["College of the Canyons"])
    assert how is None, "a noncredit twin"


@check("STATE: the title clause, the page and the MIS file on the real files, each with the pair it must leave")
def _():
    st = real()

    def says(college, course, outline, title):
        return renamed_evidence(course, outline, title, st[college])[0]
    assert says("Bakersfield College", "ANTH B1", "ANTH C1001", "Introduction to Biological Anthropology") == CONTROL_NUMBER
    assert says("Los Angeles Harbor College", "HUMAN 2", "HUMAN 008", "Great Women In The Humanities") is None
    assert says("Victor Valley College", "KIN 1401", "KIN 101", "Introduction to Exercise Science and Kinesiology") == CONTROL_NUMBER
    assert says("Barstow Community College", "POLI 3", "POLS 3", "Introduction to International Relations") is None
    assert says("Reedley College", "ART 2", "ARTH 2", "Introduction to Visual Culture") == COLLEGE_PAGE
    assert says("Reedley College", "ENGL 2", "ENGL C1003", "Critical Thinking and Writing through Literature") is None
    assert says("Grossmont College", "ENGL C1002", "ENGL 122", "Introduction to Literature") is None
    assert says("San Jose City College", "BusinessBUS0", "BUS 071", "Legal Environment of Business") is None, (
        "its cut codes wait for the college's own load")


@check("STATE, self-recall: where the state's files know a new code a college's page shows, they name the same course at least 8 "
       "times in 9")
def _():
    st, same, other = real(), 0, []
    for college, old, new, title in load.renamed_on_pages():
        mine, there = st[college]["active"].get(fold(raw_key(old))) or {}, st[college]["stands"].get(state_spelling(new)) or {}
        assert college and old and new, (college, old, new)
        if mine and there:
            same += bool(set(mine) & set(there))
            other += [] if set(mine) & set(there) else ["%s: %s, %s" % (college, old, new)]
    print("  the page and the control number agree on %d, and differ on %d: %s" % (same, len(other), "; ".join(other)))
    assert same >= 80 and same >= 8 * len(other), (same, other)


@check("STATE, self-recall: on every code that is new since the state's course list, the title-and-number rule, its control number "
       "hidden, agrees with that number at least 6 times in 7")
def _():
    st = real()
    import build_program_courses as build
    listed, taught, closed = (collections.defaultdict(lambda: collections.defaultdict(dict)) for _ in range(3))
    for control, rows in build.load_courses().items():
        for c in rows:
            listed[c["college"]][state_spelling(c["code"])][control] = c["title"]
    # The subjects side by side as the course list alone had them: the newer file's would hand the rule the answer.
    then_twins = {c: s["twins"] for c, s in load.state_codes([], [], [
        (c["college"], control, c["code"], c["title"]) for control, rows in build.load_courses().items() for c in rows]).items()}
    members = build.load_membership()
    of_code = {}
    for (college, control) in {(c, n) for c, s in st.items() for mine in s["active"].values() for n in mine}:
        of_code.setdefault(control, set()).add(college)
    seen = collections.defaultdict(collections.Counter)
    for r in members:
        for c in of_code.get(r["CourseControlNumber"], ()):
            seen[r["CollegeCode"]][c] += 1
    for r in members:
        college = seen[r["CollegeCode"]].most_common(1)[0][0] if seen[r["CollegeCode"]] else None
        if college:
            (taught if r["CourseStatus"] in build.KEEP_STATUS else closed)[college][state_spelling(r["CrsId"])][
                r["CourseControlNumber"]] = r["Title"]
    right, wrong = 0, []
    for college, s in st.items():
        new = {o: x for o, x in taught[college].items() if o not in listed[college] and o not in closed[college]}
        then = {**closed[college], **listed[college]}
        by_title = collections.defaultdict(set)
        for o, x in new.items():
            for t in x.values():
                by_title[title_words(t)].add((o, t))
        for key, mine in s["active"].items():
            for o, t in {y for t in mine.values() for y in by_title.get(title_words(t), ())}:
                if state_spelling(key) == o:
                    continue
                hidden = dict(s, stands=then, twins=then_twins.get(college, set()), moves={k: v - set(mine) for k, v in s["moves"].items()},
                              pages={})
                if renamed_evidence(key, o, t, hidden, prefixes_for([college]))[0]:
                    if set(mine) & set(new[o]):
                        right += 1
                    else:
                        wrong.append("%s: %s, %s" % (college, key, o))
    print("  the rule and the control number agree on %d, and differ on %d: %s" % (right, len(wrong), "; ".join(sorted(wrong))))
    assert right >= 200 and right >= 6 * len(wrong), (right, len(wrong))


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
    print("renamed_outline_test.py: %d/%d checks passed" % (ran - bad, ran))
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
