#!/usr/bin/env python3
"""A common course (M-ID) carries the title most of its courses use (S880, 2026-12-28; kb/common_title.py).

The merges of June 2026 named each card with its LONGEST member title, so EMST M1058 read "Emergency Medical Technician
(Santa Clara County EMS Approved)" while 53 of its 58 courses say "Emergency Medical Technician".

What this pins:
  1. The merge planner (kb/_auto_merge_worklist.py), run end to end on a made-up group, writes the most common title. It
     goes red when the rule goes back to the longest one. It writes no title on a C-ID or a common course number, and
     leaves a saved one alone.
  2. The rule itself: what counts as the same title, how the winner is written, a tie to the shorter title.
  3. The judge: when a card on the page changes, when it stays, and when it waits, with the reason.
  4. The plan (kb/_mid_titles.py) never judges a title a person saved, a C-ID or a common course number, a locked card or a
     fire title, and holds a title another card of the subject has. Once Sam has answered, it carries only what he said yes
     to, word for word, and names a yes it no longer carries.
  5. The committed files of the first round agree: every row is an M-ID nobody saved, the migration would write only over
     the title it read on a row an automatic pass wrote, and its rollback undoes it row by row. Each of these is then
     broken on purpose, to see the check fail.

It reads no page data, which moves every day. The counts over the live cards are the plan's own
(kb/mid_titles_out/2026-12-28/plan.json).

Run from the repo root: python3 tests/mid_titles_test.py
"""
import copy
import glob
import json
import os
import re
import shutil
import sys
import tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "kb"))
import _auto_merge_worklist as planner  # noqa: E402
import _mid_titles as mt  # noqa: E402
import common_title as ct  # noqa: E402

N, FAILS = [0], []


def check(name, ok, detail=""):
    N[0] += 1
    print(("PASS " if ok else "FAIL ") + name + ("" if ok else "  " + repr(detail)[:400]))
    if not ok:
        FAILS.append(name)


EMT, LONG = "Emergency Medical Technician", "Emergency Medical Technician (Santa Clara County EMS Approved)"

# ---- 1. the merge planner, end to end ----------------------------------------------------------------------------------


def planned_title(members, course_titles, saved=None):
    """The title row the planner writes for one group, or None. Everything it reads is made up; it writes to a scratch dir."""
    keep = planner.load_payload, planner.load_overlay, planner.load_course_titles, planner.SD
    tmp = tempfile.mkdtemp()
    planner.load_payload = lambda: {"generated_at": "a test", "groups": [{"members": members}]}
    planner.load_overlay = lambda: ({}, saved or {}, set())
    planner.load_course_titles = lambda: course_titles
    planner.SD = tmp
    out, sys.stdout = sys.stdout, open(os.devnull, "w", encoding="utf-8")
    try:
        planner.main()
        with open(glob.glob(tmp + "/automerge_out/*/plan.json")[0], encoding="utf-8") as f:
            group = json.load(f)["groups"][0]
    finally:
        sys.stdout.close()
        sys.stdout = out
        planner.load_payload, planner.load_overlay, planner.load_course_titles, planner.SD = keep
        shutil.rmtree(tmp)
    return next((w["value"] for w in group["writes"] if w["field"] == "unified_title"), None)


CARDS = [{"id": "EMST M1058", "k": "M-ID", "t": EMT}, {"id": "EMST M1059", "k": "M-ID", "t": LONG}]
COURSES = {"EMST M1058": [EMT] * 5, "EMST M1059": [LONG]}
check("(1) a merged card takes the title most of its courses use, not the longest", planned_title(CARDS, COURSES) == EMT,
      planned_title(CARDS, COURSES))
check("(1) one vote per college course: the big card outvotes the target",
      planned_title([dict(CARDS[0], t=LONG), dict(CARDS[1], t=EMT)], {"EMST M1058": [LONG], "EMST M1059": [EMT] * 5}) == EMT)
check("(1) a card missing from the course list votes with its own title",
      planned_title(CARDS + [{"id": "EMST M1060", "k": "M-ID", "t": EMT}], {"EMST M1059": [LONG]}) == EMT)
check("(1) a title already saved on the target stays", planned_title(CARDS, COURSES, saved={"EMST M1058": "My Title"}) is None)
for official, kind in (("ACCT 110", "C-ID"), ("ENGL C1000", "CCN-ID")):
    check("(1) a merge into %s writes no title" % official,
          planned_title([{"id": official, "k": kind, "t": "Its Official Title"}, CARDS[0]], COURSES) is None)

# ---- 2. the rule ---------------------------------------------------------------------------------------------------------
for a, b in (("COST ACCOUNTING", "Cost Accounting"), ("Values & Ethics", "Values and Ethics"), ("Physics II", "Physics 2"),
             ("Firefighter I Academy", "Firefighter 1 Academy"), ("Art: Drawing", "Art - Drawing"),
             ("Children’s Literature", "Childrens Literature"), ("Biology 1 - HONORS", "Biology 1 Honors")):
    check("(2) %r and %r are one title" % (a, b), ct.title_key(a) == ct.title_key(b), (ct.title_key(a), ct.title_key(b)))
for a, b in (("Physics 1", "Physics 2"), ("Biology", "Biology Honors"), ("Chemistry", "Chemistry Laboratory")):
    check("(2) %r and %r are two" % (a, b), ct.title_key(a) != ct.title_key(b) and ct.words(a) != ct.words(b))
check("(2) the same words: order, plurals, and a title's own initials",
      ct.words("Gas Tungsten Arc Welding (GTAW)") == ct.words("Gas Tungsten Arc Welding")
      and ct.words("Computer Applications, Introduction") == ct.words("Introduction to Computer Application"))
check("(2) from one language to another is not the way back", ct.words("ASL to English") != ct.words("English to ASL"))
check("(2) the winner is written in its best-cased form",
      ct.pick(["PLC PROGRAMMING", "PLC PROGRAMMING", "PLC Programming"]).title == "PLC Programming",
      ct.pick(["PLC PROGRAMMING", "PLC PROGRAMMING", "PLC Programming"]))
check("(2) numerals, never I, II, III", ct.pick(["American Sign Language III"] * 2).title == "American Sign Language 3")
check("(2) a tie goes to the shorter title", ct.pick(["Cost Accounting Principles", "Cost Accounting"]).title == "Cost Accounting")
check("(2) no course title, no pick", ct.pick(["", None]) is None)
check("(2) an M-ID and its Honors twin are; a C-ID and a common course number are not",
      [ct.is_m_id(i) for i in ("EMST M1058", "MATH M1036H", "ACCT 110", "ENGL C1000", "ENGL C1000H", None)]
      == [True, True, False, False, False, False])

# ---- 3. the judge --------------------------------------------------------------------------------------------------------


def judge(present, *groups, **kw):
    """`groups` are (title, number of courses), each course at its own college."""
    courses = [("college %d of %s" % (n, t), t) for t, many in groups for n in range(many)]
    return ct.judge(present, courses, [kw.get("text", "")] * len(courses), kw.get("on_file", ""))


for name, got, want in (
    ("a word one course of six uses goes", judge(LONG, (EMT, 5), (LONG, 1)), ("change", "most_common_title")),
    ("the most common title stays", judge(EMT, (EMT, 5), (LONG, 1)), ("keep", "already_the_most_common")),
    ("a tie changes nothing", judge("Cost Accounting", ("Cost Accounting", 2), ("Costs", 2)), ("keep", "as_common_as_any_other")),
    ("other order, same words", judge("Accounting, Cost", ("Cost Accounting", 6)), ("keep", "same_words")),
    ("a course's own initials", judge("Certified Nursing Assistant (CNA)", ("Certified Nursing Assistant", 6)),
     ("keep", "same_words")),
    ("two courses against one is no lead", judge(LONG, (EMT, 2), (LONG, 1)), ("hold", "less_than_two_courses_ahead")),
    ("many wordings, none clearly ahead", judge("Civics", ("ESL Citizenship", 6), ("Citizenship", 4), ("Civics", 3), ("ESL", 3)),
     ("hold", "confidence_below_70")),
    ("a word a third of the courses use", judge("Values, Ethics, and Change", ("Values and Ethics", 8), ("Ethics and Change", 4)),
     ("hold", "drops_a_word_many_use")),
    ("a word a third say in several spellings", judge("Intercollegiate Wrestling - Men", ("Intercollegiate Wrestling", 8),
                                                      ("Wrestling (M)", 2), ("Men's Wrestling", 3)), ("hold", "drops_a_word_many_use")),
    ("an externship in other words", judge("Phlebotomy Technician Practical Experience", ("Phlebotomy Technician", 5),
                                           ("Phlebotomy Externship", 2), ("Phlebotomy Technician Externship", 2)),
     ("hold", "drops_a_word_many_use")),
    ("men and women is everyone", judge("Intercollegiate Track and Field (W)", ("Intercollegiate Track and Field", 9),
                                        ("Intercollegiate Track and Field (Men and Women)", 5)), ("change", "most_common_title")),
    ("a word of the catalog's own title", judge("Sectional Anatomy and Pathology", ("Sectional Anatomy", 8),
                                                ("Cross-Sectional Anatomy", 4), on_file="Cross-Sectional Anatomy"),
     ("hold", "drops_a_word_many_use")),
    ("a level the titles support", judge("Intermediate Beach Volleyball Team", ("Beach Volleyball", 12), ("Beach Volleyball 2", 6)),
     ("hold", "level_word_supported")),
    ("a level the catalog texts support", judge("Advanced Improvisation", ("Improvisation", 6), text="An advanced course."),
     ("hold", "level_word_supported")),
    ("honors the catalog texts support", judge("Biology Honors", ("Biology", 6), text="Honors section."),
     ("hold", "level_word_supported")),
    ("a level nothing supports", judge("Advanced Improvisation", ("Improvisation", 6)), ("change", "most_common_title")),
    ("an adapted class keeps the word", judge("Beginning Adapted Badminton", ("Beginning Badminton", 6),
                                              ("Beginning Adapted Badminton", 1)), ("keep", "adaptive_stays")),
    ("a new title fewer than half of the courses use", judge(LONG, (EMT, 9), *[("Rescue " + w, 1) for w in "ABCDEFGHIJK"],
                                                             (LONG, 1)), ("hold", "fewer_than_half_use_it")),
):
    check("(3) %s: %s, %s" % ((name,) + want), (got["decision"], got["reason"]) == want, got)
football = ("Women's Flag Football", 5), ("Flag Football - Women", 5)
check("(3) a tie for first keeps the title the catalog holds, else the shorter",
      [judge("Sports: Flag Football (Women)", *football, on_file=t)["to"] for t in ("Women's Flag Football", "")]
      == ["Women's Flag Football", "Flag Football - Women"], judge("Sports: Flag Football (Women)", *football))
one_college = ct.judge(LONG, [("A", EMT)] * 9 + [("B", LONG)])
check("(3) nine sections at one college do not outvote another college", one_college["decision"] == "hold", one_college)
check("(3) the confidence runs from 0 to 100 and grows with the lead",
      0 < judge(LONG, (EMT, 3), (LONG, 2))["confidence"] < judge(LONG, (EMT, 5), (LONG, 2))["confidence"]
      < judge(LONG, (EMT, 50), (LONG, 2))["confidence"] <= 100)
check("(3) the held level names the title that keeps it",
      judge("Intermediate Soccer Beach Volleyball", ("Beach Volleyball", 12), ("Intermediate Beach Volleyball", 6))
      .get("title_with_that_level") == {"title": "Intermediate Beach Volleyball", "courses": 6})

# ---- 4. the plan over made-up cards ----------------------------------------------------------------------------------------
MODAL = "local catalog (representative/modal)"


def state(cards, settled=(), **catalog_source):
    """Cards that all read LONG while 9 of their 10 courses say EMT, unless a title is given: {id: title or None}."""
    return {"rows": {i: {"id": i, "title": t or LONG, "disc": i.split()[0]} for i, t in cards.items()},
            "members": {i: [{"c": n, "t": EMT if n else LONG} for n in range(10)] for i in cards},
            "live": {i: LONG for i in cards}, "settled": {i: "person" for i in settled},
            "catalog": {i: {"common_title": EMT, "common_title_source": catalog_source.get("source", MODAL)} for i in cards}}


def ids(p, part):
    return [r["id"] for r in p[part]]


p = mt.plan(state({"EMST M1058": None}), {})
check("(4) the card changes, in the table alone where the catalog reads the title already",
      [(c["id"], c["before"], c["after"], c["stores"]) for c in p["changes"]] == [("EMST M1058", LONG, EMT, ["live"])], p)
p = mt.plan(state({"EMST M1058": None}, settled=["EMST M1058"]), {})
check("(4) a title a person saved is never changed, nor held", not p["changes"] and not p["holds"], p)
for i in ("ACCT 110", "ENGL C1000"):
    p = mt.plan(state({i: None}), {})
    check("(4) %s keeps its official title" % i, not p["changes"] and not p["holds"], p)
s = state({"EMST M1058": None})
s["rows"]["EMST M1058"]["locked"] = True
check("(4) a locked card keeps its name", not mt.plan(s, {})["changes"])
check("(4) a card a reviewed split named keeps its name",
      not mt.plan(state({"EMST M1058": None}, source="approved split of ARCH M1107 (2026-12-17)"), {})["changes"])
p = mt.plan(state({"EMST M1058": None, "EMST M1059": EMT}), {})
check("(4) a title another card of the subject has is held, and the pair is named",
      not p["changes"] and [(h["id"], h["reason"], h["pairs"][0]["id"]) for h in p["holds"]]
      == [("EMST M1058", "title_on_another_card", "EMST M1059")], p)
p = mt.plan(state({"EMST M1058": None, "EMST M1059": None}), {})
check("(4) two cards that would both take one title are both held", ids(p, "holds") == ["EMST M1058", "EMST M1059"]
      and not p["changes"], p)
check("(4) the same title in another subject holds nothing",
      ids(mt.plan(state({"EMST M1058": None, "FIRE M1001": EMT}), {}), "changes") == ["EMST M1058"])

links = {"official_targets": {"C-ID:ACCT 120": {"colleges": ["Some College"]}}}
answer = [mt.link_answers(t, links, {}, {"C-ID:ACCT 120": "Managerial Accounting"})[("C-ID:ACCT 120", "Some College")]
          for t in ("Managerial Accounting 2", "Cost Control")]
check("(4) the link to an official course is asked again under the new title", answer == [True, False], answer)

three = {"EMST M1058": None, "HLTH M1001": None, "NRSR M1002": None}
p = mt.plan(state(three), {})
check("(4) with no answers file every change is a proposal", len(p["changes"]) == 3, p["counts"])
p = mt.plan(dict(state(three), answers=({"EMST M1058": EMT, "NRSR M1002": "Another Title"}, {"HLTH M1001": "he keeps it"})), {})
check("(4) only a title Sam said yes to changes", ids(p, "changes") == ["EMST M1058"], p["changes"])
check("(4) a title he keeps, and one with no yes to these words, wait with the reason",
      {h["id"]: h["reason"] for h in p["holds"]} == {"HLTH M1001": "sam_keeps_this_title", "NRSR M1002": "no_yes_to_this_title"})
check("(4) a yes the plan does not carry is named with its reason",
      p["counts"]["yes_not_carried"] == {"NRSR M1002": "no_yes_to_this_title"} and p["counts"]["yes_from_sam"] == 2, p["counts"])
p = mt.plan(dict(state(three, settled=["EMST M1058"]), answers=({"EMST M1058": EMT}, {})), {})
check("(4) a yes on a card a person saved since is named too", p["counts"]["yes_not_carried"] == {"EMST M1058": "not judged"})
p = mt.plan(dict(state({"EMST M1058": None, "EMST M1059": None}), answers=({"EMST M1058": EMT}, {"EMST M1059": "he keeps it"})), {})
check("(4) a card that stays is no twin of the one that moves", ids(p, "changes") == ["EMST M1058"], p["holds"])
p = mt.plan(state({"FIRE M1001": None}), {})
check("(4) a fire title is never judged (Sam, December 28, 2026)", not p["changes"] and not p["holds"] and not p["counts"]["judged"])
try:
    mt.answers(json.dumps({"approved": [{"id": "A M1", "after": "x"}], "kept_as_they_are": [{"id": "A M1", "why": "y"}]}))
    check("(4) yes and no to one card is refused", False)
except SystemExit as e:
    check("(4) yes and no to one card is refused", "A M1" in str(e))

# ---- 5. the committed files of the first round -----------------------------------------------------------------------------
PLAN, SETTLED = json.loads(mt.read(mt.PLAN)), json.loads(mt.read(mt.SETTLED))["settled"]
SQL, BACK = mt.read(mt.STEM + ".sql"), mt.read(mt.STEM + "_rollback.sql")
RECEIPT = json.loads(mt.read(mt.STEM + "_receipt.json"))
SAID = mt.answers(mt.read(mt.ANSWERS))
check("(5) the plan, the migration, its rollback and its receipt agree, and touch no official or saved title",
      mt.problems(PLAN, SETTLED, SQL, BACK, RECEIPT, SAID) == [], mt.problems(PLAN, SETTLED, SQL, BACK, RECEIPT, SAID)[:5])
check("(5) the titles that change are the titles Sam said yes to, card for card and word for word",
      {c["id"]: c["after"] for c in PLAN["changes"]} == SAID[0] and not set(SAID[1]) & {c["id"] for c in PLAN["changes"]})
check("(5) none of them is a fire title", not [c["id"] for c in PLAN["changes"] if c["id"].startswith("FIRE ")])
check("(5) the counts are the rows", PLAN["counts"]["change"] == len(PLAN["changes"])
      and PLAN["counts"]["hold"] == len(PLAN["holds"]) == sum(PLAN["counts"]["hold_by_reason"].values()))
check("(5) every hold has a reason and a confidence", all(h["reason"] and 0 <= h["confidence"] <= 100 for h in PLAN["holds"]))
check("(5) settled.json says a person or a pass, and names nobody",
      all(w == "person" or re.fullmatch(r"[a-z0-9-]+@bot", w) for w in SETTLED.values()))
first = PLAN["changes"][0]
for name, change in (("a C-ID", {"id": "ACCT 110"}), ("a common course number", {"id": "ENGL C1000"}),
                     ("a title a person saved", {"id": next(i for i, w in SETTLED.items() if w == "person" and ct.is_m_id(i))}),
                     ("a confidence under the bar", {"confidence": ct.BAR - 1}), ("a fire title", {"id": "FIRE M1287"}),
                     ("a title Sam did not say yes to", {"after": "Another Title"}),
                     ("a card Sam keeps", {"id": sorted(SAID[1])[0]})):
    broken = copy.deepcopy(PLAN)
    broken["changes"][0].update(change)
    check("(5) broken on purpose, %s: the check fails" % name, mt.problems(broken, SETTLED, SQL, BACK, RECEIPT, SAID) != [])
for name, sql in (("without the reviewer line", SQL.replace("   and k.reviewer_email in", "   -- and k.reviewer_email in")),
                  ("without the title it read", SQL.replace("   and k.value = m.old_title\n", "")),
                  ("with one title altered", SQL.replace("'%s')" % first["after"].replace("'", "''"), "'Another Title')", 1))):
    check("(5) broken on purpose, a migration %s: the check fails" % name,
          sql != SQL and mt.problems(PLAN, SETTLED, sql, BACK, RECEIPT) != [])

print("\n%d checks, %d failed" % (N[0], len(FAILS)))
sys.exit(1 if FAILS else 0)
