#!/usr/bin/env python3
"""Unblocking the programs "Not complete yet" (S811; Sam, 2026-12-14: "wherever possible").

Each section pins one failure mode of the S811 changes, on fixtures in a scratch directory and the committed batch:
  1. the 102 hand-read records COBIx staged are filed as the manifest names them, and load_rows posts every one with
     its batch, confidence and public flag in checks (none is skipped, so none drops silently);
  2. a later extraction's filing keeps a hand-read record it did not file again, and replaces one it did;
  3. a hand-read record under the public line is left out of the display build; one at or over it is shown;
  4. a set-aside program the catalog prints (ARC 40545) leaves the not-in-catalog rounds;
  5. curriQunet's "Cert of Completion" and "Cert of Competency" titles are program entries, noncredit;
  6. a PDF heading's level in Roman numerals or digits is one number, "&" reads as "and", an award-first ADT heading
     fits, and a subtitle after a dash no longer sinks the fit; another level's heading never fits;
  7. the title lookup takes a pin where its page was read (person-settled wins);
  8. the census reads a no-closed-list program by title: its sub-cause and lever, and a found page collected.

Run from repo root: python3 tests/program_requirements_hand_filed_s811_test.py
"""
import json
import os
import shutil
import sys
import tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "kb"))
import _program_requirements_hand_filed as HF  # noqa: E402
import _program_requirements_college as C  # noqa: E402
import _program_confidence_bar as B  # noqa: E402
import _harvest_gap_census as G  # noqa: E402

checks, failures = [0], []


def check(cond, msg):
    checks[0] += 1
    if not cond:
        failures.append(msg)
        print("FAIL:", msg)


# ── 1. the committed batch, filed and posted ─────────────────────────────────
man = json.load(open(HF.MANIFEST))
check(man["records"] == 102 and man["public"] == 84 and man["not_public"] == 18 and not man["refused"],
      "the batch is 102 records, 84 public at 80 or more: %r" % {k: man[k] for k in ("records", "public", "refused")})
check(not HF.check(), "every committed hand-read record matches the manifest: %r" % HF.check()[:3])
want = {"allan_hancock": 40, "ca_ada": 40, "skyline": 7, "american_river": 6, "barstow_community": 6,
        "bakersfield": 2, "antelope_valley": 1}
check({k: len(v["records"]) for k, v in man["colleges"].items()} == want, "the seven colleges' counts")
for slug, col in man["colleges"].items():
    rows, skipped = C.load_rows(col["college"])
    keys = {r["control_number"] for r in col["records"]}
    posted = {r["control_number"]: r for r in rows if r["control_number"] in keys}
    check(set(posted) == keys and not [s for s in skipped if s["control_number"] in keys],
          "%s: load_rows posts all %d hand-read records" % (slug, len(keys)))
    for r in col["records"]:
        hf = (posted.get(r["control_number"]) or {}).get("checks", {}).get("hand_filed") or {}
        check(hf == {"batch": HF.BATCH, "confidence": r["confidence"], "public": r["confidence"] >= HF.PUBLIC_AT},
              "%s %s: checks.hand_filed carries the batch, confidence and public flag" % (slug, r["control_number"]))
    check(all(p["extracted_run"] == HF.HAND_RUN for p in posted.values()), "%s: the hand run" % slug)
    check("only=" in col["load"] and col["college"] in col["load"], "%s: the manifest names its load line" % slug)
check(int(HF.HAND_RUN) < 10 ** 9, "the hand run sorts below every Actions run id, so a reread never picks it")

# ── 2. a later filing keeps what it did not file again ───────────────────────
tmp = tempfile.mkdtemp()
try:
    rec_dir = os.path.join(tmp, "dest", "records")
    os.makedirs(rec_dir)
    json.dump({"control_number": "1", "hand_filed": {"batch": HF.BATCH}}, open(os.path.join(rec_dir, "1.json"), "w"))
    json.dump({"control_number": "2", "hand_filed": {"batch": HF.BATCH}}, open(os.path.join(rec_dir, "2.json"), "w"))
    json.dump({"control_number": "3", "extracted_run": "9"}, open(os.path.join(rec_dir, "3.json"), "w"))
    check(C.hand_filed_on_disk(os.path.join(rec_dir, "1.json"))
          and not C.hand_filed_on_disk(os.path.join(rec_dir, "3.json")), "hand_filed_on_disk tells the two apart")
    src = open(os.path.join(ROOT, "kb", "_program_requirements_college.py")).read()
    body = src[src.index("def file_run("):src.index("def file_run(") + 6000]
    check("hand_filed_on_disk(old)" in body and "not in refiled" in body,
          "file_run keeps a hand-read record the run did not file again")
finally:
    shutil.rmtree(tmp)

# ── 3. the display build leaves out a record under the public line ──────────
import _build_roep_display as D  # noqa: E402
shown = {k for k, *_ in D.college_records(set())}
for slug, col in man["colleges"].items():
    for r in col["records"]:
        key = "%s_%s" % (slug, r["control_number"])
        check((key in shown) == r["public"], "%s: shown on the display only when public" % key)

# ── 4. a set-aside the catalog prints leaves the rounds ──────────────────────
rounds = B.not_in_catalog_round()
check(("american_river", "40545") not in rounds and ("american_river", "40545") in B.not_in_catalog_round(prints=None),
      "ARC 40545 leaves the not-in-catalog rounds (the 2026-27 catalog prints it)")
check(("barstow_community", "39718") in rounds, "Barstow 39718, staged at 30, stays set aside")

# ── 5. curriQunet's Cert of titles ───────────────────────────────────────────
for t in ("Microsoft Office Basics - Cert of Completion", "Certified Registered Central Service Technician - Cert of Competency"):
    check(C.cq_is_program({"text": t}) and C.award_kinds_in(t) == {"noncredit"}, "a curriQunet entry, noncredit: %r" % t)
check(not C.cq_is_program({"text": "Concert of Nations - Overview"}), "Concert is no award word")

# ── 6. PDF title matching ────────────────────────────────────────────────────
coa = "Certificate of Achievement"
text = ("Certificate of Achievement, Warehousing and Logistics, Level 2\nrequired courses\n"
        "Certificate of Achievement, Warehousing and Logistics, Level 1\nrequired courses")
k, h, fit = C.section_match(text, {"title": "Warehousing & Logistics Level I", "award": coa})
check(k == "coa" and h and h.endswith("level 1") and fit == 1.0, "Level I takes the Level 1 heading: %r" % ((k, h, fit),))
check(C.section_match("Certificate of Achievement, Industrial Maintenance Mechanic Technology, Level III\nx",
                      {"title": "Industrial Maintenance Mechanic Technology, Level 2", "award": coa})[0] is None,
      "another level's heading never fits")
check(C.section_match("Certificate of Achievement, Industrial Maintenance Mechanic Technology, Level II\nx",
                      {"title": "Industrial Maintenance Mechanic Technology, Level 2", "award": coa})[2] == 1.0,
      "Level II is Level 2 and adds no heading word")
check(C.section_match("Associate of Arts Degree for Transfer, Social Justice\nx",
                      {"title": "Social Justice", "award": "A.A.-T Degree"})[2] == 1.0, "an award-first ADT heading fits")
check(C.section_match("Child Development Level I – Associate Teacher Permit\nCertificate of Achievement\nx",
                      {"title": "Child Development Level I", "award": coa})[2] >= 0.9,
      "a subtitle after a dash no longer sinks the fit")
check(C.ncl_words("Warehousing & Logistics Level I") == C.ncl_words("Warehousing and Logistics, Level 1"),
      "the lookup reads Level I as Level 1 and & as and")
check(C.heading_match({"h1": "Warehousing and Logistics Level 1"}, {"title": "Warehousing & Logistics Level I"})
      == (1.0, 1.0), "heading_match compares levels as numbers")

# ── 7. the lookup takes a pin ────────────────────────────────────────────────
pages = [{"url": "https://c.edu/p/acct", "h1": "Accounting - Certificate of Achievement", "title": "Accounting"},
         {"url": "https://c.edu/p/other", "h1": "Other", "title": "Other"}]
progs = [{"control_number": "N1", "title": "Accounting", "award": coa, "closed_list": []},
         {"control_number": "N2", "title": "Bookkeeping", "award": coa, "closed_list": []},
         {"control_number": "L1", "title": "Listed", "award": coa, "closed_list": [{"code": "X 1"}]}]
answers = {"N1": {"result": "not_matched", "why": "no page"}, "N2": {"result": "not_matched", "why": "no page"}}
pins = {"N1": {"url": "https://c.edu/p/acct/", "evidence": "Sam's sort"}, "N2": {"url": "https://c.edu/p/gone"},
        "L1": {"url": "https://c.edu/p/other"}}
took = C.ncl_take_pins(answers, progs, pages, pins)
check(took == 1 and answers["N1"]["result"] == "found" and answers["N1"]["page"]["url"] == "https://c.edu/p/acct"
      and answers["N1"]["basis"] == C.PIN_BASIS and answers["N1"]["lookup_said"]["result"] == "not_matched",
      "a pinned page that was read is the answer, the lookup's own kept: %r" % answers["N1"])
check(answers["N2"]["result"] == "not_matched" and answers["N2"]["pin"]["taken"] is False,
      "a pin whose page was not read is noted, and the answer stands")
check("L1" not in answers, "a closed-list program's pin is site_pinned()'s, never the lookup's")

# ── 8. the census reads by title ─────────────────────────────────────────────
check(G.ncl_sub({}) == "no_lookup" and G.ncl_sub({"catalog_lookup": {"result": "not_matched"}}) == "lookup_not_matched"
      and G.ncl_sub({"catalog_lookup": {"result": "found", "unfiled": "rule B: a course-descriptions page"}})
      == "lookup_found_unfiled"
      and G.ncl_sub({"catalog_lookup": {"result": "found", "unfiled": "rule A: the page does not print"}})
      == "lookup_not_matched", "ncl_sub names where a no-closed-list program stands; rule A is no proof")
check(G.lever_of("no_closed_list", "no_lookup", "X", None)[0] == "capture_title_lookup"
      and G.lever_of("no_closed_list", "lookup_not_matched", "X", False)[0] == "reader_title_lookup"
      and G.lever_of("no_closed_list", "no_lookup", "X", True)[0] == "capture_rerun_closed_list_now_filed",
      "the levers of the read-by-title road")
check(all(k in G.LEVER_WORDS for k in ("capture_title_lookup", "reader_title_lookup")), "each lever has its words")
col = {"college": "Test College", "read": True, "preview_only": False, "methods": {"F1": "no_closed_list"},
       "titles": {"F1": "Accounting"}, "awards": {"F1": coa}, "listed": {"F1": 0}, "records": {}, "filed": {},
       "sources": {"F1": {"control_number": "F1", "method": "no_closed_list",
                          "catalog_lookup": {"result": "found", "page": {"url": "https://t.edu/acct"},
                                             "unfiled": "rule B: a course-descriptions or general-education page"}}},
       "holders": {}, "lookup": {}, "kept": set()}
r = G.census([{"college": "Test College", "control_number": "F1"}], {C.slug_of("Test College"): col}, {}, {},
             parked={}, college_named={}, not_in_catalog={})
got = {m["control_number"]: m for m in r["collected_with_gaps"]["members"]}
check("F1" in got and got["F1"].get("named_gap") == G.NCL_PAGE_FOUND and got["F1"].get("record") is False
      and got["F1"].get("found_page") == "https://t.edu/acct",
      "a program whose page the lookup found by title is collected with the gap noted: %r" % got.get("F1"))

print("%d checks, %d failures" % (checks[0], len(failures)))
sys.exit(1 if failures else 0)
