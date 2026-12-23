#!/usr/bin/env python3
"""Dash headline cards and the Trends panel (Sam, 2026-12-07).

Guards:
  1. The unit cards read MAP's own feed as whole numbers (61,695 students, 295,093 Applied
     units, 88,942 Transcribed units), never the student-by-student ledger count.
  2. The labels are Applied units and Transcribed units. The Transcribed card no longer
     carries the old "Applied Credits (posted to student records)" row.
  3. Each of the three cards shows the change since Aug 8 (from kpi_history.json); a
     missing baseline shows nothing rather than a made-up number.
  4. The Trends panel has the columns Today, Last 30 days, Since Aug 8; students and units
     come first; it has the normal thin border and no thick top bar; the green and red
     inks are the deep ones (#095A26, #9C1219); no college name is in its footnote.
  5. "Eligible Units" never reaches a card footnote (display words only; data keys stay).

Imports the generator (openpyxl). Run from the repo root:

    python3 tests/dash_headline_units_test.py
"""
import copy
import os
import re
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import excel_to_dashboard as gen

failures = []


def check(label, ok):
    print(("PASS  " if ok else "FAIL  ") + label)
    if not ok:
        failures.append(label)


RAW = {"Students": 61695, "Units": 295093.2, "TranscribedUnits": 88941.65}
HIST = [
    {"date": "2026-08-08", "students": 49694, "eligible_units": 216363, "transcribed_units": 76262,
     "students_military": 26689, "students_workforce": 23085, "students_apprentice": 589},
    {"date": "2026-11-07", "students": 59466, "eligible_units": 284972, "transcribed_units": 84872,
     "students_military": 31124, "students_workforce": 28445, "students_apprentice": 959},
    {"date": "2026-12-07", "students": 61695, "eligible_units": 295093, "transcribed_units": 88941,
     "students_military": 33271, "students_workforce": 28540, "students_apprentice": 967,
     "units_military": 151950.0, "units_workforce": 153002.2, "units_apprentice": 11868.7,
     "transcribed_units_military": 17090.0, "transcribed_units_workforce": 71848.6,
     "transcribed_units_apprentice": 6109.5},
]


def cards():
    return {
        "cumulative_students": {"value": "61,695", "label": "Cumulative CPL Students", "breakdowns": []},
        "eligible_units": {"value": "295k", "label": "ELIGIBLE UNITS", "breakdowns": [{"label": "Military", "value": "152k"}]},
        "transcripted_units": {"value": "89k", "label": "Transcripted Units", "breakdowns": [
            {"label": "Military", "value": "17k"},
            {"label": "Applied Credits", "value": "295,093", "note": "posted to student records"}]},
    }


k = gen.apply_headline_units(cards(), {"raw": RAW}, HIST)
check("students stay 61,695", k["cumulative_students"]["value"] == "61,695")
check("applied units headline is the whole number 295,093", k["eligible_units"]["value"] == "295,093")
check("transcribed units headline rounds 88,941.65 to 88,942", k["transcripted_units"]["value"] == "88,942")
check("label Applied units", k["eligible_units"]["label"] == "Applied units")
check("label Transcribed units", k["transcripted_units"]["label"] == "Transcribed units")
check("population units are whole numbers", [b["value"] for b in k["eligible_units"]["breakdowns"]] == ["151,950", "153,002", "11,869"])
check("transcribed population units are whole numbers", [b["value"] for b in k["transcripted_units"]["breakdowns"]] == ["17,090", "71,849", "6,110"])
check("no Applied Credits row on the Transcribed card", not any("pplied" in b["label"] for b in k["transcripted_units"]["breakdowns"]))
check("students change since Aug 8 is +12,001", k["cumulative_students"]["trend"]["diff"] == 12001)
check("applied units change since Aug 8 is +78,730", k["eligible_units"]["trend"]["diff"] == 78730)
check("transcribed units change since Aug 8 is +12,680", k["transcripted_units"]["trend"]["diff"] == 12680)

html = gen.render_kpi_section_html(k, ["cumulative_students", "eligible_units", "transcripted_units"])
check("each headline card shows the 30-day increase then the Quarterly increase, with no 'X to Y' line and no 'since Aug 8'",
      html.count('class="kpi-trend kpi-keep"') == 3 and html.count('<div class="kpi-inc"><span class="kpi-inc-l">30-day increase<') == 5 and html.count('<div class="kpi-inc"><span class="kpi-inc-l">Quarterly increase<') == 5
      and "since Aug 8" not in html and "49,694 to" not in html and "216,363 to" not in html)
check("on each card the 30-day increase comes before the Quarterly increase",
      all(seg.index("30-day increase") < seg.index("Quarterly increase") for seg in html.split('class="kpi-trend kpi-keep"')[1:]))
check("30-day increase figures: students +2,229, applied +10,121, transcribed +4,070",
      "+2,229 \u00b7 +3.7%" in html and "+10,121 \u00b7 +3.6%" in html and "+4,070 \u00b7 +4.8%" in html)
check("the average per student sits in the head of both unit cards (kpi-keep), with its number and percent (Sam, 2026-12-22)",
      html.count('class="kpi-keep kpi-head2"') == 2 and html.count("Average per student") == 2
      and "+0.43 \u00b7 +9.9%" in html and "\u22120.09 \u00b7 \u22126.1%" in html)
check("the average is not repeated as a row", 'kpi-bd-label">Per student' not in html and 'kpi-bd-label">Average per student' not in html)
check("green change class on an increase", 'kpi-chg up' in html)
check("the ledger figure 54,047 appears nowhere", "54,047" not in html)
check("no 'Eligible' word on the cards", "ligible" not in re.sub(r"<details.*?</details>", "", html, flags=re.S))

k2 = gen.apply_headline_units(cards(), {"raw": RAW}, [h for h in HIST if h["date"] != "2026-08-08"])
check("no Aug 8 baseline: no change line (nothing invented)", "trend" not in k2["eligible_units"])

panel = gen.render_kpi_history_card(HIST, live_raw=RAW)
for col in ("Today", "30-day increase", "Quarterly increase"):
    check(f"panel column {col}", f">{col}<" in panel)
check("panel has no old columns", not re.search(r">(1d|7d|QTD|1yr|30-Day Trend)<", panel, re.I))
check("panel has no thick top bar", "border-top:4px" not in panel and "border-top: 4px" not in panel)
check("panel keeps the thin 1px border", "border:1px solid" in panel)
check("students row before units rows", panel.index("CPL headcount in MAP") < panel.index("Applied units") < panel.index("Transcribed units"))
check("panel today uses the feed values", "295,093" in panel and "88,942" in panel and "61,695" in panel)
check("panel includes a navy sparkline", "002F6D" in panel and "<svg" in panel)
check("panel never shows 54,047", "54,047" not in panel)
check("panel shows +12,001 since Aug 8", "+12,001" in panel)
check("panel footnote is 12px (0.75rem)", re.search(r'class="kpi-trends-fn"[^>]*font-size:0\.75rem', panel))
check("panel has no college name", not re.search(r"Pierce|College", re.search(r'class="kpi-trends-fn".*?</p>', panel, re.S).group(0)))
css = gen.EXHIBIT_ANALYSIS_CSS
check("deep green #095A26 in the CSS", "#095A26" in css)
check("deep red #9C1219 in the CSS", "#9C1219" in css)

check("display words: Eligible Units -> Applied units", gen._public_units_words("2. Eligible Units >= 3,000") == "2. Applied units >= 3,000")
check("display words: Avg Eligible Units/Student", gen._public_units_words("3. Avg Eligible Units/Student >= 5") == "3. Avg Applied units/Student >= 5")

# ---------------------------------------------------------------------------------------------
# Round 2 (Sam, 2026-12-07 10:18): headcount label and note, filled population rows, Veteran
# Sprint, Estimated savings with the 20-year impact inside, College Pathways with CPL.
# ---------------------------------------------------------------------------------------------
check("the headcount card is renamed CPL headcount in MAP", k["cumulative_students"]["label"] == "CPL headcount in MAP")
check("the old label is gone from the Trends panel", "CPL students" not in panel and "CPL Students" not in panel)
check("the Trends footnote says Aug 8 is when unduplicated headcount is measured in MAP, and the quarterly increase starts there",
      "Aug 8, 2026 is the date from which unduplicated headcount in MAP is measured, and the quarterly increase is measured from that date" in panel)
check("the headcount card carries the same note as a footnote",
      k["cumulative_students"]["footnote"][0] == "Aug 8, 2026 is the date from which unduplicated headcount in MAP is measured, and the quarterly increase is measured from that date." and not any("counted twice" in f for f in k["cumulative_students"]["footnote"]))

BASE = gen.read_aug8_baseline()
check("the Aug 8 baseline file is present and names its git commit", BASE.get("source_commit", "").startswith("d6cdd4b47"))
check("the baseline carries units, transcribed units, savings, 20-year impact and Veteran Sprint",
      all(x in BASE for x in ("units", "transcribed_units", "savings", "year_impact", "veteran_sprint")))
check("_parse_rounded reads 123k, $178M and $1.7B", gen._parse_rounded("123k") == 123000 and gen._parse_rounded("$178M") == 178e6 and gen._parse_rounded("$1.7B") == 1.7e9)
check("_parse_rounded refuses anything else", gen._parse_rounded("n/a") is None and gen._parse_rounded("") is None)

by = {b["label"]: b for b in k["eligible_units"]["breakdowns"]}
check("Applied units: the Military row has an Aug 8 change from MAP's 123k", by["Military"]["chg"] and by["Military"]["chg"]["from"] == "123k" and by["Military"]["chg"]["approx"])
check("Applied units: Military is +24% (151,950 against 123,000)", round(by["Military"]["chg"]["pct"]) == 24)
check("Applied units: Workforce +56% and Apprentice +70% from 98k and 7k",
      round(by["Workforce/Other"]["chg"]["pct"]) == 56 and round(by["Apprentice"]["chg"]["pct"]) == 70)
check("Applied units: Per student 4.78 from 4.35, +9.9%", k["eligible_units"]["head2"]["value"] == "4.78" and k["eligible_units"]["head2"]["chg"]["from"] == "4.35" and round(k["eligible_units"]["head2"]["chg"]["pct"], 1) == 9.9)
bt = {b["label"]: b for b in k["transcripted_units"]["breakdowns"]}
check("Transcribed units: Military from 14k, Workforce from 62k, Apprentice from 2k",
      [bt[x]["chg"]["from"] for x in ("Military", "Workforce/Other", "Apprentice")] == ["14k", "62k", "2k"])
ht = k["transcripted_units"]["head2"]
check("Transcribed units: Per student 1.44 from 1.53, down 6.1% (red)", ht["value"] == "1.44" and ht["chg"]["from"] == "1.53"
      and round(ht["chg"]["pct"], 1) == -6.1 and ht["chg"]["dir"] == -1)
sb = {b["label"]: b for b in k["cumulative_students"]["breakdowns"]}
k_st = gen.apply_headline_units({"cumulative_students": {"value": "61,695", "label": "x", "breakdowns": [
    {"label": "Military", "value": "33,271"}, {"label": "Workforce/Other", "value": "28,540"}, {"label": "Apprentice", "value": "967"}]}},
    {"raw": dict(RAW, MilitaryStudents=33271, NonMilitaryStudents=28540, AprenticeStudents=967)}, HIST)
sb = {b["label"]: b for b in k_st["cumulative_students"]["breakdowns"]}
check("Headcount populations: Military +24.7%, Workforce +23.6%, Apprentice +64.2% (exact counts, one decimal)",
      [round(sb[x]["chg"]["pct"], 1) for x in ("Military", "Workforce/Other", "Apprentice")] == [24.7, 23.6, 64.2] and not sb["Military"]["chg"]["approx"])

hist2 = [dict(h) for h in HIST]
for h in hist2:
    if h["date"] == "2026-08-08":
        h.update({"units_military": 123456.0, "units_workforce": 97500.0, "units_apprentice": 6900.0})
k_ex = gen.apply_headline_units(cards(), {"raw": RAW}, hist2)
bx = {b["label"]: b for b in k_ex["eligible_units"]["breakdowns"]}
check("an exact Aug 8 population value in kpi_history beats the rounded baseline", bx["Military"]["chg"]["from"] == "123,456" and not bx["Military"]["chg"]["approx"])

html_rows = gen.render_kpi_section_html(k, ["eligible_units", "transcripted_units"])
check("population rows render a quiet change line", html_rows.count('class="kpi-bd-chg"') >= 6)
check("approximate population rows show the quarterly increase only, as a whole-number percent",
      'kpi-inc-l">Quarterly increase</span> <span class="kpi-chg up">+24%</span>' in html_rows and "from 123k" not in html_rows)
check("a decrease renders in the red class", 'kpi-chg down">\u22120.09 \u00b7 \u22126.1%' in html_rows)
check("exact population rows show both increases with the number and the percent",
      'kpi-inc-l">30-day increase</span> <span class="kpi-chg up">+2,147 \u00b7 +6.9%</span>' in gen.render_kpi_section_html(k_st, ["cumulative_students"])
      and 'kpi-inc-l">Quarterly increase</span> <span class="kpi-chg up">+6,582 \u00b7 +24.7%</span>' in gen.render_kpi_section_html(k_st, ["cumulative_students"]))

# Veteran Sprint, Estimated savings and the 20-year impact, College Pathways with CPL
HIST3 = [dict(h) for h in HIST]
for h in HIST3:
    if h["date"] == "2026-08-08":
        h.update({"savings_m": 313.4, "year_impact_b": 1.24, "star_colleges": 55})
    if h["date"] == "2026-12-07":
        h.update({"savings_m": 422.0, "year_impact_b": 1.70, "star_colleges": 78})
RAW3 = dict(RAW, Savings=421973966.75, YearImpact=1702379727.3, MilitaryStudents=33271, NonMilitaryStudents=28540, AprenticeStudents=967)
LIVE3 = {"raw": RAW3, "star_college_count": 78}
VJ = {"statewide": {"vets": 34565, "jst": 33271, "star_colleges": 78}}
PW = {"programs_with_cpl": 2663, "programs_current": 20352, "colleges": 77, "cpl_courses_in_programs": 2265,
      "colleges_with_cpl_courses": 86, "active_only_programs_with_cpl": 2487, "programs_with_cpl_without_flagged": 2599,
      "by_award": {"Certificate": 1210, "Degree": 956, "Associate degree for transfer": 484}}
kp = cards()
kp["estimated_savings"] = {"value": "$422M", "label": "Estimated Savings", "sub": "Applied units, Beacon Economics", "breakdowns": [
    {"label": "Military", "value": "$217M"}, {"label": "Workforce/Other", "value": "$219M"}, {"label": "Apprentice", "value": "$17M"}]}
kp["twenty_year_impact"] = {"value": "$1.7B", "label": "20-YEAR IMPACT", "breakdowns": [
    {"label": "Military", "value": "$877M"}, {"label": "Workforce/Other", "value": "$883M"}, {"label": "Apprentice", "value": "$68M"}]}
kp["veteran_sprint"] = {"value": "78", "label": "VETERAN SPRINT", "sub": "Star Colleges", "star": True, "breakdowns": [
    {"label": "JSTs Uploaded", "value": "33,271 / 30,000"}, {"label": "Basic Training Credit", "value": "93 Colleges"}]}
kp["credit_recommendations"] = {"value": "17,796", "label": "Credit Recommendations"}
gen.apply_headline_units(kp, LIVE3, HIST3)
gen.apply_headline_cards(kp, LIVE3, HIST3, veteran_jst=VJ, pathways=PW)
order = ["cumulative_students", "eligible_units", "transcripted_units", "credit_recommendations", "estimated_savings", "veteran_sprint", "twenty_year_impact", "pathways_with_cpl"]
card_html = gen.render_kpi_section_html(kp, order)

check("Credit Recommendations is not rendered", "Credit Recommendations" not in card_html and "17,796" not in card_html)
check("20-year impact is not its own card", 'kpi-label">20-YEAR IMPACT' not in card_html and 'kpi-label">20-year impact' not in card_html)
check("Estimated savings is $422M with the 20-year impact $1.7B inside it",
      'kpi-label">Estimated savings' in card_html and 'kpi-extra-v">$1.7B' in card_html and "$422M" in card_html)
check("Estimated savings: quarterly increase +$109M, +34.7%, and no '$313M to $422M' line", "$313M to" not in card_html and "+$109M \u00b7 +34.7%" in card_html)
check("20-year impact: quarterly increase +$0.46B, +37.1%, and no '$1.24B to' line", "$1.24B to" not in card_html and "+$0.46B \u00b7 +37.1%" in card_html)
check("savings population rows show the quarterly increase only (no 30-day value on file)", "from $178M" not in card_html and "from $705M" not in card_html
      and 'kpi-inc-l">Quarterly increase</span> <span class="kpi-chg up">+22%</span>' in card_html)
check("the savings calculation names the per-unit factor and the multiple", "implies $1,430 per unit" in card_html and "4.03 times" in card_html and "3.96 times" in card_html)
check("Veteran Sprint reads 78 star colleges, quarterly increase +23, +41.8%, no '55 to 78'", 'kpi-label">Veteran Sprint' in card_html and "55 to 78" not in card_html and "+23 \u00b7 +41.8%" in card_html)
check("Veteran Sprint JSTs quarterly increase +24.7% and veterans +1.3%, no 'since Aug 8'", "+24.7%" in card_html and "+1.3%" in card_html and "since Aug 8" not in card_html)
vs0 = gen.render_kpi_section_html(kp, ["veteran_sprint"])
check("JSTs uploaded is in the Veteran Sprint head, not a row, with its 30-day and quarterly change",
      'class="kpi-keep kpi-head2"' in vs0 and "JSTs uploaded</span>" in vs0 and "goal 30,000" in vs0 and 'kpi-extra-v">33,271<' in vs0
      and 'kpi-bd-label">JSTs uploaded' not in vs0 and "+2,147 \u00b7 +6.9%" in vs0 and "+6,582 \u00b7 +24.7%" in vs0)
check("Veteran Sprint with no default credit reading holds the row: no old stand-in, no count",
      "93 Colleges" not in card_html and "Basic training credit" not in card_html and "Course credit only for basic training is held today" in card_html
      and 'kpi-bd-label">Course credit' not in card_html)

# ── Goal 2 (Sam, 2026-12-16): course credit only for basic training, over the credit colleges only.
# A course combined with area or elective units is the old style and never reaches the headline. ──
import datetime as _dtm
_TODAY = _dtm.date(2026, 12, 16)
_KINDS = {"as_of": "2026-11-10",
          "by_id": {1: "college", 2: "college", 3: "college", 4: "college", 5: "college", 6: "college", 7: "college",
                    119: "continuing_education", 121: "continuing_education", 132: "partner"},
          "by_name": {"north orange continuing education credit": "continuing_education", "by name college": "college"}}
def _dc(cid, name, course=None, area=None, elective=None, units=3.0, flag=False, day="2026-12-16"):
    return {"load_date": day, "college_id": cid, "college": name, "default_credit_units": units, "no_default_credit": flag,
            "default_credit_status": "not_set_up" if flag else "set_up",
            "default_spec_course": course, "default_spec_area": area, "default_spec_elective": elective}
_ROWS = [
    _dc(1, "Course Only College", course=3),
    _dc(2, "Course Plus Area College", course=3, area=2),
    _dc(3, "Course Plus Elective College", course=2, elective=1),
    _dc(4, "Area Only College", area=3),
    _dc(5, "Area Plus Elective College", area=3, elective=3),
    _dc(6, "Nothing Yet College", units=0, flag=True),
    _dc(7, "Kind Not Shown College"),                                    # a default, no units by kind
    _dc(900, "By Name College", course=3),                               # an id the identity list lacks: the name places it
    _dc(119, "San Diego College of Continuing Education", course=3),     # course credit, and still not a credit college
    _dc(121, "North Orange Continuing Education", area=3),
    _dc(901, "North Orange Continuing Education Credit", course=1),      # resolves by its variant name
    _dc(132, "Launch Apprenticeship", units=0, flag=True),
    _dc(902, "Nobody Knows Institute", course=3),                        # under no identity: left out, and said so
    _dc(0, "ALL COLLEGES", course=99),
]
g2 = gen.basic_training_course_credit(_ROWS, _TODAY, kinds=_KINDS)
check("Goal 2 is met by a course-only default: 2 of 8; the 2 course-plus colleges are counted apart, and a noncredit entity with a course never counts",
      g2["course"] == 4 and g2["credit_colleges"] == 8 and g2["course_only"] == 2 and g2["course_plus"] == 2)
check("area or elective only is the traditional way and stays out of the count", g2["area_elective"] == 2)
check("not set up and not known are counted apart", g2["not_set_up"] == 1 and g2["unknown"] == 1)
check("continuing education, partner and unidentified rows leave the denominator and are counted",
      g2["left_out"] == {"continuing_education": 3, "partner": 1, "unidentified": 1})
check("every credit college lands in exactly one standing",
      g2["course"] + g2["area_elective"] + g2["not_set_up"] + g2["unknown"] == g2["credit_colleges"])
note = gen.basic_training_calc_note(g2)
check("the note states the full breakdown, who is left out and the date of the data",
      "Course credit only for basic training, 2 of 8 credit colleges" in note and "meets Veteran Sprint Goal 2" in note
      and "2 colleges combine a course with area or elective units, the old style, and do not count" in note
      and "4 of 8" not in note
      and "2 colleges give area or elective units only, the traditional way" in note and "1 college has no default set up yet" in note
      and "1 college is not known" in note and "3 continuing education (noncredit) entities" in note
      and "1 partner program such as an apprenticeship" in note and "1 entity MAP lists under no known college identity" in note
      and "Dec 16, 2026" in note and "2026-11-10" in note)
_PLUS_ONLY = [r for r in _ROWS if r["college_id"] != 1 and r["college"] != "By Name College"]
g2p = gen.basic_training_course_credit(_PLUS_ONLY, _TODAY, kinds=_KINDS)
notep = gen.basic_training_calc_note(g2p)
check("a college with a course plus area default is not in the headline count and is named as the old style",
      g2p["course_only"] == 0 and g2p["course_plus"] == 2 and "0 of 6 credit colleges" in notep
      and "2 colleges combine a course with area or elective units, the old style" in notep)
g2s = gen.basic_training_course_credit([_ROWS[1]], _TODAY, kinds=_KINDS)
check("one course-plus college reads in the singular and still does not count",
      g2s["course_only"] == 0 and "0 of 1 credit colleges" in gen.basic_training_calc_note(g2s)
      and "1 college combines a course with area or elective units, the old style, and does not count" in gen.basic_training_calc_note(g2s))
check("KPI hold: rows older than two days give no count", gen.basic_training_course_credit(
      [dict(r, load_date="2026-12-13") for r in _ROWS], _TODAY, kinds=_KINDS) is None)
check("KPI hold: no rows, or no college identity, give no count",
      gen.basic_training_course_credit(None, _TODAY, kinds=_KINDS) is None and gen.basic_training_course_credit(_ROWS, _TODAY, kinds={}) is None)
check("course units on the named default rows alone still count, and a flagged row never does",
      gen.default_credit_standing({"default_credit_units": 5, "default_credit_status": "set_up",
                                   "default_credit_detail": [{"name": "HEAL 100", "units": 3, "kind": "course"}]}) == "course"
      and gen.default_credit_standing({"default_credit_units": 0, "no_default_credit": True, "default_credit_status": "set_up",
                                       "default_spec_course": 3}) == "not_set_up")
check("a stale flag with no numeric default_credit_units reads not known, never not set up",
      gen.default_credit_standing({"no_default_credit": True, "default_credit_units": None}) == "unknown")
real = gen._college_entity_kinds()
check("the committed college identity list names the kinds the count needs",
      real is not None and "college" in real["by_id"].values() and "continuing_education" in real["by_id"].values()
      and "partner" in real["by_id"].values()
      and real["by_name"].get(gen._college_key("North Orange Continuing Education Credit")) == "continuing_education")
kp2 = cards()
kp2["veteran_sprint"] = {"value": "78", "label": "VETERAN SPRINT", "sub": "Star Colleges", "star": True, "breakdowns": [
    {"label": "JSTs Uploaded", "value": "33,271 / 30,000"}, {"label": "Basic Training Credit", "value": "93 Colleges", "note": "\u22651 student JST on file"}]}
gen.apply_headline_units(kp2, LIVE3, HIST3)
gen.apply_headline_cards(kp2, LIVE3, HIST3, veteran_jst=VJ, pathways=PW, basic_training=g2)
vs_html = gen.render_kpi_section_html(kp2, ["veteran_sprint"])
check("the card row reads the Goal 2 count with its denominator, before Military applied units",
      'kpi-bd-label">Course credit only for basic training' in vs_html and "2 colleges" in vs_html and "of 8 credit colleges" in vs_html
      and "4 colleges" not in vs_html
      and vs_html.index("Course credit only for basic training") < vs_html.index("Military applied units"))
check("the old stand-in is gone from the card: no 93 Colleges, no JST-on-file note",
      "93 Colleges" not in vs_html and "student JST on file" not in vs_html and "JST carries military credit" not in vs_html)
check("the card's calculation note carries the breakdown", "2 of 8 credit colleges" in vs_html and "the old style" in vs_html and "the traditional way" in vs_html)
check("the card's method text describes the new count, not the old stand-in",
      "Having a JST on file is the qualifying signal" not in open(gen.__file__, encoding="utf-8").read())
check("Veteran Sprint draws a line-icon star, no emoji", "<svg class=\"kpi-star\"" in card_html and "\u2b50" not in card_html and "&#11088;" not in card_html)
check("no emoji anywhere on the cards", not re.search("[\U0001F300-\U0001FAFF\u2600-\u27BF\u2B50]", card_html))
check("Veteran Sprint explains JST in the star footnote or the calculation", "Joint Services Transcripts" in card_html)
check("College Pathways with CPL reads 2,663 at 77 colleges", 'kpi-label">College Pathways with CPL' in card_html and ">2,663<" in card_html and ">77<" in card_html)
pw_i = card_html.index('data-card-key="pathwaysWithCpl"')
pw_html = card_html[pw_i:card_html.find('data-card-key=', pw_i + 10) if card_html.find('data-card-key=', pw_i + 10) > 0 else len(card_html)]
check("College Pathways has no trend, change or sparkline, and keeps the lower-bound note", "kpi-trend" not in pw_html and "since Aug 8" not in pw_html and "spark" not in pw_html and "lower bound" in pw_html)
check("College Pathways collapsed head is the total and the label only (its subtitle is not a kept line)", not re.search(r'class="kpi-sub kpi-keep"[^>]*>COCI programs', pw_html))
check("every card has a stable card key for its saved state", all(('data-card-key="%s"' % c) in card_html for c in ("cplHeadcount", "appliedUnits", "transcribedUnits", "estimatedSavings", "veteranSprint", "pathwaysWithCpl")))
check("footnote font is the one small size", re.search(r"\.kpi-card \.kpi-footnote \.kpi-fn-item[^}]*font-size:0\.75rem", gen.EXHIBIT_ANALYSIS_CSS))
# ── Apprenticeship Sprint (Sam, 2026-12-22: "similar to vet sprint"; "Should find 4 goals for the sprint") ──
COLS = ["College", "ExhibitID", "Exhibit Title", "CPL Type", "Articulation College", "Course", "Credit Recommendation",
        "Collaborative Type", "TOP Code", "CID Number", "x", "CPL Mode of Learning"]
CM = {c: i for i, c in enumerate(COLS)}
_A = "Apprenticeships, internships, work-based learning, industry-based experiential learning (A)"
def _ex(eid, title, college, course, mode=_A):
    r = [""] * len(COLS)
    r[1], r[2], r[4], r[5], r[11] = eid, title, college, course, mode
    return r
_EX = [_ex("1", "Carpentry Apprenticeship", "Alpha", "CARP 1"), _ex("1", "Carpentry Apprenticeship", "Alpha", "CARP 1"),
       _ex("1", "Carpentry Apprenticeship", "Beta", "CARP 1"), _ex("2", "Ironworkers Union Journeyperson", "Alpha", "IW 9"),
       _ex("3", "IBEW Year 2", "Beta", "ELEC 2"),
       _ex("4", "JOURN 020 Photojournalism I", "Gamma", "JOURN 20"),            # the mode alone is not an apprenticeship
       _ex("5", "Portfolio for Child Growth", "Gamma", "CHDV 1"),
       _ex("6", "Pharmacy Apprenticeship", "Delta", "PHAR 1", mode="Industry training (I)"),   # another mode
       _ex("7", "Plumbing Apprenticeship", "", "PLUM 1")]                        # no college has articulated it
_cnt = gen.count_apprenticeship_exhibits(_EX, CM)
check("Goal 2 counts distinct exhibits, college courses and colleges, and needs the mode and the title",
      _cnt == {"exhibits": 3, "sections": 4, "colleges": 2})
check("Goal 2 is None, never zero, when the report has no learning mode", gen.count_apprenticeship_exhibits(_EX, {"College": 0}) is None)

_inp = gen.apprenticeship_sprint_inputs({"apprenticeship_exhibits": _cnt})
_goals = _inp["goals"]["goals"]
check("the goals file names four goals", sorted(_goals) == ["1", "2", "3", "4"])
_inp.update({"colleges": 19, "over": [("Alpha College", 24706, 18065)]})
kp3 = cards()
gen.apply_headline_cards(kp3, LIVE3, HIST3, veteran_jst=VJ, pathways=PW, apprenticeship=_inp)
ap = gen.render_kpi_section_html(kp3, None)
ap = ap[ap.index('data-card-key="apprenticeshipSprint"'):ap.index('data-card-key="pathwaysWithCpl"')]
check("the Apprenticeship Sprint headline is the apprentice count with both changes",
      '<div class="kpi-number">967</div>' in ap and 'kpi-label">Apprenticeship Sprint' in ap and "+8 \u00b7 +0.8%" in ap and "+378 \u00b7 +64.2%" in ap)
check("its subtitle stays in the head and carries the Goal 1 target from the file",
      re.search(r'kpi-sub kpi-keep"[^>]*>Apprentices in MAP, goal %s for ' % format(_goals["1"]["apprentices"], ","), ap))
check("transcribed units sit in the head: 30-day TBA with no 30 days of history, quarterly approximate",
      'class="kpi-keep kpi-head2"' in ap and 'kpi-extra-v">6,110<' in ap and 'kpi-chg zero">TBA' in ap and "about +205%" in ap)
check("all four goals show, and what has no measure reads TBA",
      all(f'kpi-bd-label">Goal {n}: ' in ap for n in (1, 2, 3, 4))
      and re.search(r"Goal 3: statewide outreach plan.*?kpi-bd-value\">TBA", ap) and re.search(r"trade, union and region.*?kpi-bd-value\">TBA", ap))
check("a college whose apprentice units exceed its own total is named with both figures", "At Alpha College" in ap and "24,706" in ap and "18,065" in ap)
check("Apprenticeship Sprint follows Veteran Sprint in the default order",
      gen.render_kpi_section_html(kp3 | {"veteran_sprint": {"value": "78", "label": "Veteran Sprint"}}, None).index('"veteranSprint"')
      < gen.render_kpi_section_html(kp3 | {"veteran_sprint": {"value": "78", "label": "Veteran Sprint"}}, None).index('"apprenticeshipSprint"'))
_none = dict(_inp, exhibits=None)
ap2 = gen.apprenticeship_sprint_card(RAW3, HIST3, BASE, _none)
check("no exhibit report: the three Goal 2 rows read TBA, never 0", [b["value"] for b in ap2["breakdowns"] if b["label"].startswith("Goal 2")] == ["TBA"] * 3)
check("no apprentice count: no card", gen.apprenticeship_sprint_card({}, HIST3, BASE, _inp) is None)
check("the 54,047 ledger figure is still nowhere", "54,047" not in card_html)
no_base = gen.read_aug8_baseline("/nonexistent.json")
check("a missing baseline file reads as empty", no_base == {})

# The pathways count, on a tiny fixture: one program counted once however many of its courses carry CPL;
# an Inactive program, a program at another college with the same course ID, and a program with no CPL
# course are not counted.
import csv, gzip, json, tempfile, importlib.util
tmp = tempfile.mkdtemp()
os.makedirs(os.path.join(tmp, "kb/reference")); os.makedirs(os.path.join(tmp, "tmc/source_data"))
open(os.path.join(tmp, "credential_reference_data.js"), "w").write("window.X = " + json.dumps({"unified_titles": [
    {"ut": "A", "quality_flag": None, "articulations": [{"local": [
        {"subj": "WELD", "num": "10", "colleges": ["Alpha College"]}, {"subj": "WELD", "num": "20", "colleges": ["Alpha College"]}]}]},
    {"ut": "B", "quality_flag": "suspect_course_as_exhibit", "articulations": [{"local": [
        {"subj": "ART", "num": "1", "colleges": ["Alpha College"]}]}]}]}) + ";")
with open(os.path.join(tmp, "kb/reference/cb_course_basic_fall2025.csv"), "w", newline="") as f:
    w = csv.writer(f); w.writerow(["CB_COLLEGE_ID", "College_name_long"]); w.writerow(["001", "ALPHA COLLEGE"]); w.writerow(["002", "BETA COLLEGE"])
rows = [("001", "100", "Active", "WELD10", "Active"), ("001", "100", "Active", "WELD20", "Active"),
        ("001", "101", "Active", "ENGL1", "Active"), ("001", "102", "Inactive", "WELD10", "Active"),
        ("001", "103", "Approved", "ART1", "Active"), ("002", "200", "Active", "WELD10", "Active")]
with gzip.open(os.path.join(tmp, "kb/reference/coci_program_course_file.csv.gz"), "wt", encoding="utf-8", newline="") as f:
    w = csv.writer(f); w.writerow(["CollegeCode", "ProgramControlNumber", "ProgramStatus", "CrsId", "CourseStatus"])
    for r in rows: w.writerow(r)
with open(os.path.join(tmp, "tmc/source_data/coci_program_export_2026-06-17.csv"), "w", newline="") as f:
    w = csv.writer(f); w.writerow(["COLLEGE", "CONTROL NUMBER", "TITLE", "AWARD"])
    for r in (("ALPHA", "100", "Welding", "A.S. Degree"), ("ALPHA", "101", "English", "A.A. Degree"), ("ALPHA", "102", "Old", "A.S. Degree"),
              ("ALPHA", "103", "Art", "Certificate of Achievement"), ("BETA", "200", "Welding", "A.S. Degree")): w.writerow(r)
spec = importlib.util.spec_from_file_location("pathways_with_cpl", os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "pathways_with_cpl.py"))
pw = importlib.util.module_from_spec(spec); spec.loader.exec_module(pw)
res = pw.compute(tmp)
check("pathways: a program with two CPL courses counts once, plus the Approved Art program", res["programs_with_cpl"] == 2)
check("pathways: Inactive, no-CPL and other-college programs are left out; 3 current programs at Alpha plus 1 at Beta",
      res["programs_current"] == 4 and res["colleges"] == 1)
check("pathways: three CPL courses sit in counted programs", res["cpl_courses_in_programs"] == 3)
check("pathways: leaving out flagged exhibit titles drops the Art program", pw.compute(tmp, skip_flagged=True)["programs_with_cpl"] == 1)
check("pathways: awards group into Degree and Certificate", res["by_award"] == {"Degree": 1, "Certificate": 1})
real = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
if os.path.exists(os.path.join(real, "credential_reference_data.js")) and os.path.exists(os.path.join(real, "kb/reference/coci_program_course_file.csv.gz")):
    rr = pw.compute(real)
    check("pathways on the repo files: every CPL college resolved to a COCI college", rr["unmatched_cpl_colleges"] == [])
    check("pathways on the repo files: a sensible count (0 < with CPL < current, at most 116 colleges)",
          0 < rr["programs_with_cpl"] < rr["programs_current"] and 0 < rr["colleges"] <= 116)

# COBIx review fixes (2026-12-07): the daily snapshot rounds units, the chip drops under the name on a phone,
# the navy sparkline has a light ink on the dark theme, and the public fact-sheet data file holds no small cell.
import inspect, json
snap_src = inspect.getsource(gen.log_daily_snapshot)
check("kpi_history rounds Transcribed units (88,941.65 -> 88,942), never truncates", 'int(round(raw.get("TranscribedUnits", 0)))' in snap_src)
check("kpi_history rounds Applied units", 'int(round(raw.get("Units", 0)))' in snap_src)
check("phone: the no-default-credit chip stacks under the college name", ".ca-no-default-credit { display:table !important" in css)
check("dark theme: sparkline ink is light", css.count("#9CC3F0") >= 4)
su = json.load(open(os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "fact-sheet", "students_units.json")))
check("fact-sheet data file has no college with 1 to 9 students", not any(isinstance(c["students"], int) and 0 < c["students"] < 10 for c in su["colleges"]))
check("fact-sheet data file has no by-type or by-mode row under 10", not any(0 < r["students"] < 10 for r in su["by_type"] + su["by_mode"]))
check("hidden colleges carry no last activity or first-added count", all(c.get("last_activity") is None and c.get("new_students") is None for c in su["colleges"] if c["students"] is None))


# COBIx re-review of Round 3 (blocker): the raw students_units.json is published, so no student-count field in it
# may hold an exact count from 1 to 9. A First added since Aug 8 count from 1 to 9 is null with its applied units
# and flagged new_students_under_10 (the page still reads <10 from the flag).
def _student_small_cells(o, path=""):
    found = []
    if isinstance(o, dict):
        for k, v in o.items():
            found += _student_small_cells(v, path + "/" + str(k))
    elif isinstance(o, list):
        for n, v in enumerate(o):
            found += _student_small_cells(v, path + "[" + str(n) + "]")
    elif "student" in path.lower() and isinstance(o, (int, float)) and not isinstance(o, bool) and 0 < o < 10:
        found.append((path, o))
    return found


check("fact-sheet data file holds no exact student count from 1 to 9 in any student-count field",
      _student_small_cells(su) == [])
_flagged = [c for c in su["colleges"] if c.get("new_students_under_10")]
check("the 17 colleges with a First added count from 1 to 9 have new_students and new_applied null",
      len(_flagged) == 17 and all(c.get("new_students") is None and c.get("new_applied") is None for c in _flagged))
check("no unflagged college has a First added count from 1 to 9",
      not any(isinstance(c.get("new_students"), (int, float)) and 0 < c["new_students"] < 10 for c in su["colleges"]))

print()
print("FAILED: " + ", ".join(failures) if failures else "all passed")
sys.exit(1 if failures else 0)
