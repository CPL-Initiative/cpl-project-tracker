"""The committed receipts, each read once a process (S881, 2026-12-31; COBIx's note on #5953, slow tests).

The plans of the program piles ask, for each program they check, which run its live row holds. Each ask read all 1,252
program_requirement_records_*.json again (0.5 s) and listed kb/receipts again for each of them (1.6 s), about 35 times a
test: half of the slow tests' time. Here a receipt is parsed once and the folder is listed once, both keyed by the file
system's own size and time, so a changed file is read again. A folder that is not this repository's kb/receipts (a
test's temporary one) is always listed fresh.

files(folder, pattern)  the paths glob.glob(os.path.join(folder, pattern)) gives, sorted
load(path)              the receipt's JSON, shared by every caller: read it, never change it
"""
from __future__ import annotations

import bisect
import fnmatch
import glob
import json
import os

RECEIPTS = os.path.join(os.path.dirname(os.path.abspath(__file__)), "receipts")
_LISTED: dict = {}
_LOADED: dict = {}


def files(folder: str, pattern: str) -> list[str]:
    if os.path.abspath(folder) != RECEIPTS:
        return sorted(glob.glob(os.path.join(folder, pattern)))
    at = os.stat(folder).st_mtime_ns
    if _LISTED.get("at") != at:
        _LISTED.update(at=at, names=sorted(os.listdir(folder)))
    names, head = _LISTED["names"], pattern.split("*")[0].split("?")[0].split("[")[0]
    out = []
    for name in names[bisect.bisect_left(names, head):]:
        if not name.startswith(head):
            break
        if fnmatch.fnmatchcase(name, pattern):
            out.append(os.path.join(folder, name))
    return out


def load(path: str):
    """Raises what open and json.load raise, so a caller's own except stays as it was."""
    st = os.stat(path)
    key = (os.path.abspath(path), st.st_mtime_ns, st.st_size)
    if key not in _LOADED:
        with open(path, encoding="utf-8") as fh:
            _LOADED[key] = json.load(fh)
    return _LOADED[key]
