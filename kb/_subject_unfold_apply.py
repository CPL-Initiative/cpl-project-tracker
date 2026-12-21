#!/usr/bin/env python3
"""The apply for a statewide subject move's unfold (S793; kb/_subject_unfold.py --subject <S> --apply).

THE RULE (Sam, in session S793, 2026-12-11, r-unfold-awaiting-remint-sam-2026-12-11): a course leaves its M-ID only
when the move puts it in a different discipline from that M-ID's; it then takes a new id under the new common code,
its old id aliases to the new one, its references move in the same window, and its record carries `awaiting_remint`.

WHAT IT DOES, for the courses the reviewed dry run marked `unfold` and no other (never a held or exempt course):
  whole moves      every id the receipt maps to a new id (a whole fold move or a whole move) re-keys under the new
                   code through kb/_eths_remint.py apply_plan, stamped `_subject_unfold_from`: records, memberships,
                   articulations, the curation overlay's keys and its merge_into / honors_of values.
  splits           the leaving members of a split id move to the part's new id; the new record copies the parent's
                   (no stamps), takes the new code's discipline and the leavers' modal title, and both parts take
                   their members' counts. The parent keeps its id (the receipt maps it to itself).
  pointer drops    the merge_into rows the dry run lists leave the committed overlay here; Supabase loses them through
                   the guarded delete kb/migrations/<date>_s793_subjects_<s>_unfold_pointers.sql, BEFORE the re-key.
  the marker       `awaiting_remint` on each pulled course's record (the moved record, or the split's new record).

GATES, all before a byte is written:
  P0  the receipt is not already APPLIED.
  P1  the recomputed dry run equals the committed one: the alias map, the ops and the pointer drops.
  P3  the live read (fresh_read.sql, saved as live.json) equals the committed overlay on the read's scope, row for
      row, and every row is a bot's; each live pointer is reconciled as dropped, re-keyed with its fold, or staying
      (its target keeps its id), and a pointer that fits none refuses the run.
  A1  member rows are conserved; A2 nothing is left on a whole-moved id; A3 every pulled course sits on an id under
      the new code; A4 every member that does not leave keeps its id; A5 no articulation sits on a split id.
"""
import copy
import json
import os
import sys
from collections import Counter
from datetime import date

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import _card_descriptions as CD  # noqa: E402  (a split card carries its own members' description, S860)
import _eths_remint as er  # noqa: E402  (apply_plan, load_docs, dump, rekey_skyview)

STAMP = "_subject_unfold_from"


def modal(values):
    c = Counter(v for v in values if v not in (None, ""))
    return sorted(c.items(), key=lambda kv: (-kv[1], str(kv[0])))[0][0] if c else None


def member_stats(mem):
    tops = Counter((m.get("top_code") or "").split(":")[0] for m in mem if m.get("top_code"))
    return {"corroboration_members": len(mem), "source_college_count": len({m.get("college") for m in mem}),
            "subject_spread": len({m.get("subject") for m in mem}),
            "top_code": modal([(m.get("top_code") or "").split(":")[0] for m in mem]),
            "top_code_mixed": len(tops) > 1, "top_code_distribution": dict(tops.most_common()),
            "typical_units": modal([m.get("units") for m in mem])}


def scope_ids(unfold):
    return ({o["id"] for o in unfold["ops"]} | {o["new_id"] for o in unfold["ops"] if o.get("new_id")}
            | {f["root"] for f in unfold["folds"]})


def overlay_rows(curations, ids):
    """The committed overlay's rows on fresh_read.sql's scope, as (course_id, field, value) triples."""
    out = set()
    for k, v in curations.items():
        if not isinstance(v, dict):
            continue
        for f, val in v.items():
            if f in ("reviewed_by", "reviewed_at"):
                continue
            if k in ids or (f in ("merge_into", "honors_of") and val in ids):
                out.add((k, f, json.dumps(val, sort_keys=True)))
    return out


def p3_fresh_read(live, curations, unfold, bot_re):
    ids = scope_ids(unfold)
    lv = {(r["course_id"], r["field"], json.dumps(r["value"], sort_keys=True)) for r in live}
    ov = overlay_rows(curations, ids)
    people = sorted({r["course_id"] for r in live if not bot_re.search(r.get("reviewer_email") or "")})
    return {"pass": lv == ov and not people, "live_rows": len(live), "overlay_rows": len(ov),
            "live_only": sorted(lv - ov)[:10], "overlay_only": sorted(ov - lv)[:10], "person_rows": people}


def reconcile_pointers(live, unfold, whole):
    """Each live pointer row's fate: dropped (the dry run's list), re-keyed (its course or target moves whole, so the
    pointer moves with its fold), or stays (both ends keep their ids). Returns (rows, unplaced)."""
    drops = {(d["course_id"], d["field"], d["value"]) for d in unfold["merge_pointers_to_drop"]}
    out, unplaced = [], []
    for r in live:
        if r["field"] not in ("merge_into", "honors_of"):
            continue
        key = (r["course_id"], r["field"], r["value"])
        if key in drops:
            fate = "dropped (the guarded delete)"
        elif r["course_id"] in whole or r["value"] in whole:
            fate = "re-keyed with its fold: %s -> %s" % (whole.get(r["course_id"], r["course_id"]),
                                                         whole.get(r["value"], r["value"]))
        elif r["course_id"] not in scope_ids(unfold) - set(whole) and r["value"] in scope_ids(unfold):
            fate = "stays: its target keeps its id and the course is not pulled"
        else:
            fate = None
            unplaced.append(key)
        out.append({"course_id": r["course_id"], "field": r["field"], "value": r["value"],
                    "reviewer_email": r.get("reviewer_email"), "fate": fate})
    return out, unplaced


def apply(subject, receipt_path, live_path, U, today=None, write=True):
    """U is kb/_subject_unfold (passed in, so this module never restates its rules). Returns the counts."""
    today = today or date.today().isoformat()
    with open(receipt_path, encoding="utf-8") as f:
        receipt = json.load(f)
    if receipt.get("_applied_at"):
        sys.exit("P0: %s is already APPLIED" % receipt_path)
    plan_path = os.path.join(os.path.dirname(receipt_path), "plan.json")
    with open(plan_path, encoding="utf-8") as f:
        committed = json.load(f)
    with open(live_path, encoding="utf-8") as f:
        live = json.load(f)

    moves = U.load_moves(subject)
    rows = U.decision_rows(subject, moves, U.local_rows(), U.existing_decisions())
    cat = U.Catalog()
    courses = U.classify(subject, rows, cat, U.held_controls(), U.cid_by_control())
    unfold = U.plan_unfold(subject, courses, cat)
    gates = {
        "P1_matches_receipt": {"pass": unfold["alias"] == receipt.get("aliases")
                               and unfold["ops"] == committed["unfold"]["ops"]
                               and unfold["merge_pointers_to_drop"] == committed["unfold"]["merge_pointers_to_drop"]},
    }
    docs = er.load_docs()
    gates["P3_fresh_read"] = p3_fresh_read(live, docs["curation"]["curations"], unfold, U.BOT_RE)
    whole = {k: v["new_id"] for k, v in unfold["alias"].items() if v.get("retired")}
    pointers, unplaced = reconcile_pointers(live, unfold, whole)
    gates["P3_pointers_reconciled"] = {"pass": not unplaced, "unplaced": unplaced}
    bad = [k for k, g in gates.items() if not g["pass"]]
    if bad:
        sys.exit("APPLY BLOCKED - " + ", ".join(bad) + ": " + json.dumps({k: gates[k] for k in bad})[:900])

    disc = cat.p2d.get(subject)
    pulled = {c["control"]: c for c in courses if c["fate"] == "unfold"}
    split_ops = [o for o in unfold["ops"] if o["op"] == "split"]
    before_rows = sum(len(v) for v in docs["memberships"]["memberships"].values())
    before_mid = {m["control_number"]: k for k, v in docs["memberships"]["memberships"].items() for m in v}
    before_single = {r.get("control_number"): k for k, r in docs["singletons"]["courses"].items()}
    split_ids = {o["id"] for o in split_ops}
    art_on_split = sum(1 for a in docs["articulations"].get("articulations", []) if a.get("course_id") in split_ids)

    # 1. the pointer drops, mirroring the guarded delete
    cur = docs["curation"]["curations"]
    for d in unfold["merge_pointers_to_drop"]:
        e = cur.get(d["course_id"]) or {}
        if e.get(d["field"]) != d["value"]:
            sys.exit("APPLY BLOCKED - the overlay no longer holds %s" % d)
        e = {k: v for k, v in e.items() if k != d["field"]}
        if any(k not in ("reviewed_by", "reviewed_at") for k in e):
            cur[d["course_id"]] = e
        else:
            cur.pop(d["course_id"])

    # 2. the whole moves, through the ETHS apply with this re-mint's stamp
    saved, er.STAMP = er.STAMP, STAMP
    try:
        docs, counts = er.apply_plan(docs, {"alias": whole, "moves": {k: {"discipline": disc} for k in whole}})
    finally:
        er.STAMP = saved
    counts = Counter(counts)

    # 3. the splits
    mem = docs["memberships"]["memberships"]
    recs = docs["courses"]["courses"]
    for o in split_ops:
        sid, nid = o["id"], o["new_id"]
        part = next(s for s in unfold["alias"][sid]["splits"] if s["new_id"] == nid)
        leave = set(part["members"])
        stay = [m for m in mem.get(sid) or [] if m["control_number"] not in leave]
        go = [m for m in mem.get(sid) or [] if m["control_number"] in leave]
        if len(go) != len(leave) or nid in mem or nid in recs:
            sys.exit("APPLY BLOCKED - split %s -> %s: %d of %d leavers found, or the new id is taken"
                     % (sid, nid, len(go), len(leave)))
        mem[sid], mem[nid] = stay, go
        parent = recs[sid]
        r = copy.deepcopy(parent)
        for k in [k for k in r if k.startswith("_")]:
            r.pop(k)
        r.update({"course_id": nid, "subject_4letter": subject, "discipline": disc,
                  "subject": modal([m.get("subject") for m in go]),
                  "discipline_provisional": modal([m.get("subject") for m in go]),
                  "common_title": modal([pulled[m["control_number"]]["title"] for m in go]) or parent.get("common_title"),
                  "common_title_source": "split part: the leavers' modal title (kb/_subject_unfold_apply.py)",
                  "description": None, "description_source": None,  # never the parent's text (S860)
                  "classified_at": None, "classified_by": "kb/_subject_unfold_apply.py (S793, %s)" % o["awaiting_remint"]["scope"],
                  "reviewed_at": None, "reviewed_by": None, "c_id": None, "ccn_id": None,
                  "_notes": "split from %s by the unfold rule (%s)" % (sid, U.RULE_ID), STAMP: sid,
                  **member_stats(go)})
        CD.carry(r, [(m.get("college") or "", str(m.get("control_number") or "").strip().upper()) for m in go])
        recs[nid] = r
        recs[sid] = {**parent, **member_stats(stay)}
        counts["split_records_added"] += 1
        counts["split_members_moved"] += len(go)

    # 4. the marker
    single = docs["singletons"]["courses"]
    for o in unfold["ops"]:
        if not o.get("awaiting_remint"):
            continue
        nid = o.get("new_id") or o["id"]
        rec_ = recs.get(nid) or single.get(nid)
        if rec_ is None:
            sys.exit("APPLY BLOCKED - no record for %s to carry the marker" % nid)
        rec_["awaiting_remint"] = o["awaiting_remint"]
        counts["awaiting_remint"] += 1

    # gates after
    after_rows = sum(len(v) for v in mem.values())
    after_mid = {m["control_number"]: k for k, v in mem.items() for m in v}
    after_single = {r.get("control_number"): k for k, r in single.items()}
    def where(cn, mids, singles):
        return mids.get(cn) or singles.get(cn)
    left = (set(whole) & (set(recs) | set(single) | set(mem) | set(docs["curation"]["curations"]))
            | {v.get("merge_into") for v in docs["curation"]["curations"].values() if isinstance(v, dict)} & set(whole))
    moved_wrong = [cn for cn in pulled if not (where(cn, after_mid, after_single) or "").startswith(subject + " ")]
    kept = [cn for cn in set(before_mid) | set(before_single) if cn not in pulled and cn
            and where(cn, before_mid, before_single) not in whole
            and where(cn, before_mid, before_single) != where(cn, after_mid, after_single)]
    post = {"A1_member_rows_conserved": {"pass": before_rows == after_rows, "before": before_rows, "after": after_rows},
            "A2_nothing_left_on_a_whole_moved_id": {"pass": not left, "left": sorted(left)[:10]},
            "A3_every_pulled_course_on_the_new_code": {"pass": not moved_wrong, "wrong": moved_wrong[:10]},
            "A4_members_that_stay_keep_their_id": {"pass": not kept, "moved": kept[:10]},
            "A5_no_articulation_on_a_split_id": {"pass": art_on_split == 0, "found": art_on_split}}
    gates.update(post)
    bad = [k for k, g in post.items() if not g["pass"]]
    for k, g in gates.items():
        print("  %s: %s" % (k, "ok" if g["pass"] else "FAIL"))
    if bad:
        sys.exit("APPLY BLOCKED - " + ", ".join(bad) + ": " + json.dumps({k: post[k] for k in bad})[:900])
    if not write:
        return dict(counts), gates, pointers, docs

    docs["courses"]["count"] = len(recs)
    docs["memberships"]["count"] = len(mem)
    docs["memberships"]["member_courses_total"] = after_rows
    # the overlay is kept in key order (kb/_apply_curation.py serializes it so); a re-keyed entry takes its new place
    docs["curation"]["curations"] = dict(sorted(docs["curation"]["curations"].items()))
    docs["curation"]["count"] = len(docs["curation"]["curations"])
    for name, f in er.FILES.items():
        er.dump(os.path.join(er.KB_DIR, f), docs[name])
    counts["skyview_tokens"] = sum(er.rekey_skyview(whole).values())
    receipt.update({"_status": "%s unfold old->new alias (receipt) - APPLIED. A whole move maps to its new id; a split "
                               "maps to itself (the part that stays) and names its part in `splits`." % subject,
                    "_applied_at": today, "_counts": dict(sorted(counts.items())),
                    "_gates": {k: g["pass"] for k, g in gates.items()},
                    "_fresh_read": os.path.relpath(live_path, U.ROOT).replace(os.sep, "/"),
                    "_pointers": pointers})
    er.dump(receipt_path, receipt)
    return dict(counts), gates, pointers, docs
