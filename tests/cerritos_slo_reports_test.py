#!/usr/bin/env python3
"""Guards for the two colleges whose outcomes stand in reports, not in course outlines: Cerritos College, one report a
subject (S880; kb/_course_outcomes_cerritos.py, kb/state_courses.py, the road catalog=cerritos in
kb/_course_outcomes_read.py), and Cañada College, two a department (S881; kb/_course_outcomes_canada.py, catalog=ca_ada).

The failure modes these checks pin: a statement cut at a line or page end, or joined to its neighbor; a course printed
as WGS118* or Auto201 taken for the end of the statement above it; four-year-old outcomes filed under a code the college
has since given to another course, or for a course that already holds newer ones; and a whole read that starts before the
reports were compared with the syllabi. Pure-stdlib python, no network.
"""
import argparse
import contextlib
import gzip
import importlib.util
import io
import json
import os
import re
import shutil
import sys
import tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
KB = os.path.join(ROOT, "kb")


def load(name, path):
    spec = importlib.util.spec_from_file_location(name, os.path.join(ROOT, path))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


reader = load("reader", "kb/_course_outcomes_read.py")
loader = load("loader", "kb/_course_outcomes_load.py")
cer = reader.cerritos_slo
states = cer.states
checks = []


def check(name):
    def wrap(fn):
        checks.append((name, fn))
        return fn
    return wrap


# The report on Women's and Gender Studies, shortened: its lines as pypdf gives them, page by page.
FIRST = """SLO Presentation
Date: 09-15-2022
WGS
ISLO
Civic Engagement
\u2022 Students will develop values and beliefs in their role as a member of local, national and global societies.
Humanities and Social Sciences
WGS
LGBT Studies Certificate
\u2022 Define and articulate the various terms associated with sexual orientation, gender identity and gender expression.
CSLO
ETHN105 - Gender Studies and the Chicana/Latina Experience
\u2022 A. Define Ethnic studies as a field including history, vocabulary, terminology, oppression, power dynamics, and patterns of racial and ethnic interaction.
\u2022 B. Analyze and articulate concepts such as race and racism, racialization, ethnicity, equity, ethno-centrism, eurocentrism, white supremacy, self-
determination, liberation, decolonization, sovereignty, imperialism, settler colonialism, and anti-racism.
\u2022 C.Apply theory and knowledge produced by Latina and Latino American communities to describe the critical events, histories, cultures, intellectual
traditions, contributions, lived-experiences and social struggles of those groups.
\u2022
\u2022
WGS101 - Introduction to Women's and Gender Studies
\u2022 Employ methodologies for studying gender
Page 1 of 4September 15, 2022 6:17 PM
"""
SECOND = """Cerritos College SLO Presentation
\u2022 Demonstrate understanding of the impact of women\u2019s movements
on the law, the workplace
Page 2 of 4September 15, 2022 6:17 PM
"""
THIRD = """Cerritos College SLO Presentation
and the family
WGS118* - History Of Women In Visual
Arts
\u2022 Identify prominent aesthetic, symbolic, and functional features of art related to female subjects, patrons, and artists
Wgs207' - Men and Masculinities
\u2022 1. Explain the various theories on masculinities
\u2022 2. Describe the 3.5 percent rule - and its critics
WGS250` - Directed Studies
LAW52 - Law Office Management
\u2022 Students will learn and use the following computer applications:
1. Applying time keeping systems.
\u2022 2. Preparing a legal calendar.
Page 3 of 4September 15, 2022 6:17 PM
"""
PAGES = [FIRST, SECOND, THIRD]


@check("a report gives its date and every course under CSLO, and nothing of the outcomes of the college or a program")
def _():
    got = cer.report_parse(PAGES)
    assert got["date"] == "2022-09-15" and got["section"], got
    assert [c["code"] for c in got["courses"]] == ["ETHN105", "WGS101", "WGS118", "WGS207", "WGS250", "LAW52"], got
    assert got["strays"] == [], got["strays"]
    assert not any("Civic" in x or "gender expression" in x for c in got["courses"] for x in c["outcomes"])


@check("a statement that wraps at a line end or a page end stays one statement, and each course keeps its own page")
def _():
    by = {c["code"]: c for c in cer.report_parse(PAGES)["courses"]}
    assert by["WGS101"]["outcomes"] == [
        "Employ methodologies for studying gender",
        "Demonstrate understanding of the impact of women\u2019s movements on the law, the workplace and the family"], \
        by["WGS101"]
    assert (by["WGS101"]["page"], by["WGS118"]["page"]) == (1, 3)
    assert by["WGS118"]["title"] == "History Of Women In Visual Arts", by["WGS118"]


@check("GUARD: a course printed with a mark or in small letters (WGS118*, Wgs207', WGS250`) opens its own list")
def _():
    by = {c["code"]: c for c in cer.report_parse(PAGES)["courses"]}
    assert by["WGS118"]["code_printed"] == "WGS118*" and len(by["WGS118"]["outcomes"]) == 1
    assert by["WGS207"]["code_printed"] == "Wgs207'" and by["WGS250"]["outcomes"] == []
    assert cer.COURSE.match("Auto201 - General Motors Engine Repair") and cer.COURSE.match("AED22.06 - Citizenship")
    assert cer.COURSE.match("A&P120 - Introduction to Human Anatomy and Physiology")
    assert not cer.COURSE.match("The course covers 100 - 200 words") and not cer.COURSE.match("COVID-19 - a study")


@check("a list's own letters or numbers go, a list that does not count from its start stays as printed")
def _():
    by = {c["code"]: c for c in cer.report_parse(PAGES)["courses"]}
    assert [x.split()[0] for x in by["ETHN105"]["outcomes"]] == ["Define", "Analyze", "Apply"], by["ETHN105"]
    assert "self-determination, liberation" in by["ETHN105"]["outcomes"][1]
    assert by["WGS207"]["outcomes"][1] == "Describe the 3.5 percent rule - and its critics"
    assert by["LAW52"]["outcomes"] == [
        "Students will learn and use the following computer applications: 1. Applying time keeping systems.",
        "2. Preparing a legal calendar."], by["LAW52"]
    assert cer.unmarked(["A.I. tools are named", "B. Two"]) == ["A.I. tools are named", "B. Two"]
    # The report on Anatomy prints A&P 201's list as A, S, L, E: the letters are complete, so they give the order back.
    assert cer.unmarked(["A. Name", "C. Trace", "B. Find"]) == ["Name", "Find", "Trace"]
    assert cer.unmarked(["A. Name", "C. Trace"]) == ["A. Name", "C. Trace"]
    assert cer.unmarked([]) == []


@check("bullets that carry no text are counted, never filed, and every other bullet is a statement")
def _():
    got = cer.report_parse(PAGES)
    assert (got["bullets"], got["empty_bullets"]) == (12, 2), got
    assert sum(len(c["outcomes"]) for c in got["courses"]) == 10


@check("a course's statements are filed without the placeholder, the second printing and the stray mark, each one counted")
def _():
    kept, left = cer.tidied(["1. Search a patent.", "2. File it.", "Search a patent.", "New SLO", "\u2022 Replace old habits."])
    assert kept == ["1. Search a patent.", "2. File it.", "Replace old habits."], kept
    assert [x["why"] for x in left] == ["printed twice", "a placeholder"], left
    assert cer.tidied(["1. Search a patent.", "2. File it.", "Search a patent."])[0] == ["Search a patent.", "File it."]
    assert cer.tidied(["A. Read.", "B.. Write self- determination and pre- and post-tests."])[0] == [
        "Read.", "Write self-determination and pre- and post-tests."]
    assert cer.tidied(["Describe a new SLO model."]) == (["Describe a new SLO model."], [])
    printed = cer.printed_courses([report("COS", [("COS61A", "Cosmetology", 1, ["New SLO", "Cut."]), ("COS62", "Nails", 1, ["New SLO"])])])[0]
    assert printed["COS61A"]["outcomes"] == ["Cut."] and printed["COS62"]["outcomes"] == []


@check("a report's title ties to today's title for the code: the same, one inside the other, or another course")
def _():
    for printed, today, want in (
            ("INTRO TO WIRELESS NETWORK (Distance Education)", "Introduction to Wireless Networks", "same"),
            ("Survey Of British Literature B: Romantics To The Present",
             "Survey of English Literature B: Romantics to the Present", "same"),
            ("Softball", "Softball, Beginning", "loose"),
            ("Legal Occupational Work Experience", "Legal Work Experience", "loose"),
            ("Music Theory/Musicianship II", "Music Theory/Musicianship 2", "same"),
            ("Elementary Spanish", "Beginning Spanish", "same"),
            ("Elementary Piano I", "Piano I", "loose"),
            # A word the title cuts short is the other title's whole word (COS 61B and COS 63 in the trial's reports).
            ("Intermed Cosmetology II", "Intermediate Cosmetology II", "same"),
            ("Advanced Cosmetology Manipulation", "Advan Cosmetology Manip", "same"),
            ("Intermed Cosmetology II", "Intermediate Cosmetology I", None),
            ("Pipe Welding II", "Pipe Welding III", None),                      # the college moved the number
            ("Automotive Engines", "Ford Automotive Engine Operation and Diagnosis", None),
            ("Advanced Creative Portfolio", "Projects in Publishing", None),
            ("Watercolor", None, "unchecked")):
        assert cer.title_tie(printed, today) == want, (printed, today, cer.title_tie(printed, today))
    # The whole read's own titles: a small L typed for the numeral, the subject's letters, and words cut short.
    for printed, today, code, want in (
            ("IW-Welding I-Reinforcing", "Welding l - Reinforcing", "IWAP 40.10", "same"),
            ("IW - WELDING III", "IW- Welding lll", "IWAP4005", "same"),
            ("IW Reinforcing III", "IW-Reinforcing II", "IWAP 41.03", None),
            ("Dh Clinical Sciences I", "Dental Hygiene Clinical Sciences I", "DH 114", "same"),
            ("Infect Control-Office Emer", "Infection Control and Dental Office Emergencies", "DH 111", "loose"),
            ("Adv Chairside Assisting", "Advanced Chairside Assisting", "DA 63", "same"),
            ("Vocational English for Work", "AED 48.01", "AED 48.01", "unchecked"),
            ("The National Parks", "Geology of the Western National Parks and Monuments", "GEOL 204", None),
            ("Drivetrain Transmissions and Axles", "Ford Manual & Automatic Drivetrain", "AUTO 121", None)):
        assert cer.title_tie(printed, today, code) == want, (code, printed, today, cer.title_tie(printed, today, code))


def course(code, title, **kw):
    return {"code": code, "title": title, "course_id": None, "control_number": None, "named_by": ["cerritos"], **kw}


def report(subject, courses, url=None):
    return {"subject": subject, "url": url or cer.report_urls(subject)[0], "status": 200, "date": "2022-09-15",
            "courses": [{"code": c, "code_printed": c, "title": t, "page": p, "outcomes": o} for c, t, p, o in courses]}


@check("a filled row carries the report's flag, its date, a confidence of 70 and the course's page in the report")
def _():
    reports = [report("PEX", [("PEX100", "Body Conditioning", 4, ["Swim.", "Run."])])]
    row = cer.settle(course("PEX 100", "Body Conditioning"), cer.printed_courses(reports)[0], {"PEX": reports[0]}, {})
    assert row["outcomes"] == ["Swim.", "Run."] and row["shape"] == "list" and "why_none" not in row, row
    assert (row["confidence"], row["flags"]) == (70, ["slo_report_2022", "report_dated_2022_09_15"]), row
    assert row["report"].endswith("/PEX_slo-presentation091522.pdf#page=4") and row["report_date"] == "2022-09-15", row
    assert row["fingerprint"] == loader.fingerprint(row["outcomes"])


@check("a looser tie carries its own flag and a confidence of 60")
def _():
    reports = [report("PEX", [("PEX181", "Softball", 1, ["Bat."]), ("PEX9", "Rowing", 1, ["Row."]),
                              ("PEX22.06", "Yoga", 2, ["Breathe."])])]
    printed, by = cer.printed_courses(reports)[0], {"PEX": reports[0]}
    for c, flag in ((course("PEX 181", "Softball, Beginning"), "title_differs"), (course("PEX 9", None), "title_unchecked"),
                    (course("PEX2206", "Yoga", asked_as="PEX 22.06"), "state_code_lost_decimal"),
                    (course("PEX 22.0", "Yoga", asked_as="PEX 22.06"), "code_lost_trailing_zero")):
        row = cer.settle(c, printed, by, {})
        assert row["outcomes"] and row["confidence"] == 60 and flag in row["flags"], row


@check("GUARD: a code the college has since given to another course, or changed, files nothing and says why")
def _():
    reports = [report("WELD", [("WELD60", "Welding and Metal Fabrication Safety", 2, ["Weld."]),
                               ("WELD61", "Directed Studies", 2, ["Study."]), ("WELD10", "Pipe Welding II", 2, ["Pipe."]),
                               ("WELD11", "Robotics", 2, [])]), report("ART", [])]
    wanted = [course("WELD 160", "Welding and Metal Fabrication Safety"), course("WELD 98", "Directed Studies"),
              course("WELD 99", "Directed Studies"), course("WELD 10", "Pipe Welding III"), course("WELD 11", "Robotics"),
              course("WELD 77", "Blueprints"), course("ART 1", "Drawing"), course("MUS 1", "Harmony")]
    printed = cer.printed_courses(reports)[0]
    today = {cer.key(c["code"]) for c in wanted}
    moved = cer.renumbered_courses(printed, wanted, today)
    assert {k: v["code"] for k, v in moved.items()} == {"WELD160": "WELD60"}, moved    # never the two Directed Studies
    rows = {c["code"]: cer.settle(c, printed, {r["subject"]: r for r in reports}, moved) for c in wanted}
    assert {k: r["why_short"] for k, r in rows.items()} == {
        "WELD 160": cer.RENUMBERED, "WELD 98": cer.NOT_PRINTED, "WELD 99": cer.NOT_PRINTED, "WELD 10": cer.OTHER_COURSE,
        "WELD 11": cer.NO_STATEMENT, "WELD 77": cer.NOT_PRINTED, "ART 1": cer.NO_REPORT, "MUS 1": cer.NOT_ASKED}
    assert all(r["why_none"] and not r["outcomes"] for r in rows.values())
    assert "WELD60" in rows["WELD 160"]["why_none"] and "Pipe Welding II;" in rows["WELD 10"]["why_none"]


@check("of two old numbers with a like title the one with the course's own title is its old number, and AED CR10A is of AED")
def _():
    reports = [report("AB", [("AB56", "Non-Structural Automotive Welding", 1, ["Weld."]),
                             ("AB57", "Structural Automotive Welding", 1, ["Weld it."])]), report("AED", [("AED1", "X", 1, ["Y"])])]
    printed = cer.printed_courses(reports)[0]
    wanted = [course("AB 157", "Structural Automotive Welding"), course("AEDCR10A", "Algebra Credit Recovery A")]
    moved = cer.renumbered_courses(printed, wanted, {"AB157", "AEDCR10A"})
    assert {k: v["code"] for k, v in moved.items()} == {"AB157": "AB57"}, moved
    assert [cer.subject_of(c) for c in ("AED CR10A", "AEDCR1", "CR 1", "A&P 200", "")] == ["AED", "AED", "CR", "A&P", ""]
    row = cer.settle(wanted[1], printed, {"AB": reports[0], "AED": reports[1]}, moved)
    assert row["why_short"] == cer.NOT_PRINTED and "report on AED does" in row["why_none"], row


@check("a course two reports print is taken from its own subject's report, whichever is read first")
def _():
    own, other = report("ETHN", [("ETHN105", "A", 1, ["own"])]), report("WGS", [("ETHN105", "A", 1, ["other"])])
    for reports in ([own, other], [other, own]):
        printed, repeats = cer.printed_courses(reports)
        assert printed["ETHN105"]["outcomes"] == ["own"] and [r["outcomes"] for r in repeats] == [["other"]]


# ---- the courses the read wants ------------------------------------------------------------------------------------

@check("the State's file drops the point and the ampersand, and the Subjects list gives both back by control number")
def _():
    names = states.subject_list(cer.SLUG)
    state = states.state_courses(cer.MIS)
    assert state["CCC000388874"][0] == "AP200" and names["CCC000388874"][0] == "A&P 200", (
        state.get("CCC000388874"), names.get("CCC000388874"))
    listed, _ = states.listed_courses(cer.SLUG, cer.COLLEGE, cer.MIS, [])
    codes = {c["code"] for c in listed}
    assert "A&P 200" in codes and "AP200" not in codes
    assert all(c["named_by"] == [] and c["college_from_file"] and c["college"] == cer.COLLEGE for c in listed)
    assert not {"A&P 200"} & {c["code"] for c in states.listed_courses(cer.SLUG, cer.COLLEGE, cer.MIS, ["A&P 200"])[0]}


@check("GUARD: a course a filed syllabus holds outcomes for is never wanted, whatever way its code is spelled")
def _():
    held = cer.held_outcomes()
    assert len(held) >= 900 and not any(r["outcomes"] == [] for r in held.values()), len(held)
    records = reader.index_mod.record_codes([cer.SLUG])[cer.SLUG]
    wanted = cer.wanted_courses(records, held)
    keys = [cer.key(c["code"]) for c in wanted]
    assert len(keys) == len(set(keys)) and not set(keys) & set(held), len(wanted)
    assert not any(cer.key(c.get("asked_as")) in held for c in wanted)
    assert len(wanted) >= 500
    # The Subjects list, and with it the program's own list, writes IWAP 40.10 as IWAP 40.1: one row, under its spelling.
    by = {c["code"]: c for c in wanted}
    assert by["IWAP 40.1"]["asked_as"] == "IWAP 40.10" and "IWAP4010" not in by, by.get("IWAP 40.1")
    # AED 42.1 is AED 42.10, whose syllabus we hold.
    assert "AED42.10" in held and "AED 42.1" not in by


# ---- the gate and the read -----------------------------------------------------------------------------------------

def args(**kw):
    return argparse.Namespace(**{"trial": 0, "part": 1, "of": 1, "delay": 0, "new_only": False, "catalog": "cerritos", **kw})


def outcome(code, items):
    return {"code": code, "title": "T", "status": 200, "outcomes": items}


@check("the comparison counts right, partly right and wrong, over the courses the title rule takes")
def _():
    printed = cer.printed_courses([report("ART", [
        ("ART1", "Drawing", 1, ["Draw a line.", "Shade a cube."]), ("ART2", "Color", 1, ["Mix.", "Match.", "Blend it well."]),
        ("ART3", "Clay", 1, ["Fire a kiln."]), ("ART4", "Old Thing", 1, ["Wrong course."]), ("ART5", "Ink", 1, ["Blot it."])])])[0]
    held = {"ART1": outcome("ART 1", ["Draw a line", "Shade  a cube."]), "ART2": outcome("ART 2", ["Blend it well.", "Paint."]),
            "ART3": outcome("ART 3", ["Throw a pot on the wheel."]), "ART4": outcome("ART 4", ["New course."]),
            "ART6": outcome("ART 6", ["Never printed."])}
    got = cer.compare(printed, held, {"ART1": "Drawing", "ART2": "Color", "ART3": "Clay", "ART4": "Projects in Publishing"})
    assert (got["compared"], got["all"], got["half_or_more"], got["some"], got["none"]) == (3, 1, 0, 1, 1), got
    assert (got["right"], got["wrong"], got["none_codes"]) == (1, 1, ["ART3"]), got
    assert (got["other_title"], got["other_title_none"]) == (1, 1), got


@check("GUARD: the whole read waits on a trial read by this parser with half or more in common on 75% of 40 courses")
def _():
    with tempfile.TemporaryDirectory() as d:
        assert not cer.held_recall(d)["ok"]
        os.makedirs(os.path.join(d, "trial_7"))
        def trial(compared, right, fp=None):
            with open(os.path.join(d, "trial_7", "read.json"), "w") as f:
                json.dump({"run": "7", "system": cer.SYSTEM, "slugs": cer.SLUG,
                           "parser_fingerprint": fp or cer.parser_fingerprint(),
                           "outcomes_held_before": {"compared": compared, "right": right, "none_codes": []}}, f)
            return cer.held_recall(d)
        assert trial(60, 45)["ok"] and not trial(60, 44)["ok"] and not trial(39, 39)["ok"]
        got = trial(60, 60, "another parser")
        assert not got["ok"] and "another parser" in got["why"], got
        try:
            cer.main(args(), lambda url: 1 / 0, [], out_root=d)
        except SystemExit as exc:
            assert "no whole read before the gate passes" in str(exc)
        else:
            raise AssertionError("a whole read started without its gate")


@check("the read asks the second address when the first answers 404, and stops at the first refusal")
def _():
    asked = []
    def get(url):
        asked.append(url)
        if "/WGS_" in url and "/academics/" in url:
            return {"status": 200, "access": "ok", "pages": PAGES}
        return {"status": 404, "access": "unreachable", "pages": []}
    rep, text, stop = cer.read_report(get, "WGS")
    assert not stop and rep["status"] == 200 and "/academics/" in rep["url"] and len(rep["courses"]) == 6, rep
    assert len(asked) == 2 and text.count("\f") == 2 and [t["status"] for t in rep["tried"]] == [404, 200]
    rep, _, stop = cer.read_report(get, "A&P")
    assert not stop and rep["courses"] == [] and len(rep["tried"]) == 4 and "A%26P_" in rep["tried"][0]["url"], rep
    for answer in ({"status": 403, "access": "blocked"}, {"access": "robots_disallow", "pages": []}):
        _, _, stop = cer.read_report(lambda url: answer, "ART")
        assert stop, answer


@check("a trial files its rows, its parsed reports and their text, and --reparse gives the same rows with no page read")
def _():
    with tempfile.TemporaryDirectory() as d:
        os.makedirs(os.path.join(d, "cerritos_simplesyllabus"))
        with open(os.path.join(d, "cerritos_simplesyllabus", "read_1_p1of1.json"), "w") as f:
            json.dump({"run": "1", "complete": True, "rows": [
                {"code": "WGS 101", "status": 200, "title": "Introduction to Women's and Gender Studies",
                 "outcomes": ["Employ methodologies for studying gender."]}]}, f)
        get = lambda url: ({"status": 200, "access": "ok", "pages": PAGES} if "/WGS_" in url
                           else {"status": 404, "access": "unreachable", "pages": []})
        records = ["WGS 101", "WGS 118", "WGS 207", "LAW 52", "ETHN 105"]
        old = os.environ.pop("GITHUB_RUN_ID", None)
        try:
            assert cer.main(args(trial=1), get, records, reader.settle_lists, d) == 0
        finally:
            if old:
                os.environ["GITHUB_RUN_ID"] = old
        folder = os.path.join(d, "trial_local")
        doc = json.load(open(os.path.join(folder, "read.json")))
        assert doc["complete"] and doc["counts"]["reports_asked"] == 1 and "WGS.txt" in os.listdir(folder), os.listdir(folder)
        codes = {r["code"]: r for r in doc["rows"]}
        assert "WGS 101" not in codes and codes["WGS 118"]["outcomes"], sorted(codes)
        assert "LAW 52" in codes and codes["LAW 52"]["outcomes"], "a course another subject's report prints is filed too"
        assert codes["WGS 118"]["report"].endswith("#page=3")
        before = json.dumps(doc["rows"])
        assert cer.filed_read(folder) and cer.refile(folder, records, reader.settle_lists, d) == 0
        after = json.load(open(os.path.join(folder, "read.json")))
        assert json.dumps(after["rows"]) == before and after["reparsed_at"]


@check("the outcomes reader knows the road: catalog=cerritos runs this read, and --reparse finds its folders")
def _():
    src = open(os.path.join(KB, "_course_outcomes_read.py"), encoding="utf-8").read()
    assert "if a.catalog == cerritos_slo.SLUG:" in src and "return cerritos_main(a)" in src
    assert cer.filed_read(os.path.join(KB, "course_outcomes", "cerritos_simplesyllabus")) is None


# ---- the load ------------------------------------------------------------------------------------------------------

@check("the load posts the filled rows with their flags and confidence and counts every other one with its reason")
def _():
    reports = [report("PEX", [("PEX100", "Body Conditioning", 4, ["Swim.", "Run."]), ("PEX101", "Rowing", 4, ["Row."]),
                              ("PEX102", "Old", 4, ["Old."])])]
    printed, by = cer.printed_courses(reports)[0], {"PEX": reports[0]}
    wanted = [course("PEX 100", "Body Conditioning"),
              {**course("PEX 101", "Rowing"), "named_by": [], "college_from_file": True, "college": cer.COLLEGE},
              course("PEX 102", "Ballet"), course("PEX 103", "Tennis")]
    with tempfile.TemporaryDirectory() as d:
        path = os.path.join(d, "read_9_p1of1.json")
        with open(path, "w") as f:
            json.dump({"run": "9", "system": cer.SYSTEM, "source_kind": cer.SOURCE_KIND, "slugs": cer.SLUG, "part": 1, "of": 1,
                       "complete": True, "collects": ["slo"], "rows": [cer.settle(c, printed, by, {}) for c in wanted]}, f)
        rows, skipped = loader.rows_from([path], cer.FOLDER)
    assert [(r["course_code"], r["college"], r["kind"], r["confidence"]) for r in rows] == [
        ("PEX 100", cer.COLLEGE, "slo", 70), ("PEX 101", cer.COLLEGE, "slo", 70)], rows
    assert rows[0]["flags"] == ["slo_report_2022", "report_dated_2022_09_15"], rows[0]
    assert rows[1]["flags"][-1] == "not_in_program_records", rows[1]
    assert (rows[0]["source_kind"], rows[0]["source_system"]) == ("other", "slo_report")
    assert len(rows) + len(skipped) == len(wanted) and all(s["why"] for s in skipped), skipped


# ---- the filed reads -----------------------------------------------------------------------------------------------

def filed():
    """Every filed Cerritos report read: (folder, the read, its reports, whether it is a trial)."""
    out = []
    base = os.path.join(KB, "course_outcomes")
    for name in sorted(os.listdir(base)):
        folder = os.path.join(base, name)
        path = os.path.isdir(folder) and (name == cer.FOLDER or name.startswith("trial_")) and cer.filed_read(folder)
        if path:
            trial = os.path.basename(path) == "reports.json"
            read = "read.json" if trial else os.path.basename(path).replace("reports_", "read_").replace(".json", "_p1of1.json")
            out.append((folder, json.load(open(os.path.join(folder, read), encoding="utf-8")),
                        json.load(open(path, encoding="utf-8"))["reports"], trial))
    return out


@check("a trial is filed, its gate passes, and every filed outcome stands in the report's text")
def _():
    trials = [x for x in filed() if x[3]]
    assert trials, "no trial of the reports is filed"
    gate = cer.held_recall()
    assert gate["ok"], gate
    for folder, doc, reports, _ in trials:
        texts = {r["subject"]: cer.bare(open(os.path.join(folder, cer.text_name(r["subject"])), encoding="utf-8").read())
                 for r in reports if r["pages"]}
        for r in reports:
            section = open(os.path.join(folder, cer.text_name(r["subject"])), encoding="utf-8").read().split("\nCSLO", 1)[1] \
                if r["pages"] else ""
            assert section.count("\u2022") == r["statements"] + r["empty_bullets"], (r["subject"], section.count("\u2022"))
            for c in r["courses"]:
                for x in [c["code"], c["title"]] + c["outcomes"]:
                    # A page's footer may stand inside a statement that runs over the page's end.
                    assert cer.bare(x) in texts[r["subject"]] or all(
                        cer.bare(w) in texts[r["subject"]] for w in x.split()), (c["code"], x)


@check("a filed read holds no email address, no course that a syllabus holds, and one row a course")
def _():
    held = cer.held_outcomes()
    for folder, doc, reports, _ in filed():
        blob = json.dumps(doc) + json.dumps(reports)
        assert not re.search(r"[\w.]+@[\w.]+\.\w+", blob), folder
        keys = [cer.key(r["code"]) for r in doc["rows"]]
        assert len(keys) == len(set(keys)), folder
        assert not [k for k, r in zip(keys, doc["rows"]) if r["outcomes"] and k in held], folder
        assert all(r["outcomes"] or r["why_none"] for r in doc["rows"]), folder
        assert all(r["confidence"] in (70, 60) and r["flags"][0] == cer.FLAG for r in doc["rows"]), folder


@check("the whole read's rows come from its own filed reports, and its counts add up")
def _():
    for folder, doc, reports, trial in filed():
        printed = cer.printed_courses(reports)[0]
        for r in doc["rows"]:
            if r["outcomes"]:
                got = printed[cer.key(r.get("asked_as") or r["code"])]
                assert r["outcomes"] == got["outcomes"] and r["title_printed"] == got["title"], r["code"]
        c = doc["counts"]
        assert c["filled"] + sum(c["left_empty"].values()) == len(doc["rows"]) == c["wanted"], c
        assert c["reports_asked"] == len(reports), c


# ---- Cañada College: two reports a department, of December 2018 (S881) ------------------------------------------------

can = reader.canada_slo
# The reports on Early Childhood Education and on Kinesiology, shortened: their lines as pypdf gives them (run 53134658857).
ECE_ILO = ["""SLO to ILO Alignment Reports
CAN - 00 - Institutional Learning Outcomes (ILOs)
CAN ILO #1 - Critical Thinking - Select, evaluate, and use information to investigate a point of view, support a conclusion, or engage in problem
solving.
CAN Dept - Early Childhood Education / Child Development
CAN ECE. 191   : Children's Literature
IND Critical Responses: Students will critically read, discuss and interpret texts of children?s literature while formulating and developing independent critical responses
CAN ECE. 191   : Children's Literature
Analytical writing: Write coherent, analytical and original responses to course content.
CAN ECE. 201   : Child Development
Application: SLO 1: Apply developmental theory to data collected in child observations including the use of developmental continuums, surveys, interviews or other
investigative research methodologies.
12/06/2018 Generated by Nuventive Improve Page 1 of 20"""]
ECE_PLO = ["""PLO Alignment Report
CAN Dept - Early Childhood Education / Child Development
C. Critical Reflection: - Critically assess their own teaching and learning experiences through critical thinking and reflection that will
guide and inform their practice
CAN ECE. 191   : Children's Literature
IND Critical Responses - Students will critically read, discuss and interpret texts of children?s literature while formulating and developing independent critical
responses
IND Critical Responses - Students will critically read, discuss and interpret texts of children?s literature while formulating and developing independent critical
responses
CAN ECE. 201   : Child Development
Application - SLO 1: Apply developmental theory to data collected in child observations including the use of developmental continuums, surveys, interviews or
12/12/2018 Generated by Nuventive Improve Page 1 of 45""", """CAN ECE. 201   : Child Development
C. Critical Reflection: - Critically assess their own teaching and learning experiences through critical thinking and reflection that will
guide and inform their practice
other investigative research methodologies.
Application - SLO 1: Apply developmental theory to data collected in child observations including the use of developmental continuums, surveys, interviews or
other investigative research methodologies.
12/12/2018 Generated by Nuventive Improve Page 2 of 45"""]
KINESIOLOGY = ["""CAN ILO #3 - Communication - Use language to effectively convey an idea or a set of facts, including the accurate use of source material and
evidence according to institutional and discipline standards.
CAN Dept - Kinesiology, Athletics, & Dance
CAN FITN 112: Cross Training
CV Fitness: Document cardiovascular fitness
CAN FITN 334.1 - 4: Yoga I - IV
benefits: student will identify three benefits of yoga
CAN FITN 334.1 - 4: Yoga I - IV
philosophy: students will explain the philosophy of yoga
12/06/2018 Generated by Nuventive Improve Page 3 of 9"""]
THEORY = ("SLO 1: Apply developmental theory to data collected in child observations including the use of developmental continuums, "
          "surveys, interviews or other investigative research methodologies.")
RESPONSES = ("Students will critically read, discuss and interpret texts of children's literature while formulating and developing "
             "independent critical responses")
CANADA = os.path.join(KB, "course_outcomes", can.FOLDER)


def canada_report(kind, pages):
    return {"kind": kind, "url": "https://x.example/%s.pdf" % kind, **can.report_parse(pages)}


@check("Cañada: a course holds each outcome once, whole across a page's end, under its heading's code and page")
def _():
    ilo, plo = canada_report("SLOILO", ECE_ILO), canada_report("SLOPLO", ECE_PLO)
    assert (ilo["date"], ilo["repeats"], plo["date"], plo["repeats"]) == ("2018-12-06", False, "2018-12-12", True)
    assert [(c["codes"], c["page"], c["outcomes"]) for c in ilo["courses"]] == [
        (["ECE 191"], 1, ["IND Critical Responses: " + RESPONSES,
                          "Analytical writing: Write coherent, analytical and original responses to course content."]),
        (["ECE 201"], 1, ["Application: " + THEORY])], ilo["courses"]
    assert [c["outcomes"] for c in plo["courses"]] == [["IND Critical Responses - " + RESPONSES], ["Application - " + THEORY]], plo["courses"]
    both = can.printed_courses([plo, ilo])       # the two reports name the same outcomes, and the first kind gives the page
    assert [(c["code"], len(c["outcomes"]), c["date"]) for c in both.values()] == [
        ("ECE 191", 2, "2018-12-06"), ("ECE 201", 1, "2018-12-06")], both


@check("Cañada: a family's heading speaks for each of its courses, and a lost character comes back where it can be one thing")
def _():
    got = can.printed_courses([canada_report("SLOILO", KINESIOLOGY)])
    assert [(c["code"], c["title"]) for c in got.values()] == [("FITN 112", "Cross Training")] + [
        ("FITN 334.%d" % n, "Yoga " + roman) for n, roman in enumerate(("I", "II", "III", "IV"), 1)], got
    assert all(len(c["outcomes"]) == 2 for c in got.values() if c["code"] != "FITN 112")
    for printed, filed in (
            ("situations such as: ? greetings ? asking questions", "situations such as: \u2022 greetings \u2022 asking questions"),
            ("the structure?s characteristics affect a material?s properties", "the structure's characteristics affect a material's properties"),
            ("Who makes the laws, and who enforces them?", None), ("the free energy change, ?G, from enthalpy, ?H", None),
            ("gallery exhibitions? role in society", None)):
        assert can.found_again(printed) == (filed or printed), can.found_again(printed)


@check("Cañada: the title says how sure a row is, two levels of one title are two courses, and a renumbered one says so")
def _():
    for printed, today, tie in (("Art of the 20th Century", "Art of the 20th Century", "same"), ("Engineering Statics", "Statics", "loose"),
                                ("Applied Calculus I", "Business Calculus I", "retitled"), ("Fashion Show Production", None, "unchecked"),
                                ("Anti-Bias Curriculum", "Teaching in a Diverse Society", "unlike"), ("Yoga I", "Yoga II", None)):
        assert can.title_tie(printed, today) == tie, (printed, today, can.title_tie(printed, today))
    course = {"title": "Cross Training", "url": "https://x.example/r.pdf", "page": 3, "date": "2018-12-06", "code": "FITN 112",
              "outcomes": ["CV Fitness: Document cardiovascular fitness"]}

    def row(code, title, printed="Cross Training", former=None):
        return can.settle({"code": code, "title": title, "named_by": [can.SLUG]}, {can.key("FITN 112"): {**course, "title": printed}}, former or {})
    own = row("FITN 112", "Cross Training")
    assert (own["confidence"], own["flags"], own["report"], own["outcomes"]) == (
        55, ["slo_report_2018", "report_dated_2018_12_06"], "https://x.example/r.pdf#page=3", course["outcomes"]), own
    other = row("FITN 112", "Cross Training II", "Cross Training I")
    assert other["outcomes"] == [] and other["why_short"] == can.OTHER_COURSE and "FITN 112" in other["why_none"], other
    new = row("KINE C1001", "Introduction to Cross Training", former={can.key("KINE C1001"): ("FITN112", "Cross Training")})
    assert new["outcomes"] and new["confidence"] == 45 and new["flags"][2:] == [
        "renamed_outline", "renamed_by_control_number", "outline_of:FITN 112"], new
    assert loader.outline_of(new["flags"]) == "FITN 112" and can.RENAMED_FLAGS == [
        loader.RENAMED_OUTLINE, loader.RENAMED_BY[loader.CONTROL_NUMBER]]
    assert row("FITN 113", "Cross Training")["why_short"] == can.NOT_PRINTED


@check("Cañada: a course with a statewide common number is found by the control number the state gave it for life")
def _():
    former = can.former_codes()
    assert {c: former[can.key(c)][0] for c in ("ENGL C1000", "CDEV C1000", "ARTH 102", "MATH C2210")} == {
        "ENGL C1000": "ENGL100", "CDEV C1000": "ECE.201", "ARTH 102": "ART102", "MATH C2210": "MATH251"}, len(former)


@check("Cañada: no line that names a person is filed")
def _():
    page = "CAN Dept - Biology\nDepartment Assessment Coordinator: Pat Example\nCAN BIOL 110 : Principles of Biology\nPrepared by P. Example"
    assert can.clean_pages([page]) == ["CAN Dept - Biology\n%s\nCAN BIOL 110 : Principles of Biology\n%s" % (can.HELD_BACK, can.HELD_BACK)]
    with gzip.open(can.filed_text(CANADA), "rt", encoding="utf-8") as f:
        lines = [x for pages in json.load(f)["texts"].values() for p in pages for x in p.split("\n")]
    assert len(lines) > 3000 and not [x for x in lines if can.PERSON.search(x) and x != can.HELD_BACK]


@check("Cañada: the filed read is what its filed text gives: one row a course, dated, and as sure as its title is")
def _():
    with open(os.path.join(CANADA, "read_53134658857_p1of1.json"), encoding="utf-8") as f:
        filed_doc = json.load(f)
    with tempfile.TemporaryDirectory() as tmp:
        again = os.path.join(tmp, can.FOLDER)
        os.makedirs(again)
        shutil.copy(can.filed_text(CANADA), again)
        with contextlib.redirect_stdout(io.StringIO()):
            assert reader.reparse(again) == 0
        with open(os.path.join(again, "read_53134658857_p1of1.json"), encoding="utf-8") as f:
            doc = json.load(f)
    # A course list that grows adds rows; what stands filed has to come out the same (or --reparse the folder).
    now = {r["code"]: (r["outcomes"], r["report"], r["confidence"], r["flags"]) for r in doc["rows"] if r["outcomes"]}
    then = {r["code"]: (r["outcomes"], r["report"], r["confidence"], r["flags"]) for r in filed_doc["rows"] if r["outcomes"]}
    assert doc["parser_fingerprint"] == filed_doc["parser_fingerprint"] and {c: now.get(c) for c in then} == then
    rows = [r for r in filed_doc["rows"] if r["outcomes"]]
    assert filed_doc["counts"]["courses_printed"] == 340 and len(rows) == filed_doc["counts"]["filled"] == 307, filed_doc["counts"]
    assert len({can.key(r["code"]) for r in filed_doc["rows"]}) == len(filed_doc["rows"])
    assert all(r["flags"][0] == can.FLAG and re.fullmatch(r"report_dated_2018_12_\d\d", r["flags"][1]) and r["confidence"] in (
        55, 45, 35, 25) and r["report"].startswith("https://canadacollege.edu/assessmentsloplo/docs/") for r in rows)
    assert not any(r.get("objectives") for r in filed_doc["rows"])       # the reports print none


@check("Cañada: the road reads its list page and each report once, whole, and a refusal ends the read as incomplete")
def _():
    links = [{"href": "https://canadacollege.edu/assessmentsloplo/docs/1718alignmentreports/%sAlignment_December2018.pdf" % x}
             for x in ("EarlyChildhoodEducation_SLOILO", "EarlyChildhoodEducation_SLOPLO", "Biology_SLOILO", "Chemistry_SLOILO")]
    asked = []

    def get(url):
        asked.append(url)
        return {"status": 403, "access": "blocked"} if "Biology" in url else {
            "status": 200, "access": "ok", "pages": ECE_PLO if "SLOPLO" in url else ECE_ILO}

    def page(url):
        return {"status": 200, "access": "ok", "links": links + links + [{"href": "https://canadacollege.edu/assessmentsloplo/docs/plan.pdf"}]}
    with tempfile.TemporaryDirectory() as tmp, contextlib.redirect_stdout(io.StringIO()):
        try:
            can.main(argparse.Namespace(trial=0, of=1), get, page, ["ECE 191"], out_root=tmp)
        except SystemExit as stop:
            assert "refused: the read stops here, 2 report(s) read" in str(stop), stop
        else:
            raise AssertionError("the read went on after a refusal")
        with open(os.path.join(tmp, can.FOLDER, "read_%s_p1of1.json" % os.environ.get("GITHUB_RUN_ID", "local")), encoding="utf-8") as f:
            doc = json.load(f)
    assert doc["complete"] is False and [u.rsplit("/", 1)[1].split("_")[0] for u in asked] == [
        "EarlyChildhoodEducation", "EarlyChildhoodEducation", "Biology"], asked
    assert next(r for r in doc["rows"] if r["code"] == "ECE 191")["outcomes"], doc["counts"]
    for bad in (argparse.Namespace(trial=10, of=1), argparse.Namespace(trial=0, of=2)):
        try:
            can.main(bad, get, page, [])
        except SystemExit as stop:
            assert "one part and no trial" in str(stop), stop
        else:
            raise AssertionError("a trial or a part was read")
    assert can.filed_text(os.path.join(KB, "course_outcomes", cer.FOLDER)) is None and not cer.filed_read(CANADA)


failed = 0
for name, fn in checks:
    try:
        fn()
        print("ok   -", name)
    except Exception as exc:  # noqa: BLE001 - every check reports, then the file fails
        failed += 1
        print("FAIL -", name, "\n      ", type(exc).__name__, str(exc)[:900])
print("%d of %d checks passed" % (len(checks) - failed, len(checks)))
sys.exit(1 if failed else 0)
