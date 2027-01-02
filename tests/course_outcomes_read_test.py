#!/usr/bin/env python3
"""Guards for kb/_course_outcomes_read.py (S374; Sam, Open Asks Sheet 70 card 3).

The read keeps each course's SLOs exactly as printed, by college and course. The
failure modes these checks pin: an outcome reworded or merged with the next
section, a slice that drops or repeats a course, and a read that writes a table.
Pure-stdlib python.
"""
import contextlib
import glob
import gzip
import importlib.util
import inspect
import io
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
spec = importlib.util.spec_from_file_location("reader", os.path.join(ROOT, "kb", "_course_outcomes_read.py"))
reader = importlib.util.module_from_spec(spec)
spec.loader.exec_module(reader)

checks = []


def check(name):
    def wrap(fn):
        checks.append((name, fn))
        return fn
    return wrap


RCCD_LIKE = """Course Outline
Student Learning Outcomes: Upon successful completion of the course, students should be able to demonstrate the following skills:
1. Analyze, explain, solve problems and apply the principles of financial accounting.
2. Identify relevant economic data used in manual and computerized systems.

Course Content:
Lecture topics."""


@check("each outcome is kept exactly as printed, with only its list marker removed, and the next section is left out")
def _():
    got = reader.outcomes_of(RCCD_LIKE)
    assert got["shape"] == "list", got
    assert got["heading"] == "Student Learning Outcomes", got
    assert got["lead"].startswith("Upon successful completion of the course"), got
    assert got["outcomes"] == [
        "Analyze, explain, solve problems and apply the principles of financial accounting.",
        "Identify relevant economic data used in manual and computerized systems."], got


@check("GUARD: a new-only reread asks only for the wanted courses no complete filed read holds SLOs for (#4365)")
def _():
    import tempfile
    with tempfile.TemporaryDirectory() as d:
        def slice_(run, part, of, complete, rows):
            with open(os.path.join(d, "read_%s_p%dof%d.json" % (run, part, of)), "w") as f:
                json.dump({"run": run, "part": part, "of": of, "complete": complete, "rows": rows}, f)
        slice_("10", 1, 2, True, [{"code": "A 1", "course_id": 1, "status": 200, "outcomes": ["x"]},
                                    {"code": "A 2", "course_id": 2, "status": 200, "outcomes": []},        # empty SLO section
                                    {"code": "A 3", "course_id": 3, "status": 503, "outcomes": ["x"]},     # not answered
                                    {"code": "A 6", "course_id": 6, "status": 200, "outcomes": [], "objectives": ["o"]}])
        slice_("10", 2, 2, False, [{"code": "A 4", "course_id": 4, "status": 200, "outcomes": ["x"]}])     # slice stopped
        slice_("99", 1, 1, True, [{"code": "A 5", "course_id": 5, "status": 200, "outcomes": ["x"]}])      # never_load
        os.makedirs(os.path.join(d, "trial_7"))
        have = reader.filed_with_outcomes(d, void={"99"})
        assert set(have) == {("A 1", "1", "")}, have
        wanted = [{"code": "A %d" % i, "course_id": i} for i in range(1, 8)]
        left, counts = reader.new_only(wanted, have)
        assert [c["code"] for c in left] == ["A 2", "A 3", "A 4", "A 5", "A 6", "A 7"], left
        assert counts["wanted_all"] == 7 and counts["already_read"] == 1 and counts["asked"] == 6, counts
        # An objectives-only host counts a course its read printed objectives for.
        assert ("A 6", "6", "") in reader.filed_with_outcomes(d, objectives_count=True, void={"99"})
        # On a shared-code host the same code at another college is another course.
        shared = reader.new_only([{"code": "A 1", "course_id": 1, "row_college": "west"}], have)[0]
        assert len(shared) == 1, shared


@check("GUARD: a new-only reread leaves out a course whose SLOs and objectives are both loaded, from whatever page, and asks "
       "for one that lacks a kind (S881)")
def _():
    # Fresno City's SLOs and objectives came from its class syllabi, so its outline host held no filed read, and a
    # new-only read of its outlines would have asked for all 1,157.
    class Loader:
        posted_on_receipts = staticmethod(lambda: ({("Hx College", "ART1", "slo"), ("Hx College", "ART1", "objective"), ("Hx College", "ART2", "slo"),
                                                    ("Hx College", "ART3", "objective"), ("Zed College", "ART4", "slo"), ("Zed College", "ART4", "objective")}, []))

        @staticmethod
        def college_of(slug):
            if slug == "hx":
                return "Hx College"
            raise SystemExit("no loaded records name the college for %s" % slug)
    keep, reader._loader = reader._loader, lambda: Loader
    reader._posted_kinds.cache_clear()
    try:
        loaded = reader.both_loaded(["hx", "no_records"])
    finally:
        reader._loader = keep
        reader._posted_kinds.cache_clear()
    assert loaded == {("hx", "ART1")}, loaded
    wanted = [{"code": "ART %d" % i, "course_id": i, "report": "https://hx.curriqunet.com/%d" % i, "named_by": ["hx"]} for i in range(1, 5)]
    left, counts = reader.new_only(wanted, {}, {}, loaded)
    assert [c["code"] for c in left] == ["ART 2", "ART 3", "ART 4"], left
    assert counts["already_loaded"] == 1 and counts["already_read"] == 0 and counts["asked"] == 3 and counts["wanted_all"] == 4, counts
    # Two colleges share the outline: it is asked for while either lacks a kind.
    both = [dict(wanted[0], named_by=["hx", "zed"])]
    assert reader.new_only(both, {}, {}, loaded)[0] == both and reader.new_only(both, {}, {}, loaded | {("zed", "ART1")})[0] == []
    # A course a filed read of the host holds is counted as read, never twice.
    counts = reader.new_only(wanted, {reader._read_key(wanted[0]): "10"}, {}, loaded)[1]
    assert counts["already_read"] == 1 and counts["already_loaded"] == 0 and counts["asked"] == 3, counts


FRESNO_ACCTG_19 = """Course Outline Report
ACCTG 19 - Work Experience Education
Objectives
1. Develop and implement a planned program of Cooperative Work Education, which includes new or expanded responsibilities or learning opportunities.
Methods of Instruction
Lecture/Discussion
Course Content
Lecture Content:

Lab Content:

Improvement of Communication Skills
Development of a Positive Work Attitude
Student Learning Outcomes
1. Develop and implement a planned program of Cooperative Work Education, which includes new or expanded responsibilities or learning opportunities.
Diversity, Equity, and Inclusion
Description of approaches faculty may use to accommodate and engage diverse student bodies, advance equitable student outcomes, and promote the inclusion of all students (Title 5 \u00a7 55001).
Description of Approaches

To reduce financial barriers, this course does not use a textbook."""


@check("GUARD: Fresno City's outcomes end where its section on equity begins (S881)")
def _():
    # As printed on report 238 (trial 53005513845): ACCTG 19 prints one outcome and filed six.
    report = "https://fresno.curriqunet.com/Report/Course/GetReport/1?reportId=238"
    row = {"code": "ACCTG 19", "report": report, "status": 200}
    row.update(reader.parse_page("", FRESNO_ACCTG_19, reader.page_system(report), report))
    one = ["Develop and implement a planned program of Cooperative Work Education, which includes new or expanded responsibilities or learning opportunities."]
    assert len(row["outcomes"]) > 1 and "Diversity, Equity, and Inclusion" in row["outcomes"], "the base parse no longer runs on"
    cut = reader.host_outcomes_end(row)
    assert cut["outcomes"] == one == cut["objectives"] and cut["shape"] == "paragraph" and cut["fingerprint"] == reader.fingerprint(one), cut
    other = dict(row, report=report.replace("fresno.", "butte."))
    assert reader.host_outcomes_end(other) == other, "the rule reached another college"
    assert reader.parser_fingerprint("https://fresno.curriqunet.com/") != reader.parser_fingerprint("https://butte.curriqunet.com/")


@check("GUARD: a district outline's SLO groups count as held, each for its own college; an untitled group for every one (S880)")
def _():
    # The San Diego district prints City's, Mesa's and Miramar's SLOs apart, and the row itself files none, so a
    # new-only read counted 0 held and would have asked for every outline. Irvine Valley's groups carry no title.
    import tempfile
    group = lambda title, *outcomes: {"group": title, "outcomes": list(outcomes)}
    rows = [{"code": "A 1", "course_id": 1, "status": 200, "shape": "groups", "outcomes": [], "groups": [group("City", "x"), group("Mesa", "y")]},
            {"code": "A 2", "course_id": 2, "status": 200, "shape": "groups", "outcomes": [], "groups": [group("Mesa", "y")]},
            {"code": "A 3", "course_id": 3, "status": 200, "shape": "groups", "outcomes": [], "groups": [group("City")]},
            {"code": "A 4", "course_id": 4, "status": 200, "shape": "groups", "outcomes": [], "groups": [group(None, "z")]},
            {"code": "A 5", "course_id": 5, "status": 200, "shape": "none", "outcomes": [], "groups": []}]
    with tempfile.TemporaryDirectory() as d:
        json.dump({"run": "10", "part": 1, "of": 1, "complete": True, "rows": rows}, open(os.path.join(d, "read_10_p1of1.json"), "w"))
        have = reader.filed_with_outcomes(d)
    assert set(have) == {("A 1", "1", "", "City"), ("A 1", "1", "", "Mesa"), ("A 2", "2", "", "Mesa"), ("A 4", "4", "")}, have
    # The outline's own host names the groups, so neither the read nor the queue has to pass them.
    asked = lambda *named_by: [c["code"] for c in reader.new_only(
        [{"code": "A %d" % i, "course_id": i, "report": "https://sdccd.curriqunet.com/DynamicReports/%d" % i,
          "named_by": list(named_by)} for i in range(1, 6)], have)[0]]
    assert asked("san_diego_city") == ["A 2", "A 3", "A 5"], asked("san_diego_city")
    assert asked("san_diego_mesa") == ["A 3", "A 5"], asked("san_diego_mesa")
    assert asked("san_diego_city", "san_diego_mesa") == ["A 2", "A 3", "A 5"], "Mesa's SLOs stood in for City's"
    # The loader's own table names the titles, by the college each group loads for.
    assert reader.college_groups("sdccd", ["san_diego_city", "san_diego_mesa"]) == {"san_diego_city": "City", "san_diego_mesa": "Mesa"}
    assert reader.college_groups("cabrillo", ["cabrillo"]) == {}


@check("GUARD: City College of San Francisco's new-only reread asks for the 3 courses #4365 named, never its 1,419 loaded pages")
def _():
    index = json.load(open(os.path.join(ROOT, "kb", "course_outline_index", "index_44696736058.json")))
    courses = reader.wanted_courses(index, ["city_of_san_francisco"])
    have = reader.filed_with_outcomes(os.path.join(ROOT, "kb", "course_outcomes", "ccsf"))
    left, counts = reader.new_only(courses, have)
    assert counts["already_read"] >= 1419 and counts["asked"] == len(left) < 100, counts
    assert not {"BIO 32L", "SC 11L"} - {c["code"] for c in courses} or {"BIO 32L", "SC 11L"} <= {c["code"] for c in left}, left[:5]


@check("GUARD: a read of an index that carries two-part subjects asks for F SC 106 and O H 50, and a filed index asks "
       "for SC 106 as it did (S866n, #5341)")
def _():
    im = reader.index_mod
    subs = im.two_part_subjects(["city_of_san_francisco"])
    rep = lambda i: ["https://ccsf.curricunet.com/DynamicReports/AllFieldsReportByEntity/%d?entityType=Course&reportId=28" % i]
    entries = {"F SC 106": [{"course_id": 12602, "title": "Fire Safety Director", "reports": rep(12602)}],
               "O H 50": [{"course_id": 2, "title": "Introduction to Horticulture", "reports": rep(2)}],
               "SC 106": [{"course_id": 9, "title": "A cut key", "reports": rep(9)}]}
    marked = {"url": "https://ccsf.curricunet.com/", im.DECIMAL_MARK: True, im.TWO_PART_MARK: subs, "index": entries}
    asked = {c["code"] for c in reader.wanted_courses(marked, ["city_of_san_francisco"])}
    assert {"F SC 106", "O H 50"} <= asked and "SC 106" not in asked, sorted(asked)
    assert reader.folded_unread(marked, ["city_of_san_francisco"]) == []
    filed = {"url": "https://ccsf.curricunet.com/", im.DECIMAL_MARK: True, "index": entries}
    asked = {c["code"] for c in reader.wanted_courses(filed, ["city_of_san_francisco"]) if c["named_by"]}   # the records' own asks
    assert asked == {"SC 106"}, sorted(asked)
    # write_index stores the list it keyed with, and nothing for a college with none.
    import tempfile
    rows = [{"CourseId": 12602, "SubjectCode": "F SC", "CourseNumber": "106", "StatusTitle": "Active", "Title": "t"}]
    keep, im.OUT_DIR = im.OUT_DIR, tempfile.mkdtemp()
    try:
        for s_, want in ((tuple(subs), list(subs)), ((), None)):
            im.write_index("https://ccsf.curricunet.com/", {"rows": list(rows)}, {"x": ["F SC 106"]}, 1, subjects=s_)
            out = json.load(open(os.path.join(im.OUT_DIR, "index_%s.json" % os.environ.get("GITHUB_RUN_ID", "local"))))
            assert out.get(im.TWO_PART_MARK) == want, out.get(im.TWO_PART_MARK)
            assert sorted(out["index"]) == (["F SC 106"] if want else ["SC 106"]), sorted(out["index"])
    finally:
        im.OUT_DIR = keep


@check("GUARD: a new-only part past the asked courses files an empty slice marked complete, so the run reads as filed "
       "whole (COBIx on #4770)")
def _():
    import contextlib
    import io
    import tempfile
    index = os.path.join(ROOT, "kb", "course_outline_index", "index_44696736058.json")
    held = reader.OUT_DIR
    with tempfile.TemporaryDirectory() as d:
        # The recall count and queue.json are read from the real folder's copies; the slice is written to the copy.
        for name in os.listdir(held):
            if os.path.isfile(os.path.join(held, name)):
                with open(os.path.join(held, name), "rb") as src, open(os.path.join(d, name), "wb") as dst:
                    dst.write(src.read())
        reader.OUT_DIR = d
        try:
            with contextlib.redirect_stdout(io.StringIO()) as out:
                rc = reader.main(["--index", index, "--slugs", "city_of_san_francisco", "--part", "9000", "--of", "9000",
                                  "--new-only"])
        finally:
            reader.OUT_DIR = held
        assert rc == 0 and "an empty slice is filed complete" in out.getvalue(), out.getvalue()[-400:]
        filed = [f for f in os.listdir(os.path.join(d, "ccsf")) if f.startswith("read_")]
        assert filed == ["read_local_p9000of9000.json"] or len(filed) == 1, filed
        doc = json.load(open(os.path.join(d, "ccsf", filed[0])))
        assert doc["complete"] is True and doc["rows"] == [] and doc["part"] == 9000 and doc["of"] == 9000, doc
        assert doc["slice"] == 0 and doc["new_only"]["asked"] == doc["wanted"] > 0, doc
        assert doc["summary"]["read"] == 0 and doc["summary"]["outcomes"] == 0, doc["summary"]


@check("GUARD: a new-only catalog reread of a college an eLumen guest read loaded stops and says so, never asks for "
       "its whole catalog (S855; De Anza would ask 1,346 pages against a gap of 60)")
def _():
    import tempfile
    out = os.path.join(ROOT, "kb", "course_outcomes")
    assert reader.guest_loaded_only(out, "deanza") == os.path.join(out, "elumen_deanza")
    assert reader.guest_loaded_only(out, "dvc") is None        # a catalog read of its own
    assert reader.guest_loaded_only(out, "nosuchhost") is None  # a first read
    with tempfile.TemporaryDirectory() as d:
        for folder in ("elumen_both", "both"):
            os.makedirs(os.path.join(d, folder))
            open(os.path.join(d, folder, "read_1_p1of1.json"), "w").write("{}")
        assert reader.guest_loaded_only(d, "both") is None     # a catalog read beside the guest read counts its own
    # The read's folder is a temp copy of the guest folder's name alone, so a regression files nothing under kb/.
    held = reader.OUT_DIR
    with tempfile.TemporaryDirectory() as d:
        os.makedirs(os.path.join(d, "elumen_deanza"))
        open(os.path.join(d, "elumen_deanza", "read_1_p1of1.json"), "w").write("{}")
        reader.OUT_DIR = d
        try:
            reader.main(["--catalog", "de_anza", "--new-only"])
        except SystemExit as e:
            msg = str(e)
            assert "no new-only catalog reread" in msg and "elumen_deanza" in msg and "road guest" in msg, msg
        else:
            raise AssertionError("the reread of a guest-loaded college was not stopped")
        finally:
            reader.OUT_DIR = held
        assert not os.path.exists(os.path.join(d, "deanza")), "the stopped read made its folder"


@check("the read workflow passes new_only=1 to the reader as --new-only, on a full read only")
def _():
    y = open(os.path.join(ROOT, ".github", "workflows", "course-outcomes-read.yml")).read()
    assert "s/^new_only=//p" in y and "args+=(--new-only)" in y, "the workflow does not pass new_only"
    assert y.index('args+=(--trial "$trial")') < y.index("args+=(--new-only)"), "new_only must sit on the full-read branch"


TRIAL = os.path.join(ROOT, "kb", "course_outcomes", "trial_38317539422")


def trial_pages():
    import glob
    import gzip
    for path in sorted(glob.glob(os.path.join(TRIAL, "*.html.gz"))):
        yield (os.path.basename(path)[:-8], gzip.open(path, "rt").read(),
               open(path[:-8] + ".txt").read())


@check("on RCCD's outlines the SLOs are read, never the Course Objectives printed before them under the same lead-in")
def _():
    pages = list(trial_pages())
    assert len(pages) == 12, len(pages)
    for name, page_html, text in pages:
        got = reader.outcomes_from_html(page_html)
        assert got and got["shape"] == "list" and got["heading"] == "Student Learning Outcomes", (name, got)
        assert got["lead"].endswith("the following skills:"), (name, got["lead"])
        obj = text[text.index("Course Objectives:"):text.index("Student Learning Outcomes:")]
        for item in got["outcomes"]:
            assert item not in obj, (name, "an objective read as an SLO", item[:80])
        assert reader.outcomes_of(text)["outcomes"][0] == got["outcomes"][0], name
    acc = reader.outcomes_from_html(dict((n, h) for n, h, _ in pages)["ACC_19"])
    assert acc["outcomes"][0] == ("Demonstrate knowledge and ability in preparing income tax returns, "
                                  "through analysis and preparation of financial documents."), acc["outcomes"][0]


@check("an institutional outcome RCCD prints under an SLO is kept as maps_to, not as an SLO")
def _():
    pages = {n: h for n, h, _ in trial_pages()}
    cis = reader.outcomes_from_html(pages["CIS_11"])
    assert len(cis["outcomes"]) == 2 and "Critical Thinking" not in cis["outcomes"], cis
    assert cis["maps_to"] == [[], ["Critical Thinking"]], cis["maps_to"]
    tags = {"Critical Thinking", "Communication Skills", "Information Competency & Technology Literacy"}
    for name, page_html in pages.items():
        assert not tags & set(reader.outcomes_from_html(page_html)["outcomes"]), name


@check("the colleges an integrated outline names as offering the course are read from its College line")
def _():
    texts = {n: t for n, _, t in trial_pages()}
    assert reader.offered_at(texts["ACC_19"]) == ["RIV", "NOR"], reader.offered_at(texts["ACC_19"])
    assert reader.offered_at(texts["CIS_11"]) == ["RIV", "MOV", "NOR"]


@check("a page with no learning outcomes heading at a line start reads none, not a menu item")
def _():
    got = reader.outcomes_of("Home\nCourses, and Student Learning Outcomes are listed below\nCourse Content:\nx")
    assert got["shape"] == "none" and got["outcomes"] == [], got


SD_FIELDS = os.path.join(ROOT, "kb", "course_outcomes", "trial_38350787486")   # All Fields (4)
SD_OUTLINE = os.path.join(ROOT, "kb", "course_outcomes", "trial_38350133448")  # Course Outline Report (493)


def pages_in(folder):
    import glob
    import gzip
    return {os.path.basename(p)[:-8]: (gzip.open(p, "rt").read(), open(p[:-8] + ".txt").read())
            for p in sorted(glob.glob(os.path.join(folder, "*.html.gz")))}


@check("on SDCCD's All Fields report each college's SLOs are kept under its own group, as printed")
def _():
    pages = pages_in(SD_FIELDS)
    assert len(pages) == 12, len(pages)
    geog = reader.groups_from_html(pages["GEOG_101"][0])
    assert [(g["group"], len(g["outcomes"])) for g in geog] == [("Mesa", 4), ("City", 5), ("Miramar", 4)], geog
    assert geog[2]["outcomes"][0].startswith("Compare and Contrast Climate Change: Students will be able"), geog[2]
    libs = reader.groups_from_html(pages["LIBS_101"][0])
    assert libs[1]["outcomes"][2].startswith("Library catalog accessStudents will use"), "as printed, run together"
    phot = reader.groups_from_html(pages["PHOT_100"][0])
    assert [(g["group"], len(g["outcomes"])) for g in phot] == [("City", 5)], "the empty field ahead of the title"
    for name, (page_html, text) in pages.items():
        # The outcomes section only: a college may reuse an objective's words as an SLO
        # (Miramar's HUMA 101), so where a sentence prints decides, not what it says.
        lines = text.split("\n")
        start, stop = lines.index("Student Learning Outcomes"), lines.index("Student Learning Objectives")
        printed = [reader._ws(lines[i + 1]) for i in range(start, stop) if lines[i] == "Outcome Text"
                   and i + 1 < stop and reader._ws(lines[i + 1]) not in ("", "Group Title", "Outcome Text")]
        got = [x for g in reader.groups_from_html(page_html) for x in g["outcomes"]]
        assert got == printed, (name, len(got), len(printed))
        for g in reader.groups_from_html(page_html):
            assert g["fingerprint"] == (reader.fingerprint(g["outcomes"]) if g["outcomes"] else None), name


@check("an SDCCD page that prints objectives only reads no outcomes: All Fields with no group, and the Course Outline Report")
def _():
    fields = pages_in(SD_FIELDS)
    for name in ("AAPI_124", "SDGE_302"):
        got = reader.parse_page(*fields[name])
        assert got["shape"] == "none" and got["groups"] == [] and got["outcomes"] == [], (name, got)
    for name, (page_html, text) in pages_in(SD_OUTLINE).items():
        assert "STUDENT LEARNING OBJECTIVES" in text, name
        got = reader.parse_page(page_html, text)
        assert got["shape"] == "none" and got["outcomes"] == [], (name, got["outcomes"][:2])


@check("RCCD's integrated outline reads as before: no group section, the SLO area")
def _():
    for name, page_html, text in trial_pages():
        got = reader.parse_page(page_html, text)
        slo = {k: v for k, v in got.items() if not k.startswith("objectives")}
        assert "groups" not in got and slo == {**reader.outcomes_from_html(page_html),
                                               "fingerprint": reader.fingerprint(got["outcomes"])}, name


@check("course objectives are read beside the SLOs, each as printed, and end at the next section (Sam, 2026-11-02)")
def _():
    oc = os.path.join(ROOT, "kb", "course_outcomes")
    acc = reader.objectives_of(open(os.path.join(oc, "trial_38317539422", "ACC_19.txt")).read())
    assert acc["objectives"] == ["Prepare State income tax returns for individuals and families with limited income.",
                                 "Prepare Federal income tax returns for individuals and families with limited income."]
    assert acc["objectives_heading"] == "Course Objectives" and acc["objectives_lead"].startswith("Upon successful")
    # The Coast district's numbered list ends before Lecture Content, markers removed.
    cccd = reader.objectives_of(open(os.path.join(oc, "trial_38508460207", "ACCT_C100.txt")).read())
    assert len(cccd["objectives"]) == 17 and cccd["objectives"][0] == "Describe the purpose and process of accounting."
    # SDCCD's two reports print the same objectives: the outline report ends at Section II, the All Fields report
    # keeps each Objective Text field whole (its text breaks CISC 106's long ones across lines).
    for code in ("AAPI_124", "CISC_106", "GEOG_101"):
        a = reader.objectives_of(open(os.path.join(oc, "trial_38350133448", code + ".txt")).read())["objectives"]
        stem = os.path.join(oc, "trial_38350787486", code)
        b = reader.objectives_block(gzip.open(stem + ".html.gz", "rt").read(), open(stem + ".txt").read())
        assert a == b["objectives"], (code, len(a), len(b["objectives"]))
    # Las Positas lists the heading again in its DE section with nothing under it: the first with items wins.
    lp = reader.objectives_of(open(os.path.join(oc, "trial_41595084107", "AF_1.txt")).read())
    assert lp["objectives"][-1].startswith("Perform methods of aerobic assessment"), lp["objectives"][-1]
    assert reader.objectives_of("Student Learning Outcomes:\n1. Do a thing.\nCourse Content:\nx")["objectives"] == []


@check("the slices cover every wanted course once")
def _():
    idx = json.load(open(os.path.join(ROOT, "kb", "course_outline_index", "index_38313849383.json")))
    courses = reader.wanted_courses(idx, ["riverside_city", "moreno_valley", "norco"])
    # The index counted 1,605 wanted courses when it was built (2026-10-12). A record filed since may name a course
    # the index already holds an outline for: S759's lookup read filed five Norco programs with no closed list, and
    # they name six noncredit courses (DFT 862 and 863, MAN 856 and 857, PDS 816 and 817), 1,611 in all. The count
    # never falls below the index's own; the slices below cover whatever the records want, once each.
    assert len(courses) >= idx["wanted_with_outline"], (len(courses), idx["wanted_with_outline"])
    of = 4
    seen = [c["code"] for part in range(1, of + 1) for i, c in enumerate(courses) if i % of == part - 1]
    assert sorted(seen) == sorted(c["code"] for c in courses) and len(seen) == len(set(seen))


@check("the read and the load run only when the pushed trigger file differs from main's (a merge of main starts nothing)")
def _():
    for name, trigger in (("course-outcomes-read.yml", "kb/course_outcomes/.run"),
                          ("course-outcomes-load.yml", "kb/course_outcomes/.load")):
        text = open(os.path.join(ROOT, ".github", "workflows", name)).read()
        jobs = text.split("\njobs:\n", 1)[1]
        assert jobs.startswith("  gate:\n"), name
        assert "git fetch -q --depth=1 origin main" in jobs and ("git diff --quiet FETCH_HEAD -- %s" % trigger) in jobs, name
        for job in re.findall(r"^  ([a-z_-]+):\s*$", jobs, re.M):
            if job != "gate":
                assert re.search(r"needs: \[?[^\n]*\bgate\b", jobs.split("\n  %s:\n" % job, 1)[1]), (name, job)
        assert "needs.gate.outputs.go == '1'" in jobs, name


@check("an eLumen college's index names each course's catalog page the way its program pages link it")
def _():
    # College page read 38504338656 (S387): Cabrillo's Astronomy A.S. links ASTRO 8A
    # at 2026-2027/course/astro8a, and the content call for astro3 printed the course.
    ix = reader.elumen_index("cabrillo")
    assert ix["url"].startswith("https://cabrillo.elumenapp.com/catalog/2026-2027/"), ix["url"]
    want = {c["code"]: c for c in reader.wanted_courses(ix, ["cabrillo"])}
    assert want["ASTRO 8A"]["report"] == ("https://api-prod.elumenapp.com/catalog/sites/publish/content/"
                                          "2026-2027,course,astro8a?tenant=cabrillo.elumenapp.com"), want["ASTRO 8A"]
    assert want["ASTRO 8A"]["named_by"] == ["cabrillo"]
    assert reader.host_slug(ix["url"]) == "cabrillo"
    mjc = {c["code"]: c for c in reader.wanted_courses(reader.elumen_index("modesto_junior"), ["modesto_junior"])}
    assert mjc["AG 115"]["report"].endswith("/2026-2027,course,ag115?tenant=mjc.elumenapp.com"), mjc["AG 115"]
    # Palo Verde moved to an Acalog catalog for 2026-2027 (the census of 2026-10-18; S449,
    # S451), so its course pages are no longer eLumen's and the reader says so.
    try:
        reader.elumen_index("palo_verde")
    except SystemExit as exc:
        assert "names no eLumen catalog" in str(exc), exc
    else:
        raise AssertionError("palo_verde reads an Acalog catalog now; the eLumen index must refuse it")


EL_MJC = os.path.join(ROOT, "kb", "course_outcomes", "trial_38505894485")   # Modesto: SLO: over a list
EL_CAB = os.path.join(ROOT, "kb", "course_outcomes", "trial_38506174617")   # Cabrillo: a lead-in over a table


def filed(folder, stem):
    import gzip
    return (gzip.open(os.path.join(folder, stem + ".html.gz"), "rt").read(),
            open(os.path.join(folder, stem + ".txt")).read())


@check("an eLumen course page's outcomes are read from its Learning Outcomes box, as printed (Modesto's list)")
def _():
    got = reader.parse_page(*filed(EL_MJC, "ADJU_201"), "elumen")
    assert got["parsed_from"] == "html" and got["heading"] == "Learning Outcomes" and got["lead"] is None, got
    assert got["outcomes"] == [
        "Describe the origin and history of the Criminal Justice system in the United States.",
        "Explain the functions of the police, courts, and corrections in the United States.",
        "Define the concept of crime and the major theories of criminal behavior."], got


@check("Cabrillo's table rows are outcomes with their numbers removed, its lead-in is kept, and the next accordion's Toggle is never an outcome")
def _():
    got = reader.parse_page(*filed(EL_CAB, "ACCT_151A"), "elumen")
    assert got["parsed_from"] == "html", got
    assert got["lead"] == "Upon successful completion of this course, students should be prepared to:", got
    assert got["outcomes"] == [
        "Analyze and synthesize information necessary to complete the full accounting cycle.",
        "Construct fully classified financial statements for a sole proprietorship in a service and/or "
        "merchandise business."], got
    for folder in (EL_MJC, EL_CAB):
        for name in os.listdir(folder):
            if name.endswith(".html.gz"):
                g = reader.parse_page(*filed(folder, name[:-8]), "elumen")
                assert g["parsed_from"] == "html" and g["outcomes"], (folder, name)
                assert not any(re.match(r"toggle|\d+\.", o, re.I) for o in g["outcomes"]), (name, g["outcomes"])


@check("a Coast district college's index names each course's outline of record by its code, filed under the district")
def _():
    # Page read 50934432836 (S860): Orange Coast's outline list links STAT C1000 at /orange-coast/courses/stat-c1000/,
    # and the shared /courses/ address answers 404 for it (read 50931913799, 90 of 90).
    oc = {c["code"]: c for c in reader.wanted_courses(reader.catalog_index("orange_coast"), ["orange_coast"])}
    assert oc["STAT C1000"]["report"] == "https://catalog.cccd.edu/orange-coast/courses/stat-c1000/", oc["STAT C1000"]
    assert oc["STAT C1000"]["alt_reports"] == ["https://catalog.cccd.edu/courses/stat-c1000/"], oc["STAT C1000"]
    # College page read 38507237083 (S387): Coastline's ACCT C116 at /courses/acct-c116/, now the second address.
    ix = reader.catalog_index("coastline_community")
    want = {c["code"]: c for c in reader.wanted_courses(ix, ["coastline_community"])}
    assert want["ACCT C116"]["report"] == "https://catalog.cccd.edu/coastline/courses/acct-c116/", want["ACCT C116"]
    assert ix["host"] == "cccd" and reader.page_system(want["ACCT C116"]["report"]) == "courseleaf"
    assert reader.page_system(reader.catalog_index("cabrillo")["url"]) == "elumen"


@check("⭐ a read also asks for the State's Active-program courses its index holds and no record names, each once and for its own "
       "college (Sierra's DES 10, never asked for since December 10); a code under another title is left with the reason (S881)")
def _():
    ix = json.load(open(os.path.join(ROOT, "kb", "course_outline_index", "index_48632195826.json")))
    asked = reader.wanted_courses(ix, ["sierra"])
    codes = [c["code"] for c in asked]
    des = {c["code"]: c for c in asked}["DES 0010"]
    assert len(codes) == len(set(codes)) and des["named_by"] == [] and des["college_from_file"] is True, des
    assert (des["college"], des["college_slug"]) == ("Sierra College", "sierra") and des["report"] in ix["index"]["DES 0010"][0]["reports"], des
    records = {reader.srweb.state.key(c) for c in reader.index_mod.record_codes(["sierra"])["sierra"]}
    only_state = [c for c in asked if c.get("college_from_file")]
    assert only_state and not [c for c in only_state if reader.srweb.state.key(c["code"]) in records], "a course a record names is asked for once, as before"
    other = {"DES 0010": [dict(ix["index"]["DES 0010"][0], title="History of the Silent Film")]}
    got, left = reader.state_listed({"url": ix["url"], "index": other}, ["sierra"])
    assert got == [] and [(x["college"], x["code"]) for x in left] == [("sierra", "DES 0010")] and "another title" in left[0]["why"], (got, left)
    assert [c for c in reader.wanted_courses(dict(ix, listed=[]), ["sierra"]) if c.get("college_from_file")] == [], "a route with its own list keeps to it"
    assert reader.state_listed(ix, ["no_such_college"]) == ([], []), "a college the State's files do not hold adds none"
    assert reader.state_listed(dict(ix, url="https://lan.curriqunet.com/"), ["sierra"]) == ([], []), "a shared host's rows are one college's each"
    closed = {"DES 0010": [dict(ix["index"]["DES 0010"][0], reports=[], withheld={reader.public_reports.NOT_PUBLIC: [25]})]}
    got, left = reader.state_listed({"url": ix["url"], "index": closed}, ["sierra"])
    assert got == [] and [x["why"] for x in left] == [reader.public_reports.WHYS[0]], "an outline the host keeps closed is named, never asked for"


CRAFTON, VALLEY, SHARED_LIST = "Crafton Hills College", "San Bernardino Valley College", "https://craftonhills.curriqunet.com/"


def shared_entry(course_id, college=None, report=343):
    return {"course_id": course_id, "title": "Small Group Communication", "proposal_type": "New Course",
            "reports": ["%sDynamicReports/AllFieldsReportByEntity/%d?entityType=Course&reportId=%d" % (SHARED_LIST, course_id, report)],
            **({reader.outline_colleges.KEY: college} if college else {})}


def shared_index(index, **more):
    return {"url": SHARED_LIST, reader.public_reports.PUBLIC_ONLY: True, "index": index,
            "rows_seen": {"client_labels": {VALLEY: 6273, CRAFTON: 4101, "client 57": 2}}, **more}


@check("⭐ GUARD: where two colleges share a list, a read takes the outline the list names for its college, never the first under "
       "that number, and names each code that only the other college holds (S881)")
def _():
    own = reader.outline_colleges.own
    ix = shared_index({"COMM 140": [shared_entry(7101, VALLEY), shared_entry(8411, CRAFTON, 337)], "BUSAD 100": [shared_entry(7102, VALLEY)]})
    first = {c["code"]: c["report"] for c in reader.wanted_courses(ix, ["crafton_hills"])}
    assert "/7101?" in first["COMM 140"] and "BUSAD 100" in first, "without the rule the read opens the other college's outline: %s" % first
    for slug, comm in (("crafton_hills", "/8411?"), ("san_bernardino_valley", "/7101?")):
        mine, why = own(ix, [slug])
        got = {c["code"]: c for c in reader.wanted_courses(mine, [slug])}
        assert why is None and comm in got["COMM 140"]["report"] and got["COMM 140"][reader.outline_colleges.KEY] in (CRAFTON, VALLEY), (slug, why, got)
        assert ("BUSAD 100" in got) == (slug == "san_bernardino_valley"), (slug, sorted(got))
    left = reader.other_college_unread(own(ix, ["crafton_hills"])[0], ["crafton_hills"])
    assert [(x["college"], x["code"]) for x in left] == [("crafton_hills", "BUSAD 100")] and VALLEY in left[0]["why"], left
    assert reader.other_college_unread(own(ix, ["san_bernardino_valley"])[0], ["san_bernardino_valley"]) == []


@check("⭐ GUARD: a read refuses an index that does not say whose outline each row of a shared list is, and a list that names "
       "another college alone (S881)")
def _():
    whose = reader.outline_colleges
    says = lambda *a: whose.why_not(*a) or "the read may go on"     # noqa: E731
    bare = {"COMM 140": [shared_entry(7101), shared_entry(8411, None, 337)]}
    assert whose.FRESH in says(shared_index(bare), ["crafton_hills"])
    assert whose.why_not(shared_index(bare, client="^%s$" % CRAFTON), ["crafton_hills"]) is None, "its client line took that college's rows alone"
    assert whose.FRESH in says(dict(shared_index(bare), rows_seen=None), ["crafton_hills"], [shared_index({})]), "another index of the host names the two"
    by_hand = [{"code": "COMM 140", "report": shared_entry(8411)["reports"][0], "named_by": ["crafton_hills"]}]
    named = {"COMM 140": [shared_entry(8411, CRAFTON)]}
    assert whose.FRESH in says(shared_index(named, courses=by_hand), ["crafton_hills"]), "a list made by hand names the college too"
    assert whose.why_not(shared_index(named, courses=[dict(by_hand[0], **{whose.KEY: CRAFTON})]), ["crafton_hills"]) is None
    assert "apart" in says(shared_index(named), ["crafton_hills", "san_bernardino_valley"]), "one college a read"
    ana = dict(shared_index({"COMM 140": [shared_entry(1, "Santa Ana")]}), url="https://sac.curriqunet.com/", rows_seen={"client_labels": {"Santa Ana": 1902}})
    assert "none under santiago_canyon" in says(ana, ["santiago_canyon"]) and whose.why_not(ana, ["santa_ana"]) is None
    district = dict(ana, url="https://rccd.curriqunet.com/", index={}, rows_seen={"client_labels": {"Riverside Community College District": 9}})
    assert whose.why_not(district, ["norco", "riverside_city", "moreno_valley"]) is None, "a district's list serves each of its colleges"
    unnamed = lambda host: {"url": "https://%s/" % host, "index": bare}
    assert whose.why_not(unnamed("sac.curriqunet.com"), ["santa_ana"]) is None and whose.FRESH in says(unnamed("sac.curriqunet.com"), ["santiago_canyon"])
    assert [whose.why_not(unnamed(h), [s]) for h, s in (("frc.curriqunet.com", "feather_river"), ("laspositas.curriqunet.com", "las_positas"),
                                                       ("sdccd.curriqunet.com", "san_diego_mesa"))] == [None] * 3, "a host with the college's own name"


@check("⭐ GUARD: the two November indexes that gave 332 courses another college's outline are refused before any page is asked for (S881)")
def _():
    from types import ModuleType

    def opens():
        raise AssertionError("the read went on to open a browser")
    stand_in, held = ModuleType("playwright.sync_api"), {k: sys.modules.get(k) for k in ("playwright", "playwright.sync_api")}
    stand_in.sync_playwright = opens        # so no site is asked for a page even where the guard is gone
    sys.modules.update({"playwright": ModuleType("playwright"), "playwright.sync_api": stand_in})
    try:
        # Crafton Hills' list names two colleges, and its November index does not say whose each row is. The list at
        # sac.curriqunet.com names Santa Ana alone, as the index of January 1, 2027 shows.
        for name, slug, why in (("index_44477383894.json", "crafton_hills", reader.outline_colleges.FRESH),
                                ("index_44253588454.json", "santiago_canyon", "lists its outlines under Santa Ana and none under santiago_canyon")):
            try:
                with contextlib.redirect_stdout(io.StringIO()):
                    reader.main(["--index", os.path.join(ROOT, "kb", "course_outline_index", name), "--slugs", slug, "--part", "9000", "--of", "9000"])
            except SystemExit as stop:
                assert "no read" in str(stop) and why in str(stop), (name, str(stop))
            else:
                raise AssertionError("%s was read for %s" % (name, slug))
    finally:
        for k, v in held.items():
            sys.modules.pop(k) if v is None else sys.modules.update({k: v})


@check("⭐ a course the State's file alone names keeps its college through an outcomes-only host's filed row, and a new-only reread "
       "leaves it out once both kinds are loaded for that college (S881)")
def _():
    c = {"code": "ACCT 57", "title": "Accounting with QuickBooks", "course_id": 1, "named_by": [], "college": "City College of San Francisco",
         "college_slug": "city_of_san_francisco", "college_from_file": True, "control_number": "CCC000000001",
         "report": "https://ccsf.curricunet.com/DynamicReports/AllFieldsReportByEntity/1?entityType=Course&reportId=28"}
    filed = reader.file_row(dict(c, status=200, page_title="a name the page prints", shape="list", outcomes=["Record a sale"]))
    row = reader.keep_college(dict(filed), c)
    assert "college" not in filed and "page_title" not in row and {k: row[k] for k in c} == c, row
    assert reader.keep_college({"code": "ACCT 57"}, {"code": "ACCT 57", "named_by": ["city_of_san_francisco"]}) == {"code": "ACCT 57"}
    assert "keep_college(rows[-1], course)" in inspect.getsource(reader.main), "the read puts it back on every filed row"
    assert reader.asked_for(c) == ["city_of_san_francisco"] and reader.asked_for(dict(c, named_by=["laney"])) == ["laney"]
    key = reader._course_key.fold(reader._course_key.raw_key("ACCT 57"))
    left, n = reader.new_only([c], {}, {}, {("city_of_san_francisco", key)})
    assert left == [] and n["already_loaded"] == 1, n
    assert reader.new_only([c], {}, {}, {("laney", key)})[0] == [c], "another college's text settles nothing here"


CCCD = os.path.join(ROOT, "kb", "course_outcomes", "trial_38508460207")   # Coastline: outlines of record


@check("a Coast district outline's SLOs are the list under Course Level Student Learning Outcome(s), never its objectives")
def _():
    got = reader.parse_page(*filed(CCCD, "ACCT_C100"), "courseleaf")
    assert got["parsed_from"] == "html" and got["heading"] == "Course Level Student Learning Outcome(s)", got
    assert got["outcomes"] == [
        "Complete an accounting cycle for sole proprietorship according to Generally Accepted Accounting Principles (GAAP).",
        "Analyze and record in applicable journals, post to a general ledger, and prepare financial statements: "
        "Statement of Income, Statement of Owner's Equity, and Balance Sheet.",
        "Generate and record payroll-related transactions in accordance with state and federal laws and regulations."], got
    # A common course number the district files elsewhere answers 404: no outcomes, never a guess.
    assert reader.parse_page(*filed(CCCD, "ARTH_C1100"), "courseleaf")["outcomes"] == []


@check("a CourseLeaf list's first item 'Course outcomes:' is the lead, never outcome 1 (Golden West, S665)")
def _():
    # COBIx on #3389: 3 live Golden West SLO rows (CS G154, ACCT G212, BUS G121) filed it as their first outcome.
    page = ("<div><h3>Course Level Student Learning Outcome(s)</h3><ol><li>Course Outcomes:</li>"
            "<li>Apply complex data storage mechanisms.</li><li>Develop programs that use abstract data structures.</li>"
            "</ol><h3>Course Content</h3></div>")
    got = reader.parse_page(page, "", "courseleaf")
    assert got["lead"] == "Course Outcomes:" and got["outcomes"] == [
        "Apply complex data storage mechanisms.", "Develop programs that use abstract data structures."], got
    # A real outcome that ends in a colon (Orange Coast's MUS A111) stays an outcome.
    real = "Create 2 musical compositions that demonstrate competency in the following techniques:"
    page2 = ("<div><h3>Course Level Student Learning Outcome(s)</h3><ol><li>%s</li><li>Mix a track.</li></ol></div>" % real)
    got2 = reader.parse_page(page2, "", "courseleaf")
    assert got2["lead"] is None and got2["outcomes"][0] == real, got2


@check("the read workflow hands a catalog= (or elumen=) line to the reader in place of an index")
def _():
    wf = open(os.path.join(ROOT, ".github", "workflows", "course-outcomes-read.yml")).read()
    assert "catalog=$(sed -n 's/^catalog=//p' kb/course_outcomes/.run)" in wf
    assert "elumen=$(sed -n 's/^elumen=//p' kb/course_outcomes/.run)" in wf and "catalog=${catalog:-$elumen}" in wf
    assert 'args=(--catalog "$catalog")' in wf


@check("the read loads pages only and never addresses the database")
def _():
    src = open(os.path.join(ROOT, "kb", "_course_outcomes_read.py")).read()
    assert not re.search(r"supabase|/rest/v1|\.rpc\(|PATCH|execute_sql|SUPABASE_", src, re.I), "database address"


SAC = os.path.join(ROOT, "kb", "course_outcomes", "trial_41436124244")   # Santa Ana: report 267, plain fields


@check("Santa Ana's outline prints its SLO heading alone in a section, and the text reader reads the list after it (S549)")
def _():
    got = reader.parse_page(*filed(SAC, "ASL_110"), "curriqunet")
    assert got["lead"] == "At the conclusion of this course, the student should be able to:", got
    assert got["outcomes"] == [
        "Students will utilize American Sign Language to express and receive information about a variety of topics "
        "at a beginner level.",
        "Students will demonstrate accuracy and proficiency in the use of learned structures and vocabulary.",
        "Students will differentiate the unique cultural aspects of American Deaf culture from the unique cultural "
        "aspects of other cultures."], got
    pharm = reader.parse_page(*filed(SAC, "PHAR_048"), "curriqunet")
    assert len(pharm["outcomes"]) == 8 and not any("Course Objectives" in x for x in pharm["outcomes"]), pharm


CUESTA = os.path.join(ROOT, "kb", "course_outcomes", "trial_42573515439")  # All Fields outline, S616


@check("Cuesta's All Fields outline: the SLO block reads though another section holds a data list, and only the labeled lines are objectives")
def _():
    pages = pages_in(CUESTA)
    assert len(pages) == 12, len(pages)
    for name, (page_html, text) in pages.items():
        assert reader.groups_from_html(page_html) is None, name
        got = reader.parse_page(page_html, text)
        lines = text.split("\n")
        start = lines.index("Student Learning Outcomes")
        stop = next(i for i in range(start + 1, len(lines)) if lines[i].strip() == "Course Content")
        printed = [x.strip() for x in lines[start + 1:stop] if x.strip()]
        assert got["outcomes"] == printed, (name, len(got["outcomes"]), len(printed))
        labeled = [x for x in lines if x.startswith("Objective ")]
        assert len(got["objectives"]) == len(labeled), (name, len(got["objectives"]), len(labeled))
        assert not any(x in ("Written/Typed Homework", "Term or Other Papers") for x in got["objectives"]), name


@check("Las Positas' lead-in 'Upon the completion of this course, ...' is the lead, never the first outcome (S664)")
def _():
    # COBIx on #3386: 505 live Las Positas SLO rows filed the lead-in as outcome 1. The filed trial page is the case.
    folder = os.path.join(ROOT, "kb", "course_outcomes", "trial_41595084107")
    text = open(os.path.join(folder, "AF_1.txt")).read()
    page = gzip.open(os.path.join(folder, "AF_1.html.gz"), "rt").read()
    for got in (reader.outcomes_of(text), reader.parse_page(page, text, "curriqunet")):
        assert got["lead"] == "Upon the completion of this course, the student should be able to:", got["lead"]
        assert got["outcomes"][0] == "Compare and contrast various methods of evaluating exercise intensity.", got
        assert len(got["outcomes"]) == 3, got["outcomes"]
    # A full-sentence outcome that opens like a lead-in stays an outcome when a lead-in already stands.
    got = reader.outcomes_of("Student Learning Outcomes\nUpon the completion of this course, the student should be "
                             "able to:\nStudents will be able to swim.\nCourse Content:\nx")
    assert got["outcomes"] == ["Students will be able to swim."], got


CHABOT = os.path.join(ROOT, "kb", "course_outcomes", "trial_44258605342")


@check("Chabot's 'Measurable Objectives:' are its objectives and '3. Student Learning Outcomes' its SLOs, never the "
       "objectives filed as SLOs (S681, trial 44258605342)")
def _():
    # A real Chabot page (All Fields report 347). The reader before S681 read 0 objectives here and filed the six
    # Measurable Objectives as the SLOs, because the numbered SLO heading did not match and the lead-in did.
    text = open(os.path.join(CHABOT, "ADMJ_40.txt")).read()
    page = gzip.open(os.path.join(CHABOT, "ADMJ_40.html.gz"), "rt").read()
    got = reader.parse_page(page, text, "curriqunet")
    assert got["objectives_heading"] == "Measurable Objectives", got["objectives_heading"]
    assert got["objectives_lead"] == "Upon completion of this course, the student should be able to:", got
    assert got["objectives"] == [
        "critically analyze and describe the juvenile justice system and its context in the criminal justice system;",
        "apply California laws pertaining to juvenile delinquency and dependency to case studies;",
        "critically distinguish between delinquency, status offenses, and dependency;",
        "critically analyze the distinctions between adult and juvenile justice systems;",
        "critically evaluate constitutional protections extended to juveniles through judicial decisions;",
        "critically appraise and analyze juvenile court dispositions.",
    ], got["objectives"]
    assert got["heading"] == "Student Learning Outcomes", got["heading"]
    assert got["lead"] == "Upon the completion of this course, the student should be able to:", got["lead"]
    assert got["outcomes"] == [
        "analyze and explain the distinctions between adult and juvenile justice systems;",
        "apply California laws pertaining to juvenile delinquency and dependency to case studies;",
        "explain constitutional protections extended to juveniles through judicial decisions.",
    ], got["outcomes"]
    # Every filed Chabot page: both kinds, neither one standing in for the other.
    d = json.load(open(os.path.join(CHABOT, "read.json")))
    assert len(d["rows"]) == 12
    for row in d["rows"]:
        stem = re.sub(r"[^A-Za-z0-9]+", "_", row["code"])
        g = reader.parse_page(gzip.open(os.path.join(CHABOT, stem + ".html.gz"), "rt").read(),
                              open(os.path.join(CHABOT, stem + ".txt")).read(), "curriqunet")
        assert g["heading"] == "Student Learning Outcomes" and g["outcomes"], (row["code"], g["heading"])
        assert g["objectives_heading"] == "Measurable Objectives" and g["objectives"], row["code"]
        # The two lists may share a line as printed (ADMJ 40 prints one in both), never the whole list.
        assert g["outcomes"] != g["objectives"], row["code"]
        assert row["outcomes"] == g["outcomes"] and row["objectives"] == g["objectives"], ("reparse", row["code"])
    # A numbered heading keeps its words without the number; an objectives heading's lead-in is never an SLO heading.
    got = reader.outcomes_of("Measurable Objectives:\nUpon completion of this course, the student should be able "
                             "to:\nswim;\nCourse Content:\nx")
    assert got["outcomes"] == [] and got["shape"] == "none", got


PERALTA_RECALL = os.path.join(ROOT, "kb", "course_outcomes", "peralta_recall.json")
PERALTA_SHAPE = os.path.join(ROOT, "kb", "course_outline_index", "shape_45025388165.json")
PERALTA_INDEX = os.path.join(ROOT, "kb", "course_outline_index", "index_45025388165.json")
PERALTA_SLUGS = ["laney", "merritt", "college_of_alameda", "berkeley_city"]
LAN = "https://lan.curriqunet.com/DynamicReports/AllFieldsReportByEntity/%d?entityType=Course&reportId=416"
_lspec = importlib.util.spec_from_file_location("load", os.path.join(ROOT, "kb", "_course_outcomes_load.py"))
load = importlib.util.module_from_spec(_lspec)
_lspec.loader.exec_module(load)
STAFF = "Pat Q. Example"


def _sec(name: str, body: str) -> str:
    return ('<div class="rendered-section row section-body meta-renderable meta-section"><div class="col-md-12">'
            '<div class="h4 section-name"><span class="bold">%s</span></div></div><div class="col-md-12"><div '
            'class="row"><div class="meta-field"><div class="field-value"><div class="querytext-result-row '
            'display-block">%s</div></div></div></div></div></div>' % (name, body))


def peralta_page(college: str, slos: list, objectives: str, logo_attrs: str | None = None) -> str:
    """An Outcome Outline page in report 416's shape (shape trial 45026998155): the college logo, an Originator
    field, the Exit Skills objectives, each SLO in bold with its methods after a break, and the CB data elements."""
    logo = logo_attrs if logo_attrs is not None else 'class="college-logo" src="/x.png" title="%s"' % college
    slo = "".join("<li><b>%s</b><br>%s</li>" % (o, m) for o, m in slos)
    return ('<html><body><div class="college-logo-wrapper"><img %s></div><h1 class="report-title h1">Outcome '
            'Outline</h1>%s%s%s%s</body></html>' % (
                logo, _sec("Originator:", STAFF), _sec("Student Performance Objectives (Exit Skills):", objectives),
                _sec("STUDENT LEARNING OUTCOMES:", '<ol style="list-stype-type: decimal;">%s</ol>' % slo),
                _sec("", "<table><tr><th>CB 004:</th><td>D - Credit - Degree Applicable</td></tr></table>")))


def _ol(items: list) -> str:
    return '<ol style="list-style-type: decimal;">%s</ol>' % "".join("<li>%s</li>" % i for i in items)


# Shape trial 45026998155's five pages in their counted shape: (course id, college slug, printed college, SLOs,
# objectives), the counts in peralta_recall.json.
PERALTA_PAGES = [(22154, "merritt", "Merritt College", 3, 4), (22262, "berkeley_city", "Berkeley City College", 3, 4),
                 (22279, "college_of_alameda", "College of Alameda", 3, 6), (22604, "laney", "Laney College", 3, 8),
                 (19484, "berkeley_city", "Berkeley City College", 2, 3)]


def _peralta_rows() -> list[dict]:
    """The five pages read as read_courses files them: read_one's base parse, then apply_sections."""
    rows = []
    for cid, slug, college, n_slo, n_obj in PERALTA_PAGES:
        code = "ART 024" if cid == 19484 else "ART 001"
        page = peralta_page(college, [("Outcome %d of %s." % (i, college), "exam, essay") for i in range(n_slo)],
                            _ol(["Objective %d of %s." % (i, college) for i in range(n_obj)]))
        r = {"code": code, "title": "Art", "course_id": cid, "report": LAN % cid, "named_by": [slug],
             "row_college": slug, "status": 200}
        r.update(reader.parse_page(page, "", reader.page_system(r["report"]), r["report"]))
        rows.append(reader.apply_sections(reader.file_row(r), page))
    return rows


@check("Peralta: a shared code is read once per college, each from the row its proposal type names; the 21 codes a "
       "college's records name that the index holds only under another college are named, never read (S703)")
def _():
    got = reader.wanted_courses(json.load(open(PERALTA_SHAPE)), PERALTA_SLUGS)
    assert sorted((c["code"], c["row_college"]) for c in got) == [
        ("ART 001", "berkeley_city"), ("ART 001", "college_of_alameda"), ("ART 001", "laney"), ("ART 001", "merritt"),
        ("ART 024", "berkeley_city")], got
    assert all(c["named_by"] == [c["row_college"]] for c in got)
    assert len({reader.page_stem(c) for c in got}) == 5
    other = {"url": "https://example.curriqunet.com/", "index": json.load(open(PERALTA_SHAPE))["index"]}
    once = reader.wanted_courses(other, PERALTA_SLUGS)
    assert [c["code"] for c in once] == ["ART 001", "ART 024"] and not any("row_college" in c for c in once), once
    assert reader.shared_code_unread(other, PERALTA_SLUGS) == []
    full = json.load(open(PERALTA_INDEX))
    unread = reader.shared_code_unread(full, PERALTA_SLUGS)
    read_pairs = {(c["row_college"], c["code"]) for c in reader.wanted_courses(full, PERALTA_SLUGS)}
    # The list follows the colleges' filed records: 21 at S703, and it grows when a new record names a code the index
    # holds only under another college (22 since Merritt's 33054 Psychology A.A.-T, #5456, 2026-12-25, which turned
    # main red on the fixed count). The floor is S703's count; the rule is that none of them is read.
    assert len(unread) >= 21 and not {(u["college"], u["code"]) for u in unread} & read_pairs, len(unread)
    assert {u["college"] for u in unread} == set(PERALTA_SLUGS)


@check("Peralta's Outcome Outline parses by its sections, as counted off shape trial 45026998155's pages (5 of 5): "
       "the bold outcome without its assessment methods, no CB data element, the Exit Skills objectives, and the "
       "college the page prints; the row files no page text and no Originator")
def _():
    want = {"%s | %s" % ("ART 024" if cid == 19484 else "ART 001", college): {"course_id": cid, "slo": s, "objective": o}
            for cid, _slug, college, s, o in PERALTA_PAGES}
    rows = {reader.recall_key(r): r for r in _peralta_rows()}
    assert set(rows) == set(want), sorted(rows)
    for key, eye in want.items():
        r = rows[key]
        assert r["course_id"] == eye["course_id"] and r["college_printed"] == key.split(" | ")[1], key
        assert (len(r["outcomes"]), len(r["objectives"])) == (eye["slo"], eye["objective"]), (key, r)
        assert not any(o.startswith("CB 0") or "exam" in o for o in r["outcomes"]), r["outcomes"]
        assert r["fingerprint"] == reader.fingerprint(r["outcomes"]) and \
            r["objectives_fingerprint"] == reader.fingerprint(r["objectives"]), key
        assert STAFF not in json.dumps(r) and set(r) <= set(reader.OUTCOMES_ONLY_KEYS), sorted(r)
    assert reader.section_host(LAN % 1) and reader.outcomes_only(LAN % 1) and \
        not reader.section_host("https://saddleback.curriqunet.com/DynamicReports/AllFieldsReportByEntity/1")


@check("Peralta's objectives keep their whole item: a bold word inside one, a line break inside one, and paragraph "
       "items with no list each file as printed; an SLO keeps its bold outcome and drops the methods after its break "
       "(second reader on 206e481a)")
def _():
    def objectives(body):
        return reader.sections_from_html(peralta_page("Laney College", [("Explain X.", "exam")], body))["objective"]
    assert objectives(_ol(["Analyze <strong>primary</strong> sources"]))["items"] == ["Analyze primary sources"]
    assert objectives(_ol(["Compare A<br>and B"]))["items"] == ["Compare A and B"]
    assert objectives("<p>Describe X.</p><p>Explain Y.</p><p>  </p><p>Apply Z.</p>")["items"] == [
        "Describe X.", "Explain Y.", "Apply Z."]
    slo = reader.sections_from_html(peralta_page("Laney College", [("Explain <i>X</i>.", "exam, essay")], ""))["slo"]
    assert slo["items"] == ["Explain X."], slo
    plain = reader.sections_from_html(
        peralta_page("Laney College", [], "").replace("<ol style=\"list-stype-type: decimal;\"></ol>",
                                                      _ol(["Explain X.<br>exam, essay"])))["slo"]
    assert plain["items"] == ["Explain X."], plain


@check("printed_college reads the college-logo image's title among other classes and in either quote; a page with "
       "no college logo prints none")
def _():
    assert reader.printed_college('<img src="/a.png" class="college-logo" title="Laney College">') == "Laney College"
    assert reader.printed_college("<img class='wide college-logo' title='College of Alameda'>") == "College of Alameda"
    assert reader.printed_college('<img class="college-logo-wrapper" title="Not It"><img class="logo" title="X">') \
        is None
    assert reader.printed_college("<img class=\"college-logo\" title=\"Merritt &amp; College\">") == \
        "Merritt & College"


@check("Peralta's excerpt log covers the SLO and Exit Skills sections and names no person: the Originator line sits "
       "outside both")
def _():
    host = "lan.curriqunet.com"
    text = ("Outcome Outline\nOriginator:\t" + STAFF + "\nStudent Performance Objectives (Exit Skills):\nDescribe X.\n"
            "Explain Y.\nCourse Content:\nLecture.\nSTUDENT LEARNING OUTCOMES:\nExplain X.\nexam, essay\n"
            "CB 004:\tD - Credit - Degree Applicable\n")
    assert reader.excerpt_key(LAN % 1) == host
    assert reader.slo_excerpt(text, host) == ["Explain X.", "exam, essay"]
    assert reader.objectives_excerpt(text, host) == ["Describe X.", "Explain Y."]
    assert STAFF not in reader.excerpt_log("ART 001", reader.slo_excerpt(text, host), host)


@check("the Peralta section parse moves lan.curriqunet.com's parser fingerprint alone: every other host keeps "
       "2629a09a, read_courses (which applies it) is among lan's parts, and no section part is in the base parse "
       "(d-lan-parse-parts-in-lan-fingerprint-only-s703)")
def _():
    base = "2629a09aeac9be1183829d0cea92009f"
    for host in (None, "saddleback.curriqunet.com", "https://riohondo.curriqunet.com/", "ccsf.curricunet.com",
                 "sdccd.curriqunet.com", "https://rccd.curriqunet.com/Report/Course/GetReport/1?reportId=97"):
        assert reader.parser_fingerprint(host) == base, (host, reader.parser_fingerprint(host))
    lan = reader.parser_fingerprint(LAN % 1)
    assert lan != base and lan == reader.parser_fingerprint("lan.curriqunet.com"), lan
    assert "read_courses" in reader.SECTION_PARTS and not set(reader.SECTION_PARTS) & set(reader.PARSER_PARTS)
    other = {"report": "https://saddleback.curriqunet.com/x", "status": 200, "outcomes": ["Kept."]}
    assert reader.apply_sections(other, "<div class=\"rendered-section\"></div>") is other


@check("rows_recall counts a shared-code host's rows by code and printed college, so one code's four pages are four "
       "counted rows, never one")
def _():
    import tempfile
    rows = _peralta_rows()
    want = {"slugs": ",".join(PERALTA_SLUGS), "pages": {
        reader.recall_key(r): {"slo": len(r["outcomes"]), "objective": len(r["objectives"]), "by": "fixture",
                               "from": "the fixture page", "at": "2026-11-22T13:28:47Z"} for r in rows}}
    with tempfile.TemporaryDirectory() as tmp:
        os.makedirs(os.path.join(tmp, "trial_7"))
        json.dump({"parser_fingerprint": reader.parser_fingerprint(LAN % 1), "slugs": want["slugs"], "rows": rows},
                  open(os.path.join(tmp, "trial_7", "read.json"), "w"))
        path = os.path.join(tmp, "count.json")
        json.dump(dict(want, trial="7", parser_fingerprint=reader.parser_fingerprint(LAN % 1)), open(path, "w"))
        got = reader.rows_recall(path, tmp, host="lan.curriqunet.com")
    assert got["pages"] == 5 and got["right"] == 5 and not got["wrong"], got


@check("Peralta's gate: trial 45030224450's count by eye opens the full read for the four colleges together, 11 of 12 "
       "(ARTH C1100 files 'Part 2' as an objective), and never for one college's slugs alone")
def _():
    want = json.load(open(PERALTA_RECALL))
    assert reader.recall_path("lan.curriqunet.com", want["slugs"]) == PERALTA_RECALL
    assert want["parser_fingerprint"] == reader.parser_fingerprint("lan.curriqunet.com")
    rc = reader.recall_for("lan.curriqunet.com", want["slugs"], json.load(open(PERALTA_INDEX)))
    assert rc["ok"] and rc["pages"] == 12 and rc["right"] == 11, rc
    assert [w[0] for w in rc["wrong"]] == ["ARTH C1100 | Laney College"], rc["wrong"]
    assert not reader.recall_for("lan.curriqunet.com", "laney")["ok"]


@check("Peralta: a shared code's rows go to the college its page prints, never the code's other colleges; a page "
       "that prints another college whose records name the code goes to that college; one that prints none, or a "
       "college whose records do not name the code, loads nothing (S703)")
def _():
    import tempfile
    rows = _peralta_rows()
    with tempfile.NamedTemporaryFile("w", suffix=".json", delete=False) as f:
        json.dump({"run": "45026998155", "system": "curriqunet", "rows": rows}, f)
    got, skipped = load.rows_from([f.name], "lan")
    by = {}
    for r in got:
        by.setdefault((r["course_code"], r["kind"]), []).append(r["college"])
    for kind in ("slo", "objective"):
        assert sorted(by[("ART 001", kind)]) == ["Berkeley City College", "College of Alameda", "Laney College",
                                                  "Merritt College"], by
        assert by[("ART 024", kind)] == ["Berkeley City College"], by
    laney = next(r for r in got if r["college"] == "Laney College" and r["course_code"] == "ART 001"
                 and r["kind"] == "objective")
    assert len(laney["outcomes"]) == 8 and laney["source_url"] == LAN % 22604
    assert not skipped, skipped
    swap = [dict(r) for r in rows]
    m = next(r for r in swap if r["course_id"] == 22154)
    m.update(college_printed="Laney College", named_by=["laney", "merritt"])
    next(r for r in swap if r["course_id"] == 19484).update(college_printed="Merritt College")
    next(r for r in swap if r["course_id"] == 22279).update(college_printed=None)
    with open(f.name, "w") as g:
        json.dump({"run": "45026998155", "system": "curriqunet", "rows": swap}, g)
    got, skipped = load.rows_from([f.name], "lan")
    cols = sorted({(r["course_code"], r["college"], r["source_url"].split("/")[-1].split("?")[0]) for r in got})
    assert cols == [("ART 001", "Berkeley City College", "22262"), ("ART 001", "Laney College", "22154"),
                    ("ART 001", "Laney College", "22604")], cols
    why = {s["course_id"]: s["why"] for s in skipped}
    assert why == {19484: "the page prints Merritt College, whose records do not name the code",
                   22279: "the page prints no college"}, why
    os.unlink(f.name)


@check("a renamed eLumen course is read once, under the code its page prints, and the old code is named in not_read")
def _():
    # S878n: Diablo Valley's 2026-2027 catalog serves BIOSC 116 as BIOL 116 and ECON 220 as ECON C2002. The pages at
    # the old addresses answered 200 with nothing in them (39 of 61 in read 49486489981), and the SLOs were already
    # live under the new codes, so a read of the new page under the old code would file them twice.
    import tempfile
    pages = reader.renamed_pages("diablo_valley", "DVC2026-2027Catalog")
    assert len(pages) >= 20 and pages["BIOSC 116"]["page_code"] == "BIOL 116", len(pages)
    assert pages["ECON 220"]["page_code"] == "ECON C2002" and pages["BIOSC 101"]["path"] == "biolc1001"
    # Another catalog year, another college, or no file: nothing is renamed.
    assert reader.renamed_pages("diablo_valley", "DVC2027-2028Catalog") == {}
    assert reader.renamed_pages("cabrillo", "2026-2027") == {}
    assert reader.renamed_pages("diablo_valley", "DVC2026-2027Catalog", os.path.join(tempfile.gettempdir(), "no_such_file.json")) == {}
    ix = reader.elumen_index("diablo_valley")
    want = {c["code"]: c for c in reader.wanted_courses(ix, ["diablo_valley"])}
    assert "BIOSC 116" not in want and "ECON 220" not in want, "the old code's empty address is not asked for"
    assert want["BIOL 116"]["report"].endswith("/DVC2026-2027Catalog,course,biol116?tenant=dvc.elumenapp.com"), want["BIOL 116"]
    assert want["ECON C2002"]["report"].endswith(",course,econc2002?tenant=dvc.elumenapp.com")
    # A code the pages did not resolve keeps its own address and stays in the read (PLUMB 114: the hunt row holds it).
    assert want["PLUMB 114"]["report"].endswith(",course,plumb114?tenant=dvc.elumenapp.com"), want["PLUMB 114"]
    unread = reader.renamed_unread(ix)
    assert len(unread) == len(ix["renamed"]["diablo_valley"]) >= 20, len(unread)
    by = {u["code"]: u for u in unread}
    assert by["BIOSC 116"]["college"] == "diablo_valley" and by["BIOSC 116"]["page_code"] == "BIOL 116"
    assert "BIOL 116" in by["BIOSC 116"]["why"] and "Formerly BIOSC-116 (26-27)" in by["BIOSC 116"]["why"], by["BIOSC 116"]
    # Every skipped old code has its new code in the read, so no course leaves it.
    assert all(u["page_code"] in want for u in unread), [u for u in unread if u["page_code"] not in want]
    # A college with no list keeps every record code and carries no "renamed" key.
    cab = reader.elumen_index("cabrillo")
    assert "renamed" not in cab and reader.renamed_unread(cab) == []


@check("an old code stays in the read when the records do not name the new code too")
def _():
    # The skip is safe only when the course is still read under its new code. With a list that names a new code no
    # record holds, the old code keeps its own address.
    import tempfile
    real = json.load(open(reader.RENAMED_PAGES))
    real["colleges"]["diablo_valley"]["pages"] = {"PLUMB 114": {"path": "plmb114", "page_code": "PLMB 114",
                                                                "formerly_line": "Formerly PLUMB-114 (26-27)"}}
    keep = reader.RENAMED_PAGES
    with tempfile.NamedTemporaryFile("w", suffix=".json", delete=False) as f:
        json.dump(real, f)
    try:
        reader.RENAMED_PAGES = f.name
        ix = reader.elumen_index("diablo_valley")
        assert "renamed" not in ix and "PLUMB 114" in ix["index"] and "BIOSC 116" in ix["index"], sorted(ix)[:5]
    finally:
        reader.RENAMED_PAGES = keep
        os.unlink(f.name)


@check("the renamed-page finder reads the old code from the linked page itself and never drops a code it cannot place")
def _():
    spec2 = importlib.util.spec_from_file_location("renamed", os.path.join(ROOT, "kb", "_elumen_renamed_course_pages.py"))
    b = importlib.util.module_from_spec(spec2)
    spec2.loader.exec_module(b)
    course = ('<h2 class="order-1">BIOL 116 - Human Biology</h2><p id="description">Explores biology.&lt;br /&gt;\n'
              'Formerly BIOSC-116 (26-27)</p><h4>Student Learning Outcomes</h4><ol><li>Explain.</li></ol>')
    facts = b.page_facts(course)
    assert facts == {"page_code": "BIOL 116", "page_title": "Human Biology", "formerly": "BIOSC 116",
                     "formerly_line": "Formerly BIOSC-116 (26-27)", "slo_heading": True}, facts
    assert b.page_facts("")["formerly"] is None
    sources = [{"control_number": "1", "codes_found": ["BIOSC116", "SOCIO120", "ADJUS280"],
                "source": {"url": "https://x.elumenapp.com/catalog/C/program/a-s-fall-2026"}},
               {"control_number": "2", "codes_found": ["HORT110"], "source": {"url": "https://x.elumenapp.com/catalog/C/program,b"}},
               {"control_number": "3", "codes_found": [], "source": None}]
    asked = []

    def fetch(kind, slug):
        asked.append((kind, slug))
        if kind == "program":
            return '<a href="C/course/biol116">BIOL116</a><a href="C/course/adjus280">x</a><a href="C/course/geol140">y</a>'
        return course if slug == "biol116" else "<h2>GEOL 140 - Environmental Geology</h2>Student Learning Outcomes"
    got = b.resolve(["BIOSC 116", "PLUMB 114", "SOCIO 120"], sources, fetch)
    assert asked == [("program", "a-s-fall-2026"), ("course", "biol116"), ("course", "geol140")], asked  # adjus280 is a record's own code
    assert list(got["pages"]) == ["BIOSC 116"] and got["pages"]["BIOSC 116"]["path"] == "biol116", got
    assert got["not_found"] == {"no_link_on_a_program_page_that_prints_it": ["SOCIO 120"],
                                "printed_by_no_program_page": ["PLUMB 114"]}, got
    # The sister course's page never stands in: ECON C2001 prints "Formerly ECON-221", so it cannot place ECON 220.
    sister = '<h2>ECON C2001 - Principles of Microeconomics</h2>Formerly ECON-221 (26-27) Student Learning Outcomes'
    got2 = b.resolve(["ECON 220"], [{"codes_found": ["ECON220"], "source": {"url": "https://x/catalog/C/program/e"}}],
                     lambda kind, slug: '<a href="C/course/econc2001">x</a>' if kind == "program" else sister)
    assert got2["pages"] == {} and got2["not_found"]["no_link_on_a_program_page_that_prints_it"] == ["ECON 220"], got2
    filed = json.load(open(os.path.join(ROOT, "kb", "reference", "elumen_renamed_course_pages.json")))["colleges"]
    for slug, e in filed.items():
        named = set(e["pages"]) | {c for v in e["not_found"].values() for c in v}
        assert len(named) == len(e["pages"]) + sum(len(v) for v in e["not_found"].values()), slug
        assert e["catalog"] and e["host"].endswith("elumenapp.com") and e["read_at"], slug
        for code, pg in e["pages"].items():
            m = b.FORMERLY.search(pg["formerly_line"])
            assert m and "%s %s" % (m.group(1), m.group(2)) == code and pg["slo_heading"] is True, (slug, code, pg)
            assert pg["path"] == b.path_of(pg["page_code"]) != b.path_of(code), (slug, code, pg)
    dvc = filed["diablo_valley"]
    assert len(dvc["pages"]) + sum(len(v) for v in dvc["not_found"].values()) == 39, "every one of the 39 empty codes is placed or listed"


# ── A heading filed as an outcome (S880; kb/_course_outcomes_headings.py) ────────────────────────────────────────────
# Every form the live table held on 2026-12-29 (715 lines in 700 rows), as printed.
HEADINGS = ["Course Outcomes", "Course outcomes", "Course Outcome", "Couse Outcomes", "Course Objectives",
            "COURSE OBJECTIVES", "Course Objectives Continued", "Course Student Learning Outcomes:", "Learning Outcomes",
            "Outcomes", "Outcomes:", "OUTCOMES", "Objective:", "SLO:", "SLOs:", "SLO's:", "SLO\u2019s:", "CSLOs", "ILOs",
            "STUDENT LEARNING OUTCOMES", "STUDENT LEARNING OUTCOMES:", "Student Learning Outcomes (SLOs):",
            "Student Learning Objectives (SLO\u2019s):", "Student Learning", "Expected SLO Performance"]
# Lines of the same table that name outcomes, objectives or SLOs and say something: short statements and topics, the
# tails of wrapped sentences, and headings that say which lines follow them.
STATEMENTS = ["Restate course SLOs.", "Evaluate outcomes", "Explain student learning outcomes", "Assess student learning.",
              "Identify course objectives", "Patient outcomes", "Marketing objectives", "Outcome of the War",
              "Same as SLOs.", "No SLO available", "outcome.", "outcomes.", "LAB OBJECTIVES", "For SLO-1:",
              "Base Course: Course Objectives", "Part 2: Objectives"]
SISKIYOUS = os.path.join(ROOT, "kb", "course_outcomes", "trial_44477390239")
REDWOODS = os.path.join(ROOT, "kb", "course_outcomes", "trial_43817157271")
SEQUOIAS = os.path.join(ROOT, "kb", "course_outcomes", "trial_48489860497")


def module(name, *path):
    spec_ = importlib.util.spec_from_file_location(name, os.path.join(ROOT, *path))
    mod = importlib.util.module_from_spec(spec_)
    spec_.loader.exec_module(mod)
    return mod


def read_again(folder, code):
    """A filed trial page down the reader's own road: (the base parse, the row the read files). settle_row reads the
    page's HTML for the tenants whose outcomes are the first list after their heading, and no other page's."""
    row = next(r for r in json.load(open(os.path.join(folder, "read.json")))["rows"] if r["code"] == code)
    page_html, text = filed(folder, reader.page_stem(row))
    parsed = {**{k: row[k] for k in ("code", "report", "status")},
              **reader.parse_page(page_html, text, reader.page_system(row["report"]), row["report"])}
    rows = [parsed]
    reader.settle_row(rows, {**parsed, "_text": text, "_html": page_html})
    return parsed, rows[-1]


@check("a line that is only a section heading leaves the list, in every form the table held; a short statement stays")
def _():
    missed = [x for x in HEADINGS if not reader.heading_only(x)]
    taken = [x for x in STATEMENTS + ["", None] if reader.heading_only(x)]
    assert not missed and not taken, (missed, taken)
    settle_headings = reader._headings.settle_headings   # the heading rule by itself
    for head in HEADINGS:
        got = settle_headings({"outcomes": [head] + STATEMENTS, "shape": "list", "maps_to": None, "objectives": []})
        assert got["outcomes"] == STATEMENTS and got["heading_rule"] == {"slo": [head]}, (head, got)
    # No such line is live: a topic in small letters stays, and the same words closed by a colon are a heading.
    assert not reader.heading_only("Learning objectives") and reader.heading_only("Learning objectives:")
    row = {"outcomes": STATEMENTS, "shape": "list", "maps_to": None, "objectives": STATEMENTS}
    assert settle_headings(row) is row, "a row with no heading is the row itself"
    # What each outcome maps to moves with it, and a list left with one line is a paragraph.
    got = settle_headings({"outcomes": ["ILOs", "Weld a joint."], "shape": "list", "maps_to": [None, "ILO 1"]})
    assert (got["outcomes"], got["maps_to"], got["shape"]) == (["Weld a joint."], ["ILO 1"], "paragraph"), got


# (the line as printed, the course it stands on, what is left of it). S880, 2026-12-29: about 3,200 live lists open each
# outcome with its own label, and a page that numbers the outcomes prints it twice.
LABELED = [
    ("ACCT 120 SLO1 - Post entries", "ACCT 120", "Post entries"), ("CSLO # 2. Weigh evidence", "HIST 1", "Weigh evidence"),
    ("CSLO 2: CSLO 1: Write", "ENGL 1", "Write"), ("ES\xa0121\xa0SLO1 - Name the parts", "ES 121", "Name the parts"),
    ("ELDV\xa07300 SLO1 - Read a map", "ELDV 7300", "Read a map"), ("Art 105,\xa0SLO 1: Draw a form", "ART 105", "Draw a form"),
    ("MAT_138 SLO2 _ Solve for x", "MAT 138", "Solve for x"), ("NC SLO1: Speak up", "ESL 902", "Speak up"),
    ("NURS166 SLO2 - 2.\tIntegrate care", "NURS 166", "Integrate care"), ("VOCE 7310 SLO1 - Greet a guest", "ECSN 7310", "Greet a guest"),
    ("SLO #1The students should compare works", "MUSI 112", "The students should compare works"),
    ("ENG181/CIS181 SLO 1 - Draft a page", "CIS 181", "Draft a page"), ("Student Learning Outcome 3: Compare plans", "BUS 1", "Compare plans"),
    # and these stay: a sentence, a range, another course's number, an objective's own numbering
    ("SLO 1 and 2 are met", "MATH 1", None), ("Outcome 1 - 3: Students add", "MATH 1", None),
    ("ACCT110 SLO1 - Post entries", "ACCT 105", None), ("Use the snake_case names of files", "CIS 1", None),
    ("Objective 1a: Name the parts", "BIO 1", None), ("Outcomes of a trial are weighed", "LAW 1", None),
]


@check("the label before an outcome leaves its line; a sentence, a range and another course's number stay as printed")
def _():
    import _course_outcomes_headings as headings
    wrong = []
    for line, code, left in LABELED:
        n, _ = headings.label_end(line, code)
        if line[n:] != (line if left is None else left):
            wrong.append((line, line[n:]))
    assert not wrong, wrong
    row = {"code": "ACCT 120", "outcomes": ["ACCT 120 SLO1 - Post entries", "SLO2:", "Close the books"], "groups": []}
    cut = headings.settle_lists(dict(row))
    assert cut["outcomes"] == ["Post entries", "Close the books"] and len(cut["labels_off"]["slo"]) == 2, cut
    other = headings.settle_lists({"code": "ACCT 105", "outcomes": ["ACCT110 SLO1 - Post entries"], "groups": []})
    assert other["outcomes"] == ["ACCT110 SLO1 - Post entries"] and other["other_course_labels"], other
    assert headings.other_course_marks(None, None) == (75, ["label_names_another_course"])


# A page's broken letters, as the live table held them on 2026-12-29, and lines no letter of which changes.
BROKEN = [
    ("SC Resident\u00e2\u20ac\u2122s Rights\u00e2\u20ac. Health", "SC Resident\u2019s Rights\u201d. Health"),
    ("the Person\u00e2\u20acTMs Face", "the Person\u2019s Face"), ("of \u00e2\u20ac\u0153CPR\u00e2\u20ac, DNR", "of \u201cCPR\u201d, DNR"),
    ("Code \u00e2\u20ac\u201c Building", "Code \u2013 Building"), ("instruction\u00e2\u20ac\u2039.", "instruction."),
    ("r\u00c3\u00a9l\u00c3\u00a8v\u00c3\u00a9, cha\u00c3\u00aen\u00c3\u00a9", "r\u00e9l\u00e8v\u00e9, cha\u00een\u00e9"),
    ("wax Cutting 3,\u00c2\u00bc\" strips", "wax Cutting 3,\u00bc\" strips"), ("Title 22).\u00c3\u201a Understand", "Title 22). Understand"),
    ("\u00c3\u201aGE", "\u00c2GE"), ("small sauce \u00c2 -Compare", "small sauce -Compare"), ("Title 22.\u00c2 Know", "Title 22. Know"),
    ("S\u00c3O PAULO, l'\u00c2ge d'or, ch\u00e2teau", None), ("\u201cp\u00e2t\u00e9\u201d \u2013 5\u00a0\u20ac", None), ("Caf\u00e9\u2019s menu", None),
]


@check("letters a page broke are whole again in each list and title, and no other letter changes")
def _():
    import _course_outcomes_headings as headings
    wrong = [(line, headings.letters_mended(line)) for line, whole in BROKEN if headings.letters_mended(line) != (whole or line)]
    assert not wrong, wrong
    lines = [line for line, _ in BROKEN[:2]]
    row = {"code": "NRS 56", "title": BROKEN[3][0], "outcomes": lines, "fingerprint": headings._fingerprint(lines), "shape": "list",
           "objectives": ["Name the parts", BROKEN[2][0]], "groups": [{"outcomes": [BROKEN[1][0]]}]}
    got = headings.settle_lists(dict(row))
    assert got["outcomes"] == [whole for _, whole in BROKEN[:2]] and got["fingerprint"] == headings._fingerprint(got["outcomes"]), got
    assert got["objectives"] == ["Name the parts", BROKEN[2][1]] and got["title"] == BROKEN[3][1] and got["groups"][0]["outcomes"] == [BROKEN[1][1]], got
    assert got["letters_mended"] == {"slo": 3, "objective": 1, "title": 1} and "letters_mended" in headings.RECORD_KEYS, got
    clean = {"code": "FREN 1", "title": "French", "outcomes": [BROKEN[-1][0]], "objectives": [], "groups": []}
    assert "letters_mended" not in headings.settle_lists(dict(clean))


# Line breaks that a page prints as a backslash and an n, in lines as outlines print them, and how many lines each stands
# for. One where the break only ends the line or cuts a sentence, or where the line is a heading and its topics or an
# unfinished outcome and its list; more where it stands between two outcomes.
WRITTEN = [
    (r"Identify a problem with a bakery product, and use knowledge and critical thinking to troubleshoot the problem.\n", 1),
    (r"Compare and contrast the different types of assessments and their components used in the field of speech-language "
     r"pathology\\n\\n", 1),
    (r"1. Practice industry-standard safe work habits and\ndocumentation.", 1),
    (r"Play chord progressions and harmonize a simple accompaniment to a diatonic melody using the I, \nIV, and V or V7 chords in "
     r"all keys, and transpose these to other keys. (PSLO 1, 6)", 1),
    (r"How markets operate\\na. Definition of a market\\nb. Supply and demand model\\nc. Producer / consumer surplus and "
     r"efficiency\\nd. Government intervention", 1),
    (r"Utilize proper circuit training techniques to improve\\no Muscular strength and endurance\\no Cardiovascular endurance\\no "
     r"flexibility\\no specific to their sport", 1),
    (r"Demonstrate accurate therapeutic skills including:\\na. Document the speech sound production of a sample client using an "
     r"articulation screener.\\nb. Transcribe and analyze a speech sample to develop a speech sound inventory, sound error "
     r"inventory, and intelligibility measurement.\\nc. Document assessment performance of a sample client, using articulation and "
     r"phonological analysis.\\nd. Demonstrate therapeutic techniques for treating articulation and phonological disorders.", 1),
    (r"Responsibility and Accountability: \\n- discuss ethical and legal standards of nursing practice. \\n---- focus on the "
     r"foundations and the legal framework of nursing practice.", 1),
    (r"Define the cash function, internal controls surrounding cash, and\\nperform bank reconciliations.", 1),
    (r"Use a standard communication technique to communicate with members of the healthcare team.\\nWork with interdisciplinary "
     r"collaborative teams when providing patient care.", 2),
    (r"Describe the workplace settings, requirements, regulations, practices, and expected behaviors of service providers related "
     r"to adult acquired communication disorders.\\nb. Use objective writing to summarize and document observed therapy sessions "
     r"at accepted\\nstandards.", 2),
    (r"Safety/Technical Skills: \\n- provide caring, safe, technically competent fundamental and beginning medical-surgical "
     r"patient-centered primary nursing care to 1-2 adult and/or geriatric patients with common, acute and chronic health and "
     r"self-care needs in common and emerging healthcare settings. \\n- assist the patient with activities of daily living, provide "
     r"safe medication administration and IV maintenance, and identify actual and potential health deviations.", 2),
    (r"For additional topics:\\na. Recognize the relationship between functions and their inverses graphically and "
     r"algebraically\\nb. Apply transformations to the graphs of functions\\nc. Use linear programming to solve problems.\\nd. Apply "
     r"techniques for finding zeros of polynomials and roots of equations\\ne. Solve and apply linear systems using matrices and "
     r"determinants\\nf. Analyze conics algebraically and graphically\\ng. Use combinatorial rules to calculate probabilities.\\nh. "
     r"Use sequences and series to solve application problems.", 8),
]


@check("a line break written as a backslash and an n ends a line, cuts a sentence, or parts two outcomes, and no word is lost")
def _():
    import _course_outcomes_headings as headings
    told = lambda line: re.sub(r"\\{1,2}n", " ", line).split()
    for line, lines in WRITTEN:
        got = headings.lines_of(line)
        assert len(got) == lines and " ".join(got).split() == told(line), (lines, got)
    # A break that cut a word at its hyphen, or a sentence before its period, was no space (Oxnard's ACCT R100, Citrus'
    # SPCH 106). A backslash that stands for "or" is none at all (Los Angeles Harbor's SOC 021), and a mark alone is no line.
    assert headings.lines_of(r"starting with\\nanalyzing business transactions all the way to compiling a post-\\nclosing trial "
                             r"balance.") == ["starting with analyzing business transactions all the way to compiling a "
                                              "post-closing trial balance."]
    assert headings.lines_of(r"manage conflict in the small group setting\\n.") == ["manage conflict in the small group setting."]
    slash = r"Describe the motivations\behaviors\norms concerning various Commercial Sexual behaviors."
    assert headings.lines_of(slash) == [slash] and headings.lines_of(r"\\n \\n") == []
    # The form's own words before a break are a line of their own, which the rule for those words takes out.
    assert headings.lines_of(r"Student Learning Outcomes:\n1. Identify the parts\n2. Explain each part") == [
        "Student Learning Outcomes:", "1. Identify the parts", "2. Explain each part"]
    # The row: each line that an outcome became maps to what the outcome did, a group's lines are read too, and a list with
    # no such break is the same list.
    two, one = next(line for line, lines in WRITTEN if lines == 2), WRITTEN[0][0]
    row = {"code": "NURS 1", "title": "Nursing", "outcomes": ["Name the parts", two], "maps_to": [["PLO 1"], ["PLO 2"]], "shape": "list",
           "fingerprint": headings._fingerprint(["Name the parts", two]), "objectives": [one], "groups": [{"outcomes": [one]}]}
    got = headings.settle_lists(dict(row))
    assert got["outcomes"] == ["Name the parts", *headings.lines_of(two)] and got["maps_to"] == [["PLO 1"], ["PLO 2"], ["PLO 2"]], got
    assert got["fingerprint"] == headings._fingerprint(got["outcomes"]) and got["objectives"] == [one[:-2]] == got["groups"][0]["outcomes"], got
    assert got["line_breaks"] == {"slo": [2, 3], "objective": [1, 1]} and "line_breaks" in headings.RECORD_KEYS, got
    clean = {"code": "NURS 1", "title": "Nursing", "outcomes": [slash], "objectives": ["Name the parts"], "groups": []}
    assert headings._breaks_read(clean) is clean and "line_breaks" not in headings.settle_lists(dict(clean))


# The reads that held a line break as letters on January 1, 2027, and by folder and kind: the lists with one, their lines
# before and after, and how many of those lines stood for more than one.
BREAK_RUNS = ("41399075269 42585338847 43984094171 44251936045 51263988881 52531386556 52540760915 53106168044 48075657356 48120213385 "
              "46312672023 46306454606 53057761340 53032948107 52113989532 47279910629 44253304246 49139636265 52129237815 52112888985")
BREAKS_FILED = {
    ("cccd", "objective"): (32, 411, 441, 26), ("cccd", "slo"): (19, 66, 66, 0), ("citruscollege", "objective"): (51, 444, 449, 1),
    ("elumen_avc", "slo"): (3, 12, 12, 0), ("elumen_bakersfield", "slo"): (1, 3, 3, 0), ("elumen_cerritos", "slo"): (1, 12, 12, 0),
    ("elumen_lmc", "slo"): (6, 25, 25, 0), ("elumen_mendocino", "slo"): (1, 6, 6, 0), ("lbcc_public", "slo"): (17, 36, 36, 0),
    ("lmc", "slo"): (5, 20, 20, 0), ("sierra", "slo"): (23, 92, 92, 0), ("vcccd_moorpark", "objective"): (45, 347, 359, 9),
    ("vcccd_moorpark", "slo"): (52, 143, 151, 4), ("vcccd_oxnard", "objective"): (29, 507, 1252, 24),
    ("vcccd_oxnard", "slo"): (26, 114, 114, 0), ("vcccd_ventura", "objective"): (83, 719, 735, 8),
    ("vcccd_ventura", "slo"): (41, 119, 123, 2),
}


@check("every line break that a filed read holds as letters is read, no other list changes, and no character is lost but the mark")
def _():
    from collections import defaultdict
    import _course_outcomes_headings as headings
    mark, n, rows = re.compile(r"\\{1,2}n"), defaultdict(lambda: [0, 0, 0, 0]), {}
    squeezed = lambda lines: "".join(mark.sub("", "".join(lines)).split())
    for path in sorted(glob.glob(os.path.join(ROOT, "kb", "course_outcomes", "*", "read_*_p*.json"))):
        raw, folder = open(path, "rb").read(), os.path.basename(os.path.dirname(path))
        if b"\\\\n" not in raw:   # the mark as JSON writes it
            continue
        for r in json.loads(raw)["rows"]:
            got = headings._breaks_read(r)
            for kind, items in (("slo", "outcomes"), ("objective", "objectives")):
                was, now = r.get(items) or [], got.get(items) or []
                held = [x for x in was if mark.search(x)]
                assert squeezed(was) == squeezed(now) and (held or was == now), (folder, r["code"], kind)
                # The one list whose backslash before an n is no line break says "motivations", "behaviors" or "norms".
                assert not any(mark.search(x) for x in now) or r["code"] == "SOC 021", (folder, r["code"], now)
                if was != now and os.path.basename(path).split("_")[1] in BREAK_RUNS:
                    for i, more in enumerate((1, len(was), len(now), sum(len(headings.lines_of(x)) > 1 for x in held))):
                        n[folder, kind][i] += more
            if "line_breaks" in got:
                rows[folder, r["code"]] = r
    assert {k: tuple(v) for k, v in n.items()} == BREAKS_FILED, dict(n)
    # Oxnard's fire academy: ten items, each a heading and its numbered objectives.
    fire = [headings.lines_of(x) for x in rows["vcccd_oxnard", "FT R170"]["objectives"]]
    assert [len(x) for x in fire] == [286, 112, 95, 22, 65, 27, 95, 34, 3, 2], [len(x) for x in fire]
    assert [x[0].split(":")[0] for x in fire[:3]] == ["Fire Fighter 1A - Lecture Objectives", "Fire Fighter 1A - Laboratory Outcomes",
                                                      "Fire Fighter 1B - Lecture Objectives"]
    assert fire[1][1:3] == ["2. Doff structural PPE", "3. " + fire[1][2][3:]] and fire[1][-1] == "112. Demonstrate Interview techniques"
    # The form's own word before a break leaves by its own rule once it is a line of its own.
    hist, arch = headings.settle_lists(rows["cccd", "HIST C1002"]), headings.settle_lists(rows["vcccd_ventura", "ARCH V24"])
    assert hist["page_words"]["objective"] == {"part": ["Part 1:", "Part 2:"]} and len(hist["objectives"]) == 8, hist
    assert hist["objectives"][0].startswith("Demonstrate the ability to interpret primary"), hist["objectives"][0]
    assert arch["page_words"]["slo"] == {"term": ["Effective Fall 2018"]} and len(arch["outcomes"]) == 6, arch["outcomes"]


@check("a course page whose objectives ran on into its SLOs files each list with its own lines (College of the Siskiyous)")
def _():
    # ECONC 2001 prints "SLO:" and four outcomes after its objectives, and its Requisites card prints another course's
    # Outcomes above them, so the base parse found none (host_own_cards reads each card by its own heading).
    parsed, got = read_again(SISKIYOUS, "ECONC 2001")
    assert "SLO:" in parsed["objectives"] and not parsed["outcomes"], "the page no longer shows the fault"
    assert got["outcomes"] == ["Define scarcity and discuss how scarcity impacts the choices of individuals and firms.",
                               "Utilize microeconomic models to explain how prices and output are determined in various "
                               "market structures.",
                               "Apply the concept of comparative advantage to evaluate exchange decisions.",
                               "Calculate elasticity and discuss the implications of varying elasticity measurements."], got
    assert (got["heading"], got["shape"], len(got["objectives"])) == ("SLO", "list", 3), got
    assert got["objectives"] == parsed["objectives"][:3] and "heading_rule" not in got, got
    assert got["own_cards"] == {"left_out": ["SLO:", "Toggle"]}, got["own_cards"]
    # ADHS 1001's SLO row holds the same statements, so they leave its objectives with the heading.
    parsed, got = read_again(SISKIYOUS, "ADHS 1001")
    at = parsed["objectives"].index("SLO:")
    assert got["outcomes"] == parsed["outcomes"] and got["heading_rule"]["after"] == "same", got["heading_rule"]
    assert got["objectives"] == parsed["objectives"][:at] and not set(got["outcomes"]) & set(got["objectives"]), got
    # The Redwoods prints a prerequisite's "Outcomes" among the objectives: nothing says they are the course's own.
    parsed, got = read_again(REDWOODS, "NURS 1")
    assert got["outcomes"] == parsed["outcomes"] and got["heading_rule"] == {
        "objective": ["Outcomes"], "after": "left", "lines": 0}, got["heading_rule"]
    assert got["objectives"] == [x for x in parsed["objectives"] if x != "Outcomes"], got["objectives"]


@check("a requisite course's objectives and outcomes are never the course's own, and only Siskiyous's parser moves")
def _():
    # PSYC C1000 prints the requisite's two lists in its Requisites card and its own lower down: read 52526256633 filed
    # it as printing no outcomes, with the requisite's objectives as its own.
    parsed, got = read_again(SISKIYOUS, "PSYCC 1000")
    assert not parsed["outcomes"] and parsed["objectives"][0].startswith("Integrate the ideas of others"), parsed
    assert (got["heading"], len(got["outcomes"]), got["objectives_heading"], len(got["objectives"])) == (
        "SLO", 3, "Course Objectives", 12), got
    assert set(parsed["objectives"]) - {"Toggle"} <= set(got["own_cards"]["left_out"]), got["own_cards"]
    assert not set(got["objectives"]) & set(parsed["objectives"]) and got["objectives_fingerprint"] == (
        reader.fingerprint(got["objectives"])), got["objectives"]
    card = '<div class="infocard"><h5>%s</h5><div class="text">%s</div></div>'
    asked = card % ("Requisites:", "ENGL C1000<u><b>Objectives</b></u><ul><li>Read closely.</li></ul>"
                    "<u><b>Outcomes</b></u><ul><li>Write an essay.</li></ul>")
    own = '<div><h4>Learning Outcomes</h4>%s</div>' % (
        card % ("Course Objectives:", "<p>Identify each type of institution.</p>") + card % ("SLO:", "<ol><li>1. Analyze sentencing.</li></ol>"))
    url = "https://api-prod.elumenapp.com/catalog/sites/publish/content/c,course,x?tenant=%s.elumenapp.com"
    row = {"report": url % "siskiyous", "status": 200, "outcomes": [], "objectives": ["Read closely."]}
    got = reader.host_own_cards(row, asked + own)
    assert (got["outcomes"], got["objectives"]) == (["Analyze sentencing."], ["Identify each type of institution."]), got
    got = reader.host_own_cards(row, asked)
    assert (got["outcomes"], got["objectives"], got["shape"]) == ([], [], "none"), "a page that prints only the requisite's"
    for other, page in ((row, own), (row, ""), ({**row, "report": url % "mission"}, asked + own), ({**row, "status": 404}, asked + own)):
        assert reader.host_own_cards(other, page) is other, other["report"]
    base = reader.parser_fingerprint("https://outlines.example.edu/")
    assert reader.parser_fingerprint("https://mission.elumenapp.com/catalog/") == base
    assert reader.parser_fingerprint("https://siskiyous.elumenapp.com/catalog/") != base
    assert not set(reader.OWN_CARDS_PARTS) & set(reader.PARSER_PARTS)


@check("every road of the reader that files a row settles its lists, and a filed page parsed again gives the same lists")
def _():
    import contextlib
    import inspect
    import io
    import shutil
    import tempfile
    roads = [reader.settle_row, reader.reparse, reader.reparse_pdf, reader.chaffey_main, reader.reparse_chaffey]
    assert not [f.__name__ for f in roads if "settle_lists(" not in inspect.getsource(f)]
    stale = {k: {"slo": ["an older record"]} for k in reader.SETTLE_KEYS}
    for source, codes in ((SISKIYOUS, ("ECONC 2001", "ADHS 1001")), (REDWOODS, ("ENVSC 10",)), (TAHOE, ("ANT 101",))):
        d = json.load(open(os.path.join(source, "read.json")))
        d["rows"] = [{**r, **stale} for r in d["rows"] if r["code"] in codes]
        with tempfile.TemporaryDirectory() as folder:
            for r in d["rows"]:
                for end in (".html.gz", ".txt"):
                    shutil.copy(os.path.join(source, reader.page_stem(r) + end), folder)
            with open(os.path.join(folder, "read.json"), "w") as f:
                json.dump(d, f)
            for _again in range(2):
                with contextlib.redirect_stdout(io.StringIO()):
                    reader.reparse(folder)
                for r in json.load(open(os.path.join(folder, "read.json")))["rows"]:
                    want = read_again(source, r["code"])[1]
                    keys = ("outcomes", "objectives", "fingerprint", "objectives_fingerprint") + reader.SETTLE_KEYS
                    assert {k: r.get(k) for k in keys} == {k: want.get(k) for k in keys}, (r["code"], r.get("heading_rule"))
    # The PDF road drops an older record too (College of the Sequoias, whose lists hold no such line).
    with tempfile.TemporaryDirectory() as folder:
        shutil.copytree(SEQUOIAS, folder, dirs_exist_ok=True)
        path = os.path.join(folder, "read.json")
        d = json.load(open(path))
        d["rows"] = [{**r, **stale} for r in d["rows"]]
        with open(path, "w") as f:
            json.dump(d, f)
        with contextlib.redirect_stdout(io.StringIO()):
            assert reader.reparse(folder) == 0
        rows = [r for r in json.load(open(path))["rows"] if r["status"] == 200]
        assert rows and not any(k in r for r in rows for k in reader.SETTLE_KEYS), [r["code"] for r in rows]


@check("a numbered SLO list inside an objective list ends where its numbers end, and only an SLO heading moves lines")
def _():
    # Los Angeles Southwest: GEOG 005's one SLO, then its lab objectives; ADM JUS 016's lead-in and a wrapped outcome.
    split = reader._headings.split_objectives
    geog = ["1. Read a map.", "SLOs:", "As a result, the student will be able to:", "1. Students can recognize a place.",
            "Locate places on a map.", "Explain the seasons."]
    rest, after, block = split(geog, [])
    assert after == "moved" and rest == ["1. Read a map.", "Locate places on a map.", "Explain the seasons."], rest
    assert (block["lead"], block["outcomes"]) == (geog[2], [geog[3]]) and block["heading"] == "SLOs", block
    rest, after, block = split(["1. Weigh a file.", "SLO:", "1. Define the functions of the law", "enforcement agencies."], [])
    assert block["outcomes"] == ["1. Define the functions of the law", "enforcement agencies."] and rest == ["1. Weigh a file."]
    # The same statements, numbered and wrapped in one list and plain in the other.
    assert split(["Weigh a file.", "SLO:", "1. Define the functions", "of the law.", "2. Read a case."],
                 ["Read a case", "Define the functions of the law."])[1] == "same"
    # Other statements, a plain heading, or a read that collects objectives alone: the heading leaves alone.
    for lines, slos, slos_read in ((["A.", "SLO:", "B."], ["C."], True), (["A.", "Outcomes", "B."], [], True),
                                   (["A.", "SLO:", "B."], [], False)):
        assert split(lines, slos, slos_read) == (["A.", "B."], "left", None), (lines, slos, slos_read)
    # First or last in the list, or a heading of the objectives themselves: the rest stays as it is.
    for lines in (["SLO:", "A.", "B."], ["A.", "B.", "SLO:"], ["A.", "Course Objectives Continued", "B."]):
        assert split(lines, []) == (["A.", "B."], None, None), lines


@check("the load drops a heading from a read filed before the rule, files the SLO row it uncovers with its flag, and counts each line")
def _():
    import tempfile
    load = module("load_headings", "kb", "_course_outcomes_load.py")

    def page(code, slos, objs, **more):
        return {"code": code, "status": 200, "report": "https://outlines.example.edu/" + code.replace(" ", ""),
                "named_by": ["college_of_the_siskiyous"], "shape": "list" if len(slos) > 1 else "paragraph" if slos else "none",
                "heading": "Learning Outcomes", "lead": None, "outcomes": slos, "maps_to": None,
                "fingerprint": load.fingerprint(slos) if slos else None, "objectives": objs,
                "objectives_heading": "Course Objectives", "objectives_lead": None,
                "objectives_fingerprint": load.fingerprint(objs) if objs else None, **more}
    weld, read_print = "Weld a joint.", "Read a print."
    pages = [page("WELD 1", ["Course Outcomes", weld], []), page("WELD 2", [], [read_print, "SLO:", weld, "Toggle"]),
             page("WELD 3", [weld], [read_print, "SLO:", weld]), page("WELD 4", ["Student Learning"], [read_print]),
             page("WELD 5", [weld], [read_print, "Outcomes", "Write an essay."]), page("WELD 6", [], ["Course Objectives"]),
             page("WELD 7", [], [read_print, "SLOs:", weld], confidence=30, flags=["missing_slos", "no_code_match"])]

    def rows_of(rows):
        with tempfile.NamedTemporaryFile("w", suffix=".json", delete=False) as f:
            json.dump({"run": "20261229000001", "collects": ["slo", "objective"], "rows": rows}, f)
        try:
            return load.rows_from([f.name], "")
        finally:
            os.unlink(f.name)
    got, skipped = rows_of(pages)
    by = {(r["course_code"], r["kind"]): r for r in got}
    lists = {k: r["outcomes"] for k, r in by.items()}
    assert lists == {("WELD 1", "slo"): [weld], ("WELD 2", "slo"): [weld], ("WELD 2", "objective"): [read_print],
                     ("WELD 3", "slo"): [weld], ("WELD 3", "objective"): [read_print], ("WELD 4", "objective"): [read_print],
                     ("WELD 5", "slo"): [weld], ("WELD 5", "objective"): [read_print, "Write an essay."],
                     ("WELD 7", "slo"): [weld], ("WELD 7", "objective"): [read_print]}, lists
    assert all(r["fingerprint"] == load.fingerprint(r["outcomes"]) and "heading_rule" not in r for r in got), got
    marks = {c: (by[c, "slo"].get("confidence"), by[c, "slo"].get("flags")) for c in ("WELD 1", "WELD 2", "WELD 3", "WELD 7")}
    assert marks == {"WELD 1": (None, None), "WELD 2": (90, ["slos_from_objectives_list"]), "WELD 3": (None, None),
                     "WELD 7": (30, ["no_code_match", "slos_from_objectives_list"])}, marks
    assert by["WELD 7", "objective"]["flags"] == ["no_code_match"], by["WELD 7", "objective"]
    why = {(s["course_code"], s.get("kind")): s["why"] for s in skipped}
    assert "only its heading (Student Learning)" in why["WELD 4", None], why
    assert "only its heading (Course Objectives)" in why["WELD 6", "objective"], why
    counted = "\n".join(load.heading_lines())
    assert sum(v[1] for v in load.HEADINGS.values()) == 5 and sum(v[2] for v in load.HEADINGS.values()) == 4, load.HEADINGS
    assert "College of the Siskiyous: 1 line(s) from 1 SLO list(s)" in counted and "became the SLO row" in counted, counted
    # A row the reader settled itself loads the same way: the same rows, the same flags, the same counts.
    settled = [reader.settle_lists(p) for p in pages]
    assert rows_of(settled)[0] == got and "\n".join(load.heading_lines()) == counted, load.heading_lines()
    # A list that is not the one its fingerprint was taken from stops the load.
    try:
        rows_of([dict(pages[0], fingerprint="0" * 32)])
        raise AssertionError("a wrong fingerprint loaded")
    except SystemExit as exc:
        assert "does not match" in str(exc), exc


@check("the heading migration, its undo and its receipt agree line by line")
def _():
    fix = module("heading_fix", "kb", "_outcome_headings_fix.py")
    rec = json.loads(fix.read(fix.RECEIPT))
    up, undo = fix.read(fix.FORWARD), fix.read(fix.UNDO)
    assert not fix.problems(rec, up, undo), fix.problems(rec, up, undo)[:3]
    assert up.startswith("-- declared-rows: public.course_outcomes %d\n" % sum(rec["rows"].values())), up[:80]
    # The check itself fails on a changed word, a changed place and a changed file.
    bent = json.loads(json.dumps(rec))
    bent["updated"][0]["places"] = [1]
    assert fix.problems(bent, up, undo) and fix.problems(rec, up.replace("7204", "7205", 1), undo)


# ── The page's own words in a list (S880; the same module) ───────────────────────────────────────────────────────────
MISSION = os.path.join(ROOT, "kb", "course_outcomes", "trial_41993224666")
SANTA_ANA = os.path.join(ROOT, "kb", "course_outcomes", "trial_41436124244")
ELUMEN_URL = "https://api-prod.elumenapp.com/catalog/sites/publish/content/24-25,course,weld1?tenant=mission.elumenapp.com"
OTHER_URL = "https://outlines.example.edu/WELD1"
# Each mark of an empty field the table held on 2026-12-29, with other capitals of three of them, and two that came with
# the reads of 2026-12-31 (College of the Redwoods' MA 152 and PE 300, Cerro Coso's ADMJ C145); the last is a computer's
# own mark (College of the Siskiyous' EMS 2949, 2027-01-01).
EMPTY_MARKS = ["N/A", "n/a", "NULL", '"NULL"', "None", "Not applicable", "Not Applicable", "To be determined",
               "To Be Determined", "No SLO available", "No objective available", "[none]", "[None]", "SEE APPENDIX I", "NaN"]
# Real lines of the same table and its neighbors: skills and topics that open or end with such a word, a button of a
# drawing or keyboarding course, the tails of sentences cut in two, and labels nothing shows to be empty.
REAL = ["Print", "Print.", "Print reports", "Save", "Menu", "Back stroke", "back to top", "Back to top-level domains.",
        "Toggle switches", "Toggle between two applications.", "Methods of instruction", "Method(s) of instruction",
        "Method(s) of Instruction for a studio class",
        "Copyright", "Copyright \u00a9 2026", "NA", "Na", "DELETE", "Description", "none", "None of the listed methods",
        "null", "NULL values in a query", "N/A values in a data set", "Not applicable to a fixed asset.", "outcome.",
        "outcomes.", "Careers", "Diversity", "Diversity:", "General Education Status", "To be determined by the lab.",
        "See appendix I for the list of knots.", "See appendixes before the lab.", "[none of these]",
        "nan", "NAN", "Nan", "NaN values in a data set", "Replace each NaN.", "Nanotechnology", "Bake naan."]


def lists_after(slos=(), objs=(), url=ELUMEN_URL):
    """(the SLOs left, the objectives left, the lines that left by kind and why) for one read row."""
    got = reader.settle_lists({"outcomes": list(slos), "shape": "list", "maps_to": None, "objectives": list(objs),
                               "report": url})
    return got["outcomes"], got["objectives"], got.get("page_words")


@check("a page's button, its next section's lines and an empty field's mark leave the list they ran into (filed pages)")
def _():
    # Mission College: each list ran on to the button that opens the page's next section.
    ran_on = 0
    for row in json.load(open(os.path.join(MISSION, "read.json")))["rows"]:
        parsed, got = read_again(MISSION, row["code"])
        if "Toggle" not in parsed["outcomes"]:
            continue
        ran_on += 1
        assert got["outcomes"] == parsed["outcomes"][:-1] and got["page_words"] == {"slo": {"button": ["Toggle"]}}, got
        assert got["fingerprint"] == reader.fingerprint(got["outcomes"]) and "heading_rule" not in got, got
    assert ran_on == 11, ran_on
    # College of the Redwoods: the objectives ran on through "General Education Status", between two buttons.
    for code, areas in (("ENVSC 10", 3), ("CET 10", 1), ("POLS C1000", 3)):
        parsed, got = read_again(REDWOODS, code)
        lines, words = parsed["objectives"], got["page_words"]["objective"]
        at = lines.index("Toggle")
        assert got["objectives"] == [x for x in lines[:at] if x != "Outcomes"] and got["outcomes"] == parsed["outcomes"], got
        assert words == {"section": lines[at + 1:-1], "button": ["Toggle", "Toggle"]} and lines[-1] == "Toggle", words
        assert words["section"][0] == "General Education Status" and len(words["section"]) == areas + 1, words
        assert got["objectives_fingerprint"] == reader.fingerprint(got["objectives"]), code
    # Santa Ana College prints "N/A" under a label with nothing to say, and its form's headings among the objectives.
    parsed, got = read_again(SANTA_ANA, "HSENG 083")
    words = got["page_words"]["objective"]
    assert words == {"label": ["4.Careers:"], "empty": ["N/A"] * 4, "form_heading": [
        "2.\xa0\xa0 Thinking and Reasoning:", "Information Management", "a: Information Competency", "b: Technology Competency",
        "Civic Responsibility", "Life Skills", "Careers"]}, words
    assert got["objectives"] == [x for x in parsed["objectives"] if x not in sum(words.values(), [])], got["objectives"]
    assert len(got["objectives"]) == 7 and got["objectives"][-1].startswith("Use Internet to locate information"), got["objectives"]


@check("each form of the page's own words leaves with its reason, and every other line of the list stays in its place")
def _():
    weld, read_print = "Weld a joint.", "Read a print."
    for mark in EMPTY_MARKS:
        for url in (ELUMEN_URL, OTHER_URL):
            assert lists_after([mark], [mark], url) == ([], [], {"slo": {"empty": [mark]}, "objective": {"empty": [mark]}}), mark
        row = reader.settle_lists({"outcomes": [mark], "shape": "paragraph", "heading": "SLOs", "lead": "You will:",
                                   "fingerprint": "f", "maps_to": None, "objectives": [mark], "objectives_heading": "Objectives",
                                   "objectives_lead": "You will:", "objectives_fingerprint": "f"})
        assert row["shape"] == "none" and not [k for k in (
            "heading", "lead", "fingerprint", "objectives_heading", "objectives_lead", "objectives_fingerprint") if row[k]], row
    # Orange Coast College and Coastline: the next section, and the page's foot by itself.
    after = ["Method(s) of Instruction", "Lecture (02)", "Reading Assignments", "\u00a9 2026-2027 CCCD All rights reserved", "Back to top"]
    assert lists_after((), [weld, read_print] + after, OTHER_URL) == ([], [weld, read_print], {"objective": {"section": after}})
    assert lists_after((), [weld, "Back to top"], OTHER_URL) == ([], [weld], {"objective": {"section": ["Back to top"]}})
    # A heading of outcomes or objectives opens a list again, so the lines after it stay.
    assert lists_after((), [weld, "Toggle", "General Education Status", "Course Objectives", read_print, "Toggle"]) == (
        [], [weld, read_print], {"objective": {"section": ["General Education Status"], "button": ["Toggle", "Toggle"]}})
    # The page's SLO list after the next section becomes the SLO row the course lacked, and its button ends it.
    assert lists_after((), [weld, "Toggle", "General Education Status", "Student Learning Outcomes", read_print, "Toggle"]) == (
        [read_print], [weld], {"objective": {"section": ["General Education Status"], "button": ["Toggle"]}})
    # A button before the first line closes the section before the list, so no line of the list follows it out.
    assert lists_after(["Toggle", weld, read_print])[0] == [weld, read_print]
    # A label goes with its mark where a colon or a heading shows it; the statement above a mark stays.
    for label in ("5. Diversity:", "SLO:", "Student Learning Outcomes"):
        assert lists_after([weld, label, "N/A", read_print]) == (
            [weld, read_print], [], {"slo": {"label": [label], "empty": ["N/A"]}}), label
    assert lists_after([weld, "N/A"]) == ([weld], [], {"slo": {"empty": ["N/A"]}})
    # What each outcome maps to moves with it.
    row = reader.settle_lists({"outcomes": ["N/A", weld, "Toggle"], "shape": "list", "maps_to": [None, "ILO 1", None], "report": ELUMEN_URL})
    assert (row["outcomes"], row["maps_to"], row["shape"]) == ([weld], ["ILO 1"], "paragraph"), row


@check("GUARD: a real outcome is never dropped: a skill or a topic that shares a word with a page stays, in every list")
def _():
    for url in (ELUMEN_URL, OTHER_URL):
        for line in REAL:
            row = {"outcomes": [line], "shape": "paragraph", "maps_to": None, "objectives": [line, "Weld a joint."], "report": url}
            assert reader.settle_lists(row) is row, (line, reader.settle_lists(row).get("page_words"))
        row = {"outcomes": REAL, "shape": "list", "maps_to": None, "objectives": REAL, "report": url}
        assert reader.settle_lists(row) is row, reader.settle_lists(row).get("page_words")
        # With the page's words before, among and after them, the same lines stay in the same order. No mark follows
        # "Diversity:" here, for that would make it the label of an empty field.
        among = [x for line in REAL for x in ([line] if line.endswith(":") else [line, "None"])]
        mixed = ["N/A"] + among + ["To be determined", "Back to top"]
        assert lists_after(mixed, mixed, url)[:2] == (REAL, REAL), lists_after(mixed, mixed, url)[2]
    # "Toggle" is a kind of switch on any page but an eLumen course page, where it is a button.
    for url in (OTHER_URL, "https://sac.curriqunet.com/DynamicReports/AllFieldsReportByEntity/1", "", None):
        assert lists_after(["Rocker", "Toggle", "Rotary"], (), url)[0] == ["Rocker", "Toggle", "Rotary"], url
    # A database course names NULL among its topics; the word is a mark only where the list holds nothing else.
    assert lists_after(["INSERT", "NULL", "UPDATE"])[0] == ["INSERT", "NULL", "UPDATE"]
    # So does a pointer to an appendix beside outcomes of its own.
    assert lists_after(["Tie a knot.", "See Appendix I"])[0] == ["Tie a knot.", "See Appendix I"]


@check("no line leaves a filed page's lists without a record: what stays, what became SLOs and what the row names add up")
def _():
    from collections import Counter
    lines_out = Counter()
    for folder in (MISSION, REDWOODS, SANTA_ANA, SISKIYOUS):
        for row in json.load(open(os.path.join(folder, "read.json")))["rows"]:
            if not os.path.exists(os.path.join(folder, reader.page_stem(row) + ".txt")):
                continue
            parsed, got = read_again(folder, row["code"])
            before = Counter(parsed.get("outcomes") or []) + Counter(parsed.get("objectives") or [])
            after = Counter(got.get("outcomes") or []) + Counter(got.get("objectives") or [])
            rule = got.get("heading_rule") or {}
            named = Counter(x for whys in (got.get("page_words") or {}).values() for v in whys.values() for x in v)
            named.update((rule.get("slo") or []) + (rule.get("objective") or []))
            if "own_cards" in got:
                # Both lists come from the course's own cards again: each line stands on the page, and each line of the
                # base parse stays or is named.
                named.update(got["own_cards"]["left_out"])
                page = re.sub(r"\s+", " ", filed(folder, reader.page_stem(row))[1])
                assert after and all(x in page for x in after), (row["code"], [x for x in after if x not in page][:2])
                before += after - before
            lines_out.update(named)
            left = before - after - named
            assert not after - before and (not left or rule.get("after") in ("same", "moved")), (row["code"], left)
            assert sum(left.values()) <= rule.get("lines", 0), (row["code"], left, rule)
    assert lines_out["Toggle"] == 19 and lines_out["N/A"] == 4 and lines_out["General Education Status"] == 3, lines_out


@check("the load drops a page's own words from a read filed before the rule, and counts each line or names the emptied list")
def _():
    import tempfile
    load = module("load_page_words", "kb", "_course_outcomes_load.py")

    def page(code, slos, objs, **more):
        return {"code": code, "status": 200, "report": ELUMEN_URL.replace("weld1", code.replace(" ", "").lower()),
                "named_by": ["mission"], "shape": "list" if len(slos) > 1 else "paragraph" if slos else "none",
                "heading": "Learning Outcomes", "lead": None, "outcomes": slos, "maps_to": None,
                "fingerprint": load.fingerprint(slos) if slos else None, "objectives": objs,
                "objectives_heading": "Course Objectives", "objectives_lead": None,
                "objectives_fingerprint": load.fingerprint(objs) if objs else None, **more}
    weld, read_print = "Weld a joint.", "Read a print."
    pages = [page("WELD 1", [weld, "Toggle"], []), page("WELD 2", [weld, read_print], [read_print, "Diversity:", "N/A"]),
             page("WELD 3", [weld], [read_print, "Toggle", "General Education Status", "Toggle"]),
             page("WELD 4", ["No SLO available"], [read_print]), page("WELD 5", [weld], ["NULL"]),
             page("WELD 6", ["SLO:", "N/A"], [])]

    def rows_of(rows):
        with tempfile.NamedTemporaryFile("w", suffix=".json", delete=False) as f:
            json.dump({"run": "20261229000002", "collects": ["slo", "objective"], "rows": rows}, f)
        try:
            return load.rows_from([f.name], "")
        finally:
            os.unlink(f.name)
    got, skipped = rows_of(pages)
    lists = {(r["course_code"], r["kind"]): r["outcomes"] for r in got}
    assert lists == {("WELD 1", "slo"): [weld], ("WELD 2", "slo"): [weld, read_print], ("WELD 2", "objective"): [read_print],
                     ("WELD 3", "slo"): [weld], ("WELD 3", "objective"): [read_print], ("WELD 4", "objective"): [read_print],
                     ("WELD 5", "slo"): [weld]}, lists
    assert all(r["fingerprint"] == load.fingerprint(r["outcomes"]) and "page_words" not in r for r in got), got
    assert {k[1:]: v for k, v in load.PAGE_WORDS.items()} == {
        ("slo", "button"): [1, 1], ("objective", "button"): [1, 2], ("objective", "section"): [1, 1],
        ("objective", "empty"): [1, 1], ("objective", "label"): [1, 1]}, load.PAGE_WORDS
    printed = "\n".join(load.page_word_lines())
    assert "Mission College: 2 line(s) from 1 objective list(s): the page's button" in printed, printed
    why = {(s["course_code"], s.get("kind")): s["why"] for s in skipped}
    assert set(why) == {("WELD 4", None), ("WELD 5", "objective"), ("WELD 6", None)}, why
    assert "an SLO list that held only the page's own words (No SLO available)" in why["WELD 4", None], why
    assert why["WELD 5", "objective"] == "the objective list held only the page's own words (NULL)", why
    assert "only the page's own words (SLO:, N/A), so no SLO" in why["WELD 6", None], why
    # A row the reader settled itself loads the same way: the same rows, the same counts, the same reasons.
    settled = [reader.settle_lists(p) for p in pages]
    again, skipped_again = rows_of(settled)
    assert again == got and "\n".join(load.page_word_lines()) == printed and skipped_again == skipped, load.PAGE_WORDS


@check("a filed list of only NaN posts nothing and the skip names it; beside real lines it leaves alone, and without the rule it would load")
def _():
    import tempfile
    load = module("load_nan", "kb", "_course_outcomes_load.py")
    (path,) = glob.glob(os.path.join(ROOT, "kb", "course_outcomes", "elumen_siskiyous", "read_53171442589_p*.json"))
    doc = json.load(open(path))
    only = [r for r in doc["rows"] if r.get("outcomes") == ["NaN"]]
    assert sorted(r["code"] for r in only) == ["EMS 2949", "WELD2949"], [r["code"] for r in only]
    real = next(r for r in doc["rows"] if len(r.get("outcomes") or []) > 2 and r["shape"] == "list" and not r.get("maps_to"))
    mixed = real["outcomes"][:1] + ["NaN"] + real["outcomes"][1:]
    beside = {**real, "outcomes": mixed, "fingerprint": load.fingerprint(mixed)}

    def rows_of(rows):
        with tempfile.NamedTemporaryFile("w", suffix=".json", delete=False) as f:
            json.dump({**doc, "rows": rows}, f)
        try:
            return load.rows_from([f.name], "elumen_siskiyous")
        finally:
            os.unlink(f.name)
    got, skipped = rows_of(only + [beside])
    assert {r["course_code"] for r in got} == {real["code"]}, got
    assert [r["outcomes"] for r in got if r["kind"] == "slo"] == [real["outcomes"]], got
    assert sorted(s["course_code"] for s in skipped) == ["EMS 2949", "WELD2949"], skipped
    assert all("an SLO list that held only the page's own words (NaN), so no SLO" in s["why"] for s in skipped), skipped
    receipt = load.receipt_of("elumen_siskiyous", "1", [path], got, skipped, [], None)
    assert receipt["skipped"] == 2 and receipt["skipped_rows"] == skipped, receipt["skipped"]
    # The guard is the rule's: with NaN out of EMPTY_FIELD the same read files both lists again.
    rules, kept = sys.modules["_course_outcomes_headings"], sys.modules["_course_outcomes_headings"].EMPTY_FIELD
    assert kept.pattern.endswith("|NaN"), kept.pattern
    rules.EMPTY_FIELD = re.compile(kept.pattern[:-len("|NaN")])
    try:
        assert sorted(r["course_code"] for r in rows_of(only)[0]) == ["EMS 2949", "WELD2949"], "the rule is not what drops NaN"
    finally:
        rules.EMPTY_FIELD = kept


# ── Another section, a page's approvals, an editor's note and a broken sentence (S880) ─────────────────────────────
FOOTHILL = os.path.join(ROOT, "kb", "course_outcomes", "trial_47053910510")
TAHOE = os.path.join(ROOT, "kb", "course_outcomes", "trial_42186810315")
FOOTHILL_URL = "https://catalog.foothill.edu/course-outlines/ART-4A/"
MADERA_URL = "https://madera.curriqunet.com/DynamicReports/AllFieldsReportByEntity/136?entityType=Course&reportId=504"
VENTURA_URL = "https://catalog.vcccd.edu/course-search/?srcdb=202607&subject=DES#DES-M126"


def printed(page_html, heading, tag):
    """What a page prints under a heading, by the page's own tags and apart from the reader: the text of each such tag
    from that heading to the next, without its number; None where the page has no such heading."""
    import html
    cut = re.split(r"<h\d[^>]*>\s*(?:<\w+>\s*)*%s\s*:?\s*(?:</\w+>\s*)*</h\d>" % re.escape(heading), page_html, maxsplit=1)
    if len(cut) < 2:
        return None
    found = re.findall(r"<%s\b[^>]*>(.*?)</%s>" % (tag, tag), re.split(r"<h\d\b", cut[1])[0], re.S)
    texts = [" ".join(html.unescape(re.sub(r"<[^>]+>", " ", x)).split()) for x in found]
    return [re.sub(r"^\d+\. ", "", x) for x in texts]


def filed_rows(folder, run):
    """Every row of a filed full read."""
    return [r for path in sorted(glob.glob(os.path.join(ROOT, "kb", "course_outcomes", folder, "read_%s_p*.json" % run)))
            for r in json.load(open(path))["rows"]]


@check("Foothill's course description leaves the SLO list, and what stays is the page's own list, word for word (filed pages)")
def _():
    pages = lists = 0
    for row in json.load(open(os.path.join(FOOTHILL, "read.json")))["rows"]:
        own = printed(filed(FOOTHILL, reader.page_stem(row))[0], "Student Learning Outcomes", "li")
        if own is None:
            assert row["status"] == 404, row["code"]
            continue
        description = printed(filed(FOOTHILL, reader.page_stem(row))[0], "Description", "div")
        parsed, got = read_again(FOOTHILL, row["code"])
        assert parsed["outcomes"] == own + ["Description"] + description, (row["code"], parsed["outcomes"])
        assert got["outcomes"] == own and got["shape"] == ("list" if len(own) > 1 else "none"), (row["code"], got["outcomes"])
        assert got["page_words"] == {"slo": {"section": ["Description"] + description}}, got["page_words"]
        assert got["objectives"] == parsed["objectives"], row["code"]
        pages, lists = pages + 1, lists + bool(own)
    # AATA 101A prints the heading over an empty list: its row held the description alone and holds nothing now.
    assert (pages, lists) == (9, 8) and read_again(FOOTHILL, "AATA 101A")[1]["heading"] is None, (pages, lists)


@check("Lake Tahoe's outcomes are the first list after their heading, on every filed page; its approvals are none")
def _():
    approvals = 0
    for row in json.load(open(os.path.join(TAHOE, "read.json")))["rows"]:
        page_html = filed(TAHOE, reader.page_stem(row))[0]
        parsed, got = read_again(TAHOE, row["code"])
        assert got["outcomes"] == (printed(page_html, "Student Learning Outcomes", "li") or []), (row["code"], got["outcomes"])
        assert got["fingerprint"] == (reader.fingerprint(got["outcomes"]) if got["outcomes"] else None), row["code"]
        if parsed["outcomes"] == got["outcomes"]:
            continue
        # The base parse took the approvals. A read filed before the mend gives no outcome for the course.
        approvals += 1
        filed_before = reader.settle_lists(parsed)
        assert not filed_before["outcomes"] and filed_before["shape"] == "none", filed_before["outcomes"]
        assert filed_before["page_words"] == {"slo": {"approvals": parsed["outcomes"]}}, filed_before["page_words"]
    assert approvals == 6, approvals
    assert read_again(TAHOE, "ANT 101")[0]["outcomes"] == ["Area 4: Social Science", "Approved"]
    assert len(read_again(TAHOE, "ANT 101")[1]["outcomes"]) == 5
    # A box whose lists all stand before the heading prints no outcome, and a page of another tenant keeps its parse.
    page_html = "<div><b>C-ID:</b><ul><li>Chemistry</li><li>Approved</li></ul><h4>Student Learning Outcomes:</h4></div>"
    row = {"report": reader.EL_COURSE % ("2026-2027", "chm221", "ltcc.elumenapp.com"), "status": 200,
           **reader.parse_page(page_html, "", "elumen", None)}
    assert row["outcomes"] == ["Chemistry", "Approved"] and reader.list_after_heading(page_html) == []
    got = reader.host_list_after_heading(row, page_html)
    assert (got["outcomes"], got["shape"], got["heading"], got["fingerprint"]) == ([], "none", None, None), got
    for other in (dict(row, report=ELUMEN_URL), dict(row, status=404)):
        assert reader.host_list_after_heading(other, page_html) is other, other["report"]
    assert reader.host_list_after_heading(row, "") is row, "a page that could not be read again leaves the row as parsed"


@check("a full read of Lake Tahoe, with a stand-in browser open on a filed page, files the outcomes and not the approvals")
def _():
    import contextlib
    import io
    import tempfile
    from types import ModuleType, SimpleNamespace
    page_html, text = filed(TAHOE, next(reader.page_stem(r) for r in json.load(open(os.path.join(TAHOE, "read.json")))["rows"]
                                        if r["code"] == "ANT 101"))

    class Page:
        content = staticmethod(lambda: page_html)
        evaluate = staticmethod(lambda js: text if js == reader.FULL_BODY_JS else "HeadlessChrome")
        close = staticmethod(lambda: None)
    context = SimpleNamespace(new_page=Page, request=None)
    browser = SimpleNamespace(new_page=Page, new_context=lambda **_: context, close=lambda: None)
    stand_in = ModuleType("playwright.sync_api")
    stand_in.sync_playwright = lambda: contextlib.nullcontext(SimpleNamespace(chromium=SimpleNamespace(launch=lambda: browser)))
    held = {k: sys.modules.get(k) for k in ("playwright", "playwright.sync_api")}
    kept = reader.OUT_DIR, reader.census.Reader, reader.cor.load_full
    with tempfile.TemporaryDirectory() as d:
        sys.modules.update({"playwright": ModuleType("playwright"), "playwright.sync_api": stand_in})
        reader.OUT_DIR, reader.census.Reader = d, lambda page, request, delay: SimpleNamespace(page=page)
        reader.cor.load_full = lambda _reader, url: {"status": 200, "final_url": url, "body": text, "html": page_html}
        try:
            with contextlib.redirect_stdout(io.StringIO()):
                # One course of the catalog: the page is ANT 101's, whichever course it asks.
                assert reader.main(["--catalog", "lake_tahoe_community", "--part", "1", "--of", "9000"]) == 0
        finally:
            reader.OUT_DIR, reader.census.Reader, reader.cor.load_full = kept
            for k, v in held.items():
                sys.modules.pop(k) if v is None else sys.modules.update({k: v})
        (path,) = glob.glob(os.path.join(d, "ltcc", "read_*.json"))
        doc = json.load(open(path))
        (row,) = doc["rows"]
    assert row["outcomes"] == printed(page_html, "Student Learning Outcomes", "li") and len(row["outcomes"]) == 5, row["outcomes"]
    assert doc["complete"] and doc["summary"]["outcomes"] == 5 and not {"_html", "_text", "page_words"} & set(row), sorted(row)

    # A page that is moving on gives no HTML, and the read goes on.
    def moving():
        raise RuntimeError("Execution context was destroyed\nbecause of a navigation")
    with contextlib.redirect_stdout(io.StringIO()) as out:
        assert reader.open_page_html(SimpleNamespace(page=SimpleNamespace(content=moving))) == ""
    assert out.getvalue().strip() == "the page's HTML could not be read again: Execution context was destroyed", out.getvalue()


@check("only Lake Tahoe's parser moved, and a new-only read asks again for each course whose filed list was its approvals")
def _():
    base = reader.parser_fingerprint("https://outlines.example.edu/")
    assert reader.parser_fingerprint("https://mission.elumenapp.com/catalog/") == base
    assert reader.parser_fingerprint("https://ltcc.elumenapp.com/catalog/2026-2027/about-this-catalog") != base
    assert not set(reader.LIST_AFTER_HEADING_PARTS) & set(reader.PARSER_PARTS)
    held = {key[0] for key in reader.filed_with_outcomes(os.path.join(ROOT, "kb", "course_outcomes", "ltcc"))}
    rows = [r for r in filed_rows("ltcc", "42346413202") if r["outcomes"]]
    approvals = {r["code"] for r in rows if not reader.settle_lists(r)["outcomes"]}
    assert len(rows) == 435 and len(approvals) == 232 and {"ANT 101", "ANT 103", "CHM 100"} <= approvals, len(approvals)
    # A read filed after the mend may hold them; until then no filed read does.
    later = [p for p in glob.glob(os.path.join(ROOT, "kb", "course_outcomes", "ltcc", "read_*.json")) if "42346413202" not in p]
    assert later or not held & approvals, sorted(held & approvals)[:5]
    assert {r["code"] for r in rows} - approvals <= held, "a course with real outcomes is not asked again"


@check("Madera's form, a page's approvals and an editor's note leave whole (filed reads); a course with outcomes keeps each line")
def _():
    rows = [r for r in filed_rows("madera", "52119799261") if r.get("outcomes")]
    form = [r for r in rows if "Course Development Options" in r["outcomes"]]
    assert len(form) == 20 and {"PHYS 4C", "POLS 24", "BA 19V"} <= {r["code"] for r in form}, [r["code"] for r in form]
    for r in form:
        got = reader.settle_lists(r)
        assert (got["outcomes"], got["shape"], got["heading"]) == ([], "none", None), (r["code"], got["outcomes"][:3])
        assert r["outcomes"][0] == "Course Development Options" and len(got["page_words"]["slo"]["section"]) == len(r["outcomes"])
    others = [(r, reader.settle_lists(r)) for r in rows if r not in form]
    # Six lists end with the name of another section of the form (S881), two courses' objectives hold the number of a part,
    # and VESL 312V's title prints a broken dash; every other course is the row it was.
    ends = [r["code"] for r, got in others if r["outcomes"][-1] == "Specifications"]
    assert ends == ["CRIM 12", "CRIM 15", "CRIM 20", "CRIM 28", "CRIM 5", "SOCI 32"], ends
    changed = [r["code"] for r, got in others if got is not r and r["code"] not in ends]
    assert changed == ["BIOL C1001", "PSYC C1000", "VESL 312V"], changed
    assert all(got["outcomes"] == (r["outcomes"][:-1] if r["code"] in ends else r["outcomes"]) for r, got in others)
    moorpark = [r for r in filed_rows("vcccd_moorpark", "52129237815") if "DELETE" in (r.get("objectives") or [])]
    assert sorted(r["code"] for r in moorpark) == ["DES M126", "PHTC M33"], [r["code"] for r in moorpark]
    for r in moorpark:
        got = reader.settle_lists(r)
        assert got["objectives"] == r["objectives"][:-2] and got["objectives"][-1] == "create files for print and web applications."
        assert got["page_words"] == {"objective": {"editor": ["DELETE", "DELETE"]}} and got["outcomes"] == r["outcomes"], got["page_words"]


@check("GUARD: a host's own mark acts on that host's lists alone, and approvals leave only where a list holds nothing else")
def _():
    weld = "Weld a joint."
    # An art course's objective, another college's item, and a data course's topics.
    assert lists_after([weld, "Description", "Clay and glaze."], [weld, "Description"], FOOTHILL_URL) == (
        [weld], [weld, "Description"], {"slo": {"section": ["Description", "Clay and glaze."]}})
    for url in (ELUMEN_URL, OTHER_URL, MADERA_URL, VENTURA_URL, None):
        assert lists_after([weld, "Description", "Clay and glaze."], ["Description"], url)[:2] == (
            [weld, "Description", "Clay and glaze."], ["Description"]), url
    for url in (ELUMEN_URL, OTHER_URL, FOOTHILL_URL, VENTURA_URL):
        assert lists_after([weld, "Course Development Options", "Grade Options"], (), url)[2] is None, url
    for url in (ELUMEN_URL, OTHER_URL, FOOTHILL_URL, MADERA_URL):
        assert lists_after(["INSERT", "DELETE"], ["DELETE"], url)[2] is None, url
    # A mark is the whole line: an outcome can open with its word.
    for line, url in (("Description of a weld in a report.", FOOTHILL_URL), ("Course Development Options for a shop.", MADERA_URL),
                      ("DELETE rows from a table with a query.", VENTURA_URL)):
        assert lists_after([weld, line], [line], url) == ([weld, line], [line], None), line
    # Each form of the approvals the table held, whole; and the same lines on another host's page, or beside an outcome.
    whole = [["Area 5: Physical Science"], ["Computer Science", "Approved"], ["Area 3a: Fine Arts", "Approved"],
             ["Area B3: Laboratory Activity", "Pending", "Area B2. Life Forms", "Approved"],
             ["Area D: Social, Political, and Economic Institutions and Behaviors; Historical Background", "Pending"]]
    for lines in whole:
        assert lists_after(lines) == ([], [], {"slo": {"approvals": lines}}), lines
        for kept, url in ((lines, OTHER_URL), (lines + [weld], ELUMEN_URL), ([weld] + lines, ELUMEN_URL)):
            assert lists_after(kept, (), url) == (kept, [], None), (kept, url)
    assert lists_after(["Area models of multiplication: draw each one."])[2] is None
    assert lists_after(["Approved methods of welding"])[2] is None and lists_after([])[2] is None


@check("the end of a broken sentence joins the line above it, and no word of the list is lost (filed reads)")
def _():
    ftv = next(r for r in filed_rows("rccd", "43532407553") if r["code"] == "FTV 67")
    got = reader.settle_lists(ftv)
    assert got["objectives"] == [
        "Compare and contrast linear editing and non-linear editing capabilities.",
        "Use editing software to import footage, select shots, and assemble a coherent video sequences.",
        "Apply aesthetic values to non-linear editing projects.",
        "Select and apply appropriate digital effects, music, and transitions to achieve a desired outcome."], got["objectives"]
    assert got["ends_joined"] == {"objective": ["sequences.", "outcome."]} and got["outcomes"] == ftv["outcomes"], got["ends_joined"]
    assert got["objectives_fingerprint"] == reader.fingerprint(got["objectives"])
    nurs = next(r for r in filed_rows("grok_cerro_coso_community", "20261205122401") if r["code"] == "NURS C154")
    got = reader.settle_lists(nurs)
    assert " ".join(got["objectives"]) == " ".join(nurs["objectives"]) and len(got["objectives"]) == 40, len(got["objectives"])
    assert "based on an ongoing evaluation of patient outcomes." in " ".join(got["objectives"])
    assert got["ends_joined"] == {"objective": ["needs.", "outcomes.", "family.", "preferences."]}, got["ends_joined"]
    # A finished sentence takes no end, a list that never breaks "outcome." off stays as filed, and so does a list that
    # says what each outcome maps to.
    for lines in (["Weld a joint.", "outcome."], ["outcome."], ["Create works in", "sculpture."],
                  ["Weld a joint to a desired", "Outcome."], ["Name each course", "outcome"]):
        assert lists_after(lines, lines)[:2] == (lines, lines), lines
    # Beside a broken "outcome.", a name and a word with no period still stay.
    lines = ["Weld to a desired", "outcome.", "Study the work of", "Rodin.", "Name each", "tool"]
    assert lists_after(lines, lines)[:2] == (["Weld to a desired outcome."] + lines[2:],) * 2, lists_after(lines, lines)
    lines = lines[:2]
    row = {"outcomes": lines, "shape": "list", "maps_to": ["ILO 1", None], "report": OTHER_URL}
    assert reader.settle_lists(row) is row
    # The mark of an empty field between a sentence and its end leaves first.
    row = reader.settle_lists({"outcomes": [lines[0], "N/A", lines[1]], "shape": "list", "maps_to": None, "report": OTHER_URL})
    assert (row["outcomes"], row["shape"]) == (["Weld to a desired outcome."], "paragraph"), row
    assert row["ends_joined"] == {"slo": ["outcome."]} and row["fingerprint"] == reader.fingerprint(row["outcomes"]), row
    # A page that prints a list for each college: each list is settled, and each keeps its own record.
    group = {"outcomes": lines, "shape": "list", "maps_to": None}
    row = reader.settle_lists({"outcomes": [], "shape": "none", "maps_to": None, "report": OTHER_URL,
                               "groups": [group, {**group, "outcomes": ["Weld a joint."]}]})
    assert [g["outcomes"] for g in row["groups"]] == [["Weld to a desired outcome."], ["Weld a joint."]], row["groups"]
    assert [g.get("ends_joined") for g in row["groups"]] == [{"slo": ["outcome."]}, None], row["groups"]


@check("the load files the settled lists from reads filed before these rules, and prints each count and each emptied list")
def _():
    import contextlib
    import io
    load = module("load_sections", "kb", "_course_outcomes_load.py")
    paths = lambda folder, run: sorted(glob.glob(os.path.join(ROOT, "kb", "course_outcomes", folder, "read_%s_p*.json" % run)))
    got, skipped = load.rows_from(paths("ltcc", "42346413202"), "ltcc")
    why = [s["why"] for s in skipped if "held only the page's own words (" in s["why"]]
    assert len(got) == 203 and len(why) == 232 and "(Area 4: Social Science, Approved), so no SLO" in why[0], (len(got), why[:1])
    got, skipped = load.rows_from(paths("madera", "52119799261"), "madera")
    slo = [r for r in got if r["kind"] == "slo"]
    assert not any("Course Development Options" in r["outcomes"] for r in slo) and len(skipped) == 20, len(skipped)
    assert all("more line(s))" in s["why"] and len(s["why"]) < 500 for s in skipped), skipped[0]["why"]
    got, _skipped = load.rows_from(paths("rccd", "43532407553"), "rccd")
    joined = {r["college"]: r["outcomes"][-1] for r in got if r["course_code"] == "FTV 67" and r["kind"] == "objective"}
    assert len(joined) == 3 and all(x.endswith("a desired outcome.") for x in joined.values()), joined
    assert load.ends_joined_lines() == [
        "sentence ends joined, %s: 2 line(s) in 1 objective list(s), each to the line it finishes" % c for c in
        ("Moreno Valley College", "Norco College", "Riverside City College")], load.ends_joined_lines()
    with contextlib.redirect_stdout(io.StringIO()) as out:
        assert load.main(["--host", "grok_cerro_coso_community", "--dry"]) == 0
    assert "\nsentence ends joined, Cerro Coso Community College: 4 line(s) in 1 objective list(s), each to the line it " \
        "finishes\n" in out.getvalue(), out.getvalue()[-900:]


@check("the page-words migration, its undo and its receipt agree line by line, and the load files the same rows from the committed reads")
def _():
    fix = module("page_words_fix", "kb", "_outcome_page_words_fix.py")
    rec = json.loads(fix.read(fix.RECEIPT))
    up, undo = fix.read(fix.FORWARD), fix.read(fix.UNDO)
    assert not fix.problems(rec, up, undo), fix.problems(rec, up, undo)[:3]
    assert up.startswith("-- declared-rows: public.course_outcomes %d\n" % sum(rec["rows"].values())), up[:80]
    # The check itself fails on a changed place, a deleted row that holds an outcome, and a changed file.
    bent = json.loads(json.dumps(rec))
    bent["updated"][0]["places"][0] -= 1
    assert fix.problems(bent, up, undo) and fix.problems(rec, up, undo.replace("Toggle", "Print", 1))
    first = str(rec["updated"][0]["id"])
    assert first in up and fix.problems(rec, up.replace(first, first + "0", 1), undo)
    if "applied" not in rec:   # after the apply the receipt is a record, and the rule may grow
        bent = json.loads(json.dumps(rec))
        bent["deleted"][0]["row"]["outcomes"] = ["Weld a joint."]
        assert "row %d holds an outcome and would leave the table" % bent["deleted"][0]["row"]["id"] in fix.problems(bent, up, undo)
        # Every college but the Los Angeles district's two, whose nine large files --check reads too.
        compared, later, differs = fix.load_problems(rec, {c: f for c, f in fix.FOLDERS.items() if f != "laccd"})
        assert not differs and compared > 800 and not later, (compared, later, differs[:3])


@check("the page-words plan changes only a row that holds such a line, and stops at a case its SQL has no answer for")
def _():
    fix = module("page_words_plan", "kb", "_outcome_page_words_fix.py")

    def row(i, code, lines, kind="slo", run=1, **more):
        return {**dict.fromkeys(fix.COLUMNS), "id": i, "college": "Mission College", "course_code": code, "outcomes": lines,
                "shape": fix.shape(lines), "fingerprint": reader.fingerprint(lines), "kind": kind, "read_run": run,
                "source_url": ELUMEN_URL + code, "loaded_at": "2026-12-01 00:00:00+00", **more}
    weld, read_print = "Weld a joint.", "Read a print."
    p = fix.plan([row(5, "A", [weld, "Toggle"]), row(4, "A", ["NULL"], "objective"), row(3, "B", [weld, "\u2022", read_print]),
                  row(2, "C", ["\u2022", weld, "N/A"])])
    assert [(e["id"], e["places"], e["why"]) for e in p["updated"]] == [
        (2, [0, 2], ["no_letter", "empty"]), (5, [1], ["button"])], p["updated"]
    assert [(e["row"]["id"], e["why"]) for e in p["deleted"]] == [(4, ["empty"])], p["deleted"]
    assert p["updated"][1]["after"] == {"fingerprint": reader.fingerprint([weld]), "shape": "paragraph"}, p["updated"][1]
    assert [len(v) for v in fix.plan([row(1, "D", ["None"])]).values()] == [0, 1], "a plan of deletions alone"
    for rows in ([row(1, "A", [weld, "Toggle"], maps_to=["ILO 1", None])],                      # a mapping
                 [row(1, "A", [weld, "Toggle"]), row(2, "A", [weld], run=2)],                   # two reads of one page
                 [row(1, "A", [weld, "SLO:", read_print])],                                     # a heading
                 [row(1, "A", [weld, "Toggle"], fingerprint="0" * 32)]):                        # not the list it names
        try:
            fix.plan(rows)
        except SystemExit:
            continue
        raise AssertionError("the plan went on: %s" % rows)


@check("the outcome-rows migration, its three undo files and its receipt agree line by line, and the load files the same rows from the committed reads")
def _():
    fix = module("rows_fix", "kb", "_outcome_rows_fix.py")
    rec = json.loads(fix.read(fix.RECEIPT))
    up, undo = fix.read(fix.FORWARD), [fix.read(x) for x in fix.UNDO]
    assert not fix.problems(rec, up, undo), fix.problems(rec, up, undo)[:3]
    declared = [int(re.match(r"-- declared-rows: public\.course_outcomes (\d+)\n", x).group(1)) for x in [up] + undo]
    assert declared[0] == rec["rows"]["updated"] + rec["rows"]["deleted"] == sum(declared[1:]), declared
    # No file is larger than the largest the runner has applied (474,994 bytes).
    assert max(len(x.encode()) for x in [up] + undo) < 475000, [len(x) for x in [up] + undo]
    # The check itself fails on a changed place, a changed join, a deleted row that holds an outcome and a changed file.
    for e in (rec["updated"][0], next(e for e in rec["updated"] if fix.joins(e))):
        bent = json.loads(json.dumps(rec))
        next(x for x in bent["updated"] if x["id"] == e["id"])["places"][0] -= 1
        assert "row %d: a fingerprint is not its list's" % e["id"] in fix.problems(bent, up, undo), e["id"]
    for i, path in enumerate(fix.UNDO):
        assert fix.problems(rec, up, undo[:i] + [undo[i].replace("the", "a", 1)] + undo[i + 1:]) == [
            "%s is not what the receipt gives" % path], path
    if "applied" not in rec:   # after the apply the receipt is a record, and the rule may grow
        bent = json.loads(json.dumps(rec))
        bent["deleted"][0]["row"]["outcomes"] = ["Weld a joint."]
        assert "row %d holds an outcome and would leave the table" % bent["deleted"][0]["row"]["id"] in fix.problems(bent, up, undo)
        compared, later, differs = fix.load_problems(rec, fix.FOLDERS)
        assert not differs and compared == declared[0] and not later, (compared, later, differs[:3])


@check("the outcome-labels migration, its two undo files and its receipt agree line by line, and nothing but a label leaves a line")
def _():
    fix = module("labels_fix", "kb", "_outcome_labels_fix.py")
    load = lambda p: open(os.path.join(fix.ROOT, p), encoding="utf-8").read()
    rec = json.loads(load(fix.RECEIPT))
    up, undo = load(fix.FORWARD), [load(x) for x in fix.UNDO]
    assert not fix.problems(rec, up, undo), fix.problems(rec, up, undo)[:3]
    declared = [int(re.match(r"-- declared-rows: public\.course_outcomes (\d+)\n", x).group(1)) for x in [up] + undo]
    assert declared[0] == len(rec["updated"]) == sum(declared[1:]), declared
    # No file is larger than the largest the runner has applied (474,994 bytes).
    assert max(len(x.encode()) for x in [up] + undo) < 475000, [len(x) for x in [up] + undo]
    # The check itself fails on a label that is not one, on a changed count and on a changed file.
    bent = json.loads(json.dumps(rec))
    e = next(x for x in bent["updated"] if any(x["cuts"]))
    k = next(i for i, n in enumerate(e["cuts"]) if n)
    e["heads"][k] = "x" * e["cuts"][k]
    assert "row %d: something other than a label would leave" % e["id"] in fix.problems(bent, up, undo), e["id"]
    e["heads"][k] = "SLO"
    e["cuts"][k] += 4
    assert "row %d: a label and its count differ" % e["id"] in fix.problems(bent, up, undo), e["id"]
    assert fix.problems(rec, up, [undo[0].replace("the", "a", 1), undo[1]]) == ["%s is not the file the receipt gives" % fix.UNDO[0]]


@check("the outcome-labels plan takes labels off, flags a list that names another course, and holds a list its SQL has no answer for")
def _():
    fix = module("labels_plan", "kb", "_outcome_labels_fix.py")

    def row(i, code, lines, **more):
        return {**dict.fromkeys(fix.COLUMNS), "id": i, "college": "Mission College", "course_code": code, "outcomes": lines,
                "shape": "list", "fingerprint": reader.fingerprint(lines), "kind": "slo", **more}
    p = fix.plan([row(1, "WELD 10", ["SLO 1: Weld a joint.", "SLO 2:", "SLO 3: Cut a plate."]),
                  row(2, "WELD 10", ["WELD 11 SLO1 - Weld a joint.", "SLO 2: Cut a plate."], confidence=90),
                  row(3, "WELD 10", ["SLO 1:"]), row(4, "WELD 10", ["Weld a joint."]),
                  row(5, "WELD 10", ["SLO 1:", "SLO 2: Cut a plate."], maps_to=["ILO 1", None])])
    assert [(e["id"], e["heads"]) for e in p["updated"]] == [(1, ["SLO 1: ", "SLO 2:", "SLO 3: "]), (2, ["", "SLO 2: "])], p["updated"]
    assert p["updated"][0]["whole"] and p["updated"][0]["to"] == reader.fingerprint(["Weld a joint.", "Cut a plate."])
    assert p["updated"][1]["marks"] == {"before": [90, None], "after": [75, ["label_names_another_course"]]}, p["updated"][1]
    assert sorted(p["left"].values()) == [1, 1, 1], p["left"]


@check("the outcome-letters migration, its undo and its receipt agree spot by spot, and the pieces of each line write it whole and back")
def _():
    fix = module("letters_fix", "kb", "_outcome_letters_fix.py")
    load = lambda p: open(os.path.join(fix.ROOT, p), encoding="utf-8").read()
    rec, up, undo = json.loads(load(fix.RECEIPT)), load(fix.FORWARD), load(fix.UNDO)
    assert not fix.problems(rec, up, undo), fix.problems(rec, up, undo)[:3]
    assert all(int(re.match(r"-- declared-rows: public\.course_outcomes (\d+)\n", x).group(1)) == len(rec["updated"]) for x in (up, undo))

    def written(line, parts):
        return "".join((line[at - 1:] if ln is None else line[at - 1:at - 1 + ln]) + letter for _, _, _, at, ln, letter in parts)
    lines = [line for line, _ in BROKEN] + ["No letter broken here."]
    title = "Code \u00e2\u20ac\u201c Two"
    p = fix.plan([{"id": 7, "college": "Madera College", "course_code": "NRS 56", "course_title": title, "kind": "slo",
                   "outcomes": lines, "fingerprint": reader.fingerprint(lines)},
                  {"id": 8, "college": "Madera College", "course_code": "NRS 57", "course_title": None, "kind": "slo",
                   "outcomes": lines[-1:], "fingerprint": reader.fingerprint(lines[-1:])}])
    assert [e["id"] for e in p] == [7] and p[0]["title"] == [title, "Code \u2013 Two"], p
    for n, (line, whole) in enumerate(BROKEN, 1):
        there, back = ([x for x in fix.pieces(p[0], b) if x[1] == n] for b in (False, True))
        if whole is None:
            assert not there and not back, line
        else:
            assert written(line, there) == whole and written(whole, back) == line, (line, written(line, there), written(whole, back))
    # The check itself fails on a spot that is no broken letter and on a changed file.
    bent = json.loads(json.dumps(rec))
    next(iter(bent["updated"][0]["spots"].values()))[0][2] = "x"
    assert "row %d: a spot is not a broken letter and its whole one" % bent["updated"][0]["id"] in fix.problems(bent, up, undo)
    assert fix.problems(rec, up.replace("the", "a", 1), undo) == ["%s is not the file the receipt gives" % fix.FORWARD]


@check("the outcome-rows plan names each row it changes, deletes or leaves, and stops at a case its SQL has no answer for")
def _():
    fix = module("rows_plan", "kb", "_outcome_rows_fix.py")

    def row(i, code, lines, url, kind="slo", run=1, **more):
        return {**dict.fromkeys(fix.COLUMNS), "id": i, "college": "Mission College", "course_code": code, "outcomes": lines,
                "shape": fix.shape(lines), "fingerprint": reader.fingerprint(lines), "kind": kind, "read_run": run,
                "source_url": url, "loaded_at": "2026-12-01 00:00:00+00", **more}
    weld, about = "Weld a joint.", ["Description", "Students weld."]
    p = fix.plan([row(9, "A", [weld] + about, FOOTHILL_URL), row(8, "B", about, FOOTHILL_URL),
                  row(7, "A", [weld] + about, FOOTHILL_URL, "objective"), row(6, "C", ["Area 1: Science", "Approved"], ELUMEN_URL),
                  row(5, "D", [weld], ELUMEN_URL), row(4, "E", [weld, "DELETE"], VENTURA_URL, "objective"),
                  row(3, "F", ["Weld to a desired", "outcome."], OTHER_URL), row(2, "G", ["Course Development Options"], MADERA_URL)])
    assert [(e["id"], e["places"], e["why"]) for e in p["updated"]] == [
        (3, [1], ["joined"]), (4, [1], ["editor"]), (9, [1, 2], ["section"] * 2)], p["updated"]
    assert p["updated"][0]["after"] == {"fingerprint": reader.fingerprint(["Weld to a desired outcome."]), "shape": "paragraph"}
    assert [(e["row"]["id"], e["why"]) for e in p["deleted"]] == [
        (2, ["section"]), (6, ["approvals"] * 2), (8, ["section"] * 2)], p["deleted"]
    assert [(e["kind"], e["rows"], e["ids"]) for e in p["left"]] == [("objective", 1, [7]), ("slo", 1, [5])], p["left"]
    assert [(c["kind"], c["change"], c["rows"]) for c in fix.counts(p)] == [
        ("objective", "left", 1), ("objective", "updated", 1), ("slo", "deleted", 3), ("slo", "left", 1), ("slo", "updated", 2)]
    for rows in ([row(1, "A", [weld] + about, FOOTHILL_URL, maps_to=["ILO 1", None, None])],                       # a mapping
                 [row(1, "A", [weld] + about, FOOTHILL_URL), row(2, "A", [weld], FOOTHILL_URL, run=2)],            # two reads of one page
                 [row(1, "A", [weld, "SLO:"] + about, FOOTHILL_URL)],                                              # a heading
                 [row(1, "A", ["Weld to a desired", "outcome."] + about, FOOTHILL_URL)],                           # two repairs in one list
                 [row(1, "A", [weld] + about, FOOTHILL_URL, fingerprint="0" * 32)]):                               # not the list it names
        try:
            fix.plan(rows)
        except SystemExit:
            continue
        raise AssertionError("the plan went on: %s" % rows)


@check("a newer read's list takes an older one's place on the same page (College of the Siskiyous): the files, the load and the cases that stop it")
def _():
    fix = module("reread_fix", "kb", "_outcome_reread_fix.py")
    rec, said = json.loads(fix.read(fix.RECEIPT)), {f: fix.read(f) for f in (fix.FORWARD, fix.UNDO)}
    assert fix.problems(rec, said) == []
    assert [len(rec["updated"]), len(rec["deleted"]), rec["stands"]] == [11, 2, {"objective": 107, "slo": 281}]
    # Each old list ran on into lines the course's own list does not hold, and no new list keeps a transfer line.
    assert all(set(e["before"]["outcomes"]) - set(e["after"]["outcomes"]) for e in rec["updated"])
    assert not [o for e in rec["updated"] for o in e["after"]["outcomes"] if o.startswith("Transfer")]
    # A changed list, or a line the SQL lost, is caught.
    for f in said:
        assert fix.problems(rec, {**said, f: said[f].replace(rec["updated"][0]["before"]["fingerprint"], "0" * 32)}), f
    other = json.loads(json.dumps(rec))
    other["updated"][0]["after"]["outcomes"][0] += " again"
    assert len(fix.problems(other, said)) > 1

    def row(i, code, lines, kind="objective", **more):
        return {**dict.fromkeys(fix.COLUMNS), "id": i, "college": fix.COLLEGE, "course_code": code, "outcomes": lines,
                "fingerprint": reader.fingerprint(lines), "kind": kind, "source_url": ELUMEN_URL + code, "read_run": 1, **more}
    filed = [row(None, "A", ["Weld."], read_run=2), row(None, "B", ["Paint."], "slo", read_run=2), row(None, "C", ["Cut."], read_run=2)]
    p = fix.plan([row(3, "C", ["Cut."]), row(2, "B", ["Write."]), row(1, "A", ["Write.", "Weld."])], filed)
    assert [(e["id"], e["before"]["outcomes"], e["after"]["outcomes"], e["after"]["read_run"]) for e in p["updated"]] == [
        (1, ["Write.", "Weld."], ["Weld."], 2)], p["updated"]
    assert [e["row"]["id"] for e in p["deleted"]] == [2] and p["stands"] == {"objective": 1}
    for rows in ([row(1, "D", ["Write."])],                                                   # the newer read did not reach it
                 [row(1, "A", ["Write."], maps_to=["ILO 1"])],                                # it carries a mapping
                 [row(1, "A", ["Write."]), row(2, "A", ["Read."])],                           # two rows of one page
                 [row(1, "A", ["Write."], fingerprint="0" * 32)]):                            # not the list it names
        try:
            fix.plan(rows, filed)
        except SystemExit:
            continue
        raise AssertionError("the plan went on: %s" % rows)


# ── The outline form's own words (S881; the same module) ───────────────────────────────────────────────────────────
HELP_LINE = ("Broader than Objectives, SLOs are often comprised of what the student can do as a result of combining several "
             "course objectives.")
AT_THE_END = "At the conclusion of this course, the student should be able to"
# Lead-ins the filed reads held as a line of a list on 2026-12-30, one of each make among 97, and the lead each becomes
# where that is not the whole line.
LEAD_INS = [
    ("Upon satisfactory completion of the course, students will be able to:", None),   # Crafton Hills, 1,118 lists
    ("In the process of completing this course, students will:", None),                # Reedley, 722 lists
    ("At the end of the course, the student will be able to:", None), ("The student will:", None), ("Student will:", None),
    ("As a result of successful completion of this course, a student will be able to:", None),
    ("As a result of this learning experience, the student can:", None), ("The successful student will be able to:", None),
    ("As a result of this course, students will be able to:", None), ("Students will be able to", None),
    ("By the end of the semester students should be able to:", None), ("By the conclusion of the course, students will be able to:", None),
    ("Upon the successful completion of this course, the student will be able to:", None),
    ("Upon successfully completing this course, students will be able to:", None),
    ("In an applied setting, given instruction and/or demonstrations the student will be able to", None),
    ("After\xa0completing\xa0the\xa0course, successful students shall:", "After completing the course, successful students shall:"),
    ("At the end of this course, the student will....", "At the end of this course, the student will"),
    ("Upon successful completion of this course, the student will be able to\u2026",
     "Upon successful completion of this course, the student will be able to"),
    (AT_THE_END + " (Identical and Required):", AT_THE_END), (AT_THE_END + ": (Identical and Required)", AT_THE_END + ":"),
    ("Part 1 (Identical and Required): " + AT_THE_END + " (Identical and Required):", AT_THE_END),
    ("Part 1 - " + AT_THE_END + ":", AT_THE_END + ":"), ("PART 2 " + AT_THE_END + ":", AT_THE_END + ":"),
    ("Part 2: Course Student Learning Outcomes: " + AT_THE_END + ":", AT_THE_END + ":"),
    ("Course objectives:\xa0 " + AT_THE_END + ":", AT_THE_END + ":"),
    ("I Upon satisfactory completion of the course, students will be able to:",
     "Upon satisfactory completion of the course, students will be able to:"),
    # As typed in the Los Angeles district's library (the read of November 29, 2026): FRENCH 001 and FRENCH 002 at Southwest, POL SCI
    # 007 at West, CH DEV 022 at Harbor, VOC ED 152CE at Valley, JOURNAL 248 at Pierce, and West's ADM JUS 014, whose one SLO is this.
    ("1. Upon successful completion of the course, the student will be able:",
     "Upon successful completion of the course, the student will be able:"),
    ("Upon successful completion of the course, the student wil be able:", None),
    ("Upon successful completion of this course, the student will be able to\u2026 . (Use action verbs \u2013 see Bloom\u2019s Taxonomy below "
     "for \u201caction verbs requiring cognitive outcomes.\u201d)", "Upon successful completion of this course, the student will be able to"),
    ("Upon successful completion of this course, the student will be able to (use action verbs from Bloom's Taxonomy for cognitive "
     "outcomes).", "Upon successful completion of this course, the student will be able to"),
    ("7. Upon successful completion of this course, the student will be able to\u2026 (Use action verbs \u2013 see Bloom\u2019s Taxonomy below "
     "for \u201caction verbs requiring cognitive outcomes.\u201d)", "Upon successful completion of this course, the student will be able to"),
    ("Upon successful completion of this advanced course, the student will have had 'hands-on' experience in the following:", None),
    ("At the end of the course, a successful student will be able to students will be able to",
     "At the end of the course, a successful student will be able to")]
# A lead-in the page broke over two lines, as Southwest's MATH 235 (twice), MATH 236 and ENGLISH 234 hold it, and the lead it makes.
BROKEN_LEAD_INS = [
    ("Upon completion of this course, the", "student will be able to:", "Upon completion of this course, the student will be able to:"),
    ("As a result of this learning experience", "students can:", "As a result of this learning experience students can:"),
    ("Upon successful completion of this", "course, the student will be able to :",
     "Upon successful completion of this course, the student will be able to :"),
    ("As a result of this learning experience, the", "student can:", "As a result of this learning experience, the student can:")]
FORM_WORDS = [(HELP_LINE, "help"), ("Effective Fall 2018", "term"), ("Base Course: Course Objectives", "base_course"),
              ("Base Course: Course Student Learning Outcomes", "base_course")] + [
    (x, "part") for x in ("PART 2:", "Part 1:", "Part 2", "Part 1.", "Part I:", "Part II", "Part Two:", "Part # 1:", "I Part 1:",
                          "Part 1 (Identical and Required):")]
RUBRIC = ["Rubric", "Student Action:\xa0 Identifies relevant information and principles to apply",
          "0 points - Does not meet. Answer is neither correct nor reasonable.", "1 point - Partially meets.\xa0 Partially correct "
          "and complete method used.", "Scoring 4 points of the possible 6 points meets expectations."]
# The lists of the Los Angeles district's read that hold one, and the lines that leave, counted from 1.
LA_TYPED = {
    ("Harbor College", "CH DEV 022", "objective"): [1], ("Harbor College", "JOURNAL 258", "objective"): [1],
    ("Pierce College", "JOURNAL 238", "objective"): [1, 5], ("Pierce College", "JOURNAL 248", "objective"): [1],
    ("Pierce College", "JOURNAL 258", "objective"): [1], ("Pierce College", "JOURNAL 268", "objective"): [1],
    ("Southwest College", "ENGLISH 234", "objective"): [39, 40], ("Southwest College", "FRENCH 001", "objective"): [1],
    ("Southwest College", "FRENCH 002", "objective"): [1], ("Southwest College", "MATH 235", "objective"): [1, 2, 35, 36],
    ("Southwest College", "MATH 236", "objective"): [1, 2], ("Valley College", "VOC ED 152CE", "objective"): [7],
    ("West College", "ADM JUS 014", "slo"): [1], ("West College", "POL SCI 007", "objective"): [2]}
# Lines of the same reads that look like them and say something: outcomes that open with a lead-in, a part or a lab; the
# parts that have a name; the lead-ins that say which lines follow; the end of a line its page broke. The last four are
# made up.
SAYS_MORE = [
    "Upon completion of this course, students will be able to develop an understanding of the operation of a commercial "
    "bookkeeping software package. Specifically, they should be able to:",
    "Upon successful completion of the course, the student should be able to explain three of the following four ethical theories:",
    "At the end of the course, a successful student will be able to describe the brief history of set painters.",
    "By the end of the course students will be able to use advanced knowledge of vocabulary and grammar to accurately interpret "
    "and analyze written sections in target language.",
    "Students will be able to safely hang, circuit, focus stage lighting fixtures and operate a lighting system.",
    "A student will be able to identify conventional drafting tools.", "Students will identify and evaluate antitrust legislation.",
    "Students will demonstrate the mastery of higher level analytical skills:", "Students will be able to assist an attorney in:",
    "Students will learn how to:", "Upon completion of this course the student will have the following skills:",
    "The student will be able to solve real world problems of both a technical and artistic nature (PSLO 1,2,3):",
    "Part 2: Analyze production and costs of the firm.", "Part 1: Evaluate ethical issues in statistical practice.",
    "Part 2: Apply knowledge of development and major theoretical frameworks to child observations.",
    "Part 2: Local Course Objectives", "Part 1: Objectives", "Part 2: Optional objectives/outcomes:", "Part 2 Lab:", "Part 1. Words",
    "Part 2 (Honors Enhanced).", "Part 4: Reflection (300-400 words)", "Additional Course Objectives", "LAB OBJECTIVES",
    "In addition to the objectives above, the 2-unit student will be able to:", "The 1-unit student will be able to:",
    "Additional Course Objectives: " + AT_THE_END + ":", "CCN Required - " + AT_THE_END + ":",
    "Upon successful completion of the first semester of this course, the student should be able to:",
    "Working with material appropriate to this level, students will be able to:", "II BEHAVIORAL OBJECTIVES: The student will be able to:",
    "At the advanced beginner level, the student will:", "student will be able to:", "course, the student will be able to :",
    # The Los Angeles district: CHEM 051, CIS 219, POL SCI 007, CAOT 064, ECONMT 183, AUTOCOR 122, LAW 010.
    "Upon successful completion of this laboratory, the student will be able to", "COURSE OBJECTIVES \u2013 Lab",
    "COURSE OBJECTIVES \u2013 Lecture: If applicable,", "Course objectives will vary depending on the course that the student is working on. "
    "Some overall objectives follow:", "Students will define, describe, compare and contrast the various wiring methods permitted and "
    "required by the NEC for:", "*Upon successful completion of this course, the student will be able to explain shop safety procedures. They will",
    "At the end of the course, a successful student will be able to identify and use legal terminology.",
    "Lab: Perform lifeguarding skills", "Lecture 1: Explain pump theory.", "Specification in welding", "Specification sheets",
    "2 points - Meets.\xa0 Complete and correct method used.", "Effective listening and principles of constructive feedback.",
    "Rubric", "Rubrics for a weld test", "Effective Fall 2018 menus and their costs", "Base Course: Course Objectives and the honors project"]


# Colleges whose committed reads a check here files again: nine in ten of the rows, and each reason a line leaves for.
FORM_COLLEGES = ("Shasta College", "Crafton Hills College", "Reedley College", "Santa Ana College", "Ventura College", "Madera College",
                 "College of the Canyons", "Allan Hancock College", "Fresno City College", "Santiago Canyon College")


def form_misses():
    """The lines above that the rule gives another answer than the one written beside them."""
    form = lambda line, kind: list(reader._headings.form_lines([line], OTHER_URL, kind).values())
    want = [(line, "lead_in") for line, _ in LEAD_INS] + FORM_WORDS + [(line, None) for line in SAYS_MORE]
    return [line for line, why in want for kind in ("slo", "objective") if form(line, kind) != [why] * bool(why)] + [
        line for line, lead in LEAD_INS if reader._headings.lead_in(line) != (lead or line)] + [
        line for line in ("Lab", "Lecture", "LAB:", "Laboratory") if [form(line, "slo"), form(line, "objective")] != [["lecture_lab"], []]] + [
        RUBRIC[0]] * (reader._headings.form_lines(["Weld a joint."] + RUBRIC, OTHER_URL, "slo") != dict.fromkeys(range(1, 6), "rubric"))


@check("the outline form's own words leave either list with their reason, and a lead-in becomes the lead of a list that had none")
def _():
    weld, cut = "Weld a joint.", "Cut a plate."
    assert not form_misses(), form_misses()[:5]

    def row(slos, objs=(), lead=None, **more):
        return reader.settle_lists({"outcomes": list(slos), "shape": "list", "maps_to": None, "lead": lead, "heading": "SLOs",
                                    "objectives": list(objs), "objectives_lead": lead, "report": OTHER_URL, **more})
    for line, lead in LEAD_INS:
        got = row([line, weld, cut], [line, weld])
        assert (got["outcomes"], got["lead"], got["objectives"], got["objectives_lead"]) == (
            [weld, cut], lead or line, [weld], lead or line), (line, got)
        assert got["page_words"] == {k: {"lead_in": [line]} for k in ("slo", "objective")}, got["page_words"]
        assert got["fingerprint"] == reader.fingerprint([weld, cut]) and got["objectives_fingerprint"] == reader.fingerprint([weld])
        assert row([line, weld], [line, weld], "You will:")["lead"] == "You will:", "a lead the row carries stays"
    for line, why in FORM_WORDS:
        got = row([line, weld], [line, weld])
        assert got["outcomes"] == got["objectives"] == [weld] and got["shape"] == "paragraph", (line, got)
        assert got["page_words"] == {k: {why: [line]} for k in ("slo", "objective")} and got["lead"] is None, (line, got)
    # "Lecture" and "Lab" part a long objective list, and Madera's form goes on after its SLOs alone.
    for line, url, why in (("Lab", OTHER_URL, "lecture_lab"), ("Laboratory", OTHER_URL, "lecture_lab"), ("Lecture", OTHER_URL, "lecture_lab"),
                           ("Specifications", MADERA_URL, "section")):
        assert lists_after([weld, line], [weld, line], url) == ([weld], [weld, line], {"slo": {why: [line]}}), line
    assert lists_after([weld, "Specifications"], (), OTHER_URL)[2] is None
    # The first lead-in is the lead wherever it stands, and what each outcome maps to moves with it.
    first, second = LEAD_INS[0][0], LEAD_INS[1][0]
    got = row([weld, first, cut, second], maps_to=["ILO 1", None, "ILO 2", None])
    assert (got["outcomes"], got["maps_to"], got["lead"]) == ([weld, cut], ["ILO 1", "ILO 2"], first), got
    # A page that prints a list for each college: each list takes its own.
    got = row([], shape="none", groups=[{"outcomes": [second, weld], "shape": "list", "maps_to": None, "lead": None},
                                        {"outcomes": [cut], "shape": "paragraph", "maps_to": None, "lead": None}])
    assert [(g["outcomes"], g["lead"], g["shape"]) for g in got["groups"]] == [([weld], second, "paragraph"), ([cut], None, "paragraph")], got
    # A rubric leaves with the lines right under its name; the name or the lines by themselves stay.
    assert lists_after([weld] + RUBRIC + [cut], (), OTHER_URL) == ([weld, cut], [], {"slo": {"rubric": RUBRIC}})
    for lines in ([weld] + RUBRIC[1:], [weld, RUBRIC[0], cut], [weld, RUBRIC[0]]):
        assert lists_after(lines, (), OTHER_URL)[2] is None, lines
    # A list that holds nothing else is empty, with no lead over it, and its lines are named.
    got = row([HELP_LINE, first], [first])
    assert (got["outcomes"], got["shape"], got["lead"], got["objectives"], got["objectives_lead"]) == ([], "none", None, [], None), got
    assert got["page_words"] == {"slo": {"help": [HELP_LINE], "lead_in": [first]}, "objective": {"lead_in": [first]}}, got["page_words"]


# The Rancho Santiago district's form prints the names of its core competencies between the lines of a list. The objectives
# of Santa Ana's HSENG 097 and HSENG 065 and of Santiago Canyon's HSENG 067 as filed: each line, and whether it stays.
SAC_URL = "https://sac.curriqunet.com/DynamicReports/AllFieldsReportByEntity/10615?entityType=Course&reportId=267"
COMPETENCY_LISTS = {
    "HSENG 097": [("1.\xa0 Communication Skills:", 0), ("Use new vocabulary words in conversation and written form", 1),
                  ("2.\xa0 Thinking and Reasoning:", 0), ("Use context clues to develop vocabulary skills", 1),
                  ("Use word parts to find the meaning of a word", 1), ("Analyze word parts and word origins", 1),
                  ("Figure out a relationship between a pair of words and find a similar relationship between a second pair of words", 1),
                  ("3.\xa0 Information Competency:", 0), ("Utilize dictionaries and thesauruses to define vocabulary", 1),
                  ("4.\xa0 Diversity:", 0),
                  ("Recognize word origins in English that were derived from other languages\xa0 and cultures", 1),
                  ("6.\xa0 Life Skills:", 0), ("Establish an academic foundation of vocabulary words", 1)],
    "HSENG 065": [("Communication Skills:", 0), ("Reading and Writing", 0),
                  ("Identify and produce proper grammar, mechanics, and format in sentences and letters.", 1),
                  ("Thinking and Reasoning:", 0), ("Critical Thinking", 0), ("Classify four different types of sentences.", 1),
                  ("Information Management:", 0), ("Information Competency", 0), ("Technology Competency\xa0\xa0 \xa0N/A", 0),
                  ("Diversity:", 0)],
    "HSENG 067": [("1.\xa0 Communication Skills:", 0),
                  ("Write in an organized and grammatically correct method in order to explain ideas, express opinions, and support "
                   "conclusions", 1),
                  ("2.\xa0 Thinking and Reasoning:", 0), ("Express oneself in writing to solve problems and conflicts", 1),
                  ("Edit samples exercises and make revision", 1),
                  ("Apply knowledge of sentence structure to write sentences in a variety of ways", 1),
                  ("3.\xa0 Information Management:", 0), ("Information Competency", 0), ("Technology Competency", 0)]}
# The other names and numberings the form prints alone (HSENG 083, HSENG 084 and HSRDG 089 at both colleges).
COMPETENCIES = ("A.\xa0\xa0 \xa0Reading and Writing", "B.\xa0\xa0 \xa0Listening and Speaking", "a: Information Competency",
                "b: Technology Competency", "5.\xa0 Civic\xa0 responsibility", "Civic Responsibility", "Careers", "6.\xa0 Life Skills")
# Lines of the same two colleges where the name opens an outcome. The last one is made up.
COMPETENCY_OUTCOMES = (
    "Communication Skills Identify the 4 steps in the writing process",
    "Life Skills: The student will identify inter-professional collaboration.",
    "Information Management: Students will be able to employ ARC GIS technology.",
    "Reading and Writing - Students will learn the basics of the technical vocabulary of biology.",
    "Critical Thinking - Students will develop their critical thinking skills by evaluating scientific evidence to reach valid conclusions.",
    "Diversity - Students will compare and contrast the political histories of different ethnic/gender groups in American politics.",
    "Careers: The student will identify how to function knowledgeably, safely, and effectively in nursing practice.",
    "Critical Thinking: evaluate evidence")


@check("a core competency's name alone on its line leaves both lists of the Rancho Santiago form, and an outcome it opens stays")
def _():
    for code, printed in COMPETENCY_LISTS.items():
        lines, stay = [x for x, _ in printed], [x for x, mark in printed if mark]
        names = [x for x, mark in printed if not mark]
        got = lists_after(lines, lines, SAC_URL)
        assert got == (stay, stay, {k: {"form_heading": names} for k in ("slo", "objective")}), (code, got)
        # The rule is that form's alone: another host's page can list one of these as an item.
        assert lists_after(lines, lines, OTHER_URL) == (lines, lines, None), code
    weld = "Weld a joint."
    for name in COMPETENCIES:
        assert lists_after([name, weld], [weld, name], SAC_URL) == ([weld], [weld], {
            k: {"form_heading": [name]} for k in ("slo", "objective")}), name
    for line in COMPETENCY_OUTCOMES:
        assert lists_after([line, weld], [line, weld], SAC_URL) == ([line, weld], [line, weld], None), line


@check("the form-heading change, its undo and its receipt agree with the rule, and the load files the same lists from the committed reads")
def _():
    load = module("load_form_headings", "kb", "_course_outcomes_load.py")
    stem = os.path.join(ROOT, "kb", "migrations", "2026-12-31_s881_outline_form_headings")
    rec, up, undo = json.load(open(stem + "_receipt.json", encoding="utf-8")), open(stem + ".sql", encoding="utf-8").read(), open(
        stem + "_rollback.sql", encoding="utf-8").read()
    assert rec["rows"] == {"updated": len(rec["updated"]), "inserted": len(rec["inserted"])} == {"updated": 12, "inserted": 2}, rec["rows"]
    for text in (up, undo):
        assert text.startswith("-- declared-rows: public.course_outcomes 14\n") and "All 14 rows or nothing" in text, text[:200]
    filed = {}
    for slug in ("santa_ana", "santiago_canyon"):
        for r in load.rows_from(load.read_files("sac", [slug]), "sac")[0]:
            filed[(r["college"], r["course_code"], r["kind"])] = r
    # Santiago Canyon's rows of this change held Santa Ana's outlines: a later correction takes them out, so the load files none.
    with open(os.path.join(ROOT, "kb", "migrations", "2027-01-01_s881_santiago_canyon_own_outlines_receipt.json"), encoding="utf-8") as f:
        gone = {r["id"] for r in json.load(f)["removed"]}
    assert {e["college"] for e in rec["updated"] if e["id"] in gone} == {"Santiago Canyon College"}, "the later correction's rows"
    for e in rec["updated"]:
        said = {i: why for i, why in reader._headings.form_lines(e["before"], e["source_url"], e["kind"]).items()}
        stay = [x for i, x in enumerate(e["before"]) if i not in said]
        assert said == dict.fromkeys(e["places"], "form_heading") and (reader.fingerprint(e["before"]), reader.fingerprint(stay)) == (
            e["from"], e["to"]), (e["id"], said)
        assert "(%d, '%s', '%s', '%s', array[%s]::int[], '%s', '%s')" % (e["id"], e["college"], e["course_code"], e["kind"], ", ".join(
            map(str, e["places"])), e["from"], e["to"]) in up and "(%d, '%s', '%s', '%s', " % (e["id"], e["kind"], e["to"], e["from"]) in undo, e["id"]
        mine = filed.get((e["college"], e["course_code"], e["kind"]))
        assert (mine is None) if e["id"] in gone else mine["outcomes"] == stay, (e["id"], "the load files another list")
    # Santa Ana's HSENG 065 held no list: the two rows are what the load files from its outline.
    for r in rec["inserted"]:
        mine = filed[(r["college"], r["course_code"], r["kind"])]
        assert (r["college"], r["course_code"]) == ("Santa Ana College", "HSENG 065") and {k: mine[k] for k in mine if k in r} == {
            k: r[k] for k in mine if k in r} and r["fingerprint"] in up and r["fingerprint"] in undo, (r["kind"], mine)
    assert {r["kind"] for r in rec["inserted"]} == {"slo", "objective"}


@check("the Los Angeles lists, their undo and their receipt agree with the rule and the code plan, and the load files the same rows from the committed read")
def _():
    load, lit = module("load_los_angeles_lists", "kb", "_course_outcomes_load.py"), lambda s: "'%s'" % s.replace("'", "''")
    stem = os.path.join(ROOT, "kb", "migrations", "2027-01-01_s881_los_angeles_outline_lists")
    rec, up, undo = json.load(open(stem + "_receipt.json", encoding="utf-8")), open(stem + ".sql", encoding="utf-8").read(), open(
        stem + "_rollback.sql", encoding="utf-8").read()
    assert rec["rows"] == {"updated": len(rec["shorter"] + rec["given"]), "deleted": len(rec["deleted"]), "inserted": len(rec["copied"])} == {
        "updated": 17, "deleted": 2, "inserted": 2}, rec["rows"]
    for text in (up, undo):
        assert text.startswith("-- declared-rows: public.course_outcomes 21\n") and "All 21 rows or nothing" in text, text[:200]
    filed = {}
    for r in load.rows_from(load.read_files("laccd"), "laccd")[0]:
        filed.setdefault((r["college"], r["course_code"], r["kind"]), []).append(r)
    for e in rec["shorter"]:
        said = reader._headings.form_lines(e["before"], e["source_url"], e["kind"])
        stay = [x for i, x in enumerate(e["before"]) if i not in said]
        assert (sorted(said), sorted(set(said.values()))) == (e["places"], e["why"]) and (
            reader.fingerprint(e["before"]), reader.fingerprint(stay)) == (e["from"], e["to"]), (e["id"], said)
        assert "(%d, %s, array[%s]::int[], %s, '%s', '%s')" % (e["id"], ", ".join(map(lit, (e["college"], e["course_code"], e["kind"]))), ", ".join(
            map(str, e["places"])), lit(e["lead"]), e["from"], e["to"]) in up and "(%d, %s, '%s')" % (
            e["id"], lit(e["course_code"]), e["to"]) in undo and '{"id": %d, ' % e["id"] in undo, e["id"]
        assert [(r["outcomes"], r["lead"]) for r in filed[(e["college"], e["course_code"], e["kind"])]] == [(stay, e["lead"])], (
            e["id"], "the load files another list")
    # Valley's BRDCSTG 003 takes its newer outline. West's outline of the survey's second half stands under its own code, and
    # ART 101, the first half, takes what the outline of ARTH C1100 says.
    for e in rec["given"]:
        mine = filed.get((e["college"], e["becomes"].get("course_code", e["course_code"]), e["kind"])) or []
        assert len(mine) == 1, (e["id"], "the load files %d lists" % len(mine))
        r = mine[0]
        assert {k: r[k] for k in e["becomes"] if k != "read_run"} == {k: v for k, v in e["becomes"].items() if k != "read_run"}, (e["id"], r)
        assert r["fingerprint"] == e["becomes"].get("fingerprint", r["fingerprint"]) and "(%d, %s, '%s')" % (
            e["id"], lit(r["course_code"]), r["fingerprint"]) in undo and '{"id": %d, ' % e["id"] in undo, e["id"]
    west = "West Los Angeles College"
    assert not {(west, "ART 101", "slo"), (west, "ART 101", "objective"), (west, "ADM JUS 014", "slo")} & set(filed)
    for e in rec["copied"]:
        r = filed[(west, "ARTH C1100", e["kind"])]
        assert [(x["outcomes"], x["fingerprint"]) for x in r] == [(e["outcomes"], e["fingerprint"])] and "outline_of:ARTH C1100" in e["flags"], e["kind"]
    # What leaves: a list that is a lead-in alone, and the statewide list of the course that has the college's own now.
    empty, state = rec["deleted"]
    assert len(reader._headings.form_lines(empty["outcomes"], empty["source_url"], "slo")) == len(empty["outcomes"]) == 1, empty["outcomes"]
    assert (state["course_code"], state["flags"]) == ("ARTH C1200", ["statewide_template"]), state["flags"]
    for e in rec["deleted"]:
        assert "(%d, %s, '%s')" % (e["id"], ", ".join(map(lit, (e["college"], e["course_code"], e["kind"]))), e["fingerprint"]) in up, e["id"]
        assert '{"id": %d, ' % e["id"] in undo, e["id"]


@check("a lead-in the page broke over two lines leaves whole and becomes the lead, and each half by itself stays")
def _():
    weld, cut = "Weld a joint.", "Cut a plate."
    for start, end, lead in BROKEN_LEAD_INS:
        row = {"outcomes": [], "shape": "none", "maps_to": None, "objectives": [start, end, weld, cut], "objectives_lead": None, "report": OTHER_URL}
        got = reader.settle_lists(row)
        assert (got["objectives"], got["objectives_lead"]) == ([weld, cut], lead), (start, got)
        assert got["page_words"] == {"objective": {"lead_in": [start, end]}}, got["page_words"]
        assert reader.settle_lists({**row, "objectives": [weld, start, end, cut], "objectives_lead": "You will:"})["objectives_lead"] == "You will:"
        for lines in ([start, weld], [weld, end], [start, weld, end], [start, end.capitalize(), weld]):
            assert reader.settle_lists({**row, "objectives": lines})["objectives"] == [
                x for x in lines if x != end.capitalize() or not reader._headings.lead_in(x)], (start, lines)
    # An outcome that opens like the first half and runs on over the line stays, both halves.
    for lines in (["Upon completion of this course, the", "student will be able to weld a joint."], [weld, "student will be able to:"]):
        row = {"outcomes": lines, "shape": "list", "maps_to": None, "objectives": lines, "report": OTHER_URL}
        assert reader.settle_lists(row)["objectives"] == lines, lines


@check("of the Los Angeles district's lists on file, 14 hold a lead-in typed another way, and the rule finds no other")
def _():
    headings, of = reader._headings, {}
    for r in filed_rows("laccd", "46277024152"):
        for kind, items in (("slo", "outcomes"), ("objective", "objectives")):
            said = headings._said(r.get(items) or [])
            typed = [i for i, why in headings.form_lines(said, r["report"], kind).items()
                     if why == "lead_in" and not (said[i][:1].isupper() and headings.LEAD_IN.fullmatch(said[i]))]
            if typed:
                of[(r["college"].replace("Los Angeles ", ""), r["code"], kind)] = [i + 1 for i in typed]
    assert of == LA_TYPED, of


@check("GUARD: an outcome that opens like a lead-in stays as printed, and so do a part with a name and a lead-in that says which lines follow")
def _():
    for url in (ELUMEN_URL, OTHER_URL, MADERA_URL, None):
        for line in SAYS_MORE:
            row = {"outcomes": [line], "shape": "paragraph", "maps_to": None, "objectives": [line, "Weld a joint."], "report": url}
            assert reader.settle_lists(row) is row, (line, reader.settle_lists(row).get("page_words"))
        # Among the form's words the same lines stay, in the same order.
        among = [x for i, line in enumerate(SAYS_MORE) for x in (FORM_WORDS[i % len(FORM_WORDS)][0], LEAD_INS[i % len(LEAD_INS)][0], line)]
        assert lists_after(among, among, url)[:2] == (SAYS_MORE, SAYS_MORE), url


@check("GUARD: the lines above hold the rule: with one case taken out a form's word stays, and with an end left open an outcome leaves")
def _():
    headings, never = reader._headings, re.compile(r"(?!)")
    wide = lambda p: re.compile(p.pattern + ".*", p.flags)
    rules = ("LEAD_IN", "LEAD_IN_AS_TYPED", "PART_NUMBER", "BASE_COURSE", "TERM_OF_EFFECT", "LECTURE_LAB")
    bent = [(name, never) for name in rules] + [(name, wide(getattr(headings, name))) for name in rules] + [
        ("HELP_TEXT", None), ("RUBRIC_NAME", None)]
    for name, other in bent:
        own = getattr(headings, name)
        setattr(headings, name, other)
        try:
            assert form_misses(), "%s: no line above sees the change to %r" % (name, other)
        finally:
            setattr(headings, name, own)
    assert not form_misses(), form_misses()[:5]


@check("Shasta's help text and Crafton Hills' and Reedley's lead-ins leave their filed lists, and every other line stays as printed")
def _():
    from collections import Counter
    n, leads, topics = Counter(), Counter(), []
    for folder, run in (("shasta", "43168135589"), ("shasta", "49236150006"), ("craftonhills", "44509906805"),
                        ("craftonhills", "52067593461"), ("reedley", "47617130972")):
        for r in filed_rows(folder, run):
            got = reader.settle_lists(r)
            for kind, items, lead in (("slo", "outcomes", "lead"), ("objective", "objectives", "objectives_lead")):
                words = (got.get("page_words") or {}).get(kind) or {}
                if "content_topic" in words:
                    topics.append(r["code"])   # its whole list is a topic of the course content (own_heading)
                    continue
                gone = [x for lines in words.values() for x in lines]
                n.update((folder, kind, why) for why in words)
                # Four Reedley outcomes lose the number printed before them too (S880).
                labels = "labels_off" in got and kind == "slo"
                assert labels or got[items] == [x for x in r[items] if x not in gone], (r["code"], kind)
                assert Counter(gone) == Counter(r[items]) - Counter(got[items]) or labels, (r["code"], kind)
                assert got[items] or not r[items], (r["code"], "a list is left empty")
                if got[lead] != r[lead]:
                    assert r[lead] is None and got[lead] == words["lead_in"][0], (r["code"], got[lead])
                    leads[folder, kind] += 1
    assert n == {("shasta", "slo", "help"): 867, ("shasta", "slo", "lead_in"): 2, ("shasta", "slo", "rubric"): 3,
                 ("craftonhills", "slo", "lead_in"): 541, ("craftonhills", "slo", "base_course"): 14,
                 ("craftonhills", "objective", "lead_in"): 559, ("craftonhills", "objective", "base_course"): 27,
                 ("reedley", "objective", "lead_in"): 722}, n
    assert leads == {("shasta", "slo"): 2, ("craftonhills", "slo"): 541, ("craftonhills", "objective"): 559, ("reedley", "objective"): 722}, leads
    assert topics == ["FIRS 104", "FTWO 125"], topics


# Where a form prints "Lecture" or "Lab" before each objective, and where such lines part a list (S881).
COMPTON = "https://compton.curriqunet.com/DynamicReports/AllFieldsReportByEntity/1170?entityType=Course&reportId=144"
WELD, TEST, READ = "Weld a joint.", "Test a weld.", "Read a drawing."


@check("the label that a form prints before each objective leaves, and where a few labels part the list they stay")
def _():
    each = ((["Lecture", READ, "Lecture", TEST, "Lab", WELD], [READ, TEST, WELD]), (["Lab:", WELD], [WELD]),
            (["Lecture", READ, "Lab", WELD], [READ, WELD]),
            # The label is printed again for the next objective, so an objective without one is beside the point.
            ([READ, "Lab", WELD, "Lab", TEST, "Examine a seam."], [READ, WELD, TEST, "Examine a seam."]),
            # The last objective was left empty.
            (["Lab", WELD, "Lab", TEST, READ, "Lab"], [WELD, TEST, READ]))
    for printed, kept in each:
        got = lists_after([], printed, COMPTON)
        assert got[1] == kept, (printed, got[1])
        row = reader.settle_lists({"outcomes": [], "shape": "none", "maps_to": None, "objectives": printed, "report": COMPTON})
        assert row["page_words"]["objective"]["lecture_lab"] == [x for x in printed if x not in kept], printed
    for parted in (["Lecture", READ, TEST, "Lab", WELD], ["Lecture:", READ, TEST, "Lab:", WELD, "Lecture:", "Name a tool."],
                   ["Lecture:", "Lecture:", READ, READ, TEST, TEST], ["Lab", WELD, TEST, "Lab"], ["Lab", WELD, TEST],
                   ["Lecture", "Lab"], [WELD, "Lab"], ["Lecture", READ, "Lecture hall safety", TEST]):
        for url in (COMPTON, ELUMEN_URL):
            row = {"outcomes": [], "shape": "none", "maps_to": None, "objectives": parted, "report": url}
            assert reader.settle_lists(row) is row, (parted, reader.settle_lists(row)["objectives"])


@check("an objective that the page broke over lines is whole again where the form labels each one, and nowhere else")
def _():
    broken = ["Lecture", "Explore early childhood models,", "approaches, and practices to inform and", "evaluate curriculum.",
              "Lecture", "and a label stands above this line.", "Lab", "Interpret welding symbols and", "Examination symbols."]
    row = {"outcomes": [], "shape": "none", "maps_to": None, "objectives": broken, "report": COMPTON}
    got = reader.settle_lists(row)
    assert got["objectives"] == ["Explore early childhood models, approaches, and practices to inform and evaluate curriculum.",
                                 "and a label stands above this line.", "Interpret welding symbols and", "Examination symbols."], got["objectives"]
    assert got["ends_joined"] == {"objective": broken[2:4]} and got["objectives_fingerprint"] == reader.fingerprint(got["objectives"])
    for lines in (broken[1:4], ["Lecture"] + broken[1:4] + ["Lab", WELD]):
        same = {**row, "objectives": lines}
        assert reader.settle_lists(same) is same, lines


@check("Compton's filed read: 3,877 labels leave 402 objective lists, 58 broken lines join, four topics of the content leave whole, and no other word moves")
def _():
    from collections import Counter
    label = reader._headings.LECTURE_LAB
    n, topics = Counter(), []
    for r in filed_rows("compton", "53173824932"):
        got = reader.settle_lists(r)
        words = (got.get("page_words") or {}).get("objective") or {}
        if "content_topic" in words:
            topics.append(r["code"])
            assert got["objectives"] == [], r["code"]
            continue
        bare = [x for x in r["objectives"] if not label.fullmatch(x)]
        assert " ".join(got["objectives"]) == " ".join(bare), r["code"]
        n.update(labels=len(r["objectives"]) - len(bare), lists=len(bare) < len(r["objectives"]), items=len(got["objectives"]),
                 joined=len((got.get("ends_joined") or {}).get("objective") or []))
        assert len(words.get("lecture_lab") or []) == len(r["objectives"]) - len(bare), r["code"]
    assert n == {"labels": 3877, "lists": 402, "items": 5005, "joined": 58}, n
    assert topics == ["ENGL 243", "MUSI 145", "WELD 105", "WELD 108"], topics


@check("the \"Lecture\" and \"Lab\" lines that part 749 filed objective lists of other colleges all stay, College of the Canyons' 555 among them")
def _():
    from collections import Counter
    headings, n = reader._headings, Counter()
    for path in glob.glob(os.path.join(ROOT, "kb", "course_outcomes", "*", "read_*.json")):
        folder = os.path.basename(os.path.dirname(path))
        text = open(path).read()
        if folder == "compton" or not re.search(r'"(?:Lecture|Lab):?"', text, re.I):
            continue
        for r in json.loads(text)["rows"]:
            said = headings._said(r.get("objectives") or [])
            if any(headings.LECTURE_LAB.fullmatch(x) for x in said):
                n[folder] += 1
                assert headings.item_labels(said) == [] and headings._items_whole(r) is r, (folder, r["code"])
    assert n["elumen_canyons"] >= 555 and sum(n.values()) >= 749, n


@check("a reread of Compton's MUSI 145 files the objectives under the outline's own heading, and its topic of the same name stays on the row")
def _():
    page = ("Course Content\nCourse Objectives\nStick Selection\nGrips\nApproximate Time In Hours\n4.00\n"
            "Course Objectives\nUpon successful completion of the course, the student will demonstrate the ability to:\nLab\n"
            "Perform a roll.\nLab\nRead a drum part.\nStudent Learning Outcomes\nPlay a solo.\n")
    row = {"status": 200, "report": COMPTON, "outcomes": ["Play a solo."], "shape": "paragraph", "maps_to": None,
           "objectives": ["Stick Selection", "Grips", "Approximate Time In Hours", "4.00"], "objectives_heading": "Course Objectives",
           "objectives_lead": None, "objectives_fingerprint": "x"}
    got = reader.settle_lists(reader.own_section(row, page))
    assert got["objectives"] == ["Perform a roll.", "Read a drum part."], got["objectives"]
    assert got["page_words"]["objective"]["content_topic"][1:] == row["objectives"], got["page_words"]
    other = {**row, "report": COMPTON.replace("144", "145")}
    assert reader.settle_lists(other) is other


# Each report whose course content has carried an objectives heading, and the reads on file: how many lists stand under
# the report's own words and how many under others. Each of the others was read whole on December 31, 2026: topics and
# assignments, and no objective of the course.
OWN_WORDS = {"saddleback.curriqunet.com/201": (("saddleback", "44892658073"), 1290, 11),
             "hancockcollege.curriqunet.com/296": (("hancockcollege", "44252776105", "49315775018", "52529864175"), 903, 6),
             "shasta.curriqunet.com/1": (("shasta", "43168135589", "49236150006"), 864, 2),
             "victorvalley.curriqunet.com/270": (("victorvalley", "50213577983", "52536883835"), 841, 5),
             "riohondo.curriqunet.com/358": (("riohondo", "44893126504"), 875, 1)}


@check("of 4,798 filed objective lists of five reports, the 25 that are topics of the course content leave whole and the other 4,773 stay")
def _():
    record = reader._OBJ_RECORD
    left = {}
    for key, ((folder, *runs), own, others) in OWN_WORDS.items():
        rows = [r for run in runs for r in filed_rows(folder, run) if record.report_key(r["report"]) == key and r.get("objectives")]
        out = {r["code"]: r for r in rows if reader._headings._topics_out(r) is not r}
        assert (len(rows) - len(out), len(out)) == (own, others), (key, len(rows), len(out))
        assert all(r["objectives_heading"] == record.OWN_OBJECTIVES_HEADING[key] for r in rows if r["code"] not in out), key
        for code, r in out.items():
            got = reader.settle_lists(r)
            assert got["objectives"] == [] and got["objectives_heading"] is None and got["objectives_fingerprint"] is None, code
            assert got["page_words"]["objective"] == {"content_topic": [r["objectives_heading"]] + r["objectives"]}, code
            assert {k: got[k] for k in ("code", "report", "status")} == {k: r[k] for k in ("code", "report", "status")}, code
        left[key] = sorted(out)
    assert left["riohondo.curriqunet.com/358"] == ["THTR 231"] and "AUTO 180WE" in left["saddleback.curriqunet.com/201"], left
    # The letters are the template's: Delta's AJ 30 lists "Course objectives" as a topic, and its report prints a capital O.
    delta = "https://delta.curricunet.com/DynamicReports/AllFieldsReportByEntity/9273?entityType=Course&reportId=248"
    topic = {"report": delta, "outcomes": [], "objectives": ["Introduction / Syllabus", "Recruiting"], "objectives_heading": "Course objectives"}
    assert reader.settle_lists(topic)["objectives"] == []
    for same in ({**topic, "objectives_heading": "Course Objectives"}, {**topic, "objectives_heading": None},
                 {**topic, "report": delta.replace("248", "249")}, {**topic, "report": ELUMEN_URL}):
        assert reader.settle_lists(same) is same, same


@check("on a page that prints a topic of its content under an objectives heading, the reader files the objectives below the report's own words")
def _():
    own = reader._OBJ_RECORD.OWN_OBJECTIVES_HEADING

    def read(report, text):
        """The row as a full read files it: the base parse, then the host's steps with the page's text."""
        rows = [{"code": "X 1", "status": 200, "report": report, "outcomes": [], "shape": "none", "maps_to": None, **reader.objectives_of(text)}]
        reader.settle_row(rows, {**rows[0], "_text": text})
        return rows[0]
    wrong = {k: [r for run in runs for r in filed_rows(f, run) if reader._OBJ_RECORD.report_key(r["report"]) == k and r.get("objectives")
                 and r["objectives_heading"] != own[k]] for k, ((f, *runs), _n, _m) in OWN_WORDS.items()}
    pages = 0
    for trial in ("43157883293", "43666464754", "50208672883"):   # Shasta, Allan Hancock, Victor Valley
        folder = os.path.join(ROOT, "kb", "course_outcomes", "trial_" + trial)
        for r in json.load(open(os.path.join(folder, "read.json")))["rows"]:
            key = reader._OBJ_RECORD.report_key(r["report"])
            if key not in own:
                continue   # Allan Hancock's noncredit report (503) prints no list under another report's words
            text = open(os.path.join(folder, reader.page_stem(r) + ".txt")).read()
            clean = read(r["report"], text)
            assert clean["objectives"] and clean["objectives_heading"] == own[key] and "page_words" not in clean, r["code"]
            lines = text.split("\n")
            at = max(i for i, x in enumerate(lines) if reader.HEAD_NUMBER.sub("", x.strip()).rstrip(": ") == own[key])
            topics = [[w["objectives_heading"]] + w["objectives"] for w in wrong[key]]
            if key == "shasta.curriqunet.com/1":
                topics.append(["Objectives", "Fire service history", "Station duties"])   # the report's own word, as FIRS 70 lists it
            for topic in topics:
                # The content stands above the objectives, and at Victor Valley below the outcomes.
                place = next(i for i, x in enumerate(lines) if x.startswith("17. ")) + 1 if key.startswith("victor") else at
                page = "\n".join(lines[:place] + topic + [""] + lines[place:])
                assert reader.objectives_of(page)["objectives_heading"] == topic[0], (r["code"], topic[0])
                got = read(r["report"], page)
                assert {k: got[k] for k in clean} == clean, (r["code"], topic[0], got["objectives"][:2])
                assert got["page_words"]["objective"]["content_topic"][:2] == topic[:2], (r["code"], got["page_words"])
                pages += 1
    assert pages == 12 * 3 + 11 * 6 + 12 * 5, pages
    # San Joaquin Delta's outline as it prints (ECE 21, trial 53031359939), with the topic AJ 30 lists in its content. An
    # outline that prints nothing under the report's own words files no objective, never the topic.
    delta = "https://delta.curricunet.com/DynamicReports/AllFieldsReportByEntity/%s?entityType=Course&reportId=248"
    lead = "Upon successful completion of this course, the student will be able to:"
    objectives = ["Summarize major theories of child development.", "Identify the typical progression of development across all domains."]
    page = ["Course Content:", "Lecture Content", "Course objectives", "Introduction / Syllabus", "Recruiting", "Lab Content",
            "Course Objectives:", lead, *objectives, "Course Learning Outcomes:", lead, "Students will apply knowledge of development.",
            "Methods of Instruction:", "Lecture"]
    got = read(delta % "9273", "\n".join(page))
    assert (got["objectives"], got["objectives_heading"], got["objectives_lead"]) == (objectives, "Course Objectives", lead), got
    assert got["page_words"] == {"objective": {"content_topic": ["Course objectives", "Introduction / Syllabus", "Recruiting"]}}, got
    got = read(delta % "9273", "\n".join(x for x in page if x not in objectives))
    assert got["objectives"] == [] and got["page_words"]["objective"]["content_topic"][0] == "Course objectives", got
    # Saddleback and Rio Hondo keep no page text. Each read filed its pages' headings: the report's own words stand once,
    # above the SLO heading, on every page that has objectives, and below the topic's on the 12.
    for key, prints in (("saddleback.curriqunet.com/201", 1301), ("riohondo.curriqunet.com/358", 876)):
        (folder, run), _n, _m = OWN_WORDS[key]
        once = 0
        for r in filed_rows(folder, run):
            if reader._OBJ_RECORD.report_key(r["report"]) != key or r["status"] != 200:
                continue
            heads = [re.sub(r"^[IVX]+\. ", "", h) for h in r["section_heads"]]
            slo = max([i for i, h in enumerate(heads) if h.startswith("STUDENT LEARNING OUTCOME")] or [len(heads)])
            stands = [i < slo for i, h in enumerate(heads) if h == own[key].upper()]
            assert stands in ([True], []) and (stands or not r.get("objectives")), (r["code"], heads)   # ET 299 prints none
            once += len(stands)
            if r.get("objectives") and r["objectives_heading"] != own[key]:
                assert heads.index(r["objectives_heading"].upper()) < heads.index(own[key].upper()), (r["code"], heads)
        assert once == prints, (key, once)
    # A full read hands the page's text over for these reports, and not for Irvine Valley's on Saddleback's site.
    url = "https://%s/DynamicReports/AllFieldsReportByEntity/1?entityType=Course&reportId=%s"
    assert all(reader.needs_page_text(url % tuple(k.split("/"))) for k in own)
    assert not reader.needs_page_text(url % ("saddleback.curriqunet.com", "198"))


@check("the load files no objectives from a topic of the course content, and its skip says so; the course's outcomes load")
def _():
    import tempfile
    load = module("load_content_topic", "kb", "_course_outcomes_load.py")
    filed = {r["code"]: r for r in filed_rows("riohondo", "44893126504")}
    rows = [filed["THTR 230"], filed["THTR 231"]]
    assert [r["objectives_heading"] for r in rows] == ["Course Objectives", "Objectives"], [r["objectives_heading"] for r in rows]
    with tempfile.NamedTemporaryFile("w", suffix=".json", delete=False) as f:
        json.dump({"run": "44893126504", "collects": ["slo", "objective"], "rows": rows}, f)
    try:
        got, skipped = load.rows_from([f.name], "riohondo")
    finally:
        os.unlink(f.name)
    assert sorted((r["course_code"], r["kind"]) for r in got) == [("THTR 230", "objective"), ("THTR 230", "slo"), ("THTR 231", "slo")], got
    assert [(s["course_code"], s["kind"]) for s in skipped] == [("THTR 231", "objective")], skipped
    assert skipped[0]["why"].startswith("the objective list held only a topic of the course content (Objectives, "), skipped[0]["why"]


@check("the load files a list without the form's words, a lead-in as its lead, and prints each count; an outside read and an untitled group too")
def _():
    import tempfile
    load = module("load_form_words", "kb", "_course_outcomes_load.py")
    weld, cut, lead = "Weld a joint.", "Cut a plate.", LEAD_INS[0][0]

    def page(code, slos, objs, **more):
        return {"code": code, "status": 200, "report": ELUMEN_URL.replace("weld1", code.replace(" ", "").lower()),
                "named_by": ["mission"], "shape": "list" if len(slos) > 1 else "paragraph" if slos else "none",
                "heading": "Learning Outcomes", "lead": None, "outcomes": slos, "maps_to": None,
                "fingerprint": load.fingerprint(slos) if slos else None, "objectives": objs,
                "objectives_heading": "Course Objectives", "objectives_lead": None,
                "objectives_fingerprint": load.fingerprint(objs) if objs else None, **more}

    def rows_of(rows, host=""):
        with tempfile.NamedTemporaryFile("w", suffix=".json", delete=False) as f:
            json.dump({"run": "20261230000001", "collects": ["slo", "objective"], "rows": rows}, f)
        try:
            return load.rows_from([f.name], host)
        finally:
            os.unlink(f.name)
    pages = [page("WELD 1", [HELP_LINE, weld, cut], [lead, weld]), page("WELD 2", [lead, weld], [lead, cut], objectives_lead="You will:"),
             page("WELD 3", ["PART 2:", weld], ["Part 1:", weld, "Part 2:", cut]), page("WELD 4", [HELP_LINE], [weld])]
    got, skipped = rows_of(pages)
    assert {(r["course_code"], r["kind"]): (r["outcomes"], r["lead"], r["shape"]) for r in got} == {
        ("WELD 1", "slo"): ([weld, cut], None, "list"), ("WELD 1", "objective"): ([weld], lead, "paragraph"),
        ("WELD 2", "slo"): ([weld], lead, "paragraph"), ("WELD 2", "objective"): ([cut], "You will:", "paragraph"),
        ("WELD 3", "slo"): ([weld], None, "paragraph"), ("WELD 3", "objective"): ([weld, cut], None, "list"),
        ("WELD 4", "objective"): ([weld], None, "paragraph")}, got
    assert all(r["fingerprint"] == load.fingerprint(r["outcomes"]) and "page_words" not in r for r in got), got
    assert {k[1:]: v for k, v in load.PAGE_WORDS.items()} == {
        ("slo", "help"): [1, 1], ("slo", "lead_in"): [1, 1], ("objective", "lead_in"): [2, 2], ("slo", "part"): [1, 1],
        ("objective", "part"): [1, 2]}, load.PAGE_WORDS
    said = "\n".join(load.page_word_lines())
    assert "Mission College: 2 line(s) from 2 objective list(s): a lead-in, kept as the list's lead where it had none" in said, said
    assert "Mission College: 1 line(s) from 1 SLO list(s): the form's help text" in said, said
    assert [s["course_code"] for s in skipped] == ["WELD 4"] and "only the page's own words (Broader than" in skipped[0]["why"], skipped
    # A row the reader settled itself loads the same way.
    assert rows_of([reader.settle_lists(p) for p in pages])[0] == got
    # An untitled district report files its groups as one list, under the first group's lead (Saddleback's report 198).
    group = lambda *lines: {"group": None, "outcomes": list(lines), "lead": None, "heading": None, "maps_to": None, "shape": "list",
                            "fingerprint": load.fingerprint(list(lines))}
    row = page("WELD 5", [], [], shape="groups", groups=[group(lead, weld), group(cut)], named_by=["saddleback"],
               report="https://saddleback.curriqunet.com/DynamicReports/AllFieldsReportByEntity/9?entityType=Course&reportId=198")
    assert load.untitled_groups("saddleback", row), "the report no longer reads as untitled"
    got, _skipped = rows_of([row], "saddleback")
    assert [(r["outcomes"], r["lead"]) for r in got] == [([weld, cut], lead)], got


@check("the form-words migration, its undo and its receipt agree line by line, and the load files the same rows from the committed reads")
def _():
    fix = module("form_words_fix", "kb", "_outcome_form_words_fix.py")
    rec, up, undo = json.loads(fix.read(fix.RECEIPT)), fix.read(fix.FORWARD), fix.read(fix.UNDO)
    assert not fix.problems(rec, up, undo), fix.problems(rec, up, undo)[:3]
    assert rec["rows"] == {"updated": len(rec["updated"]), "given_a_lead": sum(1 for e in rec["updated"] if e["lead"])}, rec["rows"]
    for text in (up, undo):
        assert text.startswith("-- declared-rows: public.course_outcomes %d\n" % len(rec["updated"])), text[:80]
        assert len(text.encode()) < 475000, len(text.encode())   # the largest the runner has applied is 474,994 bytes
        assert "All %d or nothing is written" % len(rec["updated"]) in text and not re.search(r"^\s*(begin|commit)\b", text, re.I | re.M)
    # Every line that left is one the receipt names once, with the times it left, and an undo puts each back.
    from collections import Counter
    times = Counter(n for e in rec["updated"] for n in e["lines"])
    assert times == {x["n"]: x["times"] for x in rec["lines"]} and len({x["line"] for x in rec["lines"]}) == len(rec["lines"])
    # The check itself fails on a changed place, a changed fingerprint, a lead that is not the lead-in's and a changed file.
    for bend in (lambda r: r["updated"][0]["places"].append(9), lambda r: r["updated"][5].update(to="0" * 32),
                 lambda r: next(x for x in r["lines"] if x["why"] == "lead_in").update(lead="You will:"),
                 lambda r: r["updated"][0].update(lead=None if r["updated"][0]["lead"] else 2)):
        bent = json.loads(json.dumps(rec))
        bend(bent)
        assert fix.problems(bent, up, undo), bent["updated"][0]
    assert fix.problems(rec, up.replace("the", "a", 1), undo) == ["%s is not what the receipt gives" % fix.FORWARD]
    assert fix.problems(rec, up, undo.replace("the", "a", 1)) == ["%s is not what the receipt gives" % fix.UNDO]
    if "applied" not in rec:   # after the apply the receipt is a record, and the rule may grow
        bent = json.loads(json.dumps(rec))
        bent["lines"][0]["line"] = "Weld a joint."
        assert "row %d loses a line the rule keeps" % next(e["id"] for e in rec["updated"] if 1 in e["lines"]) in fix.problems(bent, up, undo)
        # The largest and the most mixed colleges here; --check reads the committed reads of all 40.
        some = {c: fix.FOLDERS[c] for c in FORM_COLLEGES}
        compared, differs = fix.load_problems(rec, some)
        assert not differs and compared == sum(1 for e in rec["updated"] if e["college"] in some) > 2500, (compared, differs[:3])
        bent = json.loads(json.dumps(rec))
        e = next(e for e in bent["updated"] if e["college"] == "Shasta College")
        e["places"] = [p + 1 for p in e["places"]]
        assert fix.load_problems(bent, {"Shasta College": fix.FOLDERS["Shasta College"]})[1], "a changed place is not seen"


@check("the form-words plan names each line once and each row's places, and stops at a case its SQL has no answer for")
def _():
    fix = module("form_words_plan", "kb", "_outcome_form_words_fix.py")
    weld, cut, lead = "Weld a joint.", "Cut a plate.", LEAD_INS[0][0]
    marked = "Part 1 - " + AT_THE_END + ":"

    def row(i, code, lines, kind="slo", **more):
        return {**dict.fromkeys(fix.COLUMNS), "id": i, "college": "Mission College", "course_code": code, "outcomes": lines,
                "shape": fix.shape(lines), "fingerprint": reader.fingerprint(lines), "kind": kind, "read_run": 1,
                "source_url": ELUMEN_URL + code, **more}
    p = fix.plan([row(5, "A", [HELP_LINE, weld, cut]), row(4, "B", [lead, weld], "objective"), row(3, "C", [weld, cut]),
                  row(2, "D", ["Part 1:", marked, weld, lead]), row(1, "E", [lead, weld], lead="You will:")])
    assert [(x["n"], x["why"], x["times"], x["line"], x.get("lead")) for x in p["lines"]] == [
        (1, "help", 1, HELP_LINE, None), (2, "lead_in", 3, lead, lead), (3, "lead_in", 1, marked, AT_THE_END + ":"),
        (4, "part", 1, "Part 1:", None)], p["lines"]
    assert [(e["id"], e["places"], e["lines"], e["lead"], e["shape"]) for e in p["updated"]] == [
        (1, [0], [2], None, ["list", "paragraph"]), (2, [0, 1, 3], [4, 3, 2], 3, ["list", "paragraph"]),
        (4, [0], [2], 2, ["list", "paragraph"]), (5, [0], [1], None, ["list", "list"])], p["updated"]
    assert p["updated"][3]["to"] == reader.fingerprint([weld, cut]) and p["updated"][3]["from"] == reader.fingerprint([HELP_LINE, weld, cut])
    for rows, why in (([row(1, "A", [HELP_LINE])], "holds nothing but the form's own words"),
                      ([row(1, "A", [HELP_LINE, weld], maps_to=[None, "ILO 1"])], "says what each outcome maps to"),
                      ([row(1, "A", [HELP_LINE, weld], fingerprint="0" * 32)], "is not the list its fingerprint names"),
                      ([row(1, "A", [HELP_LINE, weld], shape="paragraph")], "names another shape than its list has"),
                      ([row(1, "A", [HELP_LINE, "SLO 1: Weld a joint."])], "changes in a way the places do not give")):
        try:
            fix.plan(rows)
        except SystemExit as e:
            assert str(e).endswith("(slo): the list " + why), (str(e), why)
            continue
        raise AssertionError("the plan went on: %s" % rows)


@check("the line-breaks migration, its undo and its receipt agree list by list, and the load files the same lists from the committed reads")
def _():
    fix = module("line_breaks_fix", "kb", "_outcome_line_breaks_fix.py")
    rec, up, undo = json.loads(fix.read(fix.RECEIPT)), fix.read(fix.FORWARD), fix.read(fix.UNDO)
    assert not fix.problems(rec, up, undo), fix.problems(rec, up, undo)[:3]
    n = len(rec["updated"]) + len(rec["deleted"])
    for text in (up, undo):
        assert text.startswith("-- declared-rows: public.course_outcomes %d\n" % n) and "All %d or nothing is written" % n in text, text[:80]
        assert len(text.encode()) < 475000 and not re.search(r"^\s*(begin|commit)\b", text, re.I | re.M), len(text.encode())
    # A list loses its breaks and the form's own words, which the receipt names, and no other character.
    squeezed = lambda lines: sorted(re.sub(r"\\{1,2}n|\s", "", "".join(lines)))
    for e in rec["updated"]:
        after, left = fix.whole(e["after"], e["before"]), e.get("leave", [])
        assert all(re.fullmatch(r"Part \d:?|Effective Fall 2018", x) for x in left), left
        assert squeezed(after + left) == squeezed(e["before"]) and (len(after) >= len(e["before"]) or left), (e["id"], left)
    # The row that leaves, and the list whose backslash is a slash.
    assert [(e["id"], e["same"], e["row"]["course_code"], e["row"]["id"]) for e in rec["deleted"]] == [(172429, 7290, "ECON C170", 172429)]
    assert [e["course_code"] for e in rec["left"]] == ["SOC 021"] and rec["rows"]["lists_with_a_backslash_n"] == n + 1, rec["rows"]
    # The check itself fails on a changed word, a changed place, a changed fingerprint and a changed file.
    for bend in (lambda e: e["before"].append("Weld a joint."), lambda e: e["after"].append(1), lambda e: e.update(to="0" * 32)):
        bent = json.loads(json.dumps(rec))
        bend(bent["updated"][0])
        assert "row %d: its lists are not the ones its fingerprints name" % rec["updated"][0]["id"] in fix.problems(bent, up, undo)
    assert fix.problems(rec, up.replace("the", "a", 1), undo) == ["%s is not what the receipt gives" % fix.FORWARD]
    assert fix.problems(rec, up, undo.replace("the", "a", 1)) == ["%s is not what the receipt gives" % fix.UNDO]
    if not rec["applied"]:   # after the apply the receipt is a record, and the rule may grow
        # Four colleges here; --check reads the committed reads of all 14.
        some = {c: fix.FOLDERS[c] for c in ("Citrus College", "Oxnard College", "Ventura College", "Los Medanos College")}
        compared, differs, away = fix.load_problems(rec, some)
        assert not differs and not away and compared == sum(1 for e in rec["updated"] if e["college"] in some) > 200, (compared, differs[:3])


@check("the line-breaks plan writes a changed list by its new lines and the places of the others, and stops at a case its SQL has no answer for")
def _():
    fix = module("line_breaks_plan", "kb", "_outcome_line_breaks_fix.py")
    weld, cut, two = "Weld a joint.", "Cut a plate.", next(line for line, lines in WRITTEN if lines == 2)
    parts = two.split("\\\\n")

    def row(i, code, lines, kind="slo", **more):
        return {**dict.fromkeys(fix.COLUMNS), "id": i, "college": "Mission College", "course_code": code, "outcomes": lines,
                "shape": fix.shape(lines), "fingerprint": reader.fingerprint(lines), "kind": kind, "read_run": 1,
                "source_url": ELUMEN_URL + code, "beside": None, **more}
    slash = r"Describe the motivations\behaviors\norms of a crew."
    p = fix.plan([row(6, "F", [slash]), row(2, "B", [weld, two, cut], "objective"), row(1, "A", [r"Part 1:\\n" + weld, cut, weld]),
                  row(4, "D", [WRITTEN[0][0]]), row(5, "E", [weld, two], beside=[[9, "0" * 32], [8, reader.fingerprint([weld, *parts])]])])
    assert [(e["id"], e["after"], e.get("leave")) for e in p["updated"]] == [
        (1, [weld, 2, 3], ["Part 1:"]), (2, [1, *parts, 3], None), (4, [WRITTEN[0][0][:-2]], None)], p["updated"]
    assert [(e["id"], e["same"], e["after"], e["row"]["outcomes"]) for e in p["deleted"]] == [(5, 8, [1, *parts], [weld, two])], p["deleted"]
    assert [(e["id"], e["lines"]) for e in p["left"]] == [(6, [slash])], p["left"]
    for e in p["updated"]:
        after = fix.whole(e["after"], e["before"])
        assert e["to"] == reader.fingerprint(after) and fix.whole(fix.told(e["before"], after), after) == e["before"], e
    for lines, more, why in (([weld, two], {"fingerprint": "0" * 32}, "is not the list its fingerprint names"),
                             ([weld, two], {"shape": "groups"}, "names another shape"),
                             ([weld, two], {"maps_to": ["ILO 1", None]}, "says what each outcome maps to"),
                             ([r"\\n"], {}, "would be left empty"),
                             ([LEAD_INS[0][0] + r"\\n" + weld, cut], {}, "takes another lead"),
                             ([r"Course Objectives\\n" + weld, cut], {}, "loses a line that is not the outline form's own")):
        try:
            fix.plan([row(1, "A", lines, **more)])
        except SystemExit as stop:
            assert why in str(stop), stop
        else:
            raise AssertionError("the plan went on: " + why)


# Palomar College's Course Outline (report 99), as trial 53135181408 printed two of them on January 1, 2027.
PALOMAR = "https://palomar.curriqunet.com/DynamicReports/AllFieldsReportByEntity/%d?entityType=Course&reportId=99"
AP_C_701 = """Course Outline
AP C 701 - Orientation
Catalog Description
This course provides the participants with an overview of the carpentry profession.
Specific Course Objectives
Objective
Upon successful completion of the course, the student will be able to:
Explain the trade history rules and apprenticeship regulations.
Match safety hazards and precautions including the safe use of hand and power tools.
Calculate linear measurements and convert units of measure.
Complete OSHA safety training.
Methods of Instruction
Methods of Instruction may include, but are not limited to, the following:
Demonstration"""
AB_50 = """Course Outline
AB 50 - Auto Body Repair I
Catalog Description
Automotive body work with emphasis on repair.
Student Learning Outcomes
Outcome
Apply heat to the correct area to enable shrinking of stretch metal
Student will be able to hammer and dolly affected area with positive results.
Student will write a basic repair estimate within a 75% of the repair cost.
Specific Course Objectives
Objective
Upon successful completion of the course, the student will be able to:
Comply with environmental, health, and safety regulations or guidelines;
Restore body contour to original condition.
Methods of Instruction
Methods of Instruction may include, but are not limited to, the following:
Lab"""


@check("a line of text is no SLO heading: six lists of San Diego Continuing Education stood under one, and its outlines now file objectives alone")
def _():
    with open(os.path.join(ROOT, "kb", "course_outcomes", "sdccd", "read_45018663453_p1of1.json")) as f:
        rows = {r["code"]: r for r in json.load(f)["rows"]}
    before = {code: r for code, r in rows.items() if r.get("outcomes")}
    assert sorted(before) == ["AUTO 507", "AUTO 507A", "AUTO 507B", "HSDP 409", "HSDP 411", "HSDP 507"], sorted(before)
    after = {code: reader.settle_lists(r) for code, r in rows.items()}
    assert not any(r.get("outcomes") for r in after.values()) and all(r.get("objectives") for r in after.values())
    line, auto = before["AUTO 507"]["heading"], after["AUTO 507"]
    assert line.startswith("Student Learning Outcomes 1. To provide instruction in the operational theory of") and len(line) == 646, line
    assert (auto["shape"], auto["heading"], auto["lead"], auto["fingerprint"]) == ("none", None, None, None), auto
    assert auto["page_words"]["slo"] == {"other_fields": ["Disciplines", "Minimum Qualification", "Minimum Qualification Vocational "
        "(short-term): Noncredit", "Additional Required Qualifications", "Condition"]}, auto["page_words"]
    # The same lines read from a page again, as the outline prints them: the parser takes the line for a heading, the rule does not.
    text = "\n".join([line] + before["AUTO 507"]["outcomes"])
    report = "https://sdccd.curriqunet.com/DynamicReports/AllFieldsReportByEntity/1?entityType=Course&reportId=4"
    got = [{"report": report, "status": 200, **reader.parse_page("", text, "curriqunet", report)}]
    assert got[0]["outcomes"] == before["AUTO 507"]["outcomes"], got[0]
    reader.settle_row(got, {**got[0], "_text": text})
    assert got[0]["outcomes"] == [] and got[0]["heading"] is None, got[0]
    # A heading keeps its list, and so does Riverside's long lead-in.
    for heading in ("Student Learning Outcomes", "Upon successful completion of the course, students should be able to demonstrate the "
                    "following activities:"):
        kept = {"report": report, "status": 200, "shape": "list", "heading": heading, "lead": None, "outcomes": ["Weld a joint."],
                "objectives": ["Cut a plate."]}
        assert reader.settle_lists(kept) is kept, heading


@check("an outline that prints objectives and no SLO files its objectives once: Palomar's AP C 701, whose lead-in the base parse reads as an SLO heading")
def _():
    def read(course_id, text):
        report = PALOMAR % course_id
        rows = [{"report": report, "status": 200, **reader.parse_page("", text, "curriqunet", report)}]
        reader.settle_row(rows, {**rows[0], "_text": text})
        return rows[0]
    carpentry, body = read(13065, AP_C_701), read(11201, AB_50)
    assert carpentry["outcomes"] == [] and (carpentry["shape"], carpentry["heading"], carpentry["lead"], carpentry["fingerprint"]) == (
        "none", None, None, None), carpentry
    assert len(carpentry["objectives"]) == 4 and carpentry["objectives_heading"] == "Specific Course Objectives", carpentry
    assert carpentry["page_words"] == {"slo": {"objectives_list": carpentry["objectives"]}}, carpentry["page_words"]
    assert (len(body["outcomes"]), body["heading"], len(body["objectives"])) == (3, "Student Learning Outcomes", 2) and "page_words" not in body, body
    # The same statements under the page's own two headings are the college's, and both lists stay (Porterville, 151 courses).
    twice = {**carpentry, "outcomes": carpentry["objectives"], "shape": "list", "heading": "Student Learning Outcomes",
             "fingerprint": carpentry["objectives_fingerprint"]}
    twice.pop("page_words")
    assert reader.settle_lists(twice) is twice
    # An SLO list under a lead-in that says something else than the objectives stays.
    own = {**twice, "heading": "Upon successful completion of the course, students will", "outcomes": ["Weld a joint.", "Cut a plate."]}
    assert reader.settle_lists(own)["outcomes"] == own["outcomes"]
    # The filed reads: the rule takes Palomar's 105 lists, each under the lead-in, and no list under an SLO heading. The load
    # settles every filed read, so none of them comes back.
    out, n = [], 0
    for path in sorted(glob.glob(os.path.join(ROOT, "kb", "course_outcomes", "palomar", "read_44695267546_*.json"))
                       + [os.path.join(ROOT, "kb", "course_outcomes", "palomar", "read_50750366432_p1of1.json")]):
        for r in json.load(open(path))["rows"]:
            n += 1
            if r.get("outcomes") and not reader.settle_lists(r)["outcomes"]:
                out.append(r)
    assert n > 1100 and len({r["code"] for r in out}) == 105, (n, len(out))
    assert all(r["heading"].startswith("Upon successful completion") and r["outcomes"] == r["objectives"] for r in out)


@check("a read asks for a course whose only current outline is a row the index passes over, once and under its own code")
def _():
    row = lambda i, title: [{"course_id": i, "title": title, "reports": [PALOMAR % i]}]
    left = lambda code, i, names=("palomar",), **more: {"code": code, "title": "T", "course_id": i, "report": PALOMAR % i,
                                                        "named_by": list(names), **more}
    state_only = {"college_from_file": True, "college": "Palomar College", "college_slug": "palomar"}
    index = {"url": "https://palomar.curriqunet.com/", "decimal_codes": True,
             "index": {"NURS 117": row(1, "Introduction to Nursing Concepts"), "ACCT 201": row(2, "Financial Accounting")}}
    assert [c["code"] for c in reader.wanted_courses(index, ["palomar"])] == ["ACCT 201", "NURS 117"]
    index["passed_over"] = {"courses": [left("NURS 117-MS", 1), left("AB 50", 3), left("ACCT 201", 4), left("AP C 730", 5, (), **state_only),
                                        left("ENGL 1A", 6, ("mira_costa",))]}
    got = reader.wanted_courses(index, ["palomar"])
    assert [(c["code"], c["course_id"], c["named_by"]) for c in got] == [
        ("ACCT 201", 2, ["palomar"]), ("NURS 117-MS", 1, ["palomar"]), ("AB 50", 3, ["palomar"]), ("AP C 730", 5, [])], got
    assert reader.asked_for(got[3]) == ["palomar"] and got[3]["college"] == "Palomar College"


@check("a full read goes through an index that names the rows it passes over, and files each course those rows are the only outline of")
def _():
    # Mt. San Antonio's index keeps a list under left_out. Palomar's passed-over rows stood under that name too, and the whole
    # read of January 1, 2027 (run 53139351735) stopped there before it asked for a page.
    import contextlib
    import io
    import tempfile
    from types import ModuleType, SimpleNamespace
    texts = {PALOMAR % 13065: AP_C_701, PALOMAR % 11201: AB_50}
    page = SimpleNamespace(content=lambda: "", close=lambda: None, evaluate=lambda js: texts[asked[-1]] if js == reader.FULL_BODY_JS else "HeadlessChrome")
    browser = SimpleNamespace(new_page=lambda: page, close=lambda: None,
                              new_context=lambda **_: SimpleNamespace(new_page=lambda: page, request=None))
    stand_in = ModuleType("playwright.sync_api")
    stand_in.sync_playwright = lambda: contextlib.nullcontext(SimpleNamespace(chromium=SimpleNamespace(launch=lambda: browser)))
    report = {"Id": 99, "Title": "Course Outline", "IsPublicReport": True}
    row = lambda i, subject, number, title, kind: {"CourseId": i, "SubjectCode": subject, "CourseNumber": number, "Title": title,
                                                   "StatusTitle": "Active", "ProposalTypeTitle": kind, "MetaReports": [report]}
    found = {"rows": [row(13065, "AP C", "701", "Orientation", "Course"), row(11201, "AB", "50", "Auto Body Repair I", "Distance Education Modify")],
             "outline_links": [PALOMAR % 11201]}
    asked, held = [], {k: sys.modules.get(k) for k in ("playwright", "playwright.sync_api")}
    kept = reader.OUT_DIR, reader.census.Reader, reader.cor.load_full, reader.index_mod.OUT_DIR
    with tempfile.TemporaryDirectory() as d:
        sys.modules.update({"playwright": ModuleType("playwright"), "playwright.sync_api": stand_in})
        reader.OUT_DIR, reader.census.Reader, reader.index_mod.OUT_DIR = d, lambda page, request, delay: SimpleNamespace(page=page), d
        reader.cor.load_full = lambda _reader, url: asked.append(url) or {"status": 200, "final_url": url, "body": texts[url]}
        try:
            with contextlib.redirect_stdout(io.StringIO()):
                reader.index_mod.write_index("https://palomar.curriqunet.com/", found, reader.index_mod.record_codes(["palomar"]), 1, "outline")
                (index,) = glob.glob(os.path.join(d, "index_*.json"))
                assert reader.main(["--index", index, "--slugs", "palomar", "--part", "1", "--of", "1"]) == 0
        finally:
            reader.OUT_DIR, reader.census.Reader, reader.cor.load_full, reader.index_mod.OUT_DIR = kept
            for k, v in held.items():
                sys.modules.pop(k) if v is None else sys.modules.update({k: v})
        (path,) = glob.glob(os.path.join(d, "palomar", "read_*.json"))
        doc = json.load(open(path))
    assert doc["complete"] and sorted(asked) == sorted(texts) and not [x for x in doc["not_read"] if not x.get("why")], asked
    assert sorted((r["code"], len(r["outcomes"]), len(r["objectives"])) for r in doc["rows"]) == [("AB 50", 3, 2), ("AP C 701", 0, 4)], doc["rows"]


def main():
    failed = 0
    for i, (name, fn) in enumerate(checks, 1):
        try:
            fn()
            print("  ok   %d %s" % (i, name))
        except AssertionError as e:
            failed += 1
            print("  FAIL %d %s\n       %s" % (i, name, str(e)[:400]))
    print("\ncourse_outcomes_read_test.py: %d/%d checks passed" % (len(checks) - failed, len(checks)))
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
