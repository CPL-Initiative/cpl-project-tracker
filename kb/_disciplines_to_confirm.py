#!/usr/bin/env python3
"""Disciplines to confirm: the common courses (cards) whose common subject no seed, check or person has confirmed,
grouped by the common subject each carries (Sam, 2026-12-16).

His words: "Commons sidebar is missing the biggest score blocker before remint. Discipline confirmation would lift 121
of the 145 batch-1 cards below 85 ... but no priority item asks Sam for it, because the 'Discipline in doubt' job only
fires off kb/ccr_doubt.json, which is empty."

WHAT IT COUNTS. Every card the auditor counts (kb/row_audit/latest.json, a row with no `nc`) that carries the tag
`seed_untouched_discipline`. The tag is the auditor's, so the count follows it: a card a person confirms, or a check
the auditor credits, loses the tag at the next audit and leaves this count. Nothing here decides a discipline and TOP
is never read (Rule 7).

BATCH 1 FIRST. The content remint's first batch is kb/status/remint_evidence.json (its `mids`). While that file is
not in the tree, no card is marked batch 1 and `batch_source` is null; the ranking turns on by itself once the file
lands. Common subjects sort by their batch-1 cards, then by their cards; a card's batch never comes from a typed list.

PENDING SUBJECT RULINGS. kb/reference/pending_subject_rulings.json names the local subject codes a person has been
asked to rule on (KIN to KINE, ART to ARTS). A ruling is settled once kb/status/subject_decisions.json carries a
person's statewide filing for the local code. While it is pending, each card holding a local course under that code
is counted as `pending` in its common subject, and the confirm action on the Courses List leaves it out. The held
remint groups a ruling holds are counted from the newest kb/content_remint_out/<date>/plan.json when one is in the tree.

Read by kb/_build_commons_status.py (the Courses row's facts.to_confirm), which main builds; this module writes no file.

  python3 kb/_disciplines_to_confirm.py            prints the counts
  python3 kb/_disciplines_to_confirm.py --json     prints the block

Guard: tests/disciplines_to_confirm_test.py.
"""
import glob
import json
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
TAG = "seed_untouched_discipline"
AUDIT = "kb/row_audit/latest.json"
COURSES = "kb/coci_minted_courses.json"
MEMBERS = "kb/coci_minted_memberships.json"
LISTED = "unified_courses_members.js"
CODES = "kb/discipline_canonical_subj4.json"
BATCH = "kb/status/remint_evidence.json"
PENDING = "kb/reference/pending_subject_rulings.json"
DECISIONS = "kb/status/subject_decisions.json"
REMINT_PLANS = "kb/content_remint_out/*/plan.json"
LIST = "#coci-lookup/list/seedless"
READY = 0.85


def _load(root, rel):
    with open(os.path.join(root, rel), encoding="utf-8") as f:
        return json.load(f)


def _maybe(root, rel):
    try:
        return _load(root, rel)
    except (IOError, ValueError):
        return None


def local_subject(code):
    """A member course's local subject code, as the content remint reads it: its leading letters."""
    m = re.match(r"^[A-Z&/]+", str(code or "").upper().replace(" ", ""))
    return m.group(0) if m else ""


def _loadjs(root, rel):
    """The JSON object a `window.X = {...};` file assigns."""
    with open(os.path.join(root, rel), encoding="utf-8") as f:
        s = f.read()
    s = s[s.find("= {") + 2:]
    return json.loads(s[:s.rstrip().rstrip(";").rfind("}") + 1])


def batch_ids(root):
    """(ids, source): the content remint's batch 1, or (None, None) while its file is not in the tree."""
    doc = _maybe(root, BATCH)
    mids = doc.get("mids") if isinstance(doc, dict) else None
    if not isinstance(mids, dict) or not mids:
        return None, None
    return set(mids), BATCH


def pending_rulings(root):
    """The rulings asked for and not yet made: [{local_code, common_code, common_subject, asked_on}], settled left out."""
    doc = _maybe(root, PENDING) or {}
    dec = _maybe(root, DECISIONS) or {}
    filed = {local_subject(x.get("code")): x for x in dec.get("statewide") or [] if x.get("discipline")}
    out = []
    for r in doc.get("rulings") or []:
        code = local_subject(r.get("local_code"))
        if not code:
            continue
        f = filed.get(code)
        out.append({"local_code": code, "common_code": r.get("common_code"), "common_subject": r.get("common_subject"),
                    "asked_on": r.get("asked_on"),
                    "settled": {"discipline": f.get("discipline"), "at": str(f.get("at") or "")[:10]} if f else None})
    return out


def _remint_held(root):
    """(ids, source) of the remint groups held for a pending subject, from the newest plan in the tree; (None, None) without one."""
    plans = sorted(glob.glob(os.path.join(root, REMINT_PLANS)))
    if not plans:
        return None, None
    try:
        with open(plans[-1], encoding="utf-8") as f:
            ids = (json.load(f).get("batch_rule") or {}).get("pending_subject_ids")
    except (IOError, ValueError):
        return None, None
    if not isinstance(ids, list):
        return None, None
    return ids, os.path.relpath(plans[-1], root).replace(os.sep, "/")


def build(root=ROOT):
    A = _load(root, AUDIT)
    courses = _load(root, COURSES)["courses"]
    mem = _load(root, MEMBERS)
    mem = mem.get("memberships", mem)
    # Today's Courses List (the local courses under each M-ID, the page's own rows) beside the minted memberships: a
    # card holds a local subject code when either names a course under it, so a pending ruling never misses a card.
    try:
        listed = _loadjs(root, LISTED).get("members") or {}
    except (IOError, ValueError):
        listed = {}
    seed = (_maybe(root, CODES) or {}).get("disciplines") or {}
    lift = round(A["_faculty_weights"]["discipline"] * (1 - A["_field_state_score"]["seed-untouched"]), 4)
    best, tagged, counted = {}, set(), set()
    for r in A["rows"]:
        if r.get("nc"):
            continue
        i = r["id"]
        counted.add(i)
        if i not in best or r["fts"] > best[i]:
            best[i] = r["fts"]
        if TAG in (r.get("tags") or []):
            tagged.add(i)
    batch, batch_source = batch_ids(root)
    rulings = pending_rulings(root)
    open_codes = {r["local_code"] for r in rulings if not r["settled"]}

    def codes_of(i):
        return ({local_subject(m.get("subject")) for m in mem.get(i) or []}
                | {local_subject(str(r.get("n") or "").split(" ")[0]) for r in listed.get(i) or []})

    by = {}
    for i in sorted(tagged):
        d = (courses.get(i) or {}).get("discipline") or ""
        e = by.setdefault(d, {"cards": [], "batch1": 0, "pending": 0, "lifts": 0})
        b = bool(batch and i in batch)
        held = bool(open_codes & codes_of(i))
        e["cards"].append((0 if b else 1, best[i], i))
        e["batch1"] += b
        e["pending"] += held
        e["lifts"] += best[i] < READY - 1e-9 and best[i] + lift >= READY - 1e-9
    rows = []
    for d, e in by.items():
        e["cards"].sort()
        rows.append({"discipline": d or None, "code": (seed.get(d) or {}).get("canonical_subj4"),
                     "cards": len(e["cards"]), "batch1": e["batch1"], "pending": e["pending"],
                     "lifts_to_ready": e["lifts"], "first": e["cards"][0][2]})
    rows.sort(key=lambda r: (-r["batch1"], -r["cards"], r["discipline"] or "~"))
    held_ids, held_source = _remint_held(root)
    pend = []
    for r in rulings:
        mine = [i for i in counted if r["local_code"] in codes_of(i)]
        x = dict(r)
        x["cards"] = len(mine)
        x["to_confirm"] = sum(1 for i in mine if i in tagged)
        x["remint_held"] = sum(1 for i in held_ids if r["local_code"] in codes_of(i)) if held_ids is not None else None
        pend.append(x)
    below = [i for i in counted if best[i] < READY - 1e-9]
    return {
        "cards": len(tagged),
        "disciplines": len(rows),
        "batch1": sum(r["batch1"] for r in rows) if batch else None,
        # The tagged cards in batch 1, by id: the Courses List's confirm bar ranks them first without reading the batch file.
        "batch1_ids": sorted(i for i in tagged if i in batch) if batch else None,
        "batch1_of": len(batch & counted) if batch else None,
        "batch1_below_ready": sum(1 for i in below if i in batch) if batch else None,
        "batch_source": batch_source,
        "lift": lift,
        "lifts_to_ready": sum(r["lifts_to_ready"] for r in rows),
        "pending": sum(r["pending"] for r in rows),
        "open": LIST,
        "by_discipline": rows,
        "pending_rulings": pend,
        "remint_held": len(held_ids) if held_ids is not None else None,
        "remint_held_source": held_source,
        "sources": [AUDIT, COURSES, MEMBERS, LISTED, CODES, PENDING, DECISIONS] + ([batch_source] if batch_source else [])
                   + ([held_source] if held_source else []),
    }


def main():
    doc = build(ROOT)
    if "--json" in sys.argv:
        json.dump(doc, sys.stdout, indent=1, ensure_ascii=False)
        sys.stdout.write("\n")
        return 0
    print("%d cards to confirm under %d common subjects; batch 1: %s of %s (%s); %d would reach ready on a confirm; "
          "%d wait on a pending subject ruling" % (doc["cards"], doc["disciplines"], doc["batch1"], doc["batch1_of"],
                                                     doc["batch_source"] or "no batch file in the tree",
                                                     doc["lifts_to_ready"], doc["pending"]))
    for r in doc["pending_rulings"]:
        print("  %s to %s %s: %s; %d cards hold a course under it, %d of them to confirm; held remint groups: %s of %s"
              % (r["local_code"], r["common_code"], r["common_subject"], "settled" if r["settled"] else "pending",
                 r["cards"], r["to_confirm"], r["remint_held"], doc["remint_held"]))
    for r in doc["by_discipline"][:10]:
        print("  %-6s %-36s %5d cards, %3d in batch 1, %3d pending" % (r["code"] or "", r["discipline"], r["cards"], r["batch1"], r["pending"]))
    return 0


if __name__ == "__main__":
    sys.exit(main())
