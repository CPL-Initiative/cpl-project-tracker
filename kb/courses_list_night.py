#!/usr/bin/env python3
"""The nights the daily build left the College Courses list as it was, kept so that a dated hunt row can say so (S881).

A refused or failed rebuild used to leave one trace, an error line in that night's log. kb/status/college_courses_list.json
now holds the answer. "refused" is null after a night that wrote the list or found nothing to write. After any other night it
holds the first and the last night in a row without a new list (Pacific dates), whether the guard refused or the build
failed, and why, in the builder's own words. kb/_collect_hunts.py makes one row of it, and a good night takes the row away.

  kb/_build_coci_lookup.py   calls missed() with its guard's sentences, or written()
  scripts/daily_build.sh     runs this file after a build that ended in an error, which cannot say so itself:
                             python3 kb/courses_list_night.py EXIT_CODE ERROR_FILE

The standard library alone: one of the builder's own imports may be what broke."""
import datetime
import json
import os
import sys
import zoneinfo

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FILE = "kb/status/college_courses_list.json"
ABOUT = ("Whether the last daily build brought the College Courses list up to date. refused is null when it did. Otherwise it "
         "names the first and the last night in a row without a new list (Pacific dates), whether the guard refused or the "
         "build failed, and why. Written by the daily build (kb/courses_list_night.py); kb/_collect_hunts.py makes the hunt "
         "row from it.")
FIELDS = ("first_on", "last_on", "kind", "why")
GUARD = 3   # the builder's exit code where its guard refused; it has written the night itself by then


def today():
    return datetime.datetime.now(zoneinfo.ZoneInfo("America/Los_Angeles")).date().isoformat()


def read(root=ROOT):
    """What the file says: None after a good night, and where there is no file; else the nights without a new list."""
    path = os.path.join(root, FILE)
    if not os.path.exists(path):
        return None
    with open(path, encoding="utf-8") as f:
        return json.load(f)["refused"]


def on_file(root):
    """read(), where a file that cannot be read, or lacks a field, is {}: it says nothing but still needs writing."""
    try:
        night = read(root)
        return night if night is None or (isinstance(night, dict) and all(k in night for k in FIELDS)) else {}
    except (ValueError, KeyError, TypeError):
        return {}


def put(root, night):
    path = os.path.join(root, FILE)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8") as f:
        f.write(json.dumps({"_about": ABOUT, "refused": night}, ensure_ascii=False, indent=1) + "\n")


def missed(root, kind, why):
    """A night without a new list: `kind` is "refused" or "failed". The first such night stays on file until a good one."""
    day = today()
    put(root, {"first_on": (on_file(root) or {}).get("first_on") or day, "last_on": day, "kind": kind, "why": list(why)})


def written(root):
    """A night that wrote the list or found nothing to write. A file that is null already is left alone."""
    if on_file(root) is not None:
        put(root, None)


def main(argv):
    code, path = int(argv[0]), argv[1]
    if code == GUARD:
        return 0
    with open(path, encoding="utf-8", errors="replace") as f:
        said = [" ".join(line.split()) for line in f if line.strip()]
    missed(ROOT, "failed", [said[-1].replace(ROOT + os.sep, "")[:300] if said else "exit code %d, with no error message" % code])
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
