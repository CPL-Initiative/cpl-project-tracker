#!/usr/bin/env python3
"""Every card carries a catalog description when one of its member courses has one (S811; Sam, 2026-12-14: "check
whether we have any [blank course descriptions] and /unblock where possible").

WHY. The Courses page listed 5,303 cards under "No catalog description", and 12,512 of their 14,547 local courses
already carried a COCI CatalogDescription in the tracker (the Courses bot's finding, handoff cobix/handoff-20261214,
fae1860). The card records had none of their own: kb/_zband_retire_apply.py (3,924 cards) and kb/_remint_apply.py
(1,231 cards) never carried a description onto a new card, and the auditor read only the card's own field. This
module is the one place a card's description is filled, and the re-mint scripts call carry() so a new card cannot
drop it again. A split card used to keep its parent's text (`inherited from X at the split; review`): 41 cards, none
with a member that carries it. That text counts as no description, so the fill replaces it (S860).

THE FILL (fill_cards), in order, for each card whose description is blank or carries the legacy marker:
  1. COCI. The members' CatalogDescription in kb/reference/coci_course_list.xlsx: the most common text; on a tie, the
     longest under 1,000 characters from an Active course (kb/reference/coci_program_course_file.csv.gz CourseStatus,
     or offered in Fall 2025). Confidence 95, flag `coci_member_description`.
  2. Collected. The members' rows in kb/reference/local_course_descriptions.json that are public and carry text
     (course outlines and catalogs we hold; kb/_local_descriptions_load.py). Highest confidence first, then the same
     pick. The row's own confidence, flag `collected_member_description`.
  3. Legacy. Nothing found: description stays null and the card carries description_note LEGACY_TEXT at confidence
     0 with flag `legacy_no_public_description`, public, so one filter on the flag lifts the batch (Sam's Dec 1
     load-now rule). The note is never written into `description`, so no reader of descriptions (the TF-IDF groups,
     the discipline rules, Sierra's corpus) takes the marker for a course description.
A card's members are the union of its kb/coci_minted_memberships.json rows, its machine-cluster members' rows (a
Z-band card has no membership entry of its own) and its rows in unified_courses_members.js (the identity file the
page reads), one per college and control number. A filled card is never refilled, unless --refill names it: a course
that moved to another card leaves its text behind (S880). A person's curated description (kb_curation) still wins on
the page (excel_to_dashboard.py's details precedence).

UNDO. One filter on the flag: `python3 kb/_card_descriptions.py --undo FLAG --apply` sets description, its source
and the fill fields back to null on every card carrying that flag. The receipt (kb/receipts/card_descriptions_*.json)
lists every card the fill touched, with its before-values (all null).

Usage (repo root):
  python3 kb/_card_descriptions.py              dry run: counts, by step, and the skips with reasons
  python3 kb/_card_descriptions.py --apply      write kb/coci_minted_courses.json and the receipt
  python3 kb/_card_descriptions.py --check      exit 1 when a blank card could be filled (CI and the daily build)
  python3 kb/_card_descriptions.py --refill "REAL M1044, WELD M1037" --apply
                                                pick these cards' text again, from the courses the page shows on them now
Guard: tests/card_descriptions_carry_test.py.
"""
from __future__ import annotations

import argparse
import csv
import gzip
import json
import os
import sys
from collections import Counter
from datetime import datetime, timezone

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
CATALOG = os.path.join(HERE, "coci_minted_courses.json")
MEMBERSHIPS = os.path.join(HERE, "coci_minted_memberships.json")
SINGLETONS = os.path.join(HERE, "coci_minted_singletons.json")
MEMBERS_JS = os.path.join(ROOT, "unified_courses_members.js")
XLSX = os.path.join(HERE, "reference", "coci_course_list.xlsx")
STATUS = os.path.join(HERE, "reference", "coci_program_course_file.csv.gz")
FALL = os.path.join(HERE, "reference", "cb_course_basic_fall2025.csv")
LOCAL = os.path.join(HERE, "reference", "local_course_descriptions.json")

COCI_SOURCE = "COCI member description (representative)"
COCI_FLAG = "coci_member_description"
COCI_CONF = 95
LOCAL_SOURCE = "member course outline or catalog (collected)"
LOCAL_FLAG = "collected_member_description"
LEGACY_TEXT = "No public catalog description found (legacy course)"
LEGACY_FLAG = "legacy_no_public_description"
FILLED_BY = "kb/_card_descriptions.py (S811)"
TIE_MAX = 1000
ACTIVE = frozenset({"Active", "Approved", "Active - Teachout Only"})
# The fill's own fields: a card's undo nulls all of them.
FIELDS = ("description", "description_source", "description_confidence", "description_flag",
          "description_public", "description_note", "description_filled_by")


def clean(text):
    t = " ".join(str(text or "").split())
    return "" if t in ("", "/", "-", "NULL", "N/A") else t


def borrowed(rec):
    """True when a split copied the parent card's description onto this one ("inherited from DENT M1042 at the split;
    review"). It describes the parent's courses: three sonography cards read dental assisting (S860)."""
    return str((rec or {}).get("description_source") or "").startswith("inherited from ")


def has_description(rec):
    """True when the card's own description is real text (the legacy marker and a borrowed text never are)."""
    return (bool(clean((rec or {}).get("description"))) and (rec or {}).get("description_flag") != LEGACY_FLAG
            and not borrowed(rec))


def pick(texts):
    """texts: [(text, active)]. The most common text; on a tie, the longest under TIE_MAX from an Active course,
    then the longest under TIE_MAX, then the shortest (deterministic: ties break on the text)."""
    texts = [(clean(t), bool(a)) for t, a in texts if clean(t)]
    if not texts:
        return None
    n = Counter(t for t, _ in texts)
    top = max(n.values())
    tied = sorted(t for t, c in n.items() if c == top)
    if len(tied) == 1:
        return tied[0]
    active = {t for t, a in texts if a}
    for pool in ([t for t in tied if t in active and len(t) < TIE_MAX], [t for t in tied if len(t) < TIE_MAX]):
        if pool:
            return max(pool, key=lambda t: (len(t), t))
    return min(tied, key=lambda t: (len(t), t))


# ── sources ──────────────────────────────────────────────────────────────────

_CACHE = {}


def coci_descriptions(path=XLSX):
    """control number -> CatalogDescription (cleaned; blank and "/" dropped). Fails loudly when the file is absent."""
    if path in _CACHE:
        return _CACHE[path]
    if not os.path.exists(path):
        raise SystemExit(f"ABORT: {path} is absent; the fill reads COCI descriptions from it.")
    from openpyxl import load_workbook
    wb = load_workbook(path, read_only=True)
    ws = wb[wb.sheetnames[0]]
    it = ws.iter_rows(values_only=True)
    head = [str(h or "").strip() for h in next(it)]
    ci, di = head.index("CourseControlNumber"), head.index("CatalogDescription")
    out = {}
    for row in it:
        cn = str(row[ci] or "").strip().upper()
        d = clean(row[di])
        if cn and d:
            out.setdefault(cn, d)
    wb.close()
    _CACHE[path] = out
    return out


def active_controls(status=STATUS, fall=FALL):
    """Control numbers of Active courses: a CourseStatus in ACTIVE, or offered in Fall 2025. Absent files read as none."""
    key = ("active", status, fall)
    if key in _CACHE:
        return _CACHE[key]
    out = set()
    if os.path.exists(status):
        with gzip.open(status, "rt", encoding="utf-8-sig") as f:
            for r in csv.DictReader(f):
                if (r.get("CourseStatus") or "").strip() in ACTIVE:
                    out.add((r.get("CourseControlNumber") or "").strip().upper())
    if os.path.exists(fall):
        with open(fall, newline="", encoding="utf-8-sig", errors="replace") as f:
            for r in csv.DictReader(f):
                out.add((r.get("CB_CONTROL_NUMBER") or "").strip().upper())
    out.discard("")
    _CACHE[key] = out
    return out


def local_rows(path=LOCAL):
    """(college, control number) -> the collected row, from kb/reference/local_course_descriptions.json."""
    if not os.path.exists(path):
        return {}
    with open(path, encoding="utf-8") as f:
        d = json.load(f)
    return {(r["college"], str(r["control_number"]).upper()): r for r in d.get("rows") or []}


def _loadjs(path):
    s = open(path, encoding="utf-8").read()
    return json.loads(s[s.index("= {") + 2:s.rindex("}") + 1])


def members_js(path=MEMBERS_JS):
    """card id -> [(college, control number)] from unified_courses_members.js; absent reads as {}."""
    if not os.path.exists(path):
        return {}
    d = _loadjs(path)
    cols = d.get("colleges") or []
    return {k: [(cols[e["c"]] if e.get("c") is not None and e["c"] < len(cols) else "", str(e.get("cn") or "").upper())
                for e in v if e.get("cn")]
            for k, v in (d.get("members") or {}).items()}


def member_controls(card_id, rec, memberships, singletons, mjs):
    """The card's member courses as [(college, control number)], one per pair, in a stable order."""
    seen, out = set(), []

    def add(college, cn):
        cn = str(cn or "").strip().upper()
        if cn and (college or "", cn) not in seen:
            seen.add((college or "", cn))
            out.append((college or "", cn))
    for x in memberships.get(card_id) or []:
        add(x.get("college"), x.get("control_number"))
    for m in (rec or {}).get("_machine_cluster_members") or []:
        for x in memberships.get(m) or []:
            add(x.get("college"), x.get("control_number"))
        s = singletons.get(m)
        if s:
            add(s.get("college"), s.get("control_number"))
    for college, cn in mjs.get(card_id) or []:
        add(college, cn)
    return out


# ── the fill ─────────────────────────────────────────────────────────────────

def describe(controls, coci, active, local):
    """The description the card should carry, as a dict of FIELDS, or None when nothing is found."""
    texts = [(coci[cn], cn in active) for _c, cn in controls if cn in coci]
    t = pick(texts)
    if t:
        return {"description": t, "description_source": COCI_SOURCE, "description_confidence": COCI_CONF,
                "description_flag": COCI_FLAG, "description_public": True}
    rows = [local[(c, cn)] for c, cn in controls if (c, cn) in local]
    rows = [r for r in rows if r.get("public") and clean(r.get("description")) and (r.get("confidence") or 0) > 0]
    if rows:
        best = max(r["confidence"] for r in rows)
        t = pick([(r["description"], r["control_number"].upper() in active) for r in rows if r["confidence"] == best])
        return {"description": t, "description_source": LOCAL_SOURCE, "description_confidence": best,
                "description_flag": LOCAL_FLAG, "description_public": True}
    return None


def _set(rec, new):
    """Write the fill's fields in place: a field the card holds keeps its position, a new one follows
    description_source, and a fill field the new values leave out is dropped. Keeps the file's diff to the values."""
    for k in FIELDS:
        if k not in new and k not in ("description", "description_source"):
            rec.pop(k, None)
    rec.setdefault("description", None)
    rec.setdefault("description_source", None)
    out = {}
    for k, v in rec.items():
        out[k] = new.get(k, v) if k in FIELDS else v
        if k == "description_source":
            for f in FIELDS:
                if f in new and f not in rec:
                    out[f] = new[f]
    rec.clear()
    rec.update(out)


def legacy_fields():
    return {"description": None, "description_source": None, "description_confidence": 0,
            "description_flag": LEGACY_FLAG, "description_public": True, "description_note": LEGACY_TEXT}


def carry(rec, controls, coci=None, active=None, local=None):
    """For a re-mint or a materialized card: when rec has no description, fill it from its members' controls
    ([(college, control number)]) in place. Returns True when it filled one. The re-mint scripts call this."""
    if has_description(rec):
        return False
    coci = coci_descriptions() if coci is None else coci
    active = active_controls() if active is None else active
    local = local_rows() if local is None else local
    got = describe(controls, coci, active, local)
    _set(rec, dict(got or legacy_fields(), description_filled_by=FILLED_BY))
    return bool(got)


def fill_cards(courses, memberships, singletons, mjs, coci, active, local):
    """Fill every blank or legacy-marked card in place. Returns (counts, receipt rows, skips)."""
    counts, rows, skips = Counter(), [], Counter()
    for cid in sorted(courses):
        rec = courses[cid]
        if has_description(rec):
            counts["already_had_one"] += 1
            continue
        controls = member_controls(cid, rec, memberships, singletons, mjs)
        # The card's own membership rows first; the page's member file also holds the cards merged into it, which may
        # be another field's (DENT M1001's dental and EEG clinicals under RADT M1087, S860).
        own = [(x.get("college") or "", str(x.get("control_number") or "").strip().upper()) for x in memberships.get(cid) or []]
        got = describe(own, coci, active, local) or describe(controls, coci, active, local)
        new = dict(got or legacy_fields())
        new["description_filled_by"] = FILLED_BY
        before = {k: rec[k] for k in FIELDS if rec.get(k) is not None}
        if all(rec.get(k) == v for k, v in new.items()):
            counts["unchanged_" + new["description_flag"]] += 1
            continue
        if not got:
            skips["no member course" if not controls else "no member carries a description"] += 1
        _set(rec, new)
        counts[new["description_flag"]] += 1
        rows.append({"id": cid, "flag": new["description_flag"], "confidence": new["description_confidence"],
                     "members": len(controls), "before": before})
    return counts, rows, skips


def member_titles(path=MEMBERS_JS):
    """card id -> {control number: title}, from the same file."""
    if not os.path.exists(path):
        return {}
    return {k: {str(e.get("cn") or "").upper(): e.get("t") or "" for e in v if e.get("cn")} for k, v in (_loadjs(path).get("members") or {}).items()}


def of_the_common_title(here, titles):
    """The courses on a card that carry its commonest title. One odd course must not speak for the card: on a tie the longest text won, so *Principles
    of Horticulture II* took the text of a winter internship (S880)."""
    import common_title
    keys = {cn: common_title.title_key(titles[cn]) for _, cn in here if titles.get(cn)}
    if not keys:
        return here
    n = Counter(keys.values())
    return [x for x in here if n[keys.get(x[1])] == max(n.values())]


def refill(courses, ids, memberships, mjs, coci, active, local, titles=None):
    """The named cards, whose text came from a course that has since left: pick it again from the courses the page shows
    on each card now, its own first, the ones with the card's commonest title before the rest. Returns the receipt rows; a card with no
    other text to show keeps what it has."""
    rows, unknown = [], [c for c in ids if c not in courses]
    if unknown:          # Sam, 2026-12-27: a C-ID or a common course number always shows its official text
        raise SystemExit("--refill takes M-ID cards; these are not one, and a C-ID always shows its official text: %s" % ", ".join(unknown))
    for cid in ids:
        rec, here = courses[cid], mjs.get(cid) or []
        own = {str(x.get("control_number") or "").strip().upper() for x in memberships.get(cid) or []}
        ours, common = [x for x in here if x[1] in own], of_the_common_title(here, (titles or {}).get(cid) or {})
        tries = ([x for x in ours if x in common], common, ours, here) if titles else (ours, here)
        new = next((d for d in (describe(t, coci, active, local) for t in tries) if d), None)
        if not new or new["description"] == rec.get("description"):
            print(f"  {cid}: kept, {'it is the text of a course on the card' if new else 'no course on it has a text'}")
            continue
        rows.append({"id": cid, "flag": new["description_flag"], "confidence": new["description_confidence"],
                     "members": len(here), "before": {k: rec[k] for k in FIELDS if rec.get(k) is not None}})
        _set(rec, dict(new, description_filled_by=FILLED_BY))
    return rows


def undo(courses, flag):
    n = 0
    for rec in courses.values():
        if rec.get("description_flag") == flag:
            _set(rec, {"description": None, "description_source": None})
            n += 1
    return n


def _load(path):
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("--apply", action="store_true", help="write kb/coci_minted_courses.json and the receipt")
    ap.add_argument("--check", action="store_true", help="exit 1 when a blank card could be filled")
    ap.add_argument("--undo", metavar="FLAG", help="null the fill on every card carrying FLAG (with --apply)")
    ap.add_argument("--refill", metavar="CARDS", help="pick these cards' text again (comma-separated; with --apply)")
    ap.add_argument("--receipt", default=None, help="receipt path (default kb/receipts/card_descriptions_<date>.json)")
    ap.add_argument("--quiet", action="store_true")
    a = ap.parse_args(argv)
    doc = _load(CATALOG)
    courses = doc["courses"]
    if a.undo:
        n = undo(courses, a.undo)
        print(f"undo {a.undo}: {n:,} cards")
        if a.apply:
            _write(doc)
        return 0
    blank_before = sum(1 for r in courses.values() if not has_description(r))
    memberships = (_load(MEMBERSHIPS) or {}).get("memberships") or {}
    singletons = (_load(SINGLETONS) or {}).get("courses") or {}
    if a.refill:
        rows = refill(courses, [c.strip() for c in a.refill.split(",")], memberships, members_js(), coci_descriptions(),
                      active_controls(), local_rows(), member_titles())
        counts, skips = Counter(r["flag"] for r in rows), Counter()
    else:
        counts, rows, skips = fill_cards(courses, memberships, singletons, members_js(), coci_descriptions(),
                                         active_controls(), local_rows())
    blank_after = sum(1 for r in courses.values() if not has_description(r))
    real = counts[COCI_FLAG] + counts[LOCAL_FLAG]
    if not a.quiet or a.check:
        print(f"cards {len(courses):,}; with no description before {blank_before:,}, after {blank_after:,}")
        print(f"  filled from COCI members (95): {counts[COCI_FLAG]:,}")
        print(f"  filled from collected outlines and catalogs: {counts[LOCAL_FLAG]:,}")
        print(f"  marked legacy (confidence 0, {LEGACY_FLAG}): {counts[LEGACY_FLAG]:,}")
        print(f"  unchanged: {sum(v for k, v in counts.items() if k.startswith('unchanged_') or k == 'already_had_one'):,}")
        for why, n in sorted(skips.items()):
            print(f"  skip (marked legacy): {n:,} — {why}")
    if a.check:
        if real or counts[LEGACY_FLAG]:
            print(f"STALE: {real + counts[LEGACY_FLAG]:,} cards would change; run python3 kb/_card_descriptions.py --apply")
            return 1
        return 0
    if a.apply and rows:
        _write(doc)
        day = datetime.now(timezone.utc).strftime("%Y-%m-%d")
        path = a.receipt or os.path.join(HERE, "receipts", f"card_descriptions_{'refill_' if a.refill else ''}{day}.json")
        os.makedirs(os.path.dirname(path), exist_ok=True)
        with open(path, "w", encoding="utf-8") as f:
            head = {"_about": "Cards kb/_card_descriptions.py filled; before holds each card's non-null fill fields "
                              "before the fill ({} when all were null). Undo one batch: python3 "
                              "kb/_card_descriptions.py --undo FLAG --apply.",
                    "_at": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
                    "counts": dict(counts), "skips": dict(skips)}
            f.write(json.dumps(head, ensure_ascii=False, indent=1)[:-2] + ',\n "rows": [\n')
            f.write(",\n".join("  " + json.dumps(r, ensure_ascii=False, separators=(",", ":")) for r in rows))
            f.write("\n ]\n}\n")
        print(f"wrote {os.path.relpath(CATALOG, ROOT)} and {os.path.relpath(path, ROOT)} ({len(rows):,} cards)")
    return 0


def _write(doc):
    tmp = CATALOG + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(doc, f, indent=2, ensure_ascii=False)
        f.write("\n")
    os.replace(tmp, CATALOG)


if __name__ == "__main__":
    sys.exit(main())
