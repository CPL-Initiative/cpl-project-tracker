#!/usr/bin/env python3
"""The statewide subject moves and their unfold dry run (S793, kb/_subject_unfold.py).

Guards the failure modes the rulings name, on small fixtures:
  - a move files per college and code, never by local code alone (the Nov 24 trap): two colleges share a code and only
    the approved one gets a row; a printed title or a current common code that drifted refuses the run;
  - a code's band: credit when it lists a credit course, whole when it lists none, one nc:<slug> per noncredit category
    when it lists noncredit courses only;
  - the fates, in order: same discipline and singletons stay; Nov 28 nets; the course's own C-ID exempts; held courses
    and WEXP folds hold; C-ID/CCN on the fold, top-500 and pinned exempt; a person's merge holds; an unknown top-500
    standing on a big fold holds; the rest unfold;
  - the mechanics: a fold whose every member leaves moves whole and keeps its pointers; a partial leaver splits under
    a kept number; an id already on the new code only drops its merge pointer;
and that the committed MUSC migration trio agrees with itself (count lint, receipt rows and md5).

Run from repo root: python3 tests/subject_unfold_s793_test.py
"""
import json
import os
import sys
from collections import Counter, defaultdict

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "kb"))
sys.path.insert(0, os.path.join(ROOT, "scripts"))
import _subject_unfold as U  # noqa: E402
import supabase_migrate as M  # noqa: E402

failures, n = [], [0]


def check(cond, msg):
    n[0] += 1
    print(("  ok   " if cond else "  FAIL ") + msg)
    if not cond:
        failures.append(msg)


def refused(fn):
    try:
        fn()
    except SystemExit as e:
        return str(e)
    return ""


# ── the code moves ──────────────────────────────────────────────────────────────────────────────────────────────
LST = {
    ("a_college", "MUSC"): {"printed_name": "Commercial Music", "common": "MUSI", "credit_courses": 3,
                            "state_courses": 4, "noncredit_courses": 1, "common_source": "statewide_filing"},
    ("b_college", "MUSC"): {"printed_name": "Music", "common": "MUSI", "credit_courses": 9, "state_courses": 9,
                            "noncredit_courses": 0, "common_source": "statewide_filing"},
    ("c_college", "MIS"): {"printed_name": "Commercial Music (Music Industry Studies)", "common": "MUSI",
                           "credit_courses": 0, "state_courses": 0, "noncredit_courses": 0},
    ("d_college", "BUSA"): {"printed_name": "Business Accounting", "common": "VOCE", "credit_courses": 0,
                            "state_courses": 3, "noncredit_courses": 3,
                            "categories": [["Short-term Vocational", 2], ["Workforce Preparation", 1]]},
}
NC = {"Short-term Vocational": "short-term-vocational", "Workforce Preparation": "workforce-preparation"}


def mv(slug, code, title, now, approved="move", cls="CLEAR", target="MUSC"):
    return {"target": target, "slug": slug, "local_code": code, "printed_name": title, "current_common": now,
            "approved": approved, "class": cls, "college": slug.replace("_", " ").title()}


moves = [mv("a_college", "MUSC", "Commercial Music", "MUSI"), mv("b_college", "MUSC", "Music", "MUSI", "stay", "EXCLUDED"),
         mv("c_college", "MIS", "Commercial Music (Music Industry Studies)", "MUSI", cls="MIXED")]
rows = U.decision_rows("MUSC", moves, LST, {}, NC)
keys = [r["course_id"] for r in rows]
check(keys == ["SUBJ:a_college|MUSC|credit", "SUBJ:c_college|MIS|whole"],
      "only approved rows file, per college: b_college's plain-Music MUSC gets no row though it shares the code")
check(all(json.loads(r["value"])["common_code"] == "MUSC" and json.loads(r["value"])["decided_by"] == "Sam"
          for r in rows), "each row files the new common code as Sam's decision")
check(rows[0]["noncredit_left"] == 1, "a code with credit courses files its credit band only and reports its noncredit")
drift = [mv("a_college", "MUSC", "Music, Commercial", "MUSI")]
check("prints" in refused(lambda: U.decision_rows("MUSC", drift, LST, {}, NC)),
      "a printed title that differs from the approved one refuses the run (never file by local code alone)")
check("now reads" in refused(lambda: U.decision_rows("MUSC", [mv("a_college", "MUSC", "Commercial Music", "THTR")],
                                                     LST, {}, NC)),
      "a current common code that drifted since the approval refuses the run")
check("already holds" in refused(lambda: U.decision_rows("MUSC", moves, LST, {"SUBJ:a_college|MUSC|credit": {}}, NC)),
      "a key that already holds a college decision refuses (a person's save stands)")
nc = U.decision_rows("ACCT", [mv("d_college", "BUSA", "Business Accounting", "VOCE", target="ACCT")], LST, {}, NC)
check([r["band"] for r in nc] == ["nc:short-term-vocational", "nc:workforce-preparation"],
      "a noncredit-only code files one nc:<slug> key per category it lists")

# ── the fates and the mechanics, on a fixture catalog ───────────────────────────────────────────────────────────


def fixture():
    c = U.Catalog.__new__(U.Catalog)
    mem = {"MUSI M1001": [("X", "CN1"), ("A", "CN2"), ("B", "CN3")],      # split: CN1 leaves, CN2, CN3 stay
           "MUSI M1002": [("X", "CN4"), ("X", "CN5")],                    # whole fold move
           "MUSC M1003": [("X", "CN6"), ("A", "CN7")],                    # same discipline: stays
           "WEXP M1001": [("X", "CN8"), ("A", "CN9")],                    # WEXP hold
           "MUSI M1004": [("X", "CN10"), ("A", "CN11")],                  # pinned
           "MUSI M1005": [("X", "CN12")] + [("C%d" % i, "CZ%d" % i) for i in range(6)],  # top-500 unknown
           "MUSI M1006": [("A", "CN13"), ("B", "CN14")]}                  # a merge root a MUSC id is merged into
    c.mem = {k: [{"college": col, "control_number": cn} for col, cn in v] for k, v in mem.items()}
    c.single = {"MUSC M10AA": {"college": "X", "control_number": "CN15"},
                "MUSI M10AB": {"college": "X", "control_number": "CN16"},
                "MUSI M10AC": {"college": "X", "control_number": "CN17"}}
    c.courses = {k: {"discipline": None} for k in mem}
    c.cur = {"MUSC M10AA": {"merge_into": "MUSI M1006", "reviewed_by": "automerge-v1@bot"},
             "MUSI M10AC": {"merge_into": "MUSI M1006", "reviewed_by": "a.person@college.edu"}}
    c.p2d = {"MUSI": "Music", "MUSC": "Commercial Music", "WEXP": "Work Experience Instructors"}
    c.by_cn = defaultdict(set)
    for k, v in c.mem.items():
        for m in v:
            c.by_cn[m["control_number"]].add(k)
    for k, v in c.single.items():
        c.by_cn[v["control_number"]].add(k)
    c.into = {k: v["merge_into"] for k, v in c.cur.items()}
    c.kids = defaultdict(list)
    for k, v in c.into.items():
        c.kids[v].append(k)
    c.promotions, c.pattern, c.pinned = set(), set(), {"MUSI M1004"}
    c.top_yes, c.top_no, c.nov28 = set(), {"MUSI M1001", "MUSI M1002", "MUSI M1006"}, set()
    c.arts, c.blast = Counter(), set()
    return c


cat = fixture()
course_rows = {"X": [[str(i), "Course %s" % cn, "C", "COCI", 3, "", "", "", "", cn, "", ""]
                     for i, cn in enumerate(["CN1", "CN4", "CN5", "CN6", "CN8", "CN10", "CN12", "CN15", "CN16", "CN17"])]}
cols = ["number", "title", "band", "listed", "units", "cid", "ccn", "mid", "category", "control", "top", "cip"]
saved = U.subject_courses
U.subject_courses = lambda slug: {"columns": cols, "codes": {"MUSC": course_rows["X"]}}
try:
    got = U.classify("MUSC", [{"slug": "x", "code": "MUSC", "college": "X"}], cat, set(), {})
finally:
    U.subject_courses = saved
fate = {c["control"]: (c["fate"], c["why"]) for c in got}
check(fate["CN6"][0] == "stays" and fate["CN16"][0] == "stays",
      "a fold already on the target's discipline stays, and a singleton not in a fold stays (id unchanged)")
check(fate["CN8"] == ("held", "WEXP hold: work experience stays under WEXP"), "a WEXP fold member is held (WEXP holds)")
check(fate["CN10"][0] == "exempt" and "pinned" in fate["CN10"][1], "a pinned-ready fold is exempt")
check(fate["CN12"][0] == "held" and "top-500 unknown" in fate["CN12"][1],
      "a fold of five or more colleges the known top-500 list cannot place is held, never guessed")
check(fate["CN17"][0] == "held" and "a person made the merge" in fate["CN17"][1], "a merge a person made is held")
check(all(fate[k][0] == "unfold" for k in ("CN1", "CN4", "CN5", "CN15")), "the rest unfold")
cat.nov28 = {"MUSI M1001"}
U.subject_courses = lambda slug: {"columns": cols, "codes": {"MUSC": course_rows["X"]}}
try:
    again = {c["control"]: c["fate"] for c in U.classify("MUSC", [{"slug": "x", "code": "MUSC", "college": "X"}],
                                                          cat, {"CN4"}, {"CN2": "CMUS 100 X"})}
finally:
    U.subject_courses = saved
    cat.nov28 = set()
check(again["CN1"] == "netted", "an id the Nov 28 re-mint moved nets out")
check(again["CN4"] == "held", "a held course is held")

plan = U.plan_unfold("MUSC", got, cat)
ops = {o["id"]: o for o in plan["ops"]}
# The allocator reads the repo's live and ever-minted ids, so MUSC M1001 and M1002 are taken there: it gap-fills.
NEW_ID_OK = lambda o: o["new_id"].startswith("MUSC M") and o["how"] in ("kept number", "gap-filled")  # noqa: E731
check(ops["MUSI M1002"]["op"] == "whole fold move" and NEW_ID_OK(ops["MUSI M1002"])
      and plan["alias"]["MUSI M1002"]["retired"], "a fold whose every member leaves moves whole under the new code")
check(ops["MUSI M1001"]["op"] == "split" and NEW_ID_OK(ops["MUSI M1001"]) and ops["MUSI M1001"]["left_on_old_id"] == 2,
      "a partial leaver splits to a new id under the new code; the old id keeps the rest")
check(not [d for d in plan["merge_pointers_to_drop"] if d["course_id"] == "MUSI M1002"],
      "a whole fold move drops no pointer of its own")
check(plan["alias"]["MUSI M1001"]["new_id"] == "MUSI M1001", "a split's alias resolves the old id to the part that stays")
check(ops["MUSC M10AA"]["op"] == "unmerge"
      and plan["merge_pointers_to_drop"] == [{"course_id": "MUSC M10AA", "field": "merge_into", "value": "MUSI M1006",
                                              "reviewed_by": "automerge-v1@bot"}],
      "an id already on the new code only drops its merge pointer")
check(all(o["awaiting_remint"]["rule"] == U.RULE_ID for o in plan["ops"] if o.get("awaiting_remint")),
      "every pulled course carries the awaiting-re-mint marker")
check(all(plan["gates"][g]["pass"] for g in plan["gates"]), "the dry run's gates pass on the fixture")

# ── the committed MUSC migration trio ───────────────────────────────────────────────────────────────────────────
f = U.files_for("MUSC")
with open(os.path.join(ROOT, f["forward"]), encoding="utf-8") as fh:
    fwd = fh.read()
with open(os.path.join(ROOT, f["rollback"]), encoding="utf-8") as fh:
    rb = fh.read()
with open(os.path.join(ROOT, f["receipt"]), encoding="utf-8") as fh:
    rc = json.load(fh)
check(M.count_lint(fwd) == [] and M.count_lint(rb) == [], "the forward file and its rollback pass the count lint")
check(rc["rows"] == 16 and rc["rows_md5"] in fwd and rc["cohort_reviewer_email"] == U.COHORT,
      "the receipt names 16 rows, the forward file's md5 and the S793 cohort")
check("common_code' = 'MUSC'" in rb and "reviewer_email = 'subjects-s793@bot'" in rb,
      "the rollback deletes only the cohort's MUSC rows")
check(not any(m["college"] == "Citrus College" and m["code"] == "MUS" for m in rc["moves"]),
      "Citrus College MUS stays held")
check(sum(1 for m in rc["moves"] if m["class"] == "MIXED") == 9, "exactly the 9 named MIXED MUSC rows move")

# ── the committed VNRS migration trio (the second PR) ───────────────────────────────────────────────────────────
f = U.files_for("VNRS")
with open(os.path.join(ROOT, f["forward"]), encoding="utf-8") as fh:
    fwd = fh.read()
with open(os.path.join(ROOT, f["rollback"]), encoding="utf-8") as fh:
    rb = fh.read()
with open(os.path.join(ROOT, f["receipt"]), encoding="utf-8") as fh:
    rc = json.load(fh)
check(M.count_lint(fwd) == [] and M.count_lint(rb) == [], "the VNRS forward file and its rollback pass the count lint")
check(rc["rows"] == 25 and rc["rows_md5"] in fwd and rc["cohort_reviewer_email"] == U.COHORT,
      "the VNRS receipt names 25 rows, the forward file's md5 and the S793 cohort")
check("common_code' = 'VNRS'" in rb and "reviewer_email = 'subjects-s793@bot'" in rb,
      "the VNRS rollback deletes only the cohort's VNRS rows")
check(sum(1 for m in rc["moves"] if m["class"] == "CLEAR") == 24, "all 24 CLEAR VNRS rows move")
check([(m["college"], m["code"]) for m in rc["moves"] if m["class"] == "MIXED"] == [("Modesto Junior College", "VOCNR")],
      "the one named MIXED VNRS row (Modesto Junior VOCNR) moves and no other")
stay = {("college_of_marin", "VOCN"), ("coalinga", "VNPT"), ("porterville", "PTVN"), ("merritt", "V/NUR")}
check(not any(tuple(m["key"].split(":", 1)[1].split("|")[:2]) in stay for m in rc["moves"])
      and "SUBJ:merritt|V/NUR" not in fwd and "SUBJ:college_of_marin|VOCN" not in fwd,
      "the VNRS rows APPROVED_MOVES.md keeps in place get no row")
check(fwd.count("|credit', 'subject_decision', '") + fwd.count("|whole', 'subject_decision', '") == 25 and fwd.count('"common_code":"VNRS"') == 25,
      "the VNRS forward file lists 25 rows, each moving to VNRS")
check("-- Crafton Hills College VNUR/N (Vocational Nursing (Noncredit)) is a noncredit local code of its own\n"
      "-- (common code before: none), so it files whole" in fwd.split("\ninsert into", 1)[0]
      and "('SUBJ:crafton_hills|VNUR/N|whole', 'subject_decision'" in fwd,
      "the VNRS header says why Crafton Hills VNUR/N files whole (no common code to be a band of; COBIx on #4579)")

print("\n%d checks, %d failed" % (n[0], len(failures)))
sys.exit(1 if failures else 0)
