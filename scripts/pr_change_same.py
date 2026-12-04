#!/usr/bin/env python3
"""Whether two heads of one pull request carry the same change of their own, so the newer head only merged main.

S759, 2026-12-01, in session: COBIx's "No blockers carries over to a new head that only merges main, so don't wait on
a fresh COBIx round after a main merge", and "Stop restarting CI when a PR only merges main." Sam, 2026-12-03, 5:23 AM
PT (`r-generated-status-on-main-and-carryover-sam-2026-12-03`): the verdict also carries when the later commits only
rebuild the generated status files main builds (GENERATED below), so those files never count as the PR's own change.

A head's own change is GitHub's compare of BASE...HEAD (from their merge-base): each file's name, its previous name, status and blob
SHA, the GENERATED status files left out. Two heads carry the same change when those lists are equal. A merge of main that touched one of the PR's own
files changes that file's blob, so it reads as different and the checks run. A compare that lists 300 files (the
API's cap) or fails reads as different too, so a doubt always runs the checks.

Usage: GH_TOKEN=... scripts/pr_change_same.py OWNER/REPO BASE OLD NEW   (exit 0 same, 1 different, 2 error)
"""
from __future__ import annotations

import json
import subprocess
import sys

CAP = 300
# The generated status files commons-data-main.yml builds and commits on main after each merge; no PR commits them
# (Sam, 2026-12-01 and 2026-12-03). An entry ending in "/" is a directory.
GENERATED = ("kb/status/commons_data.json", "kb/status/commons_data_programs/", "kb/status/priority_items.json",
             "kb/status/collect_hunts.json")


def generated(name) -> bool:
    return bool(name) and any(name == g or (g.endswith("/") and name.startswith(g)) for g in GENERATED)


def own_change(files: list[dict]) -> list[tuple] | None:
    if files is None or len(files) >= CAP:
        return None
    return sorted((f.get("filename"), f.get("previous_filename"), f.get("status"), f.get("sha")) for f in files
                  if not (generated(f.get("filename")) and (not f.get("previous_filename")
                                                            or generated(f.get("previous_filename")))))


def same(old_files, new_files) -> bool:
    a, b = own_change(old_files), own_change(new_files)
    return a is not None and b is not None and bool(b) and a == b


def compare(repo: str, base: str, head: str) -> list[dict] | None:
    r = subprocess.run(["gh", "api", "repos/%s/compare/%s...%s" % (repo, base, head), "--jq", ".files"],
                       capture_output=True, text=True)
    if r.returncode:
        return None
    try:
        return json.loads(r.stdout or "null")
    except ValueError:
        return None


def main(argv) -> int:
    if len(argv) != 4:
        print(__doc__, file=sys.stderr)
        return 2
    repo, base, old, new = argv
    return 0 if same(compare(repo, base, old), compare(repo, base, new)) else 1


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
