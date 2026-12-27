#!/usr/bin/env python3
"""The standing rulings on the C-ID pattern folds: which held courses fold or stay, and which emptied M-IDs retire or stay.

kb/reference/foldlook_rulings.json and foldretire_rulings.json hold the rulings filed by hand. A press on a job round (College
Collections) saves a live row instead: kb_curation, field cid_pattern_fold_look or cid_pattern_fold_retire. This lays the live
rows over the files, by the page's own rule (commons_jobs.js): the newest ruling on an item stands, and a word outside the
job's own is no ruling. A person outranks a bot. Nothing moves here.

  python3 kb/fold_rulings.py                           the standing rulings, from the files alone
  python3 kb/fold_rulings.py --live rows.json          with the live rows laid over them (a JSON list, as the table returns them)
  python3 kb/fold_rulings.py --live rows.json --write  and file each newer live ruling

The live rows: select course_id, field, value, reviewer_email, reviewed_at from kb_curation where field in
('cid_pattern_fold_look', 'cid_pattern_fold_retire'). The email only tells a person from a bot; it is never printed or filed.
"""
import argparse
import json
import os
import sys
from zoneinfo import ZoneInfo

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from misfile_rulings import is_person, when  # noqa: E402

JOBS = {"foldlook": ("cid_pattern_fold_look", "_CID_FOLD_LOOK::", ("fold", "keep"), ("college", "course", "from_mid", "target")),
        "foldretire": ("cid_pattern_fold_retire", "_CID_FOLD_RETIRE::", ("retire", "keep"), ("mid",))}


def path(job):
    return os.path.join(HERE, "reference", job + "_rulings.json")


def key(job, row):
    """The item a ruling names, or "" when it names none."""
    parts = [str(row.get(k) or "").strip() for k in JOBS[job][3]]
    return "|".join(parts) if all(parts) else ""


def from_live(job, row):
    """A live row as a ruling in the file's shape, or None when it is not one."""
    field, prefix, words, names = JOBS[job]
    try:
        v = json.loads(row.get("value") or "")
    except ValueError:
        return None
    if row.get("field") != field or not isinstance(v, dict) or v.get("ruling") not in words or prefix + key(job, v) != row.get("course_id"):
        return None
    at = row.get("reviewed_at") or ""
    out = {k: v[k] for k in names + ("title", "control_number", "members_before") if k in v}
    if v["ruling"] == "fold" and str(v.get("to") or "").strip():
        out["to"] = str(v["to"]).strip()   # another C-ID or CCN than the one proposed; the item keeps the proposed one in its key
    out.update(ruling=v["ruling"], date=when(at).astimezone(ZoneInfo("America/Los_Angeles")).strftime("%Y-%m-%d"), at=at,
               who="A reviewer" if is_person(row.get("reviewer_email")) else "COBI", words=v.get("words") or "",
               source="College Collections, the job round")
    return out


def standing(job, filed, live_rows):
    """(by item, the live rulings that now stand). A filed ruling is a person's."""
    by, fresh = {}, {}

    def rank(r):
        return r.get("who") != "COBI", when(r.get("at") or r.get("date"))
    for r in filed:
        k = key(job, r)
        if k and r.get("ruling") in JOBS[job][2] and (k not in by or rank(r) >= rank(by[k])):
            by[k] = r
    for r in filter(None, (from_live(job, x) for x in live_rows)):
        k = key(job, r)
        if k not in by or rank(r) > rank(by[k]):
            by[k] = fresh[k] = r
    return by, sorted(fresh.values(), key=lambda r: when(r["at"]))


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--live", help="a JSON list of kb_curation rows")
    ap.add_argument("--write", action="store_true", help="file each newer live ruling")
    a = ap.parse_args()
    rows = json.load(open(a.live, encoding="utf8")) if a.live else []
    for job in JOBS:
        doc = json.load(open(path(job), encoding="utf8"))
        by, fresh = standing(job, doc["rulings"], rows)
        print(f"{job}: {len(by)} items have a ruling, {len(fresh)} of them from live rows")
        if a.write and fresh:
            doc["rulings"] += fresh
            with open(path(job), "w", encoding="utf8") as f:
                json.dump(doc, f, ensure_ascii=False, indent=1)
                f.write("\n")


if __name__ == "__main__":
    main()
