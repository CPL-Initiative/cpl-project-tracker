#!/usr/bin/env python3
"""The course moves ruled on January 1, 2027 (kb/_course_subject_moves.py): the list is the ruled one, and no common course is parted.

  1. The committed list gives the counts of the page Sam answered, with his three December answers ahead of it; CNST M1181 never moves.
  2. The committed plan holds the list one for one, and a class with a C-ID never leaves its common course by itself.
  3. THE GUARD. A whole common course goes with every class it holds, one that joined since included; splits() goes red when a class
     stays, when its classes end on two common courses, and when an unnamed class leaves one ruled "some".
  4. On made-up cards: a whole card joins the one that teaches it, the classes of one card that go to one subject stay together, and a
     class a person placed stays.
  5. The matcher gives no answer between two cards that read alike, and never counts a course of the same college as proof.

It reads committed files that no daily build writes, except the subject tables. Run: python3 tests/course_subject_moves_test.py
"""
import copy
import json
import os
import sys
from collections import Counter, defaultdict

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path[:0] = [os.path.join(ROOT, "kb")]
import _course_subject_moves as M  # noqa: E402
import _two_course_moves as two  # noqa: E402

N, FAILS = [0], []


def check(name, ok, detail=""):
    N[0] += 1
    print(("PASS " if ok else "FAIL ") + name + ("" if ok else "  " + repr(detail)[:500]))
    if not ok:
        FAILS.append(name)


# The page's own count of each kind (January 1, 2027). The three kinds it holds back are not on the list.
KINDS = {
    "Accounting and bookkeeping": 4, "Addiction counseling": 3, "Animation, games and virtual reality": 20,
    "Answered in December": 12, "Artificial intelligence itself": 17, "Business English and business writing": 8, "Cabinets and millwork": 10,
    "Cars and car engines": 21, "Commercial diving": 16, "Computer networks and operating systems": 19, "Cooking and menus": 5,
    "Electrician's work": 65, "Electronic circuits, radio and small computer chips": 11, "Farm machines and farm shop": 19,
    "Film history and writing for the screen": 11, "Firefighters and dangerous materials emergencies": 15,
    "Growing grapes, making wine and selling it": 6, "Home health aides and caregivers": 30,
    "Hospital practice and other classes that stand with the wrong health field": 25, "Illustrator, Photoshop and page layout": 6,
    "Interior design": 7, "Ironworkers, cranes and road building": 51, "Making and repairing guitars and ukuleles": 9,
    "Medical assistants": 15, "Medical coding, billing and quality": 4, "Nurse aides": 39, "Office programs and office skills": 25,
    "One of a kind": 166, "Podcasts and radio": 4, "Recording and mixing music": 6, "Robots": 2, "Running a restaurant": 8,
    "Tests of the brain, nerves and sleep": 22, "Upkeep of power plants and factories": 5, "Veterinary technicians": 5,
    "Vocational nursing": 11, "Websites, data displays and basic computer use": 12, "Wildlife, watersheds and trails": 19,
    "Zoo and exotic animals": 32}
SINGLE = "One of a kind"
HELD_BACK = ("Drafting and design on the computer", "Video editing and video production", "Starting and running a small business")


def count_problems(rows):
    bad, kinds, cards = [], Counter(r["kind"] for r in rows), defaultdict(set)
    bad += ["%s: %d classes, and the page says %d" % (k, kinds[k], KINDS.get(k, 0)) for k in sorted(set(kinds) | set(KINDS)) if kinds[k] != KINDS.get(k, 0)]
    for r in rows:
        cards[r["how"]].add(r["common_course"])
    how = Counter((r["how"], r["kind"] == SINGLE) for r in rows)
    if how != {("whole", False): 513, ("some", False): 86, ("whole", True): 90, ("some", True): 76}:
        bad.append("whole and some: %s" % dict(how))
    if (len(cards["whole"]), len(cards["some"]), len(cards["whole"] & cards["some"])) != (320, 48, 0):
        bad.append("common courses: %d whole, %d some" % (len(cards["whole"]), len(cards["some"])))
    bad += ["%s is named twice" % cn for cn, n in Counter(r["control_number"] for r in rows).items() if n > 1]
    bad += ["%s goes whole to two subjects" % k for k in cards["whole"] if len({r["subject_to"] for r in rows if r["common_course"] == k}) > 1]
    bad += ["%s is garbled" % r["college"] for r in rows if "Ã" in r["college"] + r["title"] + r["course"]]
    return bad


rows, plan = M.listed(("551",)), json.loads(two.read(M.PLAN))
check("the list gives the page's counts", not count_problems(rows), count_problems(rows))
check("587 classes are in the page's kinds", sum(v for k, v in KINDS.items() if k not in (SINGLE, "Answered in December")) == 587 and len(rows) == 765)
to = {(r["common_course"], r["college"], r["course"]): (r["subject_to"], r["how"], r["second"]) for r in rows}
check("Advanced AutoCAD goes whole to Drafting/CADD, with Architecture second", [v for k, v in to.items() if k[0] == "ARCH M1009"] == [("DRAF", "whole", "Architecture")] * 10)
check("Rio Hondo VN 73 and Madera LVN 200 go to vocational nursing", to.get(("HEIT M1014", "Rio Hondo College", "VN 73"), " ")[0]
      == to.get(("HLTH M1053", "Madera College", "LVN 200"), " ")[0] == "VNRS")
check("the December ruling is named on the rows it governs, and on no other",
      {(r["common_course"], r["code"]) if r["whole_or_some"] == "some" else r["common_course"] for r in M.filed(M.LISTS["551"]) if r["ruling"] == M.DECEMBER}
      == {"ARCH M1009", ("HEIT M1014", "VN 73"), ("HLTH M1053", "LVN 200")} and all((r["ruling"] == M.DECEMBER) == (r["kind"] == "Answered in December")
      for r in M.filed(M.LISTS["551"])) and M.DECEMBER in M.STAYS_WHOLE["CNST M1181"] and M.DECEMBER in [slug for _w, slug in M.RULING])
aides = M.listed(("nurse_aides",))
check("the nurse aide list: 131 classes to Health Care Ancillaries, and two to Physical Therapy Assisting",
      Counter(r["subject_to"] for r in aides) == {"HTEC": 131, "PTAS": 2} and len({r["common_course"] for r in aides}) == 70, Counter(r["subject_to"] for r in aides))
check("a nurse aide class that waits for a person is not on it", not {k for k, _one, _why in M.HELD} & {r["common_course"] for r in M.listed()})
receipt = json.loads(two.read("kb/course_subject_moves_out/%s/receipt.json" % M.DAY))
blue = "CNST M1181"
check("the blueprint reading common course never moves", blue not in {r["common_course"] for r in M.listed()} and blue not in {c["card"] for c in plan["courses"]}
      and blue not in plan["alias"] and not [r for r in receipt["rows"] if blue in (r["course_id"], r["after"]) or (r["before"] or {}).get("value") == blue])
check("a list that names one of its classes goes red", any(blue in b for b in M.plan_problems(M.listed() + [dict(rows[0], common_course=blue)], plan)))
check("a lost line goes red", count_problems(rows[:-1]))
check("a whole common course turned into some goes red", count_problems([dict(rows[0], how="some")] + rows[1:]))
check("the three kinds held back name no class", not [r for r in rows if r["kind"] in HELD_BACK])
check("the committed plan holds the list", not M.plan_problems(M.listed(), plan), M.plan_problems(M.listed(), plan)[:5])
check("the page is the one the plan writes", two.read(M.PAGE) == M.page(plan, plan))
takes = {e["home"]: e.get("home_takes_the_title") for e in plan["groups"] if e["route"] == "join"}
check("where more classes join than a common course holds, it takes the larger group's title", {k: v for k, v in takes.items() if v}
      == {"BSOT M10QB": "Word Processing", "HTEC M10DS": "Medical Assisting: Clinical"} and len(takes) == 5, takes)


class Named:
    """One common course of one class, one that two classes join, and the title saved on the first, or none."""
    saved, records = {}, {}

    def title(self, card):
        return {"ABCD M1001": "Big", "WXYZ M1001": "Small"}[card]

    def everywhere(self):
        return {("CCC000000001", "x"): "WXYZ M1001"}


def taken(saved=None, live=(), n=2):
    c, e = Named(), {"route": "join", "home": "WXYZ M1001", "home_title": "Small", "from": ["ABCD M1001"], "courses": ["CCC00000000%d" % i for i in range(2, 2 + n)]}
    c.saved = saved or {}
    M.titles_of_joins([e], c, set(live))
    return e.get("home_takes_the_title")


check("one class that joins one changes no title", taken() == "Big" and taken(n=1) is None)
check("a title saved on the smaller one stands, on file or live", taken({"WXYZ M1001": {"unified_title": "Small"}}) is None and taken(live=["WXYZ M1001"]) is None)
held = [c for c in plan["courses"] if c["official"]]
check("a class with a C-ID goes only with its whole common course", len(held) == 21 and {c["route"] for c in held} == {"recode"}, Counter(c["route"] for c in held))
broken = copy.deepcopy(plan)
next(c for c in broken["courses"] if c["official"]).update(route="mint")
check("one that leaves by itself goes red", any("by itself" in b for b in M.plan_problems(M.listed(), broken)))
check("the matcher was measured under 2 percent wrong", plan["recall"]["wrong_percent_of_answers"] < 2 and plan["recall"]["right"] > 3000)
dry = plan["dry_run"]
check("the dry run was as planned", dry["as_planned"] and dry["on_their_new_home"] + len(dry["shown_on_their_c_id"]) == dry["courses_that_move"]
      == sum(c["route"] != "stays" for c in plan["courses"]) and not dry["left_with_no_course"] and not dry["listed_twice"])

# ---- made-up cards ---------------------------------------------------------------------------------------------------
TEXT = {"solid": "parts assemblies and drawings modeled in solid modeling software for mechanical design",
        "weld": "shielded metal arc welding of plate in flat and overhead position with safety practice",
        "bees": "honey bee colony inspection hive management swarm control and pollination of orchards"}
COURSES = {  # control number: (card, college, title, text, goes to, whole or some)
    "A1": ("MANU M1901", "Alpha", "Solid Modeling", "solid", "DRAF", "some"), "A2": ("MANU M1901", "Beta", "Solid Modeling", "solid", None, ""),
    "B1": ("DRAF M1901", "Gamma", "Solid Modeling", "solid", None, ""),
    "C1": ("INDT M1901", "Alpha", "Plate Welding", "weld", "CNST", "whole"), "C2": ("INDT M1901", "Beta", "Plate Welding", "weld", "CNST", "whole"),
    "C3": ("INDT M1901", "Gamma", "Plate Welding Lab", "weld", None, ""),                                        # joined since the ruling
    "D1": ("AGAS M1901", "Alpha", "Bee Keeping", "bees", "ANTM", "some"), "D2": ("AGAS M1901", "Beta", "Hive Care", "bees", "ANTM", "some"),
    "D3": ("AGAS M1901", "Gamma", "Bee Keeping", "bees", None, ""),
    "G1": ("MANU M1904", "Alpha", "Jig Work", "weld", "WELD", "some"), "G2": ("MANU M1904", "Beta", "Jig Work", "weld", None, ""),
    "H1": ("BUSI M1901", "Alpha", "Solid Modeling", "solid", "DRAF", "whole"), "H2": ("BUSI M1901", "Beta", "Solid Modeling", "solid", "DRAF", "whole"),
    "E1": ("MANU M1902", "Alpha", "Press Work", "weld", "WELD", "whole"), "E2": ("MANU M1902", "Beta", "Press Work", "weld", "WELD", "whole")}


def world(courses=COURSES):
    members = defaultdict(list)
    for cn, c in courses.items():
        members[c[0]].append({"control_number": cn, "college": c[1]})
    cards = two.Cards(members, {}, {}, {c[0]: c[2] for c in COURSES.values()})
    return {"cards": cards, "official": {"E1": "WELD 100, in the state course list"}, "credit": defaultdict(list), "shared": set(), "names": {},
            "course": {}, "college": {cn: c[1] for cn, c in courses.items()}, "listed": {cn: ("Credit Course", 3) for cn in courses}, "minted": {}}


asked = [{"control_number": cn, "college": c[1], "course": "X " + cn, "title": c[2], "common_course": c[0], "subject_from": c[0][:4], "subject_to": c[4],
          "how": c[5], "kind": "made up", "confidence": 90, "second": "Agricultural Production" if cn == "D1" else ""} for cn, c in COURSES.items() if c[4]]
said, texts = {cn: (c[2], c[1]) for cn, c in COURSES.items()}, {cn: TEXT[c[3]] for cn, c in COURSES.items()}
live = {"rows": [["CN:G1", "mid_member_confirm", "MANU M1904"]]}
p = M.route(asked, world(), said, texts, live, {})
by, on = {c["control_number"]: c for c in p["courses"]}, M.held_on(world()["cards"])
check("a whole common course goes with the class that joined since", by["C3"]["line"] is None and len({by[x]["new_id"] for x in ("C1", "C2", "C3")}) == 1
      and by["C1"]["new_id"].startswith("CNST ") and p["counts"]["joined_since_the_ruling"] == 1, by.get("C3"))
check("a whole common course with a C-ID class is re-coded whole", by["E1"]["route"] == by["E2"]["route"] == "recode" and by["E1"]["new_id"] == by["E2"]["new_id"], by["E1"])
check("a class a person placed stays", by["G1"]["route"] == "stays" and "a person" in by["G1"]["reason"], by["G1"])
check("a part joins the card that teaches it", by["A1"]["route"] == "join" and by["A1"]["new_id"] == "DRAF M1901", by["A1"])
check("a whole card joins the card that teaches it", by["H1"]["new_id"] == by["H2"]["new_id"] == "DRAF M1901" and by["H1"]["route"] == "join", by["H1"])
check("classes of one card that go to one subject stay together, whatever their titles", by["D1"]["route"] == by["D2"]["route"] == "mint"
      and by["D1"]["new_id"] == by["D2"]["new_id"] and by["D1"]["new_id"].startswith("ANTM "), (by["D1"], by["D2"]))
check("their home is listed under the second subject the ruling names", [(s["home"], s["under"]) for s in p["second"]] == [(by["D1"]["home"], ["Agricultural Production"])], p["second"])
check("the made-up plan passes its own checks", not M.plan_problems(asked, p) and not M.splits(p, on), M.plan_problems(asked, p) + M.splits(p, on))


# A new home takes its credit status, and the band of its number, from its classes; and its record claims none of them as its own.
def homes(*listed):
    w = world()
    w["listed"].update(dict(zip(("D1", "D2"), listed)))
    e = next(g for g in M.route(asked, w, said, texts, live, {})["groups"] if "D1" in g["courses"])
    return e["new_id"][:7], e["standing"]


enhanced, plain_nc, credit = ("Other Noncredit Enhanced Funding", 0), ("Non-Enhanced Funding", 0), ("Credit Course", 2)
check("a home whose classes are noncredit takes a noncredit number", homes(enhanced, enhanced) == (
    "ANTM M9", {"credit_status": "Noncredit Enhanced", "credit_status_mixed": False, "typical_units": 0.0}), homes(enhanced, enhanced))
check("a mixed home takes the status most of its classes have, and says it is mixed", M.standing_of(["a", "b", "c", "d"], dict(a=plain_nc, b=(None, 0), c=plain_nc, d=(None, 2)))
      == {"credit_status": "Noncredit", "credit_status_mixed": True, "typical_units": 0.0} and homes(credit, enhanced)[0] == "ANTM M1"
      and homes(credit, enhanced)[1] == {"credit_status": "Credit", "credit_status_mixed": True, "typical_units": 2.0}, homes(credit, enhanced))
check("every new home of the plan is under the band of its credit status", all((e["new_id"].split(" ")[1][:2] == "M9") == e["standing"]["credit_status"].startswith("Noncredit")
      for e in plan["groups"] if e.get("how") == "new number"))


# A course that loses a class gives up the name that class gave it.
def names(title, saved=None, card="ABCD M1001", stay="Heavy Ladders"):
    w = two.Cards({card: [{"control_number": "P1"}, {"control_number": "P2"}]}, {}, {card: saved} if saved else {}, {card: title})
    q = {"courses": [{"route": "mint", "card": card, "control_number": "P1", "home": "WXYZ M1001"}], "alias": {}}
    return M.names_left_behind(q, M.held_on(w), w, {card: {"common_title": title, "description": "ropes"}},
                               {"P1": ("Ropes", "A"), "P2": (stay, "B")}, {"P1": "ropes", "P2": "ladders"})


by_pass, by_hand = {"unified_title": "Ropes", "reviewed_by": "automerge-v1@bot"}, {"unified_title": "Ropes", "reviewed_by": "a person"}
check("a departed class's title and text give way to those of the class that stays", [(r["title"]["after"], r["title"]["saved"], r["text"]["from"]) for r in names("Ropes", by_pass)]
      == [("Heavy Ladders", True, ["P2"])], names("Ropes", by_pass))
check("a title a person saved stands, a fire title stands, and so does one that a class there prints", not any("title" in r for r in names("Ropes", by_hand) + names(
      "Ropes", by_pass, card="FIRE M1001") + names("Ropes", by_pass, stay="ropes")))

# ---- the guard -------------------------------------------------------------------------------------------------------
def parted(change):
    q = copy.deepcopy(p)
    change({c["control_number"]: c for c in q["courses"]}, q)
    return M.splits(q, on)


bad = parted(lambda b, q: q["courses"].remove(b["C3"]))
check("the guard: a whole common course that leaves a class behind goes red, and names it", any("INDT M1901" in x and "C3" in x for x in bad), bad)
bad = parted(lambda b, q: b["C2"].update(route="stays", reason="x"))
check("the guard: so does one whose own class stays", any("INDT M1901" in x and "C2" in x for x in bad), bad)
bad = parted(lambda b, q: b["C2"].update(new_id="CNST M1999"))
check("the guard: so does one whose classes end on two common courses", any("INDT M1901" in x for x in bad), bad)
bad = parted(lambda b, q: b["D2"].update(new_id="ANTM M1999"))
check("the guard: classes that go to one subject may not part", any("AGAS M1901" in x for x in bad), bad)
bad = parted(lambda b, q: b["A1"].update(line=None))
check("the guard: a class the list does not name may not leave", any("A1" in x for x in bad), bad)
source = two.read("kb/_course_subject_moves.py") + two.read("kb/_course_subject_moves_apply.py")
check("the guard runs in the plan, in its check and in the apply", source.count(" + splits(p, ") == 2 and source.count(": M.splits(p, ") == 1)

check("two cards that read alike get no answer", M.answer([("A", 1.0, 0.9, "x"), ("B", 1.0, 0.8, "y")]) is None
      and M.answer([("A", 1.0, 0.9, "x"), ("B", 0.5, 0.3, "y")]) == "A" and M.answer([("A", 0.4, 0.95, "x")]) is None)
m = M.Matcher({"DRAF M1901": ["B1"]}, dict(said, B1=("Solid Modeling", "Alpha")), texts)
check("a course of the same college is no proof", M.near(m, "A1", ["DRAF M1901"]) == [])

print("%d checks, %d failed" % (N[0], len(FAILS)))
sys.exit(1 if FAILS else 0)
