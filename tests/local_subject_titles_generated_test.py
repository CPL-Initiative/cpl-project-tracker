#!/usr/bin/env python3
"""kb/_build_local_subject_titles.py's generated titles (Sam's standing rule, approved with Subjects job 6, Dec 3, 2026,
12:36 PM PT: "give any code without a printed heading a generated title on the fly, chipped generated, so those codes
never reach the to-check queue").

WHAT THIS GUARDS:
  (1) a code with no printed heading takes a generated title, title_source generated, printed_name still null and
      title_state still the reason the catalog gives none;
  (2) the college's own pattern wins for a code family (Gamma prints NC.ART as Art, so NC.BUS is Business, from the
      other college's BUS); the recommender's title at 80 or more stands as the generated title; a code nothing names
      takes the code itself;
  (3) a printed heading keeps it and takes no generated title; a person's saved title wins over a generated one, and a
      save marked title_generated says so in decision.title_generated;
  (4) no code is left for the to-check queue: every row with no title, no person's title and no Not a subject has one
      (the Subjects page's #commons/subjects/disagree reads these rows, and keeps a not_read one under its
      generated title, per (7));
  (5) two runs write the same bytes;
  (6) the family-letters test: HUMREL fits Human Relations, ECT fits Electronics Technology, BILING does not fit
      Bilingual Education;
  (7) a not_read code keeps title_state not_read under its generated title, and kb/_collect_hunts.py gives it one
      Subjects reader hunt row with a recheck date (Sam, 2026-12-03, 2:56 PM PT, item 3: "Keep not_read codes counted
      in a reader hunt row with a recheck date, so a reader miss doesn't vanish behind a generated title");
  (8) a build without kb/status/local_subject_recommendations.json warns, naming the file (COBIx on #4142).
It goes red if the generated branch is taken out of the builder, if the builder stops flagging a generated code
not_read, or if the hunt collector drops the not_read rows.

Run from repo root: python3 tests/local_subject_titles_generated_test.py
"""
import contextlib
import gzip
import importlib.util
import io
import json
import os
import shutil
import sys
import tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location("lst", os.path.join(HERE, "..", "kb", "_build_local_subject_titles.py"))
lst = importlib.util.module_from_spec(spec)
spec.loader.exec_module(lst)
spec = importlib.util.spec_from_file_location("hunts", os.path.join(HERE, "..", "kb", "_collect_hunts.py"))
hunts = importlib.util.module_from_spec(spec)
spec.loader.exec_module(hunts)

FAILS = []


def check(name, cond):
    print(("PASS " if cond else "FAIL ") + name)
    if not cond:
        FAILS.append(name)


def gz(path, obj):
    with open(path, "wb") as f:
        f.write(gzip.compress(json.dumps(obj).encode("utf-8"), mtime=0))


def fixture(root):
    cat = os.path.join(root, "kb", "hand_filed_catalogs", "courses")
    os.makedirs(cat)
    os.makedirs(os.path.join(root, "kb", "reference"))
    os.makedirs(os.path.join(root, "kb", "status"))
    json.dump({"colleges": [
        {"slug": "alpha", "file": "alpha.json.gz", "college": "Alpha College", "catalog_year": "2026-2027", "read_at": "2026-11-20T10:00:00Z"},
        {"slug": "gamma", "file": "gamma.json.gz", "college": "Gamma College", "catalog_year": "2026-2027", "read_at": "2026-11-20T11:00:00Z"}]},
        open(os.path.join(cat, "index.json"), "w"))
    gz(os.path.join(cat, "alpha.json.gz"), {"rows": [
        {"college": "Alpha College", "subject": "BUS", "subject_name": "Business", "code": "BUS 1", "title": "Intro"},
        {"college": "Alpha College", "subject": "ART", "subject_name": "Art", "code": "ART 1", "title": "Drawing"},
        {"college": "Alpha College", "subject": "ENGL", "subject_name": "English", "code": "ENGL 1", "title": "Composition"}]})
    gz(os.path.join(cat, "gamma.json.gz"), {"rows": [
        {"college": "Gamma College", "subject": "NC.ART", "subject_name": "Art", "code": "NC.ART 1", "title": "Painting"},
        {"college": "Gamma College", "subject": "NC.ENGL", "subject_name": "English", "code": "NC.ENGL 1", "title": "Grammar"},
        {"college": "Gamma College", "subject": "ODD", "code": "ODD 1", "title": "Odd"}]})
    state = {"_built_at": "2026-12-01", "colleges": ["Alpha College", "Gamma College"], "rows": [
        [0, "C1", "BUS", "1", "Intro", 3, "C"], [0, "C2", "ART", "1", "Drawing", 3, "C"], [0, "C3", "ENGL", "1", "Composition", 3, "C"],
        [1, "C4", "NC.ART", "1", "Painting", 0, "N"], [1, "C5", "NC.BUS", "1", "Office Skills", 0, "N"],
        [1, "C6", "ZQX", "1", "Something", 3, "C"], [1, "C7", "ZQY", "1", "Saved One", 3, "C"], [1, "C8", "ZQZ", "1", "Saved Two", 3, "C"]]}
    open(os.path.join(root, "coci_lookup_data.js"), "w").write("window.CPL_COCI_LOOKUP = " + json.dumps(state) + ";\n")
    json.dump({"map": {}}, open(os.path.join(root, "kb", "reference", "subject_discipline_map.json"), "w"))
    json.dump({"disciplines": {"English": {"canonical_subj4": "ENGL"}}}, open(os.path.join(root, "kb", "discipline_canonical_subj4.json"), "w"))
    json.dump({"colleges": [{"slug": "gamma", "rows": [
        {"code": "ODD", "title": {"title": "Odd Studies", "confidence": 85, "from": "other_colleges",
                                  "candidates": [{"title": "Odd Studies", "confidence": 85, "from": ["other_colleges"]}]}}]}]},
        open(os.path.join(root, lst.REC_FILE), "w"))
    json.dump({"decisions": [
        {"key": "SUBJ:gamma|ZQY|credit", "college": "gamma", "code": "ZQY", "band": "credit", "local_title": "Saved Title",
         "common_code": None, "who": "Sam", "at": "2026-12-03T20:36:00Z"},
        {"key": "SUBJ:gamma|ZQZ|credit", "college": "gamma", "code": "ZQZ", "band": "credit", "local_title": "Kept Generated Title",
         "common_code": None, "title_generated": True, "who": "Sam", "at": "2026-12-03T20:37:00Z"}]},
        open(os.path.join(root, "kb", "status", "subject_decisions.json"), "w"))


root = tempfile.mkdtemp()
try:
    fixture(root)
    out = lst.build(root)
    cols = out["columns"]
    by = {c["slug"]: {r[0]: dict(zip(cols, r)) for r in c["rows"]} for c in out["colleges"]}
    G = by["gamma"]
    check("(1) the file carries the generated column", "generated" in cols)
    bus = G["NC.BUS"]
    check("(1) ⭐ a code with no printed heading takes a generated title, title_source generated",
          bool(bus["generated"]) and bus["generated"]["title"] == "Business" and bus["title_source"] == lst.GENERATED)
    check("(1) printed_name stays null and title_state keeps why the catalog gives none",
          bus["printed_name"] is None and bus["title_state"] == "not_in_catalog")
    check("(2) ⭐ the college's own pattern answers first for a code family (NC.ART is Art, so NC.BUS is Business)",
          bus["generated"]["from"] == "college_pattern" and "BUS" in bus["generated"]["why"])
    check("(2) the recommender's title at 80 or more stands as the generated title, with its confidence",
          G["ODD"]["printed_name"] is None
          and G["ODD"]["generated"] == {"title": "Odd Studies", "from": "derived", "why": "the recommender's top title, at 85 of 100", "confidence": 85})
    check("(2) a code nothing names takes the code itself", G["ZQX"]["generated"]["title"] == "ZQX" and G["ZQX"]["generated"]["from"] == "code")
    check("(3) ⭐ a printed heading keeps it and takes no generated title",
          G["NC.ART"]["printed_name"] == "Art" and G["NC.ART"]["generated"] is None and G["NC.ART"]["title_source"] == "course pages")
    check("(3) ⭐ a person's saved title wins over a generated one",
          G["ZQY"]["printed_name"] == "Saved Title" and G["ZQY"]["title_state"] == "person" and G["ZQY"]["generated"] is None
          and not G["ZQY"]["decision"].get("title_generated"))
    check("(3) a save marked title_generated says so in decision.title_generated",
          G["ZQZ"]["printed_name"] == "Kept Generated Title" and G["ZQZ"]["decision"].get("title_generated") is True)
    left = [(s, k) for s, rows in by.items() for k, r in rows.items()
            if not r["printed_name"] and r["title_state"] not in ("person", "not_a_subject") and not r["generated"]]
    check("(4) ⭐ no code is left for the to-check queue", left == [])
    check("(4) the totals count the generated titles by source",
          out["totals"]["generated"] == sum(1 for rows in by.values() for r in rows.values() if r["generated"])
          and out["totals"]["generated_by_from"]["college_pattern"] >= 1 and out["_sources"]["recommendations"] == "kb/status/local_subject_recommendations.json")
    check("(5) two runs write the same bytes", lst.dump(lst.build(root)) == lst.dump(lst.build(root)))
    check("(7) ⭐ a not_read code keeps title_state not_read under its generated title",
          G["ODD"]["title_state"] == "not_read" and G["ODD"]["generated"]["title"] == "Odd Studies")
    with open(os.path.join(root, hunts.SUBJECT_TITLES), "w", encoding="utf-8") as f:
        f.write(lst.dump(out))
    nr = hunts.subject_not_read_rows(root)
    want = sorted((c["slug"], k) for c in out["colleges"] for k, r in by[c["slug"]].items() if r["title_state"] == "not_read")
    check("(7) ⭐ every not_read code has one Subjects reader hunt row",
          want and sorted((x["slug"], x["key"].split("|")[-1]) for x in nr) == want)
    odd = [x for x in nr if x["key"] == "subject_not_read|gamma|ODD"]
    check("(7) the row carries a recheck date 14 days on, its owner, the course count and the generated title as display only",
          len(odd) == 1 and odd[0]["recheck_on"] == hunts.recheck(odd[0]["found_on"], 14) and odd[0]["found_on"] >= "2026-12-03"
          and odd[0]["owner"] == "Subjects area bot" and odd[0]["frees"] == {"n": 1, "what": "courses"}
          and "Odd Studies" in odd[0]["reason"] and "display only" in odd[0]["reason"])
    os.remove(os.path.join(root, lst.REC_FILE))
    err = io.StringIO()
    with contextlib.redirect_stderr(err):
        built = lst.build(root)
    check("(8) a build without the recommendations file warns, naming the file",
          "kb/status/local_subject_recommendations.json is missing" in err.getvalue())
    G2 = {r[0]: dict(zip(cols, r)) for c in built["colleges"] if c["slug"] == "gamma" for r in c["rows"]}
    check("(5) without the recommendations file the build still generates every title", G2["ODD"]["generated"]["title"] and G2["NC.BUS"]["generated"]["title"] == "Business")
finally:
    shutil.rmtree(root)

check("(6) the family-letters test: each word starts on the next letter",
      lst.letters_fit("HUMREL", "Human Relations") and lst.letters_fit("ECT", "Electronics Technology", 2)
      and not lst.letters_fit("BILING", "Bilingual Education") and lst.letters_fit("BILING", "Bilingual"))
print(("FAILED " + str(len(FAILS))) if FAILS else "all passed")
sys.exit(1 if FAILS else 0)
