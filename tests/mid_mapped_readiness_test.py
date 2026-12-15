#!/usr/bin/env python3
"""Ready to remint as mapped (kb/_mid_mapped_readiness.py, #4414) on a fixture of hand-built M-IDs.

WHAT THIS GUARDS (each a way the count would call an M-ID ready that is not, or hold one for the wrong reason):
  (1) an art-prefixed M-ID is scored on its own evidence (Sam released the art umbrella hold, Dec 8, 4:39 PM PT): one
      that passes the bar and agrees is ready, one that passes and disagrees is held as "outlines disagree";
  (2) the agreement gate runs for every M-ID that passes Sam's 25% bar, not only the old bar P's 40% (the gate fix in
      COBIx's note): an M-ID at 30% coverage whose outlines disagree is held;
  (3) below the bar, the same weak result reads "needs more text", never held (the follow-up, section 3);
  (4) DENT M1105 and COMP M1038 are held whole as split, ruled and not yet run, until two of their parts no longer
      share the M-ID; then they are scored on their evidence like any M-ID;
  (5) the pool is M-IDs at 5 or more colleges: a C-ID-coded common course and a 4-college M-ID are left out;
  (6) a partial Split with one college in two outline groups is over-merged; two groups of 2+ districts is a split;
  (7) a ready M-ID that one fewer outline drops below the bar is counted on the bar;
  (8) the JSON carries the follow-up's keys, held_by sums to held, and the counts add to the pool;
  (11) an outline the compare counts but the committed reads lack is counted, and a ready verdict uses paired outlines only;
  (10) only eligible courses count (credit, no C-ID or CCN; #4419 section 2), for the pool and the 25% denominator;
  (9) the committed file, when present, is current against this tree (the builder's own --check is the slow path;
      this checks its shape only).

Run from repo root: python3 tests/mid_mapped_readiness_test.py
"""
import importlib.util
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, os.path.join(ROOT, "kb"))
spec = importlib.util.spec_from_file_location("mmr", os.path.join(ROOT, "kb", "_mid_mapped_readiness.py"))
mmr = importlib.util.module_from_spec(spec)
spec.loader.exec_module(mmr)

FAILS = []


def check(name, ok):
    print(("PASS " if ok else "FAIL ") + name)
    if not ok:
        FAILS.append(name)


def key_of(college, code):
    return (college, code)


DISTRICT = {}


def voice(college):
    return DISTRICT.get(college, college)


class FakeSims:
    """Cosines by pair; a member is linked to every other member of its own block, and to nothing else."""

    def __init__(self):
        self.block = {}
        self.src = {}

    def add(self, mid, blocks):
        for b, keys in enumerate(blocks):
            for k in keys:
                self.block[k] = (mid, b)

    def __call__(self, a, b):
        return 0.6 if self.block.get(a) == self.block.get(b) else 0.05

    def has(self, k):
        return k in self.block

    def source(self, k):
        return self.src.get(k)


def colleges(prefix, n):
    out = ["%s College %d" % (prefix, i) for i in range(n)]
    for i, c in enumerate(out):
        DISTRICT[c] = "%s district %d" % (prefix, i)   # every college its own district unless set below
    return out


def mid_with(mid, n_members, text_blocks, compare=None):
    """n_members members at n_members colleges; text_blocks: lists of member indexes with outline text, one list per
    agreeing block. Returns (members rows, compare record, the blocks as keys)."""
    cs = colleges(mid, n_members)
    rows = [{"college": c, "code": "X %d" % i} for i, c in enumerate(cs)]
    blocks = [[key_of(cs[i], "X %d" % i) for i in blk] for blk in text_blocks]
    wt = [[cs[i], "X %d" % i, "t", 3, "", 1, 5] for blk in text_blocks for i in blk]
    rec = dict({"cls": "Confirmed", "level": "partial"}, **(compare or {}))
    rec["members_with_text"] = json.dumps(wt)   # the compare stores long lists as a JSON string
    return rows, rec, blocks


members, cmp_mids, sims = {}, {}, FakeSims()


def add(mid, n, blocks, compare=None):
    rows, rec, keys = mid_with(mid, n, blocks, compare)
    members[mid], cmp_mids[mid] = rows, rec
    sims.add(mid, keys)
    return rows


# (1) art on its own evidence: 10 members, 4 outlines in 4 districts that agree: ready.
add("ARTS M9001", 10, [[0, 1, 2, 3]])
# (1) art held for weak agreement: 10 members, 4 outlines, every pair apart.
add("ARTS M9002", 10, [[0], [1], [2], [3]])
# (2) passes 25% but not bar P's 40%: 10 members, 3 outlines (30%), split 2 and 1: 1 of 3 independent pairs links
# (33% < 50%) and the largest group holds 2 of 3 (67%): weak on pairs alone.
add("GEOG M9003", 10, [[0, 1], [2]])
# (3) below the bar (2 districts): weak, and it reads needs more text.
rows = add("ATHL M9004", 8, [[0], [1], [2]])
DISTRICT[rows[2]["college"]] = DISTRICT[rows[1]["college"]]
# (4) the two ruled splits, whole in the members file, with evidence that would otherwise read ready.
dent = [{"college": c, "code": k} for c, k in [("College of Marin", "NE 188"), ("Lassen College", "VN 50"),
                                                  ("Los Angeles Pierce College", "NURSING 402"),
                                                  ("Fresno City College", "DH 716"), ("Shasta College", "DNTL 31")]]
comp = [{"college": c, "code": k} for c, k in [("Los Angeles Pierce College", "CS 114"), ("Los Angeles City College", "CS 116"),
                                                  ("Los Angeles Trade Technical College", "CS 115"), ("Mission College", "CIS 40"),
                                                  ("Cabrillo College", "CS 19")]]
for mid, rows in (("DENT M1105", dent), ("COMP M1038", comp)):
    members[mid] = rows
    wt = [[r["college"], r["code"], "t", 3, "", 1, 5] for r in rows]
    cmp_mids[mid] = {"cls": "Confirmed", "level": "partial", "members_with_text": wt}
    sims.add(mid, [[key_of(r["college"], r["code"]) for r in rows]])
# (5) out of the pool: a C-ID-coded course and a 4-college M-ID.
add("ACCT 110", 10, [[0, 1, 2, 3]])
add("BIOL M9005", 4, [[0, 1, 2, 3]])
# (6) over-merged and split, from the compare's verdict.
add("CHEM M9006", 10, [[0, 1, 2, 3]], {"cls": "Split", "level": "partial", "same_college_split": True})
add("PHYS M9007", 10, [[0, 1, 2, 3]], {"cls": "Split", "level": "limited",
                                       "groups": json.dumps([{"districts": 2}, {"districts": 2}])})
# (7) on the bar: 12 members, 3 outlines (25% exactly), agreeing: one fewer drops it.
add("MUSC M9008", 12, [[0, 1, 2]])

pending_ids = {k: k for k in mmr.PENDING_SPLITS}
scored = mmr.classify(members, cmp_mids, key_of, lambda c: c, voice, sims, pending_ids)
st = {m: (r["state"], r.get("hold")) for m, r in scored.items()}

check("(1) an art M-ID that passes the bar and agrees is ready", st.get("ARTS M9001") == ("ready", None))
check("(1) an art M-ID that passes the bar and disagrees is held, outlines disagree", st.get("ARTS M9002") == ("held", "weak_agreement"))
check("(2) at 30% coverage (passes 25%, not 40%), disagreeing outlines are held: the gate runs for every bar passer",
      st.get("GEOG M9003") == ("held", "weak_agreement") and scored["GEOG M9003"]["pairs_link"] < 0.5)
check("(3) below the bar, a weak result reads needs more text, never held", st.get("ATHL M9004") == ("needs_text", None))
check("(4) DENT M1105 is held whole: split ruled, not yet run", st.get("DENT M1105") == ("held", "split_pending")
      and scored["DENT M1105"]["why"] == "split ruled Dec 8, 5:25 PM PT, not yet run")
check("(4) COMP M1038 is held whole: split ruled, not yet run", st.get("COMP M1038") == ("held", "split_pending"))
check("(5) a C-ID-coded course and a 4-college M-ID are out of the pool", "ACCT 110" not in scored and "BIOL M9005" not in scored)
check("(6) a partial Split with one college in two groups is over-merged", st.get("CHEM M9006") == ("held", "over_merge"))
check("(6) two outline groups of 2+ districts each is a split", st.get("PHYS M9007") == ("held", "split"))
check("(7) at exactly 25%, a ready M-ID sits on the bar", st.get("MUSC M9008") == ("ready", None) and scored["MUSC M9008"]["on_the_bar"])
check("(7) with a cushion, a ready M-ID is not on the bar", scored["ARTS M9001"]["on_the_bar"] is False)

doc = mmr.summarize(scored, "kb/status/mid_outcomes_compare_fixture.json", "fixture", pending_ids)
FILE_KEYS = {"bar", "trigger", "trigger_met", "target_high", "pool", "ready", "needs_text", "held", "held_by", "on_the_bar"}
check("(8) the JSON carries the follow-up's keys", FILE_KEYS <= set(doc) and set(doc["held_by"]) == {"weak_agreement", "over_merge", "split"})
check("(8) the bar is Sam's: 3 districts, 25%, adopted Dec 8 4:12 PM PT, no 8-outline escape",
      doc["bar"] == {"districts": 3, "coverage": 0.25, "adopted_by": "Sam", "adopted_at": "2026-12-08 16:12 PT"})
check("(8) no art, EMT or rulings-open keys remain", not ({"if_art_released", "ready_recorded_holds_only", "rulings_open"} & set(doc)))
check("(8) held_by sums to held, and ready + needs text + held is the pool",
      sum(doc["held_by"].values()) == doc["held"] and doc["ready"] + doc["needs_text"] + doc["held"] == doc["pool"])
check("(8) the fixture's counts: pool 9, ready 2, needs text 1, held 6 (2 disagree, 1 over-merged, 3 split)",
      (doc["pool"], doc["ready"], doc["needs_text"], doc["held"]) == (9, 2, 1, 6)
      and doc["held_by"] == {"weak_agreement": 2, "over_merge": 1, "split": 3})
check("(8) the two ruled splits are named, and the trigger is not met at 2", [p["mid"] for p in doc["split_pending"]] == ["COMP M1038", "DENT M1105"]
      and doc["trigger_met"] is False)

# (4) after the remint: DENT M1105 keeps only its nursing part, so the hold lifts and it is scored on its evidence.
members["DENT M1105"] = dent[:3]
cmp_mids["DENT M1105"]["members_with_text"] = [[r["college"], r["code"], "t", 3, "", 1, 5] for r in dent[:3]]
members["DENT M1105"] += [{"college": "Extra College %d" % i, "code": "N %d" % i} for i in range(3)]
after = mmr.classify(members, cmp_mids, key_of, lambda c: c, voice, sims, pending_ids)
check("(4) once the split runs, DENT M1105's nursing part is scored on its evidence (ready)", after["DENT M1105"]["state"] == "ready")
check("(4) the M-ID count of the readiness moves from the fixture's 2 to 3 after the split",
      sum(1 for r in after.values() if r["state"] == "ready") == 3)

# (11) outlines not in the pairs (COBIx's blocker on #4444): an outline the compare counts but the committed reads lack
# is counted per M-ID, and only paired outlines count toward a ready verdict.
um, uc, us = {}, {}, FakeSims()
for mid, n, outs, unpaired in (("HIST M9011", 10, [0, 1, 2], {2}), ("PSYC M9012", 10, [0, 1, 2, 3, 4], {4})):
    rows, rec, keys = mid_with(mid, n, [outs])
    um[mid], uc[mid] = rows, rec
    us.add(mid, [[k for i, k in zip(outs, keys[0]) if i not in unpaired]])
u = mmr.classify(um, uc, key_of, lambda c: c, voice, us, {}, None)
check("(11) passing the bar only with an unpaired outline reads needs more text",
      u["HIST M9011"]["state"] == "needs_text" and u["HIST M9011"]["passes_bar"] and u["HIST M9011"]["passes_bar_in_pairs"] is False
      and u["HIST M9011"]["outlines_not_in_pairs"] == 1)
check("(11) passing on paired outlines alone is ready, and the unpaired one is still counted",
      u["PSYC M9012"]["state"] == "ready" and u["PSYC M9012"]["outlines_not_in_pairs"] == 1)
ud = mmr.summarize(u, "f", "f", {})
check("(11) the JSON carries the total, the M-IDs affected and the ready M-IDs affected",
      (ud["outlines_not_in_pairs"], ud["mids_with_outlines_not_in_pairs"], ud["ready_with_outlines_not_in_pairs"],
       ud["needs_text_bar_only_with_unpaired"]) == (2, 2, 1, 1) and ud["not_in_pairs_by_mid"] == {"HIST M9011": 1, "PSYC M9012": 1})
check("(11) the JSON says the remint runs on #4419's pinned list", "kb/reference/mapped_mids.json" in ud["_about"])

# (10) eligible courses only (#4419 section 2): a noncredit member and a C-ID/CCN carrier stay members but are not
# counted, in the pool's 5-college test or the 25% denominator.
em = {"ECON M9010": [{"college": "E College %d" % i, "code": "E %d" % i, "units": 3} for i in range(8)]}
for i in range(8):
    DISTRICT["E College %d" % i] = "E district %d" % i
el = {("E College 0", "E 0"): {"credit": True, "carrier": True},      # carries a C-ID
      ("E College 1", "E 1"): {"credit": False, "carrier": False},    # noncredit in COCI
      ("E College 2", "E 2"): {"credit": True, "carrier": False}}
em["ECON M9010"][3]["units"] = 0   # COCI does not list it; zero units reads noncredit
kept = mmr.eligible_rows(em["ECON M9010"], el, key_of)
check("(10) a carrier, a COCI noncredit course and a zero-unit unlisted course are not eligible; the rest are",
      [m["code"] for m in kept] == ["E 2", "E 4", "E 5", "E 6", "E 7"])
# 2 outlines at eligible members 2 and 4, a third at the carrier: 3 districts over all members, 2 over eligible ones.
ecmp = {"ECON M9010": {"cls": "Confirmed", "level": "partial", "members_with_text": [
    ["E College %d" % i, "E %d" % i, "t", 3, "", 1, 5] for i in (0, 2, 4)]}}
sims.add("ECON M9010", [[("E College %d" % i, "E %d" % i) for i in (0, 2, 4)]])
every = mmr.classify(em, ecmp, key_of, lambda c: c, voice, sims, {}, None)
counted = mmr.classify(em, ecmp, key_of, lambda c: c, voice, sims, {}, el)
check("(10) scored on every member, the carrier's outline lifts it to the bar (3 of 8)", every["ECON M9010"]["state"] == "ready")
check("(10) scored on eligible courses, the carrier's outline does not count: 2 districts, needs more text",
      counted["ECON M9010"]["state"] == "needs_text" and counted["ECON M9010"]["members"] == 5
      and counted["ECON M9010"]["all_members"] == 8)
el2 = dict(el)
el2[("E College 4", "E 4")] = {"credit": True, "carrier": True}
check("(10) under 5 eligible colleges, the M-ID leaves the pool", "ECON M9010" not in mmr.classify(em, ecmp, key_of, lambda c: c, voice, sims, {}, el2))

# (12) the ready set against the pinned list (COBIx's audit, Dec 15; S812): a ready id off the list is a second-pass
#      candidate, a pinned id no longer ready is counted, and a missing list reads None, never zero.
import tempfile
with tempfile.TemporaryDirectory() as tmp:
    os.makedirs(os.path.join(tmp, "kb", "reference"))
    json.dump({"_pinned_on": "2026-12-09", "mids": [{"id": "A M1"}, {"id": "B M2"}, {"id": "C M3"}]},
              open(os.path.join(tmp, mmr.PINNED), "w"))
    g = mmr.pinned_gap(["B M2", "C M3", "D M4", "E M5"], tmp)
    check("(12) the pinned gap: 2 ready not pinned, 1 pinned not ready, the date and the new ids",
          g == {"on": "2026-12-09", "count": 3, "ready_not_pinned": 2, "pinned_not_ready": 1, "ready_not_pinned_ids": ["D M4", "E M5"]})
    check("(12) no pinned list reads None", mmr.pinned_gap(["A M1"], os.path.join(tmp, "none")) is None)

# (9) the committed file's shape, when it is on file (main builds it after the nightly compare).
path = os.path.join(ROOT, mmr.OUT)
if os.path.exists(path):
    d = json.load(open(path, encoding="utf-8"))
    check("(9) the committed file carries the keys and adds up", FILE_KEYS <= set(d) and sum(d["held_by"].values()) == d["held"]
          and d["ready"] + d["needs_text"] + d["held"] == d["pool"])
else:
    print("SKIP (9) %s is not on file yet; the compare job on main writes it" % mmr.OUT)

print("\n%d failed" % len(FAILS) if FAILS else "\nall passed")
sys.exit(1 if FAILS else 0)
