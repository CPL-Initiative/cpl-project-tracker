#!/usr/bin/env python3
"""A course its college renamed takes the outline on file under the newer code (S881, 2027-01-01).

About 550 courses on Active programs read as having no objectives or SLOs while their college's outline was on file under the
course's newer code: Riverside City College's HIS 2 and HIST 2, World History since 1500. renamed_evidence (kb/course_key.py)
says when one is the other, renamed_rows (kb/_course_outcomes_load.py) files the rows, and host=renamed_outlines does it once
for the outlines already on file. The failure this guards is the opposite one: an outline filed under another course.

Needs openpyxl for the two checks marked STATE (the state's course list is a spreadsheet); both read committed files alone.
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
from course_key import (COMMON_NUMBER_RE, CONTROL_NUMBER, TITLE_AND_NUMBER, prefixes_for, renamed_evidence,  # noqa: E402
                        state_spelling, title_words)

checks = []


def check(name):
    def wrap(fn):
        checks.append((name, fn))
        return fn
    return wrap


HX = "Hx College"


def state(active, newer=(), listed=None):
    """One college's state from short lists: active and listed hold (code, control number, title), newer the same with the
    course's code of today. The course list holds the Active courses too, as it does."""
    rows = [{"college": HX, "course_code": c, "course_control_number": n, "course_title": t} for c, n, t in active]
    listed = [(HX, n, c, t) for c, n, t in list(active) + list(listed or ())]
    return load.state_codes(rows, [(HX, n, c, t, True) for c, n, t in newer], listed)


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
                hidden = dict(s, stands=then, twins=then_twins.get(college, set()), moves={k: v - set(mine) for k, v in s["moves"].items()})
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
