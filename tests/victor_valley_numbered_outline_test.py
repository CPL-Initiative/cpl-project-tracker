#!/usr/bin/env python3
"""Victor Valley College's curriQunet report 270 (S837, trial 50208672883, 12 of 12 pages).

What has to stay true:
  - the outcomes end at "17. Course Content" (before: content, assignments and methods filed as outcomes);
  - each institutional-outcome line under an outcome goes to that outcome's maps_to, never the outcomes;
  - "15. Instructional Objectives" is read, and "Requires Critical Thinking Yes" is passed over;
  - another host's row is untouched by the step;
  - the fingerprint parts name the step for this host alone.
Run from the repo root: python3 tests/victor_valley_numbered_outline_test.py
"""
import importlib.util
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
spec = importlib.util.spec_from_file_location("read", os.path.join(ROOT, "kb", "_course_outcomes_read.py"))
read = importlib.util.module_from_spec(spec)
spec.loader.exec_module(read)

fails, count = [], [0]


def check(msg, cond, detail=None):
    count[0] += 1
    print(("ok   " if cond else "FAIL ") + msg + ("" if cond or detail is None else " (%s)" % (detail,)))
    if not cond:
        fails.append(msg)


VVC = "https://victorvalley.curriqunet.com/DynamicReports/AllFieldsReportByEntity/1?entityType=Course&reportId=270"
TEXT = """14. Course Units
3
15. Instructional Objectives
Identify and define basic geographic concepts.
Requires Critical Thinking Yes


Describe weather and climate.
Requires Critical Thinking No
16. Student Learning Outcomes
Identify and define basic geographic concepts and tools for study, such as maps and GIS.
Communication: Read and write analytically including evaluation, synthesis, and research.
Computation: Apply complex problem-solving skills using technology.
Describe the ingredients and variables that influence weather and climate.
Health and Human Flourishing: Synthesize educational aims into a holistic approach.
17. Course Content
Maps and GIS  Projections, scale and coordinates
19. Assignments
Required Reading Assignment
"""

row = {"code": "GEOG 101", "report": VVC}
row.update(read.parse_page("", TEXT, read.page_system(VVC), VVC))
got = read.host_numbered_outline(read.host_outcomes_end(read.host_objectives_end(
    read.host_objectives_inline_head(row, TEXT))), TEXT)
check("the outcomes are the two the page prints, ending at 17. Course Content",
      got["outcomes"] == ["Identify and define basic geographic concepts and tools for study, such as maps and GIS.",
                          "Describe the ingredients and variables that influence weather and climate."], got["outcomes"])
check("each outcome's institutional outcomes are its maps_to",
      got["maps_to"] and [len(m) for m in got["maps_to"]] == [2, 1] and got["maps_to"][0][0].startswith("Communication:"),
      got.get("maps_to"))
check("the shape and fingerprint follow the two outcomes",
      got["shape"] == "list" and got["fingerprint"] == read.fingerprint(got["outcomes"]))
check("15. Instructional Objectives is read, its Requires Critical Thinking labels passed over",
      got["objectives"] == ["Identify and define basic geographic concepts.", "Describe weather and climate."]
      and got["objectives_heading"] == "Instructional Objectives", got.get("objectives"))

ape = read.host_outcomes_end({"report": VVC, "outcomes": ["GSLO: Demonstrate improvement in strength.",
                                                        "Employ basic safety techniques in the weight room.",
                                                        "Course Lab/Activity Content",
                                                        "The lab content and the course content is the same. Yes",
                                                        "Assignments"], "shape": "list"})
check("an activity course's outcomes end at Course Lab/Activity Content (APE 0160, full read 50213577983)",
      ape["outcomes"] == ["GSLO: Demonstrate improvement in strength.", "Employ basic safety techniques in the weight room."],
      ape["outcomes"])

other = {"code": "GEOG 101", "report": "https://rccd.curriqunet.com/x", "outcomes": ["Communication: read."],
         "shape": "paragraph", "objectives": []}
check("another host's row comes back as it was", read.host_numbered_outline(dict(other), TEXT) == other)
check("a full read hands Victor Valley's page text over", read.needs_page_text(VVC))
import subprocess  # noqa: E402
base = subprocess.run(["git", "show", "origin/main:kb/_course_outcomes_read.py"], cwd=ROOT, capture_output=True, text=True)
if base.returncode == 0:
    tmp = os.path.join(ROOT, "kb", "_course_outcomes_read_base_tmp.py")
    open(tmp, "w").write(base.stdout)
    try:
        bspec = importlib.util.spec_from_file_location("read_base", tmp)
        old = importlib.util.module_from_spec(bspec)
        bspec.loader.exec_module(old)
        check("Victor Valley's parser fingerprint changes with the step",
              read.parser_fingerprint(VVC) != old.parser_fingerprint(VVC))
        same = [h for h in ("https://rccd.curriqunet.com/x", "https://sjcc.curriqunet.com/x", "https://clovis.curriqunet.com/x",
                            "https://chabot.curriqunet.com/x") if read.parser_fingerprint(h) != old.parser_fingerprint(h)]
        check("no other host's parser fingerprint moves", not same, same)
    finally:
        os.remove(tmp)

print("\nvictor_valley_numbered_outline_test.py: %d/%d checks passed" % (count[0] - len(fails), count[0]))
sys.exit(1 if fails else 0)
