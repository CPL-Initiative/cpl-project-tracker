#!/usr/bin/env python3
"""curriqunet_wrapped_outcome_lines_test.py: an outcome a curriQunet outline breaks over two lines is filed as one
outcome at San Jose City College and Santa Barbara City College (S847n; hunt-courses-curriqunet-wrapped-outcome-lines).

The failure it guards: the text parse files each printed line as an outcome, so San Jose City's BUS 138 filed 20 lines
(read 48526216401) and Santa Barbara City's FIN 101 filed "foreign exchange instruments" as an outcome of its own
(read 48525689418). The lines below are those two reads' filed lines, as printed. Also guards the lists the join must
leave alone: a list written in lowercase, a lowercase label line, a capitalized or starred sub-list, a short line with
no closing mark, another host's row, and objectives. And that the join moves no other host's parser fingerprint.
No network. Run from the repo root: python3 tests/curriqunet_wrapped_outcome_lines_test.py
"""
import glob
import importlib.util
import json
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "kb"))
fails = []


def check(name, ok, detail=None):
    print(("  ok   " if ok else "  FAIL ") + name + ("" if ok else "  -- %r" % (detail,)))
    if not ok:
        fails.append(name)


spec = importlib.util.spec_from_file_location("cor_read", os.path.join(ROOT, "kb", "_course_outcomes_read.py"))
R = importlib.util.module_from_spec(spec)
spec.loader.exec_module(R)

SJCC = "https://sjcc.curriqunet.com/DynamicReports/AllFieldsReportByEntity/363?entityType=Course&reportId=352"
SBCC = "https://sbcc.curriqunet.com/DynamicReports/AllFieldsReportByEntity/4579?entityType=Course&reportId=316"


def row(report, lines, **more):
    return {"report": report, "status": 200, "parsed_from": "text", "maps_to": None, "outcomes": list(lines),
            "shape": "list", "fingerprint": R.fingerprint(list(lines)), **more}


BUS_138 = [
    "Explain the relationship between current career coursework and related work situations. (#8B);",
    "Explain the relationship between educational experiences and eventual career goals. (#8B);",
    "Demonstrate knowledge and workplace success skills acquired at the work-site which extend beyond",
    "those addressed in a regular class setting. (#8D);",
    "Demonstrate understanding of workplace success skills which are directly to the work experience",
    "situation. (#8E);",
    "Apply critical thinking skills by:",
    "Analyzing and describing personal and career learning processes and skills acquisition in relation to",
    "a work-site setting. (all);",
    "Developing measurable work experience objectives, evaluating and documenting results against",
    "initial expectations. (#8D);",
    "Analyzing work activities at work-site and determining areas of career knowledge and skills which",
    "need further growth and development. (all);",
    "Analyzing relationships between classroom-acquired learning and career-related success skills and",
    "activities at the work-site (all);",
    "Understand the function of the department or position within the organization setting of the work",
    "experience site. (#8G);",
    "Keep a written weekly work experience journal which demonstrates college-level writing skills and",
    "adequate computer application. (all);",
    "Prepare a resume and letter of application for a career-related position. (#8K and L).",
]
got = R.host_wrapped_lines(row(SJCC, BUS_138))
check("San Jose City BUS 138: 20 filed lines are 12 outcomes, 8 lines joined",
      len(got["outcomes"]) == 12 and got["joined_lines"] == 8 and got["shape"] == "list"
      and got["fingerprint"] == R.fingerprint(got["outcomes"]), (len(got["outcomes"]), got.get("joined_lines")))
check("BUS 138: the third outcome reads through its wrap, and the list under 'by:' stays as printed",
      got["outcomes"][2] == BUS_138[2] + " " + BUS_138[3] and got["outcomes"][4] == "Apply critical thinking skills by:"
      and got["outcomes"][5].startswith("Analyzing and describing") and got["outcomes"][5].endswith("a work-site setting. (all);"),
      got["outcomes"][2:6])
check("a joined row comes back as it is on a second pass", R.host_wrapped_lines(got) == got)

FIN_101 = [
    "FIN101 SLO 1 - State the function of finance in market economies",
    "FIN101 SLO 2 - Compare and contrast banks and non-depository financial institutions",
    "FIN101 SLO 3 - Compare and contrast stocks, bonds, mortgages, derivatives, and",
    "foreign exchange instruments",
    "FIN101 SLO 4 - Synthesize key elements of financial risk management",
    "FIN101 SLO 5 - Summarize and evaluate author's argument and evidence in",
    "international business articles.",
    "FIN101 SLO 6 - Calculate the values of various securities under different market",
    "conditions, especially fixed income securities, such as bonds.",
]
got = R.host_wrapped_lines(row(SBCC, FIN_101))
check("Santa Barbara City FIN 101: 9 filed lines are its 6 labeled outcomes",
      len(got["outcomes"]) == 6 and all(x.startswith("FIN101 SLO %d - " % (i + 1)) for i, x in enumerate(got["outcomes"]))
      and got["outcomes"][2].endswith("derivatives, and foreign exchange instruments"), got["outcomes"])
CHST_101 = [
    "CHST101 SLO1- Explain the Latino/a role in U.S. History.",
    "CHST101 SLO2- Identify and define factors causing change in the Latino/a",
    "community.",
    "CHST101 SLO3- Identify social and political concepts that are significant",
    "in the study of the Latino/a populations in the U.S.",
]
got = R.host_wrapped_lines(row(SBCC, CHST_101))
check("Santa Barbara City CHST 101: 'community.' ends the second outcome",
      len(got["outcomes"]) == 3 and got["outcomes"][1].endswith("in the Latino/a community."), got["outcomes"])

# --- What the join leaves alone ---
EH_290 = [
    "On the job work - experience on the job horticultural work",
    "new skills - demonstrate new horticultural skills learned on-the-job",
    "Develop resume - develop a resume",
    "Work habits - explain proper work habits",
]
r = row(SBCC, EH_290)
check("a lowercase line that is its own labeled outcome stays (Santa Barbara City EH 290)", R.host_wrapped_lines(r) is r)
EH_201 = [
    "identification - demonstrate ability in identifying and distinguishing woody trees, shrubs and vines",
    "anatomy & phys - describe growth, anatomy and physiology of woody plants",
    "plant perform. - outline impacts of soil, water and weather on plant performance",
]
r = row(SBCC, EH_201)
check("a list written in lowercase stays (Santa Barbara City EH 201)", R.host_wrapped_lines(r) is r)
MACH_160 = [
    "Describe current laser applications to machine technology.",
    "Demonstrate safety precautions and proficiency in:",
    "Safety precautions",
    "Laser setup and alignment",
    "Mode selection",
]
r = row(SJCC, MACH_160)
check("a capitalized sub-list stays as printed (San Jose City MACH 160)", R.host_wrapped_lines(r) is r)
PHOT_109 = [
    "PHOT109 SLO1 - Demonstrate a mastery of the fundamentals of 35mm traditional and digital cameras such as:",
    "*Handling memory cards or loading film",
    "*Selecting appropriate ISO settings",
    "PHOT109 SLO2 - Demonstrate a proficiency of the fundamentals of image composition and enhancement such as:",
    "*Subject selection and placement.",
]
r = row(SBCC, PHOT_109)
check("a starred sub-list stays as printed (Santa Barbara City PHOT 109)", R.host_wrapped_lines(r) is r)
SHORT = ["Figure and build rake wall", "identify correct construction terms", "Explain jobsite and tool safety"]
r = row(SBCC, SHORT)
check("a short line with no closing mark is an outcome of its own; the lowercase line after it is not joined",
      R.host_wrapped_lines(r) is r)
r = row(SBCC, ["Explain the role of the Federal Reserve in the economy of the United States.", "identify monetary tools"])
check("a line that ends with a closing mark is never joined to", R.host_wrapped_lines(r) is r)
r = row(SJCC.replace("sjcc.", "chabot."), BUS_138)
check("another host's row comes back as it was (Chabot writes its lists in lowercase)", R.host_wrapped_lines(r) is r)
r = row(SJCC, BUS_138, parsed_from="html")
check("a row parsed from the page's HTML comes back as it was", R.host_wrapped_lines(r) is r)
r = row(SJCC, BUS_138, maps_to=[["x"]] * len(BUS_138))
check("a row that carries maps_to comes back as it was (the lists would fall out of step)", R.host_wrapped_lines(r) is r)
POLS = ["Explain the founding and development of the U.S. Constitution, including the philosophies of the framers",
        "the operation of United States political institutions under the U.S. Constitution"]
r = {"report": SJCC, "status": 200, "parsed_from": "text", "outcomes": ["One outcome."], "shape": "paragraph",
     "fingerprint": R.fingerprint(["One outcome."]), "objectives": POLS, "objectives_fingerprint": R.fingerprint(POLS)}
check("objectives are not joined: their lowercase sub-items stay as printed", R.host_wrapped_lines(r) is r)

# --- The filed reads: the count the rule moves, so a change to the rule shows as a number ---
def moved(slug):
    courses = lines = 0
    for path in sorted(glob.glob(os.path.join(ROOT, "kb", "course_outcomes", slug, "read_*.json"))):
        for r in json.load(open(path, encoding="utf-8"))["rows"]:
            if r.get("joined_lines"):       # a read filed after the join carries its own count
                courses, lines = courses + 1, lines + r["joined_lines"]
                continue
            got = R.host_wrapped_lines(r)
            if got is not r:
                courses, lines = courses + 1, lines + got["joined_lines"]
    return courses, lines


check("San Jose City's filed read 48526216401: 54 lines joined on 31 courses", moved("sjcc") == (31, 54), moved("sjcc"))
check("Santa Barbara City's filed read 48525689418: 45 lines joined on 28 courses", moved("sbcc") == (28, 45), moved("sbcc"))

# --- The live rows' guarded update (kb/migrations/2026-12-20_s847n_wrapped_outcome_lines_join.sql) ---
# The plan's before values are the filed reads' rows and its after values are what the reader files now, so the update
# writes what a fresh load would; each side appears in the forward file and its rollback, and no word is lost.
plan = json.load(open(os.path.join(ROOT, "kb", "course_outcomes", "wrapped_lines_join_plan_s847n.json"), encoding="utf-8"))
filed = {}
for part in sorted(glob.glob(os.path.join(ROOT, "kb", "course_outcomes", "s[jb]cc", "read_4852*.json"))):
    doc = json.load(open(part, encoding="utf-8"))
    for r in doc["rows"]:
        got = R.host_wrapped_lines(r)
        if got is not r:
            filed[(int(doc["run"]), r["code"])] = (r["fingerprint"], r["outcomes"], got["fingerprint"], got["outcomes"])
planned = {(r["read_run"], r["course_code"]): (r["before"]["fingerprint"], r["before"]["outcomes"],
                                               r["after"]["fingerprint"], r["after"]["outcomes"]) for r in plan["plan"]}
check("the update's plan is the reader's join of the two filed reads, 59 rows", planned == filed and len(planned) == 59,
      (len(planned), len(filed)))
check("every planned fingerprint is the fingerprint of its outcomes, and no word is lost",
      all(R.fingerprint(b) == bf and R.fingerprint(a) == af and " ".join(b).split() == " ".join(a).split()
          for bf, b, af, a in planned.values()))
mig = os.path.join(ROOT, "kb", "migrations", "2026-12-20_s847n_wrapped_outcome_lines_join%s.sql")
fwd, back = (open(mig % x, encoding="utf-8").read() for x in ("", "_rollback"))
check("the forward file and its rollback each carry all 59 rows, in opposite directions",
      all("'%s', '%s', $j$%s$j$" % (bf, af, json.dumps(a, ensure_ascii=False)) in fwd
          and "'%s', '%s', $j$%s$j$" % (af, bf, json.dumps(b, ensure_ascii=False)) in back
          for bf, b, af, a in planned.values())
      and fwd.count("$j$::jsonb") == 59 and back.count("$j$::jsonb") == 59
      and all(x.startswith("-- declared-rows: public.course_outcomes 59\n") for x in (fwd, back)))

# --- The fingerprint and the wiring ---
base = R.parser_fingerprint("https://rccd.curriqunet.com/")
check("the join moves the two hosts' fingerprints alone",
      R.parser_fingerprint("https://sbcc.curriqunet.com/") != base
      and R.parser_fingerprint("https://sjcc.curriqunet.com/") != R.parser_fingerprint("https://sbcc.curriqunet.com/")
      and all(R.parser_fingerprint(h) == base for h in ("https://butte.curriqunet.com/", "https://reedley.curriqunet.com/",
                                                        "https://chabot.curriqunet.com/", None))
      and R.WRAP_JOIN_HOSTS == {"sjcc.curriqunet.com", "sbcc.curriqunet.com"})
src = open(os.path.join(ROOT, "kb", "_course_outcomes_read.py"), encoding="utf-8").read()
check("the full read and the reparse both apply the join, outside the base parser's parts",
      src.count("host_wrapped_lines(\n") == 2 and "host_wrapped_lines" not in R.PARSER_PARTS)

print("\ncurriqunet_wrapped_outcome_lines_test: %s" % ("all passed" if not fails else "%d FAILED" % len(fails)))
sys.exit(1 if fails else 0)
