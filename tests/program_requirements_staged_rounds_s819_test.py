#!/usr/bin/env python3
"""The 446 staged program records of the Dec 14 rounds, filed add-only with one undo (S819; Sam, 2026-12-16).

Each section pins one failure mode of kb/_program_requirements_staged_rounds.py, on the committed batch and on
fixtures in a scratch directory:
  1. the counts are the handoff's (446 listed, 253 at 80 or more, 193 below) and every difference is named: one
     record the load leaves out, four an earlier verdict holds, seven at 80 or more held by a flag (less each one
     the subject fix has settled since, kb/_program_requirements_lab_subject.py);
  2. load_rows posts every filed record with its batch, confidence and public flag in checks, and skips none, so a
     load that names the keys is never refused and one filter on the batch finds or removes it;
  3. the display build shows every record, public or not, with its bar and flags (S880);
  4. West Valley 35588 is the one replace: the earlier failed read is kept whole in the manifest;
  5. the filer is add-only: a file already there is refused and left as it was, the replace happens only over a failed
     read, and a record the load leaves out is taken back out;
  6. undo deletes what the batch added, puts the replaced file back byte for byte, and leaves any file that is no
     longer the batch's;
  7. the filer reads and writes files only.

Run from repo root: python3 tests/program_requirements_staged_rounds_s819_test.py
"""
import hashlib
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "kb"))
import _program_requirements_staged_rounds as R  # noqa: E402
import _program_requirements_hand_filed as HF  # noqa: E402
import _program_requirements_college as C  # noqa: E402

checks, failures = [0], []


def check(cond, msg):
    checks[0] += 1
    if not cond:
        failures.append(msg)
        print("FAIL:", msg)


# ── 1. the committed batch and its counts ────────────────────────────────────
man = json.load(open(R.MANIFEST, encoding="utf-8"))
# A correction the manifest names (S880: 15 noncredit programs' figures are hours, not units) posts under its own hand
# run, later than the batch's and below every Actions run id, so step=reread takes it and it alone.
corrected = {cn: c["run"] for c in man.get("changed_since") or [] for cn in c["records"]}
check(all(re.match(r"^\d{8}$", r) and int(r) > int(R.HAND_RUN) for r in corrected.values()), "a named correction has a later hand run")
recs = [(slug, r) for slug, col in man["colleges"].items() for r in col["records"]]
check(man["listed"] == 446 and man["staged"] == 446, "the handoff lists 446 records and stages 446")
check(man["at_or_over_public_line"] + man["below_public_line"] + len(man["left_out"]) == 446
      and man["at_or_over_public_line"] == 253 and man["below_public_line"] == 188
      and sorted((e["slug"], e["control_number"], e["confidence"]) for e in man["left_out"])
      == [("city_of_san_francisco", k, 50) for k in ("09178", "17952", "30907", "36386")]
      + [("glendale_community", "11180", 60)],
      "253 at 80 or more and 193 below, of which five are left out (Glendale 11180 by the load's tab rule, four at "
      "City College of San Francisco by an earlier verdict): %r"
      % {k: man[k] for k in ("at_or_over_public_line", "below_public_line")})
check(man["records"] == 441 == len(recs) and man["added"] == 440 and man["replaced_failed_reads"] == 1
      and not man["refused"], "441 filed: 440 added and one replacing a failed read, none refused")
# Sierra's seven at 85 were filed held by the flag; each one whose lab codes have since taken their subject from the
# page's own line (kb/_program_requirements_lab_subject.py, its receipt) is public by the same 80+ line.
import _program_requirements_lab_subject as LS  # noqa: E402
SEVEN = ("09789", "10859", "10862", "15562", "17909", "19207", "19208")
settled = {x["control_number"]: x for x in (json.load(open(LS.MANIFEST))["records"] if os.path.isfile(LS.MANIFEST)
                                            else []) if x["batch"] == R.BATCH}
check(set(settled) <= set(SEVEN), "the subject fix touches no record of this batch but Sierra's seven")
check(man["public"] == 246 + len(settled) and man["not_public"] == 195 - len(settled)
      and man["held_from_public_by_flag"] == 7 - len(settled),
      "246 public and 195 not public as filed, 7 of them at 80 or more and held by a flag; less each one settled since")
check(all(not os.path.exists(os.path.join(R.COLLEGE_DIR, s, "records", k + ".json")) for s, k in R.HELD_EARLIER)
      and len(R.HELD_EARLIER) == 4, "the four an earlier verdict holds are not filed")
check(all(r["public"] == (r["confidence"] >= R.PUBLIC_AT and R.NO_SUBJECT not in r["flags"]) for _, r in recs),
      "public is confidence 80 or more with no code that lacks a subject")
held = sorted((s, r["control_number"]) for s, r in recs if r["confidence"] >= R.PUBLIC_AT and not r["public"])
check(held == [("sierra", k) for k in SEVEN if k not in settled],
      "the only records held at 80 or more are Sierra's lab-as-alternative records not yet settled: %r" % held)
check(all(isinstance(r["confidence"], int) and 0 <= r["confidence"] <= 100 for _, r in recs),
      "every record carries a 0-100 confidence")
check(all(bool(r["why_below_80"]) == (r["confidence"] < R.PUBLIC_AT) for _, r in recs),
      "every record below 80 carries the handoff's reason, and no other does")
check(re.fullmatch(r"[a-z][a-z0-9_]*", R.BATCH) and R.BATCH != HF.BATCH and man["batch"] == R.BATCH,
      "the batch flag is bare snake_case and its own")
check(not R.check(), "every committed record matches the manifest: %r" % R.check()[:3])
import _program_requirements_rescore as RS  # noqa: E402
check(not [r for r in RS.run(write=False) if r["extracted_run"] == R.HAND_RUN],
      "every filed record's degree arithmetic is scored by the current rule")
check(len(man["colleges"]) == 18 and len({(s, r["control_number"]) for s, r in recs}) == 441,
      "18 colleges, no key twice")
check(R.HAND_RUN.isdigit() and len(R.HAND_RUN) >= 6 and int(R.HAND_RUN) < 10 ** 9,
      "the hand run is numeric and sorts below every Actions run id, so a reread never picks it")
check(not os.path.exists(os.path.join(R.COLLEGE_DIR, "glendale_community", "records", "11180.json")),
      "Glendale 11180 is not filed")

# ── 2. the load posts every one, with the batch in checks ────────────────────
# A noncredit course carries no units, so a noncredit program's figures are hours (S880).
_nc = [(slug, cn) for slug, col in man["colleges"].items() for cn in [r["control_number"] for r in col["records"]]
       for rec in [json.load(open(os.path.join(R.COLLEGE_DIR, slug, "records", cn + ".json"), encoding="utf-8"))]
       if rec["award"] == "Noncredit program" and (rec["record"]["program"].get("total_units") or {}).get("max")
       and rec["record"]["program"].get("measure") != "hours"]
check(not _nc, "a noncredit program of this batch with a total counts it in hours: %r" % _nc[:5])

# A record that a later read of its page was put in place of is that read's batch's to post: its manifest names this
# batch's record, by the digest pinned here, as what it replaced (kb/_program_records_read_again.py, S880).
import _program_records_read_again as RA  # noqa: E402
later = {(s, r["control_number"]) for s, r in recs if (RA.replaced(s, r["control_number"]) or {}).get("filed_sha256") == r["sha256"]}
# S881 (reread_20261231_namesake) found eight more on the page of the program beside them: the bare Child Development at City College of San
# Francisco, six at College of Marin, and the intermediate certificate in ESL at Los Angeles Trade Technical.
neighbors = {("city_of_san_francisco", "22731"), ("los_angeles_trade_technical", "44055")} | {("college_of_marin", cn) for cn in ("03375", "12469", "12470", "21947", "21948", "21961")}
check(later == {("sierra", "10808"), ("sierra", "12059"), ("el_camino", "02483"), ("sierra", "37742"), ("foothill", "06103")} | neighbors,
      "a later read stands in place of 13 records of this batch: 02483, 37742 and the eight held another program's page, and 06103 each list of a choice as required: %r" % sorted(later))
posted = 0
for slug, col in man["colleges"].items():
    rows, skipped = C.load_rows(col["college"])
    have = {str(r["control_number"]): r for r in rows}
    why = {str(e["control_number"]): e["why"] for e in skipped}
    for r in col["records"]:
        cn = r["control_number"]
        hf = (have.get(cn) or {}).get("checks", {}).get("hand_filed")
        if (slug, cn) in later:
            check((hf or {}).get("batch") in RA.BATCHES and int(have[cn]["extracted_run"]) > int(R.HAND_RUN),
                  "%s %s posts as the later read's record" % (slug, cn))
            continue
        ok = hf == {"batch": R.BATCH, "confidence": r["confidence"], "public": r["public"]}
        posted += ok
        if not ok:
            check(False, "%s %s posts with its batch, confidence and public flag (%r; skipped: %r)"
                  % (slug, cn, hf, why.get(cn)))
        run = LS.RUN if slug == LS.SLUG and cn in settled else corrected.get(cn, R.HAND_RUN)
        if have.get(cn) and have[cn]["extracted_run"] != run:
            check(False, "%s %s posts under the hand run (a settled Sierra record under the subject fix's, a named correction under its own)" % (slug, cn))
    keys = col["load"].split("only=")[-1].split(",")
    check(keys == [r["control_number"] for r in col["records"]] and ('college="%s"' % col["college"]) in col["load"]
          and "step=load" in col["load"], "%s: the load line names the college and exactly its keys" % slug)
check(posted == 441 - len(later), "load_rows posts all 441 less the later reads' %d and skips none (%d)" % (len(later), posted))
check(R.ROLLBACK_SQL in man["rollback"] and R.ROLLBACK_SQL in man["undo"] and R.BATCH in R.ROLLBACK_SQL
      and "checked = false" in R.ROLLBACK_SQL, "one statement on the batch flag removes the rows, unchecked rows only")

# ── 3. the display shows every record (S880; tests/program_requirements_hand_filed_s811_test.py reads the bar) ──
import _build_roep_display as D  # noqa: E402
shown = {k for k, *_ in D.college_records(set())}
wrong = [(s, r["control_number"]) for s, r in recs if ("%s_%s" % (s, r["control_number"])) not in shown]
check(not wrong and any(not r["public"] for _, r in recs), "every record is in the display build: %r" % wrong[:5])

# ── 4. West Valley 35588, the one replace ────────────────────────────────────
rep = man["replaced"]
check(len(rep) == 1 and (rep[0]["slug"], rep[0]["control_number"]) == ("west_valley", "35588")
      and {(s, k) for s, k in R.REPLACES} == {("west_valley", "35588")}, "the one replace is West Valley 35588")
before = json.loads(rep[0]["before_text"])
check(R.failed_read(before) and before["extracted_run"] == "39035604333" and before["record"] is None
      and "max_tokens" in before["error"], "the earlier file is the failed read of run 39035604333, with no record")
check(hashlib.sha256(rep[0]["before_text"].encode("utf-8")).hexdigest() == rep[0]["before_sha256"],
      "the manifest keeps the earlier file whole, by its sha256")
now = json.load(open(os.path.join(R.COLLEGE_DIR, "west_valley", "records", "35588.json"), encoding="utf-8"))
check(now["hand_filed"]["replaces"]["before_sha256"] == rep[0]["before_sha256"] and now["hand_filed"]["confidence"] == 50
      and now["hand_filed"]["public"] is False and isinstance(now["record"], dict),
      "the filed record names what it replaced and loads held (confidence 50)")
check([r["control_number"] for _, r in recs if r["replaces_failed_read"]] == ["35588"], "no other record replaces a file")
got = subprocess.run(["git", "show", "%s:%s" % (R.MAIN_CHECKED, rep[0]["path"])], cwd=ROOT, capture_output=True)
if got.returncode == 0:   # a shallow checkout may not hold the commit; the sha256 above stands either way
    check(got.stdout.decode("utf-8") == rep[0]["before_text"], "the kept copy is main's file at the checked commit")

# ── 5. the filer on a fixture: add-only, one replace, the load's leave-outs ──


def staged(college, cn, conf, courses, **extra):
    return {"college": college, "control_number": cn, "title": "T" + cn, "award": "A.A. Degree", "error": None,
            "source_url": "https://example.edu/" + cn, "extracted_run": None,
            "record": {"program": {"outcomes": []}, "blocks": [{"courses": courses}]},
            "staging": {"confidence": conf, "flags": ["course_added"], "source_url": "https://example.edu/" + cn},
            **extra}


def put(path, obj):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8") as fh:
        if isinstance(obj, str):
            fh.write(obj)
        else:
            json.dump(obj, fh)


tmp = tempfile.mkdtemp()
try:
    src, dest = os.path.join(tmp, "src"), os.path.join(tmp, "kb", "program_requirements_college")
    FAILED = '{\n "college": "West Valley College",\n "control_number": "35588",\n "error": "ran past",\n "record": null,\n "extracted_run": "39"\n}\n'
    READ = {"college": "A College", "control_number": "2", "record": {"blocks": []}, "extracted_run": "777"}
    put(os.path.join(dest, "a", "records", "2.json"), READ)
    put(os.path.join(dest, "west_valley", "records", "35588.json"), FAILED)
    put(os.path.join(dest, "west_valley", "records", "8.json"), FAILED.replace("35588", "8"))
    course = {"code": "MATH 1", "units": 3, "alternatives": ["MATH 1H"]}
    lab = {"code": "PHYS 10", "units": 4, "alternatives": [{"code": "0010L", "units": None, "units_max": None}]}
    for slug, s in (("a", staged("A College", "1", 85, [course])), ("a", staged("A College", "2", 85, [course])),
                    ("a", staged("A College", "3", 85, [lab])), ("a", staged("A College", "4", 60, [course])),
                    ("a", staged("A College", "5", 85, [course])), ("a", staged("A College", "7", 85, [course])),
                    ("nofolder", staged("N College", "6", 85, [course])),
                    ("west_valley", staged("West Valley College", "35588", 50, [course])),
                    ("west_valley", staged("West Valley College", "8", 85, [course]))):
        put(os.path.join(src, slug, "records", s["control_number"] + ".json"), s)
    rows = [("A College", "1", 85, ""), ("A College", "2", 85, ""), ("A College", "3", 85, ""),
            ("A College", "4", 60, "units check is unequal"), ("A College", "7", 85, ""), ("N College", "6", 85, ""),
            ("West Valley College", "35588", 50, "list incomplete"), ("West Valley College", "8", 85, ""),
            ("A College", "9", 85, "")]
    put(os.path.join(src, R.SUMMARY), "college,control_number,confidence,source_page,why_below_80\n"
        + "".join("%s,%s,%d,https://example.edu,%s\n" % r for r in rows))
    log = []
    m = R.file_batch(src, dest, log=log.append, loader=lambda college, folder: {"7": "a hard stop"})
    why = {(e.get("slug") or e.get("college"), e["control_number"]): e["why"] for e in m["refused"]}
    check(json.load(open(os.path.join(dest, "a", "records", "2.json"))) == READ and "already filed" in why[("a", "2")],
          "a control number a read already filed is refused and its file left as it was")
    check("no harvest folder" in why[("nofolder", "6")] and "manifest.csv does not name it" in why[("a", "5")]
          and "no staged record" in why[("A College", "9")], "each other refusal has its reason: %r" % why)
    check(open(os.path.join(dest, "west_valley", "records", "8.json")).read() == FAILED.replace("35588", "8")
          and "already filed" in why[("west_valley", "8")],
          "a failed read that is not the named replace is refused too")
    one = json.load(open(os.path.join(dest, "a", "records", "1.json")))
    check(one["extracted_run"] == R.HAND_RUN and "staging" not in one and one["hand_filed"]["batch"] == R.BATCH
          and one["hand_filed"]["public"] is True
          and one["record"]["blocks"][0]["courses"][0]["alternatives"] == [{"code": "MATH 1H", "units": None, "units_max": None}]
          and one["hand_filed"]["filed_changes"] == ["1 bare alternative codes written as objects"],
          "a filed record carries the hand run and the batch, and a bare alternative is written as an object")
    three = json.load(open(os.path.join(dest, "a", "records", "3.json")))
    check(three["hand_filed"]["public"] is False and R.NO_SUBJECT in three["hand_filed"]["flags"]
          and three["hand_filed"]["confidence"] == 85, "a code with no subject files with the flag and public false")
    four = json.load(open(os.path.join(dest, "a", "records", "4.json")))
    check(four["hand_filed"]["public"] is False and four["hand_filed"]["why_below_80"] == "units check is unequal",
          "below 80 files held, with the handoff's reason")
    check(not os.path.exists(os.path.join(dest, "a", "records", "7.json"))
          and [(e["control_number"], e["why"]) for e in m["left_out"]] == [("7", "the load leaves it out: a hard stop")],
          "a record the load leaves out is taken back out and kept in left_out")
    wv = json.load(open(os.path.join(dest, "west_valley", "records", "35588.json")))
    check(wv["hand_filed"]["batch"] == R.BATCH and len(m["replaced"]) == 1 and m["replaced"][0]["before_text"] == FAILED
          and wv["hand_filed"]["replaces"]["before_extracted_run"] == "39", "the named failed read is replaced and kept")
    check(m["records"] == 4 and m["added"] == 3 and m["replaced_failed_reads"] == 1 and m["public"] == 1
          and m["at_or_over_public_line"] == 2 and m["held_from_public_by_flag"] == 1 and len(m["refused"]) == 5
          and sum(1 for line in log if line.startswith("skip ")) == len(m["refused"]) + len(m["left_out"]) == 6,
          "every skip is counted and printed: %r" % {k: m[k] for k in ("records", "added", "public")})
    put(os.path.join(dest, R.BATCH + ".json"), m)
    again = R.file_batch(src, dest, log=lambda s: None, earlier=m, loader=lambda c, f: {"7": "a hard stop"})
    check(again["replaced"] == m["replaced"] and again["colleges"] == m["colleges"],
          "filing again changes nothing and keeps the first copy of the replaced file")
    check(not R.check(os.path.join(dest, R.BATCH + ".json"), dest), "the fixture's records match its manifest")

    # a replace key whose file is a real read is refused
    dest2 = os.path.join(tmp, "two")
    put(os.path.join(dest2, "west_valley", "records", "35588.json"),
        {"college": "West Valley College", "control_number": "35588", "record": {"blocks": []}, "extracted_run": "778"})
    m2 = R.file_batch(src, dest2, log=lambda s: None)
    check(json.load(open(os.path.join(dest2, "west_valley", "records", "35588.json")))["extracted_run"] == "778"
          and not m2["replaced"] and any("no longer a failed read" in e["why"] for e in m2["refused"]),
          "the replace never overwrites a record that has content")

    # ── 6. undo ──────────────────────────────────────────────────────────────
    put(os.path.join(dest, "a", "records", "4.json"), {"control_number": "4", "extracted_run": "999"})  # a later read
    out = R.undo(os.path.join(dest, R.BATCH + ".json"), dest, log=lambda s: None)
    check(out == {"deleted": 2, "restored": 1, "left": ["a 4"]}, "undo deletes, restores and leaves: %r" % out)
    check(not os.path.exists(os.path.join(dest, "a", "records", "1.json"))
          and open(os.path.join(dest, "west_valley", "records", "35588.json")).read() == FAILED
          and json.load(open(os.path.join(dest, "a", "records", "4.json")))["extracted_run"] == "999"
          and json.load(open(os.path.join(dest, "a", "records", "2.json"))) == READ,
          "undo puts the failed read back byte for byte and touches no file that is not the batch's")

    # the committed batch, undone on a copy: every file gone, 35588 as main held it
    dest3 = os.path.join(tmp, "three")
    for slug, r in recs:
        p = os.path.join(slug, "records", "%s.json" % r["control_number"])
        os.makedirs(os.path.dirname(os.path.join(dest3, p)), exist_ok=True)
        shutil.copy(os.path.join(R.COLLEGE_DIR, p), os.path.join(dest3, p))
    out3 = R.undo(R.MANIFEST, dest3, log=lambda s: None)
    left = [f for _, _, fs in os.walk(dest3) for f in fs]
    check(out3 == {"deleted": 440 - len(later), "restored": 1, "left": ["%s %s" % k for k in sorted(later)]}
          and sorted(left) == sorted(["35588.json"] + ["%s.json" % cn for _, cn in later])
          and open(os.path.join(dest3, "west_valley", "records", "35588.json"), encoding="utf-8").read()
          == rep[0]["before_text"], "undo of the committed batch: 440 deleted less the later reads' records, which it leaves, "
          "and West Valley 35588 restored: %r" % out3)
finally:
    shutil.rmtree(tmp)

# ── 7. files only ────────────────────────────────────────────────────────────
code = open(os.path.join(ROOT, "kb", "_program_requirements_staged_rounds.py"), encoding="utf-8").read()
check(not re.search(r"^\s*(import|from)\s+(urllib|requests|http|socket|subprocess)", code, re.M)
      and "SUPABASE" not in code and "_rpc(" not in code, "the filer opens no connection and holds no key")

print("%d checks, %d failures" % (checks[0], len(failures)))
sys.exit(1 if failures else 0)
