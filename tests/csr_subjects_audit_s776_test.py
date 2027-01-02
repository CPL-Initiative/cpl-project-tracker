#!/usr/bin/env python3
"""Guard for the Subjects bot's common-subject audit on the Common Subjects Reference (S776; Sam, 2026-12-06 7:13 AM PT).

  - the five swaps hold (HOTL HOSP, BFIN FINA, DTTC DIET, MDIV MDTC, SHME SMTL), each old code kept in `formerly`;
  - TRVL stays (it prefixes 12 M-IDs: the re-mint playbook's), and the receipt says so;
  - no COBI pick names a retired code, and every pick's code, through recoded(), is a code the table holds;
  - every exhibit row's code (the Dec 4 and Dec 5 filings as filed) is still in the table, as its code or a recorded
    former one; only DTTC (Certified Dietary Manager) is a former one, which the Exhibits filing moves to DIET;
  - the names: BREW, CNMH and UASY MQ-backed with the handbook's name, CNMH not folded into COUN, DSPN's display
    title, the six long names equal to the handbook's keys; CPHT and HLMS kept; PHTC and HSEC not common codes;
  - CCSF's PHTC to PHMT is one INSERT-only row under its own cohort;
  - the TRVL hold's hunt row, and item 3: 61 assigned codes nothing uses hidden from the exhibit pick list.
  - run() widens the pick list only for the Dec 4 and Dec 5 files as filed (COBIx on #4264).
Run: python3 tests/csr_subjects_audit_s776_test.py
"""
import csv
import glob
import json
import os
import sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from hunt_recheck import recheck_ok  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "kb"))
import subject_decisions as SD  # noqa: E402
import _apply_csr_subjects_audit_s776 as A  # noqa: E402
import _exhibit_common_subjects_load as L  # noqa: E402

results = []


def check(name, ok, detail=""):
    results.append(bool(ok))
    print(("ok   " if ok else "FAIL ") + name + ("" if ok else "  " + str(detail)[:400]))


canon = json.load(open(os.path.join(ROOT, "kb", "discipline_canonical_subj4.json"), encoding="utf-8"))
D = canon["disciplines"]
codes = {v["canonical_subj4"] for v in D.values()}
by_code = {v["canonical_subj4"]: k for k, v in D.items()}
former = {h["code"]: k for k, v in D.items() for h in (v.get("formerly") or [])}
receipt = json.load(open(os.path.join(ROOT, "kb", "receipts", "csr_subjects_audit_s776.json"), encoding="utf-8"))
hb = json.load(open(os.path.join(ROOT, "kb", "reference", "mq_handbook_20th.json"), encoding="utf-8"))["disciplines"]

SWAPPED = {"Hotel and Motel Services": ("HOTL", "HOSP"), "Banking and Finance": ("BFIN", "FINA"),
           "Dietetic Technician": ("DTTC", "DIET"), "Marine Diving Technology": ("MDIV", "MDTC"),
           "Sheet Metal": ("SHME", "SMTL")}
RETIRED = {o for o, _n in SWAPPED.values()}

for d, (old, new) in SWAPPED.items():
    e = D.get(d) or {}
    check("%s holds %s, with %s kept in formerly" % (d, new, old),
          e.get("canonical_subj4") == new and any(h.get("code") == old for h in e.get("formerly") or []))
check("no retired code is any discipline's code", not (RETIRED & codes), RETIRED & codes)
check("each code is on one discipline", len(codes) == len(D))

trvl = D.get("Travel Services") or {}
check("Travel Services keeps TRVL", trvl.get("canonical_subj4") == "TRVL")
check("the receipt holds TRVL to TOUR for the re-mint playbook (12 M-IDs)",
      [h["from"] + ">" + h["to"] for h in receipt["held"]] == ["TRVL>TOUR"] and "12 M-ID" in receipt["held"][0]["why"])
# BUSI M9115 became TRVL M9115 on 2026-12-22 (Sam's ruling on the 235 misfiled cards).
check("TRVL prefixes 13 M-IDs today", A.prefixes().get("TRVL") == 13, A.prefixes().get("TRVL"))
check("the receipt's changes are the five swaps",
      sorted((c["from"], c["to"]) for c in receipt["changed"]) == sorted(SWAPPED.values()))

# the local common mappings
picks = SD.read_picks(ROOT)
named = [(p["_file"], p["_line"], (p.get("common_code") or "").strip().upper()) for p in picks]
check("no COBI pick names a retired code", not [x for x in named if x[2] in RETIRED],
      [x for x in named if x[2] in RETIRED])
rec = SD.recoded(ROOT)
check("recoded() sends every retired code to its new one", all(rec.get(o) == n for o, n in SWAPPED.values()), rec)
check("recoded() never sends a code to a retired one", not [k for k, v in rec.items() if v in RETIRED])
check("recoded() leaves HOSP, FINA and DIET where they are (S749's moves reversed)",
      all(c not in rec for c in ("HOSP", "FINA", "DIET")))
moved = receipt["picks_moved"]
check("33 picks moved: HOTL 16, BFIN 11, SHME 5, DTTC 1 (MDIV had none)",
      len(moved) == 33 and sorted({(m["from"], sum(1 for x in moved if x["from"] == m["from"])) for m in moved})
      == [("BFIN", 11), ("DTTC", 1), ("HOTL", 16), ("SHME", 5)])
check("TRVL's two picks stay on TRVL (Saddleback TOUR, Southwestern T&T)",
      sorted(p["local_subject_code"] for p in picks if (p.get("common_code") or "").upper() == "TRVL") == ["T&T", "TOUR"])

# exhibit rows: the filings as filed
ex = {}
for path in sorted(glob.glob(os.path.join(ROOT, "kb", "reference", "exhibits_production_*", "common_subjects.csv"))):
    for r in csv.DictReader(open(path, encoding="utf-8-sig")):
        c = (r.get("final_subject_code") or "").strip().upper()
        if c:
            ex.setdefault(c, set()).add(r.get("title", "").strip())
missing = sorted(c for c in ex if c not in codes and c not in former)
check("every exhibit row's code is in the table, as its code or a recorded former one", not missing, missing)
check("only DTTC is a former code on an exhibit row (Certified Dietary Manager, for the Exhibits filing)",
      sorted(c for c in ex if c not in codes) == ["DTTC"] and ex["DTTC"] == {"Certified Dietary Manager (CDM)"},
      {c: sorted(ex[c]) for c in ex if c not in codes})
check("the loader's Pick List takes a former code only for a filing as filed; a new filing's default refuses it",
      "DTTC" in L.pick_list(former=True) and "DTTC" not in L.pick_list() and "DIET" in L.pick_list())
check("a retired code's refusal names its code now", "DIET" in L.pick_refusal("DTTC"), L.pick_refusal("DTTC"))

# the TRVL hold's hunt row
seeds = json.load(open(os.path.join(ROOT, "kb", "reference", "area_hunt_seeds.json"), encoding="utf-8"))
hr = [r for r in seeds["rows"] if r["id"] == "hunt-subjects-trvl-tour-remint"]
check("the TRVL hold has one Subjects hunt row with a recheck date, the re-mint as its action, and S749 named",
      len(hr) == 1 and hr[0]["owner"].startswith("Subjects") and recheck_ok(hr[0], "2026-12-13")
      and hr[0]["frees"] == {"n": 12, "what": "M-IDs"} and "coursecontrolnumber_remint" in hr[0]["actions"][0]
      and "S749" in hr[0]["reason"] and receipt["held"][0].get("hunt_row", "").startswith("hunt-subjects-trvl-tour-remint"))

# item 3: hidden from the exhibit pick list
hid = sorted(c for c in codes if D[by_code[c]].get("exhibit_pick_hidden"))
# A code a local mapping takes after the audit comes back: Citrus EOPS (#4296, MAPPED_SINCE), Southwestern AMR's
# APPL (S777, Sam's WEXP cleanup of 2026-12-07, MAPPED_SINCE_WEXP), and Palomar CMPST's and Orange Coast CFT's PLST (Sam,
# 2027-01-01, 8:14 PM PT, "Yes all" to the 391 listings, MAPPED_SINCE_JAN1). A filing's pick comes back too: ADDS, SHPB
# and UASY (the Dec 6 corrections) and HLMS (the Dec 7 emergency-preparedness corrections). Counted from the module.
back = set(getattr(A, "MAPPED_SINCE", ())) | set(A.MAPPED_SINCE_WEXP) | set(A.MAPPED_SINCE_JAN1)
picked = set(A.PICKED_BY_A_FILING)
check("the hidden codes are the 64 less the codes a filing picks (%s) and the codes a local mapping takes since (%s)"
      % (", ".join(sorted(picked)), ", ".join(sorted(back))),
      len(A.HIDE_64) == 64 and hid == sorted(A.HIDE) and len(hid) == 64 - len(picked) - len(back) == 57
      and {"APPL", "EOPS", "PLST"} <= back and {"ADDS", "SHPB", "UASY", "HLMS"} <= picked
      and not ((picked | back) & set(hid)), (len(hid), len(A.HIDE_64)))
check("the list names MDTC, not MDIV", "MDTC" in A.HIDE_64 and "MDIV" not in A.HIDE_64)
check("every hidden code is still in the table, as an assigned code", all(D[by_code[c]]["source"] == "assigned" for c in hid))
loc = json.load(open(os.path.join(ROOT, "kb", "status", "local_subject_titles.json"), encoding="utf-8"))
ci, cs = loc["columns"].index("common"), loc["columns"].index("common_source")
mapped = {(r[ci], r[cs] in ("person", "statewide_filing")) for c in loc["colleges"] for r in c["rows"] if r[ci]}
# A pick, a rule or the subject map reaches the page by pull request, which brings the code back with it. What a person
# files arrives with the daily build on any day (PLST, January 2, 2027), so until the code is brought back its refusal
# must say how.
ours, filed_by_a_person = {c for c, p in mapped if not p} & set(hid), {c for c, p in mapped if p} & set(hid)
check("no hidden code is the common code of a pick, a rule or the subject map", not ours, ours)
check("a hidden code a person files a college's code under (%s) is refused with the way to bring it back"
      % (", ".join(sorted(filed_by_a_person)) or "none today"),
      all("set exhibit_pick_hidden to null" in L.pick_refusal(c) for c in filed_by_a_person),
      {c: L.pick_refusal(c) for c in filed_by_a_person})
check("PLST, which two colleges' listings take, is on a new filing's Pick List", "PLST" in L.pick_list())
filed = set(ex)
for path in glob.glob(os.path.join(ROOT, "kb", "reference", "exhibits_production_*", "subject_corrections.csv")):
    filed |= {(r.get("new_code") or "").strip().upper() for r in csv.DictReader(open(path, encoding="utf-8-sig"))}
check("no hidden code is one an exhibit filing writes", not (set(hid) & filed), set(hid) & filed)
check("a new filing's Pick List leaves the hidden codes out, and the filings as filed keep them",
      not (set(hid) & L.pick_list()) and set(hid) <= L.pick_list(former=True, hidden=True))
check("a hidden code is refused with its reason, never dropped", "hidden from the exhibit pick list" in L.pick_refusal("FLMT"))

# names
for code in ("BREW", "CNMH", "UASY"):
    e = D[by_code[code]]
    check("%s is MQ-backed with the handbook's name" % code, e.get("mq_backed") is True and e.get("mq_name") in hb)
check("CNMH is its own code, not folded into COUN", by_code.get("CNMH") != by_code.get("COUN") and "COUN" in codes)
check("DSPN keeps its code, titled Specialized Instruction (DSPS): Noncredit",
      D[by_code["DSPN"]].get("display_title") == "Specialized Instruction (DSPS): Noncredit")
for code in ("EOPS", "DRAF", "HSDR", "LSKL", "PEDS", "WEXP"):
    e = D[by_code[code]]
    check("%s carries its 20th-edition name" % code, e.get("mq_name") in hb and e["mq_name"] != by_code[code])
check("DIET reads Dietetic Technician, not Dietetics", by_code.get("DIET") == "Dietetic Technician"
      and "Dietetics" not in by_code.get("DIET", ""))
check("CPHT and HLMS stay; PHTC and HSEC are no discipline's code",
      {"CPHT", "HLMS"} <= codes and not ({"PHTC", "HSEC"} & codes))

# CCSF PHTC
sql = open(os.path.join(ROOT, "kb", "migrations", "2026-12-06_s776_ccsf_phtc_pharmacy.sql"), encoding="utf-8").read()
check("CCSF's PHTC to PHMT is one INSERT-only row under its own cohort",
      "-- declared-rows: public.kb_curation 1" in sql and "SUBJ:city_of_san_francisco|PHTC|credit" in sql
      and '"common_code":"PHMT"' in sql and "subjects-s776-csr-audit@bot" in sql
      and "on conflict (course_id, field) do nothing" in sql and "update " not in sql.lower().split("insert")[1])
check("PHMT is Pharmacy Technology's code", by_code.get("PHMT") == "Pharmacy Technology")

# a new filing handed to run(rows=...) gets today's pick list; only the Dec 4 and Dec 5 files read from disk are widened
new_pick = L.run_pick(rows=[{"title": "x"}])
check("run(rows=...) checks a new filing against today's list: no retired or hidden code",
      "DTTC" not in new_pick and "FLMT" not in new_pick and "DIET" in new_pick and new_pick == L.pick_list())
check("run() widens only for the Dec 4 and Dec 5 files as filed", L.run_pick() == L.pick_list(former=True, hidden=True))
check("run() keeps a pick list it is given", L.run_pick(rows=[], pick={"ABCD"}) == {"ABCD"})

fail = results.count(False)
print("\n%d/%d checks passed" % (len(results) - fail, len(results)))
sys.exit(1 if fail else 0)
