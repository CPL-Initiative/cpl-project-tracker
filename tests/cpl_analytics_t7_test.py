"""CPL Analytics, student first (t7, Sam approved 2026-12-10).

Guards for the student columns beside the seven articulation tables:
- the student aggregates come from View_StudentAggregatedValues_APIDataset only,
  one row per student and college; test students and test colleges stay out;
  several types or modes on one student land in "More than one ...", none in
  "Not recorded", so the rows add to the total;
- a repeated viewName or a missing column reads nothing (no guessed positions);
- k=10 suppression happens in Python, before any HTML: a small cell reads <10 with
  dashed units, and a lone small cell in a column hides the next smallest too;
- every card gets the grouped header (Applied / Transcribed / Articulations);
  type, mode and college carry real student cells; with no map_student_credit
  rows, collaborative type, discipline, top 50 and unified course read "Not on
  file yet"; with them, the first three read real cells from that record (its own
  total, More than one, basic military service as a row) and Top 50 has no
  total; total rows carry
  the statewide student totals; no small count reaches the page;
- the Excel rows line up with the page's columns;
- the cards' footnotes name no college;
- the chart block exposes its series (window.CPL_PATH_D) and loads path_chart.js;
  the series math itself is untouched here;
- with no student view, the cards render exactly as before.

Run from the repo root: python3 tests/cpl_analytics_t7_test.py
"""
import os
import re
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import excel_to_dashboard as gen  # noqa: E402

results = []


def check(name, ok):
    results.append((name, bool(ok)))


COLS = ["College", "Catalog Year", "Applied Credits", "CPL Mode of Learning",
        "CPL Type Description", "MAP Internal StudentID", "Potential Student",
        "Test Student", "Transcribed Credits"]


def row(college, sid, app, tr, typ, mode, test="No", pot="No"):
    return [college, "2025", str(app), mode, typ, sid, pot, test, str(tr)]


def view(rows, cols=COLS):
    return {"viewName": "View_StudentAggregatedValues_APIDataset", "columnName": cols,
            "columnValue": rows, "generatedAt": "2026-12-10"}


ROWS = []
# 30 Military students at Alpha, 20 of them with transcribed units.
for i in range(30):
    ROWS.append(row("Alpha College", f"a{i}", 6, 3 if i < 20 else 0,
                    "Military", "Military training (M)"))
# 12 Credit By Exam students at Beta with high school coursework.
for i in range(12):
    ROWS.append(row("Beta College", f"b{i}", 4, 4, "Credit By Exam", "High school coursework (H)"))
# 3 Portfolio Review students at Beta: a small group.
for i in range(3):
    ROWS.append(row("Beta College", f"p{i}", 9, 0, "Portfolio Review", "Self-study, exam preparation, other (S)"))
# One student with two types and two modes; one with none recorded.
ROWS.append(row("Alpha College", "m1", 10, 10, "Military | Credit By Exam",
                "Military training (M) | Self-study, exam preparation, other (S)"))
ROWS.append(row("Alpha College", "n1", 0, 0, "", ""))
# Left out: a test student, a test college; kept: a potential student.
ROWS.append(row("Alpha College", "t1", 99, 99, "Military", "Military training (M)", test="Yes"))
ROWS.append(row("RivTest City College", "r1", 99, 99, "Military", "Military training (M)"))
ROWS.append(row("Gamma College", "g1", 2, 0, "Military", "Military training (M)", pot="Yes"))
# A second row for the same student and college adds to one student.
ROWS.append(row("Alpha College", "a0", 1, 0, "Military", "Military training (M)"))

S = gen._build_student_breakdowns([view(ROWS)])
check("the view builds", S is not None)
a = S["all"]
check("students counted once per college; test student and test college left out (48)",
      a["students"] == 30 + 12 + 3 + 2 + 1)
check("applied students are those with applied units (47; the not-recorded one has none)", a["app_stu"] == 47)
check("a second row for the same student adds units, not a student",
      abs(a["app"] - (30 * 6 + 1 + 12 * 4 + 3 * 9 + 10 + 2)) < 1e-9)
check("transcribed students and units", a["tr_stu"] == 20 + 12 + 1 and abs(a["tr"] - (60 + 48 + 10)) < 1e-9)
check("two types on one student land in More than one type", S["by_type"][gen.STUDENT_MULTI_TYPE]["students"] == 1)
check("no type recorded lands in Not recorded", S["by_type"][gen.STUDENT_NOT_RECORDED]["students"] == 1)
check("type rows add to the total", sum(v["students"] for v in S["by_type"].values()) == a["students"])
check("modes key on their code", set(S["by_mode"]) >= {"M", "H", "S"})
check("mode rows add to the total", sum(v["students"] for v in S["by_mode"].values()) == a["students"])
check("by college, test college absent", "RivTest City College" not in S["by_college"]
      and S["by_college"]["Alpha College"]["students"] == 32)

check("a repeated viewName reads nothing", gen._build_student_breakdowns([view(ROWS), view(ROWS)]) is None)
check("a missing column reads nothing",
      gen._build_student_breakdowns([view([r[:5] for r in ROWS], COLS[:5])]) is None)
check("no student view, no student columns", gen._build_student_breakdowns([]) is None)

# ── suppression ──
rows = [dict(students=50, app_stu=40, app=100.0, tr_stu=30, tr=50.0),
        dict(students=20, app_stu=15, app=30.0, tr_stu=12, tr=20.0),
        dict(students=8, app_stu=6, app=12.0, tr_stu=0, tr=0.0)]
gen._suppress_student_rows(rows)
cells = [gen._student_cells(r) for r in rows]
check("a small cell reads <10 and its units a dash", cells[2][:3] == ["&lt;10", "—", "—"])
check("a lone small cell hides the next smallest too", rows[1]["h_app"] == "comp" and cells[1][:3] == ["—", "—", "—"])
check("zero students read 0 with dashed units", cells[2][3:] == ["0", "—", "—"])
check("an unsuppressed cell shows students, units and per student", cells[0][:3] == ["40", "100", "2.5"])
two = [dict(students=9, app_stu=9, app=1.0, tr_stu=0, tr=0.0),
       dict(students=5, app_stu=5, app=1.0, tr_stu=0, tr=0.0),
       dict(students=99, app_stu=99, app=1.0, tr_stu=0, tr=0.0)]
gen._suppress_student_rows(two)
check("two small cells need no extra hide", two[2]["h_app"] is None)
check("the Excel cells carry <10 as text and no units", gen._student_xlsx(rows[2])[:3] == ["<10", None, None])

# ── render ──
def tables_for(students):
    t = {
        "generated_at": "2026-12-10", "total_credit_recs": 120,
        "by_college": [
            dict(college="Alpha College", credit_recs=70, exhibits=10, disciplines=3, ccc_collaborative=2, industry_certs=1, pct=58.3),
            dict(college="Beta College", credit_recs=40, exhibits=8, disciplines=2, ccc_collaborative=0, industry_certs=4, pct=33.3)],
        "by_discipline": [dict(discipline="Mathematics", credit_recs=120, exhibits=18, courses=9, colleges=2, ccc_collaborative=2, pct=100.0)],
        "by_cpl_type": [dict(cpl_type="Military", credit_recs=60, exhibits=9, colleges=2, pct=50.0),
                        dict(cpl_type="Credit By Exam", credit_recs=50, exhibits=6, colleges=2, pct=41.7),
                        dict(cpl_type="Portfolio Review", credit_recs=10, exhibits=3, colleges=1, pct=8.3)],
        "by_mode_of_learning": [dict(mode="Military training (M)", credit_recs=60, exhibits=9, colleges=2, pct=50.0),
                                dict(mode="High school coursework (H)", credit_recs=50, exhibits=6, colleges=2, pct=41.7),
                                dict(mode="Justice-involved learning (J)", credit_recs=10, exhibits=3, colleges=1, pct=8.3)],
        "collaborative_analysis": [dict(category="Local", credit_recs=100, exhibits=15, colleges=2, disciplines=1, pct=83.3),
                                   dict(category="CCC Collaborative", credit_recs=20, exhibits=3, colleges=1, disciplines=1, pct=16.7)],
        "top_exhibits": [dict(title="AP Biology", credit_recs=30, courses=2, colleges=2, cpl_type="Standardized Assessment", discipline="Biology")],
        "articulations_by_course": [dict(title="Statistics", course_id="MATH 110", id_system="cid", discipline="Mathematics",
                                         colleges_earned=2, credit_rec="4 hours", credential="AP Statistics",
                                         credential_count=1, leverage=5, over_merged=False)],
    }
    if students:
        t["students"] = students
    return t


html = gen.render_exhibit_analysis_html(tables_for(S), xlsx_export_dir=None)
cards = re.findall(r'<div class="exhibit-card((?: [^"]*)?)" id="([^"]+)"', html)
check("all seven cards are student-first", len(cards) == 7 and all("exhibit-card-t7" in c for c, _ in cards))
check("every card has the grouped header", html.count('<tr class="t7-groups">') == 7
      and html.count('scope="colgroup">Applied</th>') == 7 and html.count('scope="colgroup">Articulations</th>') == 7)


def card(cid):
    i = html.index(f'id="{cid}"')
    m = re.compile(r'<div class="exhibit-card(?: exhibit-card-t7)?" id=').search(html, i + 10)
    return html[i:m.start() if m else len(html)]


for cid in ("exhibit-collaborative", "exhibit-by-discipline", "exhibit-top-50", "articulations-by-course"):
    c = card(cid)
    check(f"{cid}: student columns read Not on file yet", 'class="t7-nof" colspan="6">Not on file yet:' in c)
for cid in ("exhibit-by-cpl-type", "exhibit-by-mol", "exhibit-by-college"):
    c = card(cid)
    check(f"{cid}: student columns are real", "t7-nof" not in c and 'class="exhibit-cell-num t7-s t7-gs"' in c)
ty = card("exhibit-by-cpl-type")
check("type: the extra rows sit before the total", ty.index("More than one type") < ty.index("exhibit-total-row")
      and ty.index("Not recorded") < ty.index("exhibit-total-row"))
check("type: Portfolio Review (3 students) reads <10", re.search(r"Portfolio Review</td><td[^>]*>&lt;10</td>", ty))
check("type: the total row carries the statewide students", f">{a['app_stu']:,}</td>" in ty.split("exhibit-total-row")[1])
mo = card("exhibit-by-mol")
check("mode: a mode no student carries reads 0", re.search(r"Justice-involved learning \(J\)</td><td[^>]*>0</td>", mo))
check("mode: two modes on one student land in More than one mode", "More than one mode" in mo)
check("the summary reads Calculation and source", html.count("<summary>Calculation and source</summary>") == 7)
check("Share replaces %", ">Share</th>" in html and ">%</th>" not in html)
check("no small count reaches the page", not re.search(r'class="exhibit-cell-num t7-s[^"]*">[1-9]</td>', html))
notes = " ".join(re.findall(r'<div class="t7-notes">(.*?)</div>', html))
check("footnotes name no college", notes and not re.search(r"Alpha|Beta|Gamma|[A-Z][a-z]+ College", notes))
check("the scripts load after the section",
      html.rstrip().endswith('<script src="cpl_analytics_tables.js"></script>\n<script src="path_chart.js"></script>'.rstrip()))

old = gen.render_exhibit_analysis_html(tables_for(None), xlsx_export_dir=None)
check("no student view: the cards render as before", "t7-" not in old.replace("cpl_analytics_tables", "")
      .replace('<script src="path_chart.js"></script>', "") and old.count("<summary>How this is calculated</summary>") == 7)

# ── the table format (Sam, 2026-12-16): header markup and the card CSS ──
for label, page in (("student-first", html), ("no student view", old)):
    col_rows = re.findall(r'<thead>(?:<tr class="t7-groups">.*?</tr>)?<tr(?: class="t7-cols")?>(.*?)</tr></thead>', page, re.S)
    ths = [t for r in col_rows for t in re.findall(r"<th\b[^>]*>", r)]
    check(f"{label}: every column header is scope col ({len(ths)} in {len(col_rows)} cards)",
          len(col_rows) == 7 and len(ths) >= 7 * 5 and all('scope="col"' in t for t in ths))
check("the group row's headers are scope colgroup", html.count('scope="colgroup"') == 7 * 3)
check("the page's own header markup carries no link, underline or bold",
      not re.search(r"<th\b[^>]*>\s*<(a|u|b|strong)\b", html) and not re.search(r"<th\b[^>]*style=", html))
check("unified course: the leverage cell is a number cell, centered with the rest",
      re.search(r'<td class="exhibit-cell-num"><span class="exhibit-cell-num"', html))
_css = gen.EXHIBIT_ANALYSIS_CSS
_a, _b = _css.index("\n.exhibit-total-row td {"), _css.index("\n.exhibit-cell-name {")
_fam = re.sub(r"/\*.*?\*/", "", _css[_a:_b], flags=re.S)
_th = re.search(r"\n\.exhibit-table th \{([^}]*)\}", _fam).group(1)
check("card CSS: headers centered, normal weight, on the light blue strip, thin gray lines",
      "text-align: center;" in _th and "font-weight: 400;" in _th and "background: var(--lib-head-bg);" in _th
      and "color: var(--seal-blue-text);" in _th and "border: 1px solid var(--border);" in _th
      and "underline" not in _th and "border-strong" not in _th and "uppercase" not in _th)
check("card CSS: a double header's top row sits on its own darker token",
      re.search(r"\.exhibit-table tr\.t7-groups th \{\s*background: var\(--table-head-top\);", _fam))
check("card CSS: the per-column header alignment classes no longer pull a header off center",
      not re.search(r"th\.exhibit-th-(num|pct|name) \{", _css))
check("card CSS: the table rules hold no gold and no raw color",
      not re.search(r"mustard|gold|#[0-9a-fA-F]{3,8}\b|rgba?\(", _fam))
check("the CSS block keeps its start and end markers, once each (Rule 2)",
      _css.count("/* ═══ MAP Articulation Analysis Cards ═══ */") == 1
      and _css.count("/* ═══ End MAP Articulation Analysis Cards ═══ */") == 1)

# Excel rows line up with the page's columns (header, rows, extras, total).
import tempfile  # noqa: E402
with tempfile.TemporaryDirectory() as d:
    got = {}
    real = gen._write_analytics_xlsx_export

    def spy(card_id, title, headers, rows, out_dir):
        got[card_id] = (headers, rows)
        return None
    gen._write_analytics_xlsx_export = spy
    try:
        gen.render_exhibit_analysis_html(tables_for(S), xlsx_export_dir=os.path.relpath(d))
    finally:
        gen._write_analytics_xlsx_export = real
h, r = got["exhibit-by-cpl-type"]
check("xlsx: the six student headers follow the name", h[1:7] == ["Applied students", "Applied units", "Applied per student",
                                                                   "Transcribed students", "Transcribed units", "Transcribed per student"])
check("xlsx: every row is as wide as the header", all(len(x) == len(h) for x in r))
check("xlsx: the extra rows and the total are there", [x[0] for x in r][-3:] == [gen.STUDENT_MULTI_TYPE, gen.STUDENT_NOT_RECORDED, "Total"])
h2, r2 = got["exhibit-collaborative"]
check("xlsx: a Not on file yet card says so in words", r2[0][1] == gen.STUDENT_NOT_ON_FILE and r2[-1][1] == a["app_stu"])

# The chart block exposes the series for path_chart.js; the math stays the generator's.
ch = gen.render_workplan_charts_html(60000, {"military": 21866, "workforce": 21526, "apprentice": 681}, [], {})
check("the chart exposes its series once", ch.count("window.CPL_PATH_D = D;") == 1)
check("the two canvases stay as the no-JavaScript fallback", 'id="goalChart"' in ch and 'id="stretchChart"' in ch)

check("algo panel: the default summary is unchanged",
      "<summary>How this is calculated</summary>" in gen.render_algo_details("exhibit-by-college"))
check("algo panel: the discipline caveat no longer types a stale share",
      "31%" not in gen.ALGO_DESCRIPTIONS["exhibit-by-discipline"]["caveats"])

# ── Students by exhibit from map_student_credit (Sam, 2026-12-11, S795) ──
INFO = {"AP-BIO": {"title": "AP Biology", "disc": "Biology", "collab": "Local"},
        "AP-BIO2": {"title": "AP Biology", "disc": "Biology", "collab": "Local"},
        "CCC-1": {"title": "Calc", "disc": "Mathematics", "collab": "CCC Collaborative"}}
CR = []
for i in range(25):   # 25 students at college 1 on AP Biology; 15 of them also Calc
    CR.append(dict(college_id=1, student_key=i, exhibit_id="AP-BIO", cpl_status_plan="Applied to CPL Plan",
                   applied_credits=4, transcribed_credits=4 if i < 10 else 0))
    if i < 15:
        CR.append(dict(college_id=1, student_key=i, exhibit_id="CCC-1", cpl_status_plan="Applied to CPL Plan",
                       applied_credits=3, transcribed_credits=0))
for i in range(12):   # basic military service, both spellings
    CR.append(dict(college_id=2, student_key=i, exhibit_id="Default Credit" if i % 2 else None,
                   cpl_status_plan="Applied to CPL Plan", applied_credits=2, transcribed_credits=2))
# same student key at another college is another student; the same title twice is one exhibit
CR.append(dict(college_id=2, student_key=0, exhibit_id="AP-BIO2", cpl_status_plan="Needs Action",
               applied_credits=9, transcribed_credits=1))
CR.append(dict(college_id=1, student_key=0, exhibit_id="AP-BIO2", cpl_status_plan="Applied to CPL Plan",
               applied_credits=1, transcribed_credits=0))
CR.append(dict(college_id=3, student_key=1, exhibit_id="ZZZ", cpl_status_plan="Applied to CPL Plan",
               applied_credits=5, transcribed_credits=0))
CR.append(dict(college_id=3, student_key=2, exhibit_id="ZZZ", cpl_status_plan="Needs Action",
               applied_credits=5, transcribed_credits=0))   # no applied at this status, no transcribed: out
EX = gen._build_exhibit_student_groups(CR, INFO)
ea = EX["all"]
check("ex: a student is one person at one college (38)", ea["students"] == 25 + 12 + 1)
check("ex: applied counts only at Applied to CPL Plan", abs(ea["app"] - (100 + 45 + 24 + 1 + 5)) < 1e-9)
check("ex: transcribed counts at every status", abs(ea["tr"] - (40 + 24 + 1)) < 1e-9)
check("ex: Needs Action units do not count as applied", EX["by_discipline"][gen.STUDENT_BMS]["students"] == 11 and EX["by_discipline"][gen.STUDENT_BMS]["app_stu"] == 11)
check("ex: units in two disciplines land in More than one discipline",
      EX["by_discipline"][gen.STUDENT_MULTI_DISC]["students"] == 16 and EX["by_discipline"]["Biology"]["students"] == 10)
check("ex: discipline rows add to the total", sum(v["students"] for v in EX["by_discipline"].values()) == ea["students"])
check("ex: collab rows add to the total", sum(v["students"] for v in EX["by_collab"].values()) == ea["students"])
check("ex: an exhibit outside the file has its own row", EX["by_discipline"][gen.STUDENT_NO_EXHIBIT_INFO]["students"] == 1)
check("ex: top 50 counts a student under each title once", EX["by_title"]["AP Biology"]["students"] == 26
      and EX["by_title"]["Calc"]["students"] == 15)
check("ex: no rows, no aggregate", gen._build_exhibit_student_groups([], INFO) is None
      and gen._build_exhibit_student_groups(None, INFO) is None)

T = tables_for(S)
T["exhibit_students"] = EX
T["collaborative_analysis"].append(dict(category="Industry/Other", credit_recs=0, exhibits=0, colleges=0, disciplines=0, pct=0))
T["top_exhibits"].append(dict(title="Calc", credit_recs=5, courses=1, colleges=1, cpl_type="Other", discipline="Mathematics"))
html = gen.render_exhibit_analysis_html(T, xlsx_export_dir=None)
for cid in ("exhibit-collaborative", "exhibit-by-discipline", "exhibit-top-50"):
    c = card(cid)
    check(f"ex {cid}: student columns are real", "t7-nof" not in c and "student-by-exhibit record" in c)
check("ex: unified course still reads Not on file yet", "t7-nof" in card("articulations-by-course"))
tp = card("exhibit-top-50")
check("ex top 50: no total row and no extra rows", "exhibit-total-row" not in tp and "t7-extra-row" not in tp)
check("ex top 50: AP Biology shows 25 applied students (Needs Action is not applied)", re.search(r"AP Biology</td><td[^>]*>25</td>", tp))
di = card("exhibit-by-discipline")
check("ex discipline: the total is this record's own", f">{ea['app_stu']:,}</td>" in di.split("exhibit-total-row")[1])
check("ex discipline: basic military service and More than one sit before the total",
      di.index(gen.STUDENT_BMS) < di.index("exhibit-total-row") and di.index(gen.STUDENT_MULTI_DISC) < di.index("exhibit-total-row"))
check("ex: no small count reaches the page", not re.search(r'class="exhibit-cell-num t7-s[^"]*">[1-9]</td>', html))
notes = " ".join(re.findall(r'<div class="t7-notes">(.*?)</div>', html))
check("ex: footnotes name no college", not re.search(r"[A-Z][a-z]+ College", notes))

os.environ["STUDENT_CREDIT_FILE"] = "/nonexistent/x.json"
check("ex: an unreadable source gives None", gen.fetch_student_credit_rows() is None)
del os.environ["STUDENT_CREDIT_FILE"]
_k = os.environ.pop("SUPABASE_SERVICE_KEY", None)
check("ex: no key, no read", gen.fetch_student_credit_rows() is None)
if _k:
    os.environ["SUPABASE_SERVICE_KEY"] = _k

# ── The discipline card's two rows that are not disciplines (Sam, 2026-12-15) ──
# Exam credit that counts toward a general education area names no course, so MAP
# holds no TOP code for it. It sat in "Not Mapped" (92.5% of all credit
# recommendations) and read as a tagging backlog. It has its own row; Not Mapped
# keeps a course with no TOP code and a TOP code the lookup does not list.
import json      # noqa: E402
import tempfile  # noqa: E402

for c in ("Cal-GETC Area 5A", "Cal-GETC 1A or 3B", "CalGETC Area 2", "IGETC Area 3B", "CSU GE Area C", "CSUGE B4",
          "Local GE Area 3", "Local GE 3B", "Local GE L4", "LACCD GE 5", "GE 3 Area 3", "CPL Units", "CSU Units",
          "Degree Units", "Elective Units", "CPL 1", "AP Credit SLA", "CLEP ALGEB", "IB IBMAA"):
    check(f"ge: {c!r} names a general education area, units or an exam", gen._is_ge_area_course(c))
for c in ("HIS 5", "POL 2", "CSCI 7", "BIOTECH 002", "ES 003", "GEOG 1", "GEOL 10", "GERM 1", "ENGL 1A", "IB 10",
          "AGE 12", "CPL", "UNITS 5", "", None):
    check(f"ge: {c!r} is a course, or nothing, and stays out", not gen._is_ge_area_course(c))

_lk = gen._load_top_code_lookup()
_code = {}
for _c, _e in _lk.items():
    _code.setdefault(_e["discipline"], _c)
BIO, MATH = _code.get("Biological Sciences"), _code.get("Mathematics")
check("ge: the lookup still names the two disciplines the fixture uses", bool(BIO) and bool(MATH))
check("ge: a TOP code's discipline wins over a general education Course",
      gen._row_discipline(_lk, BIO, "Cal-GETC Area 5B") == "Biological Sciences")
check("ge: no TOP code and a general education Course is General Education Areas",
      gen._row_discipline(_lk, "", "Cal-GETC Area 5B") == gen.DISC_GE_AREA)
check("ge: no TOP code and a real course is Not Mapped", gen._row_discipline(_lk, "", "HIS 5") == gen.DISC_NOT_MAPPED)
check("ge: a TOP code the lookup does not list is Not Mapped",
      gen._row_discipline(_lk, "99999", "WELD 10") == gen.DISC_NOT_MAPPED)
check("ge: an exhibit keeps a real discipline over General Education Areas over Not Mapped",
      gen._disc_rank("Biological Sciences") > gen._disc_rank(gen.DISC_GE_AREA) > gen._disc_rank(gen.DISC_NOT_MAPPED))

GE_COLS = ["College", "ExhibitID", "Exhibit Title", "Version Number", "Articulation College",
           "Course", "Credit Recommendation", "Collaborative Type", "TOP Code", "CID Number",
           "x", "CPL Mode of Learning", "y", "CPL Type Description"]


def ge_row(eid, title, artic, course, top, cpl="Standardized Assessment", collab=""):
    return ["Source College", eid, title, "1", artic, course, "3 units", collab, top, "", "",
            "Self-study, exam preparation, other (S)", "", cpl]


GE_ROWS = (
    # AP Biology: two general education rows at College A, and a real course at College B.
    [ge_row("AP1", "AP Biology", "College A", "Cal-GETC Area 5B", ""),
     ge_row("AP1", "AP Biology", "College A", "Local GE Area 3", ""),
     ge_row("AP1", "AP Biology", "College B", "BIOL 1", BIO)]
    # IB Chemistry: general education only, at two colleges.
    + [ge_row("IB1", "IB Chemistry HL", "College A", "Cal-GETC Area 5A", ""),
       ge_row("IB1", "IB Chemistry HL", "College B", "Cal-GETC Area 5A", "")]
    # Units in place of a course: one exam, one industry certification.
    + [ge_row("CL1", "CLEP College Algebra", "College B", "CPL Units", ""),
       ge_row("IN1", "Forklift Card", "College B", "Elective Units", "", cpl="Industry Certification")]
    # Not Mapped: a real course with no TOP code, and a TOP code the lookup does not list.
    + [ge_row("NM1", "AP US History", "College A", "HIS 5", ""),
       ge_row("NM2", "Welding Cert", "College A", "WELD 10", "99999", cpl="Industry Certification"),
       ge_row("NM2", "Welding Cert", "College B", "WELD 10", "99999", cpl="Industry Certification")]
    + [ge_row("MA1", "Calc Exam", "College A", "MATH 1", MATH, cpl="Credit By Exam", collab="CCC Collaborative")]
)
GE_CR = [dict(college_id=1, student_key=i, exhibit_id="IB1", cpl_status_plan="Applied to CPL Plan",
              applied_credits=3, transcribed_credits=3) for i in range(14)]
GE_CR += [dict(college_id=1, student_key=100 + i, exhibit_id="AP1", cpl_status_plan="Applied to CPL Plan",
               applied_credits=4, transcribed_credits=0) for i in range(11)]
with tempfile.TemporaryDirectory() as tmp:
    fx = os.path.join(tmp, "CustomReport_fixture.json")
    with open(fx, "w", encoding="utf-8") as f:
        json.dump([{"viewName": "View_ArticulatedMAPExhibits_APIDataset",
                    "columnName": GE_COLS, "columnValue": GE_ROWS}], f)
    cr = os.path.join(tmp, "credit.json")
    with open(cr, "w", encoding="utf-8") as f:
        json.dump(GE_CR, f)
    saved = gen.EXHIBIT_FILE
    gen.EXHIBIT_FILE = fx
    os.environ["STUDENT_CREDIT_FILE"] = cr
    try:
        GT = gen.build_exhibit_analysis_tables({"generated_at": "2026-12-15"})
    finally:
        gen.EXHIBIT_FILE = saved
        del os.environ["STUDENT_CREDIT_FILE"]
recs = {r["discipline"]: r["credit_recs"] for r in GT["by_discipline"]}
check("ge table: General Education Areas holds the six rows that name no course", recs.get(gen.DISC_GE_AREA) == 6)
check("ge table: Not Mapped holds the three real gaps", recs.get(gen.DISC_NOT_MAPPED) == 3)
check("ge table: the disciplines keep their own rows",
      recs.get("Biological Sciences") == 1 and recs.get("Mathematics") == 1)
check("ge table: the rows add to the statewide total", sum(recs.values()) == GT["total_credit_recs"] == len(GE_ROWS))
o = GT["discipline_other_rows"]
check("ge table: the other rows are counted for the card's notes",
      o == {"ge_area_recs": 6, "ge_area_exam_recs": 5, "not_mapped_recs": 3, "not_mapped_no_top": 1,
            "not_mapped_unlisted_top": 2, "not_mapped_unlisted_codes": 1})
coll = {r["college"]: r["disciplines"] for r in GT["by_college"]}
check("ge table: a college's discipline count leaves the two other rows out",
      coll == {"College A": 1, "College B": 1})
cat = {r["category"]: r["disciplines"] for r in GT["collaborative_analysis"]}
check("ge table: so does a collaborative type's", cat == {"Local": 1, "CCC Collaborative": 1})
tops = {r["title"]: r["discipline"] for r in GT["top_exhibits"]}
check("ge table: an exhibit with a real course keeps that discipline",
      tops["AP Biology"] == "Biological Sciences")
check("ge table: an exhibit with only general education rows reads General Education Areas",
      tops["IB Chemistry HL"] == gen.DISC_GE_AREA and tops["Welding Cert"] == gen.DISC_NOT_MAPPED)
sd = GT["exhibit_students"]["by_discipline"]
check("ge table: students with general education units sit in that row (14)",
      sd[gen.DISC_GE_AREA]["students"] == 14 and sd["Biological Sciences"]["students"] == 11)
html = gen.render_exhibit_analysis_html(GT, xlsx_export_dir=None)
gd = card("exhibit-by-discipline")
check("ge card: the subtitle counts disciplines only", ">2 discipline areas<" in gd)
check("ge card: the row is named and carries its students",
      re.search(r"General Education Areas</td><td[^>]*>14</td>", gd))
check("ge card: the note says what the row holds, in counts",
      "General Education Areas holds credit recommendations that count toward a general education area" in gd
      and "5 of the 6 are standardized exams such as AP, IB and CLEP." in gd)
check("ge card: Not Mapped's note counts its two parts",
      "Not Mapped holds 3 credit recommendations: 1 on a course with no TOP code in MAP and 2 with a TOP "
      "code the lookup does not list yet." in gd)
_src = open(gen.__file__, encoding="utf-8").read()
check("ge: no card calls Not Mapped a tagging backlog any more",
      "tagging backlog" not in html and "tagging backlog" not in _src.split("DISC_NOT_MAPPED = ")[1]
      and "tagging backlog" not in gen.ALGO_DESCRIPTIONS["exhibit-by-discipline"]["caveats"])
check("ge: a card with neither row carries neither note",
      "General Education Areas holds" not in gen.render_exhibit_analysis_html(tables_for(S), xlsx_export_dir=None))

fails = [n for n, ok in results if not ok]
for n, ok in results:
    print(("PASS  " if ok else "FAIL  ") + n)
print(f"\n{len(results) - len(fails)}/{len(results)} checks passed")
sys.exit(1 if fails else 0)
