"""A sister college's outcomes stand in for a course with none of its own (kb/_sister_outcomes.py; Sam, 2026-12-29).

Guards: a requisite tail read as a different course (ESL 315G at Madera and Reedley); outcomes offered where the two colleges
write their own for a shared course (San Diego, 3 of 801); a college's own outcomes set aside; a college outside the district.
"""
import json
import os
import sys
import urllib.parse

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "kb"))
import _sister_outcomes as S  # noqa: E402

bad = []


def check(name, ok, why=""):
    print(("  ok   " if ok else "  FAIL ") + name + ("" if ok else "  " + str(why)))
    if not ok:
        bad.append(name)


grammar = "ESL 315G is an advanced grammar skills course designed for multilingual students. (formerly ESL 317G)"
check("a list of courses to take first does not make another course",
      S.alike(grammar, grammar + " ADVISORIES: ESL 214G or ESL 314G, or placement through an approved multiple-measure process.") == 100)
check("two courses under one number stay two", S.alike(grammar, "Swimming for fitness, with lap work and stroke drills.") < 70)
check("lists agree in any order and a word apart", S.agree(
    ["Recognize advanced grammar structures.", "Use advanced grammar structures in writing."],
    ["Use advanced grammar structures in their writing", "recognize advanced grammar structures"]))
check("one shared line of three is no agreement", not S.agree(["a b c d", "e f g h", "i j k l"], ["a b c d", "m n o p", "q r s t"]))
check("a course number reads alike with a space, a hyphen or neither", len({S.number(x) for x in ("ESL 315G", "ESL-315G", "esl315g")}) == 1)

D = {"State Center": {"madera": "Madera College", "reedley": "Reedley College"}, "San Diego": {"city": "City", "mesa": "Mesa"}}
many = {str(n): ("X %d" % n, "The same words for course %d in every catalog." % n) for n in range(30)}
C = {"madera": dict(many), "reedley": dict(many), "city": dict(many), "mesa": dict(many)}
R = {}
for n in range(29):
    R[("madera", str(n))] = R[("city", str(n))] = ["Outcome %d in our words" % n]
    R[("reedley", str(n))] = ["Outcome %d in our words" % n]
    R[("mesa", str(n))] = ["Quite another statement, number %d, written at this college" % n]
R[("reedley", "29")] = R[("mesa", "29")] = ["The one the other college lacks"]
seen, best = S.plan(D, C, R)
check("the gap is filled where the two colleges' outcomes agree", best["madera"] == {"29": {"from": "reedley", "alike": 100, "agree": 100}}, dict(best))
check("and stays a gap where each college writes its own", "city" not in best and seen[("San Diego", "city|mesa", "100")] == [29, 0], dict(best))
check("a course with outcomes of its own is never listed", not set(best["madera"]) & {str(n) for n in range(29)})
few = {k: v for k, v in R.items() if k[1] in ("1", "2", "29")}
check("three shared courses are too few to measure by", not S.plan(D, C, few)[1])

data = json.load(open(os.path.join(ROOT, S.OUT), encoding="utf-8"))
check("the file keeps its rules", not S.check(data), S.check(data)[:3])
n = sum(map(len, data["courses"].values()))
check("the file names the courses it stands in for", n >= 14 and "Madera College" in data["courses"], n)
turned = json.loads(json.dumps(data))
turned["courses"]["Madera College"]["ESL 315G"] = {"from": "Cerritos College", "alike": 100, "agree": 90}
turned["courses"]["Madera College"]["POLS 24"] = {"from": "Reedley College", "alike": 100, "agree": 12}
check("the check can fail: a college of another district, and a measure under the bar", len(S.check(turned)) == 2, S.check(turned))

# --live, the nightly read: page by page from the last id, a college at a time, and a failed read is never "no outcomes".
asked = []


def answers(path):
    q = dict(urllib.parse.parse_qsl(path.split("?", 1)[1]))
    asked.append((q["college"], q["id"], q["kind"]))
    if '"Madera College"' not in q["college"]:
        return [], None
    start = int(q["id"].split(".")[1])
    return [{"id": i, "college": "Madera College", "course_code": "BA %d" % i, "outcomes": ["one"]} for i in range(start + 1, min(start + S.PAGE, 1204) + 1)], None


got = S.live_rows(answers)
check("every page of a college is read, from the row after the last", len(got) == 1204 and [i for c, i, k in asked if '"Madera College"' in c] == ["gt.0", "gt.1000"], len(got))
check("each college of a shared district is asked for once, outcomes alone", {k for c, i, k in asked} == {"eq.slo"} and len({c for c, i, k in asked}) == sum(map(len, S.shared_districts().values())))
check("a college is asked for by the state's name and by the table's", {'in.("Madera College","Madera Community College")', 'in.("Coalinga College","West Hills College Coalinga")'} <= {c for c, i, k in asked})
check("the rows read live build as the saved answers do", S.outcome_rows(got[:1]) == ({("madera", S.number("BA 1")): ["one"]}, {"madera": "Madera College"}), S.outcome_rows(got[:1]))


def down(path):
    raise OSError("no answer")


try:
    S.live_rows(down)
    stopped = False
except OSError:
    stopped = True
check("a read that fails stops the run", stopped)
half = {"courses": {"Madera College": dict(list(data["courses"]["Madera College"].items())[:1])}}
check("a night that lists under half as many courses is refused", S.refused(data, half) and not S.refused(data, data) and not S.refused(None, data))
print("sister_outcomes_test.py: %s" % ("%d FAILED" % len(bad) if bad else "all checks passed"))
sys.exit(1 if bad else 0)
