#!/usr/bin/env python3
"""The C-ID/CCN pattern folds (S766; Sam, 2026-12-02 3:35 PM PT, COBIx's recommendation approved 4:18 PM PT).

A course built on a C-ID or CCN descriptor whose college never submitted it for C-ID approval folds into that C-ID/CCN
group, not an M-ID; a "with Support" variant stays separate from the base group. kb/reference/cid_pattern_folds.json
holds the folds, kb/cid_pattern_folds.py reads them, kb/_mid_outcomes_compare.py load_members applies them (and
kb/_mid_readiness.py reads members through it), and prototype/ccr_universe.js draws them in SkyView.

WHAT THIS GUARDS (each line names the mutation that turns it red):
  (1) a fold never reads as a C-ID approval: no folded row carries a carrier or approval field, no folded control
      number is a COCI C-ID carrier (column 8 of coci_lookup_data.js), and the reader module never touches the
      carriage flag. Red when a builder adds a carrier field or folds a course COCI already carries;
  (2) folded courses are out of M-ID membership counts: through load_members, each folded course is gone from its
      M-ID and sits in its C-ID group with the fold label. Red when load_members stops calling apply_to_members;
  (3) a "with Support" row is never folded, on build and on read (fixture rows). Red when either guard is removed;
  (4) the label's words are exact in the reader, the committed rows and SkyView. Red on any rewording;
  (5) the committed file: the CSV's 808 folds and 238 person-flagged rows, each still in one list (folded or held, or
      since a refresh landed or left_out), no flagged row folded, every flagged row and every emptied M-ID with a recheck
      date, and nothing unplaced dropped (an unplaced row keeps its place in its list with a null control number). Red
      when a rebuild drops or merges a list;
  (6) a fold that does not apply is listed, never skipped in silence (COBIx's review of #4101): a fixture whose course
      moved yields one row with its reason, and mid_readiness, outline_hunt and statewide_subject_codes each carry
      folds_not_applied. Red when apply_to_members drops a fold unlisted or a status output stops saying the count;
  (7) a refresh follows the re-mints (S879): a course keeps its row under the new number, one already in its C-ID group
      moves to landed, one the members file does not list there moves to left_out with where it is, a second refresh
      changes nothing. Red when a refresh drops a row, guesses a number or applies a re-mint twice. A committed file that
      waits for a refresh is only noted here; the Priority List counts it.
Run from repo root: python3 tests/cid_pattern_folds_test.py
"""
import csv
import importlib.util
import json
import os
import sys
import tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "kb"))
FAILS = []


def check(name, ok, got=None):
    print(("PASS " if ok else "FAIL ") + name + ("" if ok else "  got: %r" % (got,)))
    if not ok:
        FAILS.append(name)


def load(name, path):
    spec = importlib.util.spec_from_file_location(name, os.path.join(ROOT, path))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


import cid_pattern_folds as cpf  # noqa: E402
from _suggest_unclassified import load_js  # noqa: E402

LABEL = "Pattern-folded into ARTS 205, not C-ID approved."
doc = cpf.load(ROOT)
folded, flagged = doc.get("folded") or [], doc.get("flagged_for_review") or []

# (4) the words, exact
check("(4) the label's words are exact", cpf.label("ARTS 205") == LABEL, cpf.label("ARTS 205"))
check("(4) every committed folded row carries its exact label",
      folded and all(r.get("label") == cpf.label(r["target"]) for r in folded),
      [r for r in folded if r.get("label") != cpf.label(r["target"])][:2])
with open(os.path.join(ROOT, "prototype", "ccr_universe.js"), encoding="utf-8") as f:
    ujs = f.read()
check("(4) SkyView says the same words", 'return "Pattern-folded into "+t+", not C-ID approved.";' in ujs)
check("(4) SkyView draws the label on a folded course's row", "m.fold?' <span class=\"chip mut\">'+esc(foldWords(m.fold))" in ujs)

# (1) never a C-ID carrier
CARRIER = ("cid", "c_id", "carrier", "carried", "approved", "approval", "cid_carrier")
check("(1) no folded or flagged row carries a carrier or approval field",
      not [k for r in folded + flagged for k in r if k.lower() in CARRIER])
coci = load_js(os.path.join(ROOT, "coci_lookup_data.js"))
carriers = {r[1] for r in coci["rows"] if r[8]}
check("(1) no folded control number is a COCI C-ID carrier",
      not [r["control_number"] for r in folded if r["control_number"] in carriers])
with open(os.path.join(ROOT, "kb", "cid_pattern_folds.py"), encoding="utf-8") as f:
    src = f.read().split('"""', 2)[2]   # the code, not the docstring that explains the boundary
check("(1) the reader never touches the COCI carriage flag or the carrier list",
      "cid_articulations" not in src and "carrier" not in src.lower(), None)

# (3) "with Support": never folded, on read
fx = {"folded": [
    {"college": "A College", "course": "MATH 1", "title": "College Algebra", "from_mid": "MATH M1", "target": "MATH 150",
     "target_title": "College Algebra"},
    {"college": "A College", "course": "MATH 1S", "title": "College Algebra with Support", "from_mid": "MATH M1",
     "target": "MATH 150", "target_title": "College Algebra"},
    {"college": "B College", "course": "MATH 2", "title": "Algebra", "from_mid": "MATH M2", "target": "MATH 151",
     "target_title": "College Algebra With  Support"}]}
mem = {"MATH M1": [{"college": "A College", "code": "MATH 1"}, {"college": "A College", "code": "MATH 1S"}],
       "MATH M2": [{"college": "B College", "code": "MATH 2"}], "MATH 150": [{"college": "C College", "code": "MATH 9"}]}
out, skipped = cpf.apply_to_members(mem, fx)
check("(6) a fold that applied is not listed as not applied", skipped == [], skipped)
check("(3) a with-Support row stays in its M-ID on read (its title or its target's)",
      [m["code"] for m in out["MATH M1"]] == ["MATH 1S"] and [m["code"] for m in out["MATH M2"]] == ["MATH 2"],
      out)
check("(2) a folded fixture course leaves its M-ID and joins its C-ID group, labeled",
      [(m["code"], m.get("fold_label")) for m in out["MATH 150"]]
      == [("MATH 9", None), ("MATH 1", "Pattern-folded into MATH 150, not C-ID approved.")], out["MATH 150"])
check("(2) the input is not changed", len(mem["MATH M1"]) == 2)
out2, _ = cpf.apply_to_members({"X M1": [{"college": "A College", "code": "X 1"}]},
                               {"folded": [{"college": "A College", "course": "X 001", "from_mid": "X M1", "target": "X 10"}]})
check("(2) an M-ID left with no member carries none (its course matched with the number's zeros out)",
      "X M1" not in out2 and len(out2["X 10"]) == 1, out2)

# (6) a stale fold is listed, never skipped in silence (COBIx's review of #4101): the course has moved from the
# fold's M-ID to another, so the fold does not apply, and apply_to_members names it with its reason.
moved_mem = {"MATH M1": [{"college": "A College", "code": "MATH 7"}],
             "MATH M9": [{"college": "A College", "code": "MATH 1"}]}
out3, skipped3 = cpf.apply_to_members(moved_mem, {"folded": [fx["folded"][0]]})
check("(6) ⭐ a fold whose course moved yields one listed row, not a silent no-op",
      skipped3 == [{"college": "A College", "course": "MATH 1", "from_mid": "MATH M1", "target": "MATH 150",
                    "why": "the course is no longer under MATH M1"}], skipped3)
check("(6) …and moves nothing", out3 == moved_mem, out3)
check("(6) the summary a status output carries: the count and up to 3 examples",
      cpf.summary(skipped3 * 5) == {"n": 5, "examples": skipped3 * 3} and cpf.summary([]) == {"n": 0, "examples": []})
gone = cpf.apply_to_members({"MATH M2": []}, {"folded": [fx["folded"][0]]})[1]
check("(6) a fold whose M-ID is gone from the members is listed too", [x["why"] for x in gone]
      == ["its M-ID MATH M1 is not in the members file"], gone)

# (3) "with Support": never folded, on build
B = load("build_cid_pattern_folds", "kb/_build_cid_pattern_folds.py")
cols = ["label", "tier", "recommended_fold", "person_decision", "person_flags", "college", "course", "title", "units",
        "top", "current_mid", "target_group", "target_system", "target_group_title"] + list(B.EVIDENCE) + ["evidence_basis"]
some = folded[0] if folded else {"college": "Los Angeles Pierce College", "course": "ANML SC 520", "title": "Beef Production",
                                 "from_mid": "AGAS M1052", "target": "AG-AS 108 L", "target_title": "Beef Cattle Science"}
with tempfile.TemporaryDirectory() as tmp:
    path = os.path.join(tmp, "fx.csv")
    with open(path, "w", encoding="utf-8", newline="") as f:
        w = csv.DictWriter(f, fieldnames=cols)
        w.writeheader()
        base = {c: "" for c in cols}
        w.writerow(dict(base, tier="strong", recommended_fold="yes", person_decision="no", college=some["college"],
                        course=some["course"], title=some["title"], units="3", current_mid=some["from_mid"],
                        target_group=some["target"], target_system="C-ID", target_group_title=some["target_title"]))
        w.writerow(dict(base, tier="strong", recommended_fold="yes", person_decision="no", college=some["college"],
                        course="MATH 26S", title="College Algebra for Liberal Arts with Support", units="4",
                        current_mid=some["from_mid"], target_group="MATH 151", target_system="C-ID",
                        target_group_title="College Algebra"))
        w.writerow(dict(base, tier="review", recommended_fold="no (review tier or person decision)", person_decision="no",
                        college=some["college"], course="ZZ 1", title="Z", current_mid=some["from_mid"],
                        target_group="ZZ 100", target_system="C-ID"))
    built = B.build(path, ROOT)
check("(3) a with-Support row recommended for a fold is never folded on build",
      [r["course"] for r in built["folded"]] == [some["course"]]
      and [r["course"] for r in built["with_support_never_folded"]] == ["MATH 26S"], built["counts"])
check("(5) a review-tier row gets no row", "ZZ 1" not in [r["course"] for r in built["folded"] + built["flagged_for_review"]])

# (2) on the committed members: folded courses are out of M-ID counts
C = load("mid_outcomes_compare", "kb/_mid_outcomes_compare.py")
not_applied = []
members, _ = C.load_members(ROOT, not_applied=not_applied)
listed = {(x["college"], x["course"]) for x in not_applied}
check("(6) load_members hands its caller the folds not applied, each with its reason",
      all(x.get("why") and x.get("from_mid") for x in not_applied), not_applied[:3])
for out_path in ("kb/status/mid_readiness.json", "kb/status/outline_hunt.json", "kb/status/statewide_subject_codes.json"):
    with open(os.path.join(ROOT, out_path), encoding="utf-8") as f:
        got = json.load(f).get("folds_not_applied")
    check("(6) %s says how many folds were not applied" % out_path, got == cpf.summary(not_applied), got)
missing, stayed = [], []
for r in folded:
    if (r["college"], r["course"]) in listed:
        continue                        # not applied and said so, checked under (6)
    key = cpf.course_key(r["college"], r["course"])
    if any(cpf.course_key(m["college"], m["code"]) == key for m in members.get(r["from_mid"], [])):
        stayed.append(r["course"])
    if not any(m.get("fold") == r["target"] and cpf.course_key(m["college"], m["code"]) == key
               for m in members.get(r["target"], [])):
        missing.append(r["course"])
check("(2) no folded course counts toward its old M-ID through load_members", folded and not stayed, stayed[:5])
check("(2) every folded course counts in its C-ID group through load_members, labeled", not missing, missing[:5])
emptied = [e["mid"] for e in doc.get("emptied_mids") or []]
check("(2) an emptied M-ID has no member entry left", not [k for k in emptied if members.get(k)])

# (5) the committed file
c = doc.get("counts") or {}
landed, left_out = doc.get("landed") or [], doc.get("left_out") or []
check("(5) every one of the CSV's 808 folds and 238 flagged rows is still in one list",
      len(folded) + len(flagged) + len(landed) + len(left_out) == 808 + 238
      and (c.get("folded"), c.get("flagged_for_review"), c.get("landed"), c.get("left_out"))
      == (len(folded), len(flagged), len(landed), len(left_out)), c)
check("(5) the person-flagged rows sit under their own key, none folded",
      flagged and not ({(r["college"], r["course"]) for r in flagged} & {(r["college"], r["course"]) for r in folded}),
      len(flagged))
check("(5) a row that left a list says why, and a landed one names its C-ID group",
      all(r.get("why") for r in left_out) and all(r.get("target") for r in landed))
check("(5) no folded row is a With Support title", not [r for r in folded if cpf.is_support(r["title"], r["target_title"])])
check("(5) every flagged row and every emptied M-ID has its recheck date",
      all(r.get("recheck_on") == "2026-12-09" for r in flagged + (doc.get("emptied_mids") or [])))
check("(5) every folded row is dated and ruled", all(r.get("folded_on") == "2026-12-02" and r.get("ruled_by") == "Sam Lee"
                                                     for r in folded))
unplaced = {(u["college"], u["course"]) for u in doc.get("unplaced") or []}
nulls = {(r["college"], r["course"]) for r in folded + flagged if not r.get("control_number")}
check("(5) an unplaced row keeps its place with a null control number, and is listed with its reason",
      unplaced == nulls and all(u.get("reason") for u in doc.get("unplaced") or []), (sorted(unplaced), sorted(nulls)))
check("(5) the source CSV is named with its sha256", len((doc.get("_source") or {}).get("sha256") or "") == 64)

# (7) a refresh follows the re-mints
era = [{"OLD M1": "NEW M1"}, {"NEW M1": "NEW M2"}]
fx = {"colleges": ["A College", "B College"], "generated_at": "today", "members": {
    "NEW M2": [{"c": 0, "n": "MATH  10", "t": "Follows", "cn": "CCC1"}], "MATH 150": [{"c": 0, "n": "MATH 20", "t": "Landed", "cn": "CCC2"}],
    "KEEP M1": [{"c": 1, "n": "ART 1", "t": "Moved", "cn": "CCC3"}, {"c": 0, "n": "ART 2", "t": "Held", "cn": "CCC4"}]}}


def fold_row(course, mid, cn, **more):
    return dict({"control_number": cn, "college": "A College", "course": course, "title": course, "from_mid": mid,
                 "target": "MATH 150", "target_system": "C-ID", "target_title": "T"}, **more)


mini = {"_source": {}, "_rekeyed_through": ["m0"], "counts": {"with_support_never_folded": 0, "unplaced": 0, "skipped": 0},
        "unplaced": [], "folded": [fold_row("MATH 010", "OLD M1", "CCC1"), fold_row("MATH 20", "GONE M1", "CCC2"),
                                   fold_row("ART 1", "KEEP M1", "CCC3"), fold_row("ART 9", "KEEP M1", None)],
        "flagged_for_review": [fold_row("ART 2", "KEEP M1", "CCC4", person_flags="Honors variant")]}
real = B.load_js, B.load_maps, B.load_index
B.load_js, B.load_maps, B.load_index = lambda path: fx, lambda paths: era[:len(paths)], lambda root: {"NEW M2": "Follows"}
once = B.refresh(mini, chain=["m0", "m1", "m2"])
twice = B.refresh(once, chain=["m0", "m1", "m2"])
B.load_js, B.load_maps, B.load_index = real
check("(7) ⭐ a course follows its M-ID through each re-mint in turn, and its emptied M-ID carries the new number",
      [(r["course"], r["from_mid"]) for r in once["folded"]] == [("MATH 010", "NEW M2")]
      and [x["mid"] for x in once["emptied_mids"]] == ["NEW M2"] and once["_rekeyed_through"] == ["m0", "m1", "m2"], once)
check("(7) ⭐ a course the re-mints put in its C-ID group has landed", [r["course"] for r in once["landed"]] == ["MATH 20"])
check("(7) ⭐ a course the members file does not list there is left out, with where its control number is",
      [r["why"] for r in once["left_out"]] == ["the members file has it at B College ART 1, in KEEP M1",
                                               "not in the members file"], once["left_out"])
check("(7) a held course stays held with its flag", [r["person_flags"] for r in once["flagged_for_review"]] == ["Honors variant"])
check("(7) a second refresh changes nothing, and the first left its input alone", twice == once and len(mini["folded"]) == 4)
now = load_js(os.path.join(ROOT, "unified_courses_members.js"))["members"]
lost = sorted({r["from_mid"] for r in folded + flagged} - set(now))
if lost:  # a re-mint landed since: the Priority List's foldstale job counts it, and no pull request turns red for it
    print("NOTE (7) %d M-IDs in the fold file are gone, for example %s: run python3 kb/_build_cid_pattern_folds.py --refresh"
          % (len(lost), ", ".join(lost[:3])))

print("%d failed" % len(FAILS) if FAILS else "all passed")
sys.exit(1 if FAILS else 0)
