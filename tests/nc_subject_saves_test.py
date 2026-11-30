#!/usr/bin/env python3
"""The 2026-11-30 noncredit subject saves (S758, Part 7): kb/_file_nc_subject_saves.py and its committed CSV.

Guards the failure modes: an override saved under its overriding code's category instead of the actual one; a row
that replaces a credit common code losing the code it replaces; a TOP code read; Victor Valley EMC or Sequoias HLTH
saved whole-code (their CPR courses move one at a time); a multi-category, credit-bearing or Workforce Preparation
code counted clear-cut; and the SQL drifting from the CSV it is filed from. The rule checks run on injected rows, so
a nightly change to the Subjects file never fails them.
Run: python3 tests/nc_subject_saves_test.py
"""
import csv
import io
import os
import sys
import tokenize

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
sys.path.insert(0, os.path.join(ROOT, "kb"))
import _file_nc_subject_saves as F  # noqa: E402
import subject_decisions as sd  # noqa: E402

results = []


def check(name, cond, detail=None):
    results.append((name, bool(cond), detail))


rows = F.read_csv()
by = {(r["college"], r["code"]): r for r in rows}
plan = {p["course_id"]: p for p in F.plan(rows)}

# (1) The six overrides: the note's common code, the band the actual category.
SIX = {
    ("college_of_the_siskiyous", "HOSP"): ("VOCE", "courses-for-older-adults"),
    ("crafton_hills", "HSE/N"): ("VOCE", "health-and-safety"),
    ("santa_ana", "SAFE"): ("VOCE", "health-and-safety"),
    ("north_orange_continuing_education", "DAN"): ("OLAD", "health-and-safety"),
    ("crafton_hills", "CIS/N"): ("VOCE", "english-as-a-second-language-esl"),
    ("north_orange_continuing_education", "PSYC"): ("OLAD", "home-economics"),
}
for (slug, code), (common, band) in SIX.items():
    r = by.get((slug, code))
    check("(1) override %s %s saves %s" % (slug, code, common), r and r["new_common"] == common, r)
    k = "SUBJ:%s|%s|nc:%s" % (slug, code, band)
    check("(1) override %s %s keeps its band %s" % (slug, code, band), k in plan and plan[k]["common_code"] == common)

# (2) A row that replaces a credit common code shows both codes, and the two differ.
repl = [r for r in rows if r["existing_common"]]
check("(2) replacements are listed", len(repl) > 0, len(repl))
check("(2) each replacement shows both codes, different",
      all(r["new_common"] and r["existing_common"] != r["new_common"] for r in repl))
check("(2) the SQL header counts the replacements",
      ("%d replace a credit common code" % len(repl)) in open(os.path.join(ROOT, F.FORWARD), encoding="utf-8").read())

# (3) No TOP code is read: no name or string in the builder's code names one.
names = []
with open(os.path.join(ROOT, "kb", "_file_nc_subject_saves.py"), "rb") as f:
    for tok in tokenize.tokenize(f.readline):
        if tok.type in (tokenize.NAME, tokenize.STRING) and not tok.string.startswith(('"""', "'''")):
            names.append(tok.string.strip("\"'").lower())
check("(3) the builder names no TOP field", not any(n in ("top", "top_code", "top_division") or n.startswith("top_")
                                                    for n in names))

# (4) Victor Valley EMC and Sequoias HLTH stay course-level; Cerritos AED is not in this filing.
for k in (("victor_valley", "EMC"), ("college_of_the_sequoias", "HLTH"), ("cerritos", "AED")):
    check("(4) %s %s is not whole-coded" % k, k not in by)
check("(4) no key for a carve-out", not any(p.startswith(("SUBJ:victor_valley|EMC|", "SUBJ:college_of_the_sequoias|HLTH|"))
                                            for p in plan))

# (5) Every key reads as a noncredit save the decisions reader accepts, on a canonical common code.
canon = {v.get("canonical_subj4") for v in F.read_json(F.CANONICAL)["disciplines"].values()}
slugs = set(F.read_json(F.TITLES)["noncredit_slugs"].values())
ok = True
for cid, p in plan.items():
    k = sd.parse_key(cid)
    ok = ok and k is not None and k[2].startswith("nc:") and k[2][3:] in slugs and k[2] != "nc:uncategorized"
    ok = ok and p["common_code"] in canon
check("(5) every key is SUBJ:<college>|<code>|nc:<listed slug> on a canonical code", ok)
check("(5) one key per row", len(plan) == len(rows))

# (6) The SQL, rollback and flags are current with the CSV.
for rel, text in F.outputs().items():
    with open(os.path.join(ROOT, rel), encoding="utf-8") as f:
        check("(6) %s is current" % rel, f.read() == text)
check("(6) the rollback deletes the cohort only",
      "reviewer_email = 'subjects-nc-s758@bot'" in open(os.path.join(ROOT, F.ROLLBACK), encoding="utf-8").read())

# (7) The clear-cut rule, on injected rows.
MQ = {"Short-term Vocational": {"common_code": "VOCE"}, "Health & Safety": {"common_code": "HLSN"},
      "Workforce Preparation": {"common_code": None}, "Courses for Older Adults": {"common_code": "OLAD"},
      "English as a Second Language (ESL)": {"common_code": "ESLN"}, "Home Economics": {"common_code": "HMEN"}}
SLUGS = {c: c.lower().replace(" & ", "-and-").replace(" ", "-").replace("(", "").replace(")", "") for c in MQ}


def row(slug, code, cats, credit=0, title="T", common=None):
    return {"slug": slug, "code": code, "printed_name": title, "credit_courses": credit,
            "noncredit_courses": sum(n for _, n in cats or []) or 1, "categories": cats, "common": common}


inj = [
    row("a", "ONE", [["Short-term Vocational", 4], ["(no category in the export)", 2]]),
    row("a", "TWO", [["Short-term Vocational", 4], ["Health & Safety", 1]]),
    row("a", "ZERO", [["Short-term Vocational", 4], ["Health & Safety", 0]]),
    row("a", "CR", [["Short-term Vocational", 4]], credit=3),
    row("a", "WP", [["Workforce Preparation", 4]]),
    row("a", "SAME", [["Short-term Vocational", 4]], common="VOCE"),
    row("a", "NOTITLE", [["Short-term Vocational", 4]], title=None),
    row("a", "FALSE", [["Short-term Vocational", 4]], common="BUSI"),
    row("victor_valley", "EMC", [["Short-term Vocational", 15]]),
    row("college_of_the_sequoias", "HLTH", [["Short-term Vocational", 2]], common="HLTH"),
] + [row(s, c, [[cat, 2]] if s != "north_orange_continuing_education" else None, title=None)
     for (s, c), (cat, _) in F.OVERRIDES.items()]
saved = (F.title_rows, F.saved_keys)
F.title_rows = lambda: ({"noncredit_mq": MQ, "noncredit_slugs": SLUGS}, inj)
F.saved_keys = lambda: set()
try:
    got = {(r["college"], r["code"]): r for r in F.rebuild()}
finally:
    F.title_rows, F.saved_keys = saved
check("(7) one named category beside uncategorized is clear-cut", ("a", "ONE") in got)
check("(7) a zero-count category is ignored", ("a", "ZERO") in got)
check("(7) two categories are not clear-cut", ("a", "TWO") not in got)
check("(7) a code with a credit course is not clear-cut", ("a", "CR") not in got)
check("(7) Workforce Preparation takes no code", ("a", "WP") not in got)
check("(7) a code already on the proposed common is skipped", ("a", "SAME") not in got)
check("(7) a code with no printed title is left out", ("a", "NOTITLE") not in got)
check("(7) a false friend is replaced and shows both codes",
      got.get(("a", "FALSE"), {}).get("existing_common") == "BUSI" and got[("a", "FALSE")]["new_common"] == "VOCE")
check("(7) the carve-outs are never whole-coded",
      ("victor_valley", "EMC") not in got and ("college_of_the_sequoias", "HLTH") not in got)
check("(7) every override lands, with or without a title or a category in the export",
      all(k in got and got[k]["new_common"] == F.OVERRIDES[k][1] for k in F.OVERRIDES))

failed = [r for r in results if not r[1]]
for name, ok, detail in results:
    print(("PASS " if ok else "FAIL ") + name + ("" if ok or detail is None else "  %r" % (detail,)))
print("%d passed, %d failed" % (len(results) - len(failed), len(failed)))
sys.exit(1 if failed else 0)
