#!/usr/bin/env python3
"""The misfiled-subject re-mint, S842: a DRY RUN of the renumbering Sam asked for on 2026-12-19 (Rule 7).

THE ASK (Sam, 2026-12-19, typed in session S842): after the sweep found common courses filed under the wrong subject
("wow! something went wrong in our remint procedures!"), he chose "Build the fix and the renumbering plan" for the
strong flags. This file is the plan. It moves nothing.

THE CAUSE. The May 20 first mint keyed each M-ID by its members' modal local subject code ("M-ID DA 104"). The June 12
canonical-SUBJ4 fold then read that code as a discipline by what the code means at MOST colleges, with no college and
no title check. DA is Dental Assisting at most colleges and Dance at one, so that college's Advanced Tap Dance became
DENT M1009. The sweep (kb/remint_dryrun/s842_misfile_sweep.json) read every corroborated M-ID's title and description
against its subject and flagged 538; this plan takes the 172 at confidence 85 or higher.

WHAT THIS WRITES (nothing else; no identity file, no seed, no Supabase row):
  kb/remint_dryrun/s842_misfile_report.md   every planned move, the held ones and why, the checks
  kb/remint_dryrun/s842_misfile_plan.json   per M-ID: before and after code and discipline, status, would-be id

A MOVE re-keys the M-ID under its new discipline's common code, keeping the number where the new key is free and
gap-filling where it is not (the authority recode's Allocator; every id ever minted, an id SkyView still draws and a
reserved id all count as taken). The record's discipline changes with it.

HELD, never moved, and listed:
  held_person   a person's kb_curation row on the id, or a person's pointer at it (person-settled wins)
  held_no_code  the target discipline has no four-letter common code, or is an umbrella with split codes
  held_honors   an Honors id, which moves with its base
  held_gone     the id is no longer live (a later re-mint moved it; resolve and re-sweep)
  held_same     the sweep's target is the discipline the row already carries
  held_mixed    the member check (S843) read the members course by course and found two or more disciplines: a
                whole move would misfile some of them, so the M-ID waits for a split
  held_wrong_target  the member check found the members fit neither the current subject nor the sweep's target
  held_unchecked     a strong flag with no member-check verdict (a new flag waits for its read)

THE MEMBER CHECK (Sam, S843, 2026-12-19: "Build with the check"). The sweep judged each M-ID by its title and
description. kb/remint_dryrun/s843_member_check.json records a read of every member course (code, title, TOP) of every
planned move; only a move whose verdict is `agree` stays planned. A held move keeps its id, so its slot stays taken and
the allocator never hands it to another move.

The flag is a model reader's judgment. The course's own TOP code is shown beside each move as a corroborator only
(Rule 7: TOP never decides); a move whose TOP disagrees with the target is marked so a reviewer looks twice.

Run (from the repo root):
  python3 kb/_misfile_remint_dryrun.py            # writes the two files
  python3 kb/_misfile_remint_dryrun.py --check    # the committed plan matches a fresh run
"""
import argparse
import json
import os
import sys
from collections import Counter, defaultdict

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)
import _authority_recode_dryrun as rec  # noqa: E402  (Allocator, parse_id, kept_number, load_id_reservations)
import _eths_remint as er  # noqa: E402  (load_docs, ever_minted_ids, skyview_ids, dump)
from _flags import is_person  # noqa: E402
from curation_pointers import POINTER_FIELDS  # noqa: E402

ASK_DATE = "2026-12-19"
ASK = ("Sam, S842, typed in session: 'Build the fix and the renumbering plan' (the strong flags, 85 or higher); "
       "Sam, S843: 'Build with the check' (every member course read first)")
MIN_CONFIDENCE = 85
SWEEP = os.path.join(HERE, "remint_dryrun", "s842_misfile_sweep.json")
SEED = os.path.join(HERE, "discipline_canonical_subj4.json")
OUT_DIR = os.path.join(HERE, "remint_dryrun")
PLAN = os.path.join(OUT_DIR, "s842_misfile_plan.json")
REPORT = os.path.join(OUT_DIR, "s842_misfile_report.md")
MEMBER_CHECK = os.path.join(OUT_DIR, "s843_member_check.json")
CHECK_STATUS = {"mixed": "held_mixed", "wrong_target": "held_wrong_target"}


def load(path):
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def prefix(cid):
    return cid.split(" ")[0]


def codes_of(entry):
    out = set()
    if entry.get("canonical_subj4"):
        out.add(entry["canonical_subj4"])
    out |= set(entry.get("umbrella_codes") or [])
    return out


def effective(cid, r, curations):
    return (curations.get(cid) or {}).get("discipline") or r.get("discipline")


def top_fit(top, entry):
    """Does the course's TOP agree with the target discipline's modal TOP (4-digit, else 2-digit)? A corroborator."""
    t = (top or "")[:4]
    if not t or not entry:
        return None
    if t == (entry.get("top_modal_4digit") or ""):
        return "same TOP code"
    if t[:2] == (entry.get("top_category_2digit") or ""):
        return "same TOP division"
    return "different"


def person_marks(curations):
    on = defaultdict(list)
    for k, e in curations.items():
        if not isinstance(e, dict) or not is_person(e.get("reviewed_by")):
            continue
        on[k].append(f"{e.get('reviewed_by')} curated {k}")
        for f in POINTER_FIELDS:
            if e.get(f):
                on[e[f]].append(f"{e.get('reviewed_by')} points {k} at it ({f})")
    return on


def compute_plan(courses, singletons, curations, seed, flags, reservations, vacated=frozenset(), drawn=frozenset(),
                 checks=None, min_confidence=MIN_CONFIDENCE, rekey_same=False, ruled=None):
    """Pure. -> the plan the report and the tests read. `checks` is the member check's {mid: {verdict}}; when given, a
    planned move needs `agree` (None skips the check, the S842 plan's shape). `rekey_same` also plans a course whose
    discipline is already the target but whose id still carries another subject's code (S862). `ruled` is
    {mid: {why, code?}}: Sam ruled these moves by name, so a person's title, a mixed group or a target with several
    codes (then `code` says which) does not hold them."""
    ruled = ruled or {}
    rows = {**courses, **singletons}
    person_on = person_marks(curations)
    moves = {}
    for f in flags:
        if f["confidence"] < min_confidence:
            continue
        cid = f["mid"]
        r = rows.get(cid)
        target = f["belongs_in"]
        entry = seed.get(target) or {}
        m = {"old_id": cid, "title": f["title"], "confidence": f["confidence"], "why": f["why"],
             "college_code": f.get("college_code"), "discipline_before": None, "discipline_after": target,
             "code_before": prefix(cid), "code_after": (ruled.get(cid) or {}).get("code") or entry.get("canonical_subj4"),
             "top_code": None, "top_fit": None, "members": None, "person": person_on.get(cid, []),
             "status": "planned", "new_id": None, "how": None}
        if r is None:
            m["status"] = "held_gone"
        else:
            m["discipline_before"] = effective(cid, r, curations)
            m["top_code"] = r.get("top_code")
            m["top_fit"] = top_fit(r.get("top_code"), entry)
            m["members"] = r.get("corroboration_members")
            kind = rec.parse_id(cid)[4]
            if m["person"] and cid not in ruled:
                m["status"] = "held_person"
            elif not kind:
                m["status"] = "held_honors"
            elif m["discipline_before"] == target and not (rekey_same and prefix(cid) not in codes_of(entry)):
                m["status"] = "held_same"
            elif not m["code_after"] or (entry.get("umbrella_codes") and not (ruled.get(cid) or {}).get("code")):
                m["status"] = "held_no_code"
            elif checks is not None:
                verdict = (checks.get(cid) or {}).get("verdict")
                m["member_check"] = (checks.get(cid) or {}).get("note")
                if verdict != "agree" and cid not in ruled:
                    m["status"] = CHECK_STATUS.get(verdict, "held_unchecked")
        moves[cid] = m
    planned = {k: v for k, v in moves.items() if v["status"] == "planned"}
    real = set(rows) | {k for k in curations if rec.parse_id(k)[4]}
    alloc = rec.Allocator((real | set(vacated) | set(drawn)) - set(planned), reservations)
    for cid in sorted(planned):                                   # pass 1: keep the number
        m = planned[cid]
        want = rec.kept_number(cid, m["code_after"])
        if alloc.free(want):
            m["new_id"], m["how"] = want, "kept number"
            alloc.taken.add(want)
    for cid in sorted(planned):                                   # pass 2: gap-fill the rest
        m = planned[cid]
        if not m["new_id"]:
            m["new_id"], m["how"] = alloc.place(cid, m["code_after"], prefer_keep=False,
                                                reason=f"{cid} -> {m['code_after']} (S842 misfile)")
    alias = {k: v["new_id"] for k, v in sorted(planned.items())}
    new_ids = list(alias.values())
    off = sorted(k for k, v in planned.items() if not v["new_id"].startswith(v["code_after"] + " "))
    validation = {
        "V1_each_id_one_new_id_unique_and_free": {
            "pass": len(set(new_ids)) == len(new_ids) and not (set(new_ids) & (real - set(planned))) and not off,
            "duplicates": [x for x, n in Counter(new_ids).items() if n > 1][:10], "off_code": off[:10]},
        "V2_only_strong_flags": {"pass": all(v["confidence"] >= min_confidence for v in moves.values())},
        "V3_person_rows_held": {"pass": all(v["status"] == "held_person" or k in ruled for k, v in moves.items() if v["person"])},
        "V4_target_is_a_known_discipline": {
            "pass": all(v["discipline_after"] in seed for v in moves.values()),
            "unknown": sorted({v["discipline_after"] for v in moves.values() if v["discipline_after"] not in seed})},
    }
    validation["V5_member_check_agrees"] = {
        "pass": checks is None or all((checks.get(k) or {}).get("verdict") == "agree" or k in ruled for k in planned)}
    return {"ask": ASK, "date": ASK_DATE, "min_confidence": min_confidence, "moves": moves, "alias": alias,
            "validation": validation, "gapfilled": sum(1 for v in planned.values() if v["how"] == "gap-filled")}


def build():
    docs = er.load_docs()
    sweep = load(SWEEP)
    return compute_plan(docs["courses"]["courses"], docs["singletons"]["courses"], docs["curation"]["curations"],
                        load(SEED)["disciplines"], sweep["flags"], rec.load_id_reservations(),
                        vacated=er.ever_minted_ids(), drawn=er.skyview_ids(), checks=load(MEMBER_CHECK)["checks"])


def plan_doc(plan):
    return {"_status": "DRY RUN, not applied (S842; member check S843). The strong misfile flags and where each M-ID would move.",
            "_generated_by": "kb/_misfile_remint_dryrun.py",
            **{k: plan[k] for k in ("ask", "date", "min_confidence", "validation", "alias", "moves")}}


def render_report(plan):
    mv = plan["moves"]
    st = Counter(v["status"] for v in mv.values())
    out = ["# The misfiled-subject re-mint, DRY RUN (S842, 2026-12-19)", "",
           f"Ask: {plan['ask']}.", "",
           "Nothing is applied. Each row below is a common course the sweep found filed under the wrong subject, at "
           f"confidence {plan['min_confidence']} or higher, with the id it would take. The full sweep, weaker flags "
           "included, is `kb/remint_dryrun/s842_misfile_sweep.json`.", "",
           "## Totals", ""]
    for k, n in sorted(st.items()):
        out.append(f"- {k}: {n}")
    out += [f"- gap-filled (the kept number was taken): {plan['gapfilled']}", "", "## Checks", ""]
    for k, v in plan["validation"].items():
        out.append(f"- {k}: {'pass' if v['pass'] else 'FAIL ' + json.dumps({a: b for a, b in v.items() if a != 'pass'})}")
    by_pair = Counter((v["code_before"], v["code_after"]) for v in mv.values() if v["status"] == "planned")
    out += ["", "## Moves by subject pair", "", "| From | To | M-IDs |", "|---|---|---|"]
    for (a, b), n in sorted(by_pair.items(), key=lambda kv: (-kv[1], kv[0])):
        out.append(f"| {a} | {b} | {n} |")
    out += ["", "## Planned moves", "",
            "| M-ID | Title | From | To | New id | How | TOP check | Confidence |", "|---|---|---|---|---|---|---|---|"]
    for k, v in sorted(mv.items()):
        if v["status"] == "planned":
            out.append(f"| {k} | {v['title']} | {v['discipline_before']} | {v['discipline_after']} | {v['new_id']} | "
                       f"{v['how']} | {v['top_fit']} | {v['confidence']} |")
    held = {k: v for k, v in mv.items() if v["status"] != "planned"}
    if held:
        out += ["", "## Held", "", "| M-ID | Title | Target | Why held |", "|---|---|---|---|"]
        for k, v in sorted(held.items()):
            why = "; ".join(v["person"]) if v["person"] else v["status"]
            if v.get("member_check") and v["status"] != "planned":
                why += ": " + v["member_check"]
            out.append(f"| {k} | {v['title']} | {v['discipline_after']} | {why} |")
    out += ["", "## At the apply", "",
            "The apply follows the playbook (`docs/coursecontrolnumber_remint.md`): a fresh live read of kb_curation, "
            "the alias map written as a receipt and registered in `kb/alias_chain.py` ALIAS_MAPS in the same commit as "
            "the re-keyed identity files, `kb/_post_apply_chain.py` (memberships, articulations, curation, promotions, "
            "CR/NC mirrors), the Supabase re-key, and one live SELECT on the receipt. Nothing here does any of that.", ""]
    return "\n".join(out)


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument("--check", action="store_true")
    args = ap.parse_args(argv)
    plan = build()
    bad = [k for k, v in plan["validation"].items() if not v["pass"]]
    if args.check:
        try:
            committed = load(PLAN)
        except OSError:
            print("misfile re-mint dry run: missing plan")
            return 1
        fresh = plan_doc(plan)
        stale = [k for k in fresh if not k.startswith("_") and committed.get(k) != fresh[k]]
        if stale or bad:
            print(f"misfile re-mint dry run: STALE {stale} FAIL {bad} - rerun python3 kb/_misfile_remint_dryrun.py")
            return 1
        print(f"misfile re-mint dry run: current ({len(plan['alias'])} planned moves)")
        return 0
    applied = os.path.join(HERE, "misfile_remint_out", "2026-12-19", "apply", "alias_map.json")
    if os.path.exists(applied) and load(applied).get("_applied_at"):
        print("misfile re-mint dry run: the plan is APPLIED (kb/misfile_remint_out/2026-12-19/apply/); not rewritten")
        return 0
    os.makedirs(OUT_DIR, exist_ok=True)
    er.dump(PLAN, plan_doc(plan))
    with open(REPORT, "w", encoding="utf-8") as f:
        f.write(render_report(plan))
    st = Counter(v["status"] for v in plan["moves"].values())
    print(f"DRY RUN - {len(plan['moves'])} strong flags {dict(st)}, {plan['gapfilled']} gap-filled")
    for k, v in plan["validation"].items():
        print(f"  {k}: {'ok' if v['pass'] else 'FAIL ' + json.dumps(v)[:300]}")
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
