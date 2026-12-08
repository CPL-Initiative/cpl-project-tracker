#!/usr/bin/env python3
"""Sam's WEXP cleanup, section A1: nine whole M-IDs that are work experience move under WEXP (Rule 7). S777.

THE RULING. Sam, Dec 7 2026, 5:52 AM PT, Subjects' chat: "as recommended, with the holds kept", on Subjects' WEXP
cleanup list (wexp_cleanup.md and its CSV, the list's rows the source of truth). Section A1: "Re-mint 9 whole M-IDs
under WEXP (11 courses) through the re-mint playbook". Every member of each is a work-experience course; the M-ID
moves whole, to Work Experience Instructors (WEXP).

SCOPE. Nine identities, pinned by id and by the title the list names, so a catalog that drifted since the ruling
refuses (V0):
  BUSI M1091  Work Exp/Bus Adm                          Cerritos BA 173, BA 174
  BUSI M10QJ  CO-OP-ED - Business                       Saddleback CWE 180
  CDEV M10TB  Child Development & Education Work Exper  College of the Desert CDE 095A
  ELET M10FR  Cooperative Career Education              El Camino ECHT 95
  FIRE M1320  Fire Protection Work Exp                  CCSF F SC 105A, 105E
  ITIS M11PO  Directed Work Exp in Csis                 Grossmont CSIS 282
  REAL M10DR  Real Estate Work Exper                    Cerritos RE 174A
  REAL M10DS  Work Exper/Real Estate                    Cerritos RE 172
  THTR M10RN  Work Exp in Theatre Arts                  Sacramento City TA 498

NOT HERE (each listed on the PR): A2's splits (CCSF R F 98 is WEXP M10CZ, which a title bot merged into HORT M1106;
Santa Barbara AJ 290 is CRIM M10HY, merged into CRIM M1330 the same way) leave through a guarded delete of those two
bot rows, kb/migrations/2026-12-07_s777_wexp_a2_unmerge.sql; CRIM M10HY's own move to WEXP follows once that row is
gone. A3's 50 courses with no M-ID are a mint, not a re-mint. The A4 rows are not re-minted. The holds stand.

ALLOCATION: keep the number when `WEXP <number>` is free (all nine are, 2026-12-07), else gap-fill with the authority
recode's allocator and collision surface.

APPLY. The ETHS re-mint's apply and post gates (kb/_eths_remint.py apply_plan, post_gates, fresh_read_check) with this
re-mint's own stamp, `_wexp_remint_from`. Files mutated are the ETHS re-mint's five. Register the receipt in
kb/alias_chain.py ALIAS_MAPS in the same commit, run kb/_post_apply_chain.py and `--rekey-skyview`, rebuild the
SkyView payloads the lints check, and re-key Supabase kb_curation from the committed receipt with
.github/workflows/supabase-rekey.yml in the same cron window.

GATES: V0 (the pinned ids, standing, titled as the list names, on the code the list names, not merged away), P0 (not
already applied), V2 (the new ids unique and free), V3 (WEXP), then at apply P1 (the recomputed alias equals the
reviewed receipt), P3 (the live kb_curation rows for the ids and anything pointing at them match the committed
overlay), V1, V3, V4, V5 from the ETHS re-mint's post gates.

Run:
  python3 kb/_wexp_remint.py                                      # dry run -> kb/wexp_remint_out/<date>/
  python3 kb/_wexp_remint.py --apply --receipt kb/wexp_remint_out/<date>/alias_map.json --fresh-read <live.json>
  python3 kb/_wexp_remint.py --rekey-skyview --receipt kb/wexp_remint_out/<date>/alias_map.json
"""
import argparse
import json
import os
import sys
from datetime import date

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)
import _authority_recode_dryrun as rec  # noqa: E402  (Allocator, kept_number, SUBJ4_RE, load_id_reservations)
import _eths_remint as er  # noqa: E402  (apply_plan, post_gates, fresh_read_check, rekey_skyview, I/O)

OUT_ROOT = os.environ.get("WEXP_REMINT_OUT") or os.path.join(HERE, "wexp_remint_out")
STAMP = "_wexp_remint_from"
TARGET = "WEXP"
DISCIPLINE = "Work Experience Instructors"
SCOPE = "wexp-cleanup-a1"
# Once the nine are applied (S779), a fresh dry run carries only AFTER_A2 (CRIM M10HY) under its own scope and receipt.
SCOPE_A2 = "wexp-cleanup-a2"
# The era-keyed flag builders an apply PR reruns after registering the map (COBIx on #4404, S784): a new alias map
# moves the era, and kb/_flags.py sets aside a flag file stamped before it. The "Next:" message names them (S785).
FLAG_BUILDERS = ("kb/_build_not_applicable.py", "kb/_build_inactive_cards.py", "kb/_build_retired_cards.py",
                 "kb/_build_noncredit_mirror_pairs.py")
RULING_A2 = ("Sam, Dec 7 2026, 5:52 AM PT, Subjects' chat (\"as recommended, with the holds kept\"): WEXP cleanup "
             "section A2, CRIM M10HY re-minted under WEXP once the A2 unmerge applied (run 48009079867, #4345)")
RULING = ("Sam, Dec 7 2026, 5:52 AM PT, Subjects' chat (\"as recommended, with the holds kept\"): WEXP cleanup "
          "section A1, nine whole M-IDs re-minted under WEXP through the re-mint playbook")

# id -> (the title the list names, its local members as the list names them)
PINNED = {
    "BUSI M1091": ("Work Exp/Bus Adm", "Cerritos College BA 173; Cerritos College BA 174"),
    "BUSI M10QJ": ("CO-OP-ED - Business", "Saddleback College CWE 180"),
    "CDEV M10TB": ("Child Development & Education Work Exper", "College of the Desert CDE 095A"),
    "ELET M10FR": ("Cooperative Career Education", "El Camino College ECHT 95"),
    "FIRE M1320": ("Fire Protection Work Exp", "City College of San Francisco F SC 105A; F SC 105E"),
    "ITIS M11PO": ("Directed Work Exp in Csis", "Grossmont College CSIS 282"),
    "REAL M10DR": ("Real Estate Work Exper", "Cerritos College RE 174A"),
    "REAL M10DS": ("Work Exper/Real Estate", "Cerritos College RE 172"),
    "THTR M10RN": ("Work Exp in Theatre Arts", "Sacramento City College TA 498"),
}


# A2's second course moves only once kb/migrations/2026-12-07_s777_wexp_a2_unmerge.sql has deleted the bot row that
# merges it into CRIM M1330 (hunt row hunt-subjects-wexp-crim-m10hy-after-a2). Pinned here; while that row stands the
# plan reports it as waiting and leaves it out of the receipt, so the nine above apply on their own. Once the row is
# gone, a fresh dry run carries it as the tenth move.
AFTER_A2 = {
    "CRIM M10HY": ("Work Exp: Admin of Justice", "Santa Barbara City College AJ 290", "CRIM M1330"),
}


def members_of(cid, r, memberships):
    """The list-shaped member count: a catalog record's memberships, else the stand-alone itself."""
    m = memberships.get(cid)
    return len(m) if isinstance(m, list) else (1 if r.get("control_number") else 0)


def compute_plan(courses, singletons, memberships, curations, reservations):
    """Pure. The plan dict the receipt and the apply consume."""
    found, v0_bad = {}, []
    stamps_from = {r.get(STAMP): k for k, r in list(courses.items()) + list(singletons.items()) if r.get(STAMP)}
    for cid, (title_wanted, _members) in sorted(PINNED.items()):
        r = courses.get(cid) or singletons.get(cid)
        if r is None:
            if cid in stamps_from:
                continue                     # already moved under this re-mint: P0 reports it
            v0_bad.append(f"{cid} is not in the catalog")
            continue
        why = []
        cur = curations.get(cid) or {}
        if cur.get("merge_into"):
            why.append(f"merged into {cur['merge_into']}")
        if (r.get("common_title") or "") != title_wanted:
            why.append(f"title {r.get('common_title')!r} is not {title_wanted!r}")
        if cid.split(" ")[0] != (r.get("subject_4letter") or cid.split(" ")[0]):
            why.append(f"subject_4letter {r.get('subject_4letter')!r} disagrees with the id")
        if why:
            v0_bad.append(f"{cid}: " + "; ".join(why))
        found[cid] = r
    waiting, titles = {}, {k: v[:2] for k, v in PINNED.items()}
    for cid, (title_wanted, local, merged_into) in sorted(AFTER_A2.items()):
        r = courses.get(cid) or singletons.get(cid)
        cur = curations.get(cid) or {}
        if r is None:
            if cid not in stamps_from:
                v0_bad.append(f"{cid} is not in the catalog")
            continue
        if cur.get("merge_into"):
            waiting[cid] = f"merged into {cur['merge_into']} until the A2 delete applies"
            continue
        if (r.get("common_title") or "") != title_wanted:
            v0_bad.append(f"{cid}: title {r.get('common_title')!r} is not {title_wanted!r}")
        found[cid] = r
        titles[cid] = (title_wanted, local)
    # Anything merged into a moving id moves its pointer with it; the list names whole M-IDs, so none should exist.
    into = sorted(k for k, v in curations.items() if isinstance(v, dict) and v.get("merge_into") in found)

    moves = {}
    for cid, r in found.items():
        moves[cid] = {"old_id": cid, "source": "minted" if cid in courses else "singleton",
                      "title": r.get("common_title") or "", "route": TARGET, "discipline": DISCIPLINE,
                      "discipline_before": r.get("discipline"), "top_code": r.get("top_code"),
                      "members": members_of(cid, r, memberships), "list_members": titles[cid][1]}
    real = set(courses) | set(singletons) | set(curations)
    alloc = rec.Allocator(real - set(moves), reservations)
    order = sorted(moves)
    for cid in order:                                   # pass 1: keep the number
        want = rec.kept_number(cid, TARGET)
        moves[cid]["new_id"], moves[cid]["how"] = None, None
        if alloc.free(want):
            alloc.taken.add(want)
            moves[cid]["new_id"], moves[cid]["how"] = want, "kept number"
    for cid in order:                                   # pass 2: gap-fill the rest
        if moves[cid]["new_id"]:
            continue
        moves[cid]["new_id"], moves[cid]["how"] = alloc.place(cid, TARGET, prefer_keep=False,
                                                              reason=f"{cid} -> {TARGET} ({SCOPE})")
    alias = {k: v["new_id"] for k, v in moves.items() if v.get("new_id")}
    new_ids = list(alias.values())
    applied = sorted(k for k in stamps_from if k in PINNED)
    # Phase: A1 until the nine are applied; then A2, the tenth move alone. P0 guards THIS plan's moves either way.
    phase_a2 = len(applied) == len(PINNED)
    validation = {
        "V0_pinned_nine": {"pass": not v0_bad and (len(set(found) & set(PINNED)) + len(applied)) == len(PINNED),
                           "problems": v0_bad, "found": len(found)},
        "V0b_nothing_merged_into_them": {"pass": not into, "pointers": into},
        "P0_not_applied": ({"pass": not (set(moves) & set(stamps_from)) and set(moves) <= set(AFTER_A2),
                            "applied_before": applied} if phase_a2 else {"pass": not applied, "applied": applied}),
        "V2_new_ids_unique_and_free": {"pass": len(set(new_ids)) == len(new_ids) == len(moves)
                                       and not (set(new_ids) & (real - set(moves))),
                                       "unplaced": sorted(set(moves) - set(alias))},
        "V3_codes_and_bands": {"pass": all(v["new_id"].startswith(TARGET + " ") and rec.SUBJ4_RE.match(TARGET)
                                           for v in moves.values() if v.get("new_id"))},
    }
    return {"scopes": [SCOPE_A2 if phase_a2 else SCOPE], "moves": moves, "alias": alias, "validation": validation,
            "gapfilled": alloc.gapfilled, "waiting_on_a2": waiting}


def label(plan):
    return "A2" if plan["scopes"] == [SCOPE_A2] else "A1"


def fresh_read_sql(plan):
    """The one SELECT the apply's P3 reads: every kb_curation row on a moved id and every pointer row naming one."""
    ids = sorted(plan["alias"])
    arr = ",\n    ".join(f"'{i}'" for i in ids)
    return (f"-- WEXP cleanup {label(plan)} re-mint (S777), the fresh read P3 needs: every kb_curation row on an M-ID this re-mint\n"
            "-- moves, and every pointer row (merge_into, honors_of) naming one. One SELECT, one JSON value; the WHERE\n"
            "-- bounds it, so no Range paging. Save the value as live.json and pass it as --fresh-read.\n"
            f"with ids(id) as (select unnest(array[\n    {arr}\n]))\n"
            "select coalesce(json_agg(json_build_object('course_id', k.course_id, 'field', k.field, 'value', k.value,\n"
            "                                           'reviewer_email', k.reviewer_email) order by k.course_id, k.field),\n"
            "                '[]'::json)\n"
            "from public.kb_curation k\n"
            "where k.course_id in (select id from ids)\n"
            "   or (k.field in ('merge_into', 'honors_of') and k.value in (select id from ids));\n")


def render_report(plan, today, receipt):
    what = "nine work-experience M-IDs" if label(plan) == "A1" else "the A2 work-experience M-ID (CRIM M10HY)"
    L = [f"# WEXP cleanup {label(plan)} re-mint: {what} to WEXP - dry run {today}", "",
         f"The ruling: {RULING_A2 if label(plan) == 'A2' else RULING}. The re-mint runs under the playbook (docs/coursecontrolnumber_remint.md, "
         "docs/reference/mid_lifecycle.md). Nothing is applied.", "", "## Validation", ""]
    for k, v in plan["validation"].items():
        L.append(f"- **{k}**: {'pass' if v.get('pass') else 'FAIL'}"
                 + ("" if v.get("pass") else f" `{json.dumps({x: y for x, y in v.items() if x != 'pass'})}`"))
    n_members = sum(v["members"] for v in plan["moves"].values())
    L += ["", f"## Moves ({len(plan['moves'])} M-IDs, {n_members} member courses, to {TARGET} / {DISCIPLINE})", "",
          "| Old id | New id | How | Title | Discipline before | Members | Local courses |",
          "|---|---|---|---|---|---:|---|"]
    for k, v in sorted(plan["moves"].items()):
        L.append(f"| {k} | {v.get('new_id')} | {v.get('how')} | {v['title']} | {v.get('discipline_before')} | "
                 f"{v['members']} | {v['list_members']} |")
    reused = plan.get("reused_retired_ids") or []
    if reused:
        L += ["", f"**{len(reused)} new ids take a slot an earlier re-mint vacated**: "
              + ", ".join(reused) + ". The chain resolves a stored id through the maps of its own era."]
    wait = plan.get("waiting_on_a2") or {}
    if wait:
        L += ["", "## Pinned, waiting on the A2 delete", "",
              "These move with a fresh dry run once kb/migrations/2026-12-07_s777_wexp_a2_unmerge.sql has applied "
              "(hunt row hunt-subjects-wexp-crim-m10hy-after-a2):", ""]
        L += [f"- {k}: {v}" for k, v in sorted(wait.items())]
    L += ["", "## After the review: the apply, in one cron window", "",
          f"1. Run `{os.path.relpath(os.path.join(os.path.dirname(receipt), 'fresh_read.sql'), '.')}` (one SELECT, "
          "one JSON value) and save it as live.json.",
          f"2. `python3 kb/_wexp_remint.py --apply --receipt {receipt} --fresh-read live.json` (P1 and P3 gate it).",
          f"3. Register the receipt in `kb/alias_chain.py` ALIAS_MAPS in the same commit, and run "
          "`python3 kb/_post_apply_chain.py` (promotions, crnc mirrors).",
          f"4. `python3 kb/_wexp_remint.py --rekey-skyview --receipt {receipt}`, then rebuild the payloads the lints "
          "check.",
          f"5. After the merge, before the next cron's curation sync: dispatch `supabase-rekey.yml` with "
          f"`alias_map_path={receipt}`, then dispatch the daily build.", ""]
    return "\n".join(L)


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument("--apply", action="store_true")
    ap.add_argument("--receipt", help="the reviewed alias_map.json the apply must reproduce (P1)")
    ap.add_argument("--fresh-read", help="live kb_curation rows (JSON list of {course_id, field, value}) (P3)")
    ap.add_argument("--rekey-skyview", action="store_true",
                    help="after an apply: re-key SkyView's hand-built layout files from the APPLIED --receipt")
    ap.add_argument("--date", help="the dry run's folder date (default today)")
    args = ap.parse_args(argv)
    if args.rekey_skyview:
        if not args.receipt:
            sys.exit("--rekey-skyview needs --receipt (an applied one)")
        with open(args.receipt, encoding="utf-8") as f:
            receipt = json.load(f)
        if not receipt.get("_applied_at"):
            sys.exit("--rekey-skyview reads an APPLIED receipt; this one is a dry run")
        alias = {k: (v["new_id"] if isinstance(v, dict) else v) for k, v in receipt["aliases"].items()}
        print("SkyView layout re-keyed:", er.rekey_skyview(alias))
        return 0
    if args.apply and not (args.receipt and args.fresh_read):
        sys.exit("--apply needs --receipt and --fresh-read")

    today = args.date or date.today().isoformat()
    docs = er.load_docs()
    courses, singletons = docs["courses"]["courses"], docs["singletons"]["courses"]
    curations = docs["curation"]["curations"]
    memberships = docs["memberships"]["memberships"]
    plan = compute_plan(courses, singletons, memberships, curations, rec.load_id_reservations())
    plan["reused_retired_ids"] = sorted(set(plan["alias"].values()) & er.ever_minted_ids())
    print(f"WEXP cleanup {label(plan)} re-mint - moving {len(plan['moves'])} to {TARGET}")
    for k, v in plan["validation"].items():
        print(f"  {k}: {'ok' if v.get('pass') else 'FAIL'}")

    if not args.apply:
        out = os.path.join(OUT_ROOT, today)
        rp = os.path.join(out, "alias_map.json")
        if os.path.exists(rp):
            with open(rp, encoding="utf-8") as f:
                if json.load(f).get("_applied_at"):
                    sys.exit(f"{os.path.relpath(out, ROOT)} holds an applied receipt; a dry run never overwrites it")
        os.makedirs(out, exist_ok=True)
        er.dump(os.path.join(out, "plan.json"), plan)
        er.dump(rp, {
            "_status": f"WEXP cleanup {label(plan)} re-mint old->new alias (receipt + rollback inverse) - DRY RUN, not applied",
            "_at": today, "_scope": plan["scopes"], "_count": len(plan["alias"]), "_ruling": RULING_A2 if label(plan) == "A2" else RULING,
            "aliases": {k: {"new_id": v, "route": TARGET, "discipline": DISCIPLINE}
                        for k, v in sorted(plan["alias"].items())}})
        rel = os.path.relpath(rp, ROOT).replace(os.sep, "/")
        with open(os.path.join(out, "report.md"), "w", encoding="utf-8") as f:
            f.write(render_report(plan, today, rel))
        with open(os.path.join(out, "fresh_read.sql"), "w", encoding="utf-8") as f:
            f.write(fresh_read_sql(plan))
        print(f"DRY RUN - wrote {os.path.relpath(out, ROOT)}/(plan.json, alias_map.json, report.md, fresh_read.sql)")
        return 0 if all(v.get("pass") for v in plan["validation"].values()) else 1

    # ── apply ──
    with open(args.receipt, encoding="utf-8") as f:
        receipt = json.load(f)
    frozen = {k: (v["new_id"] if isinstance(v, dict) else v) for k, v in receipt.get("aliases", {}).items()}
    plan["validation"]["P1_matches_receipt"] = {"pass": frozen == plan["alias"] and receipt.get("_scope") == plan["scopes"]}
    with open(args.fresh_read, encoding="utf-8") as f:
        plan["validation"]["P3_fresh_read"] = er.fresh_read_check(json.load(f), curations, plan)
    before = {n: {k: (dict(v) if isinstance(v, dict) else v) for k, v in d.items()} for n, d in docs.items()}
    pre_art = sum(1 for a in docs["articulations"].get("articulations", []) if a.get("course_id") in plan["alias"])
    saved, er.STAMP = er.STAMP, STAMP
    try:
        docs, counts = er.apply_plan(docs, plan)
    finally:
        er.STAMP = saved
    plan["validation"].update(er.post_gates(before, docs, plan, pre_art))
    bad = [k for k, v in plan["validation"].items() if not v.get("pass")]
    for k in ("P1_matches_receipt", "P3_fresh_read", "V1_conservation", "V3_discipline_follows_route",
              "V4_articulations", "V5_nothing_left_on_an_old_id"):
        print(f"  {k}: {'ok' if plan['validation'][k].get('pass') else 'FAIL'}")
    if bad:
        sys.exit("APPLY BLOCKED - " + ", ".join(bad) + ": " +
                 json.dumps({k: plan["validation"][k] for k in bad})[:600])
    for name, f in er.FILES.items():
        er.dump(os.path.join(er.KB_DIR, f), docs[name])
    receipt.update({"_status": f"WEXP cleanup {label(plan)} re-mint old->new alias (receipt + rollback inverse) - APPLIED",
                    "_applied_at": date.today().isoformat(), "_applied_ruling": RULING_A2 if label(plan) == "A2" else RULING, "_counts": dict(counts)})
    er.dump(args.receipt, receipt)
    print(f"APPLIED - {dict(counts)}. Next: register the receipt in kb/alias_chain.py ALIAS_MAPS, run "
          f"kb/_post_apply_chain.py and --rekey-skyview, rerun the era-keyed flag builders ({', '.join(FLAG_BUILDERS)}), "
          f"commit their output with the re-keyed files, then dispatch supabase-rekey.yml with the receipt.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
