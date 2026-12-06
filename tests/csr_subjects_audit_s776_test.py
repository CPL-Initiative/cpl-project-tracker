#!/usr/bin/env python3
"""Guard for the Subjects bot's common-subject audit on the Common Subjects Reference (S776; Sam, 2026-12-06 7:13 AM PT).

  - the five swaps hold (HOTL HOSP, BFIN FINA, DTTC DIET, MDIV MDTC, SHME SMTL), each old code kept in `formerly`;
  - TRVL stays (it prefixes 12 M-IDs: the re-mint playbook's), and the receipt says so;
  - no COBI pick names a retired code, and every pick's code, through recoded(), is a code the table holds;
  - every exhibit row's code (the Dec 4 and Dec 5 filings as filed) is still in the table, as its code or a recorded
    former one; only DTTC (Certified Dietary Manager) is a former one, which the Exhibits filing moves to DIET;
  - the names: BREW, CNMH and UASY MQ-backed with the handbook's name, CNMH not folded into COUN, DSPN's display
    title, the six long names equal to the handbook's keys; CPHT and HLMS kept; PHTC and HSEC not common codes;
  - CCSF's PHTC to PHMT is one INSERT-only row under its own cohort.
Run: python3 tests/csr_subjects_audit_s776_test.py
"""
import csv
import glob
import json
import os
import sys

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
check("TRVL prefixes 12 M-IDs today", A.prefixes().get("TRVL") == 12, A.prefixes().get("TRVL"))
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
check("the loader's Pick List takes a former code for a filing as filed, and not for a new one",
      "DTTC" in L.pick_list() and "DTTC" not in L.pick_list(former=False) and "DIET" in L.pick_list(former=False))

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

fail = results.count(False)
print("\n%d/%d checks passed" % (len(results) - fail, len(results)))
sys.exit(1 if fail else 0)
