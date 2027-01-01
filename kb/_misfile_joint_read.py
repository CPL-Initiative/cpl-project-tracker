#!/usr/bin/env python3
"""The weak misfile flags with every reader's call side by side (S861).

Sam, 2026-12-21: "Can you collab with Cobix on the misaligned common subjects and give me your recommendation with
confidence score for each?" The session's read (s861_session_misfile_read.json) and COBIx's (s861_cobix_misfile_read.json,
once filed: a list of {mid_flagged, call, subject, confidence, reason}) were made apart; the S842 sweep is the third voice.
This joins them on mid_flagged and sorts each course into one group:

  ready   the session says move at READY or higher, and every other reader on file names the same subject
  split   the session or COBIx says the card holds courses from more than one subject
  look    everything else: the readers differ, the session says stay, or it is unsure

A recommendation, never a move. TOP is not read (Rule 7).

    python3 kb/_misfile_joint_read.py            # writes kb/remint_dryrun/s861_misfile_recommendations.{json,md}
    python3 kb/_misfile_joint_read.py --check    # fails if the committed files are stale
"""
import argparse
import collections
import json
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
D = os.path.join(HERE, "remint_dryrun")
SWEEP = os.path.join(D, "s850_weak_flags_review.json")
SESSION = os.path.join(D, "s861_session_misfile_read.json")
COBIX = os.path.join(D, "s861_cobix_misfile_read.json")
OUT = os.path.join(D, "s861_misfile_recommendations")
RULINGS = os.path.join(HERE, "reference", "misfile_rulings.json")
READY = 75
CALLS = {"move", "stay", "split"}


def subjects(row):
    s = row.get("subject")
    return s if isinstance(s, list) else [x.strip() for x in re.split(r";| / ", s or "") if x.strip()]


def group(me, sweep_subject, cobix):
    """ready: every read agrees and the session is sure. likely: the session and COBIx agree, but the sweep differs or the
    session is under READY. split: the session's call, read from each card's full membership (COBIx read the sweep's
    shorter member list). look: the rest, including a split only COBIx names."""
    if me["call"] == "split":
        return "split"
    others = [[sweep_subject]] + ([subjects(cobix) if cobix["call"] == "move" else []] if cobix else [])
    if me["call"] == "move" and me["confidence"] >= READY and all(o == subjects(me) for o in others):
        return "ready"
    if cobix and cobix["call"] == me["call"] and subjects(cobix) == subjects(me):
        return "likely"
    return "look"


def build(sweep, session, cobix=None):
    flags = {r["mid_flagged"]: r for r in sweep["rows"] if r["state"] == "open"}
    second = {r["mid_flagged"]: r for r in (cobix or [])}
    mine = {r["mid_flagged"] for r in session["rows"]}
    if mine != set(flags) or len(mine) != len(session["rows"]):
        sys.exit("the session's read does not match the open flags: missing %s, extra %s" % (
            sorted(set(flags) - mine)[:5], sorted(mine - set(flags))[:5]))
    rows = []
    for me in session["rows"]:
        f, c = flags[me["mid_flagged"]], second.get(me["mid_flagged"])
        for r in (me, c):
            if r and r["call"] not in CALLS:
                sys.exit("unknown call %r on %s" % (r["call"], me["mid_flagged"]))
        rows.append({"group": group(me, f["belongs_in"], c), "mid_flagged": me["mid_flagged"],
                     "mid_today": f["mid_today"], "title": f["title"], "filed_under": f["filed_under_today"],
                     "members": f["members"], "call": me["call"], "subject": subjects(me),
                     "confidence": me["confidence"], "reason": me["reason"],
                     "sweep": {"subject": f["belongs_in"], "confidence": f["confidence"]},
                     "cobix": c and {k: c.get(k) for k in ("call", "subject", "confidence", "reason")}})
    order = {"look": 0, "split": 1, "likely": 2, "ready": 3}
    rows.sort(key=lambda r: (order[r["group"]], r["filed_under"], "; ".join(r["subject"]), r["mid_today"]))
    n = collections.Counter(r["group"] for r in rows)
    return {"_about": "Built by kb/_misfile_joint_read.py. Recommendations only: nothing moves until Sam decides.",
            "cobix_on_file": len(second), "cobix_unmatched": sorted(set(second) - set(flags)),
            "counts": {k: n[k] for k in ("ready", "likely", "split", "look")}, "ready_at": READY, "rows": rows}


def markdown(doc):
    c = doc["counts"]
    L = ["# Misfiled common courses: the recommendations (S861)", "",
         "%d ready to move, %d likely, %d to split, %d to look at. COBIx's read: %s. Nothing moves until Sam decides." % (
             c["ready"], c["likely"], c["split"], c["look"],
             "%d rows on file" % doc["cobix_on_file"] if doc["cobix_on_file"] else "not on file yet")]
    for g, head in (("look", "To look at"), ("split", "To split"), ("likely", "Likely: the session and COBIx agree"), ("ready", "Ready to move")):
        L += ["", "## %s (%d)" % (head, c[g]), "",
              "| M-ID | Course | Filed under | Call | Subject | Confidence | Sweep | COBIx | Why |",
              "|---|---|---|---|---|---|---|---|---|"]
        for r in doc["rows"]:
            if r["group"] != g:
                continue
            x = r["cobix"]
            L.append("| " + " | ".join(str(v).replace("|", "/") for v in (
                r["mid_today"], r["title"], r["filed_under"], r["call"], "; ".join(r["subject"]), r["confidence"],
                "%s (%d)" % (r["sweep"]["subject"], r["sweep"]["confidence"]),
                "%s %s (%s)" % (x["call"], "; ".join(subjects(x)), x["confidence"]) if x else "",
                r["reason"])) + " |")
    return "\n".join(L) + "\n"


def load(p):
    with open(p, encoding="utf-8") as fh:
        return json.load(fh)


def held_rows_that_moved(doc, courses, ruled=()):
    """The rows still waiting on Sam whose card no longer stands at the id and subject he will read. A card in `ruled` waits no longer: he
    has since ruled where it goes (kb/reference/misfile_rulings.json)."""
    return [r["mid_today"] for r in doc["rows"] if r["group"] != "ready" and r["mid_today"] not in ruled and
            (courses.get(r["mid_today"]) or {}).get("discipline") != r["filed_under"]]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--check", action="store_true")
    a = ap.parse_args()
    cobix = load(COBIX) if os.path.exists(COBIX) else None
    if isinstance(cobix, dict):
        cobix = cobix["rows"]
    if load(OUT + ".json").get("ruled"):
        # Sam ruled the ready group on 2026-12-22 and its 235 cards moved (kb/_misfile_ready_apply.py), so the flags are
        # no longer all open: this file is the record of what he ruled on. The 130 he held must still read true.
        import _eths_remint as er
        docs = er.load_docs()
        moved = held_rows_that_moved(load(OUT + ".json"), {**docs["courses"]["courses"], **docs["singletons"]["courses"]},
                                     {r["mid"] for r in load(RULINGS)["rulings"] if r["ruling"] == "move"})
        if moved:
            sys.exit("held rows whose card moved since: %s" % moved[:10])
        print("the recommendations are Sam's ruled record; the held rows still stand")
        return
    doc = build(load(SWEEP), load(SESSION), cobix)
    texts = {OUT + ".json": json.dumps(doc, indent=1, ensure_ascii=False) + "\n", OUT + ".md": markdown(doc)}
    if a.check:
        stale = [p for p, t in texts.items() if not os.path.exists(p) or open(p, encoding="utf-8").read() != t]
        if stale:
            sys.exit("stale: %s (run python3 kb/_misfile_joint_read.py)" % ", ".join(map(os.path.basename, stale)))
        print("the recommendations are current")
        return
    for p, t in texts.items():
        with open(p, "w", encoding="utf-8") as fh:
            fh.write(t)
    print(doc["counts"], "COBIx rows:", doc["cobix_on_file"], "unmatched:", doc["cobix_unmatched"])


if __name__ == "__main__":
    main()
