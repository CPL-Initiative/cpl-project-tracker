#!/usr/bin/env python3
"""The one writer of kb/reference/area_hunt_seeds.json, and the rule it keeps (S821; Sam, 2026-12-16).

THE RULE. A hunt row records what a wait was waiting for. Night runs kept rewriting rows in place: `leaves_when`
(and sometimes `frees` or `owner`) changed so the same id meant something different, and the record of the first
wait was gone (COBIx's post-merge reviews on #4593, #4645, #4704, #4707, #4709 and #4714; #4707 replaced the
merritt-columbia rotation row outright). Sam, 2026-12-16: "fix the hunt-row writer so it adds a new row or records a
fold instead. Recheck dates and notes can still change freely."

So, for a row that is already on main:
  - `leaves_when`, `frees` and `owner` (GUARDED) do not change. When the exit test, the scope or the owner changes,
    the later state is a NEW row (`add --replaces OLD_ID`): the old row stays as it was, and the new one names it.
  - Or the row is FOLDED into another (`fold OLD_ID --into ID --reason ...`): it leaves the list, and `_row_edits`
    keeps what it was waiting for (its leaves_when, frees and owner), where it went and why.
  - A real correction of a guarded field (a typo, a miscount) is `correct ID --field F --value V --reason ...`. It
    writes the `_row_edits` entry the test asks for, with the value before, so nothing is erased.
  - Or the row is CLOSED (`close ID --reason ...`): its leaves_when is met and nothing is left on it. It leaves the
    list, and `_row_edits` keeps what it was waiting for and the reason it is done (S833, 2026-12-17: the Fresno City
    row S832 asked about on issue #3358 sat on the list with a DONE note, still counting its five programs).
  - `recheck_on`, `recheck_note`, `note` and every other field change freely (`recheck`, or by hand).

`_row_edits` is the structured record the test reads: a list of {id, kind, fields, reason, on, by, before, ...}.
`_edits` stays the prose log beside it.

THE CHECK. `violations(base, head)` compares two copies of the file. tests/hunt_rows_no_rewrite_test.py runs it on
this tree against main, and CI runs that on every pull request.

  python3 kb/hunt_rows.py add ROW.json [--replaces OLD_ID --reason "..."] --by "S821n"
  python3 kb/hunt_rows.py fold OLD_ID --into ID --reason "..." --by "S821n"
  python3 kb/hunt_rows.py close ID --reason "..." --by "S833"
  python3 kb/hunt_rows.py correct ID --field leaves_when --value "..." --reason "..." --by "S821n"
  python3 kb/hunt_rows.py recheck ID --on 2026-12-23 [--note "..."]
  python3 kb/hunt_rows.py check [--base REF]        # this tree against main (or REF)
Every command recounts `totals` and writes the file the way it is kept (indent 1, UTF-8, a final newline).
"""
import argparse
import datetime
import json
import os
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REL = "kb/reference/area_hunt_seeds.json"
PATH = os.path.join(ROOT, *REL.split("/"))
GUARDED = ("leaves_when", "frees", "owner")
KINDS = ("correct", "fold", "replace", "close")


def load(path=None):
    with open(path or PATH, encoding="utf-8") as f:
        return json.load(f)


def dump(d) -> str:
    return json.dumps(d, indent=1, ensure_ascii=False) + "\n"


def save(d, path=None):
    recount(d)
    with open(path or PATH, "w", encoding="utf-8") as f:
        f.write(dump(d))


def recount(d):
    rows = d.get("rows") or []
    t = d.setdefault("totals", {})
    t["rows"] = len(rows)
    counted = {}
    for r in rows:
        counted[r.get("area")] = counted.get(r.get("area"), 0) + 1
    old = t.get("by_area") or {}
    t["by_area"] = {k: counted.get(k, 0) for k in old} | {k: v for k, v in counted.items() if k not in old}


def _by_id(d):
    return {r.get("id"): r for r in (d.get("rows") or []) if r.get("id")}


def _entries(d):
    e = d.get("_row_edits")
    return e if isinstance(e, list) else []


def _key(e):
    return json.dumps(e, sort_keys=True, ensure_ascii=False)


def new_entries(base, head):
    """The `_row_edits` entries head has and base does not: the ones this change wrote."""
    seen = {_key(e) for e in _entries(base)}
    return [e for e in _entries(head) if isinstance(e, dict) and _key(e) not in seen]


def _has_reason(e):
    return isinstance(e.get("reason"), str) and len(e["reason"].strip()) >= 12


def violations(base, head):
    """Why head may not replace base: one line per guarded field changed on a row base already has, unless a
    `_row_edits` entry written by this change names the row and the field and gives a reason and the value before.
    A row that left is not a violation here (a row leaves when its leaves_when is met); a fold records it."""
    out = []
    b, h = _by_id(base), _by_id(head)
    new = new_entries(base, head)
    for e in new:
        if e.get("kind") not in KINDS:
            out.append("_row_edits: entry for %r has kind %r; one of %s" % (e.get("id"), e.get("kind"), ", ".join(KINDS)))
        elif not _has_reason(e):
            out.append("_row_edits: the %s entry for %r gives no reason (a sentence, 12 characters or more)"
                       % (e.get("kind"), e.get("id")))
        elif e["kind"] == "fold" and (e.get("id") in h or e.get("into") not in h):
            out.append("_row_edits: the fold of %r must leave the list and name a row that is on it (into %r)"
                       % (e.get("id"), e.get("into")))
        elif e["kind"] == "close" and e.get("id") in h:
            out.append("_row_edits: the close of %r must take the row off the list" % e.get("id"))
        elif e["kind"] == "replace" and (e.get("id") not in h or (h.get(e.get("by_row")) or {}).get("replaces") != e.get("id")):
            out.append("_row_edits: %r is replaced by %r only when both rows are on the list and the new one "
                       "carries replaces: %r" % (e.get("id"), e.get("by_row"), e.get("id")))
    for rid, old in b.items():
        row = h.get(rid)
        if row is None:
            continue
        for f in GUARDED:
            if old.get(f) == row.get(f):
                continue
            ok = [e for e in new if e.get("kind") == "correct" and e.get("id") == rid and f in (e.get("fields") or [])
                  and _has_reason(e) and (e.get("before") or {}).get(f, "\0") == old.get(f)]
            if not ok:
                out.append("%s: %s changed on a row main already has, with no _row_edits entry for it. Add a new row "
                           "(`python3 kb/hunt_rows.py add ROW.json --replaces %s --reason ...`), record a fold, or, "
                           "for a real correction, `python3 kb/hunt_rows.py correct %s --field %s ...`. "
                           "main: %s | here: %s"
                           % (rid, f, rid, rid, f, json.dumps(old.get(f), ensure_ascii=False)[:160],
                              json.dumps(row.get(f), ensure_ascii=False)[:160]))
    return out


def _git(root, *a):
    r = subprocess.run(("git",) + a, cwd=root or ROOT, capture_output=True, text=True)
    return r.stdout if r.returncode == 0 else None


def pull_request_base(root=None, env=None):
    """The main a pull request's run was merged onto: the merge commit's first parent, fetched when this checkout does
    not hold it. None outside a pull request's run.

    The short run calls each test it picks with no arguments, on a checkout one commit deep, so there is no merge base
    to find. Until December 29, 2026 the comparison was then left out and the test passed: #5644 changed a row's owner
    with no record that way (COBIx's post-merge review; S880)."""
    if (os.environ if env is None else env).get("GITHUB_EVENT_NAME") != "pull_request":
        return None
    parents = [ln.split()[1] for ln in (_git(root, "cat-file", "-p", "HEAD") or "").splitlines() if ln.startswith("parent ")]
    if not parents:
        return None
    if _git(root, "cat-file", "-e", parents[0] + "^{commit}") is None:
        _git(root, "fetch", "--no-tags", "--depth=1", "origin", parents[0])
    return parents[0]


def base_text(ref=None, root=None):
    """The file at the merge base with main (or at REF); None when git cannot show it."""
    if not ref:
        ref = (_git(root, "merge-base", "origin/main", "HEAD") or "").strip() or None
    return _git(root, "show", "%s:%s" % (ref, REL)) if ref else None


# ── the commands ────────────────────────────────────────────────────────────────────────────────────────────────
def _today():
    return datetime.date.today().isoformat()


def _log(d, entry):
    d.setdefault("_row_edits", [])
    if not isinstance(d["_row_edits"], list):
        raise SystemExit("_row_edits is not a list")
    d["_row_edits"].append(entry)


def _need(row, d):
    for k in ("id", "area", "reason", "owner", "recheck_on", "found_on", "leaves_when"):
        if not row.get(k):
            raise SystemExit("the row needs %s" % k)
    # The Commons build shows a row's examples as a list of up to three (tests/commons_hunts.test.js). A row whose
    # examples were one string passed here and failed there, on the handoff PR that carried it (#5009, S829).
    ex = row.get("examples")
    if ex is not None and not (isinstance(ex, list) and len(ex) <= 3 and all(isinstance(x, str) for x in ex)):
        raise SystemExit("the row's examples are a list of up to three strings (one string is not a list)")
    # The rest of what that test asks of every row: a row with no quick action passed here and turned main red (#5958, S881).
    if not row.get("source"):
        raise SystemExit("the row needs source")
    if not isinstance((row.get("frees") or {}).get("n"), (int, float)) or isinstance(row["frees"]["n"], bool):
        raise SystemExit("the row needs frees, with its number n and what it counts")
    act = row.get("actions")
    if not (isinstance(act, list) and act and all(isinstance(x, str) and x.strip() for x in act)):
        raise SystemExit("the row needs actions: a list of one quick action or more")
    if row["id"] in _by_id(d):
        raise SystemExit("%s is already a row. A row on the list is not rewritten: give the later state its own id, "
                         "with --replaces %s if it takes this one's place." % (row["id"], row["id"]))
    row.setdefault("key", row["id"])


def cmd_add(a, d):
    with open(a.row, encoding="utf-8") as f:
        row = json.load(f)
    _need(row, d)
    if a.replaces:
        if a.replaces not in _by_id(d):
            raise SystemExit("--replaces %s: no such row" % a.replaces)
        if not a.reason:
            raise SystemExit("--replaces needs --reason")
        row["replaces"] = a.replaces
        _log(d, {"id": a.replaces, "kind": "replace", "by_row": row["id"], "reason": a.reason, "on": _today(),
                 "by": a.by})
    d["rows"].append(row)
    return "added %s%s" % (row["id"], " (replaces %s, which stays as it was)" % a.replaces if a.replaces else "")


def cmd_fold(a, d):
    rows = _by_id(d)
    if a.id not in rows or a.into not in rows or a.id == a.into:
        raise SystemExit("fold needs two different rows that are on the list")
    old = rows[a.id]
    _log(d, {"id": a.id, "kind": "fold", "into": a.into, "reason": a.reason, "on": _today(), "by": a.by,
             "before": {f: old.get(f) for f in GUARDED if f in old}, "area": old.get("area")})
    d["rows"] = [r for r in d["rows"] if r.get("id") != a.id]
    d["gaps"] = [g for g in d.get("gaps") or [] if not (isinstance(g, dict) and g.get("id") == a.id)]
    return "folded %s into %s; _row_edits keeps what it was waiting for" % (a.id, a.into)


def cmd_close(a, d):
    rows = _by_id(d)
    if a.id not in rows:
        raise SystemExit("no such row: %s" % a.id)
    old = rows[a.id]
    _log(d, {"id": a.id, "kind": "close", "reason": a.reason, "on": _today(), "by": a.by,
             "before": {f: old.get(f) for f in GUARDED if f in old}, "area": old.get("area")})
    d["rows"] = [r for r in d["rows"] if r.get("id") != a.id]
    d["gaps"] = [g for g in d.get("gaps") or [] if not (isinstance(g, dict) and g.get("id") == a.id)]
    return "closed %s; _row_edits keeps what it was waiting for and why it is done" % a.id


def cmd_correct(a, d):
    rows = _by_id(d)
    if a.id not in rows:
        raise SystemExit("no such row: %s" % a.id)
    if a.field not in GUARDED:
        raise SystemExit("%s changes freely; edit it or use recheck. correct is for %s" % (a.field, ", ".join(GUARDED)))
    value = json.loads(a.value) if a.field == "frees" else a.value
    row = rows[a.id]
    if row.get(a.field) == value:
        raise SystemExit("%s already reads that" % a.field)
    _log(d, {"id": a.id, "kind": "correct", "fields": [a.field], "reason": a.reason, "on": _today(), "by": a.by,
             "before": {a.field: row.get(a.field)}})
    row[a.field] = value
    return "corrected %s on %s; the value before is in _row_edits" % (a.field, a.id)


def cmd_recheck(a, d):
    rows = _by_id(d)
    if a.id not in rows:
        raise SystemExit("no such row: %s" % a.id)
    rows[a.id]["recheck_on"] = a.on
    if a.note is not None:
        rows[a.id]["recheck_note"] = a.note
    return "recheck %s on %s" % (a.id, a.on)


def cmd_check(a, d):
    text = base_text(a.base)
    if text is None:
        print("git cannot show %s at %s; nothing compared" % (REL, a.base or "the merge base with origin/main"))
        return None
    v = violations(json.loads(text), d)
    for line in v:
        print("FAIL " + line)
    print("%d guarded change%s with no record" % (len(v), "" if len(v) == 1 else "s"))
    if v:
        sys.exit(1)
    return None


def main(argv=None):
    p = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    sub = p.add_subparsers(dest="cmd", required=True)
    s = sub.add_parser("add"); s.add_argument("row"); s.add_argument("--replaces"); s.add_argument("--reason")
    s.add_argument("--by", required=True)
    s = sub.add_parser("fold"); s.add_argument("id"); s.add_argument("--into", required=True)
    s.add_argument("--reason", required=True); s.add_argument("--by", required=True)
    s = sub.add_parser("close"); s.add_argument("id"); s.add_argument("--reason", required=True)
    s.add_argument("--by", required=True)
    s = sub.add_parser("correct"); s.add_argument("id"); s.add_argument("--field", required=True)
    s.add_argument("--value", required=True); s.add_argument("--reason", required=True)
    s.add_argument("--by", required=True)
    s = sub.add_parser("recheck"); s.add_argument("id"); s.add_argument("--on", required=True); s.add_argument("--note")
    s = sub.add_parser("check"); s.add_argument("--base")
    a = p.parse_args(argv)
    if getattr(a, "reason", None) is not None and len(a.reason.strip()) < 12:
        raise SystemExit("--reason is a sentence: what changed and why")
    d = load()
    msg = {"add": cmd_add, "fold": cmd_fold, "close": cmd_close, "correct": cmd_correct, "recheck": cmd_recheck, "check": cmd_check}[a.cmd](a, d)
    if a.cmd != "check":
        save(d)
        print(msg)


if __name__ == "__main__":
    main()
