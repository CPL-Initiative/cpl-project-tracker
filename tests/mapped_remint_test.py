#!/usr/bin/env python3
"""The mapped remint dry run (S786; COBIx's work order #4419; Sam's rulings of Dec 8 2026, 4:12 to 5:25 PM PT).

WHAT THIS GUARDS:
  (1) V0 drift refusal: kb/_mapped_remint.v0_check passes the pinned list against a catalog that matches it, and
      refuses one where a pinned title drifted, a pinned id left the catalog, a pinned id was merged away, the pin
      lost an id, or a later alias map moved a pinned id onto a record with another title. A pinned id a later map
      re-keyed is read on its new key (kb/alias_chain.py, never restated).
  (2) The committed pin kb/reference/mapped_mids.json: 563 ids and the DENT nursing/LVN part (564), 8,672 eligible
      courses, the era stamp in ALIAS_MAPS, the six rulings, and the decisions marked as Sky's default.
  (3) The split rules exactly as #4419 states them (TOP for DENT M1105, the title for COMP M1038).
  (4) V1 conservation on a fixture: every member lands in exactly one part, folded and singly routed members stay on
      the kept id, a member out of #4419's table fails the gate.
  (5) On the committed files: the plan recomputes to the committed dry-run receipt (alias map, new ids, manifest),
      every gate passes, 15 DENT and 35 COMP members take a part, the receipt is a dry run not in ALIAS_MAPS, and each
      split id maps to itself (no kb_curation pair moves).
Run from repo root: python3 tests/mapped_remint_test.py
"""
import copy
import glob
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, os.path.join(ROOT, "kb"))
import _mapped_remint as M  # noqa: E402
import alias_chain as ac  # noqa: E402
import _rekey_kb_curation_supabase as rk  # noqa: E402

results = []


def check(name, cond, why=""):
    results.append((name, bool(cond), why))


# ── (1) V0 drift refusal ─────────────────────────────────────────────────────
pins = M.load_pins(ROOT)
catalog = {r["id"]: {"course_id": r["id"], "common_title": r["title"].rstrip()} for r in pins["mids"]}
check("V0 passes a catalog that matches the pin", M.v0_check(pins, catalog, {}, {}, []) == [],
      str(M.v0_check(pins, catalog, {}, {}, [])[:3]))
first = pins["mids"][0]["id"]
drift = copy.deepcopy(catalog)
drift[first]["common_title"] = "Something Else Entirely"
check("V0 refuses a drifted title", any(first in p and "title" in p for p in M.v0_check(pins, drift, {}, {}, [])))
check("V0 reads a curator's unified_title over the catalog title",
      M.v0_check(pins, drift, {}, {first: {"unified_title": pins["mids"][0]["title"]}}, []) == [])
gone = copy.deepcopy(catalog)
gone.pop(first)
check("V0 refuses a pinned id missing from the catalog", any("not in the catalog" in p for p in M.v0_check(pins, gone, {}, {}, [])))
check("V0 refuses a pinned id merged away",
      any("merged into" in p for p in M.v0_check(pins, catalog, {}, {first: {"merge_into": "XXXX M1001"}}, [])))
short = copy.deepcopy(pins)
short["mids"] = short["mids"][1:]
short["count"] = 563
check("V0 refuses a pin that lost an id", any("not 563 and 1" in p for p in M.v0_check(short, catalog, {}, {}, [])))
moved = copy.deepcopy(catalog)
moved["ZZZZ M1999"] = {"course_id": "ZZZZ M1999", "common_title": "Not the pinned course"}
check("V0 resolves a pinned id through a later map, and refuses when the new key holds another course",
      any("now ZZZZ M1999" in p for p in M.v0_check(pins, moved, {}, {}, [{first: {"new_id": "ZZZZ M1999"}}])))
moved["ZZZZ M1999"]["common_title"] = pins["mids"][0]["title"].rstrip()
check("V0 passes a pinned id a later map re-keyed onto its own course",
      M.v0_check(pins, moved, {}, {}, [{first: {"new_id": "ZZZZ M1999"}}]) == [])

# ── (2) the committed pin ────────────────────────────────────────────────────
pin_applied = not pins["pending_parts"]
check("the pin holds 563 ids and 1 split part (564), or 564 ids once applied",
      pins["count"] == 564 and ((len(pins["mids"]), len(pins["pending_parts"])) == ((564, 0) if pin_applied else (563, 1))))
check("the pin's eligible courses total 8,672", pins["eligible_total"] == 8672 ==
      sum(r["eligible"] for r in pins["mids"]) + sum(p["eligible"] for p in pins["pending_parts"]))
if pin_applied:
    check("the applied part is DENT M1105 [nursing/LVN] as NRSR M1298, joined to the pinned ids",
          [(x["label"], x["id"]) for x in pins["applied_parts"]] == [("DENT M1105 [nursing/LVN]", "NRSR M1298")]
          and pins["mids"][-1] == {"id": "NRSR M1298", "title": "Pharmacology", "eligible": 6, "outlines": 3,
                                   "districts": 3, "split_from": "DENT M1105 [nursing/LVN]"})
else:
    check("the pending part is DENT M1105 [nursing/LVN], its id still to come",
          pins["pending_parts"][0]["label"] == "DENT M1105 [nursing/LVN]" and pins["pending_parts"][0]["id"] is None)
check("the pin's era stamp is a registered map", pins["_ids_current_through"] in ac.ALIAS_MAPS)
check("the pin carries the six rulings and the five decisions as Sky's default",
      len(pins["rulings"]) == 6 and all(d["status"] == M.SKY_DEFAULT for d in pins["decisions"].values())
      and len(pins["decisions"]) == 5)
check("the EMST pair is not in the pin", not ({"EMST M1058", "EMST M1022"} & {r["id"] for r in pins["mids"]}))
check("the parser reads a list row and refuses a broken one",
      M.parse_issue_list("<details>\n```\nAGAB M1086 | Intro | 5 | 3 | 3\nDENT M1105 [nursing/LVN] | Pharmacology | 6 | 3 | 3\n```\n</details>")[1]["part"] == "nursing/LVN")
try:
    M.parse_issue_list("<details>\n```\nAGAB M1086 | Intro | five | 3 | 3\n```\n</details>")
    check("the parser refuses an unreadable row", False)
except ValueError:
    check("the parser refuses an unreadable row", True)

# ── (3) the split rules ──────────────────────────────────────────────────────
check("DENT rule: 1230 and 1201 are nursing/LVN, 1240 dental hygiene, else other",
      [M.dent_part(t) for t in ("1230.20: LVN", "1201.00", "1240.20", "1251.00", "", None)]
      == ["nursing/LVN", "nursing/LVN", "dental hygiene", "other", "other", "other"])
check("COMP rule: c# first, then c++, else C (spaces removed, case folded)",
      [M.comp_part(t) for t in ("C # Programming", "PROGRAMMING IN C++", "C Programming", "Visual C#.NET and C++")]
      == ["C#", "C++", "C", "C#"])

# ── (4) V1 conservation on a fixture ─────────────────────────────────────────
spec = M.SPLITS["DENT M1105"]
fix = [{"college": c, "subject": code.rsplit(" ", 1)[0], "course_number": code.rsplit(" ", 1)[1],
        "control_number": f"CCC{i:09d}", "top_code": {"nursing/LVN": "1230.10", "dental hygiene": "1240.20",
                                                     "other": "1251.00"}[p]}
       for i, (p, (c, code)) in enumerate((p, e) for p, v in spec["parts"].items() for e in v["expect"])]
fix.append({"college": "Butte College", "subject": "NSG", "course_number": "61", "control_number": "CCC900000001",
            "top_code": "1230.10"})
fix.append({"college": "Moorpark College", "subject": "HS", "course_number": "M15", "control_number": "CCC900000002",
            "top_code": "1201.00"})
folds = {"folded": [{"college": "Butte College", "course": "NSG 61", "from_mid": "DENT M1105", "target": "HIT 107 X",
                     "title": "Pharmacology", "target_title": "Pharmacology"}]}
routed = {"CCC900000002": "HIT 107 X"}
rows = M.classify("DENT M1105", fix, folds, routed, {})
parts = {}
for m, p, why, _ in rows:
    parts.setdefault(p, []).append((m["college"], M.code_of(m)))
check("V1 fixture: each member in exactly one part, the folded and routed ones on the kept id",
      len(rows) == len(fix) and sorted(parts[None]) == [("Butte College", "NSG 61"), ("Moorpark College", "HS M15")]
      and all(sorted(parts[p]) == sorted(v["expect"]) for p, v in spec["parts"].items()))
bad = copy.deepcopy(fix)
bad[0]["top_code"] = "1240.20"       # CCSF VOCN 41D read as dental hygiene
rows_bad = M.classify("DENT M1105", bad, folds, routed, {})
check("V1 fixture: a member out of #4419's table moves its part",
      [p for m, p, _, _ in rows_bad if M.code_of(m) == "VOCN 41D"] == ["dental hygiene"])

# ── (5) the committed dry run ────────────────────────────────────────────────
outs = sorted(glob.glob(os.path.join(ROOT, "kb", "mapped_remint_out", "*", "alias_map.json")))
check("a committed dry-run receipt exists", bool(outs))
if outs:
    rp = outs[-1]
    with open(rp, encoding="utf-8") as f:
        receipt = json.load(f)
    with open(os.path.join(os.path.dirname(rp), "split_manifest.json"), encoding="utf-8") as f:
        manifest = json.load(f)
    rel = os.path.relpath(rp, ROOT).replace(os.sep, "/")
    applied = bool(receipt.get("_applied_at"))
    check("the receipt is registered in ALIAS_MAPS only once applied", (rel in ac.ALIAS_MAPS) == applied)
    check("each split id maps to itself, so the chain keeps the stored id",
          all(ac.step(v) == k for k, v in receipt["aliases"].items()) and set(receipt["aliases"]) == set(M.SPLITS))
    check("the Supabase re-key finds no pair to move", rk.load_alias(rp) == {})
    check("the pin and the receipt agree on whether the split is applied", pin_applied == applied)
    if applied:
        kb = os.path.join(ROOT, "kb")
        with open(os.path.join(kb, "coci_minted_courses.json"), encoding="utf-8") as f:
            courses = json.load(f)["courses"]
        with open(os.path.join(kb, "coci_minted_memberships.json"), encoding="utf-8") as f:
            mem = json.load(f)["memberships"]
        with open(os.path.join(kb, "coci_articulations.json"), encoding="utf-8") as f:
            arts = json.load(f)["articulations"]
        new = {"NRSR M1298": ("DENT M1105", "NRSR", 6), "PHMT M1105": ("DENT M1105", "PHMT", 3),
               "COMP M1115": ("COMP M1038", "COMP", 9), "COMP M1116": ("COMP M1038", "COMP", 13)}
        check("applied: each new id is a record stamped from its parent, on its code, with its members",
              all(courses.get(n, {}).get(M.STAMP) == par and courses[n]["subject_4letter"] == code
                  and len(mem.get(n) or []) == k for n, (par, code, k) in new.items()),
              str({n: (courses.get(n, {}).get(M.STAMP), len(mem.get(n) or [])) for n in new}))
        check("applied: the kept ids keep dental hygiene (6 + 26 staying) and C++ (13 + 6 staying)",
              len(mem["DENT M1105"]) == 32 and len(mem["COMP M1038"]) == 19)
        check("applied: Pierce's two articulations moved to NRSR M1298, West LA's RDH stayed",
              sum(1 for a in arts if a.get("course_id") == "NRSR M1298") == 2
              and sum(1 for a in arts if a.get("course_id") == "DENT M1105") == 1)
        check("applied: the live read is committed beside the receipt",
              os.path.exists(os.path.join(os.path.dirname(rp), "fresh_read.json")))
    if not applied:
        plan, deps, refs, honors = M.run(ROOT)
        bad = [k for k, v in plan["validation"].items() if not v.get("pass")]
        check("every dry-run gate passes on the committed files", not bad, str(bad))
        c = plan["validation"]["V1_member_conservation"]["counts"]
        check("V1: 15 DENT M1105 and 35 COMP M1038 members take a part",
              sum(c["DENT M1105"].values()) == 15 and sum(c["COMP M1038"].values()) == 35, str(c))
        check("the recomputed alias map equals the receipt (P1)", plan["alias"] == receipt["aliases"])
        check("the recomputed new ids equal the manifest's",
              {k: a["new_id"] for k, a in plan["allocation"].items()} == manifest["new_ids"])
        check("the recomputed member manifest equals the committed one", plan["manifest"] == manifest["members"])
        check("the honors check finds no H id on either split id",
              not honors["split_ids_with_honors"] and not honors["honors_of_pointing_at_split_ids"])

failed = [r for r in results if not r[1]]
for name, ok, why in results:
    print(("PASS " if ok else "FAIL ") + name + ("" if ok or not why else f" -- {why[:300]}"))
print(f"{len(results) - len(failed)}/{len(results)} passed")
sys.exit(1 if failed else 0)
