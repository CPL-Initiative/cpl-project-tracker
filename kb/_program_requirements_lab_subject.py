#!/usr/bin/env python3
"""Give a lab code printed without its subject the subject its own catalog line prints (S819, Sierra College).

Sam, 2026-12-16: "Keep the seven Sierra records at 85 hidden until their course codes carry a subject. Fix the
subject first, then let them go public through the normal 80+ rule in the same load, with an undo."

THE FAULT. Sierra's catalog (Courseleaf) prints a lecture and its lab in one cell of a program's course list:

    PHYS 0205
      & 0205L        Principles of Physics: Mechanics
                     and Principles of Physics Laboratory: Mechanics

The second line names the lab by its number alone; its subject is the lecture's, and the line's own link says so
(title="PHYS 0205L"). The hand-read batches' reader kept the printed "0205L", a code with no subject, and the two
filers (kb/_program_requirements_staged_rounds.py, kb/_program_requirements_hand_filed.py) filed each such record
with the flag course_code_without_subject and public false, whatever its confidence.

THE RULE (lab_code_takes_its_line_subject), Sierra's catalog only: a code with no subject, held in the row of a
course that carries one, takes a subject only where the page copy shows all of:
  1. one course list on the page prints every subject-coded code the record holds (the list is the program's);
  2. in that list, the cell of a course in the same row prints "& <the bare code>" after that course;
  3. the line's own link names one full code, and it is the course's subject followed by the bare code.
A bare code that meets all three is written with its subject. One that does not (no page copy, no list holding the
record, no "&" line, a link naming another subject, a bare code that is a row's own course) is left as it is, and
its record keeps the flag and public false (off the display until S880; since then on it, with its low bar and this
flag); nothing is guessed. The rule is shown for Sierra's pages only; another
college's catalog needs its own page evidence before the rule is read there.

WHAT IT DOES NOT CHANGE. The entry stays where the reader put it, among its course's alternatives. The page prints
"&" (the lab is taken with the lecture), and the record shape has no field for a course taken with its row's
course, so the pairing as printed is kept on the record (hand_filed.subject_fix.codes[].printed) for a later read.
TOP codes and units decide nothing here.

PUBLIC. With every bare code of a record settled, the flag comes off and public is the filers' own line again
(confidence >= PUBLIC_AT); nothing sets it true by hand. A record with any bare code left keeps the flag and
public false.

THE LIVE ROWS. The ten rows are already in public.program_requirement_records, unchecked, and the college load
never touches a row already there. A settled record carries RUN as its extracted_run, above the hand runs its row
holds, so the established re-read path posts exactly these records and replaces each row only while it is still
unchecked:
    gh workflow run program-requirements-college.yml -f step=reread -f college="Sierra College" -f force=RUN
The re-read's receipt (kb/receipts/program_requirement_records_college_reread_sierra_<run>.json) holds each
replaced row's before-values and the rollback statement (Rule 10 a2). This script reads and writes files only: no
network, no database.

UNDO. The receipt (MANIFEST) keeps each record file's text as it stood, byte for byte, with its sha256, and each
batch manifest's entry as it stood:
    python3 kb/_program_requirements_lab_subject.py undo
writes each file back while it is still as this script left it (a file changed since is left and printed), and
restores the batch manifests' entries and counts. The rows: the re-read receipt's rollback.

    python3 kb/_program_requirements_lab_subject.py apply --pages DIR   # settle, rewrite, write the receipt
    python3 kb/_program_requirements_lab_subject.py --check             # the files match the receipt
    python3 kb/_program_requirements_lab_subject.py undo                # put every file back
DIR holds the page copies, <department>.html (the handoff branch cobix/handoff-20261215-commons-cards,
handoffs/20261215/inventory-only/sierra_pages/). Guard: tests/program_requirements_lab_subject_s819_test.py.
"""
from __future__ import annotations

import argparse
import hashlib
import html
import json
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import _program_requirements_hand_filed as H   # noqa: E402  (the public line, the flag and the record digest)
import _program_outcomes_add as O   # noqa: E402  (a record as it stood before a later round of printed outcomes)

COLLEGE_DIR = H.COLLEGE_DIR
PUBLIC_AT = H.PUBLIC_AT
NO_SUBJECT = H.NO_SUBJECT
RULE = "lab_code_takes_its_line_subject"
SLUG, COLLEGE = "sierra", "Sierra College"
# Above the hand runs the rows hold (20261215, 20261216) and below every Actions run id, so step=reread with
# force=RUN posts these records alone and a later plain re-read, which posts the newest run's, never picks it.
RUN = "202612161"
# Sam's ruling names these seven (batch hand_filed_20261214_rounds, #4899).
RULED = ("09789", "10859", "10862", "15562", "17909", "19207", "19208")
# An addition Sam did not name: the three of #4892 (batch hand_filed_20261215_matches) hidden by the same flag.
# To leave them as they are, run undo, make this one line ADDED = (), and run apply again.
ADDED = ("04303", "04308", "10839")
PAGES = {"branch": "cobix/handoff-20261215-commons-cards",
         "folder": "handoffs/20261215/inventory-only/sierra_pages"}
MANIFEST = os.path.join(COLLEGE_DIR, "sierra_lab_subject_s819.json")
BARE = re.compile(r"^\d")
REREAD = ('gh workflow run program-requirements-college.yml -f step=reread -f college="%s" -f force=%s'
          % (COLLEGE, RUN))

_TABLE = re.compile(r'<table[^>]*class="[^"]*sc_courselist[^"]*"[^>]*>(.*?)</table>', re.S)
_ROW = re.compile(r"<tr[^>]*>(.*?)</tr>", re.S)
_CELL = re.compile(r'<td[^>]*class="[^"]*codecol[^"]*"[^>]*>(.*?)</td>(.*)', re.S)
_LINK = re.compile(r'<a\b[^>]*\btitle="([^"]*)"[^>]*>(.*?)</a>', re.S)


def _text(fragment: str) -> str:
    """A fragment's printed words: tags out, entities read, every run of space (no-break included) one space."""
    return re.sub(r"[\s ]+", " ", html.unescape(re.sub(r"<[^>]+>", " ", fragment))).strip()


def page_lists(page_html: str) -> list[dict]:
    """Each course list a Courseleaf page prints: {"codes": every full code its rows link, "pairs": each "&" line}.
    A pair is {"lead", "bare", "code", "printed"}: the course the cell opens with, the code the "&" line prints,
    the full code that line's own link names, and the cell with its title as printed."""
    out = []
    for table in _TABLE.findall(page_html):
        codes, pairs = set(), []
        for row in _ROW.findall(table):
            m = _CELL.search(row)
            if not m:
                continue
            cell, rest = m.group(1), m.group(2)
            links = [(m2.start(), _text(m2.group(1)), _text(m2.group(2))) for m2 in _LINK.finditer(cell)]
            # The list's codes are every course its rows link, the title cell's too ("(also ESS 0014)").
            codes.update(_text(m2.group(1)) for m2 in _LINK.finditer(row))
            lead = None
            for at, title, shown in links:
                joined = _text(cell[:at]).endswith("&")
                if not joined:
                    lead = shown if not BARE.match(shown) else lead
                    continue
                if lead:
                    line = re.sub(r"<br\s*/?>", " / ", cell)
                    words = re.sub(r"<br\s*/?>", " / ", rest.split("</td>")[0])
                    pairs.append({"lead": lead, "bare": shown, "code": title,
                                  "printed": "%s | %s" % (_text(line), _text(words))})
        out.append({"codes": codes, "pairs": pairs})
    return out


def _entries(record: dict):
    """(block index, course, entry) for each course and each alternative object of a record."""
    for bi, block in enumerate(record.get("blocks") or []):
        for course in block.get("courses") or []:
            yield bi, course, course
            for a in course.get("alternatives") or []:
                if isinstance(a, dict):
                    yield bi, course, a


def bare_codes(record: dict) -> list[str]:
    """Every code of a record that opens with a digit: the filers' own test for a code with no subject."""
    return [str(e.get("code") or "") for _, _, e in _entries(record) if BARE.match(str(e.get("code") or ""))]


def settle(record: dict, page_html: str | None) -> tuple[list[dict], list[dict]]:
    """Give each bare code of record its subject, in place, where the page shows it (the rule above). Returns the
    codes settled, each with its evidence, and the ones left, each with why."""
    bare = [(bi, c, e) for bi, c, e in _entries(record) if BARE.match(str(e.get("code") or ""))]
    if not bare:
        return [], []
    left = lambda why: ([], [{"code": e["code"], "block": bi, "why": why} for bi, _, e in bare])
    if not page_html:
        return left("no page copy")
    full = {str(e["code"]) for _, _, e in _entries(record) if e.get("code") and not BARE.match(str(e["code"]))}
    lists = [(i, t) for i, t in enumerate(page_lists(page_html)) if full and full <= t["codes"]]
    if not lists:
        return left("no course list on the page prints every code of the record")
    settled, unsettled = [], []
    for bi, course, entry in bare:
        code = str(entry["code"])
        if entry is course:
            unsettled.append({"code": code, "block": bi, "why": "a row's own course, with no course before it"})
            continue
        row = [str(x.get("code") or "") for x in [course] + [a for a in course.get("alternatives") or []
                                                           if isinstance(a, dict)]]
        found = [(i, p) for i, t in lists for p in t["pairs"] if p["bare"] == code and p["lead"] in row]
        names = {p["code"] for _, p in found}
        if not found:
            unsettled.append({"code": code, "block": bi,
                              "why": "the list prints no '& %s' line after a course of its row" % code})
        elif len(names) != 1:
            unsettled.append({"code": code, "block": bi, "why": "the page names it %s" % " and ".join(sorted(names))})
        else:
            i, p = found[0]
            subject = p["lead"].rsplit(" ", 1)[0]
            if p["code"] != "%s %s" % (subject, code):
                unsettled.append({"code": code, "block": bi,
                                  "why": "its line's link names %s, not %s's subject" % (p["code"], p["lead"])})
                continue
            entry["code"] = p["code"]
            settled.append({"bare": code, "code": p["code"], "subject": subject, "with": p["lead"], "block": bi,
                            "course_list": i + 1, "printed": p["printed"]})
    return settled, unsettled


def page_file(rec: dict) -> str:
    """The page copy's file name for a record: its source address's last folder, .html."""
    url = str((rec.get("hand_filed") or {}).get("source_url") or rec.get("source_url") or "")
    path = url.split("#")[0].split("?")[0].rstrip("/")
    return "%s.html" % os.path.basename(path)


def fixed_record(rec: dict, page_html: str | None, page_name: str, page_sha: str | None) -> tuple[dict, list, list]:
    """The record as rewritten, with what was settled and what was left. A record with every bare code settled loses
    the flag, takes the public line again and carries RUN; one with any left is returned unchanged."""
    out = json.loads(json.dumps(rec))
    settled, unsettled = settle(out.get("record") or {}, page_html)
    if unsettled or not settled:
        return rec, [], unsettled
    hf = out["hand_filed"]
    hf["flags"] = [f for f in hf.get("flags") or [] if f != NO_SUBJECT]
    hf["public"] = hf["confidence"] >= PUBLIC_AT
    hf["subject_fix"] = {"rule": RULE, "by": "S819", "ruling": "Sam, 2026-12-16",
                         "page": {"file": page_name, "sha256": page_sha, **PAGES},
                         "before_extracted_run": rec.get("extracted_run"), "codes": settled}
    hf["filed_changes"] = list(hf.get("filed_changes") or []) + [
        "subject given to %s from the page's own '&' line (%s); the flag %s is off and public follows confidence"
        % (", ".join(s["bare"] for s in settled), RULE, NO_SUBJECT)]
    # The score is the repo scorer's own reading of the rewritten record, taken only where that scorer gives back
    # the filed score for the record as it stood (no state list, so nothing but the record goes in). Where it does
    # not, the filed score stays and the record says so.
    import _program_requirements_score as S
    if isinstance(rec.get("score"), dict) and not (rec["score"].get("coverage") or {}).get("listed") \
            and S.score(rec["record"], [], award=rec.get("award")) == rec["score"]:
        out["score"] = S.score(out["record"], [], award=rec.get("award"))
        hf["filed_changes"].append("rescored by the repo scorer over the rewritten record")
    else:
        hf["filed_changes"].append("score kept as filed: the scorer does not give it back from the record alone")
    out["extracted_run"] = RUN
    return out, settled, []


def _sha_text(text: str) -> str:
    return hashlib.sha256(text.encode("utf-8")).hexdigest()


def _dump(obj) -> str:
    return json.dumps(obj, ensure_ascii=False, indent=1) + "\n"


def _batch_manifest(dest_dir: str, batch: str) -> str:
    return os.path.join(dest_dir, "%s.json" % batch)


def _recount(man: dict) -> None:
    """A batch manifest's public counts, from its own record entries."""
    recs = [r for c in man["colleges"].values() for r in c["records"]]
    pub = sum(1 for r in recs if r["public"])
    at = sum(1 for r in recs if r["confidence"] >= PUBLIC_AT)
    man.update(public=pub, not_public=len(recs) - pub, held_from_public_by_flag=at - pub)


def apply(pages_dir: str, dest_dir: str = COLLEGE_DIR, log=print, groups=None) -> dict:
    """Settle each named record against its page copy, rewrite the ones settled, bring each batch manifest's entry
    and counts along, and return the receipt. A record with a bare code the page does not settle is left hidden,
    printed with why, and kept in the receipt's left."""
    groups = groups if groups is not None else (("ruled", RULED), ("added", ADDED))
    records, left, batches = [], [], {}
    for group, cns in groups:
        for cn in cns:
            path = os.path.join(dest_dir, SLUG, "records", "%s.json" % cn)
            with open(path, encoding="utf-8") as fh:
                before_text = fh.read()
            rec = json.loads(before_text)
            hf = rec.get("hand_filed") or {}
            if rec.get("college") != COLLEGE or NO_SUBJECT not in (hf.get("flags") or []):
                why = "not a %s record held by the flag %s" % (COLLEGE, NO_SUBJECT)
                left.append({"control_number": cn, "group": group, "why": why})
                log("left %s: %s" % (cn, why))
                continue
            name = page_file(rec)
            try:
                with open(os.path.join(pages_dir, name), encoding="utf-8") as fh:
                    page = fh.read()
            except OSError:
                page = None
            new, settled, unsettled = fixed_record(rec, page, name, _sha_text(page) if page else None)
            if not settled:
                why = "; ".join("%s: %s" % (u["code"], u["why"]) for u in unsettled) or "no bare code"
                left.append({"control_number": cn, "group": group, "title": rec.get("title"),
                             "award": rec.get("award"), "page": name, "why": why})
                log("left %s hidden (%s): %s" % (cn, name, why))
                continue
            with open(path, "w", encoding="utf-8") as fh:
                fh.write(_dump(new))
            nh = new["hand_filed"]
            for s in settled:
                log("%s %s: %s -> %s (with %s; %s, course list %d: %s)"
                    % (cn, rec.get("title"), s["bare"], s["code"], s["with"], name, s["course_list"], s["printed"]))
            records.append({"control_number": cn, "group": group, "title": rec.get("title"),
                            "award": rec.get("award"), "batch": nh["batch"], "confidence": nh["confidence"],
                            "public": nh["public"], "flags": nh["flags"], "page": name,
                            "page_sha256": nh["subject_fix"]["page"]["sha256"], "codes": settled,
                            "path": "kb/program_requirements_college/%s/records/%s.json" % (SLUG, cn),
                            "before_extracted_run": rec.get("extracted_run"),
                            "before_sha256": _sha_text(before_text), "before_text": before_text,
                            "after_sha256": _sha_text(_dump(new)), "sha256": H.sha(new)})
            batches.setdefault(nh["batch"], []).append((cn, new))
    batch_before = {}
    for batch, changed in sorted(batches.items()):
        mpath = _batch_manifest(dest_dir, batch)
        with open(mpath, encoding="utf-8") as fh:
            man = json.load(fh)
        keep = {k: man.get(k) for k in ("public", "not_public", "held_from_public_by_flag")}
        entries = {}
        for cn, new in changed:
            entry = next(r for r in man["colleges"][SLUG]["records"] if r["control_number"] == cn)
            entries[cn] = {k: entry[k] for k in ("public", "flags", "sha256")}
            entry.update(public=new["hand_filed"]["public"], flags=new["hand_filed"]["flags"], sha256=H.sha(new))
        _recount(man)
        with open(mpath, "w", encoding="utf-8") as fh:
            fh.write(_dump(man))
        batch_before[batch] = {"counts": keep, "entries": entries}
    pub = sum(1 for r in records if r["public"])
    receipt = {
        "what": "Sierra College program records whose lab codes took their subject from the page's own line",
        "rule": RULE, "ruling": "Sam, 2026-12-16: \"Keep the seven Sierra records at 85 hidden until their course "
                                "codes carry a subject. Fix the subject first, then let them go public through the "
                                "normal 80+ rule in the same load, with an undo.\"",
        "college": COLLEGE, "extracted_run": RUN, "public_at": PUBLIC_AT, "pages": PAGES,
        "named": sum(len(c) for _, c in groups), "settled": len(records), "left_hidden": len(left),
        "public": pub, "not_public": len(records) - pub,
        "codes_given_a_subject": sum(len(r["codes"]) for r in records),
        "by_group": {g: {"named": len(c), "settled": sum(1 for r in records if r["group"] == g),
                         "public": sum(1 for r in records if r["group"] == g and r["public"])} for g, c in groups},
        "groups": {"ruled": "the seven Sam's ruling names (batch hand_filed_20261214_rounds, #4899)",
                   "added": "an addition the ruling does not name: the three of #4892 held by the same flag "
                            "(batch hand_filed_20261215_matches); ADDED in the script is the one line that names them"},
        "reread": REREAD,
        "undo": "python3 kb/_program_requirements_lab_subject.py undo (writes each record file back from "
                "records[].before_text and each batch manifest's entries and counts from batch_before); the rows: "
                "the rollback in the re-read's receipt, kb/receipts/program_requirement_records_college_reread_"
                "%s_<run>.json, which holds each replaced row's before-values" % SLUG,
        "left": left, "batch_before": batch_before, "records": records}
    log("%d named; %d settled (%d codes given a subject), %d public, %d not public; %d left hidden"
        % (receipt["named"], len(records), receipt["codes_given_a_subject"], pub, len(records) - pub, len(left)))
    return receipt


def check(manifest_file: str = MANIFEST, dest_dir: str = COLLEGE_DIR) -> list[str]:
    """Each record the receipt names is filed as it left it, with no bare code, and its public line is the filers'. A later
    round of printed outcomes (kb/_program_outcomes_add.py) may stand on a record: what its own receipt says it added
    comes off before the two are compared, and nothing else does."""
    with open(manifest_file, encoding="utf-8") as fh:
        man = json.load(fh)
    bad = []
    for r in man["records"]:
        p = os.path.join(dest_dir, SLUG, "records", "%s.json" % r["control_number"])
        try:
            with open(p, encoding="utf-8") as fh:
                text = fh.read()
        except OSError:
            bad.append("%s: not filed" % r["control_number"])
            continue
        rec = json.loads(text)
        mine = O.before_round(SLUG, rec)
        if mine is not rec and text == _dump(rec):
            text = _dump(mine)
        if _sha_text(text) != r["after_sha256"]:
            bad.append("%s: the file differs from the receipt" % r["control_number"])
        if bare_codes(rec.get("record") or {}):
            bad.append("%s: a code with no subject" % r["control_number"])
        hf = rec.get("hand_filed") or {}
        if hf.get("public") != (hf.get("confidence", 0) >= PUBLIC_AT and NO_SUBJECT not in (hf.get("flags") or [])):
            bad.append("%s: public is not the 80+ line" % r["control_number"])
        if _sha_text(r["before_text"]) != r["before_sha256"]:
            bad.append("%s: the receipt's before text does not match its sha256" % r["control_number"])
    return bad


def undo(manifest_file: str = MANIFEST, dest_dir: str = COLLEGE_DIR, log=print) -> dict:
    """Write each record file back as it stood, and each batch manifest's entries and counts. A file that is no
    longer as this script left it is left, printed and counted."""
    with open(manifest_file, encoding="utf-8") as fh:
        man = json.load(fh)
    out = {"restored": 0, "left": []}
    back = set()
    for r in man["records"]:
        cn = r["control_number"]
        p = os.path.join(dest_dir, SLUG, "records", "%s.json" % cn)
        try:
            with open(p, encoding="utf-8") as fh:
                mine = _sha_text(fh.read()) == r["after_sha256"]
        except OSError:
            mine = False
        if not mine:
            out["left"].append(cn)
            log("left %s: the file is not as this script left it" % cn)
            continue
        with open(p, "w", encoding="utf-8") as fh:
            fh.write(r["before_text"])
        out["restored"] += 1
        back.add(cn)
    for batch, was in man["batch_before"].items():
        mpath = _batch_manifest(dest_dir, batch)
        with open(mpath, encoding="utf-8") as fh:
            bm = json.load(fh)
        for entry in bm["colleges"][SLUG]["records"]:
            if entry["control_number"] in was["entries"] and entry["control_number"] in back:
                entry.update(was["entries"][entry["control_number"]])
        _recount(bm)
        with open(mpath, "w", encoding="utf-8") as fh:
            fh.write(_dump(bm))
    log("undo of %s: %d record files restored, %d left. The rows: the rollback in the re-read's receipt"
        % (RULE, out["restored"], len(out["left"])))
    return out


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("cmd", nargs="?", choices=("apply", "undo"))
    ap.add_argument("--pages")
    ap.add_argument("--check", action="store_true")
    a = ap.parse_args(argv)
    if a.check:
        bad = check()
        for b in bad:
            print(b)
        print("lab-subject records: %s" % ("match the receipt" if not bad else "%d problems" % len(bad)))
        return 1 if bad else 0
    if a.cmd == "apply" and a.pages:
        if os.path.isfile(MANIFEST):
            print("a receipt is already filed (%s): run undo first" % os.path.relpath(MANIFEST, os.path.dirname(HERE)))
            return 2
        receipt = apply(a.pages)
        with open(MANIFEST, "w", encoding="utf-8") as fh:
            fh.write(_dump(receipt))
        return 0
    if a.cmd == "undo":
        left = undo()["left"]
        if not left:
            os.remove(MANIFEST)
        return 1 if left else 0
    ap.print_help()
    return 2


if __name__ == "__main__":
    sys.exit(main())
