#!/usr/bin/env python3
"""Sam's approved noncredit subject saves of 2026-11-30 (S758, Part 7; #4010): kb/_file_nc_subject_saves.py and the
committed CSV it files from.

Guards the failure modes: the approved list replaced by a rebuild (counts drift from 377 / 2,053 / 75); a row Sam did
not approve filed as his decision (the 104 an earlier rebuild proposed); one of the four special keys filed under the
printed code; Cerritos AED's change written without its before-value or touching another AED band; an override saved
under its overriding code's category; a TOP code read; and the SQL drifting from the CSV.
Run: python3 tests/nc_subject_saves_test.py
"""
import collections
import csv
import io
import json
import os
import re
import sys
import tokenize

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
sys.path.insert(0, os.path.join(ROOT, "kb"))
import _file_nc_subject_saves as F  # noqa: E402
import subject_decisions as sd  # noqa: E402

results = []


def check(name, cond, detail=None):
    results.append((name, bool(cond), detail))


def text(rel):
    with open(os.path.join(ROOT, rel), encoding="utf-8") as f:
        return f.read()


rows = F.read_csv()
plan = {p["course_id"]: p for p in F.plan(rows)}
forward, rollback = text(F.FORWARD), text(F.ROLLBACK)

# (1) The approved list as committed: 377 rows, 2,053 noncredit courses, 75 colleges, the per-code counts.
check("(1) 377 rows", len(rows) == 377, len(rows))
check("(1) 2,053 noncredit courses", sum(int(r["nc_total"]) for r in rows) == 2053)
check("(1) 75 colleges", len({r["college"] for r in rows}) == 75)
want = {"VOCE": 121, "BSKL": 113, "OLAD": 66, "ESLN": 25, "DSPN": 18, "CTZN": 13, "PARN": 11, "HLSN": 5, "HMEN": 5}
got = collections.Counter(r["new_common"] for r in rows)
check("(1) the counts by common code", dict(got) == want, dict(got))
check("(1) 37 rows replace a credit common code, each showing both",
      sum(1 for r in rows if r["existing_common"]) == 37
      and all(r["existing_common"] != r["new_common"] for r in rows if r["existing_common"]))
check("(1) the builder never writes the CSV", "--rebuild" not in text("kb/_file_nc_subject_saves.py")
      and F.CSV_PATH not in F.outputs())

# (2) The four special keys.
SPECIAL = {
    "SUBJ:hartnell|HSE|nc:elementary-and-secondary-basic-skills": "BSKL",
    "SUBJ:glendale_community|RET S|nc:courses-for-older-adults": "OLAD",
    "SUBJ:chabot|HEAG|nc:courses-for-older-adults": "OLAD",
    "SUBJ:cerro_coso_community|EDUC|nc:elementary-and-secondary-basic-skills": "BSKL",
}
for k, common in SPECIAL.items():
    check("(2) %s saves %s" % (k, common), k in plan and plan[k]["common_code"] == common)
for bad in ("SUBJ:glendale_community|RET|", "SUBJ:chabot|HEAGFN|", "SUBJ:chabot|HEAGSW|", "SUBJ:cerro_coso_community|EDUC|credit"):
    check("(2) no key starts %s" % bad, not any(k.startswith(bad) for k in plan))
check("(2) Chabot's glued codes are one save", sorted(plan["SUBJ:chabot|HEAG|nc:courses-for-older-adults"]["csv_codes"])
      == ["HEAG", "HEAGFN", "HEAGSW"])
flags = text(F.FLAGS)
check("(2) Hartnell HSE's IDST cards are flagged for Courses",
      "IDST M9179" in flags and "SUBJ:hartnell|HSE|" in flags)

# (3) Cerritos AED: the Short-term Vocational band only, OLAD to VOCE, guarded, its before-value in the receipt.
check("(3) AED is not among the inserts", not any(k.startswith("SUBJ:cerritos|AED|") for k in plan))
check("(3) the update names the one band", forward.count("SUBJ:cerritos|AED|") == forward.count(F.AED_KEY) >= 2)
check("(3) the update is guarded on OLAD with no revised note",
      "->>'common_code' = 'OLAD' and not (k.value::jsonb ? 'revised')" in forward and '\'"VOCE"\'' in forward)
check("(3) step 1 reads the before-image", "aed_before" in forward and forward.index("aed_before") < forward.index("update public"))
receipt = json.loads(text("kb/migrations/2026-11-30_s758_nc_subject_saves_receipt.json"))
check("(3) the receipt carries the AED before-value", receipt["aed"]["before_value_committed"]["common_code"] == "OLAD"
      and receipt["aed"]["course_id"] == F.AED_KEY)
check("(3) the rollback restores OLAD on that key alone",
      "'\"OLAD\"'" in rollback and F.AED_KEY in rollback and rollback.count("SUBJ:cerritos") == 1)

# (4) None of the 104 rows an earlier rebuild of this PR proposed and Sam did not approve is filed.
NOT_APPROVED = (
    "allan_hancock|BASK", "allan_hancock|ELDN", "allan_hancock|OLDR", "barstow_community|SDEV", "butte|HAL",
    "city_of_san_francisco|APPR", "city_of_san_francisco|ESLA", "city_of_san_francisco|OLAD",
    "city_of_san_francisco|TRST", "college_of_marin|VOCN", "college_of_the_canyons|NC.BCSK",
    "college_of_the_canyons|NC.CUL", "college_of_the_canyons|NC.ESL", "college_of_the_canyons|NC.KPET",
    "college_of_the_canyons|NC.OAD", "college_of_the_canyons|NC.SURV", "college_of_the_desert|ESLN",
    "college_of_the_redwoods|ESL", "college_of_the_redwoods|SR", "crafton_hills|CNA/N", "crafton_hills|ESL/N",
    "cuesta|BSNC", "east_los_angeles|ACAD PR", "east_los_angeles|BSICSKL", "foothill|ALCB", "glendale_community|LLS",
    "glendale_community|PARED", "golden_west|ELL", "las_positas|NESL", "las_positas|NMUS", "las_positas|NTUT",
    "lassen|BS", "los_angeles_city|ESLCVCS", "los_angeles_mission|ACAD PR", "merced|MAT", "merritt|ESOL",
    "miracosta|NCSPC", "mt_san_antonio|BSHS", "mt_san_antonio|ESL", "mt_san_antonio|OAD",
    "north_orange_continuing_education|ABED", "north_orange_continuing_education|BMGR",
    "north_orange_continuing_education|BUSA", "north_orange_continuing_education|BUSN",
    "north_orange_continuing_education|COMP", "north_orange_continuing_education|CRAE",
    "north_orange_continuing_education|DSSS", "north_orange_continuing_education|EDEN",
    "north_orange_continuing_education|ELET", "north_orange_continuing_education|FINC",
    "north_orange_continuing_education|FSRV", "north_orange_continuing_education|IHSS",
    "north_orange_continuing_education|MEDA", "north_orange_continuing_education|MEDO",
    "north_orange_continuing_education|MEOC", "north_orange_continuing_education|MUSC", "orange_coast|ELL",
    "palomar|N BASC", "palomar|N CTED", "palomar|N ESL", "pasadena_city|OLAD", "porterville|VESL", "rio_hondo|NBAS",
    "rio_hondo|NESL", "rio_hondo|NVOC", "riverside_city|SCE", "saddleback|AEBE", "saddleback|CIS", "saddleback|CNA",
    "saddleback|EBIO", "saddleback|SPS", "san_diego_of_continuing_education|ARTX",
    "san_diego_of_continuing_education|AUTO", "san_diego_of_continuing_education|CEMR",
    "san_diego_of_continuing_education|COMM", "san_diego_of_continuing_education|COMP",
    "san_diego_of_continuing_education|FDNT", "san_diego_of_continuing_education|HEAL",
    "san_diego_of_continuing_education|HMDV", "san_diego_of_continuing_education|HSDP",
    "san_diego_of_continuing_education|MUSV", "santa_ana|ABE", "santa_ana|HSART", "santa_ana|HSENG",
    "santa_ana|VAUTO", "santa_ana|VFPA", "santa_barbara_city|CRAO", "santa_barbara_city|CRMO",
    "santa_barbara_city|ECEP", "santa_barbara_city|EHV", "santa_barbara_city|GEDB", "santa_barbara_city|HMEC",
    "santa_rosa_junior|SE", "santiago_canyon|ESL", "santiago_canyon|OAP", "santiago_canyon|VBUS",
    "santiago_canyon|VMED", "ventura|ESL", "victor_valley|CDL", "victor_valley|CORT", "victor_valley|NOTR",
    "victor_valley|PTS", "west_valley|NCGO", "west_valley|NCPE",
)
check("(4) the list of rows not approved holds 104", len(set(NOT_APPROVED)) == 104)
filed = {p["slug"] + "|" + c for p in plan.values() for c in p["csv_codes"]} | {k.split("|", 1)[0][5:] + "|" + k.split("|")[1] for k in plan}
check("(4) none of the 104 is filed", not (set(NOT_APPROVED) & filed), sorted(set(NOT_APPROVED) & filed))
check("(4) the forward SQL names none of them",
      not any(("SUBJ:" + x + "|nc:") in forward for x in NOT_APPROVED))
check("(4) every key comes from a CSV row", all(set(p["csv_codes"]) <= {r["code"] for r in rows} for p in plan.values()))
check("(4) 374 keys", len(plan) == 374, len(plan))

# (8) Cabrillo TEST: excluded by Sam's ruling, flagged as a placeholder, its person's save untouched.
CAB = "SUBJ:cabrillo|TEST|"
check("(8) the CSV still holds the Cabrillo TEST row", any(r["college"] == "Cabrillo College" and r["code"] == "TEST" for r in rows))
check("(8) the exclusion cites Sam's words", "test test is not a subject. flag and exclude it." in F.EXCLUDED[("cabrillo", "TEST")])
check("(8) Cabrillo TEST files no key", not any(k.startswith(CAB) for k in plan))
check("(8) neither the migration nor the rollback names it", CAB not in forward and CAB not in rollback)
check("(8) 376 of the 377 rows file", sum(len(p["csv_codes"]) for p in plan.values()) == 376)
check("(8) the flags name it a placeholder for Courses",
      any(l.startswith("placeholder,INDT M90CA,") and "never count or mint" in l for l in flags.splitlines()))
check("(8) its M-ID is not flagged as a card to move", not any(l.startswith("mid,INDT M90CA,") for l in flags.splitlines()))

# (9) LA Pierce OLD: a guarded UPDATE of the person's save, by Sam's ruling; not inserted.
PK = "SUBJ:los_angeles_pierce|OLD|nc:courses-for-older-adults"
ins = forward[forward.index("insert into"):forward.index("on conflict")]
check("(9) Pierce OLD is not among the inserts", PK not in ins)
check("(9) the update sets OLAD and keeps the title",
      "jsonb_build_object('common_code', 'OLAD'" in forward and "->>'local_title' = 'Older Adults'" in forward)
check("(9) the update is guarded on no code and no revised note",
      "coalesce(k.value::jsonb->>'common_code', '') = ''" in forward and forward.count("not (k.value::jsonb ? 'revised')") == 2)
check("(9) the revised note names Sam's ruling", "good to use olad on pierce" in forward)
check("(9) step 1 reads Pierce's before-image", forward.index("pierce_before") < forward.index("Step 2b"))
check("(9) the receipt carries the before-value", receipt["pierce"]["before_value_committed"]["local_title"] == "Older Adults"
      and receipt["pierce"]["course_id"] == PK)
check("(9) the rollback drops the code and note on that key alone",
      "- 'common_code' - 'revised'" in rollback and rollback.count(PK) == 1)
check("(9) Pierce OLD's cards are flagged for Courses", "ENGL M90EQ" in flags and PK in flags)

# (5) The six overrides keep their band the actual category.
SIX = {("college_of_the_siskiyous", "HOSP"): ("VOCE", "courses-for-older-adults"),
       ("crafton_hills", "HSE/N"): ("VOCE", "health-and-safety"),
       ("santa_ana", "SAFE"): ("VOCE", "health-and-safety"),
       ("north_orange_continuing_education", "DAN"): ("OLAD", "health-and-safety"),
       ("crafton_hills", "CIS/N"): ("VOCE", "english-as-a-second-language-esl"),
       ("north_orange_continuing_education", "PSYC"): ("OLAD", "home-economics")}
for (slug, code), (common, band) in SIX.items():
    k = "SUBJ:%s|%s|nc:%s" % (slug, code, band)
    check("(5) override %s" % k, k in plan and plan[k]["common_code"] == common)

# (6) No TOP code is read: no name or string in the builder's code names one.
names = []
with open(os.path.join(ROOT, "kb", "_file_nc_subject_saves.py"), "rb") as f:
    for tok in tokenize.tokenize(f.readline):
        if tok.type == tokenize.NAME:
            names.append(tok.string.lower())
        elif tok.type == tokenize.STRING and not tok.string.startswith(('"""', "'''")):
            names.append("str:" + tok.string.strip("\"'").lower())
# "p" is the M-ID member file's TOP field, "top" the course file's, "topmap" the member file's TOP lookup.
check("(6) the builder names no TOP field", not any(n in ("top", "top_code", "topmap", "str:top", "str:p", "str:topmap")
                                                    or n.startswith(("top_", "str:top_")) for n in names))

# (7) Keys the decisions reader accepts, canonical codes, the person-held keys left to the person, files current.
canon = {v.get("canonical_subj4") for v in F.read_json(F.CANONICAL)["disciplines"].values()}
slugs = set(F.read_json(F.TITLES)["noncredit_slugs"].values()) - {"uncategorized"}
check("(7) every key is SUBJ:<college>|<code>|nc:<listed slug> on a canonical code",
      all((sd.parse_key(k) or (0, 0, ""))[2][3:] in slugs and p["common_code"] in canon for k, p in plan.items()))
check("(7) the read-back expects 373 inserted and both updates",
      "expect cohort_rows 373" in forward and "pierce_common OLAD" in forward and "aed_common VOCE" in forward)
check("(7) the INSERT holds 373 rows", forward[forward.index("insert into"):forward.index("on conflict")].count("'subjects-nc-s758@bot')") == 373)
for rel, t in F.outputs().items():
    if rel != F.FLAGS:
        check("(7) %s is current" % rel, text(rel) == t)
# The flags file is the record of November 30, for a person: the cards the saves pointed at that day. The course list
# follows the common courses every night since January 1, 2027, so a new build would name that day's cards instead.
record = list(csv.DictReader(io.StringIO(text(F.FLAGS))))
named = {k for r in record for k in re.findall(r"SUBJ:.*?\|nc:[a-z-]+", " ".join(r.values()))}
saved = set(plan) | {F.AED_KEY}   # the 373 rows it adds, and the Cerritos row it updates
check("(7) the flags record of November 30 stands whole, and every key it names is one the saves file",
      len(record) == 1811 and named and named <= saved, sorted(named - saved)[:3])

failed = [r for r in results if not r[1]]
for name, ok, detail in results:
    print(("PASS " if ok else "FAIL ") + name + ("" if ok or detail is None else "  %r" % (detail,)))
print("%d passed, %d failed" % (len(results) - len(failed), len(failed)))
sys.exit(1 if failed else 0)
