#!/usr/bin/env python3
"""Dry run: can a second signal re-check the seed discipline on the Common Course Reference's capped cards? (S612)

Sam's Commons ruling 4 (2026-11-08, #2921) makes the Common Course Reference the next dataset, one high-impact
discipline or seed family at a time. Its largest person item is the auditor's `seed_untouched_discipline` tag
(kb/_row_audit.py): a minted common course whose discipline carries no `discipline_source`, the original Phase B
seed that no pass ever re-checked, capped at 0.79. No procedure exists for it (`carry: no_procedure`).

This run measures each available second signal on those cards. Two were checked and set aside, so the run reports
TOP alone:

  the subject map (kb/discipline_inference.json)  fills blanks; it covers few of these cards, and the seed was
                                                  itself a subject-code heuristic, so its agreement is not a second
                                                  signal;
  the CSR's local_subject_variants                are tallied FROM the cards' own disciplines, so checking a card
                                                  against them confirms the seed with itself;
  TOP (kb/top_discipline_map.json)                faculty-entered in COCI, independent of the subject code, and a
                                                  last-in-line CORROBORATOR under the standing TOP rule: usable when
                                                  a second signal (here the seed) agrees, never alone.

Per card, its members' TOP codes vote through the TOP map (catch-all codes are not in the map, so they cast no vote):

  top_agrees    the plurality vote names the card's discipline;
  top_differs   the plurality names another discipline (a curator's card: the two signals disagree);
  no_top        no member's TOP code maps.

The course description (Sam, Open Asks Sheet 173 note, 2026-11-08: "Can't we use course description and slos and
objectives to confirm rather than top or alongside top") is the second signal: kb/_ccr_desc_signal.py learns each
discipline's vocabulary from trusted records and is scored held out before it judges a card. `combine()` gives the
verdict from both. SLOs reach thirteen colleges so far and join when the nightly read covers more.

Curated cards are left out (reviewed_at, a curation-overlay discipline or merge_into). Course CIP, the exit from TOP
(fall 2026), is not filled yet. Read-only: nothing in the catalog changes, and lifting a card's score is Sam's call.

Writes kb/ccr_seed_recheck_dryrun/{plan.json, report.md, verdicts.json} (`--verdicts`: verdicts.json alone); `--discipline NAME` adds that discipline's worklist.

`--doubt` also writes kb/ccr_doubt.json, the Courses List's *Discipline in doubt* job (Sam, 2026-11-09: "make a built
in way for me to rule on them so our procedures can be adjusted to handle similar edge cases"): the active discipline's
cards (kb/ccr_procedures.json `active_discipline`, or `--discipline`) where the description points elsewhere (the
`for_a_curator` verdict) or TOP alone does. A card a person has ruled on is curated, so the next run leaves it out
of `cards` and names it under `settled`, with how a save, a merge or a review settled it (nothing drops silently).
A card the last file listed stays, marked `carried`, until a person rules on it or curates it: a shift in the
description model never takes a card off a person's list (S766).
"""
import argparse
import datetime
import json
import os
import sys
from collections import Counter, defaultdict

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "ccr_seed_recheck_dryrun")
BATCH = 6     # a first sitting: six cards at most (Commons ruling 2)


def load(name):
    with open(os.path.join(HERE, name), encoding="utf-8") as f:
        return json.load(f)


def top_code(member):
    return str(member.get("top_code") or "").split(":")[0].strip()


# Machine decisions stored on the minted card (issue 3454): never a person's, and a person always overrides them,
# but a decided card is not asked about again.
MACHINE_DECIDED = ("confidence_v1", "past_rulings_v1", "music_split_v1")


def curated(cid, rec, cur):
    """A card the reseed leaves out: a person reviewed it, the overlay holds its discipline, a merge, a merged card's
    validation or a ruling (issue 3447: Sam ruled KINE M1847 twice because rulings were ignored), or the machine
    decided it (`confidence_v1`, `past_rulings_v1`, `music_split_v1`)."""
    c = cur.get(cid) or {}
    return bool(rec.get("reviewed_at") or c.get("discipline") or c.get("merge_into") or c.get("validated_at")
                or c.get("ruling") or rec.get("discipline_source") in MACHINE_DECIDED)


def classify(courses, memberships, topmap, cur, model=None, desc=None):
    """{discipline: {kind: [row, ...]}} over the seed-untouched, uncurated cards. With a description `model`
    (kb/_ccr_desc_signal.py), each row also carries `desc` (the best fits) and `desc_kind`."""
    out = defaultdict(lambda: defaultdict(list))
    for cid, rec in courses.items():
        if cid.startswith("_") or not isinstance(rec, dict):
            continue
        disc = rec.get("discipline")
        if not disc or rec.get("discipline_source") or curated(cid, rec, cur):
            continue
        members = memberships.get(cid) or []
        votes = Counter(topmap[t] for t in (top_code(m) for m in members) if t in topmap)
        row = {"id": cid, "title": rec.get("common_title"), "members": len(members),
               "colleges": len({m.get("college") for m in members}), "votes": dict(votes.most_common(3))}
        if model is not None:
            import _ccr_desc_signal as S
            toks = S.tokens(S.record_text(cid, rec, memberships, desc or {}))
            r = model.rank(toks) if len(toks) >= 5 else []
            row["desc"] = r
            row["desc_kind"] = ("no_desc" if not r else
                                ("desc_agrees" if r[0][0] == disc else "desc_differs") + "_" + S.margin_band(r))
        if not votes:
            kind = "no_top"
        else:
            best = votes.most_common()
            tied = [d for d, n in best if n == best[0][1]]
            kind = "top_agrees" if tied == [disc] else "top_differs"
        out[disc][kind].append(row)
    return out


def combine(top_kind, desc_kind):
    """The card's verdict from both signals. Confirmed: the description fits the seed with a clear margin and TOP
    does not name another discipline. For a curator: both name another discipline, or a clear description does and
    TOP does not side with the seed."""
    if desc_kind == "desc_agrees_clear" and top_kind != "top_differs":
        return "confirmed_by_description" + ("_and_top" if top_kind == "top_agrees" else "")
    # TOP agreeing with the seed outvotes a description that differs (Swimming read as Environmental Technologies on
    # "water"): two signals against one stay unsettled rather than reach a person.
    if (desc_kind == "desc_differs_clear" and top_kind != "top_agrees") or \
            (desc_kind.startswith("desc_differs") and top_kind == "top_differs"):
        return "for_a_curator"
    return "unsettled"


LOW_SOURCES = ("title_keyword", "description", "top_code", "top_division", "pile_mint")


def verdicts(courses, memberships, topmap, cur, model, desc):
    """Every uncurated card the check can judge, with its verdict: the seed cards and the cards a machine stamped with
    a heuristic source. kb/_row_audit.py reads the confirmed ones as ai-checked. No card is left out of the file."""
    import _ccr_desc_signal as S
    out = {}
    for cid, rec in courses.items():
        if cid.startswith("_") or not isinstance(rec, dict) or not rec.get("discipline"):
            continue
        c = cur.get(cid) or {}
        src = rec.get("discipline_source")
        if c.get("discipline") or c.get("merge_into") or (src and src not in LOW_SOURCES):
            continue
        disc = rec["discipline"]
        members = memberships.get(cid) or []
        votes = Counter(topmap[t] for t in (top_code(m) for m in members) if t in topmap)
        if not votes:
            tk = "no_top"
        else:
            best = votes.most_common()
            tk = "top_agrees" if [d for d, n in best if n == best[0][1]] == [disc] else "top_differs"
        toks = S.tokens(S.record_text(cid, rec, memberships, desc or {}))
        r = model.rank(toks) if len(toks) >= 5 else []
        dk = "no_desc" if not r else ("desc_agrees" if r[0][0] == disc else "desc_differs") + "_" + S.margin_band(r)
        out[cid] = {"discipline": disc, "source": src, "top": tk, "desc": dk, "verdict": combine(tk, dk)}
    return out


VERDICTS = "verdicts.json"


def write_verdicts(courses, memberships, topmap, cur, model, desc):
    """kb/ccr_seed_recheck_dryrun/verdicts.json: the per-card receipt kb/_row_audit.py reads (ruling, Dec 15, 2026:
    scores reflect the curation already done). It carries no time stamp, so an unmoved tree rewrites it byte for byte.
    The daily build keeps and commits it; only plan.json and report.md are put back there."""
    ver = verdicts(courses, memberships, topmap, cur, model, desc)
    os.makedirs(OUT, exist_ok=True)
    with open(os.path.join(OUT, VERDICTS), "w", encoding="utf-8") as f:
        json.dump({"_about": "Per-card seed_recheck verdicts (kb/_ccr_seed_recheck_dryrun.py). A confirmed verdict is a "
                             "machine check under the seed_recheck procedure, never a person's ruling.",
                   "counts": dict(Counter(v["verdict"] for v in ver.values())), "cards": ver}, f, indent=0, sort_keys=True)
        f.write("\n")
    return ver


def doubt_cards(discipline, rows):
    """The cards a person rules on, most colleges first: the description points elsewhere (for_a_curator), or TOP
    alone does while the description does not settle the card (Sam's TOP ruling of 2026-11-04 keeps TOP last in line,
    so these read as TOP's word only)."""
    cards = []
    for kind in ("top_agrees", "top_differs", "no_top"):
        for r in rows.get(kind, []):
            verdict = combine(kind, r.get("desc_kind", "no_desc"))
            why = []
            if verdict == "for_a_curator" and str(r.get("desc_kind", "")).startswith("desc_differs"):
                why.append("description")
            if kind == "top_differs":
                why.append("top")
            if verdict != "for_a_curator" and kind != "top_differs":
                continue
            cards.append({"id": r["id"], "title": r.get("title"), "discipline": discipline, "colleges": r.get("colleges"),
                          "members": r.get("members"), "verdict": verdict, "why": why,
                          "desc": [[d, round(float(x), 4)] for d, x in (r.get("desc") or [])[:3]],
                          "desc_kind": r.get("desc_kind"), "votes": dict(sorted((r.get("votes") or {}).items()))})
    cards.sort(key=lambda c: (0 if "description" in c["why"] else 1, -(c["colleges"] or 0), c["id"]))
    return cards


def settled_how(cid, rec, c):
    """How a person's save, a merge or a review settled a card, in data the page turns into words (no reviewer named)."""
    c = c or {}
    at = str(c.get("reviewed_at") or rec.get("reviewed_at") or "")[:10] or None
    if c.get("merge_into"):
        return {"merged_into": c["merge_into"], "at": at}
    d = c.get("discipline")
    if d and d != rec.get("discipline"):
        return {"moved_to": d, "at": at}
    return {"kept": rec.get("discipline"), "at": at}


def settled_cards(discipline, courses, memberships, topmap, cur, model=None, desc=None):
    """Nothing drops silently (Sam's Commons review, 2026-12-02, #3447: KINE M1142 and M1656 appeared nowhere): the
    active discipline's seed cards whose signals point elsewhere as a doubt card's do, but which a save, a merge or a
    review has settled, so the doubt list leaves them out. The page names each and how it was settled."""
    sub = {k: v for k, v in courses.items()
           if isinstance(v, dict) and not k.startswith("_") and v.get("discipline") == discipline
           and not v.get("discipline_source") and curated(k, v, cur)}
    rows = classify(sub, memberships, topmap, {}, model, desc).get(discipline) or {}
    out = []
    for c in doubt_cards(discipline, rows):
        out.append(dict({"id": c["id"], "title": c.get("title"), "why": c["why"]},
                        **settled_how(c["id"], courses[c["id"]], cur.get(c["id"]))))
    out.sort(key=lambda x: x["id"])
    return out


def with_confirms(cur, confirms, courses):
    """The people's saves, with each card an all-cards confirm answered (kb/coci_curation.json `_bulk_confirms`) read as a save of the
    common subject it carries. Every Kinesiology card was confirmed on 2026-12-27, KINE M9029 among them, and the doubt list still asked
    about it on 2026-12-31. A confirm of a subject the card no longer carries answers another question, so it adds nothing."""
    out = dict(cur or {})
    for cid, b in (confirms or {}).items():
        own, d = out.get(cid) or {}, (courses.get(cid) or {}).get("discipline")
        if d and b.get("discipline") == d and not (own.get("discipline") or own.get("merge_into")):
            out[cid] = dict(own, discipline=d, reviewed_at=b.get("at"))
    return out


def write_doubt(discipline, rows, generated_at=None, cur=None, settled=None, prev=None, requests=None, courses=None):
    # Second guard (issue 3447): a card with a ruling or a save never returns to the doubt list, whatever classify() did.
    curd = {cid for cid, c in (cur or {}).items() if isinstance(c, dict) and (c.get("discipline") or c.get("merge_into"))}
    ruled = curd | {cid for cid, c in (cur or {}).items() if isinstance(c, dict) and c.get("ruling")}
    cards = [c for c in doubt_cards(discipline, rows) if c["id"] not in ruled]
    # A card leaves the doubt list only when a person rules on it or curates it (S766, 2026-12-02): four new rulings
    # retrained the description model and seven untouched Kinesiology cards dropped off with no ruling and no word.
    # A card the last file listed that is neither curated nor ruled now is carried, marked, with its old signals.
    for c in (prev or {}).get("cards") or []:
        named = {x["id"] for x in cards} | {x["id"] for x in (settled or [])}
        if prev.get("discipline") != discipline or not c.get("id") or c["id"] in named:
            continue
        if c["id"] not in ruled:
            cards.append(dict(c, carried=True))
        else:
            # A prior card a person ruled on or curated since leaves the list by name (COBIx on #4098): the model may no
            # longer flag it, so settled_cards() alone would drop it from both lists.
            cc = (cur or {}).get(c["id"]) or {}
            how = settled_how(c["id"], {"discipline": discipline}, cc)
            if not how.get("at") and isinstance(cc.get("ruling"), dict):
                how["at"] = str(cc["ruling"].get("at") or "")[:10] or None
            settled = list(settled or []) + [dict({"id": c["id"], "title": c.get("title"), "why": c.get("why")}, **how)]
    cards.sort(key=lambda c: (0 if "description" in c["why"] else 1, -(c.get("colleges") or 0), c["id"]))
    # A card the second guard drops is settled too: its ruling names how.
    known = {s["id"] for s in (settled or [])}
    settled = list(settled or []) + [dict({"id": c["id"], "title": c.get("title"), "why": c["why"]},
                                          **settled_how(c["id"], {"discipline": discipline}, (cur or {}).get(c["id"])))
                                     for c in doubt_cards(discipline, rows) if c["id"] in ruled and c["id"] not in known]
    # A ruling in kb/ccr_procedures.json requests whose save has landed is settled by name too (S769, 2026-12-03): Sam
    # kept KINE M1553 on 2026-11-28 and the save is live, but the model no longer flags the card, so neither list named it.
    known = {s["id"] for s in settled}
    for r in requests or []:
        mid = r.get("mid") if isinstance(r, dict) else None
        cc = (cur or {}).get(mid) or {}
        seed = ((courses or {}).get(mid) or {}) if mid else {}
        if not mid or mid in known or seed.get("discipline") != discipline or not (cc.get("discipline") or cc.get("merge_into")):
            continue
        how = settled_how(mid, {"discipline": discipline}, cc)
        if not how.get("at"):
            how["at"] = str(r.get("ruled_on") or "")[:10] or None
        settled.append(dict({"id": mid, "title": seed.get("common_title"), "why": []}, **how))
        known.add(mid)
    settled.sort(key=lambda x: x["id"])
    doc = {"_about": "The Courses List's Discipline in doubt job (#coci-lookup/list/doubt), written by "
                     "kb/_ccr_seed_recheck_dryrun.py --doubt. Each card's description points to another discipline, or "
                     "TOP alone does. A person rules on each in the List's side panel and says why; a reason marked for "
                     "similar cards is a proposed procedure (kb/ccr_procedures.json). Read-only: the ruling is the write.",
           # The page's "as of" line reads this (COBIx on the Kinesiology doubt page, 2026-12-02): the file's own build
           # time, in UTC, never the dashboard header's stamp.
           "generated_at": generated_at or datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
           "schema": 1, "discipline": discipline, "cards": cards, "settled": settled,
           "counts": {"description": sum(1 for c in cards if "description" in c["why"]),
                      "carried": sum(1 for c in cards if c.get("carried")),
                      "top_only": sum(1 for c in cards if c["why"] == ["top"]), "settled": len(settled)}}
    with open(os.path.join(HERE, "ccr_doubt.json"), "w", encoding="utf-8") as f:
        json.dump(doc, f, indent=1, sort_keys=True, ensure_ascii=False)
        f.write("\n")
    return doc


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--discipline", help="also write this discipline's worklist")
    ap.add_argument("--doubt", action="store_true", help="also write kb/ccr_doubt.json for the active discipline")
    ap.add_argument("--verdicts", action="store_true",
                    help="write kb/ccr_seed_recheck_dryrun/verdicts.json alone: no plan, report or doubt list")
    ap.add_argument("--no-fill-members", action="store_true",
                    help="read only kb/coci_minted_memberships.json (the reading before the membership fix)")
    args = ap.parse_args()
    if args.doubt and not args.discipline:
        args.discipline = load("ccr_procedures.json").get("active_discipline")
    sys.path.insert(0, HERE)
    from _alias_canon import alternate_to_canonical, resolve_target
    rev = alternate_to_canonical()
    topmap = {c: resolve_target(d, rev, "top_discipline_map[%s]" % c)
              for c, d in load("top_discipline_map.json")["map"].items()}
    courses = load("coci_minted_courses.json")["courses"]
    mem = load("coci_minted_memberships.json")
    mem = mem.get("memberships", mem)
    import _ccr_desc_signal as S
    if not args.no_fill_members:
        # The membership fix (issue 3454): cards with no minted membership read their courses from the List's file.
        mem, _filled = S.fill_memberships(mem, only={k for k in courses if not k.startswith("_")})
    saves = load("coci_curation.json")
    cur = saves.get("curations", {})
    import _ccr_desc_signal as S
    desc = S.load_descriptions()
    singles = load("coci_minted_singletons.json")["courses"]
    train = S.trusted(courses, singles, cur, mem, desc)
    evaluation = S.evaluate(train)
    model = S.Model([(d, t) for _c, d, t, _b in train])
    if args.verdicts:
        ver = write_verdicts(courses, mem, topmap, cur, model, desc)
        print("seed re-check verdicts:", dict(Counter(v["verdict"] for v in ver.values())))
        return 0
    out = classify(courses, mem, topmap, cur, model, desc)
    kinds = ("top_agrees", "top_differs", "no_top")
    by = {d: {k: len(v.get(k, [])) for k in kinds} for d, v in out.items()}
    tot = {k: sum(r[k] for r in by.values()) for k in kinds}
    order = sorted(by, key=lambda d: -sum(by[d].values()))
    os.makedirs(OUT, exist_ok=True)
    both = Counter()
    by_both = defaultdict(Counter)
    for d, v in out.items():
        for k in kinds:
            for r in v.get(k, []):
                key = combine(k, r.get("desc_kind", "no_desc"))
                both[key] += 1
                by_both[d][key] += 1
    plan = {"schema": 2, "counts": tot, "cards": sum(tot.values()), "by_discipline": {d: by[d] for d in order},
            "signals": dict(both), "signals_by_discipline": {d: dict(by_both[d]) for d in order},
            "description_model": {"trained_on": len(train), "held_out": evaluation}}
    if args.discipline:
        rows = out.get(args.discipline) or {}
        plan["worklist"] = {"discipline": args.discipline,
                            "batch": sorted([r for k in kinds for r in rows.get(k, [])
                                             if combine(k, r.get("desc_kind", "no_desc")) == "for_a_curator"],
                                            key=lambda r: (-r["colleges"], r["id"]))[:BATCH],
                            **{k: sorted(rows.get(k, []), key=lambda r: r["id"]) for k in kinds}}
    with open(os.path.join(OUT, "plan.json"), "w", encoding="utf-8") as f:
        json.dump(plan, f, indent=1, sort_keys=True)
        f.write("\n")
    write_verdicts(courses, mem, topmap, cur, model, desc)
    lines = ["# The Common Course Reference's seed disciplines, re-checked against TOP (dry run)", "",
             "Generated by `kb/_ccr_seed_recheck_dryrun.py`. Read-only. TOP corroborates only: a card it agrees with "
             "has two signals; a card it differs on is a curator's.", "",
             "Uncurated seed cards: %d. TOP agrees on %d, differs on %d, casts no vote on %d." % (
                 plan["cards"], tot["top_agrees"], tot["top_differs"], tot["no_top"]), "",
             "| Discipline | Cards | TOP agrees | TOP differs | No TOP vote |", "|---|---:|---:|---:|---:|"]
    for d in order:
        r = by[d]
        lines.append("| %s | %d | %d | %d | %d |" % (d, sum(r.values()), r["top_agrees"], r["top_differs"], r["no_top"]))
    ev = evaluation
    lines += ["", "## The description signal (Sam, Sheet 173 note, 2026-11-08)", "",
              "Learned from %d records a curator or the subject map placed; seed cards are never training data. Held out, "
              "it names the trusted discipline %.0f%% of the time, %.0f%% when its margin is clear (%d of %d), %.0f%% on "
              "curator-labelled records alone." % (len(train), 100 * ev["all"]["rate"], 100 * ev["band:clear"]["rate"],
                                                   ev["band:clear"]["right"], ev["band:clear"]["n"], 100 * ev["curator"]["rate"]), "",
              "| Verdict | Cards |", "|---|---:|"]
    for k in ("confirmed_by_description_and_top", "confirmed_by_description", "for_a_curator", "unsettled"):
        lines.append("| %s | %d |" % (k.replace("_", " "), both.get(k, 0)))
    if args.discipline:
        bd = by_both.get(args.discipline, {})
        lines += ["", "%s: %s." % (args.discipline, ", ".join("%s %d" % (k.replace("_", " "), bd.get(k, 0)) for k in (
            "confirmed_by_description_and_top", "confirmed_by_description", "for_a_curator", "unsettled")))]
    if args.discipline:
        w = plan["worklist"]
        lines += ["", "## %s: the first batch for a curator (most colleges first)" % args.discipline, "",
                  "| Card | Title | Colleges | Description fits | TOP votes |", "|---|---|---:|---|---|"]
        for r in w["batch"]:
            lines.append("| %s | %s | %d | %s | %s |" % (r["id"], r["title"], r["colleges"],
                                                       ", ".join("%s %.2f" % tuple(x) for x in (r.get("desc") or [])[:2]),
                                                       ", ".join("%s %d" % kv for kv in r["votes"].items())))
    with open(os.path.join(OUT, "report.md"), "w", encoding="utf-8") as f:
        f.write("\n".join(lines) + "\n")
    if args.doubt:
        try:
            prev = load("ccr_doubt.json")
        except (OSError, ValueError):
            prev = None
        write_doubt(args.discipline, out.get(args.discipline) or {}, plan.get("_generated_at"),
                    with_confirms(cur, saves.get("_bulk_confirms"), courses),
                    settled_cards(args.discipline, courses, mem, topmap, cur, model, desc), prev,
                    load("ccr_procedures.json").get("requests") or [], courses)
    print("seed re-check dry run:", tot)
    return 0


if __name__ == "__main__":
    sys.exit(main())
