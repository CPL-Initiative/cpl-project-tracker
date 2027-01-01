#!/usr/bin/env python3
"""An exhibit keeps its common name when its title's spacing is corrected in MAP (S880, 2026-12-28).

kb/unified_titles.json keeps each title as MAP spelled it the day it was named. The spacing is corrected in MAP (Sam,
2026-12-15: "flag the leading and trailing stuff so i can correct on map"), and by December 28 that had cost 76 exhibits
their common name on the site and their place in kb/exhibits_adoption.json, while the auditor's list of titles to name
held none of them. Every reader now looks a title up one way: title_lookup and find_title in kb/_exhibit_title_spacing.py.

  the daily build   a corrected doubled space, tab, line break, non-breaking space or space after a bracket still finds
                    the name, a title only partly corrected does too, and its exhibit is in the adoption file;
  the collision     titles alike but for spacing that name different credentials each keep their own name, share none,
                    and are printed with their count;
  the auditor       its titles to name are exactly the ones the build cannot name, a collision included;
  the others        the classifier, the nightly fold, the decision apply, the pair re-point and the side by side;
  the real files    no title in the newest articulations is without a name while another spacing of it has one.
  the issuer        a named issuer is never hidden by a blank record of the same confidence.

Reads the repository and writes only under a temporary folder. Imports the daily build (openpyxl).
Run from repo root: python3 tests/exhibit_names_survive_spacing_test.py
"""
import contextlib
import io
import json
import os
import sys
import tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "kb"))
sys.path.insert(0, ROOT)
import _audit_exhibits as audit  # noqa: E402
import _build_exhibits_review as review  # noqa: E402
import _build_side_by_side as sides  # noqa: E402
import _cer_decision_apply as decisions  # noqa: E402
import _fold_unclassified as fold  # noqa: E402
import classify_exhibits as classifier  # noqa: E402
import excel_to_dashboard as gen  # noqa: E402
import exhibit_repoint as repoint  # noqa: E402
from _exhibit_title_spacing import find_title, keys_by_spelling, normalize_title, title_lookup  # noqa: E402

results = []


def check(name, cond, detail=""):
    results.append(bool(cond))
    print(("PASS " if cond else "FAIL ") + name + ((" — " + str(detail)[:400]) if (detail != "" and not cond) else ""))


def build_kb(titles, creds=None):
    """The daily build's own lookup over a made-up reference: ((lookup, issuers), what it printed)."""
    with tempfile.TemporaryDirectory() as tmp:
        os.makedirs(os.path.join(tmp, "kb"))
        for name, obj in (("unified_titles.json", titles), ("credentials.json", creds or {})):
            with open(os.path.join(tmp, "kb", name), "w", encoding="utf-8") as f:
                json.dump(obj, f, ensure_ascii=False)
        was, out = (gen.SCRIPT_DIR, gen._CREDENTIAL_KB_CACHE), io.StringIO()
        gen.SCRIPT_DIR, gen._CREDENTIAL_KB_CACHE = tmp, None
        try:
            with contextlib.redirect_stdout(out):
                kb = gen._load_credential_kb()
        finally:
            gen.SCRIPT_DIR, gen._CREDENTIAL_KB_CACHE = was
    return kb, out.getvalue()


def name_of(raw, kb):
    got = gen._classify_exhibit(raw, *kb)
    return got["unified_title"] if got["is_classified"] else None


def entry(name, **kw):
    return dict({"unified_title": name, "confidence_title": 0.9, "quality_flag": None}, **kw)


# ── the daily build ───────────────────────────────────────────────────────────────────────────────────────────────
# the title as it was named, the title MAP has now, its common name
CORRECTED = [
    ("a doubled space corrected", "AP:  Human Geography", "AP: Human Geography", "AP Human Geography"),
    ("a tab corrected", "ADJU 222\tProfiling Terrorism", "ADJU 222 Profiling Terrorism", "Profiling Terrorism"),
    ("a line break corrected", "CLEP Human Growth &\nDevelopment", "CLEP Human Growth & Development", "CLEP Human Growth and Development"),
    ("a non-breaking space corrected", "CLEP French\u00a0Language", "CLEP French Language", "CLEP French Language: Level 1"),
    ("a space after a bracket corrected", "Refrigerant Training ( AC/R 036 C)", "Refrigerant Training (AC/R 036 C)",
     "Refrigerant Certification"),
    ("a space at the end corrected", "Trailing Title ", "Trailing Title", "The Trailing Credential"),
    ("a doubled space corrected and the tab left in", "SPAN 103\tSpanish 3 - Industry  Certification",
     "SPAN 103\tSpanish 3 - Industry Certification", "Intermediate Spanish 1"),
    ("a doubled space added in MAP", "Medical Assisting Certificate", "Medical Assisting  Certificate", "Medical Assistant"),
]
TITLES = {old: entry(name) for _, old, _, name in CORRECTED}
KB, printed = build_kb(TITLES)
for what, old, now, name in CORRECTED:
    check("build: %s, and the title keeps its name" % what, name_of(now, KB) == name, name_of(now, KB))
    check("build: %r, as it was named, still finds it" % old, name_of(old, KB) == name, name_of(old, KB))
check("build: a title the reference does not hold stays without a name", name_of("Never Named", KB) is None
      and name_of("", KB) is None and name_of(None, KB) is None)
check("build: with no collision it says so", "Exhibit titles alike but for spacing and named differently: 0\n" in printed, printed)

# An exact key is never replaced: the clean title has a name of its own, whichever key comes first in the file.
for order in (("A  B", "A B"), ("A B", "A  B")):
    kb, _ = build_kb({k: entry("Same", confidence_title=0.5 if k == "A B" else 0.9) for k in order})
    check("build: a key keeps its own entry (%s first)" % repr(order[0]), kb[0]["A B"]["confidence_title"] == 0.5
          and kb[0]["A  B"]["confidence_title"] == 0.9, kb[0])

# End to end: MAP's rows through the adoption build, then the adoption file.
COLS = ["College", "ExhibitID", "Exhibit Title", "s3", "Articulation College", "Course", "Credit Recommendation",
        "Collaborative Type", "TOP Code", "CID Number", "s10", "s11", "s12", "CPL Type Description"]


def map_row(eid, title, college):
    got = dict.fromkeys(COLS, "")
    got.update({"College": college, "ExhibitID": eid, "Exhibit Title": title, "Articulation College": college, "Course": "GEOG 101",
                "Credit Recommendation": "3 units in GEOG 101", "CPL Type Description": "Standardized Assessment"})
    return [got[c] for c in COLS]


was = gen._CREDENTIAL_KB_CACHE
gen._CREDENTIAL_KB_CACHE = KB
try:
    with contextlib.redirect_stdout(io.StringIO()):
        cards = gen._build_statewide_adoption([], [map_row("MAPSAS-AHG4-1-001", "AP: Human Geography", "Clovis Community College"),
                                                   map_row("MAPSAS-AHG4-2-001", "AP:  Human Geography", "Chaffey College")],
                                              {c: i for i, c in enumerate(COLS)}) or []
finally:
    gen._CREDENTIAL_KB_CACHE = was
check("adoption: the corrected title and the old one are one card", [(c["unified_title"], c["is_classified"], len(c["exhibit_ids"])) for c in cards]
      == [("AP Human Geography", True, 2)], [(c["unified_title"], c["is_classified"]) for c in cards])
held = review.adoption_file({"exhibits": cards}, {}, {}, set())["credentials"]
check("adoption: the adoption file lists both exhibits under the name", [x[0] for x in held.get("AP Human Geography", {}).get("x", [])]
      == ["MAPSAS-AHG4-1-001", "MAPSAS-AHG4-2-001"], held)

# ── the collision ─────────────────────────────────────────────────────────────────────────────────────────────────
TWO = {"Welding  1": entry("Welding Fundamentals"), "Welding\t1": entry("Pipe Welding"), "Other  Title": entry("Other")}
kb, printed = build_kb(TWO)
check("collision: each exact title keeps its own name", (name_of("Welding  1", kb), name_of("Welding\t1", kb)) == ("Welding Fundamentals", "Pipe Welding"))
check("collision: no shared spelling is added", "Welding 1" not in kb[0] and name_of("Welding 1", kb) is None, name_of("Welding 1", kb))
check("collision: the build prints the count and the titles", "named differently: 1\n" in printed and "'Welding  1' → Welding Fundamentals" in printed
      and "'Welding\\t1' → Pipe Welding" in printed and "Other" not in printed, printed)
check("collision: the titles beside it still find their names", name_of("Other Title", kb) == "Other")
kb, printed = build_kb({**TWO, "Welding 1": entry("Welding 1")})
check("collision: a clean title with a name of its own answers for its own spelling", name_of("Welding 1", kb) == "Welding 1"
      and name_of("Welding  1", kb) == "Welding Fundamentals" and "named differently: 1\n" in printed, printed)

# ── the auditor's list of titles to name ──────────────────────────────────────────────────────────────────────────
for label, titles in (("corrected titles", TITLES), ("a collision", TWO)):
    kb, _ = build_kb(titles)
    seen = [t for row in CORRECTED for t in row[1:3]] + ["Welding 1", "Welding  1", "Other Title", "Never Named"]
    want = sorted(t for t in seen if name_of(t, kb) is None)
    check("auditor: with %s, its list is what the build cannot name" % label, audit.unclassified_map_titles(seen, titles) == want,
          (audit.unclassified_map_titles(seen, titles), want))

# ── the classifier ────────────────────────────────────────────────────────────────────────────────────────────────
check("classifier: a corrected title is not sent to be named again", classifier.unseen_titles(["AP: Human Geography", "Never Named"], TITLES) == ["Never Named"],
      classifier.unseen_titles(["AP: Human Geography", "Never Named"], TITLES))
reviewed = {"AP:  Human Geography": entry("AP Human Geography", reviewed_at="2026-06-01", reviewed_by="map@rccd.edu")}
added = classifier.merge_results([{"raw_title": "AP: Human Geography", "unified_title": "Human Geography", "confidence_title": 0.8,
                                   "issuing_agency": None, "confidence_issuer": 0.5, "confidence_trainer": 0.5}], {}, reviewed, {}, "a model")
check("classifier: a name a person reviewed stands under the corrected spelling", added == 0 and list(reviewed) == ["AP:  Human Geography"], reviewed)

# ── the nightly fold ──────────────────────────────────────────────────────────────────────────────────────────────
PERSON = {"reviewed_by": "map@rccd.edu", "reviewed_at": "2026-12-20T10:00:00+00:00"}
draft = {"AP:  Human Geography": entry("Human Geography", classified_by="claude-batch", classified_at="2026-05-20", reviewed_by=None, reviewed_at=None)}
clean, skip, supersede, revise, stale, conflict = fold.classify({"AP: Human Geography": dict(unified_title="AP Human Geography", **PERSON)}, draft)
check("fold: a save under the corrected spelling re-points the draft named under the old one", not clean and [r["disagreeing"] for r in supersede]
      == [["AP:  Human Geography"]], (clean, supersede))
clean, skip, *_ = fold.classify({"AP: Human Geography": dict(unified_title="Human Geography", **PERSON)}, draft)
check("fold: a save that agrees with the old spelling's name adds no second key", not clean and len(skip) == 1, (clean, skip))
ripples = fold.articulation_ripples(supersede, {"articulations": [{"exhibit_title": "AP:  Human Geography", "unified_title": "Human Geography"},
                                                                  {"exhibit_title": "Other", "unified_title": "Other"}]})
check("fold: the articulations under the old spelling move with it", [(r["idx"], r["want"]) for r in ripples] == [(0, "AP Human Geography")], ripples)

# ── the decision apply, which asks what the fold would re-point ───────────────────────────────────────────────────
check("decision apply: a draft under the old spelling is found", decisions.machine_draft_state("AP: Human Geography", "Human Geography", draft) is None,
      decisions.machine_draft_state("AP: Human Geography", "Human Geography", draft))
check("decision apply: a title nobody named is still refused", "no kb/unified_titles.json entry" in (decisions.machine_draft_state("Never Named", "X", draft) or ""))

# ── the pair re-point ─────────────────────────────────────────────────────────────────────────────────────────────
ut = {"Welding ( AWS)  Cert": entry("Welding", source_exhibit_ids=["MAPICI-W-1-001"])}
arts = [{"exhibit_id": "MAPICI-W-1-001", "exhibit_title": "Welding ( AWS)  Cert", "unified_title": "Welding", "course_id": "WELD 1", "issuing_agency": "AWS"},
        {"exhibit_id": "MAPICI-W-2-001", "exhibit_title": "Welding (AWS) Cert", "unified_title": "Welding", "course_id": "WELD 1", "issuing_agency": "AWS"}]
index = repoint.Index(ut, {}, arts)
check("re-point: an exhibit under the corrected spelling counts as one of the title's", index.ids_of == {"Welding ( AWS)  Cert": {"MAPICI-W-1-001", "MAPICI-W-2-001"}},
      dict(index.ids_of))
creds = {"Welding": [{"issuing_agency": "AWS"}], "AWS Welder": [{"issuing_agency": "AWS", "confidence_issuer": 1.0}]}
move = {"action": "repoint", "exhibit_id": "MAPICI-W-1-001", "local_title": "Welding (AWS) Cert", "from": "Welding", "to": "AWS Welder"}
_, _, _, undo, report = repoint.apply_rows([move], ut, creds, arts, slash_plan={})
check("re-point: a title is held while an exhibit under its corrected spelling stays", not report["applied"] and "shared with 1 exhibit" in report["held"][0]["why"], report)
ut2, _, arts2, undo, report = repoint.apply_rows([move, dict(move, exhibit_id="MAPICI-W-2-001")], ut, creds, arts, slash_plan={})
check("re-point: with both moving, the link and both articulations move together", ut2["Welding ( AWS)  Cert"]["unified_title"] == "AWS Welder"
      and list(ut2) == list(ut) and [a["unified_title"] for a in arts2] == ["AWS Welder"] * 2, (ut2, arts2, report))

# ── the side by side ──────────────────────────────────────────────────────────────────────────────────────────────
real_load = sides.load
FILES = {"kb/exhibits_adoption.json": {"credentials": {}}, "kb/unified_titles.json": TITLES,
         "kb/coci_articulations.json": {"articulations": [{"exhibit_id": "MAPSAS-AHG4-1-001", "exhibit_title": "AP: Human Geography", "unified_title": None}]}}
EMPTY = {"courses": {}, "descriptors": [], "links": {}, "certs": {}, "held": []}
try:
    sides.load = lambda rel: FILES.get(rel) or (dict(EMPTY, courses=[]) if rel == "kb/reference/ccn_courses.json" else EMPTY)
    row = sides.build_exhibits()["exhibits"]["MAPSAS-AHG4-1-001"]
finally:
    sides.load = real_load
check("side by side: a corrected title takes the reference's name", row["c"] == "AP Human Geography", row)

# ── the real files ────────────────────────────────────────────────────────────────────────────────────────────────
with contextlib.redirect_stdout(io.StringIO()):
    kb = gen._load_credential_kb()
reference = json.load(open(os.path.join(ROOT, "kb", "unified_titles.json"), encoding="utf-8"))
lookup, clashes = title_lookup(reference)
spelled = keys_by_spelling(reference)
statewide = review.load_js(os.path.join(ROOT, "statewide_data.js"))
listing = json.load(open(os.path.join(ROOT, "kb", "coci_articulations.json"), encoding="utf-8"))["articulations"]
titles = {"statewide_data.js": {t for x in statewide["exhibits"] for t in list(x.get("raw_titles") or []) + [r.get("title") for r in x.get("exhibit_records") or []] if t},
          "kb/coci_articulations.json": {a["exhibit_title"] for a in listing if a.get("exhibit_title")}}
for where, have in titles.items():
    # A collision's spelling names nothing until a person settles it: the build prints it and the auditor lists it.
    lost = sorted(t for t in have if name_of(t, kb) is None and normalize_title(t) in spelled and normalize_title(t) not in clashes)
    print("  %s: %d titles, %d without a name, %d of them named under another spacing" % (where, len(have), sum(name_of(t, kb) is None for t in have), len(lost)))
    check("real: %s holds titles" % where, len(have) > 1000, len(have))
    check("real: in %s no title is without a name while another spacing of it has one" % where, not lost, lost[:5])
print("  titles alike but for spacing: %d groups, %d of them named differently" % (sum(len(k) > 1 for k in spelled.values()), len(clashes)))
check("real: every title in the reference finds its own entry", all(find_title(lookup, k) is e for k, e in reference.items()))

# --- An issuer a person named is never hidden by a blank record of the same confidence (S881, 2026-12-31) ----------------
# The build takes one record a title. A blank sorted before a name, so 64 titles read no issuer though a curator had named it.
def picks(records_by_title):
    return {t: r.get("issuing_agency") for t, r in build_kb({}, records_by_title)[0][1].items()}


def rec(name, confidence):
    return {"issuing_agency": name, "confidence_issuer": confidence}


got = picks({"tie": [rec(None, 1.0), rec("AAG", 1.0)], "spaces": [rec("  ", 1.0), rec("AAG", 1.0)], "surer blank": [rec("AAG", 0.4), rec(None, 0.9)],
             "two names": [rec("Beta", 1.0), rec("Alpha", 1.0)], "blank alone": [rec(None, 1.0)]})
check("issuer: at the same confidence the named record is taken, not the blank one", got["tie"] == "AAG", got["tie"])
check("issuer: a record of spaces counts as blank", got["spaces"] == "AAG", got["spaces"])
check("issuer: a surer record still comes first, a blank one included", got["surer blank"] is None, got["surer blank"])
check("issuer: two named records keep their order", got["two names"] == "Alpha", got["two names"])
check("issuer: a title whose one record is blank stays blank", got["blank alone"] is None, got["blank alone"])
records = json.load(open(os.path.join(ROOT, "kb", "credentials.json"), encoding="utf-8"))
real = picks(records)
hidden = sorted(t for t, rs in records.items() if rs and not (real[t] or "").strip()
                and any((r.get("issuing_agency") or "").strip() and (r.get("confidence_issuer") or 0) == max((q.get("confidence_issuer") or 0) for q in rs)
                        for r in rs))
check("real: no title reads a blank issuer while a record of the same confidence names one", not hidden, hidden[:5])

print(f"{sum(results)}/{len(results)} passed")
sys.exit(0 if all(results) else 1)
