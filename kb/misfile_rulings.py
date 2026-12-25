#!/usr/bin/env python3
"""The standing rulings on the common courses that may sit under the wrong common subject: one source for the next re-mint.

kb/reference/misfile_rulings.json holds the rulings filed by hand. A press on the job round (College Collections) or in the
Courses list saves a live row instead: kb_curation, field ccr_procedure_request, its value naming the course. This lays the
live rows over the file, for the courses in kb/reference/misfile_held.json only. The newest ruling on a course stands, a
person outranks a bot, and "unsure" is no ruling. Nothing moves here: a ruling waits for a re-mint run under
docs/coursecontrolnumber_remint.md.

  python3 kb/misfile_rulings.py                           the standing rulings, from the file alone
  python3 kb/misfile_rulings.py --live rows.json          with the live rows laid over it (a JSON list, as the table returns them)
  python3 kb/misfile_rulings.py --live rows.json --write  and file each newer live ruling in the JSON

The live rows: select course_id, field, value, reviewer_email, reviewed_at from kb_curation where field =
'ccr_procedure_request'. The email only tells a person from a bot; it is never printed or filed.
"""
import argparse
import json
import os
import sys
from datetime import datetime, timezone
from zoneinfo import ZoneInfo

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from _apply_curation import RULE_FIELD, _ruling_value, is_person  # noqa: E402

HELD = os.path.join(HERE, "reference", "misfile_held.json")
FILE = os.path.join(HERE, "reference", "misfile_rulings.json")
WORDS = ("move", "split", "keep", "crosslist")


def when(text):
    """A ruling's moment, comparable across offsets; one with no readable time sorts first."""
    try:
        t = datetime.fromisoformat(str(text or "").replace("Z", "+00:00"))
    except ValueError:
        return datetime.min.replace(tzinfo=timezone.utc)
    return t if t.tzinfo else t.replace(tzinfo=timezone.utc)


def from_live(row):
    """A live row as a ruling in the file's shape, or None when it is not one."""
    v = _ruling_value(row)
    if (row.get("field") or "").strip() != RULE_FIELD or v is None or v.get("ruling") not in WORDS:
        return None
    at, to = row.get("reviewed_at") or "", v.get("to")
    if v["ruling"] == "crosslist":  # the page saves the subject it adds; the file keeps a list
        to = v.get("also") or ([to] if isinstance(to, str) else to)
        if not to:
            return None  # clearing the second subjects rules nothing about the home
    out = {"mid": v["mid"].strip(), "title": v.get("title") or "", "ruling": v["ruling"], "to": to if v["ruling"] != "keep" else None}
    for k in ("parts", "secondary"):
        if v.get(k):
            out[k] = v[k]
    out.update(date=when(at).astimezone(ZoneInfo("America/Los_Angeles")).strftime("%Y-%m-%d"), at=at, who="A reviewer" if is_person(row.get("reviewer_email")) else "COBI",
               words=v.get("words") or "", source="College Collections, the job round" if v.get("via") == "cc-round" else "The Courses list")
    return out


def standing(filed, live_rows, held_mids):
    """(by course, the live rulings that now stand, the count of live rows left out). A filed ruling is a person's."""
    by = {}
    for r in filed:
        if r.get("ruling") in WORDS and (r["mid"] not in by or when(r.get("at")) >= when(by[r["mid"]].get("at"))):
            by[r["mid"]] = r
    fresh, left = {}, 0
    for r in map(from_live, live_rows):
        if r is None or r["mid"] not in held_mids:
            left += 1
            continue
        old = by.get(r["mid"])
        rank = (r["who"] != "COBI", when(r["at"]))
        if old is None or rank > (old.get("who") != "COBI", when(old.get("at"))):
            by[r["mid"]] = fresh[r["mid"]] = r
    return by, sorted(fresh.values(), key=lambda r: when(r["at"])), left


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--live", help="a JSON list of kb_curation rows")
    ap.add_argument("--write", action="store_true", help="file each newer live ruling in the JSON")
    a = ap.parse_args()
    held = {r["mid"] for r in json.load(open(HELD, encoding="utf8"))["rows"]}
    doc = json.load(open(FILE, encoding="utf8"))
    rows = json.load(open(a.live, encoding="utf8")) if a.live else []
    by, fresh, left = standing(doc["rulings"], rows, held)
    for r in fresh:
        print(f"live: {r['mid']} {r['title']}: {r['ruling']} {json.dumps(r['to'])} ({r['date']})")
    print(f"{len([m for m in held if m in by])} of {len(held)} courses have a ruling, {len(held - set(by))} are open. "
          f"{len(fresh)} came from live rows; {left} live rows are not rulings on these courses.")
    if a.write and fresh:
        doc["rulings"] += fresh
        with open(FILE, "w", encoding="utf8") as f:
            json.dump(doc, f, ensure_ascii=False, indent=1)
            f.write("\n")
        print(f"filed {len(fresh)} in {os.path.relpath(FILE, os.path.dirname(HERE))}")


if __name__ == "__main__":
    main()
