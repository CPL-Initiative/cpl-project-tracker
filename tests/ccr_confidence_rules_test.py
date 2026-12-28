#!/usr/bin/env python3
"""Guards for kb/_ccr_confidence_score.py: the membership fix and tonight's three rules (issues 3454 and 3447; COBIx's
item 3 for S678). It runs the scorer on the committed data, so it pins rules and invariants rather than counts that
drift with the nightly files:

  1. The membership fix: the seedless cards with no minted membership (4,036 on 2026-11-17) read their courses from
     unified_courses_members.js, leaving only cards the List's file does not carry; the partition the scorer shares
     with the asks holds (merged away, not openable, ruled).
  2. A person always wins: a ruled or merged card is never moved by a rule, and no rule changes a ruled card's field.
  3. Rules W and D are HELD by default (second reader on #3467: held out they fire on almost no decided card); they
     run only as a dry run. Rule W: a title word that names another field is excused by an anchor word for the guess (the asks' cases
     ATHL M1180 "women" and DANC M1223 "musical"); the named word is never its own anchor; a second contrary word
     still counts; no card the base scorer auto-accepts leaves auto-accept.
  4. Variant D: HIST M1032 and ITIS M1034 keep their guess; ITIS M1330 goes to Sam proposing Computer Science; D never
     changes a discipline and touches only its six pairs.
  5. Follow past rulings: the pairs come from kb/ccr_curator_precedent.json counted leave-one-out (three pairs);
     ARTS M1005 and BUSI M1137 move to the narrower field with the note; ARTS M1002 (title check), BUSI M1035
     (business-family hold), ARTS M1186 (Graphic Arts dropped), the practice courses ARTS M1640 and ARTS M1291 and
     the history of photography ARTS M1411 do not; a card a person renamed never moves; only this rule changes a
     discipline.
  6. Held out, the rules add no wrong auto-accept on the cards a person decided. One card is held out at a time: only
     its own label leaves the tables, so the answer never turns on which cards happened to be held out together.
  7. Reason text is plain words: no M-ID, score, issue number, or the words signal, code, model or band.
  8. Flagged cards stay out (Sam's flag-and-hide rule, #3519): every card kb/_flags.py hidden_card_ids() names that
     reaches scoring lands in the flagged band, carries no rule, and keeps its field.

The cards 3 to 5 name are read from a run with nobody's ruling in it (unruled). A card leaves the pile the day a person
rules on it: on 2026-12-27 BUSI M1137 went to Office Technologies, the field the rule names, and its check failed on a
right ruling, while BUSI M1035's check went on passing with no row to read.

Run from repo root: python3 tests/ccr_confidence_rules_test.py
"""
import copy
import json
import os
import re
import sys
from collections import Counter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "kb"))
os.chdir(ROOT)
import _ccr_confidence_score as M  # noqa: E402
import _ccr_desc_signal as S  # noqa: E402

results = []


def check(name, cond, why=""):
    results.append((name, bool(cond), str(why)))


# ── unit checks, no data ──
stems = {"surgica": {"Surgical Technology"}, "women": {"Women's Studies"}, "history": {"Art History", "History"},
         "account": {"Accounting"}}
anchors = {"nursing": "Nursing", "soccer": "Kinesiology"}
check("(3) without rule W a named word counts against the guess",
      M.title_names("Medical-Surgical Nursing", "Nursing", stems)[0] == "Surgical Technology")
check("(3) ⭐ rule W excuses it when the title holds an anchor for the guess",
      M.title_names("Medical-Surgical Nursing", "Nursing", stems, anchors) == (None, [("surgical", "Surgical Technology")]))
check("(3) the named word is never its own anchor",
      M.title_names("Surgical Care", "Nursing", stems, {"surgica": "Nursing"})[0] == "Surgical Technology")
# "women" is excused by the anchor "soccer"; the scan goes on, and "soccer" (which here also names a field) has no
# anchor but itself, so it still counts.
check("(3) the scan goes on past an excused word, and a second contrary word still counts",
      M.title_names("Women's Soccer", "Kinesiology", dict(stems, soccer={"Soccer Studies"}), {"soccer": "Kinesiology"})
      == ("Soccer Studies", [("women", "Women's Studies")]))
check("(3) an anchor for another field excuses nothing",
      M.title_names("Women's Soccer", "Dance", stems, anchors)[0] == "Women's Studies")
trusted = {"a%d" % i: ("Nursing", "Nursing Care %d" % i, {}) for i in range(4)}
trusted["b"] = ("Kinesiology", "Nursing Mothers Fitness", {})
check("(3) an anchor needs 3+ trusted titles, 80%+ one field", M.anchor_table(trusted).get("nursing") == "Nursing")
trusted["c"] = ("Health Care Ancillaries", "Nursing Assistant", {})
check("(3) under 80% it is no anchor", "nursing" not in M.anchor_table(trusted))

for t, f, ok in (("History of Western Art - 19th Century to Contemporary Times", "Art History", True),
                 ("Fiber Sculpture 1", "Art History", False), ("Ceramics Studio", "Art History", False),
                 ("Beginning Graphic Design", "Graphic Arts", True), ("Advanced Etching", "Photography", False),
                 ("Microsoft Word: Beginning", "Office Technologies", True),
                 ("Social Media for Business", "Office Technologies", False),
                 ("Small Scale Metal/Jewelry Fabrication 1", "Photography", False),
                 ("Introduction to SolidWorks", "Drafting/CADD", True)):
    check("(5) title check: %r %s %s" % (t, "names" if ok else "does not name", f), M.fpr_title_ok(t, f) is ok)

prec = json.load(open(os.path.join(ROOT, "kb", "ccr_curator_precedent.json")))["pairs"]
# Second reader on #3467: counted leave-one-out, Graphic Arts and Photography (3 moves each) fall to 2 once a card's
# own ruling is taken out, so they drop; a card never votes for itself.
check("(5) ⭐ the selection rule, leave-one-out, keeps exactly three pairs",
      set(M.fpr_pairs(prec)) == {("Art", "Art History"), ("Business", "Office Technologies"),
                                 ("Manufacturing Technology", "Drafting/CADD")}, sorted(M.fpr_pairs(prec)))
check("(5) a card's own ruling is taken out of the precedent that judges it",
      ("Art", "Graphic Arts") not in M.fpr_pairs(prec, leave_out=("Art", "Graphic Arts"))
      and ("Manufacturing Technology", "Drafting/CADD") in M.fpr_pairs(prec, leave_out=("Manufacturing Technology", "Drafting/CADD"))
      and ("Art", "Art History") in M.fpr_pairs(prec, leave_out=("Art", "Art History")))
check("(5) the practice words no longer name Art History, and a history of photography moves to neither side",
      not M.fpr_title_ok("Museum and Gallery Techniques (Exhibition Production)", "Art History")
      and not M.fpr_title_ok("Gallery and Exhibition Design", "Art History")
      and not M.fpr_title_ok("The History of Photography", "Art History")
      and not M.fpr_title_ok("The History of Photography", "Photography")
      and not M.fpr_title_ok("Art History of the Photographic Image", "Photography"))
check("(4) D and past rulings share no pair", not (M.D_PAIRS & set(M.fpr_pairs(prec))))

# ── the committed data ──
mem = json.load(open(os.path.join(ROOT, "kb", "coci_minted_memberships.json")))
mem = mem.get("memberships", mem)
inp = M.Inputs(fill_members=True)
seed = dict(M.seedless(inp))
gap_before = sum(1 for k in seed if not mem.get(k))
gap_after = sum(1 for k in seed if not inp.mem.get(k))
check("(1) ⭐ the membership fix fills the seedless cards the minted memberships lack",
      gap_before > 3000 and gap_after < 200 and all(k not in inp.list_members or inp.list_members[k] == []
                                                     for k in seed if not inp.mem.get(k)),
      "%d -> %d" % (gap_before, gap_after))
check("(1) the fix never replaces a card's own minted membership",
      all(inp.mem[k] == v for k, v in mem.items() if v and k in inp.mem))

check("(3) ⭐ rules W and D are held: the default run is follow past rulings, then G and M (S683)",
      M.DEFAULT_RULES == ("FPR", "G", "M") and set(M.HELD_RULES) == {"W", "D"})
ctx = M.context(inp)
default = dict(M.run(inp, ctx=ctx))
check("(3) ⭐ the default run moves no card by W or D", not any(r["rule"] in ("W", "D") for r in default.values()))

WITH_HELD = M.DEFAULT_RULES + M.HELD_RULES
clean = M.unruled(inp)
clean_ctx = M.context(clean)
named, named_held = (dict(M.run(clean, rules, clean_ctx)) for rules in (M.DEFAULT_RULES, WITH_HELD))
check("⭐ the named cards are read with nobody's ruling in the run: every seed card is scored, and none teaches the tables",
      set(default) < set(named) and not set(named) & set(clean.trusted)
      and {c for c, r in named.items() if r["base"] not in ("waiting", "for_sam", "auto_accept")} <= set(M.RULED_3447),
      Counter(r["base"] for r in named.values()))
renamed = [c for c in default if M.person_renamed(c, inp.cur)]
check("(5) ⭐ a card a person renamed is never moved to another field, and only G (which keeps the guess) decides one",
      renamed and all(default[c]["rule"] in ("", "G") and default[c]["discipline"] == default[c]["guess"]
                      for c in renamed), len(renamed))
for mid in ("ARTS M1640", "ARTS M1291", "ARTS M1411"):
    r = named[mid]
    check("(5) past rulings leave %s where it is" % mid, r.get("rule") != "FPR" and r.get("discipline") == r.get("guess"),
          json.dumps(r)[:300])
check("(5) ARTS M1411 and ARTS M1137 are not split by the title check",
      all(named[mid]["discipline"] == named[mid]["guess"] for mid in ("ARTS M1411", "ARTS M1137")))
for mid, to in (("ARTS M1005", "Art History"), ("BUSI M1137", "Office Technologies")):
    r = named[mid]
    check("(5) ⭐ past rulings (default run): %s moves to %s with the note" % (mid, to),
          r.get("band") == "auto_accept" and r.get("rule") == "FPR" and r.get("discipline") == to
          and "following past rulings" in r.get("note", "") and "Sam can change it" in r.get("note", ""),
          json.dumps(r)[:400])
r = named["ARTS M1186"]
check("(5) ARTS M1186 stays Art: Graphic Arts has too few independent rulings", r.get("discipline") == "Art", json.dumps(r)[:300])

# The held rules, as a dry run.
rows = dict(M.run(inp, WITH_HELD, ctx))
renamed_held = [c for c in renamed if rows[c]["rule"] not in ("", "G")]
check("(5) with the held rules too, no renamed card moves", not renamed_held, renamed_held[:3])
by = {}
for cid, r in rows.items():
    by.setdefault(r["band"], []).append(cid)
check("(1) every seedless card is in one band", len(rows) == len(seed) and set(by) <= {
    "ruled", "merged_away", "not_openable", "flagged", "auto_accept", "for_sam", "waiting"}, sorted(by))
ruled = M.ruled_set(inp.cur)
# A ruled card that is still seedless lands in ruled; one whose ruling has since landed as a discipline row (Sam's
# S749 filing, cohort sam-rulings-s749@bot: KINE M1553, M1568, M1762) leaves the seedless set with its ruling held.
check("(2) ⭐ the six ruled cards of issue 3447 land in ruled, or carry their ruling's discipline",
      all((rows[m]["band"] == "ruled") if m in rows else bool((inp.cur.get(m) or {}).get("discipline")) for m in M.RULED_3447),
      [(m, rows[m]["band"] if m in rows else (inp.cur.get(m) or {}).get("discipline")) for m in M.RULED_3447])
check("(2) ⭐ no rule moves a ruled, merged or not-openable card",
      all(not r["rule"] and r["discipline"] == r["guess"] for r in rows.values()
          if r["base"] in ("ruled", "merged_away", "not_openable")))
check("(2) no held card is moved by a rule", all(not r["rule"] for r in rows.values() if r.get("held")))
check("(3) ⭐ no card the base auto-accepts leaves auto-accept",
      all(r["band"] == "auto_accept" for r in rows.values() if r["base"] == "auto_accept"))
for mid in ("ATHL M1180", "DANC M1223"):
    r = named_held[mid]
    check("(3) ⭐ rule W: %s moves from waiting to auto-accept, guess kept" % mid,
          r.get("base") == "waiting" and r.get("band") == "auto_accept" and r.get("rule") == "W"
          and r.get("discipline") == r.get("guess"), json.dumps(r)[:400])
check("(3) a card rule W moves carries the plain note on the excused word",
      all(re.search(r"describes an? ", r["reasons"]) and "does not point to" in r["reasons"]
          for r in rows.values() if r["rule"] == "W" and r["band"] == "auto_accept"))
for mid, guess in (("HIST M1032", "History"), ("ITIS M1034", "Computer Information Systems")):
    r = named_held[mid]
    check("(4) ⭐ D: %s is auto-accepted and stays %s" % (mid, guess),
          r.get("band") == "auto_accept" and r.get("rule") == "D" and r.get("discipline") == guess
          and r.get("note", "").startswith("Most of the colleges"), json.dumps(r)[:400])
r = named_held["ITIS M1330"]
check("(4) ⭐ D: ITIS M1330 goes to Sam proposing Computer Science, discipline unchanged",
      r.get("band") == "for_sam" and r.get("rule") == "D" and r.get("proposed") == "Computer Science"
      and r.get("discipline") == "Computer Information Systems", json.dumps(r)[:400])
check("(4) D never changes a discipline", all(r["discipline"] == r["guess"] for r in rows.values() if r["rule"] == "D"))
for mid in ("ARTS M1002", "BUSI M1035"):
    r = named_held[mid]
    check("(5) past rulings leave %s alone" % mid, r.get("rule") != "FPR" and r.get("discipline") == r.get("guess"),
          json.dumps(r)[:400])
check("(5) only past rulings and rule M change a discipline, each only to its pair's narrower field",
      all((r["rule"] == "FPR" and (r["guess"], r["discipline"]) in inp.fpr_pairs)
          or (r["rule"] == "M" and (r["guess"], r["discipline"]) == M.M_PAIR)
          for r in rows.values() if r["discipline"] != r["guess"]))
check("(5) every rule move starts from waiting (Sam's band only loses cards to W)",
      all(r["base"] == "waiting" or (r["rule"] == "W" and r["base"] == "for_sam") for r in rows.values() if r["rule"]))

early = ("ruled", "merged_away", "not_openable")
reach = [c for c in inp.flagged if c in rows and rows[c]["base"] not in early]
check("(8) ⭐ every flagged card that reaches scoring is in the flagged band, with no rule and its field kept",
      reach and all(rows[c]["band"] == rows[c]["base"] == "flagged" and not rows[c]["rule"]
                    and rows[c]["discipline"] == rows[c]["guess"] for c in reach)
      and {c for c, r in rows.items() if r["band"] == "flagged"} == set(reach), len(reach))

bad = re.compile(r"\b[A-Z]{3,5} M\d{4}\b|#\d+|\bscore|\bsignal|\bcode\b|\bmodel\b|\bband\b", re.I)
plain = [r for r in rows.values() if bad.search(r.get("reasons", "") + " " + r.get("note", ""))]
check("(7) ⭐ reasons and notes are plain words", not plain, plain[:1] and plain[0].get("reasons"))

# A card is held out by taking its own label, and nothing else, out of every table a label teaches. The model without
# it must read exactly as a model trained with the card's text under no field.
decided = [c for c in inp.trusted if c in inp.courses and (inp.cur.get(c) or {}).get("discipline")
           and M.learned_words(inp, c, inp.trusted[c][2])]
docs = [(c, d, M.learned_words(inp, c, rec)) for c, (d, _t, rec) in inp.trusted.items()]
leaks = []
for cid in decided[::max(1, len(decided) // 4)]:
    out, own = M.held_out(inp, ctx, cid), M.learned_words(inp, cid, inp.trusted[cid][2])
    unlabeled = S.Model([("no field" if c == cid else d, w) for c, d, w in docs if w])
    want = [x for x in unlabeled.rank(own, k=4) if x[0] != "no field"][:3]
    others = {k: v for k, v in inp.trusted.items() if k != cid}
    if out["model"].rank(own) != want or out["practice"] != M.practice_table(others, inp.mem) \
            or out["anchors"] != M.anchor_table({k: v for k, v in inp.anchor_cards.items() if k != cid}):
        leaks.append((cid, out["model"].rank(own), want))
check("(6) ⭐ held out, a card's own label is out of the description model, the anchor words and the code counts, and "
      "every other card's stays in", decided and not leaks, leaks[:2])

# ARTS M1186, Beginning Graphic Design, reads as Graphic Arts, a pair past rulings do not apply. The day a person keeps
# it in Art, that ruling is no wrong call by a rule: run() never makes the move.
kept = copy.copy(inp)
kept.courses = {"ARTS M1186": inp.courses["ARTS M1186"]}
kept.cur = dict(inp.cur, **{"ARTS M1186": {"discipline": "Art", "reviewed_by": "curator@example.org"}})
one = M.calibrate(kept)
check("(6) held out, past rulings are judged only on the pairs run() applies",
      one["decided"] == 1 and not one["per_rule"]["FPR"], json.dumps(one))

cal = M.calibrate(inp)
# A rule run() applies never makes a wrong auto-accept on the decided cards. A rule that does stays in HELD_RULES,
# where run() never reads it, and Collect hunts names it until its fix lands. S768n, 2026-12-03: with Sam's Dec 2
# saves in the folds, rule W accepts Kinesiology for KINE M1663, which Sam moved to Nutritional Science/Dietetics on
# 2026-11-09 (hunt-courses-rule-w-wrong-accept). W's count is not waved through: it keeps W held.
applied_wrong = {k: v.get("wrong", 0) for k, v in cal["per_rule"].items() if k in M.DEFAULT_RULES and v.get("wrong", 0)}
check("(6) ⭐ held out (own label and own ruling taken out), no applied rule makes a wrong auto-accept on the decided cards",
      set(M.DEFAULT_RULES) <= set(cal["per_rule"]) and not applied_wrong, json.dumps(cal))
wrong_rules = sorted(k for k, v in cal["per_rule"].items() if k != "base" and v.get("wrong", 0))
check("(6) ⭐ a rule with a wrong auto-accept is a held rule, never one run() applies",
      all(k in M.HELD_RULES and k not in M.DEFAULT_RULES for k in wrong_rules), json.dumps(cal["wrong_cards"]))
_seeds = json.load(open(os.path.join(ROOT, "kb", "reference", "area_hunt_seeds.json"), encoding="utf-8"))["rows"]
_named = {r["id"]: r for r in _seeds if r.get("kind") == "confidence_rule_wrong_accept"}
row_rules = sorted(r.get("rule") for r in _named.values())
# A row leaves when its rule is fixed. New rulings teach the tables around a rule, so its wrong accept can also go away,
# and come back, with the rule unchanged (600 confirms at once hide rule W's). The run with nobody's ruling in it does
# not move with them, so it says whether the rule still makes the call.
unfixed = {r["rule"] for c, r in named_held.items() if r["rule"] in M.HELD_RULES and r["band"] == "auto_accept"
           and (inp.cur.get(c) or {}).get("discipline") not in (None, r["discipline"])}
check("(6) ⭐ each held rule with a wrong auto-accept has its hunt row, with an owner and a recheck date; none lingers "
      "once its rule is fixed",
      len(row_rules) == len(set(row_rules)) and set(wrong_rules) <= set(row_rules) <= set(wrong_rules) | unfixed
      and all(r.get("owner") and r.get("recheck_on") for r in _named.values()),
      json.dumps([wrong_rules, sorted(unfixed), sorted(_named), cal["wrong_cards"]]))

fails = [r for r in results if not r[1]]
for name, ok, why in results:
    print(("  PASS " if ok else "  FAIL ") + name + ("" if ok else "  " + why[:400]))
print("ccr_confidence_rules_test.py: %d/%d passed" % (len(results) - len(fails), len(results)))
sys.exit(1 if fails else 0)
