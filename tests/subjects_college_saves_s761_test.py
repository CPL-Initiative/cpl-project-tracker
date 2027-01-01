#!/usr/bin/env python3
"""The Subjects college saves Sam approved at 12:36 PM PT on 2026-12-01 (S761): kb/_file_subjects_college_saves.py,
the three committed CSVs it files from, and what the build does with the saves once the daily sync reads them.

WHAT THIS GUARDS (each a way the approved saves would be lost, widened or misapplied):
  (1) the three CSVs as approved: 24 held-code saves (52 held non-shell courses), Berkeley City's split, 3 Hancock
      course moves, 54 splits (369 noncredit, 249 credit) and 65 near clear-cut saves (1,000 + 173); drop a row and
      a count goes red;
  (2) the filing: 148 rows, the 54 and the 65 on their named noncredit band only, Hancock PHTO's credit band and its
      three course moves, never its noncredit band; Coastline SPED on its noncredit band only; the two holds (CCSF
      HLTH, nothing else beyond Berkeley's clean split) and the five North Orange CE ACAR course moves untouched;
      the filer refuses a credit band for a split, nc:uncategorized for Hancock, and a move on a minted course;
  (3) the sync honors every key with its common code and band, as Sam's, dated 2026-12-01, and nothing reads as
      refused; the credit common code of the 54 splits and of Hancock PHTO is unchanged, and none of the 65 has a
      credit course to change;
  (4) the held list, measured in-test (the committed held file follows the daily sync, so it cannot be the base):
      the saves applied to the committed decisions release the 51 credit ordinary-title courses pinned below and,
      since S763 (Sam, 2026-12-02: course-level saves reach the mint), the three Hancock PHTO noncredit courses by
      their course saves, and since S764 Coastline SPED C022N and Berkeley City MM/DI 550 by their noncredit-band saves,
      so the held count drops by exactly 56; the four PHOT-minted Hancock PHTO
      noncredit courses are not re-minted;
  (5) the SQL: INSERT only under one cohort, its declared-rows line equal to its rows, the rollback deleting that
      cohort alone, and both files current with the CSVs.

The base is the committed decisions less these keys, so the test reads the same before and after the migration
applies and the sync writes them in. Run: python3 tests/subjects_college_saves_s761_test.py
"""
import copy
import csv
import io
import json
import os
import sys
import tempfile
from collections import Counter

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, os.path.join(ROOT, "kb"))
sys.path.insert(0, os.path.join(ROOT, "scripts"))
import _file_subjects_college_saves as F  # noqa: E402
import _file_nc_subject_saves as F758  # noqa: E402
import subject_decisions as sd  # noqa: E402
import _sync_subject_decisions as sync  # noqa: E402
import _held_subject_codes as hsc  # noqa: E402
import _pile_mint_dryrun as pm  # noqa: E402
import supabase_migrate as M  # noqa: E402

FAILS = []


def check(name, cond, why=None):
    print(("PASS " if cond else "FAIL ") + name + ("" if cond or why is None else "  [%s]" % (why,)))
    if not cond:
        FAILS.append(name)


def text(rel):
    with open(os.path.join(ROOT, rel), encoding="utf-8") as f:
        return f.read()


def refused(**csvs):
    try:
        F.plan(**csvs)
    except SystemExit as e:
        return str(e)
    return None


held_csv, splits_csv, ncc_csv = F.read_csv(F.HELD_CSV), F.read_csv(F.SPLITS_CSV), F.read_csv(F.NCC_CSV)
rows = F.plan()
by_key = {r["course_id"]: r for r in rows}
groups = Counter(r["group"] for r in rows)

# (1) The CSVs as approved.
HELD_24 = {
    "SUBJ:allan_hancock|PHTO|credit": "PHOT", "SUBJ:citrus|PHTO|credit": "PHOT",
    "SUBJ:los_angeles_trade_technical|SGNGRPH|credit": "GFCD", "SUBJ:sacramento_city|TAFILM|credit": "FTVE",
    "SUBJ:american_river|TAFILM|credit": "FTVE", "SUBJ:folsom_lake|TAFILM|credit": "FTVE",
    "SUBJ:skyline|ESTI|credit": "COSM", "SUBJ:sacramento_city|FLTEC|credit": "AVIA",
    "SUBJ:glendale_community|FTVM|credit": "FTVE", "SUBJ:mt_san_antonio|ARTC|credit": "GFCD",
    "SUBJ:mt_san_antonio|ARTG|credit": "ARTS", "SUBJ:palomar|ARTI|credit": "ARTS",
    "SUBJ:american_river|ARTNM|credit": "MULT", "SUBJ:college_of_san_mateo|DGME|credit": "MULT",
    "SUBJ:santa_barbara_city|RT|credit": "RADT",
    "SUBJ:coastline_community|SPED|nc:courses-for-persons-with-substantial-disabilities": "DSPN",
    "SUBJ:bakersfield|BSAD|credit": "BUSI", "SUBJ:porterville|CGRA|credit": "MULT",
    "SUBJ:saddleback|CTVR|credit": "FTVE", "SUBJ:golden_west|DART|credit": "MULT",
    "SUBJ:santa_monica|DESIGN|credit": "GFCD", "SUBJ:moorpark|FTMA|credit": "FTVE",
    "SUBJ:college_of_alameda|HLTED|credit": "HLTH", "SUBJ:los_angeles_trade_technical|VISCOM|credit": "GFCD",
}
BERKELEY = {"SUBJ:berkeley_city|MM/DI|credit": "MULT", "SUBJ:berkeley_city|MM/DI|nc:short-term-vocational": "VOCE"}
MOVES = {"CRS:allan_hancock|PHTO|7200": "Digital Photos and the Computer",
         "CRS:allan_hancock|PHTO|7202B": "Digital Photo Editing and Post-Processing",
         "CRS:allan_hancock|PHTO|7204B": "Phonetography"}
hs = [r for r in held_csv if r["group"] == "held_save"]
check("(1) the held saves CSV holds the 24, keyed and coded as approved",
      {r["key"]: r["common_code"] for r in hs} == HELD_24, len(hs))
check("(1) the 24 address 52 held non-shell courses", sum(int(r["held_non_shell"]) for r in hs) == 52)
check("(1) Berkeley City's clean split: credit MULT, Short-term Vocational VOCE",
      {r["key"]: r["common_code"] for r in held_csv if r["group"] == "berkeley_split"} == BERKELEY)
check("(1) the three Hancock PHTO course moves, VOCE, noncredit",
      {r["key"]: r["title"] for r in held_csv if r["group"] == "course_move"} == MOVES
      and all(r["common_code"] == "VOCE" and r["band"] == "N" for r in held_csv if r["group"] == "course_move"))
check("(1) 54 splits", len(splits_csv) == 54, len(splits_csv))
check("(1) the splits by noncredit common code", dict(Counter(r["noncredit_new_common"] for r in splits_csv))
      == {"VOCE": 19, "BSKL": 18, "ESLN": 11, "OLAD": 3, "DSPN": 2, "CTZN": 1})
check("(1) the splits carry 369 noncredit and 249 credit courses",
      (sum(int(r["nc_total"]) for r in splits_csv), sum(int(r["credit_total"]) for r in splits_csv)) == (369, 249))
check("(1) 65 near clear-cut saves", len(ncc_csv) == 65, len(ncc_csv))
check("(1) the 65 carry 1,000 named-category and 173 uncategorized courses",
      (sum(int(r["cat_n"]) for r in ncc_csv), sum(int(r["blank_n"]) for r in ncc_csv)) == (1000, 173))
OVERRIDES = {"SUBJ:san_diego_of_continuing_education|HMDV|nc:short-term-vocational": "PARN",
             "SUBJ:san_diego_of_continuing_education|CEMR|nc:short-term-vocational": "HMEN",
             "SUBJ:san_diego_of_continuing_education|FDNT|nc:short-term-vocational": "HMEN",
             "SUBJ:las_positas|NTUT|nc:short-term-vocational": "BSKL",
             "SUBJ:santa_monica|OCC|nc:courses-for-older-adults": "OLAD"}
ncc_common = {r["key"]: r["new_common"] for r in ncc_csv}
check("(1) Sam's overrides stand as written", all(ncc_common.get(k) == c for k, c in OVERRIDES.items()))
MEDIUM_BSKL = ("city_of_san_francisco|TRST", "santiago_canyon|HSMTH", "santiago_canyon|HSART", "santa_ana|ABE",
               "cuesta|BSNC", "barstow_community|SDEV", "miracosta|HSIFA", "lassen|BS")
check("(1) the 8 Medium BSKL codes read BSKL",
      all(ncc_common.get("SUBJ:%s|nc:elementary-and-secondary-basic-skills" % k) == "BSKL" for k in MEDIUM_BSKL))
s758 = {p["course_id"] for p in F758.plan()}
check("(1) no key repeats one of the S758 saves", not (set(by_key) & s758), sorted(set(by_key) & s758)[:3])

# (2) The filing.
check("(2) 148 rows: 24 held, 2 Berkeley, 3 moves, 54 splits, 65 near clear-cut",
      dict(groups) == {"held_save": 24, "berkeley_split": 2, "course_move": 3, "nc_split": 54,
                       "nc_near_clear_cut": 65}, dict(groups))
check("(2) every row comes from a CSV row, once",
      sorted(by_key) == sorted(r["key"] for r in held_csv + splits_csv + ncc_csv))
for k, common in list(HELD_24.items()) + list(BERKELEY.items()):
    check("(2) %s files %s" % (k, common), k in by_key and by_key[k]["common_code"] == common)
nc_rows = [r for r in rows if r["group"] in ("nc_split", "nc_near_clear_cut")]
check("(2) none of the 54 or the 65 writes a credit or whole band",
      all(r["band"].startswith("nc:") for r in nc_rows) and not any(
          k.startswith("SUBJ:%s|%s|" % (r["slug"], r["code"])) and not k.endswith(r["band"])
          and by_key[k]["field"] == F.SUBJ_FIELD and by_key[k]["band"] in ("credit", "whole")
          for r in nc_rows for k in by_key))
check("(2) no key writes nc:uncategorized", not any(k.endswith("|nc:uncategorized") for k in by_key))
cat_of = sd.read_slugs(ROOT)      # {slug: category}
check("(2) each split and near clear-cut row files its named category",
      all(cat_of.get(by_key[r["key"]]["band"][3:]) == (r.get("category") or r["categories"].rsplit(" ", 1)[0])
          for r in splits_csv + ncc_csv))
check("(2) Hancock PHTO: the credit band PHOT and no noncredit band",
      by_key["SUBJ:allan_hancock|PHTO|credit"]["common_code"] == "PHOT"
      and not any(k.startswith("SUBJ:allan_hancock|PHTO|nc:") for k in by_key))
crs = {k: json.loads(r["value"]) for k, r in by_key.items() if r["field"] == F.CRS_FIELD}
check("(2) the three course moves, VOCE, band N, no M-ID to move from",
      set(crs) == set(MOVES) and all(v["common_code"] == "VOCE" and v["band"] == "N" and v["from_mid"] is None
                                     and v["title"] == MOVES[k] for k, v in crs.items()))
# Which common course each of the four stands on is the College Courses list's to say, and the list follows the common
# courses every night since January 1, 2027: that day 7201B, Basic Digital Photography, came to stand with its credit
# course on ARTS 260 (PHOT M9004 before). The saves move none of them, which is what this file answers for.
MINTED = ("7201B", "7203B", "7205", "7206")
check("(2) the four PHOT-minted Hancock courses stand on a common course and take no move",
      all(F.course_mid("allan_hancock", "PHTO", n) for n in MINTED)
      and not any(k.endswith("|PHTO|" + n) for k in by_key for n in MINTED))
check("(2) Coastline SPED: its noncredit band only",
      [k for k in by_key if k.startswith("SUBJ:coastline_community|SPED|")]
      == ["SUBJ:coastline_community|SPED|nc:courses-for-persons-with-substantial-disabilities"])
check("(2) the CCSF HLTH hold files nothing", not any(k.startswith("SUBJ:city_of_san_francisco|HLTH|") for k in by_key))
committed = sd.read_status(ROOT)
acar = [c for c in committed.get("courses") or [] if c["key"] in F.ACAR_MOVES]
check("(2) the five North Orange CE ACAR moves stand in the committed file, HVAC, a person's",
      len(acar) == 5 and all(c["common_code"] == "HVAC" and c["who"] == "a reviewer" for c in acar))
fwd, rb = text(F.FORWARD), text(F.ROLLBACK)
check("(2) no ACAR course move is filed or named by the SQL",
      not any(k in by_key or k in fwd or k in rb for k in F.ACAR_MOVES))
check("(2) the ACAR code-level save files VOCE on Short-term Vocational",
      by_key["SUBJ:north_orange_continuing_education|ACAR|nc:short-term-vocational"]["common_code"] == "VOCE")
other = {d["key"]: d for d in committed.get("decisions") or []}
other.update({c["key"]: c for c in committed.get("courses") or []})
clash = [k for k in by_key if k in other and (other[k].get("who"), (other[k].get("at") or "")[:10]) != ("Sam", "2026-12-01")]
check("(2) no key is one another person or filing saved first", not clash, clash[:3])

# The mutations that turn the filing red.
sp = copy.deepcopy(splits_csv)
sp[0]["key"] = "SUBJ:%s|%s|credit" % (sp[0]["slug"], sp[0]["code"])
check("(2) red: the filer refuses a credit band for a split", "noncredit band only" in (refused(splits=sp) or ""))
hd = copy.deepcopy(held_csv) + [dict(held_csv[0], key="SUBJ:allan_hancock|PHTO|nc:uncategorized", common_code="VOCE")]
check("(2) red: the filer refuses nc:uncategorized for Hancock PHTO", "move one by one" in (refused(held=hd) or ""))
hd = copy.deepcopy(held_csv) + [dict([r for r in held_csv if r["group"] == "course_move"][0],
                                     key="CRS:allan_hancock|PHTO|7201B", number="7201B")]
check("(2) red: the filer refuses a move on a minted course", "never re-mints" in (refused(held=hd) or ""))
hd = copy.deepcopy(held_csv) + [dict([r for r in held_csv if r["group"] == "course_move"][0], key=F.ACAR_MOVES[0],
                                     slug="north_orange_continuing_education", code="ACAR", number="100")]
check("(2) red: the filer refuses an ACAR course move", "it stands" in (refused(held=hd) or ""))
nc = copy.deepcopy(ncc_csv)
nc[0]["new_common"] = "NOPE"
check("(2) red: the filer refuses a common code that is not canonical", "canonical" in (refused(ncc=nc) or ""))

# (3) The sync honors them.
api = [{"course_id": r["course_id"], "field": r["field"], "value": r["value"], "reviewed_at": "2026-12-01T23:00:00Z",
        "reviewer_label": sync.label_of(F.COHORT)} for r in rows]
shaped = sync.shape(api, slugs=sd.read_slugs(ROOT))
check("(3) the sync reads 145 decisions and 3 course moves, none unreadable",
      shaped["totals"]["decisions"] == 145 and shaped["totals"]["courses"] == 3 and not shaped["unreadable"])
check("(3) every one is Sam's, dated 2026-12-01",
      all(d["who"] == "Sam" and d["at"] == "2026-12-01" for d in shaped["decisions"] + shaped["courses"]))
ours = set(by_key)
base_doc = copy.deepcopy(committed)
base_doc["decisions"] = [d for d in base_doc.get("decisions") or [] if d["key"] not in ours]
base_doc["courses"] = [c for c in base_doc.get("courses") or [] if c["key"] not in ours]
after_doc = copy.deepcopy(base_doc)
after_doc["decisions"] = sorted(after_doc["decisions"] + shaped["decisions"], key=lambda d: d["key"])
after_doc["courses"] = sorted(after_doc["courses"] + shaped["courses"], key=lambda d: d["key"])
tmp = tempfile.mkdtemp()
paths = {}
for name, d in (("base", base_doc), ("after", after_doc)):
    paths[name] = os.path.join(tmp, name + ".json")
    with open(paths[name], "w", encoding="utf-8") as f:
        json.dump(d, f)
canon_doc = json.loads(text(F.CANONICAL))
DB, DA = sd.load(ROOT, canon_doc, path=paths["base"]), sd.load(ROOT, canon_doc, path=paths["after"])
check("(3) none of the keys is refused", not [x for x in DA.refused if x.get("key") in ours],
      [x for x in DA.refused if x.get("key") in ours][:2])


def honored(r):
    if r["field"] == F.CRS_FIELD:
        m = DA.for_course_move(r["slug"], r["code"], r["number"])
        return m and m["common_code"] == r["common_code"] and m["who"] == "Sam"
    if r["band"].startswith("nc:"):
        m = DA.noncredit.get((r["slug"], sd.code_key(r["code"]), r["band"][3:]))
    else:
        m = DA.for_row(r["slug"], r["code"], r["band"])
        m = m if m and not m.get("moved") else None
    return m and m["common_code"] == r["common_code"] and m["who"] == "Sam" and m["at"] == "2026-12-01"


miss = [r["course_id"] for r in rows if not honored(r)]
check("(3) all 145 saves and 3 moves honored with their common code and band", not miss, miss[:3])
titles = json.loads(text("kb/status/local_subject_titles.json"))
trow = {(c["slug"], r[0]): dict(zip(titles["columns"], r)) for c in titles["colleges"] for r in c["rows"]}


def credit_common(D, slug, code):
    rec, _src = D.resolve(slug, code, "credit", trow.get((slug, code)))
    return rec["common_code"] if rec else None


changed = [(r["key"], credit_common(DB, r["slug"], r["code"]), credit_common(DA, r["slug"], r["code"]))
           for r in splits_csv + [{"key": "SUBJ:allan_hancock|PHTO|credit", "slug": "allan_hancock", "code": "PHTO"}]
           if credit_common(DB, r["slug"], r["code"]) != credit_common(DA, r["slug"], r["code"])]
check("(3) the credit common code of the 54 splits and of Hancock PHTO is unchanged", not changed, changed[:3])
check("(3) Hancock PHTO's credit side reads PHOT, now as the college's save",
      DA.resolve("allan_hancock", "PHTO", "credit", trow[("allan_hancock", "PHTO")])[1] == "subject_decision")
check("(3) none of the 65 has a credit course to change",
      all((trow.get((r["slug"], r["code"])) or {}).get("credit_courses", 0) in (0, None) for r in ncc_csv))
check("(3) the 54 splits and the 65 put nothing on the mint's credit path",
      all(DA.for_course(r["slug"], r["code"], sd.CREDIT) == DB.for_course(r["slug"], r["code"], sd.CREDIT)
          for r in nc_rows))

# (4) The held list, measured in-test on the committed inputs.
inp = pm.load_inputs()
reach = set(inp["decision_slugs"].values())
check("(4) the pile mint's slug map reaches every college these saves name (S761: the Subjects file's names)",
      {r["slug"] for r in rows if r["slug"] != "hartnell"} <= reach,
      sorted({r["slug"] for r in rows} - reach)[:5])
idx = json.loads(text("kb/hand_filed_catalogs/courses/index.json"))
check("(4) a filed catalog's slug still wins for its college",
      all(inp["decision_slugs"][sd.college_key(c["college"])] == c["slug"] for c in idx["colleges"] if c.get("slug")))
ruled = tuple(getattr(pm, "RULED_BY_KIND", {}))
plan_b = pm.compute_plan(dict(inp, subject_decisions=DB), "2026-12-01")
plan_a = pm.compute_plan(dict(inp, subject_decisions=DA), "2026-12-01")
held_b = {h["control_number"] for h in hsc.held_of(plan_b, ruled)[0]}
held_a = {h["control_number"] for h in hsc.held_of(plan_a, ruled)[0]}
rel = {e["key"]: e for e in hsc.released_of(plan_a.get("decided")) if e["key"] in ours}
RELEASED = {
    "SUBJ:allan_hancock|PHTO|credit": 5, "SUBJ:american_river|ARTNM|credit": 2, "SUBJ:american_river|TAFILM|credit": 2,
    "SUBJ:bakersfield|BSAD|credit": 1, "SUBJ:citrus|PHTO|credit": 1, "SUBJ:college_of_alameda|HLTED|credit": 1,
    "SUBJ:college_of_san_mateo|DGME|credit": 2, "SUBJ:folsom_lake|TAFILM|credit": 2,
    "SUBJ:glendale_community|FTVM|credit": 3, "SUBJ:golden_west|DART|credit": 1,
    "SUBJ:los_angeles_trade_technical|SGNGRPH|credit": 7, "SUBJ:los_angeles_trade_technical|VISCOM|credit": 1,
    # S863: ARTC 90 Digital Drawing for Commercial Art is a possible match of ARTS M10TC in the files of 2026-12-22,
    # so the mint leaves it for a match (a_strong_or_possible_match) and ARTC releases two courses, not three.
    "SUBJ:moorpark|FTMA|credit": 1, "SUBJ:mt_san_antonio|ARTC|credit": 2, "SUBJ:mt_san_antonio|ARTG|credit": 2,
    "SUBJ:palomar|ARTI|credit": 2, "SUBJ:porterville|CGRA|credit": 1, "SUBJ:sacramento_city|FLTEC|credit": 4,
    "SUBJ:sacramento_city|TAFILM|credit": 3, "SUBJ:saddleback|CTVR|credit": 1, "SUBJ:santa_barbara_city|RT|credit": 1,
    "SUBJ:santa_monica|DESIGN|credit": 1, "SUBJ:skyline|ESTI|credit": 4,
    # S763 (Sam, 2026-12-02, 5:44 AM PT): the pile mint reads course-level saves, so these three release (VOCE).
    "CRS:allan_hancock|PHTO|7200": 1, "CRS:allan_hancock|PHTO|7202B": 1, "CRS:allan_hancock|PHTO|7204B": 1,
    # S764: the pile mint routes a noncredit course by its band's save (for_noncredit_course), so these two release.
    "SUBJ:berkeley_city|MM/DI|nc:short-term-vocational": 1,
    "SUBJ:coastline_community|SPED|nc:courses-for-persons-with-substantial-disabilities": 1,
}
got = {k: e["courses"] for k, e in rel.items()}
check("(4) the saves release the pinned credit ordinary-title courses, key by key", got == RELEASED,
      sorted(set(got.items()) ^ set(RELEASED.items()))[:4])
check("(4) 55 released (51, since S763 the three Hancock course saves, since S764 the two noncredit-band saves, less "
      "ARTC 90 since S863)",
      sum(got.values()) == 55, sum(got.values()))
released_cns = {cn for e in rel.values() for cn in e["control_numbers"]}
check("(4) the held count drops by exactly 55, and the courses that left are the released ones",
      len(held_b) - len(held_a) == 55 and held_b - held_a == released_cns and not (held_a - held_b),
      (len(held_b), len(held_a)))
NC_HELD = {"CCC000582454": "Hancock PHTO 7200", "CCC000608222": "Hancock PHTO 7202B",
           "CCC000588306": "Hancock PHTO 7204B", "CCC000444207": "Coastline SPED C022N"}
HANCOCK_CRS = {"CCC000582454", "CCC000608222", "CCC000588306"}
check("(4) since S763 the three Hancock PHTO noncredit courses leave the held list by their course saves",
      not (HANCOCK_CRS & held_a), sorted(HANCOCK_CRS & held_a))
check("(4) since S764 Coastline SPED C022N leaves the held list by its noncredit-band save (DSPN)",
      "CCC000444207" not in held_a)
check("(4) since S764 Berkeley City MM/DI 550 leaves the held list by its noncredit-band save (VOCE)",
      "CCC000591970" not in held_a)
mid_cns = {"CCC000608028", "CCC000582453", "CCC000582452", "CCC000583582"}


def mentions(plan):
    out = []

    def walk(x):
        if isinstance(x, dict):
            if x.get("control_number") in mid_cns:
                out.append(json.dumps(x, sort_keys=True))
            for v in x.values():
                walk(v)
        elif isinstance(x, list):
            for v in x:
                walk(v)
    walk(plan)
    return sorted(out)


check("(4) the four PHOT-minted Hancock PHTO courses read the same in the plan, saves or not (no re-mint)",
      mentions(plan_a) == mentions(plan_b))

# (5) The SQL.
decl, _rw, why = M.declarations(fwd)
ins = fwd[fwd.index("insert into"):fwd.index("on conflict")]
check("(5) the file lists 148 rows and declares max 148 (an add-only load, Sam 2:59 PM PT)",
      not why and decl == {("public", "kb_curation"): len(rows)} and len(rows) == 148 and ins.count("'%s')" % F.COHORT) == len(rows)
      and fwd.startswith("-- declared-rows: public.kb_curation 148 max\n") and M.max_tables(fwd) == {("public", "kb_curation")}
      and M.insert_only(fwd, M.max_tables(fwd))[1] is None and not M.static_overflow(fwd))
check("(5) the forward file is INSERT only, ON CONFLICT DO NOTHING, no transaction control",
      "on conflict (course_id, field) do nothing;" in fwd and not M.transaction_control(fwd)
      and not any(w in M._code(fwd).lower() for w in ("update ", "delete ", "truncate", "drop ", "alter ")))
check("(5) the rollback deletes the cohort's rows alone and declares the same count",
      M.declarations(rb)[0] == {("public", "kb_curation"): len(rows)}
      and rb.count("delete from public.kb_curation where reviewer_email = '%s'" % F.COHORT) == 1
      and "update " not in rb.lower())
receipt = json.loads(text(F.RECEIPT))
check("(5) the receipt carries the rows' md5, the cohort, and the five ACAR moves by key",
      receipt["rows_md5"] == F.rows_md5(rows) and receipt["cohort_reviewer_email"] == F.COHORT
      and sorted(m["key"] for m in receipt["left_in_place"]["acar_course_moves"]) == sorted(F.ACAR_MOVES))
# The rollback's count follows the runner's apply receipt (load.loaded), once the receipt is on main.
import glob as _g
if _g.glob(os.path.join(ROOT, "kb", "receipts", "migration_s761_subjects_college_saves_*.json")):
    _n, _src = F.applied_count(-1)
    check("(5) the rollback's count is read from the apply receipt's load.loaded", _n == 148 and "apply receipt's loaded" in _src, _src)
for rel_path in F.outputs():
    check("(5) %s is current" % rel_path, F.current(rel_path, text(rel_path)))

print("\n%s" % ("FAILED %d" % len(FAILS) if FAILS else "all passed"))
sys.exit(1 if FAILS else 0)
