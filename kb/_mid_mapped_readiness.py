#!/usr/bin/env python3
"""Which M-IDs are ready to remint as mapped, by Sam's bar, and why each of the rest is not (#4414).

Sam, 2026-12-08, 4:12 PM PT: an M-ID is ready when outline text (student learning outcomes or course objectives) is on
file from at least 3 districts and covers at least 25% of the M-ID's members. COBIx's note on #4414 and its follow-up
of Dec 9, 01:33Z (the follow-up wins where they differ) add the rest of the method, built here:

  ELIGIBLE COURSES (COBIx, #4419 section 2; the conductor's call, S786): an M-ID's counted members are its credit
  courses with no C-ID or CCN. Credit is COCI's credit status (coci_lookup_data.js column 6 "C"; a member COCI does not
  list counts as credit when its units are above zero). A carrier is a course COCI lists with a C-ID or a CCN (columns 8
  and 9), or one kb/reference/cid_articulations.json (c-id.net's approved courses) names alone (a sequence row, two courses
  under one C-ID, names neither), joined on college and code.
  A noncredit course and a carrier stay members of the M-ID; they are not scored. A course a C-ID/CCN pattern fold
  moved out of its M-ID counts toward none (the compare's load_members, one copy).
  THE POOL. Every M-ID (a common course whose number starts with M) whose eligible courses sit at 5 or more colleges.
  THE BAR. Outline text from 3 or more districts (one district is one voice), covering 25% or more of the eligible
  courses.
  A member has outline text when the newest kb/status/mid_outcomes_compare_<date>.json(.gz) marks it "enough text"
  (at least 2 statements and 12 distinct word stems after boilerplate is removed).
  THE HOLDS, checked in this order, one reason per M-ID. Holds 2 and 3 are Sky's definitions (S786), read from the
  compare's verdicts, pending COBIx's check; Courses' reference script was not reachable to copy:
    1. split, ruled and not yet run: DENT M1105 (by TOP code) and COMP M1038 (by language), Sam, Dec 8, 5:25 PM PT.
       Each stays whole in the members file until its remint runs, so each is held as a split until two of its parts'
       courses no longer share the M-ID. Its parts are then scored on their own evidence like any M-ID.
    2. over-merged: the compare reads the outlines as a Split at strong or partial and one college files courses in
       more than one outline group, so the college itself says the M-ID holds two courses.
    3. split into outline groups: the compare's Split has two or more outline groups that each hold outlines from 2
       or more districts.
    4. outlines disagree (weak agreement), for an M-ID that passes the bar: under 50% of the independent outline
       pairs link at 0.30 (a pair is independent when its two courses sit in two districts and print two outlines),
       or the largest group of linked outlines holds under 60% of the outlines. Below the bar the same result is
       "needs more text", never a hold (follow-up, section 3).
  READY: passes the bar, no hold. NEEDS MORE TEXT: the rest. ON THE BAR: a ready M-ID that one fewer outline drops
  below the bar (coverage, or a district down to no outline when it has exactly 3).

The pair links are recomputed here from the committed reads under kb/course_outcomes/ with the compare's own reader,
stems and weighting (outcome_rows_from_files, build_courses, Space: one copy of each), so a link means what the
compare's LINK means. OUTLINES NOT IN THE PAIRS (COBIx's blocker on #4444; the conductor's rule, S786): an outline the
compare read live that the committed reads lack has no vector, so it cannot be paired. Such outlines are counted on every
scored M-ID (outlines_not_in_pairs, and a total), and a ready verdict uses only the outlines in the pairs: they alone
must pass the bar, and agreement is scored on them alone. An M-ID that passes the bar only with the unpaired outlines
reads needs more text. The hunt row hunt-courses-outlines-not-in-pairs (kb/reference/area_hunt_seeds.json) leaves when
every outline the compare counts is in the committed reads, or the builder takes the compare's own links.

THE REMINT'S LIST. The remint runs on #4419's pinned list (kb/reference/mapped_mids.json), not on this file's ready set.

Writes kb/status/mapped_remint_readiness.json and nothing else: no table, no M-ID. The card on the Commons Courses and
M-IDs card reads it. No stored id is compared but the two ruled splits, which pass kb/alias_chain.py first.

    python3 kb/_mid_mapped_readiness.py            # writes kb/status/mapped_remint_readiness.json
    python3 kb/_mid_mapped_readiness.py --check    # exit 1 when the committed file is stale or missing
    python3 kb/_mid_mapped_readiness.py --stdout   # print the summary, write nothing

Standard library only.
"""
from __future__ import annotations

import glob
import gzip
import importlib.util
import json
import os
import re
import sys
from collections import defaultdict

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
HERE = os.path.join(ROOT, "kb")
if HERE not in sys.path:
    sys.path.insert(0, HERE)

OUT = os.path.join("kb", "status", "mapped_remint_readiness.json")
COMPARE_GLOBS = (os.path.join("kb", "status", "mid_outcomes_compare_*.json"),
                 os.path.join("kb", "status", "mid_outcomes_compare_*.json.gz"))

POOL_COLLEGES = 5
BAR = {"districts": 3, "coverage": 0.25, "adopted_by": "Sam", "adopted_at": "2026-12-08 16:12 PT"}
TRIGGER, TARGET_HIGH = 300, 500
PAIR_SHARE = 0.50     # under this share of independent pairs linking: the outlines disagree
GROUP_SHARE = 0.60    # under this share of outlines in the largest linked group: the outlines disagree
SPLIT_LEVELS = ("strong", "partial")
HOLDS = ("split_pending", "over_merge", "split", "weak_agreement")

# Sam's two ruled splits (Dec 8, 2026, 5:25 PM PT), held whole until the remint runs. Each names one course of each
# part; the hold lifts once no two parts' courses share the M-ID. Read from the members file, never hand-split here.
PENDING_SPLITS = {
    "DENT M1105": {"why": "split ruled Dec 8, 5:25 PM PT, not yet run", "by": "TOP code",
                   "parts": [[["College of Marin", "NE 188"], ["Lassen College", "VN 50"]],
                             [["Fresno City College", "DH 716"], ["Shasta College", "DNTL 31"]]]},
    "COMP M1038": {"why": "split ruled Dec 8, 5:25 PM PT, not yet run", "by": "language",
                   "parts": [[["Los Angeles Pierce College", "CS 114"], ["Irvine Valley College", "CS 36"]],
                             [["Los Angeles City College", "CS 116"], ["Irvine Valley College", "CS 37"]],
                             [["Los Angeles Trade Technical College", "CS 115"], ["Santa Ana College", "CMPR 213"]]]},
}


def _compare_module():
    spec = importlib.util.spec_from_file_location("_mid_outcomes_compare", os.path.join(HERE, "_mid_outcomes_compare.py"))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def is_mid(mid):
    """An M-ID: a common course whose number starts with M (DENT M1105), not a C-ID-coded one (ACCT 110)."""
    return bool(re.search(r"\sM[0-9A-Z]+$", str(mid or "")))


def newest_compare(root=ROOT):
    paths = [p for g in COMPARE_GLOBS for p in glob.glob(os.path.join(root, g))]
    if not paths:
        return None, None
    path = max(paths, key=lambda p: os.path.basename(p).split(".")[0])
    opener = gzip.open if path.endswith(".gz") else open
    with opener(path, "rt", encoding="utf-8") as f:
        return os.path.relpath(path, root).replace(os.sep, "/"), json.load(f)


def _rows(x):
    return json.loads(x) if isinstance(x, str) else (x or [])


def pending_split(mid_rows, rec, key_of):
    """True while two of the ruled parts still have a course under this M-ID."""
    keys = {key_of(m["college"], m["code"]) for m in mid_rows}
    present = sum(1 for part in rec["parts"] if any(key_of(c, k) in keys for c, k in part))
    return present >= 2


def agreement(text, sim, voice):
    """(share of independent pairs that link, share of outlines in the largest linked group, independent pairs).
    text: [{"key", "college", "source"}] with a vector; sim(a_key, b_key) -> cosine or None."""
    n = len(text)
    parent = list(range(n))

    def find(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x
    indep = linked = 0
    for i in range(n):
        for j in range(i + 1, n):
            a, b = text[i], text[j]
            s = sim(a["key"], b["key"]) or 0.0
            if s >= LINK:
                parent[find(i)] = find(j)
            if voice(a["college"]) != voice(b["college"]) and not (a["source"] and a["source"] == b["source"]):
                indep += 1
                linked += s >= LINK
    sizes = defaultdict(int)
    for i in range(n):
        sizes[find(i)] += 1
    largest = max(sizes.values()) if sizes else 0
    return (linked / indep if indep else 0.0), (largest / n if n else 0.0), indep


def weak(pair_share, group_share):
    return pair_share < PAIR_SHARE or group_share < GROUP_SHARE


def on_the_bar(outlines, members, by_district):
    """One fewer outline drops the M-ID below the bar."""
    if (outlines - 1) < BAR["coverage"] * members:
        return True
    return len(by_district) == BAR["districts"] and min(by_district.values()) == 1


def score(mid, rows, cmp_rec, key_of, voice, vec_sim, has_vec, pending):
    """One pool M-ID: {"state": ready|needs_text|held, "hold": reason or None, ...}."""
    n = len(rows)
    mine = {key_of(m["college"], m["code"]) for m in rows}
    text_rows = [r for r in _rows((cmp_rec or {}).get("members_with_text")) if len(r) > 5 and r[5]]
    outl = [r for r in text_rows if key_of(r[0], r[1]) in mine]
    by_district = defaultdict(int)
    for r in outl:
        by_district[voice(r[0])] += 1
    passes = len(by_district) >= BAR["districts"] and n and len(outl) >= BAR["coverage"] * n
    out = {"mid": mid, "members": n, "outlines": len(outl), "districts": len(by_district),
           "coverage": round(len(outl) / n, 4) if n else 0.0, "passes_bar": bool(passes)}
    if pending:
        return dict(out, state="held", hold="split_pending", why=pending["why"])
    rec = cmp_rec or {}
    if rec.get("cls") == "Split" and rec.get("level") in SPLIT_LEVELS and rec.get("same_college_split"):
        return dict(out, state="held", hold="over_merge")
    groups = _rows(rec.get("groups")) if rec.get("cls") == "Split" else []
    if sum(1 for g in groups if (g.get("districts") or 0) >= 2) >= 2:
        return dict(out, state="held", hold="split")
    paired = [r for r in outl if has_vec(key_of(r[0], r[1]))]
    out["outlines_not_in_pairs"] = len(outl) - len(paired)
    if not passes:
        return dict(out, state="needs_text", hold=None)
    # The stricter rule: only outlines in the pairs count toward a ready verdict, and only they are scored for agreement.
    by_d = defaultdict(int)
    for r in paired:
        by_d[voice(r[0])] += 1
    if not (len(by_d) >= BAR["districts"] and len(paired) >= BAR["coverage"] * n):
        return dict(out, state="needs_text", hold=None, passes_bar_in_pairs=False)
    text = [{"key": k, "college": r[0], "source": vec_sim.source(k)} for r in paired for k in [key_of(r[0], r[1])]]
    ps, gs, indep = agreement(text, vec_sim, voice)
    out.update(pairs_link=round(ps, 4), largest_group=round(gs, 4), independent_pairs=indep)
    if weak(ps, gs):
        return dict(out, state="held", hold="weak_agreement")
    return dict(out, state="ready", hold=None, on_the_bar=on_the_bar(len(paired), n, by_d))


LINK = 0.30   # replaced by the compare's own LINK in build()


class Sims:
    """The compare's outcome space over the committed reads, keyed by its course_key."""

    def __init__(self, cmp, courses):
        self.space = cmp.Space({k: c["stems"] for k, c in courses.items()
                                if len(c["stems"]) >= cmp.MIN_LEX and len(c["lines"]) >= cmp.MIN_LINES})
        self.src = {k: (sorted(c["sources"])[0] if c["sources"] else None) for k, c in courses.items()
                    if k in self.space.vec}

    def __call__(self, a, b):
        return self.space.sim(a, b)

    def has(self, k):
        return k in self.space.vec

    def source(self, k):
        return self.src.get(k)


def load_eligibility(cmp, root=ROOT):
    """(college, code) course key -> {"credit": bool, "carrier": bool} from COCI's list and c-id.net's approved courses."""
    path = os.path.join(root, "coci_lookup_data.js")
    doc = cmp.load_js(path) if os.path.exists(path) else {}
    names = [cmp.clean_college(c) for c in doc.get("colleges") or []]
    out = {}
    for r in doc.get("rows") or []:
        if not isinstance(r[0], int) or r[0] >= len(names):
            continue
        k = cmp.course_key(names[r[0]], "%s %s" % (r[2], r[3]))
        if not k:
            continue
        e = out.setdefault(k, {"credit": False, "carrier": False})
        e["credit"] = e["credit"] or r[6] == "C"
        e["carrier"] = e["carrier"] or bool(r[8]) or bool(r[9])
    path = os.path.join(root, "kb", "reference", "cid_articulations.json")
    if os.path.exists(path):
        with open(path, encoding="utf-8") as f:
            for a in json.load(f).get("articulations") or []:
                if a.get("sequence"):   # a multi-course articulation names no one course (the file's own rule)
                    continue
                k = cmp.course_key(a.get("college"), "%s %s" % (a.get("subject") or "", a.get("number") or ""))
                if k:
                    out.setdefault(k, {"credit": True, "carrier": False})["carrier"] = True
    return out


def eligible_rows(rows, elig, key_of):
    """The members that count: credit, no C-ID or CCN. A member COCI does not list is credit when its units are above 0."""
    keep = []
    for m in rows:
        e = elig.get(key_of(m["college"], m["code"]))
        credit = e["credit"] if e else (m.get("units") or 0) > 0
        if credit and not (e and e["carrier"]):
            keep.append(m)
    return keep


def classify(members, compare_mids, key_of, college_of, voice, sims, pending_ids, elig=None):
    """{mid: scored row} over the pool. college_of: a college name -> its one spelling. elig: load_eligibility()'s
    map; None scores every member (a fixture)."""
    out = {}
    for mid in sorted(members):
        if not is_mid(mid):
            continue
        rows = members[mid]
        counted = rows if elig is None else eligible_rows(rows, elig, key_of)
        if len({college_of(r["college"]) for r in counted}) < POOL_COLLEGES:
            continue
        rec = PENDING_SPLITS.get(pending_ids.get(mid, ""))
        pend = rec if rec and pending_split(rows, rec, key_of) else None
        out[mid] = score(mid, counted, compare_mids.get(mid), key_of, voice, sims, sims.has, pend)
        out[mid]["all_members"] = len(rows)
    return out


def summarize(scored, compare_path, members_at, pending_ids):
    held_by = {"weak_agreement": 0, "over_merge": 0, "split": 0}
    ids = {"ready": [], "on_the_bar": [], "weak_agreement": [], "over_merge": [], "split": []}
    pending = []
    n = {"ready": 0, "needs_text": 0, "held": 0}
    for mid, r in sorted(scored.items()):
        n[r["state"]] += 1
        if r["state"] == "ready":
            ids["ready"].append(mid)
            if r.get("on_the_bar"):
                ids["on_the_bar"].append(mid)
        elif r["state"] == "held":
            h = "split" if r["hold"] == "split_pending" else r["hold"]
            held_by[h] += 1
            ids[h].append(mid)
            if r["hold"] == "split_pending":
                pending.append({"mid": mid, "why": r["why"],
                                "by": PENDING_SPLITS[pending_ids[mid]]["by"]})
    return {
        "_about": "Ready to remint as mapped (#4414; Sam's bar, Dec 8, 2026, 4:12 PM PT). Written by "
                  "kb/_mid_mapped_readiness.py from unified_courses_members.js, the newest MID outcomes compare and "
                  "the committed reads under kb/course_outcomes/; no-write. Counts are M-IDs; an M-ID's members are its eligible "
                  "courses (credit, no C-ID or CCN). The remint runs on #4419's pinned list "
                  "(kb/reference/mapped_mids.json), not on this file's ready set. held_by.split includes "
                  "split_pending: Sam's ruled splits whose remint has not run.",
        "members_generated_at": members_at,
        "compare": compare_path,
        "bar": dict(BAR),
        "trigger": TRIGGER,
        "trigger_met": n["ready"] >= TRIGGER,
        "target_high": TARGET_HIGH,
        "pool": len(scored),
        "ready": n["ready"],
        "needs_text": n["needs_text"],
        "held": n["held"],
        "held_by": held_by,
        "on_the_bar": len(ids["on_the_bar"]),
        "outlines_not_in_pairs": sum(r.get("outlines_not_in_pairs", 0) for r in scored.values()),
        "mids_with_outlines_not_in_pairs": sum(1 for r in scored.values() if r.get("outlines_not_in_pairs")),
        "ready_with_outlines_not_in_pairs": sum(1 for r in scored.values()
                                                if r["state"] == "ready" and r.get("outlines_not_in_pairs")),
        "needs_text_bar_only_with_unpaired": sum(1 for r in scored.values() if r.get("passes_bar_in_pairs") is False),
        "not_in_pairs_by_mid": {m: r["outlines_not_in_pairs"] for m, r in sorted(scored.items())
                                if r.get("outlines_not_in_pairs")},
        "split_pending": pending,
        "ready_ids": ids["ready"],
        "on_the_bar_ids": ids["on_the_bar"],
        "held_ids": {k: ids[k] for k in ("weak_agreement", "over_merge", "split")},
    }


PINNED = "kb/reference/mapped_mids.json"


def pinned_gap(ready_ids, root=ROOT):
    """The ready set against the pinned list the Dec 9 remint ran on (COBIx's audit, Dec 15; S812). The pinned list is
    withheld from Pages, so the counts and the new ready ids travel in this file: the Commons pins "Next big move" from
    them. None when the list is missing."""
    path = os.path.join(root, PINNED)
    if not os.path.exists(path):
        return None
    with open(path, encoding="utf-8") as f:
        doc = json.load(f)
    pinned = [m["id"] for m in doc.get("mids") or [] if isinstance(m, dict) and m.get("id")]
    pset, rset = set(pinned), set(ready_ids)
    return {"on": doc.get("_pinned_on"), "count": len(pinned),
            "ready_not_pinned": len(rset - pset), "pinned_not_ready": len(pset - rset),
            "ready_not_pinned_ids": sorted(rset - pset)}


def build(root=ROOT):
    global LINK
    cmp = _compare_module()
    LINK = cmp.LINK
    compare_path, doc = newest_compare(root)
    if not doc:
        raise SystemExit("no kb/status/mid_outcomes_compare_<date>.json(.gz) to read")
    members, members_at = cmp.load_members(root)
    districts, _ = cmp.load_districts(root)
    voice = cmp.voice_of(districts)
    rows, _hosts = cmp.outcome_rows_from_files(root)
    courses, _ = cmp.build_courses(rows)
    del rows
    sims = Sims(cmp, courses)
    del courses
    resolved = cmp.resolve_named(list(PENDING_SPLITS))
    pending_ids = {now: stored for stored, now in resolved.items()}
    elig = load_eligibility(cmp, root)
    scored = classify(members, doc.get("mids") or {}, cmp.course_key, cmp.norm_college, voice, sims, pending_ids, elig)
    doc = summarize(scored, compare_path, members_at, pending_ids)
    doc["pinned"] = pinned_gap(doc["ready_ids"], root)
    return doc


def summary(doc):
    hb = doc["held_by"]
    lines = ["%d of %d needed (pool %d): %d ready, %d need more text, %d held: %d outlines disagree, %d over-merged, "
             "%d split into outline groups; %d of the %d sit exactly on the bar."
             % (doc["ready"], doc["trigger"], doc["pool"], doc["ready"], doc["needs_text"], doc["held"],
                hb["weak_agreement"], hb["over_merge"], hb["split"], doc["on_the_bar"], doc["ready"])]
    for p in doc["split_pending"]:
        lines.append("  %s held: %s" % (p["mid"], p["why"]))
    return "\n".join(lines)


def dump(doc):
    return json.dumps(doc, ensure_ascii=False, indent=1) + "\n"


def main(argv):
    doc = build()
    text = dump(doc)
    path = os.path.join(ROOT, OUT)
    if "--stdout" in argv:
        print(summary(doc))
        return 0
    if "--check" in argv:
        if not os.path.exists(path) or open(path, encoding="utf-8").read() != text:
            print("STALE: %s. Run python3 kb/_mid_mapped_readiness.py" % OUT)
            return 1
        print("ok: %s is current" % OUT)
        return 0
    with open(path, "w", encoding="utf-8") as f:
        f.write(text)
    print(summary(doc))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
