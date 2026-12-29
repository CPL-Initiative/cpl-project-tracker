#!/usr/bin/env python3
"""The approved moves off the cards that hold two different courses (S880, December 28, 2026; kb/_two_course_moves.py).

What this pins, each on made-up cards, so nothing here follows the live data:
  1. The list is copied, never typed: a number no answer names stays out, a course an answer keeps back stays out with its words,
     and a number or a course the list does not hold stops the run.
  2. A course stays, with its reason, when it carries a C-ID or a common course number, when a person placed it (a merge a person
     saved or checked, or "this course belongs here"), when it is not on the card the list names, when its control number names two
     courses, when the list names it for two homes, when its home is gone, and when its home needs a new id. None of them gets a row,
     and an earlier card that brings one of them is never sent away whole.
  3. A course the list names twice moves once.
  4. The rows: a whole earlier card by one row, a course by a row of its own, a new card that stands again first (so it is never
     sent under itself), an emptied card that folds, and never one a person saved something on. A standalone course and its second
     listing share one card, and an earlier card whose other courses leave in the same plan can stand again.
  5. Ids follow a re-mint through kb/alias_chain.py, once.
  6. The committed files agree with each other, and each break of them is caught.

The SQL itself is run in tests/two_course_moves_sql_proof.py. Run from the repo root: python3 tests/two_course_moves_test.py
"""
import copy
import hashlib
import json
import os
import sys
import tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path[:0] = [os.path.join(ROOT, "kb"), os.path.join(ROOT, "scripts")]
import _two_course_moves as M  # noqa: E402
import alias_chain  # noqa: E402
import supabase_sql_guard  # noqa: E402

N, FAILS = [0], []
BOT, WHO = "automerge-v1@bot", "a curator"


def check(name, ok, detail=""):
    N[0] += 1
    print(("PASS " if ok else "FAIL ") + name + ("" if ok else "  " + repr(detail)[:500]))
    if not ok:
        FAILS.append(name)


def stops(call):
    try:
        call()
    except SystemExit as e:
        return str(e)
    return ""


# ---- made-up cards ---------------------------------------------------------------------------------------------------
def merged(into, by=BOT, **more):
    return dict({"merge_into": into, "reviewed_by": by, "reviewed_at": "2026-06-12T22:47:01+00:00"}, **more)


OWN = {"BOAT M1001": ["A1", "A2"], "BOAT M1002": ["B1", "B2", "B3"], "BOAT M1003": ["C1", "C2"], "SAIL M1001": ["S1"],
       "BOAT M10AA": ["X1"], "BOAT M10AB": ["X2"], "BOAT M10AC": ["X3", "X4"], "SAIL M10AA": ["N1", "N2"], "KNOT M10AA": ["K1"]}
TITLES = {"BOAT M1001": "Boat Building", "BOAT M1002": "Boat Repair", "BOAT M1003": "Ropes", "SAIL M1001": "Sailing",
          "BOAT M10AA": "Repairing Boats", "BOAT M10AB": "Fixing Boats", "BOAT M10AC": "Boat Building and Repair",
          "SAIL M10AA": "Night Sailing", "KNOT M10AA": "Sailing at Night", "BOAT 101": "Boat Repair", "SAIL C1000": "Sailing"}
SAVED = {"BOAT M10AA": merged("BOAT M1001"), "BOAT M10AB": merged("BOAT M1001"), "BOAT M10AC": merged("BOAT M1001"),
         "SAIL M10AA": merged("BOAT M1001")}


def source(own=None, saved=None, official=None, shared=(), credit=None):
    own = own or OWN
    single = {k: {"control_number": v[0]} for k, v in own.items() if len(v) == 1}
    many = {k: [{"control_number": c} for c in v] for k, v in own.items() if len(v) > 1}
    return {"cards": M.Cards(many, single, copy.deepcopy(SAVED if saved is None else saved), TITLES), "synced_at": "today",
            "read_at": None, "official": official or {}, "shared": set(shared), "credit": credit or {}}


def ask(n, courses, home, card="BOAT M1001", **more):
    home = {"kind": "existing card", "id": home, "title": TITLES.get(home)} if isinstance(home, str) else home
    return dict({"number": n, "card": card, "card_title": TITLES.get(card), "home": home,
                 "courses": [{"control_number": c, "college": "Alder College", "course": "BOAT " + c, "title": "t"} for c in courses]}, **more)


def new(title, **more):
    return dict({"kind": "a card of its own", "title": title}, **more)


def planned(*numbers, **src):
    return M.plan({"numbers": list(numbers), "kept_back": []}, source(**src))


def rows(p):
    return {(r["kind"], r["course_id"]): r["after"] for r in p["rows"]}


def reason(p, cn):
    return " ".join(c["reason"] for c in p["left_out"] if c["control_number"] == cn)


# ---- 1. the approved part of the list --------------------------------------------------------------------------------
LIST = [dict(ask(n, ["L%d" % n, "M%d" % n], "BOAT M1002"), confidence=90) for n in (1, 2, 3, 9)]
LIST[1]["courses"][1].update(college="Birch College", course="BOAT 7")
ANSWERS = {"answers": [{"batch": 1, "from": 1, "to": 2, "words": "y all", "typed": "2026-12-28T21:55Z", "with": {"1": ["L1"]},
                        "without": {"2": ["Birch BOAT 7 (it stays)"]}},
                       {"batch": 2, "from": 9, "to": 9, "words": "Move 9", "typed": "2026-12-28T22:14Z"}]}
got = M.approve(ANSWERS, LIST)
check("(1) a number no answer names is not here", [r["number"] for r in got["numbers"]] == [1, 2, 9], got["numbers"])
check("(1) a course the answer keeps back stays out, with the answer's words",
      [c["control_number"] for c in got["numbers"][1]["courses"]] == ["L2"]
      and got["kept_back"] == [{"number": 2, "card": "BOAT M1001", "words": "Birch BOAT 7 (it stays)", "still_on_the_list": ["M2"]}], got)
gone = copy.deepcopy(LIST)
del gone[1]["courses"][1]
check("(1) it is still named when the list has dropped it already",
      [k["words"] for k in M.approve(ANSWERS, gone)["kept_back"]] == ["Birch BOAT 7 (it stays)"])
more = copy.deepcopy(ANSWERS)
more["answers"][1]["also"] = [3]
check("(1) a number an answer adds by itself is read", [r["number"] for r in M.approve(more, LIST)["numbers"]] == [1, 2, 3, 9])
check("(1) a number an earlier file holds is not taken again",
      [r["number"] for r in M.approve(ANSWERS, LIST, {1: "2026-12-28", 2: "2026-12-28"})["numbers"]] == [9])
more["answers"][1]["also"] = [77]
check("(1) a number the list does not hold stops the run", "77" in stops(lambda: M.approve(more, LIST)))
more = copy.deepcopy(ANSWERS)
more["answers"][0]["with"]["1"] = ["ZZ"]
check("(1) a course an answer asks for and the list does not hold stops the run", "ZZ" in stops(lambda: M.approve(more, LIST)))

# ---- 2. what stays ---------------------------------------------------------------------------------------------------
p = planned(ask(1, ["X1", "X3", "X4"], "BOAT M1002"))
check("(2) with nothing in the way every course moves, by one row for each earlier card",
      rows(p) == {("repoint", "BOAT M10AA"): "BOAT M1002", ("repoint", "BOAT M10AC"): "BOAT M1002"} and not p["left_out"] and not p["wrong"], p)

p = planned(ask(1, ["X1", "X3", "X4"], "BOAT M1002"), official={"X3": "BOAT 101, in C-ID's own list"})
check("(2) a course that carries a C-ID stays, and the reason names the C-ID", "BOAT 101" in reason(p, "X3") and "never moves" in reason(p, "X3"), p)
check("(2) the earlier card that brings it stays with it, and the other course goes by itself",
      rows(p) == {("repoint", "BOAT M10AA"): "BOAT M1002", ("course", "CN:X4"): "BOAT M1002"} and not p["wrong"], p["rows"])

FILES = {"kb/cid_articulation_joins.json": {"joins": [{"control_number": "j1 ", "cid": "BOAT 101"}]},
         "kb/reference/cid_articulations.json": {"articulations": [{"college": "Alder College", "subject": "boat", "number": "07", "cid": "BOAT 102"}]}}
STATE = {"colleges": ["Alder College"], "rows": [[0, "P1", "BOAT", "7", "t", 3, "C", "", "", ""], [0, "P2", "BOAT", "8", "t", 3, "C", "", "BOAT 103", ""],
                                                 [0, "P3", "BOAT", "9", "t", 3, "C", "", "", "BOAT C1000"], [0, "P4", "BOAT", "10", "t", 3, "C", "", "", ""]]}
reads, M.read = M.read, lambda rel: "window.X = %s;" % json.dumps(STATE) if rel.endswith(".js") else json.dumps(FILES[rel])
official = M.carries_an_official_number()
M.read = reads
check("(2) a C-ID is read from the state list, from C-ID's own list by course, and from the courses joined to it",
      sorted(official) == ["J1", "P1", "P2", "P3"] and "BOAT 102" in official["P1"] and "BOAT C1000" in official["P3"], official)

for name, saved, words in (
        ("a person's own Move of the course", {"CN:X1": merged("BOAT M1001", WHO)}, "a person saved CN:X1 into BOAT M1001"),
        ("a person's merge of the earlier card", {"BOAT M10AA": merged("BOAT M1001", WHO)}, "a person saved BOAT M10AA"),
        ("a merge a person checked", {"BOAT M10AA": merged("BOAT M1001", validated_by=WHO)}, "a person saved BOAT M10AA"),
        ("a person's word that it belongs there", {"CN:X1": {"mid_member_confirm": "BOAT M1001"}}, "a person said this course belongs on BOAT M1001")):
    p = planned(ask(1, ["X1"], "BOAT M1002"), saved=dict(SAVED, **saved))
    check("(2) %s is listed, never written over" % name, words in reason(p, "X1") and not p["rows"], p)
p = planned(ask(1, ["X1"], "BOAT M1002"), saved=dict(SAVED, **{"CN:X1": {"mid_member_confirm": "BOAT M1002"}}))
check("(2) a person's word for the approved home itself holds nothing back", len(p["courses"]) == 1, p)
lived = M.lay({"rows": [["CN:X1", "mid_member_confirm", "BOAT M1001", "person", "2026-12-28", False],
                        ["BOAT M10AB", "merge_into", "BOAT M1001", BOT, "2026-06-12", True]]}, copy.deepcopy(SAVED))
p = planned(ask(1, ["X1", "X2"], "BOAT M1002"), saved=lived)
check("(2) the live read brings the saves the overlay leaves out", not p["courses"] and len(p["left_out"]) == 2, p)

held = planned(ask(1, ["X1", "ZZ"], "BOAT M1002"))
check("(2) it asks for a person's word on every approved course, one that stays included, whatever card it names",
      M.asked(held) == ("BOAT M1001", "CN:", "X1,ZZ") and "mid_member_confirm" in M.select(held, "2026-12-28"), M.asked(held))
check("(2) the repo's own guard on live queries reads it as a read", supabase_sql_guard.decide(M.select(held, "2026-12-28"))[0] == "allow",
      supabase_sql_guard.decide(M.select(held, "2026-12-28")))
cards = source(saved=dict(SAVED, **{"BOAT M10AB": merged("BOAT M1003")}))["cards"]
seen = [M.unexplained({"merges_into": {"BOAT M1001": n, "BOAT M1003": 1}}, cards) for n in (3, 2, 0, 4)]
check("(2) a merge row the live table lost, or has besides, shows by its card; one this read moved to another card does not",
      seen == [{}, {"BOAT M1001": -1}, {"BOAT M1001": -3}, {"BOAT M1001": 1}], seen)

told = {"read_at": "now", "courses_asked": hashlib.md5(b"X1,ZZ").hexdigest(), "merges_into": {"BOAT M1001": 3}, "rows": []}
with tempfile.TemporaryDirectory() as td:
    def saved_as(value):
        with open(os.path.join(td, "live.json"), "w", encoding="utf-8") as f:
            json.dump(value, f)
        return f.name

    same = [M.answer(saved_as(v), held) for v in (told, [{"jsonb_build_object": told}], [{"jsonb_build_object": json.dumps(told)}])]
    check("(2) its answer reads the same bare or as a client returns it", same == [told] * 3, same)
    for name, value, words in (("anything else", {"error": "x", "hint": "y"}, "does not hold what --select returns"),
                               ("an answer that leaves a card out", dict(told, merges_into={"BOAT M1101": 3}), "says nothing of BOAT M1001"),
                               ("an answer about other courses", dict(told, courses_asked=hashlib.md5(b"X1,ZY").hexdigest()), "asked about other courses")):
        check("(2) %s stops the run" % name, words in stops(lambda: M.answer(saved_as(value), held)), stops(lambda: M.answer(saved_as(value), held)))

p = planned(ask(1, ["B1", "ZZ"], "BOAT M1003"))
check("(2) a course that is not on the card the list names stays, and the reason says where it is",
      "not on BOAT M1001 today: it is on BOAT M1002" in reason(p, "B1") and "no record" in reason(p, "ZZ") and not p["rows"], p)
p = planned(ask(1, ["X1"], "BOAT M1002"), shared=["X1"])
check("(2) a control number that names two courses moves neither", "more than one course" in reason(p, "X1") and not p["rows"], p)
p = planned(ask(1, ["X1", "X2"], "BOAT M1002"), ask(2, ["X1"], "BOAT M1003"))
check("(2) a course approved for two homes goes to neither",
      "two homes: numbers 1 and 2" in reason(p, "X1") and rows(p) == {("repoint", "BOAT M10AB"): "BOAT M1002"}, p)
p = planned(ask(1, ["X1"], "BOAT M1002"), saved=dict(SAVED, **{"BOAT M1002": merged("BOAT M1003")}))
check("(2) a home merged away since the list takes nothing", "merged into BOAT M1003" in reason(p, "X1") and not p["rows"], p)
p = planned(ask(1, ["X1"], "BOAT M9999"), ask(2, ["X2"], "BOAT M1001"))
check("(2) neither does an id that is no card, nor the card it is on", "not a card today" in reason(p, "X1") and "the card it is on" in reason(p, "X2"), p)
p = planned(ask(1, ["A1"], new("Hull Design")))
check("(2) a home that needs a new id waits for the re-mint playbook", reason(p, "A1") == M.MINT and not p["rows"] and not p["new_cards"], p)

# ---- 3. once ---------------------------------------------------------------------------------------------------------
p = planned(ask(1, ["X1", "X1"], "BOAT M1002"), ask(2, ["X1"], "BOAT M1002"))
check("(3) a course the list names twice moves once", len(p["courses"]) == 1 and len(p["rows"]) == 1 and len(p["left_out"]) == 2, p)

# ---- 4. the rows -----------------------------------------------------------------------------------------------------
p = planned(ask(1, ["X3"], "BOAT M1002"))
check("(4) part of an earlier card goes by the course's own row, and the rest stays",
      rows(p) == {("course", "CN:X3"): "BOAT M1002"} and not p["wrong"], p)
p = planned(ask(1, ["X1", "X2", "X3", "X4"], "BOAT M1002"), saved=dict(SAVED, **{"BOAT M10AA": merged("BOAT M10AC"), "BOAT M10AB": merged("BOAT M10AA")}))
check("(4) a stack of earlier cards goes by the one nearest the card", rows(p) == {("repoint", "BOAT M10AC"): "BOAT M1002"} and not p["wrong"], p)
p = planned(ask(1, ["X1"], "BOAT M1002"), saved=dict(SAVED, **{"CN:X1": merged("BOAT M1001")}))
check("(4) a course an earlier pass moved goes by that same row", rows(p) == {("repoint", "CN:X1"): "BOAT M1002"} and not p["wrong"], p)

p = planned(ask(1, ["N1", "N2"], new("Night Sailing")))
check("(4) an approved new card that exists stands again, by the removal of its merge",
      rows(p) == {("release", "SAIL M10AA"): None} and p["new_cards"][0]["id"] == "SAIL M10AA" and not p["wrong"], p)
under = dict(SAVED, **{"SAIL M10AA": merged("BOAT M10AC")})
p = planned(ask(1, ["N1", "N2", "X3", "X4"], new("Night Sailing")), saved=under)
check("(4) a new card that sits beneath a card sent to it stands again first: no circle",
      rows(p) == {("release", "SAIL M10AA"): None, ("repoint", "BOAT M10AC"): "SAIL M10AA"} and not p["wrong"], p)
beside = {"card": "KNOT M10AA", "control_number": "K1", "college": "Birch College", "course": "KNOT 1", "title": "Sailing at Night"}
p = planned(ask(1, ["N1", "N2", "A1"], dict(new("Sailing by Night", common_subject="SAIL Sailing"), kind=M.NEW[1], shared_with=beside)))
check("(4) the one-college card an approved new card is shared with joins it, and the approved title is saved",
      rows(p) == {("release", "SAIL M10AA"): None, ("course", "CN:A1"): "SAIL M10AA", ("join", "KNOT M10AA"): "SAIL M10AA",
                  ("title", "SAIL M10AA"): "Sailing by Night"} and not p["wrong"], p)
p = planned(ask(1, ["N1", "N2"], new("Night Sailing")), ask(2, ["B1"], new("night sailing"), card="BOAT M1002"))
check("(4) a later number with the same new title joins the same card",
      len(p["new_cards"]) == 1 and rows(p)[("course", "CN:B1")] == "SAIL M10AA" and not p["wrong"], p)
p = M.plan({"numbers": [ask(2, ["B1"], new("Night Sailing"), card="BOAT M1002")]}, source(saved={}), made={"Night Sailing": "SAIL M10AA"})
check("(4) and so does one approved after the first file", rows(p) == {("course", "CN:B1"): "SAIL M10AA"} and not p["wrong"], p)

def alone(title):
    return {"kind": "standalone course", "title": title}


p = planned(ask(1, ["X1", "X2"], alone("Fixing Boats")))
check("(4) a standalone course and its second listing stand on one card, the one that reads like it",
      rows(p) == {("release", "BOAT M10AB"): None, ("repoint", "BOAT M10AA"): "BOAT M10AB"} and len(p["new_cards"]) == 1 and not p["wrong"], p)
for one, two in ((alone, alone), (alone, new), (new, alone)):
    p = planned(ask(1, ["X1"], one("Fixing Boats")), ask(2, ["X2"], two("Fixing Boats")))
    check("(4) a standalone course never shares a card by its title (%s, %s)" % (one.__name__, two.__name__),
          len(p["new_cards"]) == 2 and not p["wrong"], p["new_cards"])
part = ask(1, ["X3"], alone("Boat Building and Repair"))
p = planned(part, ask(2, ["X4"], "BOAT M1002"))
check("(4) an earlier card stands again for one course while its other one leaves by a row of its own, in the same plan",
      rows(p) == {("release", "BOAT M10AC"): None, ("course", "CN:X4"): "BOAT M1002"} and not p["wrong"], p)
check("(4) while the other one stays, that card cannot: the course needs a new id", reason(planned(part), "X3") == M.MINT, planned(part))
p = planned(part, ask(2, ["X4"], "BOAT M9999"))
check("(4) nor when the other one's home is gone", reason(p, "X3") == M.MINT and "not a card today" in reason(p, "X4") and not p["rows"], p)

each = ask(1, ["X1", "X2"], {"kind": M.EACH, "title": "Two of them"})
p = planned(each)
check("(4) standalone courses, one card each, stand again on their own, under their own titles",
      rows(p) == {("release", "BOAT M10AA"): None, ("release", "BOAT M10AB"): None} and len(p["new_cards"]) == 2 and not p["wrong"], p)
p = planned(ask(1, ["X1", "X2"], dict(each["home"], titles_by_course={"X1": "Mending Boats"})))
check("(4) and a title only where the list gives it to the course",
      {k: v for k, v in rows(p).items() if k[0] == "title"} == {("title", "BOAT M10AA"): "Mending Boats"} and "does not say" in p["new_cards"][1]["how"], p)
p = planned(ask(1, ["X3"], {"kind": M.EACH, "title": "One of them"}))
check("(4) an earlier card that holds a second course is not a card of its own for one", reason(p, "X3") == M.MINT and not p["rows"], p)
p = planned(each, saved={"CN:X1": merged("BOAT M1001"), "CN:X2": merged("BOAT M1001"), "BOAT M10AB": merged("BOAT M1003")})
check("(4) one that a row of its own took away is back on its card when that row goes, and its card stands again where it was folded",
      rows(p) == {("return", "CN:X1"): None, ("return", "CN:X2"): None, ("release", "BOAT M10AB"): None} and not p["wrong"], p)
doc = {"answers": [{"batch": 1, "from": 1, "to": 1, "words": "y", "typed": "2026-12-28T21:55Z"}], "numbers": [each], "kept_back": []}
sql, back, receipt = M.migration(p, doc, "2026-12-28")
said = [json.dumps(json.loads(M.migration(p, doc, d)[2])["goes_stale"]) for d in ("2026-12-28", "2026-12-29")]
check("(4) a receipt from December 29 on also names the drafted descriptions; the applied one of December 28 stays as it was written",
      ["draft_descriptions.py stale" in x for x in said] == [False, True], said)
check("(4) and the files written from it agree", M.problems(doc, p, sql, back, json.loads(receipt)) == [], M.problems(doc, p, sql, back, json.loads(receipt)))

own = ask(1, ["C1", "C2"], "BOAT M1002", card="BOAT M1003")
check("(4) a card every course leaves folds into the home its own go to, by one row",
      rows(planned(own)) == {("fold", "BOAT M1003"): "BOAT M1002"} and not planned(own)["wrong"], planned(own))
p = planned(own, saved=dict(SAVED, **{"BOAT M1003": {"discipline": "Boats", "reviewed_by": WHO, "reviewed_at": "2026-12-01"}}))
check("(4) one a person saved something on never folds: its courses go by themselves",
      sorted(rows(p)) == [("course", "CN:C1"), ("course", "CN:C2")] and [c["card"] for c in p["cards_left_empty"]] == ["BOAT M1003"], p)
p = planned(own, ask(2, ["B1"], "BOAT M1003", card="BOAT M1002"))
check("(4) nor does one that takes a course in this same plan", ("fold", "BOAT M1003") not in rows(p) and not p["wrong"], p)

p = planned(ask(1, ["X1"], "BOAT M1002"), saved=dict(SAVED, **{"UC:1": {"merge_dismissed": "BOAT M1002|BOAT M10AA"}}))
check("(4) a pair a person keeps apart is named, so the plan is not written", len(p["wrong"]) == 1 and "kept apart" in p["wrong"][0], p["wrong"])
p = planned(ask(1, ["N1", "N2"], new("Sailing by Night")), saved=dict(SAVED, **{"SAIL M10AA": dict(SAVED["SAIL M10AA"], unified_title="Night Sailing",
                                                                                               _by={"unified_title": (WHO, "2026-12-01")})}))
check("(4) so is a title a person saved on an approved new card", [w for w in p["wrong"] if "a person saved the unified_title of SAIL M10AA" in w] == p["wrong"] != [], p["wrong"])
src = source()
broken = M.plan({"numbers": [ask(1, ["X1"], "BOAT M1002")]}, src)
broken["rows"][0]["course_id"] = "BOAT M10AB"
check("(4) a row that takes a course nobody approved is named, and so is the approved one it leaves",
      [w.split(" ")[0] for w in M.finish(broken, src, {"numbers": []})["wrong"]] == ["X2", "X1"], broken["wrong"])

# ---- 5. a re-mint between the list and the plan ----------------------------------------------------------------------
last = alias_chain.load_maps(alias_chain.ALIAS_MAPS[-1:])[0]
moved = {k: alias_chain.resolve_id(k, [last]) for k in sorted(last)}
old = next((k for k, v in moved.items() if v in moved and v != k), next(k for k, v in moved.items() if v != k))      # one whose new id was another's
at = [M.today({"_rekeyed_through": era, "numbers": [ask(1, [], old, card=old)]})["numbers"][0] for era in alias_chain.ALIAS_MAPS[-2:]]
check("(5) an id copied before the newest re-mint follows it once, and one copied after it does not move",
      [(r["card"], r["home"]["id"]) for r in at] == [(moved[old], moved[old]), (old, old)], (old, moved[old], at))

# ---- 6. the committed files ------------------------------------------------------------------------------------------
check("(6) at least one plan is on file", bool(M.days()))
for day in M.days():
    approved, plan, sql, back, receipt, dry = M.on_file(day)
    check("(6) %s: the plan, the SQL, its rollback, its receipt and the rehearsal of the pages agree" % day,
          M.problems(approved, plan, sql, back, receipt, dry) == [], M.problems(approved, plan, sql, back, receipt, dry)[:5])
    check("(6) %s: the pages were rehearsed, and read as planned" % day, dry and dry["as_planned"], dry)
    c, r = plan["courses"][0], next(r for r in plan["rows"] if r["before"])

    def broke(name, words, change, texts=(sql, back)):
        a, q, b = copy.deepcopy(approved), copy.deepcopy(plan), copy.deepcopy(receipt)
        change(a, q, b)
        found = M.problems(a, q, texts[0], texts[1], b, dry)
        check("(6) %s: caught when %s" % (day, name), any(words in x for x in found), found[:3])
    broke("a course is moved twice", "is moved twice", lambda a, q, b: q["courses"].append(dict(c)))
    broke("a course nobody approved moves", "no answer approves it", lambda a, q, b: a["numbers"][0]["courses"].clear())
    broke("an approved course is dropped", "neither moves nor has a reason", lambda a, q, b: q["courses"].remove(c))
    broke("a row that carries a course is dropped", "no row takes it",
          lambda a, q, b: q["rows"].remove(next(x for x in q["rows"] if x["course_id"] == c["row"] and x["field"] == "merge_into")))
    broke("a row a person saved would change", "saved by a person",
          lambda a, q, b: next(x for x in q["rows"] if x["before"])["before"].update(saved_by=WHO))
    broke("a C-ID would be merged away", "is a C-ID", lambda a, q, b: q["rows"][0].update(course_id="BOAT 101"))
    broke("the SQL is edited by hand", "the migration is not the one", lambda a, q, b: None, (sql.replace(r["after"] or "@bot", "BOAT M1001", 1), back))
    broke("the rollback forgets who saved a row", "the rollback is not the one", lambda a, q, b: None, (sql, back.replace(r["before"]["saved_by"], "x@bot", 1)))
    broke("the receipt loses a before value", "the receipt is not the one", lambda a, q, b: b["before_and_after"].pop())
    broke("the pages were rehearsed with other rows", "rehearsed with other rows", lambda a, q, b: b.update(rows_md5="x"))

print("\n%d checks, %d failed" % (N[0], len(FAILS)))
sys.exit(1 if FAILS else 0)
