#!/usr/bin/env python3
"""Extract the Review sheet Sam accepted as recommended (D9) into a compact file the repo can read.

Sam, 2026-12-16, 4:02 PM PT, answering D9 on Decisions for Sam in a chat with COBIx: "d9 yes". The ruling accepts
the Review sheet's folds, format fixes and spelling fixes (580, 243 and 14, 837 groups) as recommended.

The sheet is the `Review` tab of the Common CRs bot's workbook `ace-cr-side-by-side-2026-12-04.xlsx`, built
read-only from public.map_ace_catalog_cr (104,886 rows, 29,885 distinct wordings). The workbook is about 3 MB, so it
stays out of the repo; this script keeps only what the ruling settles: each group's ACE wordings exactly as stored,
the recommended CR, the kind (Fold, Format or Spelling), the change types, the confidence and the row counts.

ACE'S TEXT IS NEVER CHANGED. The accepted CR is the recommended column beside ACE's wording; nothing here writes over
`map_ace_catalog_cr.credit_recommendation` or MAP's `credit_rec`. kb/cr_review_d9.py reads the file.

    python3 kb/_extract_cr_review_d9.py --xlsx PATH/ace-cr-side-by-side-2026-12-04.xlsx   # writes the file
    python3 kb/_extract_cr_review_d9.py --xlsx PATH --check                                # fails when it differs
"""
from __future__ import annotations

import argparse
import json
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "kb", "reference", "cr_review_accepted_d9.json")
SHEET = "Review"
KINDS = {"Fold": 580, "Format": 243, "Spelling": 14}


def _int(v):
    return int(v) if v not in (None, "") else 0


def read_review(path):
    import openpyxl  # requirements.txt pins it; only this extractor needs it

    ws = openpyxl.load_workbook(path, read_only=True)[SHEET]
    rows = ws.iter_rows(values_only=True)
    head = next(rows)
    groups = []
    for r in rows:
        d = dict(zip(head, r))
        if not d.get("Group id"):
            continue
        if d.get("Fold") is not True:
            raise SystemExit("group %s is not checked Fold; D9 accepts the sheet as recommended" % d["Group id"])
        rec = str(d["Recommended CR"])
        sams = str(d.get("Sam's CR") or rec)
        if sams != rec:
            raise SystemExit("group %s carries an edited CR; extract it by hand" % d["Group id"])
        groups.append({
            "id": d["Group id"],
            "kind": d["Kind"],
            "change_types": [x.strip() for x in str(d.get("Change types") or "").split(",") if x.strip()],
            "confidence": _int(d.get("Conf.")),
            "ace_wordings": str(d["ACE CRs today (as stored)"]).split("\n"),
            "recommended": rec,
            "ace_rows": _int(d.get("ACE rows")),
            "exhibits": _int(d.get("Exhibits")),
        })
    return groups


def build(path):
    groups = sorted(read_review(path), key=lambda g: g["id"])
    counts = {k: sum(1 for g in groups if g["kind"] == k) for k in KINDS}
    if counts != KINDS:
        raise SystemExit("the Review sheet's kinds %s differ from the ruling's %s" % (counts, KINDS))
    return {
        "schema": 1,
        "about": ("The Common CRs Review sheet Sam accepted as recommended (D9): each group's ACE wordings as stored, "
                  "and the recommended CR shown beside them. ACE's text is never changed."),
        "ruling": {"by": "Sam", "at": "2026-12-16T16:02:00-08:00", "words": "d9 yes",
                   "where": "chat with COBIx answering D9 on Decisions for Sam"},
        "source": {"workbook": "ace-cr-side-by-side-2026-12-04.xlsx", "sheet": SHEET,
                   "table": "public.map_ace_catalog_cr", "rows": 104886, "wordings": 29885},
        "counts": dict(counts, groups=len(groups), ace_wordings=sum(len(g["ace_wordings"]) for g in groups)),
        "groups": groups,
    }


def dump(doc):
    return json.dumps(doc, indent=1, ensure_ascii=False) + "\n"


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--xlsx", required=True)
    ap.add_argument("--check", action="store_true")
    a = ap.parse_args(argv)
    text = dump(build(a.xlsx))
    if a.check:
        same = os.path.exists(OUT) and open(OUT, encoding="utf-8").read() == text
        print("cr_review_accepted_d9.json " + ("is current" if same else "differs from the workbook"))
        return 0 if same else 1
    with open(OUT, "w", encoding="utf-8") as f:
        f.write(text)
    print("wrote %s" % os.path.relpath(OUT, ROOT))
    return 0


if __name__ == "__main__":
    sys.exit(main())
