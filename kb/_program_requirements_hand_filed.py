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

PUBLIC. A record at confidence PUBLIC_AT or more is public: the display build shows it on CPL Pathways like any
unchecked record. One below it loads with public false: it is in the table and counted as collected with its gap,
and the display build leaves it out (kb/_build_roep_display.py college_records) until a person confirms it.

KEPT ACROSS A READ. A later extraction of the college replaces records/ (file_run); a hand-filed record the run did
not file again stays (file_run keeps it), so the branch keeps showing what loaded.

THE LOAD runs after the merge through the established path, one dispatch a college, naming its keys:
  gh workflow run program-requirements-college.yml -f step=load -f college="<registry name>" -f only=<keys>
The load function inserts and never touches a row already there; its receipt names every inserted key and the
rollback (delete ... where checked = false and control_number in (...)). The plan (MANIFEST) lists each college's
dispatch line.

    python3 kb/_program_requirements_hand_filed.py file --from DIR    # write the records and the manifest
    python3 kb/_program_requirements_hand_filed.py --check            # the records match the manifest
Guard: tests/program_requirements_hand_filed_s811_test.py.
"""
from __future__ import annotations

import argparse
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


def sha(obj) -> str:
    return hashlib.sha256(json.dumps(obj, sort_keys=True, ensure_ascii=False).encode()).hexdigest()


def hand_filed_record(staged: dict, staged_sha: str) -> dict:
    """The record as filed: the staged record less its staging block, with HAND_RUN and the hand_filed block."""
    st = dict(staged.get("staging") or {})
    conf = st.get("confidence")
    if not isinstance(conf, (int, float)) or isinstance(conf, bool) or not 0 <= conf <= 100:
        raise ValueError("%s: staging.confidence %r is not a 0-100 number" % (staged.get("control_number"), conf))
    out = {k: v for k, v in staged.items() if k not in DROP}
    out["extracted_run"] = HAND_RUN
    out["hand_filed"] = {
        "batch": BATCH, "confidence": int(conf), "public": conf >= PUBLIC_AT,
        "source_url": st.get("source_url") or staged.get("source_url"), "retrieved": st.get("retrieved"),
        "match_confidence": st.get("match_confidence"), "match_why": st.get("match_why"),
        "machine_bar": st.get("machine_bar"), "flags": list(st.get("flags") or []),
        "parser_issues": list(st.get("parser_issues") or []), "handoff": HANDOFF, "staged_sha256": staged_sha}
    return out


def file_batch(src_dir: str, dest_dir: str = COLLEGE_DIR, log=print) -> dict:
    """File every staged record under src_dir/<slug>/records/ into dest_dir/<slug>/records/, and return the
    manifest. A control number a read already filed is refused, with its reason, and nothing of it is written."""
    plan, refused = {}, []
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
            if (prior.get("hand_filed") or {}).get("batch") != BATCH:
                why = "a read already filed %s (run %s)" % (cn, prior.get("extracted_run"))
        elif staged.get("error") or not isinstance(staged.get("record"), dict):
            why = "no record in the staged file"
        if why:
            refused.append({"slug": slug, "control_number": cn, "why": why})
            log("skip %s %s: %s" % (slug, cn, why))
            continue
        rec = hand_filed_record(staged, sha(staged))
        os.makedirs(os.path.dirname(dst), exist_ok=True)
        with open(dst, "w", encoding="utf-8") as fh:
            json.dump(rec, fh, ensure_ascii=False, indent=1)
            fh.write("\n")
        col = plan.setdefault(slug, {"college": rec["college"], "records": []})
        col["records"].append({"control_number": cn, "title": rec.get("title"), "award": rec.get("award"),
                               "confidence": rec["hand_filed"]["confidence"], "public": rec["hand_filed"]["public"],
                               "source_url": rec["hand_filed"]["source_url"], "sha256": sha(rec)})
    for slug, col in plan.items():
        keys = ",".join(r["control_number"] for r in col["records"])
        col["load"] = ('gh workflow run program-requirements-college.yml -f step=load -f college="%s" -f only=%s'
                       % (col["college"], keys))
    n = sum(len(c["records"]) for c in plan.values())
    pub = sum(1 for c in plan.values() for r in c["records"] if r["public"])
    manifest = {"batch": BATCH, "extracted_run": HAND_RUN, "public_at": PUBLIC_AT, "handoff": HANDOFF,
                "records": n, "public": pub, "not_public": n - pub, "refused": refused,
                "rollback": "per college, the load receipt's rollback (kb/receipts/program_requirement_records_college_"
                            "<slug>_<run>.json); the batch as a whole: delete from public.program_requirement_records "
                            "where checked = false and checks->'hand_filed'->>'batch' = '%s';" % BATCH,
                "colleges": dict(sorted(plan.items()))}
    log("filed %d hand-read records (%d public at %d or more, %d not public), %d refused"
        % (n, pub, PUBLIC_AT, n - pub, len(refused)))
    return manifest


def check(manifest_path: str = MANIFEST, dest_dir: str = COLLEGE_DIR) -> list[str]:
    """Each manifest record is filed as named; returns the problems (empty when all match)."""
    with open(manifest_path, encoding="utf-8") as fh:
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
            if sha(rec) != r["sha256"]:
                bad.append("%s %s: the filed record differs from the manifest" % (slug, r["control_number"]))
    return bad


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("cmd", nargs="?", choices=("file",))
    ap.add_argument("--from", dest="src")
    ap.add_argument("--check", action="store_true")
    a = ap.parse_args(argv)
    if a.check:
        bad = check()
        for b in bad:
            print(b)
        print("hand-filed records: %s" % ("match the manifest" if not bad else "%d problems" % len(bad)))
        return 1 if bad else 0
    if a.cmd == "file" and a.src:
        man = file_batch(a.src)
        with open(MANIFEST, "w", encoding="utf-8") as fh:
            json.dump(man, fh, ensure_ascii=False, indent=1)
            fh.write("\n")
        return 0
    ap.print_help()
    return 2


if __name__ == "__main__":
    sys.exit(main())
