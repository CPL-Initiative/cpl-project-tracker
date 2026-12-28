#!/usr/bin/env python3
"""File hand-read program records beside a college's harvest records, ready for the college load (S811).

Sam, 2026-12-14: unblock the programs "Not complete yet" wherever possible. COBIx's Programs bot read 102 program
pages by plain GETs of the live catalogs (curriQunet JSON, eLumen's content API, PDF text), parsed them with
deterministic code (no model call) and scored them with the repo's own scorer
(kb/_program_requirements_score.py); handoff branch cobix/handoff-20261214, commit fae1860, folder
handoffs/20261214/programs-incomplete/staged/<slug>/records/<control>.json. Each file is the repo's record shape
plus a "staging" block (confidence 0-100, source URL, match reason, flags).

WHAT THIS FILES. Each staged record goes to kb/program_requirements_college/<slug>/records/<control>.json with:
  extracted_run  HAND_RUN ("20261214"): the load function asks a numeric run of six digits or more. It sorts below
                 every Actions run id, so a later step=reread, which posts the newest run's records, never picks it.
  hand_filed     {"batch": BATCH, "confidence": 0-100, "public": confidence >= PUBLIC_AT, "by", "source", ...}: the
                 staging block, renamed, with the handoff it came from. The load copies batch, confidence and public
                 into the live row's checks (load_rows), so one filter on checks->>'hand_filed' finds the batch.
A record a read already filed under that control number is never replaced: the filer refuses it and says so.

PUBLIC. public says which side of PUBLIC_AT the reader's confidence falls on. The display build shows every record of a
batch on CPL Pathways with that confidence as its bar, and one under the line with the flag hand_filed_low_confidence
too (S880; kb/_program_confidence_bar.py with_reader). Until then the build left a record under the line out until a
person confirmed it (S811; Sam, December 16, 2026: "the 193 below 80 load held").

KEPT ACROSS A READ. A later extraction of the college replaces records/ (file_run); a hand-filed record the run did
not file again stays (file_run keeps it), so the branch keeps showing what loaded.

THE LOAD runs after the merge through the established path, one dispatch a college, naming its keys:
  gh workflow run program-requirements-college.yml -f step=load -f college="<registry name>" -f only=<keys>
The load function inserts and never touches a row already there; its receipt names every inserted key and the
rollback (delete ... where checked = false and control_number in (...)). The plan (MANIFEST) lists each college's
dispatch line.

A SECOND BATCH (S819; Sam, 2026-12-16: "load the 46 inventory-only programs that turned up in their college
catalogs, from staged_matches/, as an add-only PR with an undo"). BATCHES names each batch: its hand run, the handoff
it came from, and, where the handoff carries one, the summary list (a CSV beside the staged folders) that names every
program of the ask. A program the list names and no staged record covers is left out and printed with the list's own
reason (LEFT_OUT in the manifest), so none drops silently; a staged record the list does not name refuses the filing.
The first batch is BATCH below, unchanged; --batch names another.

A THIRD BATCH (S880; Sam, 2026-12-26: "I would like to make another run at the missing pieces of our college
collections next. Maybe there are untried options to get the remaining catalog data"). MISSING holds eight programs of
the two colleges with the most active programs and no record: four San Francisco prints under the state's own title and
four Skyline prints under a new one (flag close_match_verify, under the public line, so the display build shows them with
a low bar and their flags until a person confirms the match). All 142 programs of the two colleges carry their verdict in
kb/reference/programs/catalog_check_round_s880_2026-12-28.json.

A FOURTH BATCH (S880, the same ask at the next two colleges). MISSING_2 holds the programs of Ohlone (48) and Mt. San
Antonio (45) that had no record and that the 2026-27 catalog prints. All 93 carry their verdict in
kb/reference/programs/catalog_check_round_s880b_2026-12-28.json.

TWO THINGS THE FILER DOES TO A STAGED RECORD, each named on the record (hand_filed.filed_changes) and printed:
  bare alternatives   an alternative staged as a bare code ("MATH 1AH") is written as the record shape's object
                      ({"code", "units": null, "units_max": null}), the scorer's own reading of a bare code
                      (kb/_program_requirements_score.py alternatives()). The display build reads objects only.
  NO_SUBJECT          a course or alternative whose code opens with a digit ("0010L", from a printed "PHYS 0010 &
                      0010L") names no subject: the reader took a lecture's lab for an alternative. The record files
                      and loads with the flag course_code_without_subject and public false, whatever its confidence,
                      until the page is read again; nothing in it is corrected by hand.
                      Sierra's (S819; Sam, 2026-12-16): kb/_program_requirements_lab_subject.py gives a lab
                      code the subject its own catalog line prints and files the record again under its
                      own run; filing this batch again would put the staged code back.

    python3 kb/_program_requirements_hand_filed.py file --from DIR [--batch NAME]   # write the records and the manifest
    python3 kb/_program_requirements_hand_filed.py --check [--batch NAME]           # the records match the manifest
    python3 kb/_program_requirements_hand_filed.py --check --all                    # every batch
Guards: tests/program_requirements_hand_filed_s811_test.py; the third and fourth, tests/catalog_check_round_s880_test.py.
"""
from __future__ import annotations

import argparse
import csv
import glob
import hashlib
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
COLLEGE_DIR = os.path.join(HERE, "program_requirements_college")
BATCH = "hand_filed_20261214"
HAND_RUN = "20261214"
PUBLIC_AT = 80
HANDOFF = {"branch": "cobix/handoff-20261214", "commit": "fae1860",
           "folder": "handoffs/20261214/programs-incomplete/staged", "by": "COBIx's Programs bot (cobi-cto)",
           "filed_by": "S811 (SkyPlover's worker)"}
MANIFEST = os.path.join(COLLEGE_DIR, "%s.json" % BATCH)
# Kept from the staged file as they are; the staging block becomes hand_filed, and nothing else is added.
DROP = ("staging",)
# The 46 inventory-only programs found in their college catalogs after all (COBIx's FOR_SKY.md, Ask 6).
MATCHES = "hand_filed_20261215_matches"
# The eight of San Francisco's 92 and Skyline's 50 missing programs whose current catalog prints them (S880).
MISSING = "hand_filed_20261228_missing"
# The ones of Ohlone's 48 and Mt. San Antonio's 45 missing programs whose current catalog prints them (S880).
MISSING_2 = "hand_filed_20261228_missing_2"
BATCHES = {
    BATCH: {"extracted_run": HAND_RUN, "handoff": HANDOFF, "summary": None},
    MATCHES: {
        "extracted_run": "20261215",
        "handoff": {"branch": "cobix/handoff-20261215-commons-cards", "commit": "6ce18e2",
                    "folder": "handoffs/20261215/inventory-only/staged_matches", "ask": "FOR_SKY.md, Ask 6",
                    "by": "COBIx's Programs bot (cobi-cto)", "filed_by": "S819 (SkyYellowlegs's worker)"},
        "summary": "staged_matches_20261215.csv"},
    MISSING: {
        "extracted_run": "20261228",
        "handoff": {"branch": "claude/missing-records-s880", "folder": "kb/college_reads",
                    "reads": "college-page-read runs 52198657499 (San Francisco), 52201743649 and 52202209105 (Skyline)",
                    "by": "the missing-records worker (S880)", "filed_by": "the missing-records worker (S880)"},
        "summary": None},
    MISSING_2: {
        "extracted_run": "20261228",
        "handoff": {"branch": "claude/missing-records-2-s880", "folder": "kb/college_reads",
                    "reads": "college-page-read runs 52388462599 and 52390356886 (Ohlone and Mt. San Antonio), "
                             "52392929076 and 52394066414 (Mt. San Antonio)",
                    "by": "the missing-records worker (S880)", "filed_by": "the missing-records worker (S880)"},
        "summary": None},
}
# Staging keys a later handoff added; each is carried into hand_filed only where the staged file has it.
EXTRA = ("parser_notes", "found_in_catalog_after_all", "closed_list")
NO_SUBJECT = "course_code_without_subject"


def shape_alternatives(record: dict) -> tuple[int, list[str]]:
    """Write each bare-code alternative of record as an object, in place; returns how many were rewritten and the
    codes, of courses and alternatives alike, that open with a digit (no subject)."""
    rewritten, no_subject = 0, []
    for block in record.get("blocks") or []:
        for course in block.get("courses") or []:
            alts = course.get("alternatives")
            if isinstance(alts, list):
                for i, a in enumerate(alts):
                    if isinstance(a, str):
                        alts[i] = {"code": a, "units": None, "units_max": None}
                        rewritten += 1
            for entry in [course] + [a for a in (alts or []) if isinstance(a, dict)]:
                code = str(entry.get("code") or "")
                if code[:1].isdigit():
                    no_subject.append(code)
    return rewritten, no_subject


def manifest_path(batch: str = BATCH, dest_dir: str = COLLEGE_DIR) -> str:
    return os.path.join(dest_dir, "%s.json" % batch)


def sha(obj) -> str:
    return hashlib.sha256(json.dumps(obj, sort_keys=True, ensure_ascii=False).encode()).hexdigest()


def before_outcomes(slug: str, rec: dict) -> dict:
    """A record file as it stood before printed program outcomes were added to it (its plo_handover block, S819 and
    S880). A manifest pins the record as filed, and a hand-over of outcomes only adds. At a college of S880's rounds only
    what the round's own receipt says it added comes off (before_round in kb/_program_outcomes_add.py)."""
    h = rec.get("plo_handover")
    if not isinstance(h, dict):
        return rec
    import _program_outcomes_add as O
    if slug in O.COLLEGES:
        return O.before_round(slug, rec)
    out = json.loads(json.dumps(rec))
    del out["plo_handover"]
    out["record"]["program"]["outcomes"] = (h.get("before") or {}).get("outcomes") or []
    return out


def hand_filed_record(staged: dict, staged_sha: str, batch: str = BATCH) -> dict:
    """The record as filed: the staged record less its staging block, with the batch's hand run and the hand_filed
    block."""
    cfg = BATCHES[batch]
    st = dict(staged.get("staging") or {})
    conf = st.get("confidence")
    if not isinstance(conf, (int, float)) or isinstance(conf, bool) or not 0 <= conf <= 100:
        raise ValueError("%s: staging.confidence %r is not a 0-100 number" % (staged.get("control_number"), conf))
    out = json.loads(json.dumps({k: v for k, v in staged.items() if k not in DROP}))
    rewritten, no_subject = shape_alternatives(out.get("record") or {})
    out["extracted_run"] = cfg["extracted_run"]
    out["hand_filed"] = {
        "batch": batch, "confidence": int(conf), "public": conf >= PUBLIC_AT,
        "source_url": st.get("source_url") or staged.get("source_url"), "retrieved": st.get("retrieved"),
        "match_confidence": st.get("match_confidence"), "match_why": st.get("match_why"),
        "machine_bar": st.get("machine_bar"), "flags": list(st.get("flags") or []),
        "parser_issues": list(st.get("parser_issues") or []), "handoff": cfg["handoff"], "staged_sha256": staged_sha}
    out["hand_filed"].update({k: st[k] for k in EXTRA if k in st})
    changes = []
    if rewritten:
        changes.append("%d bare alternative codes written as objects" % rewritten)
    if no_subject:
        out["hand_filed"]["public"] = False
        out["hand_filed"]["flags"].append(NO_SUBJECT)
        changes.append("public false: a code with no subject (%s)" % ", ".join(no_subject))
    if changes:
        out["hand_filed"]["filed_changes"] = changes
    return out


def summary_rows(src_dir: str, batch: str) -> list[dict] | None:
    """The handoff's summary list for a batch (one row a program of the ask), or None where the batch has none."""
    name = BATCHES[batch]["summary"]
    if not name:
        return None
    with open(os.path.join(src_dir, name), encoding="utf-8", newline="") as fh:
        return [{"college": r["college"], "control_number": r["COCI control number"], "title": r["title"],
                 "award": r["award"], "status": (r.get("status") or "").strip()} for r in csv.DictReader(fh)]


def file_batch(src_dir: str, dest_dir: str = COLLEGE_DIR, log=print, batch: str = BATCH) -> dict:
    """File every staged record under src_dir/<slug>/records/ into dest_dir/<slug>/records/, and return the
    manifest. A control number a read already filed is refused, with its reason, and nothing of it is written."""
    cfg = BATCHES[batch]
    plan, refused, staged_keys = {}, [], set()
    for path in sorted(glob.glob(os.path.join(src_dir, "*", "records", "*.json"))):
        slug = os.path.basename(os.path.dirname(os.path.dirname(path)))
        with open(path, encoding="utf-8") as fh:
            staged = json.load(fh)
        cn = str(staged.get("control_number") or os.path.splitext(os.path.basename(path))[0])
        dst = os.path.join(dest_dir, slug, "records", "%s.json" % cn)
        why = None
        if not os.path.isdir(os.path.join(dest_dir, slug)):
            why = "no harvest folder for %s" % slug
        elif os.path.exists(dst):
            with open(dst, encoding="utf-8") as fh:
                prior = json.load(fh)
            if (prior.get("hand_filed") or {}).get("batch") != batch:
                why = "a read already filed %s (run %s)" % (cn, prior.get("extracted_run"))
        elif staged.get("error") or not isinstance(staged.get("record"), dict):
            why = "no record in the staged file"
        staged_keys.add((staged.get("college"), cn))
        if why:
            refused.append({"slug": slug, "control_number": cn, "why": why})
            log("skip %s %s: %s" % (slug, cn, why))
            continue
        rec = hand_filed_record(staged, sha(staged), batch)
        for change in rec["hand_filed"].get("filed_changes") or []:
            log("note %s %s: %s" % (slug, cn, change))
        os.makedirs(os.path.dirname(dst), exist_ok=True)
        with open(dst, "w", encoding="utf-8") as fh:
            json.dump(rec, fh, ensure_ascii=False, indent=1)
            fh.write("\n")
        col = plan.setdefault(slug, {"college": rec["college"], "records": []})
        col["records"].append({"control_number": cn, "title": rec.get("title"), "award": rec.get("award"),
                               "confidence": rec["hand_filed"]["confidence"], "public": rec["hand_filed"]["public"],
                               "flags": rec["hand_filed"]["flags"],
                               "source_url": rec["hand_filed"]["source_url"],
                               "outcomes": len(((rec.get("record") or {}).get("program") or {}).get("outcomes") or []),
                               "sha256": sha(rec)})
    for slug, col in plan.items():
        keys = ",".join(r["control_number"] for r in col["records"])
        col["load"] = ('gh workflow run program-requirements-college.yml -f step=load -f college="%s" -f only=%s'
                       % (col["college"], keys))
    n = sum(len(c["records"]) for c in plan.values())
    pub = sum(1 for c in plan.values() for r in c["records"] if r["public"])
    manifest = {"batch": batch, "extracted_run": cfg["extracted_run"], "public_at": PUBLIC_AT,
                "handoff": cfg["handoff"],
                "records": n, "public": pub, "not_public": n - pub, "refused": refused,
                "with_outcomes": sum(1 for c in plan.values() for r in c["records"] if r["outcomes"]),
                "rollback": "per college, the load receipt's rollback (kb/receipts/program_requirement_records_college_"
                            "<slug>_<run>.json); the batch as a whole: delete from public.program_requirement_records "
                            "where checked = false and checks->'hand_filed'->>'batch' = '%s';" % batch,
                "colleges": dict(sorted(plan.items()))}
    listed = summary_rows(src_dir, batch)
    if listed is not None:
        # The ask's own list against the staged folders: a listed program with no staged record is left out with the
        # list's reason; a staged record the list does not name is a mismatch, and the filing stops.
        named = {(r["college"], r["control_number"]) for r in listed}
        stray = sorted(staged_keys - named)
        if stray:
            raise ValueError("staged records the summary list does not name: %r" % stray)
        left = [r for r in listed if (r["college"], r["control_number"]) not in staged_keys]
        for r in left:
            log("skip %s %s %s: %s" % (r["college"], r["control_number"], r["title"], r["status"] or "no staged record"))
        manifest["listed"] = len(listed)
        manifest["left_out"] = [{"college": r["college"], "control_number": r["control_number"], "title": r["title"],
                                 "award": r["award"], "why": r["status"] or "no staged record"} for r in left]
        log("the list names %d programs: %d staged, %d left out for a person" % (len(listed), len(staged_keys), len(left)))
    at = sum(1 for c in plan.values() for r in c["records"] if r["confidence"] >= PUBLIC_AT)
    manifest["at_or_over_public_line"] = at
    manifest["held_from_public_by_flag"] = at - pub
    log("filed %d hand-read records (%d at %d or more, %d public, %d not public), %d refused"
        % (n, at, PUBLIC_AT, pub, n - pub, len(refused)))
    return manifest


def check(manifest_file: str = MANIFEST, dest_dir: str = COLLEGE_DIR) -> list[str]:
    """Each manifest record is filed as named; returns the problems (empty when all match)."""
    with open(manifest_file, encoding="utf-8") as fh:
        man = json.load(fh)
    bad = []
    for slug, col in man["colleges"].items():
        for r in col["records"]:
            p = os.path.join(dest_dir, slug, "records", "%s.json" % r["control_number"])
            try:
                with open(p, encoding="utf-8") as fh:
                    rec = json.load(fh)
            except (OSError, ValueError):
                bad.append("%s %s: not filed" % (slug, r["control_number"]))
                continue
            if sha(before_outcomes(slug, rec)) != r["sha256"]:
                bad.append("%s %s: the filed record differs from the manifest" % (slug, r["control_number"]))
    return bad


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("cmd", nargs="?", choices=("file",))
    ap.add_argument("--from", dest="src")
    ap.add_argument("--check", action="store_true")
    ap.add_argument("--batch", default=BATCH, choices=sorted(BATCHES))
    ap.add_argument("--all", action="store_true", help="--check every batch")
    a = ap.parse_args(argv)
    if a.check:
        bad = [b for name in (sorted(BATCHES) if a.all else [a.batch]) for b in check(manifest_path(name))]
        for b in bad:
            print(b)
        print("hand-filed records: %s" % ("match the manifest" if not bad else "%d problems" % len(bad)))
        return 1 if bad else 0
    if a.cmd == "file" and a.src:
        man = file_batch(a.src, batch=a.batch)
        with open(manifest_path(a.batch), "w", encoding="utf-8") as fh:
            json.dump(man, fh, ensure_ascii=False, indent=1)
            fh.write("\n")
        return 0
    ap.print_help()
    return 2


if __name__ == "__main__":
    sys.exit(main())
