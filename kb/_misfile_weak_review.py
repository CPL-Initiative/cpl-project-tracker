#!/usr/bin/env python3
"""The weaker misfile flags as a review list (re-mint step 7, S850).

The S842 sweep read every corroborated common course against the subject it is filed under and flagged 538. The 172
at 85 or higher went through the re-mint (steps 1 to 6). The 366 below 85 are review items, never moves: this builds
the list a person works, from the sweep file and today's identity files.

Each flag's M-ID resolves through kb/alias_chain.py (ruling 8) before it is read, so a card a later re-mint moved shows
under its id today. A flag whose card now reads the subject the sweep named is marked settled and kept on the list, so
nothing drops silently. TOP is not read (Rule 7).

    python3 kb/_misfile_weak_review.py            # writes kb/remint_dryrun/s850_weak_flags_review.{json,md}
    python3 kb/_misfile_weak_review.py --check    # fails if the committed files are stale
"""
import argparse
import collections
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)

import _eths_remint as er  # noqa: E402
import alias_chain as ac  # noqa: E402

SWEEP = os.path.join(HERE, "remint_dryrun", "s842_misfile_sweep.json")
OUT_JSON = os.path.join(HERE, "remint_dryrun", "s850_weak_flags_review.json")
OUT_MD = os.path.join(HERE, "remint_dryrun", "s850_weak_flags_review.md")
STRONG = 85
# The sweep read the ids of 2026-12-19, so only the re-mints since then say where a flagged card stands today. The whole
# chain would send an id through a June map that gave the same slot to another card (S862: AGRI M1027, Beer and Brewing,
# read as AGRI M1029, Agriculture Systems), and an id that is live today may be a slot another card has moved into.
FIRST_MAP_AFTER_SWEEP = "kb/misfile_remint_out/2026-12-19/apply/alias_map.json"


def build(sweep=None, docs=None, maps=None):
    sweep = sweep or json.load(open(SWEEP, encoding="utf-8"))
    docs = docs or er.load_docs()
    maps = maps if maps is not None else ac.load_maps(
        ac.ALIAS_MAPS[ac.ALIAS_MAPS.index(FIRST_MAP_AFTER_SWEEP):])
    courses, singles = docs["courses"]["courses"], docs["singletons"]["courses"]
    members = docs["memberships"]["memberships"] if "memberships" in docs["memberships"] else docs["memberships"]
    rows, skipped = [], collections.Counter()
    for f in sweep["flags"]:
        if f["confidence"] >= STRONG:
            skipped["strong (the re-mint took these)"] += 1
            continue
        mid = f["mid"]
        cur = ac.resolve_id(mid, maps)
        rec = courses.get(cur) or singles.get(cur)
        if rec is None:
            state, disc, title, n = "gone", None, f.get("title"), 0
        else:
            disc = rec.get("discipline")
            title = rec.get("common_title") or f.get("title")
            n = len(members.get(cur) or [])
            state = "settled" if disc == f["belongs_in"] else "open"
        rows.append({"mid_flagged": mid, "mid_today": cur if rec is not None else None, "title": title,
                     "filed_under_today": disc, "filed_under_flagged": f["filed_under"], "belongs_in": f["belongs_in"],
                     "confidence": f["confidence"], "college_code": f.get("college_code"),
                     "code_shared": f.get("code_shared"), "members": n, "why": f.get("why"), "state": state})
    rows.sort(key=lambda r: (r["state"] != "open", -r["confidence"], r["filed_under_flagged"], r["mid_flagged"]))
    by_state = collections.Counter(r["state"] for r in rows)
    pairs = collections.Counter((r["filed_under_flagged"], r["belongs_in"]) for r in rows if r["state"] == "open")
    return {"_about": "The S842 sweep's flags under %d as a review list: a flag is a review item, never a move. Built by "
                      "kb/_misfile_weak_review.py from kb/remint_dryrun/s842_misfile_sweep.json and today's identity "
                      "files; each M-ID resolved through kb/alias_chain.py." % STRONG,
            "counts": {"flags": len(sweep["flags"]), "weak": len(rows), **{k: by_state[k] for k in ("open", "settled", "gone")}},
            "skipped": dict(skipped),
            "top_pairs": [{"filed_under": a, "belongs_in": b, "flags": n} for (a, b), n in pairs.most_common(25)],
            "rows": rows}


def markdown(doc):
    c = doc["counts"]
    L = ["# The weaker misfile flags, as a review list (S850)", "",
         "The 2026-12-19 sweep read every corroborated common course against the subject it is filed under and flagged "
         "%d. The re-mint took the %d at 85 or higher. These %d sit below 85: each is a question for a person, and none "
         "moves a course." % (c["flags"], c["flags"] - c["weak"], c["weak"]), "",
         "Open: %d. Settled, the card already reads the subject the sweep named: %d. Gone, the card no longer exists: %d. "
         "Each M-ID is shown as it stands today." % (c["open"], c["settled"], c["gone"]), "",
         "## The most common pairs (open flags)", "",
         "| Filed under | The sweep reads | Flags |", "|---|---|---|"]
    L += ["| %s | %s | %d |" % (p["filed_under"], p["belongs_in"], p["flags"]) for p in doc["top_pairs"]]
    for state, head in (("open", "Open"), ("settled", "Settled"), ("gone", "Gone")):
        rs = [r for r in doc["rows"] if r["state"] == state]
        if not rs:
            continue
        L += ["", "## %s (%d)" % (head, len(rs)), "",
              "| M-ID today | Course | Filed under | The sweep reads | Confidence | College code | Why |",
              "|---|---|---|---|---|---|---|"]
        for r in rs:
            L.append("| %s | %s | %s | %s | %d | %s | %s |" % (
                r["mid_today"] or r["mid_flagged"] + " (gone)", (r["title"] or "").replace("|", "/"),
                r["filed_under_today"] or r["filed_under_flagged"], r["belongs_in"], r["confidence"],
                r["college_code"] or "", (r["why"] or "").replace("|", "/")))
    return "\n".join(L) + "\n"


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--check", action="store_true")
    a = ap.parse_args()
    doc = build()
    j = json.dumps(doc, indent=1, ensure_ascii=False) + "\n"
    md = markdown(doc)
    if a.check:
        stale = [p for p, t in ((OUT_JSON, j), (OUT_MD, md))
                 if not os.path.exists(p) or open(p, encoding="utf-8").read() != t]
        if stale:
            sys.exit("stale: %s (run python3 kb/_misfile_weak_review.py)" % ", ".join(os.path.relpath(p, ROOT) for p in stale))
        print("the review list is current")
        return
    open(OUT_JSON, "w", encoding="utf-8").write(j)
    open(OUT_MD, "w", encoding="utf-8").write(md)
    print("wrote %s and %s: %s" % (os.path.relpath(OUT_JSON, ROOT), os.path.relpath(OUT_MD, ROOT), doc["counts"]))
    print("skipped:", doc["skipped"])


if __name__ == "__main__":
    main()
