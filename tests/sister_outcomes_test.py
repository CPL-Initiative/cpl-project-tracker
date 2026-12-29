"""A sister college's outcomes stand in for a course with none of its own (kb/_sister_outcomes.py; Sam, 2026-12-29).

Guards: a requisite tail read as a different course (ESL 315G at Madera and Reedley); outcomes offered where the two colleges
write their own for a shared course (San Diego, 3 of 801); a college's own outcomes set aside; a college outside the district.
"""
import json
import os
import sys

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
print("sister_outcomes_test.py: %s" % ("%d FAILED" % len(bad) if bad else "all checks passed"))
sys.exit(1 if bad else 0)
