#!/usr/bin/env python3
"""The nightly AI-checked stamp on May-classified exhibit titles (ruling D13, Sam's Dec 16 Commons rulings).

D13: the nightly stamp marks the exhibit titles the May batch classifier placed at 0.9 or higher confidence as
reviewed, counted as AI-checked partial credit (0.75) on the review-stamp measure, with human override and undo.

A title is stamped when its kb/unified_titles.json entry
  - was classified in May 2026 (`classified_at` 2026-05-*, the Phase 3 batch and the Phase 2 seed),
  - carries `confidence_title` of 0.9 or more,
  - carries no review stamp (no `reviewed_at`, no `reviewed_by`),
  - is still listed in MAP (not in kb/exhibit_left_map.json), and
  - has no person's saved assignment in kb/unclassified_assignments.json (a person's word is the record).
A title is also stamped, whatever the May pass thought of it, when kb/exhibit_name_check.py passes its name: exact
evidence from outside the May pass for every MAP title under the name, and no naming rule that would change it (Sam,
2026-12-26: "keep looking. And hopefully that number will shrink, shrink, shrink down to very small."). A title MAP
stopped listing counts here, since Sam kept those (Dec 15). Its receipt row says which evidence.
The stamp writes `reviewed_at` (the day), `reviewed_by` COHORT and `review_kind` "ai_checked". It writes repo files
only, never a Supabase row, and a receipt under kb/receipts/exhibit_ai_checked/ names every title it touched.

Human override:
  - a person's saved assignment naming another title re-points the entry through the fold's supersede lane
    (kb/_fold_unclassified.py treats an AI-checked stamp as a machine draft against a person's save), and the new
    entry carries the person's stamp;
  - a cohort's row naming another title re-points the entry only when it is newer than the stamp (Sam, 2026-12-23:
    "We shouldn't have a rule that only a person can save.");
  - a person's saved assignment naming the same title hands the stamp to that person (full credit), here, nightly.
Undo: `--undo` takes every AI-checked stamp back off and writes HOLD, so the nightly stamps nothing until a change
removes it. A stamp a person took over is a person's and stays.

The weight is the one partial-credit setting the course auditor reads (kb/_row_audit.py `_ai_checked_weight`:
env COBI_AI_CHECKED_WEIGHT, then kb/status/confidence_settings.json, default 0.75).

Run from repo root:
  python3 kb/exhibit_ai_checked.py            # dry run: count what would change, write nothing
  python3 kb/exhibit_ai_checked.py --apply    # the nightly (scripts/daily_build.sh, after the fold)
  python3 kb/exhibit_ai_checked.py --undo     # take every AI-checked stamp back; hold the nightly
"""
import argparse
import collections
import json
import os
import sys
from datetime import datetime, timezone

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
if HERE not in sys.path:
    sys.path.insert(0, HERE)
import curator_label  # noqa: E402

RULING = ("D13 (Sam's Dec 16 Commons rulings): the nightly stamp marks May-classified exhibit titles at 0.9+ "
          "confidence as reviewed, counted as AI-checked partial credit (0.75), with human override and undo")
NAMES_RULING = ("Sam, 2026-12-26: \"keep looking. And hopefully that number will shrink, shrink, shrink down to very small.\" "
                "A row with `evidence` is a name kb/exhibit_name_check.py passed")
COHORT = "exhibit-ai-checked-d13@bot"
KIND = "ai_checked"
MONTH = "2026-05"
FLOOR = 0.9
UT_REL = os.path.join("kb", "unified_titles.json")
LEFT_REL = os.path.join("kb", "exhibit_left_map.json")
OVERLAY_REL = os.path.join("kb", "unclassified_assignments.json")
HOLD_REL = os.path.join("kb", "exhibit_ai_checked_hold.json")
RECEIPTS_REL = os.path.join("kb", "receipts", "exhibit_ai_checked")


def is_ai_checked(entry):
    """True for an entry whose only review stamp is this AI-checked one."""
    return isinstance(entry, dict) and entry.get("review_kind") == KIND and entry.get("reviewed_by") == COHORT


def is_person(reviewer):
    r = (reviewer or "").strip().lower()
    return bool(r) and not r.endswith("@bot")


def ai_checked_weight():
    sys.path.insert(0, HERE)
    import _row_audit
    return _row_audit._ai_checked_weight()


def credited(stamped, ai_checked, weight):
    """The review-stamp measure: every stamp counts 1, an AI-checked one counts `weight`, rounded to a whole title."""
    return stamped - ai_checked + int(round(ai_checked * weight))


def _load(root, rel, default=None):
    try:
        with open(os.path.join(root, rel), encoding="utf-8") as f:
            return json.load(f)
    except FileNotFoundError:
        return default


def person_saves(overlay, now=lambda t: t):
    """raw (trimmed) -> the person's saved assignment {title, by, at}; a cohort's row is not a person's word."""
    out = {}
    for raw, a in ((overlay or {}).get("assignments") or {}).items():
        if is_person(a.get("reviewed_by")):
            out[raw.strip()] = {"title": now((a.get("unified_title") or "").strip()),
                                "by": a.get("reviewed_by"), "at": a.get("reviewed_at")}
    return out


def eligible(raw, entry, left, persons):
    if not isinstance(entry, dict) or not entry.get("unified_title"):
        return False
    if not str(entry.get("classified_at") or "").startswith(MONTH):
        return False
    try:
        conf = float(entry.get("confidence_title") or 0)
    except (TypeError, ValueError):
        return False
    return (conf >= FLOOR and not entry.get("reviewed_at") and not entry.get("reviewed_by")
            and raw not in left and raw.strip() not in persons)


def plan(ut, left, persons):
    """(stamp, hand): the raws to stamp, and the AI-checked raws a person's same-title save takes over."""
    stamp = sorted(raw for raw, e in ut.items() if eligible(raw, e, left, persons))
    hand = sorted(raw for raw, e in ut.items() if is_ai_checked(e) and raw.strip() in persons
                  and persons[raw.strip()]["title"] == (e.get("unified_title") or "").strip())
    return stamp, hand


def name_checks(root, persons, left=None):
    """raw -> the kinds of exact evidence, for each unstamped MAP title whose name passes kb/exhibit_name_check.py.
    `left`, a Counter, takes what holds each name that does not pass: the queue for the next look."""
    sys.path.insert(0, HERE)
    import exhibit_name_check
    c, out = exhibit_name_check.Check(root), {}
    for name, raws in c.open_names().items():
        conf, ev, held = c.judge(name, raws)
        if not conf and left is not None:
            left.update(held + ([] if all(ev.values()) else ["no evidence"]))
        if conf:
            out.update({r: ev[r] for r in raws if r.strip() not in persons and not c.ut[r].get("reviewed_by")})
    return out


def _write(path, obj):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8") as f:
        json.dump(obj, f, indent=2, ensure_ascii=False)
        f.write("\n")


def _receipt(root, mode, now, rows):
    ts = now.strftime("%Y-%m-%dT%H-%M-%SZ")
    path = os.path.join(root, RECEIPTS_REL, "%s_%s.json" % (mode, ts))
    _write(path, {"mode": mode, "at": ts, "ruling": RULING, "names_ruling": NAMES_RULING, "cohort": COHORT, "file": UT_REL.replace(os.sep, "/"),
                  "count": len(rows), "rows": rows})
    return path


def apply(root=ROOT, now=None, write=True, out=print, resolver=None, names=True):
    """The nightly. Returns a summary; writes kb/unified_titles.json and a receipt only when something changes."""
    now = now or datetime.now(timezone.utc)
    if os.path.exists(os.path.join(root, HOLD_REL)):
        out("exhibit AI-checked stamp: held by %s (an undo); nothing stamped" % HOLD_REL)
        return {"held": True, "stamped": 0, "handed": 0}
    ut = _load(root, UT_REL, {}) or {}
    left = set(((_load(root, LEFT_REL, {}) or {}).get("titles") or {}))
    persons = person_saves(_load(root, OVERLAY_REL, {}), resolver or (lambda t: t))
    stamp, hand = plan(ut, left, persons)
    names_left = collections.Counter()
    checked = name_checks(root, persons, names_left) if names else {}
    stamp = sorted(set(stamp) | set(checked))
    day = now.strftime("%Y-%m-%d")
    rows = []
    for raw in stamp:
        e = ut[raw]
        rows.append({"raw": raw, "unified_title": e.get("unified_title"), "confidence_title": e.get("confidence_title"),
                     "classified_at": e.get("classified_at"), "before": {"reviewed_at": None, "reviewed_by": None},
                     "after": {"reviewed_at": day, "reviewed_by": COHORT, "review_kind": KIND},
                     **({"evidence": checked[raw]} if raw in checked else {})})
        e.update(reviewed_at=day, reviewed_by=COHORT, review_kind=KIND)
    for raw in hand:
        e, p = ut[raw], persons[raw.strip()]
        rows.append({"raw": raw, "unified_title": e.get("unified_title"), "handed_to_person": True,
                     "before": {"reviewed_at": e.get("reviewed_at"), "reviewed_by": COHORT, "review_kind": KIND},
                     "after": {"reviewed_at": p["at"], "reviewed_by": p["by"]}})
        e.pop("review_kind", None)
        e.update(reviewed_at=p["at"], reviewed_by=p["by"])
    summary = {"held": False, "stamped": len(stamp), "handed": len(hand), "on_evidence": len(checked), "rows": rows, "names_left": dict(names_left),
               "ai_checked": sum(1 for e in ut.values() if is_ai_checked(e))}
    out("exhibit AI-checked stamp: %d stamped (%d on evidence for the name), %d handed to a person's save; %d titles carry the AI-checked stamp%s"
        % (len(stamp), len(checked), len(hand), summary["ai_checked"], "" if write else " (dry run: nothing written)"))
    if names_left:
        out("names left for a look, by what holds them (a name can have several): %s" % ", ".join("%s %d" % x for x in names_left.most_common()))
    if write and rows:
        # The served file carries the plain curator label (kb/curator_label.py); the receipt keeps what it was given.
        _write(os.path.join(root, UT_REL), curator_label.mend(ut))
        summary["receipt"] = _receipt(root, "stamp", now, rows)
        out("receipt %s" % os.path.relpath(summary["receipt"], root))
    return summary


def undo(root=ROOT, now=None, out=print):
    """Take every AI-checked stamp back off, write the receipt, and hold the nightly."""
    now = now or datetime.now(timezone.utc)
    ut = _load(root, UT_REL, {}) or {}
    rows = []
    for raw in sorted(ut):
        e = ut[raw]
        if is_ai_checked(e):
            rows.append({"raw": raw, "unified_title": e.get("unified_title"),
                         "before": {"reviewed_at": e.get("reviewed_at"), "reviewed_by": COHORT, "review_kind": KIND},
                         "after": {"reviewed_at": None, "reviewed_by": None}})
            e.pop("review_kind", None)
            e.update(reviewed_at=None, reviewed_by=None)
    if rows:
        _write(os.path.join(root, UT_REL), curator_label.mend(ut))
    path = _receipt(root, "undo", now, rows)
    _write(os.path.join(root, HOLD_REL), {
        "_about": "Holds the nightly AI-checked stamp (kb/exhibit_ai_checked.py, ruling D13) after an undo. "
                  "Remove this file in a pull request to let the nightly stamp again.",
        "at": now.strftime("%Y-%m-%dT%H:%M:%SZ"), "receipt": os.path.relpath(path, root).replace(os.sep, "/")})
    out("exhibit AI-checked stamp undone: %d titles unstamped; the nightly is held by %s; receipt %s"
        % (len(rows), HOLD_REL, os.path.relpath(path, root)))
    return {"unstamped": len(rows), "receipt": path}


def main():
    ap = argparse.ArgumentParser(description="The nightly AI-checked stamp on May-classified exhibit titles (D13).")
    g = ap.add_mutually_exclusive_group()
    g.add_argument("--apply", action="store_true", help="stamp, and hand stamps to a person's same-title save")
    g.add_argument("--undo", action="store_true", help="take every AI-checked stamp back and hold the nightly")
    args = ap.parse_args()
    if args.undo:
        undo()
        return
    sys.path.insert(0, HERE)
    import credential_aliases
    apply(write=args.apply, resolver=credential_aliases.resolver(ROOT))


if __name__ == "__main__":
    main()
