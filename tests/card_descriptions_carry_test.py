#!/usr/bin/env python3
"""A card's catalog description cannot drop again (S811; Sam, 2026-12-14: "check whether we have any [blank course
descriptions] and /unblock where possible").

Two re-mints (kb/_zband_retire_apply.py, kb/_remint_apply.py) never carried a description onto a new card, so 5,155
cards read blank while their courses had COCI text, and the auditor tagged every one blank_description. The failure
modes guarded:
  1. the pick drifts: the most common member text; on a tie, the longest under 1,000 characters from an Active course;
  2. carry() leaves a blank card blank, writes the legacy marker into `description`, or overwrites a real one;
  3. a re-mint script stops calling the one fill (both are read, and the Z-band materialize is run on a fixture);
  4. the committed catalog holds a card with no description and no fill flag: a mint dropped the field after the
     fill ran (fix: python3 kb/_card_descriptions.py --apply);
  5. the auditor counts a card blank when a member course carries a description, counts the legacy marker as one,
     or stops tagging a card whose members carry one and it does not (description_not_carried);
  6. a collected row loads without a bare snake_case flag, a 0-100 confidence and a public flag, or a row under 80
     with text goes public;
  7. --refill leaves a card with the text of a course that has moved to another card (S880), or takes a real one away.
Offline and stdlib only (the xlsx is never opened: the COCI cache is seeded). Run: python3 tests/card_descriptions_carry_test.py
"""
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "kb"))
import _card_descriptions as CD  # noqa: E402
import _row_audit as RA  # noqa: E402

FAILS = []


def check(name, ok, got=None):
    print(("PASS " if ok else "FAIL ") + name + ("" if ok else "  got: %r" % (got,)))
    if not ok:
        FAILS.append(name)


# 1. The pick.
check("1a most common text wins", CD.pick([("A b", 0), ("A  b", 0), ("Longer text here", 1)]) == "A b")
check("1b a tie goes to the longest under 1,000 from an Active course",
      CD.pick([("short", 1), ("a longer one", 0), ("mid text", 1)]) == "mid text")
check("1c a tie with no Active course takes the longest under 1,000",
      CD.pick([("short", 0), ("a longer one", 0)]) == "a longer one")
check("1d text of 1,000 or more never wins a tie over one under it",
      CD.pick([("x" * 1200, 1), ("under", 1)]) == "under")
check("1e '/' and blanks are no description", CD.pick([("/", 1), ("  ", 1)]) is None)

# 2. carry(), with the COCI cache seeded so the xlsx is never read.
COCI = {"CCC1": "Welding fundamentals.", "CCC2": "Welding fundamentals.", "CCC3": "Another text."}
ACT = {"CCC3"}
rec = {"course_id": "WELD M1001", "description": None, "description_source": None, "subject": "WELD"}
filled = CD.carry(rec, [("A", "CCC1"), ("B", "CCC2"), ("C", "CCC3")], coci=COCI, active=ACT, local={})
check("2a a blank card takes its members' COCI text at confidence 95",
      filled and rec["description"] == "Welding fundamentals." and rec["description_confidence"] == 95
      and rec["description_flag"] == CD.COCI_FLAG and rec["description_public"] is True)
check("2b the fill keeps the record's key order (description_source, then the fill fields, then the rest)",
      list(rec)[:4] == ["course_id", "description", "description_source", "description_confidence"]
      and list(rec)[-1] == "subject", list(rec))
real = {"description": "Its own text.", "description_source": "local catalog"}
check("2c a card with its own description is never overwritten",
      not CD.carry(real, [("A", "CCC1")], coci=COCI, active=ACT, local={}) and real["description"] == "Its own text.")
leg = {"description": None, "description_source": None}
CD.carry(leg, [("A", "CCC9")], coci=COCI, active=ACT, local={})
check("2d no member text: description stays null and the legacy note rides beside it at confidence 0, public",
      leg["description"] is None and leg["description_note"] == CD.LEGACY_TEXT and leg["description_confidence"] == 0
      and leg["description_flag"] == CD.LEGACY_FLAG and leg["description_public"] is True)
LOCAL = {("A", "CCC9"): {"control_number": "CCC9", "description": "From the outline.", "confidence": 85,
                         "public": True},
         ("B", "CCC8"): {"control_number": "CCC8", "description": "Weak title.", "confidence": 55, "public": False}}
CD.carry(leg, [("A", "CCC9"), ("B", "CCC8")], coci=COCI, active=ACT, local=LOCAL)
check("2e a legacy card refills from a public collected row at that row's confidence",
      leg["description"] == "From the outline." and leg["description_confidence"] == 85
      and leg["description_flag"] == CD.LOCAL_FLAG and "description_note" not in leg, leg)
nopub = {"description": None, "description_source": None}
CD.carry(nopub, [("B", "CCC8")], coci=COCI, active=ACT, local=LOCAL)
check("2f a not-public row never fills a card", nopub["description"] is None and nopub["description_flag"] == CD.LEGACY_FLAG)

# 2g-2i. A split card never keeps its parent's text (S860: 41 cards, sonography reading dental assisting among them).
lent = {"description": "Chairside dental assisting.", "description_source": "inherited from DENT M1042 at the split; review"}
check("2g a text inherited at a split is no description of the card", not CD.has_description(lent))
split = {"SONO M1": dict(lent), "RADT M1": dict(lent)}
CD.fill_cards(split, {"SONO M1": [{"college": "A", "control_number": "CCC1"}], "RADT M1": [{"college": "C", "control_number": "CCC3"}]},
              {}, {"RADT M1": [("A", "CCC1"), ("B", "CCC2")]}, COCI, ACT, {})
check("2h the fill replaces it from the card's own members", split["SONO M1"]["description"] == COCI["CCC1"]
      and split["SONO M1"]["description_source"] == CD.COCI_SOURCE, split["SONO M1"])
check("2i a card's own member outranks the members of cards merged into it", split["RADT M1"]["description"] == COCI["CCC3"],
      split["RADT M1"])

# 2j-2l. A course moves to another card and leaves its text behind (S880): --refill picks again from the courses still there.
MOVED = {"WELD M1": [{"control_number": "CCC1"}, {"control_number": "CCC3"}], "WELD M2": [{"control_number": "CCC1"}]}
HERE = {"WELD M1": [("C", "CCC3"), ("D", "CCC4"), ("E", "CCC5")], "WELD M2": [("D", "CCC4")], "WELD M3": [("F", "CCC9")], "WELD M4": [("A", "CCC1")]}
cards = {k: {"description": "Welding fundamentals.", "description_source": CD.COCI_SOURCE, "description_flag": CD.COCI_FLAG} for k in HERE}
got = CD.refill(cards, list(HERE), MOVED, HERE, dict(COCI, CCC4="Merged text.", CCC5="Merged text."), ACT, {})
check("2j it takes the text of a course on the card now, the card's own first", [cards["WELD M1"]["description"], cards["WELD M2"]["description"]]
      == ["Another text.", "Merged text."] and [(r["id"], r["before"]["description"]) for r in got] == [("WELD M1", "Welding fundamentals."), ("WELD M2", "Welding fundamentals.")],
      (cards, got))
check("2k a card with no other text, or whose text is right, keeps it", cards["WELD M3"]["description"] == cards["WELD M4"]["description"] == "Welding fundamentals.", cards)
# 2m. One odd course never speaks for the card: the text comes from a course with its commonest title when one has a text (S880).
ODD = {"HORT M1": [("A", "CCC6"), ("B", "CCC7"), ("C", "CCC8")], "HORT M2": [("A", "CCC6"), ("B", "CCC9")]}
TEXT = {"CCC6": "Skills for the winter season, with an internship and a much longer text than the other two.", "CCC7": "Plant growth and propagation.", "CCC8": "Plant growth."}
NAMES = {"HORT M1": {"CCC6": "Environmental Horticulture Winter Skills", "CCC7": "Principles of Horticulture II", "CCC8": "PRINCIPLES OF HORTICULTURE 2"},
         "HORT M2": {"CCC6": "Winter Skills", "CCC9": "Principles of Horticulture II"}}
horts = {k: {"description": "The text of a course that left."} for k in ODD}
CD.refill(horts, list(ODD), {}, ODD, TEXT, frozenset(), {}, NAMES)
check("2m the commonest title's course is read before a longer odd one; where none has a text, any course on the card is",
      [horts["HORT M1"]["description"], horts["HORT M2"]["description"]] == ["Plant growth and propagation.", TEXT["CCC6"]], horts)
said = ""
try:
    CD.refill(cards, ["WELD M4", "WELD 100"], MOVED, HERE, COCI, ACT, {})
except SystemExit as e:
    said = str(e)
check("2l a C-ID is refused, because it always shows its official text", "WELD 100" in said and "WELD M4" not in said, said)

# 3. Every script that makes a card calls the one fill, none copies the parent's text, and the Z-band materialize uses it.
for script in ("_zband_retire_apply.py", "_remint_apply.py", "_content_remint_apply.py", "_mapped_remint.py", "_subject_unfold_apply.py"):
    src = open(os.path.join(ROOT, "kb", script), encoding="utf-8").read()
    check("3 %s imports kb/_card_descriptions.py and calls carry()" % script,
          "import _card_descriptions as CD" in src and "CD.carry(" in src and '"inherited from' not in src)
CD._CACHE[CD.XLSX] = {"CCC000000001": "Seeded description."}
CD._CACHE[("active", CD.STATUS, CD.FALL)] = set()
_real_local = CD.local_rows
CD.local_rows = lambda path=CD.LOCAL: {}
import _zband_retire_apply as Z  # noqa: E402
mat = Z.materialize("Z0001", "TEST M1001", {"unified_title": "Test"}, ["TEST M0001", "TEST M0002"], {},
                    {"TEST M0002": {"college": "Y", "control_number": "CCC000000001"}},
                    {"TEST M0001": [{"college": "X", "control_number": "CCC000000002", "subject": "TEST"}]}, "2026-12-15")
check("3c a materialized Z-band card with no member description takes its members' COCI text",
      mat["description"] == "Seeded description." and mat["description_flag"] == CD.COCI_FLAG, mat.get("description"))
CD.local_rows = _real_local

# 4. The committed catalog: no card blank without a fill flag.
cat = json.load(open(CD.CATALOG, encoding="utf-8"))["courses"]
dropped = sorted(k for k, r in cat.items() if not CD.has_description(r) and r.get("description_flag") != CD.LEGACY_FLAG)
check("4a every card has a description or the legacy marker (else run python3 kb/_card_descriptions.py --apply)",
      not dropped, dropped[:5])
lent_now = sorted(k for k, r in cat.items() if CD.borrowed(r))
check("4d no card in the catalog carries its parent's description", not lent_now, lent_now[:5])
marked_text = sorted(k for k, r in cat.items() if (r.get("description") or "") == CD.LEGACY_TEXT)
check("4b the legacy marker is never written into description", not marked_text, marked_text[:5])
legacy_bad = sorted(k for k, r in cat.items() if r.get("description_flag") == CD.LEGACY_FLAG
                    and (r.get("description_confidence") != 0 or r.get("description_public") is not True))
check("4c every legacy card is at confidence 0 and public", not legacy_bad, legacy_bad[:5])

# 5. The auditor.
ff = lambda d: {"discipline": {"state": "real"}, "description": d}  # noqa: E731
check("5a a card with no description and no member description is blank_description",
      "blank_description" in RA._tags_for_mid({"course_id": "WELD M1001"},
                                              ff(RA._classify_mid_description({"description": None}))))
check("5b the legacy marker reads as missing",
      RA._classify_mid_description({"description": None, "description_flag": CD.LEGACY_FLAG})["state"] == "missing")
t = RA._tags_for_mid({"course_id": "WELD M1001"}, ff(RA._classify_mid_description({"description": None}, True)))
check("5c a card whose members carry a description is no to-do, and is tagged description_not_carried",
      "blank_description" not in t and "description_not_carried" in t, t)
check("5d a real description reads real",
      RA._classify_mid_description({"description": "Text."}, False)["state"] == "real")
check("5e the auditor's constants match the fill's", RA.LEGACY_DESCRIPTION_FLAG == CD.LEGACY_FLAG)

# 6. The collected rows.
doc = json.load(open(CD.LOCAL, encoding="utf-8"))
rows = doc.get("rows") or []
bad = [r.get("control_number") for r in rows
       if not re.fullmatch(r"[a-z][a-z0-9_]*", r.get("flag") or "")
       or not isinstance(r.get("confidence"), int) or not 0 <= r["confidence"] <= 100
       or not isinstance(r.get("public"), bool)]
check("6a every collected row has a bare snake_case flag, a 0-100 confidence and a public flag", not bad, bad[:5])
weak = [r["control_number"] for r in rows if r.get("description") and r["confidence"] < 80 and r["public"]]
check("6b a row under 80 with text is not public", not weak, weak[:5])
empty = [r["control_number"] for r in rows if not r.get("description") and r["confidence"] != 0]
check("6c a row with no text is at confidence 0", not empty, empty[:5])
check("6d count matches the rows", doc.get("count") == len(rows), (doc.get("count"), len(rows)))

print("\n%d failed" % len(FAILS) if FAILS else "\nall passed")
sys.exit(1 if FAILS else 0)
