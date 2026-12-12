#!/usr/bin/env python3
"""Dash "CPL Workplan Progress, Path to 2030" chart (ruled 2026-12-10).

Memory row: r-dash-path-to-2030-goal-rows-by-activity-sam-2026-12-10.

Guards:
  1. The three tracks come from workplan_goals rows picked by activity_id:
     3.1.1 Working Adults, 3.1.2 Veterans & Service Members, 3.1.3 Apprentices and
     Journey Workers. 4.2.1 AI Apprenticeship CPL Tools (whose name holds
     "apprentice") never feeds the Apprentice track, in any row order.
  2. Each track's 2030 point equals its row's last ladder value, for goal and stretch.
  3. The targets are the sum of the rows' 2030 values (goal 250K, stretch 500K),
     never the sum of the cumulative ladders.
  4. A ladder name that matches nothing (Veterans has no "military") still picks the row.
  5. The combined chart (path_chart.js, Clarity's patch 0004) reads the generator's own
     series: `window.CPL_PATH_D = D;` sits right after `var D` in the inline script, and
     the drawn goal lines read "Goal 250K" and "Stretch 500K". The chart runs in jsdom
     through node; the check reports a FAIL when node or jsdom is missing.
  6. The College card's rows plus the credit recommendations with a blank Articulation
     College equal the statewide total, and its footnote says so from those counts.

Imports the generator with openpyxl stubbed when it is absent (the chart needs none
of it), so tests/dash_path_to_2030.test.js runs it under `npm test`. Run from the
repo root:

    python3 tests/dash_path_to_2030_test.py
"""
import json
import os
import re
import sys
import types

try:
    import openpyxl  # noqa: F401
except ImportError:
    sys.modules["openpyxl"] = types.SimpleNamespace(load_workbook=None)

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import excel_to_dashboard as gen

failures = []


def check(label, ok):
    print(("PASS  " if ok else "FAIL  ") + label)
    if not ok:
        failures.append(label)


def row(aid, name, goal, stretch):
    return {"id": aid, "name": name, "kind": "project", "goal": goal,
            "goal_total": sum(goal), "stretch": stretch, "stretch_total": sum(stretch)}


# The ladders as the Annual Workplan Goals table carries them (cumulative).
WA = row("3.1.1", "Working Adults",
         [9500, 47500, 82500, 122500, 160000], [39000, 101000, 183000, 283000, 360000])
VET = row("3.1.2", "Veterans & Service Members",
          [30000, 40000, 50000, 60000, 70000], [40000, 55000, 70000, 85000, 100000])
APP = row("3.1.3", "Apprentices and Journey Workers",
          [500, 2500, 7500, 10000, 20000], [1000, 5000, 15000, 30000, 40000])
AI_APP = row("4.2.1", "AI Apprenticeship CPL Tools", [2, 4, 0, 0, 0], [2, 4, 0, 0, 0])
DECOY_MIL = row("2.9.9", "Military Articulation Platform history", [1, 2, 3, 4, 5], [1, 2, 3, 4, 5])

# Sorted the way build_workplan_goals_from_supabase sorts (4.2.1 after 3.1.3), plus a
# name decoy; and reversed, so a last-match-wins substring rule fails either way.
ORDERS = {
    "sorted": [DECOY_MIL, WA, VET, APP, AI_APP],
    "reversed": [AI_APP, APP, VET, WA, DECOY_MIL],
}

# 1. Selection by activity_id.
for label, rows in ORDERS.items():
    mil, wf, app = gen.pick_path_to_2030_rows(rows)
    check(f"[{label}] military track is 3.1.2", mil.get("id") == "3.1.2")
    check(f"[{label}] workforce track is 3.1.1", wf.get("id") == "3.1.1")
    check(f"[{label}] apprentice track is 3.1.3, never 4.2.1", app.get("id") == "3.1.3")

check("the selection map names exactly 3.1.1, 3.1.2, 3.1.3",
      sorted(gen.PATH_TO_2030_ROWS.values()) == ["3.1.1", "3.1.2", "3.1.3"])

# A ladderless row by the right id is skipped (the chart falls back to its default).
blank = row("3.1.3", "Apprentices and Journey Workers", [0] * 5, [0] * 5)
check("a ladderless 3.1.3 row is not picked", gen.pick_path_to_2030_rows([blank])[2] == {})

src = open(os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))),
                        "excel_to_dashboard.py"), encoding="utf-8").read()
body = src[src.index("def render_workplan_charts_html("):src.index("def compute_headline_kpis(")]
check("the chart renderer matches no name substring",
      '"apprentice" in name_l' not in body and '"military" in name_l' not in body)


def chart_data(rows):
    html = gen.render_workplan_charts_html(
        "61,695", {"military": "34,061", "workforce": "28,883", "apprentice": "970"}, rows, {})
    m = re.search(r"var D = (\{.*?\});\n", html)
    return json.loads(m.group(1))


EXPECT = {"military": VET, "workforce": WA, "apprentice": APP}
for label, rows in ORDERS.items():
    D = chart_data(rows)
    for kind in ("goal", "stretch"):
        for track, r in EXPECT.items():
            pts = dict((y, v) for y, v in D[kind][track])
            check(f"[{label}] {kind} {track} 2030 point = row {r['id']} last rung {r[kind][-1]}",
                  pts.get(2030) == r[kind][-1])
        want = sum(r[kind][-1] for r in EXPECT.values())
        check(f"[{label}] {kind} target = sum of 2030 values ({want})", D[kind]["target"] == want)
        check(f"[{label}] {kind} per-track targets are the 2030 values",
              (D[kind]["mil_target"], D[kind]["wf_target"], D[kind]["app_target"])
              == (VET[kind][-1], WA[kind][-1], APP[kind][-1]))
    check(f"[{label}] goal target is 250K", D["goal"]["target"] == 250000)
    check(f"[{label}] stretch target is 500K", D["stretch"]["target"] == 500000)
    check(f"[{label}] apprentice 2027 goal point is 3.1.3's 2026-27 rung (2,500), not 4.2.1's",
          dict((y, v) for y, v in D["goal"]["apprentice"]).get(2027) == 2500)


# 5. The combined chart reads the generator's series, and its goal lines read 250K / 500K.
import subprocess

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
html = gen.render_workplan_charts_html(
    "61,695", {"military": "34,061", "workforce": "28,883", "apprentice": "970"},
    ORDERS["sorted"], {})
check("window.CPL_PATH_D = D; sits right after var D in the inline script",
      re.search(r"var D = \{.*?\};\n\s*window\.CPL_PATH_D = D;", html) is not None)
NODE = r"""
const fs = require("fs");
const { JSDOM } = require("jsdom");
const html = fs.readFileSync(0, "utf8").replace(/<script[\s\S]*?<\/script>/g, "");
const D = JSON.parse(process.argv[1]);
const dom = new JSDOM("<!DOCTYPE html><html><head></head><body>" + html + "</body></html>",
  { runScripts: "outside-only" });
dom.window.CPL_PATH_D = D;
dom.window.eval(fs.readFileSync("path_chart.js", "utf8"));
if (!dom.window.document.getElementById("cplPathChart")) dom.window.CPL_PATH_CHART.init();
const el = dom.window.document.getElementById("cplPathChart");
const svg = el && el.querySelector(".cpl-path-svg");
process.stdout.write(JSON.stringify({ found: !!el, svg: svg ? svg.textContent : "" }));
"""
D = json.loads(re.search(r"var D = (\{.*?\});\n", html).group(1))
try:
    out = subprocess.run(["node", "-e", NODE, json.dumps(D)], input=html, cwd=ROOT,
                         capture_output=True, text=True, timeout=60)
    drawn = json.loads(out.stdout or "{}")
except (OSError, ValueError, subprocess.TimeoutExpired) as e:
    drawn = {"error": str(e)}
if not drawn.get("found"):
    print("node said: " + (drawn.get("error") or out.stderr[-400:]))
check("the combined chart replaces the generator's two canvases", bool(drawn.get("found")))
svg_text = drawn.get("svg", "")
check("the combined chart's goal line reads Goal 250K", "Goal 250K" in svg_text)
check("the combined chart's stretch line reads Stretch 500K", "Stretch 500K" in svg_text)
check("the combined chart draws no ladder-sum target (492K or 1.07M)",
      "492K" not in svg_text and "1.07M" not in svg_text and "1,066K" not in svg_text)


# 6. The College card says where the statewide total's extra credit recommendations
#    sit: rows with a blank Articulation College (on the Dec 11 dash, 17,814 statewide
#    against 103 college rows adding to 17,695). Computed from the rows, never typed.
import tempfile

COLS = ["College", "ExhibitID", "Exhibit Title", "Version Number", "Articulation College",
        "Course", "Credit Recommendation", "Collaborative Type", "TOP Code", "CID Number",
        "x", "CPL Mode of Learning", "y", "CPL Type Description"]


def ex_row(artic, collab, eid):
    return ["Source College", eid, "Exhibit " + eid, "1", artic, "ABC 101", "3 units",
            collab, "0948.00", "", "", "Military Training", "", "Military Training"]


EX_ROWS = [ex_row("College A", "Local", "E1"), ex_row("College A", "Local", "E2"),
           ex_row("College B", "CCC Collaborative", "E3"),
           ex_row("", "CCC Collaborative", "E3"), ex_row("", "CCC Collaborative", "E4"),
           ex_row("", "", "E5")]
with tempfile.TemporaryDirectory() as tmp:
    fx = os.path.join(tmp, "CustomReport_fixture.json")
    with open(fx, "w", encoding="utf-8") as f:
        json.dump([{"viewName": "View_ArticulatedMAPExhibits_APIDataset",
                    "columnName": COLS, "columnValue": EX_ROWS}], f)
    saved = gen.EXHIBIT_FILE
    gen.EXHIBIT_FILE = fx
    try:
        T = gen.build_exhibit_analysis_tables({"generated_at": "2026-12-11"})
    finally:
        gen.EXHIBIT_FILE = saved
rows_sum = sum(r["credit_recs"] for r in T["by_college"])
check("the statewide total counts every row (6)", T["total_credit_recs"] == 6)
check("the college rows hold only rows that name an articulation college (3)", rows_sum == 3)
check("the blank-college rows are counted by category",
      T["no_college_recs"] == {"CCC Collaborative": 2, "Local": 1})
check("college rows plus blank-college rows equal the statewide total",
      rows_sum + sum(T["no_college_recs"].values()) == T["total_credit_recs"])
note = gen._college_gap_note(rows_sum, T["total_credit_recs"], T["no_college_recs"])
check("the footnote says where the difference sits, from the counts",
      "The other 3 of the 6 statewide credit recommendations name no articulation college" in note
      and "2 of them on CCC Collaborative exhibits" in note and "does not say" not in note)
check("no footnote when the rows add to the total", gen._college_gap_note(6, 6, {}) == "")
check("an unexplained remainder is still named as one",
      "the other 2 sit" in gen._college_gap_note(3, 6, {"Local": 1}))
check("the renderer no longer carries the unexplained-difference sentence",
      "the source does not say where the difference sits" not in src)

if failures:
    print(f"\n{len(failures)} failure(s)")
    sys.exit(1)
print("\nAll Path to 2030 checks pass.")
