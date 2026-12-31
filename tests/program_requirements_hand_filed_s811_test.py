#!/usr/bin/env python3
"""Unblocking the programs "Not complete yet" (S811; Sam, 2026-12-14: "wherever possible").

Each section pins one failure mode of the S811 changes, on fixtures in a scratch directory and the committed batch:
  1. the 102 hand-read records COBIx staged are filed as the manifest names them, and load_rows posts every one with
     its batch, confidence and public flag in checks (none is skipped, so none drops silently);
  2. a later extraction's filing keeps a hand-read record it did not file again, and replaces one it did;
  3. every hand-read record is in the display build with its reader's own confidence as its bar, one under the line of
     80 with its flag too (S880; Sam, 2026-11-28, no hard gate keeps data out), and another program's page is still
     refused;
  4. a set-aside program the catalog prints (ARC 40545) leaves the not-in-catalog rounds;
  5. curriQunet's "Cert of Completion" and "Cert of Competency" titles are program entries, noncredit;
  6. a PDF heading's level in Roman numerals or digits is one number, "&" reads as "and", an award-first ADT heading
     fits, and a subtitle after a dash no longer sinks the fit; another level's heading never fits;
  7. the title lookup takes a pin where its page was read (person-settled wins);
  8. the census reads a no-closed-list program by title: its sub-cause and lever, and a found page collected.
  9. the second batch (S819; Sam, 2026-12-16): the inventory-only programs found in their catalogs after all are filed
     as their manifest names them, every one posts with its batch, confidence and public flag, the programs the ask
     lists and no staged record covers are left out with their reason, and the first batch's rows keep their batch;
 10. the list of batches is the manifests on disk (S880; COBIx on #5700), so no batch is left out of --check --all, and
     a new batch says its own hand run and handoff in its staged folder;
 11. a number an earlier read filed is refused, unless the staged folder names it and its file is an empty read: no course,
     no outcome of the program or of a course and no career. The manifest then keeps that file whole (S880; COBIx on #5716).

Run from repo root: python3 tests/program_requirements_hand_filed_s811_test.py
"""
import glob
import hashlib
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

# ── 3. the display build shows every hand-read record, with its reader's confidence ──
import _build_roep_display as D  # noqa: E402
check(B.READER_LINE == HF.PUBLIC_AT and B.NO_SUBJECT == HF.NO_SUBJECT and B.READER_LOW in B.FLAG_WORDS
      and B.NO_SUBJECT in B.FLAG_WORDS, "the bar's line and flag are the filers' own, and each flag has its sentence")
work = {k: (path, filed) for k, path, filed, _ in D.college_records(set())}
shown = set(work)
hand = {k: v for k, v in work.items() if isinstance(v[1].get("hand_filed"), dict)}
on_file = 0
for path in glob.glob(os.path.join(C.COLLEGE_DIR, "*", "records", "*.json")):
    with open(path, encoding="utf-8") as fh:
        text = fh.read()
    on_file += '"hand_filed"' in text and isinstance(json.loads(text).get("hand_filed"), dict)
check(on_file == len(hand) and on_file > 500, "every hand-read record on file is in the build (%d of %d)" % (len(hand), on_file))
under = [k for k, (_, f) in hand.items() if f["hand_filed"]["public"] is False]
check(len(under) > 100, "the build holds the records under the line (%d)" % len(under))
wrong = []
# A record a later read emptied of another program's courses (S880) has no list to check: the one flag it carries says that
# the college's catalog does not print the program, in place of the flag that asks for a check against the catalog.
GONE = {code for code, _ in B.NOT_IN_CATALOG.values()} | {B.RETIRED_CAL_GETC}
for key, (path, filed) in hand.items():
    own, got = filed["hand_filed"]["confidence"], D.bar_of_filed(path, filed)
    bar, codes = got[B.BAR], [f["code"] for f in got[B.FLAGS]]
    low = [f["words"] for f in got[B.FLAGS] if f["code"] == B.READER_LOW]
    computed = B.assess(filed, D.source_of(path, filed), holders=D.holders_of(path), college=key.rsplit("_", 1)[0])
    emptied = filed["record"]["blocks"] == [] and len(codes) == 1 and codes[0] in GONE
    if not (bar["value"] == own and bar.get("machine_value", "none kept") == computed[B.BAR]["value"]
            and bar.get(B.HAND_READ) == {"confidence": own, "batch": filed["hand_filed"]["batch"]}
            and (len(low) == 1 and (" %d of 100" % own) in low[0] if own < B.READER_LINE and not emptied else not low)
            and (B.NO_SUBJECT in codes) == (B.NO_SUBJECT in filed["hand_filed"]["flags"])
            and codes[-len(computed[B.FLAGS]) or len(codes):] == [f["code"] for f in computed[B.FLAGS]]):
        wrong.append((key, own, bar, codes))
check(not wrong, "each hand-read record's bar is its reader's confidence, flagged under the line: %r" % wrong[:3])
check(all([f["code"] for f in D.bar_of_filed(*hand[k])[B.FLAGS]] for k in under), "no record under the line shows without a flag")
person = {"checked": True, "checked_by": "a@college.edu", "checked_at": "2026-12-28T01:00:00Z"}
for key in under[:1]:
    said, plain = D.bar_of_filed(*hand[key], person)[B.BAR], D.bar_of_filed(*hand[key])[B.BAR]
    check(said["value"] == B.CONFIRM_BAR and B.HAND_READ in plain
          and all(said.get(k) == plain.get(k) for k in ("machine_value", B.HAND_READ)),
          "a person's confirm raises a record under the line and keeps the reader's score and the computed one: %r" % said)
    check(D.bar_of_filed(*hand[key], {"checked": True, "checked_by": "cohort@bot"})[B.BAR]["value"] == plain["value"],
          "a cohort's check raises nothing")
# A scratch college: a record under the line shows; one read from the page another program was read from, placing none of
# its own list, is that program's page and stays out, whatever its reader's confidence.
tmp, kept_dir = tempfile.mkdtemp(), D.COLLEGE_RECORDS
try:
    folder = os.path.join(tmp, "t_college")
    os.makedirs(os.path.join(folder, "records"))
    json.dump({"college": "T College", "catalog_year": "2026-2027"}, open(os.path.join(folder, "capture.json"), "w"))
    json.dump([{"control_number": "7", "title": "Welding", "award": "A.S. Degree", "source": {"url": "https://t.edu/welding"}},
               {"control_number": "8", "title": "Nursing", "award": "A.S. Degree", "source": {"url": "https://t.edu/welding"}}],
              open(os.path.join(folder, "sources.json"), "w"))

    def file(cn, placed, conf):
        json.dump({"college": "T College", "control_number": cn, "title": "T" + cn, "award": "A.S. Degree", "error": None,
                   "source_url": "https://t.edu/" + cn, "extracted_run": "20261228",
                   "score": {"coverage": {"placed": placed, "listed": 4, "share": placed / 4, "none_placed": not placed,
                                          "pass": bool(placed)}, "invented": {"pass": True},
                             "arithmetic": {"pass": True, "status": "equal"}},
                   "hand_filed": {"batch": "t", "confidence": conf, "public": conf >= HF.PUBLIC_AT, "flags": []},
                   "record": {"program": {"measure": "units"}, "blocks": [{"rule": "all", "courses": []}]}},
                  open(os.path.join(folder, "records", cn + ".json"), "w"))
    file("6", 4, 50)
    file("7", 4, 90)
    file("8", 0, 50)
    file("9", 0, 50)
    D.COLLEGE_RECORDS = tmp
    got = {k: D.bar_of_filed(p, f) for k, p, f, _ in D.college_records(set())}
    check(sorted(got) == ["t_college_6", "t_college_7", "t_college_9"],
          "under the line shows, another program's page is refused: %r" % sorted(got))
    six = got.get("t_college_6") or {B.BAR: {}, B.FLAGS: []}
    check(six[B.BAR].get("value") == 50 and [f["code"] for f in six[B.FLAGS]] == [B.READER_LOW], "the low bar and its flag: %r" % six)
    p8 = os.path.join(folder, "records", "8.json")
    refused = D.bar_of_filed(p8, json.load(open(p8)))
    check(refused["refused"] and refused[B.BAR]["value"] == 0, "a refused record stays 0, whatever its reader's confidence")
finally:
    D.COLLEGE_RECORDS = kept_dir
    shutil.rmtree(tmp)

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

# ── 9. the second batch: the inventory-only programs found in their catalogs ─
m2 = json.load(open(HF.manifest_path(HF.MATCHES)))
recs2 = [r for c in m2["colleges"].values() for r in c["records"]]
check(m2["batch"] == HF.MATCHES != HF.BATCH and not HF.check(HF.manifest_path(HF.MATCHES)),
      "every committed record of the second batch matches its manifest")
held2 = [r for r in recs2 if HF.NO_SUBJECT in r["flags"]]
check(m2["records"] == len(recs2) and m2["public"] == sum(1 for r in recs2 if r["public"])
      and m2["at_or_over_public_line"] == sum(1 for r in recs2 if r["confidence"] >= HF.PUBLIC_AT)
      and m2["held_from_public_by_flag"] == sum(1 for r in held2 if r["confidence"] >= HF.PUBLIC_AT)
      and all(r["public"] == (r["confidence"] >= HF.PUBLIC_AT and r not in held2) for r in recs2)
      and m2["not_public"] == len(recs2) - m2["public"] and m2["with_outcomes"] == sum(1 for r in recs2 if r["outcomes"])
      and not m2["refused"], "the second manifest's counts are its records' own")
check(m2["listed"] == m2["records"] + len(m2["left_out"]) and all(x.get("why") for x in m2["left_out"]),
      "every program the ask lists is filed or left out with its reason: %r" % ((m2["listed"], len(m2["left_out"])),))
filed2 = {r["control_number"] for r in recs2}
check(not [x for x in m2["left_out"] if x["control_number"] in filed2], "a program left for a person is not filed")
check(HF.MATCHES in m2["rollback"] and "checked = false" in m2["rollback"], "the undo names this batch alone")
first = {(s, r["control_number"]) for s, c in man["colleges"].items() for r in c["records"]}
import _program_requirements_lab_subject as LS  # noqa: E402
settled2 = {(LS.SLUG, x["control_number"]) for x in (json.load(open(LS.MANIFEST))["records"]
                                                     if os.path.isfile(LS.MANIFEST) else []) if x["batch"] == HF.MATCHES}
for slug, col in m2["colleges"].items():
    rows, skipped = C.load_rows(col["college"])
    keys = {r["control_number"] for r in col["records"]}
    check(not [k for k in keys if (slug, k) in first], "%s: no record sits in both batches" % slug)
    posted = {r["control_number"]: r for r in rows if r["control_number"] in keys}
    check(set(posted) == keys and not [s for s in skipped if s["control_number"] in keys],
          "%s: load_rows posts all %d records of the second batch" % (slug, len(keys)))
    for r in col["records"]:
        hf = (posted.get(r["control_number"]) or {}).get("checks", {}).get("hand_filed") or {}
        check(hf == {"batch": HF.MATCHES, "confidence": r["confidence"], "public": r["public"]},
              "%s %s: checks.hand_filed carries the second batch, confidence and public flag" % (slug, r["control_number"]))
        check("%s_%s" % (slug, r["control_number"]) in shown, "%s_%s: in the display build" % (slug, r["control_number"]))
    for p in posted.values():
        entries = [e for b in p["record"]["blocks"] for c in b.get("courses") or []
                   for e in [c] + list(c.get("alternatives") or [])]
        check(all(isinstance(e, dict) and e.get("code") for e in entries),
              "%s %s: every course and alternative is an object with a code" % (slug, p["control_number"]))
    # A Sierra record whose lab codes took their subject since (kb/_program_requirements_lab_subject.py) posts under
    # that fix's run, so the re-read replaces its row; every other record posts under the batch's hand run.
    check(all(p["extracted_run"] == (LS.RUN if (slug, k) in settled2 else HF.BATCHES[HF.MATCHES]["extracted_run"])
              for k, p in posted.items())
          and int(HF.BATCHES[HF.MATCHES]["extracted_run"]) < int(LS.RUN) < 10 ** 9, "%s: the second batch's hand run" % slug)
    check("only=" in col["load"] and col["college"] in col["load"], "%s: the manifest names its load line" % slug)
# The filer on a fixture: a listed program with no staged record is left out and printed; a stray record stops it.
tmp = tempfile.mkdtemp()
try:
    src, dest = os.path.join(tmp, "src"), os.path.join(tmp, "dest")
    os.makedirs(os.path.join(src, "t_college", "records"))
    os.makedirs(os.path.join(dest, "t_college"))
    json.dump({"college": "T College", "control_number": "00001", "title": "A", "award": "A.A. Degree",
               "record": {"program": {"outcomes": ["x"]}, "blocks": []},
               "staging": {"confidence": 79, "found_in_catalog_after_all": True}},
              open(os.path.join(src, "t_college", "records", "00001.json"), "w"))
    json.dump({"college": "T College", "control_number": "00003", "title": "C", "award": "A.S. Degree",
               "record": {"program": {}, "blocks": [{"courses": [
                   {"code": "PHYS 0010", "alternatives": ["0010L"]}, {"code": "MATH 1A", "alternatives": ["MATH 1AH"]}]}]},
               "staging": {"confidence": 85, "flags": ["course_added"]}},
              open(os.path.join(src, "t_college", "records", "00003.json"), "w"))
    head = "college,COCI control number,title,award,status\n"
    open(os.path.join(src, HF.BATCHES[HF.MATCHES]["summary"]), "w").write(
        head + "T College,00001,A,A.A. Degree,staged\nT College,00002,B,A.S. Degree,not staged: needs a person\n"
        "T College,00003,C,A.S. Degree,staged\n")
    said = []
    got = HF.file_batch(src, dest, log=said.append, batch=HF.MATCHES)
    filed = json.load(open(os.path.join(dest, "t_college", "records", "00001.json")))
    third = json.load(open(os.path.join(dest, "t_college", "records", "00003.json")))
    alts = [a for c in third["record"]["blocks"][0]["courses"] for a in c["alternatives"]]
    check(alts == [{"code": "0010L", "units": None, "units_max": None}, {"code": "MATH 1AH", "units": None, "units_max": None}],
          "a bare alternative code is filed as an object: %r" % alts)
    check(third["hand_filed"]["public"] is False and third["hand_filed"]["confidence"] == 85
          and third["hand_filed"]["flags"] == ["course_added", HF.NO_SUBJECT] and len(third["hand_filed"]["filed_changes"]) == 2
          and got["at_or_over_public_line"] == 1 and got["held_from_public_by_flag"] == 1
          and any("00003" in line and "no subject" in line for line in said),
          "a code with no subject keeps the record off the display at any confidence, flagged and printed")
    check(got["records"] == 2 and got["public"] == 0 and got["with_outcomes"] == 1 and got["listed"] == 3
          and [x["control_number"] for x in got["left_out"]] == ["00002"]
          and any("00002" in line and "needs a person" in line for line in said),
          "a listed program with no staged record is left out and printed with its reason: %r" % said)
    check(filed["hand_filed"]["batch"] == HF.MATCHES and filed["hand_filed"]["public"] is False
          and filed["hand_filed"]["found_in_catalog_after_all"] is True and "staging" not in filed,
          "a record at 79 files under the public line, with the staging block's extra keys carried")
    open(os.path.join(src, HF.BATCHES[HF.MATCHES]["summary"]), "w").write(head)
    try:
        HF.file_batch(src, dest, log=said.append, batch=HF.MATCHES)
        check(False, "a staged record the list does not name stops the filing")
    except ValueError:
        check(True, "")
finally:
    shutil.rmtree(tmp)

# ── 10. the list of batches is the manifests ──────────────────────────────────
on_disk = {os.path.splitext(os.path.basename(p))[0] for p in glob.glob(os.path.join(HF.COLLEGE_DIR, "hand_filed_*.json"))}
check(set(HF.BATCHES) == on_disk - set(HF.ELSEWHERE) and set(HF.ELSEWHERE) <= on_disk
      and {HF.BATCH, HF.MATCHES, HF.MISSING, HF.MISSING_2, HF.MISSING_3, HF.MISSING_4, HF.MISSING_5, HF.MISSING_6,
           HF.MISSING_7, HF.MISSING_8, HF.MISSING_9, HF.MISSING_10, HF.MISSING_11,
           HF.MISSING_12, HF.MISSING_13, HF.MISSING_15, HF.MISSING_14, HF.MISSING_16, HF.MISSING_17, HF.MISSING_18, HF.MISSING_19, HF.MISSING_20, HF.HELD_3, HF.MISSING_21, HF.MISSING_22, HF.MISSING_23, HF.MISSING_24} <= set(HF.BATCHES),
      "every manifest on disk is a batch the filer lists, or one another script files: %r" % sorted(on_disk ^ set(HF.BATCHES)))
check(all(HF.BATCHES[b]["handoff"] == json.load(open(HF.manifest_path(b)))["handoff"] for b in HF.BATCHES),
      "a batch's handoff is its manifest's own")
check(HF.main(["--check", "--all"]) == 0, "every batch's records match its manifest")

# ── 11. an earlier read's file, replaced by name or refused ──────────────────
tmp = tempfile.mkdtemp()
try:
    src, dest, NEW = os.path.join(tmp, "src"), os.path.join(tmp, "dest"), "hand_filed_20990101_t"
    for d in (src, dest):
        os.makedirs(os.path.join(d, "t_college", "records"))
    at = lambda d, cn: os.path.join(d, "t_college", "records", "%s.json" % cn)
    EMPTY = {"college": "T College", "model": "m", "extracted_run": "38748828247",
             "record": {"program": {"outcomes": [], "careers": []}, "blocks": [], "course_outcomes": []}}
    HOLDS = dict(EMPTY, record=dict(EMPTY["record"], blocks=[{"courses": [{"code": "MATH 1"}]}]))
    SAYS = dict(EMPTY, record=dict(EMPTY["record"], program={"outcomes": ["Add."], "careers": []}))
    HAND = dict(EMPTY, hand_filed={"batch": HF.BATCH})
    WORK = dict(EMPTY, record=dict(EMPTY["record"], program={"outcomes": [], "careers": ["Surveyor"]}))
    EACH = dict(EMPTY, record=dict(EMPTY["record"], course_outcomes=[{"code": "MATH 1", "outcomes": ["Add."]}]))
    before = {"00001": EMPTY, "00002": EMPTY, "00003": HOLDS, "00004": SAYS, "00005": HAND, "00006": WORK, "00007": EACH}
    LEFT = sorted(set(before) - {"00001"})
    for cn, prior in before.items():
        with open(at(dest, cn), "w") as fh:
            json.dump(prior, fh, indent=2)
        with open(at(src, cn), "w") as fh:
            json.dump({"college": "T College", "control_number": cn, "title": "A", "award": "A.A. Degree",
                       "record": {"program": {"outcomes": ["x"]}, "blocks": []}, "staging": {"confidence": 90}}, fh)
    was = {cn: open(at(dest, cn)).read() for cn in before}
    try:
        HF.file_batch(src, dest, log=lambda x: None, batch=NEW)
        check(False, "a new batch with no batch.json is refused")
    except ValueError as e:
        check(HF.STAGED_BATCH in str(e) and NEW in str(e), "a new batch with no batch.json is refused, by name: %s" % e)
    ask = {"extracted_run": "20990101", "handoff": {"branch": "claude/t", "by": "a reader", "filed_by": "a filer"},
           "replaces": {"t_college": ["00001"] + LEFT[1:]}}
    for lost in ("branch", "by", "filed_by"):
        with open(os.path.join(src, HF.STAGED_BATCH), "w") as fh:
            json.dump(dict(ask, handoff={k: v for k, v in ask["handoff"].items() if k != lost}), fh)
        try:
            HF.file_batch(src, dest, log=lambda x: None, batch=NEW)
            check(False, "a handoff that loses its %s is refused" % lost)
        except ValueError:
            check({cn: open(at(dest, cn)).read() for cn in before} == was, "a handoff that loses its %s is refused, nothing written" % lost)
    with open(os.path.join(src, HF.STAGED_BATCH), "w") as fh:
        json.dump(ask, fh)
    said = []
    one = HF.file_batch(src, dest, log=said.append, batch=NEW)
    now = json.load(open(at(dest, "00001")))
    kept = one["replaced"][0]
    check([r["control_number"] for r in one["colleges"]["t_college"]["records"]] == ["00001"] == [r["control_number"] for r in one["replaced"]]
          and kept["before"] == {k: v for k, v in json.loads(was["00001"]).items() if k != "model"} and json.loads(was["00001"]) == EMPTY and "38748828247" in kept["why"]
          and kept["before_sha256"] == hashlib.sha256(was["00001"].encode("utf-8")).hexdigest() and any("replace t_college 00001" in x for x in said),
          "an empty read named in the staged folder is replaced, printed, and its file is kept, less the name of its reader: %r" % said)
    check(now["hand_filed"]["batch"] == NEW and now["hand_filed"]["replaces"] == {k: kept[k] for k in ("why", "before_sha256")},
          "the new record says what it replaced")
    check(sorted(r["control_number"] for r in one["refused"]) == LEFT and all("already filed" in r["why"] for r in one["refused"])
          and all(open(at(dest, cn)).read() == was[cn] for cn in LEFT),
          "refused, and left as it was: an empty read no one named, a read with a course list, an outcome, a career or a course's "
          "own outcomes, and a hand-filed one")
    with open(os.path.join(dest, "%s.json" % NEW), "w") as fh:
        json.dump(one, fh)
    two = HF.file_batch(src, dest, log=said.append, batch=NEW)
    check(two["replaced"] == one["replaced"] and json.load(open(at(dest, "00001"))) == now and two == one,
          "filed again, the batch keeps what it first replaced and changes nothing")
    check(HF.batches(dest)[NEW]["handoff"] == ask["handoff"] and HF.batches(dest)[NEW]["replaces"] == ask["replaces"],
          "once filed, the batch's manifest says its handoff and what it may replace")
finally:
    shutil.rmtree(tmp)

print("%d checks, %d failures" % (checks[0], len(failures)))
sys.exit(1 if failures else 0)
