#!/usr/bin/env python3
"""A lab code printed without its subject takes the subject its own catalog line prints (S819; Sam, 2026-12-16).

Each section pins one failure mode of kb/_program_requirements_lab_subject.py, on fixtures and on the committed files:
  1. a bare lab code whose page line pairs it with a subject-coded course takes that subject, the flag comes off,
     and public is the 80+ line: true at 85, false at 70, never set by hand;
  2. a bare code with no pairing line stays as it is, flagged and hidden; so does one whose line's link names another
     subject, one whose record no course list on the page holds, a row's own bare course, and one with no page copy;
  3. apply rewrites only the settled records and brings the batch manifest's entry and counts along; undo puts every
     file back byte for byte and leaves a file changed since;
  4. the committed receipt: its counts are its records' own, each record matches it, no record holds a bare code, the
     seven Sam's ruling names are one group and the three of #4892 another, and each before text is kept whole. A later
     round of printed outcomes may stand on a record (S880): what that round's own receipt says it added comes off
     first (before_round in kb/_program_outcomes_add.py), and any other change to a record is still named;
  5. the re-read posts exactly these records under the fix's run, which is above the hand runs their rows hold and
     below every Actions run id, and the display build shows each one;
  6. the script reads and writes files only.

Run from repo root: python3 tests/program_requirements_lab_subject_s819_test.py
"""
import copy
import hashlib
import json
import os
import re
import shutil
import sys
import tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "kb"))
import _program_requirements_lab_subject as L  # noqa: E402
import _program_requirements_hand_filed as HF  # noqa: E402
import _program_requirements_college as C  # noqa: E402
import _program_outcomes_add as O  # noqa: E402

checks, failures = [0], []


def check(cond, msg):
    checks[0] += 1
    if not cond:
        failures.append(msg)
        print("FAIL:", msg)


def link(code, shown=None):
    return '<a href="/search/?P=x" title="%s" class="bubblelink code">%s</a>' % (code.replace(" ", "&#160;"),
                                                                                shown or code.replace(" ", "&#160;"))


def row(cell, title="A course"):
    return '<tr class="even"><td class="codecol">%s</td><td>%s</td><td class="hourscol"></td></tr>' % (cell, title)


def pair(lead, lab_title, lab_shown):
    return row('<div class="blockindent">%s<br/><span class="blockindent">&amp; %s</span></div>'
               % (link(lead), link(lab_title, lab_shown)),
               "Mechanics<br/><span>and Mechanics Laboratory</span>")


def page(*rows):
    return '<html><body><table class="sc_courselist"><tbody>%s</tbody></table></body></html>' % "".join(rows)


def record(courses, confidence=85, flags=None):
    return {"college": L.COLLEGE, "control_number": "90001", "title": "Test Program", "award": "A.S. Degree",
            "extracted_run": "20261216",
            "record": {"program": {"measure": "units", "total_units": {"min": None, "max": None}},
                       "blocks": [{"name": "Select 3 units", "rule": "choose_units", "minimum": 3,
                                   "stated": {"min": 3, "max": 3}, "courses": courses}]},
            "hand_filed": {"batch": "hand_filed_20261214_rounds", "confidence": confidence, "public": False,
                           "source_url": "https://catalog.example.edu/departments/test-dept/#tab",
                           "flags": list(flags if flags is not None else ["course_added", L.NO_SUBJECT]),
                           "filed_changes": ["public false: a code with no subject (0205L)"]}}


def course(code, *alts):
    return {"code": code, "units": None, "units_max": None, "catalog_addition": False,
            "alternatives": [{"code": a, "units": None, "units_max": None} for a in alts]}


PAGE = page(row(link("MATH 0030")), pair("PHYS 0205", "PHYS 0205L", "0205L"))

# ── 1. a pairing line gives the subject; public is the 80+ line ──────────────
lists = L.page_lists(PAGE)
check(len(lists) == 1 and lists[0]["codes"] == {"MATH 0030", "PHYS 0205", "PHYS 0205L"}
      and [(p["lead"], p["bare"], p["code"]) for p in lists[0]["pairs"]] == [("PHYS 0205", "0205L", "PHYS 0205L")],
      "the page's '&' line is read as its lead course, the bare code and the full code its link names: %r" % lists)
rec = record([course("MATH 0030"), course("PHYS 0205", "0205L")])
new, settled, left = L.fixed_record(rec, PAGE, "test-dept.html", "abc")
alt = new["record"]["blocks"][0]["courses"][1]["alternatives"][0]
check(alt["code"] == "PHYS 0205L" and not left and [s["subject"] for s in settled] == ["PHYS"]
      and settled[0]["with"] == "PHYS 0205" and "& 0205L" in settled[0]["printed"],
      "a bare lab code on a line that pairs it with PHYS 0205 becomes PHYS 0205L, with the printed line kept")
check(L.NO_SUBJECT not in new["hand_filed"]["flags"] and new["hand_filed"]["flags"] == ["course_added"]
      and new["hand_filed"]["public"] is True and new["extracted_run"] == L.RUN
      and new["hand_filed"]["subject_fix"]["rule"] == L.RULE
      and new["hand_filed"]["subject_fix"]["before_extracted_run"] == "20261216",
      "with every bare code settled the flag is off, public follows confidence 85 and the record carries the fix's run")
check(rec["record"]["blocks"][0]["courses"][1]["alternatives"][0]["code"] == "0205L"
      and rec["hand_filed"]["public"] is False, "the record handed in is not changed in place")
check(new["record"]["blocks"][0]["courses"][1]["code"] == "PHYS 0205"
      and len(new["record"]["blocks"][0]["courses"]) == 2 and len(new["record"]["blocks"][0]["courses"][1]["alternatives"]) == 1,
      "nothing moves: the same rows, the same entries, one code rewritten")
low, s70, _ = L.fixed_record(record([course("MATH 0030"), course("PHYS 0205", "0205L")], confidence=70), PAGE, "p", "x")
check(s70 and L.NO_SUBJECT not in low["hand_filed"]["flags"] and low["hand_filed"]["public"] is False,
      "a settled record below 80 loses the flag and stays not public: nothing forces public true")
check(not L.bare_codes(new["record"]) and L.bare_codes(rec["record"]) == ["0205L"], "bare_codes is the filers' test")
src = open(os.path.join(ROOT, "kb", "_program_requirements_lab_subject.py")).read()
check(not re.search(r'\[\s*"public"\s*\]\s*=\s*True', src) and '"public": True' not in src
      and 'hf["public"] = hf["confidence"] >= PUBLIC_AT' in src, "public is only ever the confidence line")

# ── 2. no pairing line: left flagged and hidden ─────────────────────────────
def unchanged(r, pg, why):
    out, done, left_ = L.fixed_record(r, pg, "p.html", "x")
    check(out is r and not done and left_ and L.NO_SUBJECT in out["hand_filed"]["flags"]
          and out["hand_filed"]["public"] is False and out["extracted_run"] == "20261216",
          "%s: the record is left as it is, flagged and hidden (%r)" % (why, [x["why"] for x in left_]))
    return left_


no_line = page(row(link("MATH 0030")), row(link("PHYS 0205")), row(link("PHYS 0205L")))
unchanged(record([course("MATH 0030"), course("PHYS 0205", "0205L")]), no_line, "no '&' line after the course")
other = page(row(link("MATH 0030")), pair("PHYS 0205", "ENGR 0205L", "0205L"))
unchanged(record([course("MATH 0030"), course("PHYS 0205", "0205L")]), other, "the line's link names another subject")
unchanged(record([course("MATH 0030"), course("CHEM 0001A"), course("PHYS 0205", "0205L")]), PAGE,
          "no course list on the page prints every code of the record")
unchanged(record([course("MATH 0030"), course("PHYS 0205"), course("0205L")]), PAGE, "a row's own bare course")
unchanged(record([course("MATH 0030"), course("PHYS 0205", "0205L")]), None, "no page copy")
wrong_row = page(row(link("MATH 0030")), row(link("PHYS 0105")), pair("PHYS 0205", "PHYS 0205L", "0205L"))
unchanged(record([course("MATH 0030"), course("PHYS 0205"), course("PHYS 0105", "0205L")]), wrong_row,
          "the '&' line sits under another row's course")
two = record([course("MATH 0030"), course("PHYS 0205", "0205L"), course("PHYS 0210", "0210L")])
both = page(row(link("MATH 0030")), pair("PHYS 0205", "PHYS 0205L", "0205L"), row(link("PHYS 0210")))
left2 = unchanged(two, both, "one of two bare codes has no line")
check([x["code"] for x in left2] == ["0210L"], "the code the page does not settle is the one named: %r" % left2)
done, none = L.settle(record([course("MATH 0030")])["record"], PAGE)
check(not done and not none, "a record with no bare code is neither settled nor left")

# ── 3. apply and undo on a scratch copy ─────────────────────────────────────
tmp = tempfile.mkdtemp()
try:
    dest, pages = os.path.join(tmp, "college"), os.path.join(tmp, "pages")
    os.makedirs(os.path.join(dest, L.SLUG, "records"))
    os.makedirs(pages)
    open(os.path.join(pages, "test-dept.html"), "w", encoding="utf-8").write(PAGE)
    open(os.path.join(pages, "bare-dept.html"), "w", encoding="utf-8").write(no_line)
    fixtures = {"90001": record([course("MATH 0030"), course("PHYS 0205", "0205L")]),
                "90002": record([course("MATH 0030"), course("PHYS 0205", "0205L")]),
                "90003": record([course("MATH 0030"), course("PHYS 0205", "PHYS 0205L")], flags=["course_added"])}
    fixtures["90002"]["hand_filed"]["source_url"] = "https://catalog.example.edu/departments/bare-dept/"
    before, entries = {}, []
    for cn, r in fixtures.items():
        r["control_number"] = cn
        text = json.dumps(r, ensure_ascii=False, indent=1) + "\n"
        before[cn] = text
        open(os.path.join(dest, L.SLUG, "records", cn + ".json"), "w", encoding="utf-8").write(text)
        entries.append({"control_number": cn, "confidence": 85, "public": cn == "90003",
                        "flags": r["hand_filed"]["flags"], "sha256": HF.sha(r)})
    bman = {"batch": "hand_filed_20261214_rounds", "public": 1, "not_public": 2, "held_from_public_by_flag": 2,
            "colleges": {L.SLUG: {"college": L.COLLEGE, "records": entries}}}
    bpath = os.path.join(dest, "hand_filed_20261214_rounds.json")
    btext = json.dumps(bman, ensure_ascii=False, indent=1) + "\n"
    open(bpath, "w", encoding="utf-8").write(btext)
    said = []
    receipt = L.apply(pages, dest, log=said.append, groups=(("ruled", ("90001", "90002")), ("added", ("90003",))))
    rpath = os.path.join(dest, "receipt.json")
    open(rpath, "w", encoding="utf-8").write(json.dumps(receipt, ensure_ascii=False, indent=1) + "\n")
    read = lambda cn: open(os.path.join(dest, L.SLUG, "records", cn + ".json"), encoding="utf-8").read()
    check(receipt["named"] == 3 and receipt["settled"] == 1 and receipt["left_hidden"] == 2
          and [r["control_number"] for r in receipt["records"]] == ["90001"]
          and sorted(x["control_number"] for x in receipt["left"]) == ["90002", "90003"],
          "apply settles the one the page settles and leaves two, each named with why: %r" % receipt["left"])
    check(read("90002") == before["90002"] and read("90003") == before["90003"] and read("90001") != before["90001"],
          "a record left hidden, and one not held by the flag, keep their files byte for byte")
    check(any("left 90002 hidden" in s for s in said) and any("left 90003" in s for s in said),
          "each record left is printed with its reason, none dropped in silence")
    check(receipt["records"][0]["before_text"] == before["90001"]
          and receipt["records"][0]["before_sha256"] == hashlib.sha256(before["90001"].encode()).hexdigest(),
          "the receipt keeps the file's earlier text whole, with its sha256")
    after = json.load(open(bpath))
    e1 = after["colleges"][L.SLUG]["records"][0]
    check(after["public"] == 2 and after["not_public"] == 1 and after["held_from_public_by_flag"] == 1
          and e1["public"] is True and L.NO_SUBJECT not in e1["flags"] and e1["sha256"] == HF.sha(json.loads(read("90001")))
          and not HF.check(bpath, dest),
          "the batch manifest's entry, digest and counts follow the rewritten record, and its own check passes")
    check(not L.check(rpath, dest), "the scratch files match the scratch receipt: %r" % L.check(rpath, dest))
    # a file changed after the fix is left by undo; the others go back
    receipt2 = copy.deepcopy(receipt)
    out = L.undo(rpath, dest, log=lambda *_: None)
    check(out == {"restored": 1, "left": []} and read("90001") == before["90001"]
          and open(bpath, encoding="utf-8").read() == btext,
          "undo writes the record file and the batch manifest back byte for byte")
    L.apply(pages, dest, log=lambda *_: None, groups=(("ruled", ("90001", "90002")), ("added", ("90003",))))
    changed = json.loads(read("90001"))
    changed["title"] = "Edited since"
    open(os.path.join(dest, L.SLUG, "records", "90001.json"), "w", encoding="utf-8").write(json.dumps(changed))
    out = L.undo(rpath, dest, log=lambda *_: None)
    check(out == {"restored": 0, "left": ["90001"]} and json.loads(read("90001"))["title"] == "Edited since"
          and json.load(open(bpath))["colleges"][L.SLUG]["records"][0]["public"] is True,
          "undo leaves a file that is no longer as the fix left it, and its manifest entry with it")
    check(receipt2 == receipt, "undo does not change the receipt it reads")
finally:
    shutil.rmtree(tmp, ignore_errors=True)

# ── 4. the committed receipt ────────────────────────────────────────────────
man = json.load(open(L.MANIFEST))
recs = man["records"]
keys = [r["control_number"] for r in recs]
check(not L.check(), "every committed record matches the receipt: %r" % L.check()[:3])
check(man["settled"] == len(recs) and man["named"] == len(L.RULED) + len(L.ADDED) == len(recs) + man["left_hidden"]
      and man["left_hidden"] == len(man["left"]) and man["public"] == sum(1 for r in recs if r["public"])
      and man["not_public"] == len(recs) - man["public"]
      and man["codes_given_a_subject"] == sum(len(r["codes"]) for r in recs),
      "the receipt's counts are its records' own")
check(all(x.get("why") for x in man["left"]), "every record left hidden carries its reason")
check(len(L.RULED) == 7 and not set(L.RULED) & set(L.ADDED)
      and {r["control_number"] for r in recs if r["group"] == "ruled"} <= set(L.RULED)
      and {r["control_number"] for r in recs if r["group"] == "added"} <= set(L.ADDED)
      and all(r["batch"] == ("hand_filed_20261214_rounds" if r["group"] == "ruled" else HF.MATCHES) for r in recs)
      and man["by_group"]["ruled"]["named"] == 7,
      "the seven of Sam's ruling are one group and the three of #4892 another, each of its own batch")


def fix_alone(r, filed):
    """Nothing but codes, the score, the run and the hand_filed block moved since the receipt's before text."""
    was, hf = json.loads(r["before_text"]), filed["hand_filed"]
    a, b = copy.deepcopy(was), copy.deepcopy(filed)
    for x in (a, b):
        for k in ("score", "extracted_run", "hand_filed"):
            x.pop(k, None)
        for _, _, e in L._entries(x["record"]):
            e["code"] = "x" if L.BARE.match(e["code"]) or e["code"] in {c["code"] for c in r["codes"]} else e["code"]
    kept = {k: v for k, v in hf.items() if k not in ("flags", "public", "subject_fix", "filed_changes")}
    return (a == b and kept == {k: v for k, v in was["hand_filed"].items() if k in kept}
            and hf["filed_changes"][:len(was["hand_filed"]["filed_changes"])] == was["hand_filed"]["filed_changes"])


for r in recs:
    path = os.path.join(ROOT, r["path"])
    filed = O.before_round(L.SLUG, json.load(open(path)))
    hf = filed["hand_filed"]
    was = json.loads(r["before_text"])
    ok = (filed["college"] == L.COLLEGE and not L.bare_codes(filed["record"]) and L.NO_SUBJECT not in hf["flags"]
          and hf["public"] == (hf["confidence"] >= L.PUBLIC_AT) == r["public"] and filed["extracted_run"] == L.RUN
          and L.NO_SUBJECT in was["hand_filed"]["flags"] and was["hand_filed"]["public"] is False
          and hashlib.sha256(r["before_text"].encode()).hexdigest() == r["before_sha256"]
          and L.bare_codes(was["record"]) == [c["bare"] for c in r["codes"]]
          and all(c["code"] == "%s %s" % (c["subject"], c["bare"]) and c["with"].startswith(c["subject"] + " ")
                  and ("& " + c["bare"]) in c["printed"] and c["with"] in c["printed"] for c in r["codes"])
          and r["page_sha256"] and r["page"].endswith(".html"))
    check(ok, "%s: every bare code took the subject of the course its printed line pairs it with, the flag is off, "
              "public is the 80+ line, and the earlier file is kept whole" % r["control_number"])
    check(fix_alone(r, filed),
          "%s: only the bare codes, the score, the run and the fix's own fields changed" % r["control_number"])
for batch, was in man["batch_before"].items():
    bm = json.load(open(os.path.join(L.COLLEGE_DIR, batch + ".json")))
    mine = [e for e in bm["colleges"][L.SLUG]["records"] if e["control_number"] in was["entries"]]
    n = len(mine)
    check(n == len(was["entries"]) and all(e["public"] and L.NO_SUBJECT not in e["flags"] for e in mine)
          and bm["public"] == was["counts"]["public"] + n and bm["not_public"] == was["counts"]["not_public"] - n
          and bm["held_from_public_by_flag"] == was["counts"]["held_from_public_by_flag"] - n,
          "%s: the manifest's counts moved by its %d settled records and nothing else" % (batch, n))

# A later outcomes round stands on some of the ten. One more change on such a record, and it alone is named.
texts = {r["control_number"]: open(os.path.join(ROOT, r["path"]), encoding="utf-8").read() for r in recs}
later = [cn for cn in keys if "plo_handover" in json.loads(texts[cn])]
check(later == [cn for cn in keys if cn in O.receipt_blocks(L.SLUG)],
      "the records that hold a later round's outcomes are the ones its receipt names: %s" % later)
EDITS = {
    "its title": lambda x: x.update(title=x["title"] + " II"),
    "its award": lambda x: x.update(award="Another award"),
    "a course's units": lambda x: x["record"]["blocks"][0]["courses"][0].update(units=99),
    "a course gone": lambda x: x["record"]["blocks"][0]["courses"].pop(),
    "a word of an outcome": lambda x: x["record"]["program"]["outcomes"].__setitem__(0, "Another outcome."),
    "one more outcome": lambda x: x["record"]["program"]["outcomes"].append("One more outcome."),
    "an outcome gone": lambda x: x["record"]["program"]["outcomes"].pop(),
    "the outcomes without their block": lambda x: x.pop("plo_handover"),
    "the block without its outcomes": lambda x: x["record"]["program"].update(outcomes=[]),
    "the block's flag": lambda x: x["plo_handover"].update(flag="another_flag"),
    "the block's confidence": lambda x: x["plo_handover"].update(confidence=99),
    "the source's address": lambda x: x["plo_handover"]["source"].update(address="https://catalog.example.edu/"),
    "the source's heading": lambda x: x["plo_handover"]["source"].update(heading="Another heading"),
    "a field the round does not write": lambda x: x["plo_handover"].update(note="added by hand"),
}
tmp = tempfile.mkdtemp()
try:
    os.makedirs(os.path.join(tmp, L.SLUG, "records"))

    def put(cn, text):
        with open(os.path.join(tmp, L.SLUG, "records", cn + ".json"), "w", encoding="utf-8") as fh:
            fh.write(text)

    for cn, text in texts.items():
        put(cn, text)
    check(not L.check(dest_dir=tmp), "the copies of the ten match the receipt")
    for name, edit in EDITS.items():
        missed = []
        for r in (x for x in recs if x["control_number"] in later):
            cn, x = r["control_number"], json.loads(texts[r["control_number"]])
            edit(x)
            put(cn, L._dump(x))
            if L.check(dest_dir=tmp) != ["%s: the file differs from the receipt" % cn] or fix_alone(r, O.before_round(L.SLUG, x)):
                missed.append(cn)
            put(cn, texts[cn])
        check(not missed, "%s changed under a later round's outcomes: both checks name the record (missed %s)" % (name, missed))
    for cn in later[:1]:
        put(cn, json.dumps(json.loads(texts[cn]), ensure_ascii=False) + "\n")
        check(L.check(dest_dir=tmp) == ["%s: the file differs from the receipt" % cn], "the same record in another layout is named")
        put(cn, texts[cn])
    for cn in (k for k in keys if later and k not in later):
        x, other = json.loads(texts[cn]), json.loads(texts[later[0]])
        x["plo_handover"], x["record"]["program"]["outcomes"] = other["plo_handover"], other["record"]["program"]["outcomes"]
        put(cn, L._dump(x))
        check(L.check(dest_dir=tmp) == ["%s: the file differs from the receipt" % cn],
              "%s: outcomes that no receipt gives this record are named" % cn)
        put(cn, texts[cn])
finally:
    shutil.rmtree(tmp, ignore_errors=True)

# ── 5. the re-read posts exactly these, and the display shows them ──────────
rows, skipped = C.load_rows(L.COLLEGE)
mine = {r["control_number"]: r for r in rows if r["extracted_run"] == L.RUN}
check(sorted(mine) == sorted(keys) and not [s for s in skipped if s["control_number"] in keys],
      "load_rows posts the settled records, and no other Sierra record, under the fix's run: %r" % sorted(mine))
check(all(mine[r["control_number"]]["checks"]["hand_filed"]
          == {"batch": r["batch"], "confidence": r["confidence"], "public": r["public"]} for r in recs),
      "each posts with its batch, confidence and public flag in checks")
check(all(not L.BARE.match(str(e.get("code") or "")) for row_ in mine.values() for _, _, e in L._entries(row_["record"])),
      "no posted record holds a code with no subject")
check(L.RUN.isdigit() and len(L.RUN) >= 6 and int(L.RUN) < 10 ** 9
      and all(int(r["before_extracted_run"]) < int(L.RUN) for r in recs),
      "the fix's run is above each row's hand run, so the re-read replaces it, and below every Actions run id")
sent = []


def fake_post(body):
    sent.append(body)
    return {"replaced_keys": [x["control_number"] for x in body["p_rows"]],
            "before": [{"control_number": x["control_number"]} for x in body["p_rows"]]}


receipt_path = C.reread_receipt_path(L.COLLEGE, "999999")
kept_receipt = open(receipt_path).read() if os.path.exists(receipt_path) else None
try:
    rc = C.reread(L.COLLEGE, "999999", post=fake_post, extracted_run=L.RUN)
    got = json.load(open(receipt_path))
finally:
    if kept_receipt is None:
        os.path.exists(receipt_path) and os.remove(receipt_path)
    else:
        open(receipt_path, "w").write(kept_receipt)
check(rc == 0 and sorted(x["control_number"] for b in sent for x in b["p_rows"]) == sorted(keys)
      and all(b["p_college"] == L.COLLEGE for b in sent),
      "step=reread with force=%s posts exactly the settled records of %s" % (L.RUN, L.COLLEGE))
check(got["rollback"] and "checked = false" in got["rollback"] and "r.extracted_run = %s" % L.RUN in got["rollback"]
      and len(got["before"]) == len(keys),
      "the re-read's receipt holds each replaced row's before-values and a rollback held to unchecked rows of this run")
check(L.REREAD == man["reread"] and "step=reread" in L.REREAD and ("force=%s" % L.RUN) in L.REREAD
      and ('college="%s"' % L.COLLEGE) in L.REREAD, "the receipt names the one dispatch line")
import _build_roep_display as D  # noqa: E402
shown = {k for k, *_ in D.college_records(set())}
check(all((("%s_%s" % (L.SLUG, r["control_number"])) in shown) == r["public"] for r in recs),
      "the display build shows each settled record that is public")

# ── 6. files only ───────────────────────────────────────────────────────────
check(not re.search(r"^\s*(import|from)\s+(urllib|requests|http|socket|subprocess)", src, re.M)
      and "SUPABASE" not in src and "_rpc(" not in src, "the script opens no connection and holds no key")

print("%d checks, %d failures" % (checks[0], len(failures)))
sys.exit(1 if failures else 0)
