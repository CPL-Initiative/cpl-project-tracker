#!/usr/bin/env python3
"""Guards for the Cerritos College outcomes read (S880): kb/_course_outcomes_cerritos.py, kb/state_courses.py and the
road catalog=cerritos in kb/_course_outcomes_read.py.

The failure modes these checks pin: a statement cut at a line or page end, or joined to its neighbor; a course printed
as WGS118* or Auto201 taken for the end of the statement above it; four-year-old outcomes filed under a code the college
has since given to another course, or for a course that already holds newer ones; and a whole read that starts before the
reports were compared with the syllabi. Pure-stdlib python, no network.
"""
import argparse
import importlib.util
import json
import os
import re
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
    assert cer.unmarked([]) == []


@check("bullets that carry no text are counted, never filed, and every other bullet is a statement")
def _():
    got = cer.report_parse(PAGES)
    assert (got["bullets"], got["empty_bullets"]) == (12, 2), got
    assert sum(len(c["outcomes"]) for c in got["courses"]) == 10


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
                    (course("PEX2206", "Yoga", asked_as="PEX 22.06"), "state_code_lost_decimal")):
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
