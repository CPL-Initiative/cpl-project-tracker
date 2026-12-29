#!/usr/bin/env python3
"""File the 446 staged program records of the Dec 14 rounds beside their colleges' harvest records (S819).

Sam, 2026-12-16: "Pull cobix/handoff-20261215-commons-cards (commit 339688851d) and load
handoffs/20261215/staged-446/ per its FOR_SKY.md. These are the 446 staged program records from the Dec 14 rounds
that #4894 couldn't reach. Load them add-only with an undo: the 253 at 80+ confidence go public, and the 193 below
80 load held. The one exception is West Valley 35588, which replaces an existing failed-read file instead of adding
a new one."

The folder holds <slug>/records/<control>.json in the repo's record shape plus a "staging" block (confidence 0-100,
source URL, match reason, flags), and manifest.csv with one row a record (college, control_number, confidence,
source_page, why_below_80). The first hand-read batch (kb/_program_requirements_hand_filed.py, S811, #4817) set the
filed shape, and this batch keeps it: the same hand_filed block, the same public line, the same load path. It is its
own file so the two batches never edit one another; a second batch (#4892, open beside this one) changes that filer.

WHAT THIS FILES. Each staged record goes to kb/program_requirements_college/<slug>/records/<control>.json with:
  extracted_run  HAND_RUN: numeric, six digits or more, as the load function asks, and below every Actions run id,
                 so a later step=reread, which posts the newest run's records, never picks it.
  hand_filed     batch (BATCH, the one flag that finds or removes the whole load), confidence 0-100, public, the
                 staging block's source and match fields, the manifest's why_below_80, the handoff, and the staged
                 file's sha256. The load copies batch, confidence and public into the live row's checks
                 (kb/_program_requirements_college.py load_rows).

ADD-ONLY. A control number that already has a file is refused, printed with its reason, and counted. A record the
load itself leaves out (load_rows: a hard stop, such as a page the tab rule gives to another listed program) is taken
back out, printed with the loader's reason and kept in the manifest's left_out, because only= naming it would refuse
its college's whole load. REPLACES names
the one exception, West Valley 35588: main's file there is a failed read (an extraction that ran past its output
limit; "record" is null and "error" is set), which no load ever posted. The filer replaces it only while it is still
that failed read; the manifest keeps the earlier file whole (replaced[].before_text, byte for byte, with its sha256
and the main commit it was read at), and undo puts it back.

PUBLIC. Confidence PUBLIC_AT (80) or more is public. Below it the record loads with public false: in the table and
counted as collected with its gap named. Until S880 the display build left such a record out, as the words above ask;
since then it shows both on CPL Pathways with that confidence as the bar, and one below the line with the flag
hand_filed_low_confidence (kb/_program_confidence_bar.py with_reader).

AN EARLIER VERDICT. HELD_EARLIER names four City College of San Francisco programs an earlier reading holds with no
record; they are left out the same way, for a person to rule.

THREE THINGS THE FILER DOES TO A STAGED RECORD, each named on the record (hand_filed.filed_changes) and printed. The
first two are the rules #4892 set for its batch, so the two batches read alike:
  rescore             a degree total the standing rescore reads differently (kb/_program_requirements_rescore.py)
                      takes that reading, as the rescore's own run would write it.
  bare alternatives   an alternative staged as a bare code ("MATH 1AH") is written as the record shape's object
                      ({"code", "units": null, "units_max": null}), the scorer's own reading of a bare code. The
                      display build reads objects only.
  NO_SUBJECT          a course or alternative whose code opens with a digit ("0205L", from a printed "MATH 0031 &
                      0205L") names no subject: the reader took a lecture's lab for an alternative. The record files
                      and loads with the flag course_code_without_subject and public false, whatever its confidence,
                      until the page is read again; nothing in it is corrected by hand.
                      Sierra's (S819; Sam, 2026-12-16): kb/_program_requirements_lab_subject.py gives a lab
                      code the subject its own catalog line prints and files the record again under its
                      own run; filing this batch again would put the staged code back.

THE LOAD runs after the merge through the established path, one dispatch a college, naming its keys:
  gh workflow run program-requirements-college.yml -f step=load -f college="<registry name>" -f only=<keys>
The load function inserts and never touches a row already there; its receipt names every inserted key and its
rollback. The manifest lists each college's dispatch line. This script reads and writes files only: no network, no
database.

UNDO, one command for the files and one statement for the rows:
  python3 kb/_program_requirements_staged_rounds.py undo
deletes each record this batch filed (a file that is no longer this batch's is left and printed) and writes West
Valley 35588's failed-read file back from the manifest.
  delete from public.program_requirement_records
  where checked = false and checks->'hand_filed'->>'batch' = 'hand_filed_20261214_rounds';

    python3 kb/_program_requirements_staged_rounds.py file --from DIR   # write the records and the manifest
    python3 kb/_program_requirements_staged_rounds.py --check           # the records match the manifest
    python3 kb/_program_requirements_staged_rounds.py undo              # take the batch's files back out
Guard: tests/program_requirements_staged_rounds_s819_test.py.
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
sys.path.insert(0, HERE)
import _program_records_read_again as read_again  # noqa: E402  (a record that a later read put in place of this batch's)
import _program_requirements_hand_filed as H   # noqa: E402  (the first batch: the public line and the record digest)
import _program_requirements_rescore as RS     # noqa: E402  (the standing rescore of a degree total)

COLLEGE_DIR = H.COLLEGE_DIR
PUBLIC_AT = H.PUBLIC_AT
BATCH = "hand_filed_20261214_rounds"
HAND_RUN = "20261216"
MAIN_CHECKED = "e7af276c6193dab5cd59f49bbde604c906c09feb"
HANDOFF = {"branch": "cobix/handoff-20261215-commons-cards", "commit": "339688851d",
           "folder": "handoffs/20261215/staged-446", "note": "FOR_SKY.md",
           "by": "COBIx's Programs bot (cobi-cto)", "filed_by": "S819"}
MANIFEST = os.path.join(COLLEGE_DIR, "%s.json" % BATCH)
SUMMARY = "manifest.csv"
# The staging block becomes hand_filed; nothing else is dropped or added.
DROP = ("staging",)
EXTRA = ("closed_list", "confidence_note")
NO_SUBJECT = "course_code_without_subject"
# The one record that is not a plain add (FOR_SKY.md, "Main checked"): main's file is a failed read.
REPLACES = {("west_valley", "35588")}
# Four staged reads meet an earlier recorded verdict that the program has no record, each pinned by a test. All four
# were staged at confidence 50 on a catalog label that is not the program's title and award, or a third of its listed
# courses. They are left out, printed and kept in left_out, with a hunt row, until a person rules between the two.
HELD_EARLIER = {
    ("city_of_san_francisco", "09178"): "held with no record by the hand reading of S713 (its list matches a third of "
                                        "the state's list; kb/_program_piles_s720_ccsf.py HAND)",
    ("city_of_san_francisco", "17952"): "held with no record by the hand reading of S713 (the pages from its heading "
                                        "name none of the state's listed courses; kb/_program_piles_s720_ccsf.py HAND)",
    ("city_of_san_francisco", "30907"): "named a gap in the college's own file (no_record_s713.json, "
                                        "noncredit_not_in_catalog: the 2026-27 catalog prints it under no heading)",
    ("city_of_san_francisco", "36386"): "named a gap in the college's own file (no_record_s713.json, "
                                        "noncredit_not_in_catalog: the 2026-27 catalog prints it under no heading)",
}
ROLLBACK_SQL = ("delete from public.program_requirement_records where checked = false "
                "and checks->'hand_filed'->>'batch' = '%s';" % BATCH)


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


def failed_read(prior: dict) -> bool:
    """Whether a filed record is a failed read: an error, no record body, and not a hand-read one. No load posts it
    (load_rows leaves out a record with an error)."""
    return bool(prior.get("error")) and prior.get("record") is None and "hand_filed" not in prior


def summary_rows(src_dir: str) -> dict:
    """The handoff's manifest.csv, keyed (college, control number)."""
    with open(os.path.join(src_dir, SUMMARY), encoding="utf-8", newline="") as fh:
        return {(r["college"], r["control_number"]): r for r in csv.DictReader(fh)}


def filed_record(staged: dict, staged_sha: str, why_below: str = "") -> dict:
    """The record as filed: the staged record less its staging block, with HAND_RUN and the hand_filed block."""
    st = dict(staged.get("staging") or {})
    conf = st.get("confidence")
    if not isinstance(conf, (int, float)) or isinstance(conf, bool) or not 0 <= conf <= 100:
        raise ValueError("%s: staging.confidence %r is not a 0-100 number" % (staged.get("control_number"), conf))
    out = json.loads(json.dumps({k: v for k, v in staged.items() if k not in DROP}))
    rewritten, no_subject = shape_alternatives(out.get("record") or {})
    out["extracted_run"] = HAND_RUN
    out["hand_filed"] = {
        "batch": BATCH, "confidence": int(conf), "public": conf >= PUBLIC_AT,
        "source_url": st.get("source_url") or staged.get("source_url"), "retrieved": st.get("retrieved"),
        "match_confidence": st.get("match_confidence"), "match_why": st.get("match_why"),
        "machine_bar": st.get("machine_bar"), "flags": list(st.get("flags") or []),
        "parser_issues": list(st.get("parser_issues") or []), "handoff": HANDOFF, "staged_sha256": staged_sha}
    out["hand_filed"].update({k: st[k] for k in EXTRA if k in st})
    if why_below:
        out["hand_filed"]["why_below_80"] = why_below
    changes = []
    arith = RS.rescore(out) if isinstance(out.get("score"), dict) else None
    if arith is not None:
        # The repo's standing rescore of a degree total (kb/_program_requirements_rescore.py), as its run writes it.
        if arith.get("rescored") == RS.RULING_LOCAL_OVERLAP:
            rec, notes = RS.R.local_degree_ge_overlap(out["record"], out.get("award"), out["score"]["arithmetic"])
            out["record"] = rec
            out["reconciled"] = (out.get("reconciled") or []) + notes
        out["score"]["arithmetic"] = arith
        out["score"]["pass"] = RS.passes(out["score"])
        changes.append("degree arithmetic rescored by the current rule (%s)" % RS.how(arith))
    if rewritten:
        changes.append("%d bare alternative codes written as objects" % rewritten)
    if no_subject:
        out["hand_filed"]["public"] = False
        out["hand_filed"]["flags"].append(NO_SUBJECT)
        changes.append("public false: a code with no subject (%s)" % ", ".join(no_subject))
    if changes:
        out["hand_filed"]["filed_changes"] = changes
    return out


def load_skips(college: str, folder: str) -> dict:
    """{control number: why} for each record of a college's folder that the load leaves out (load_rows)."""
    import _program_requirements_college as C
    return {str(e["control_number"]): e["why"] for e in C.load_rows(college, folder)[1]}


def file_batch(src_dir: str, dest_dir: str = COLLEGE_DIR, log=print, earlier: dict | None = None,
               loader=None) -> dict:
    """File every staged record under src_dir/<slug>/records/ into dest_dir/<slug>/records/, and return the
    manifest. A control number that already has a file is refused with its reason and nothing of it is written,
    except a REPLACES key whose file is a failed read. earlier is the manifest of an earlier filing of this batch
    (a second run over its own files): its replaced entries are carried, so the first before copy is never lost.
    loader(college, folder) names the records the load would leave out, {control number: why} (load_skips)."""
    listed = summary_rows(src_dir)
    kept_before = {(e["slug"], e["control_number"]): e for e in (earlier or {}).get("replaced") or []}
    plan, refused, replaced, staged_keys, left_out = {}, [], [], set(), []
    for path in sorted(glob.glob(os.path.join(src_dir, "*", "records", "*.json"))):
        slug = os.path.basename(os.path.dirname(os.path.dirname(path)))
        with open(path, encoding="utf-8") as fh:
            staged = json.load(fh)
        cn = str(staged.get("control_number") or os.path.splitext(os.path.basename(path))[0])
        dst = os.path.join(dest_dir, slug, "records", "%s.json" % cn)
        staged_keys.add((staged.get("college"), cn))
        row = listed.get((staged.get("college"), cn))
        why, before = None, kept_before.get((slug, cn))
        if not os.path.isdir(os.path.join(dest_dir, slug)):
            why = "no harvest folder for %s" % slug
        elif row is None:
            why = "the handoff's manifest.csv does not name it"
        elif staged.get("error") or not isinstance(staged.get("record"), dict):
            why = "no record in the staged file"
        elif os.path.exists(dst):
            with open(dst, encoding="utf-8") as fh:
                before_text = fh.read()
            prior = json.loads(before_text)
            if (prior.get("hand_filed") or {}).get("batch") == BATCH:
                pass   # this batch's own file, filed again
            elif (slug, cn) in REPLACES and failed_read(prior):
                before = {"slug": slug, "control_number": cn, "college": prior.get("college"),
                          "path": os.path.relpath(dst, os.path.dirname(os.path.dirname(dest_dir))),
                          "why": "a failed read (%s), never loaded; FOR_SKY.md names it the one replace"
                                 % str(prior.get("error"))[:120],
                          "before_extracted_run": prior.get("extracted_run"),
                          "before_main": MAIN_CHECKED,
                          "before_sha256": hashlib.sha256(before_text.encode("utf-8")).hexdigest(),
                          "before_text": before_text}
                log("replace %s %s: %s" % (slug, cn, before["why"]))
            elif (slug, cn) in REPLACES:
                why = "the file to replace is no longer a failed read (run %s): left as it is" % prior.get("extracted_run")
            else:
                why = "a read already filed %s (run %s)" % (cn, prior.get("extracted_run"))
        if why:
            refused.append({"slug": slug, "control_number": cn, "why": why})
            log("skip %s %s: %s" % (slug, cn, why))
            continue
        if (slug, cn) in HELD_EARLIER and not os.path.exists(dst):
            st = staged.get("staging") or {}
            left_out.append({"slug": slug, "college": staged.get("college"), "control_number": cn,
                             "title": staged.get("title"), "award": staged.get("award"),
                             "confidence": st.get("confidence"), "source_url": st.get("source_url"),
                             "why": "an earlier verdict holds it: %s" % HELD_EARLIER[(slug, cn)]})
            log("skip %s %s: an earlier verdict holds it: %s" % (slug, cn, HELD_EARLIER[(slug, cn)]))
            continue
        rec = filed_record(staged, H.sha(staged), (row.get("why_below_80") or "").strip())
        if int(row["confidence"]) != rec["hand_filed"]["confidence"]:
            raise ValueError("%s %s: manifest.csv says confidence %s, the staged record %s"
                             % (slug, cn, row["confidence"], rec["hand_filed"]["confidence"]))
        if before:
            rec["hand_filed"]["replaces"] = {k: before[k] for k in ("why", "before_extracted_run", "before_main",
                                                                    "before_sha256")}
            replaced.append(before)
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
                               "why_below_80": rec["hand_filed"].get("why_below_80"),
                               "source_url": rec["hand_filed"]["source_url"],
                               "outcomes": len(((rec.get("record") or {}).get("program") or {}).get("outcomes") or []),
                               "replaces_failed_read": bool(before),
                               "sha256": H.sha(rec)})
    if loader is not None:
        # A record the load itself leaves out (load_rows: a hard stop such as a page the tab rule gives to another
        # listed program) is not filed: only= naming it would refuse the college's whole load. It is taken back out,
        # printed with the loader's own reason, and kept in the manifest's left_out.
        for slug in sorted(plan):
            col = plan[slug]
            why = loader(col["college"], os.path.join(dest_dir, slug))
            for r in [r for r in col["records"] if r["control_number"] in why]:
                cn = r["control_number"]
                dst = os.path.join(dest_dir, slug, "records", "%s.json" % cn)
                before = next((e for e in replaced if (e["slug"], e["control_number"]) == (slug, cn)), None)
                if before:
                    with open(dst, "w", encoding="utf-8") as fh:
                        fh.write(before["before_text"])
                    replaced.remove(before)
                else:
                    os.remove(dst)
                col["records"].remove(r)
                left_out.append({"slug": slug, "college": col["college"], "control_number": cn, "title": r["title"],
                                 "award": r["award"], "confidence": r["confidence"],
                                 "source_url": r["source_url"], "why": "the load leaves it out: %s" % why[cn]})
                log("skip %s %s: the load leaves it out: %s" % (slug, cn, why[cn]))
            if not col["records"]:
                del plan[slug]
    stray = sorted(k for k in listed if k not in staged_keys)
    for college, cn in stray:
        refused.append({"slug": None, "college": college, "control_number": cn,
                        "why": "manifest.csv names it and the folder holds no staged record"})
        log("skip %s %s: manifest.csv names it and the folder holds no staged record" % (college, cn))
    for slug, col in plan.items():
        keys = ",".join(r["control_number"] for r in col["records"])
        col["load"] = ('gh workflow run program-requirements-college.yml -f step=load -f college="%s" -f only=%s'
                       % (col["college"], keys))
    recs = [r for c in plan.values() for r in c["records"]]
    n, pub = len(recs), sum(1 for r in recs if r["public"])
    at = sum(1 for r in recs if r["confidence"] >= PUBLIC_AT)
    manifest = {"batch": BATCH, "extracted_run": HAND_RUN, "public_at": PUBLIC_AT, "handoff": HANDOFF,
                "main_checked": MAIN_CHECKED, "listed": len(listed), "staged": len(staged_keys),
                "records": n, "at_or_over_public_line": at, "below_public_line": n - at,
                "public": pub, "not_public": n - pub, "held_from_public_by_flag": at - pub,
                "added": n - len(replaced), "replaced_failed_reads": len(replaced),
                "with_outcomes": sum(1 for r in recs if r["outcomes"]),
                "refused": refused, "left_out": left_out, "replaced": replaced,
                "undo": "python3 kb/_program_requirements_staged_rounds.py undo (deletes each record this batch "
                        "filed and writes each replaced file back from replaced[].before_text); the rows: "
                        + ROLLBACK_SQL,
                "rollback": "per college, the load receipt's rollback (kb/receipts/program_requirement_records_"
                            "college_<slug>_<run>.json); the batch as a whole: " + ROLLBACK_SQL,
                "colleges": dict(sorted(plan.items()))}
    log("the handoff lists %d records; %d staged; filed %d (%d added, %d replacing a failed read); %d at %d or more, "
        "%d below; %d public, %d not public (%d of them at %d or more, held by the flag %s); %d refused; %d left out "
        "because the load leaves them out"
        % (len(listed), len(staged_keys), n, n - len(replaced), len(replaced), at, PUBLIC_AT, n - at, pub, n - pub,
           at - pub, PUBLIC_AT, NO_SUBJECT, len(refused), len(left_out)))
    return manifest


def check(manifest_file: str = MANIFEST, dest_dir: str = COLLEGE_DIR) -> list[str]:
    """Each manifest record is filed as named, or a later read stands in its place and names it, by its digest, as what it
    replaced (kb/_program_records_read_again.py, S880); returns the problems (empty when all match)."""
    with open(manifest_file, encoding="utf-8") as fh:
        pinned = {(slug, r["control_number"]): r["sha256"] for slug, col in json.load(fh)["colleges"].items() for r in col["records"]}

    def since(problem: str) -> bool:
        slug, cn = problem.partition(":")[0].split(" ")
        return problem.endswith("differs from the manifest") and (read_again.replaced(slug, cn) or {}).get("filed_sha256") == pinned[(slug, cn)]
    return [b for b in H.check(manifest_file, dest_dir) if not since(b)]


def undo(manifest_file: str = MANIFEST, dest_dir: str = COLLEGE_DIR, log=print) -> dict:
    """Take the batch's files back out: delete each record the manifest names that is still this batch's, and write
    each replaced file back as it was. A file that is no longer this batch's is left, printed and counted."""
    with open(manifest_file, encoding="utf-8") as fh:
        man = json.load(fh)
    before = {(e["slug"], e["control_number"]): e for e in man.get("replaced") or []}
    out = {"deleted": 0, "restored": 0, "left": []}
    for slug, col in man["colleges"].items():
        for r in col["records"]:
            cn = r["control_number"]
            p = os.path.join(dest_dir, slug, "records", "%s.json" % cn)
            try:
                with open(p, encoding="utf-8") as fh:
                    mine = (json.load(fh).get("hand_filed") or {}).get("batch") == BATCH
            except (OSError, ValueError):
                mine = False
            if not mine:
                out["left"].append("%s %s" % (slug, cn))
                log("left %s %s: the file is not this batch's" % (slug, cn))
                continue
            if (slug, cn) in before:
                with open(p, "w", encoding="utf-8") as fh:
                    fh.write(before[(slug, cn)]["before_text"])
                out["restored"] += 1
                log("restored %s %s: the earlier file (sha256 %s)" % (slug, cn, before[(slug, cn)]["before_sha256"]))
            else:
                os.remove(p)
                out["deleted"] += 1
    log("undo of %s: %d deleted, %d restored, %d left. The rows: %s"
        % (BATCH, out["deleted"], out["restored"], len(out["left"]), ROLLBACK_SQL))
    return out


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("cmd", nargs="?", choices=("file", "undo"))
    ap.add_argument("--from", dest="src")
    ap.add_argument("--check", action="store_true")
    a = ap.parse_args(argv)
    if a.check:
        bad = check()
        for b in bad:
            print(b)
        print("staged-rounds records: %s" % ("match the manifest" if not bad else "%d problems" % len(bad)))
        return 1 if bad else 0
    if a.cmd == "file" and a.src:
        earlier = None
        if os.path.isfile(MANIFEST):
            with open(MANIFEST, encoding="utf-8") as fh:
                earlier = json.load(fh)
        man = file_batch(a.src, earlier=earlier, loader=load_skips)
        with open(MANIFEST, "w", encoding="utf-8") as fh:
            json.dump(man, fh, ensure_ascii=False, indent=1)
            fh.write("\n")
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
