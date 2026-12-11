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

if failures:
    print(f"\n{len(failures)} failure(s)")
    sys.exit(1)
print("\nAll Path to 2030 checks pass.")
