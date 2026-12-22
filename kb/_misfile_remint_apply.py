#!/usr/bin/env python3
"""The misfiled-subject re-mint: the apply (S843, SkyKittiwake). The plan is kb/_misfile_remint_dryrun.py (S842).

THE GO. Sam, typed in session S843 (2026-12-19), after seeing examples: "Build with the check". The check is
kb/remint_dryrun/s843_member_check.json, a read of every member course of every planned move; the dry run keeps a move
planned only when every member fits its target (123 of 144), and holds the 21 mixed or wrongly targeted ones on their
ids for a split.

WHAT --apply DOES (nothing reads or writes Supabase here):
  1  P1: the dry run, recomputed now, equals the committed plan (kb/remint_dryrun/s842_misfile_plan.json), so the
     receipt is the reviewed plan.
  2  P3: the live kb_curation rows for the moving ids, and the rows pointing at them, match the committed overlay
     (kb/_eths_remint.py fresh_read_check; a stale read stops the apply). The read is apply/fresh_read.sql.
  3  The five identity files re-key through kb/_eths_remint.py apply_plan under the stamp `_misfile_remint_from`: each
     record takes its new id, code and discipline; memberships, articulations, curation keys and pointers follow.
  4  A bot's overlay `discipline` row on a moving id that names the old discipline would hold the card under its old
     subject, so it is set to the target (one row: AUTO M1296, mismint-s113@bot). A person's row never changes (the
     dry run holds an id with one). Live, the same change is a guarded UPDATE in kb/migrations/, rolled back by its
     twin.
  5  The receipt: apply/alias_map.json (old -> new, the map kb/alias_chain.py ALIAS_MAPS registers and
     supabase-rekey.yml replays), apply/rollback.json (the before-values of every entry changed), mid_forwarding.csv,
     report.md.

Then, in the same commit: register the receipt in ALIAS_MAPS, run kb/_post_apply_chain.py, the SkyView re-key
(`--rekey-skyview`) and the era-keyed flag builders. After the merge, in one cron window: supabase-rekey.yml with the
receipt, and the migration through supabase-migrate.yml; one live SELECT goes on the receipt.

    python3 kb/_misfile_remint_apply.py                          # the plan -> kb/misfile_remint_out/2026-12-19/apply/
    python3 kb/_misfile_remint_apply.py --apply --fresh-read <live.json|.txt>
    python3 kb/_misfile_remint_apply.py --rekey-skyview          # after the apply, SkyView's point ids
    python3 kb/_misfile_remint_apply.py --rollback               # the five files back from apply/rollback.json
"""
import argparse
import csv
import io
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)
import _content_remint_apply as cra  # noqa: E402  (delta_of, undo_delta, read_fresh, sql_str)
import _eths_remint as er  # noqa: E402  (apply_plan, post_gates, load_docs, dump, fresh_read_check, rekey_skyview)
import _misfile_remint_dryrun as dry  # noqa: E402  (build, plan_doc, PLAN)
from _flags import is_person  # noqa: E402

DATE = "2026-12-19"
SESSION = "S843"
SCOPE = "misfile-remint"
STAMP = "_misfile_remint_from"
GO = ("Sam, typed in session S843, 2026-12-19: 'Build with the check' (after S842's 'Build the fix and the renumbering "
      "plan'); every member course read first, kb/remint_dryrun/s843_member_check.json")
MIGRATION_STEM = "2026-12-19_s843_misfile_remint_discipline"
FLAG_BUILDERS = ("kb/_build_not_applicable.py", "kb/_build_inactive_cards.py", "kb/_build_retired_cards.py",
                 "kb/_build_noncredit_mirror_pairs.py")


def out_dir(root=ROOT):
    return os.path.join(root, "kb", "misfile_remint_out", DATE, "apply")


def _rel(p):
    return os.path.relpath(p, ROOT).replace(os.sep, "/")


def discipline_fixes(plan, curations):
    """The overlay `discipline` rows on a moving id that disagree with its target. -> (fixes, blocked)."""
    fixes, blocked = [], []
    for old in sorted(plan["alias"]):
        e = curations.get(old)
        target = plan["moves"][old]["discipline_after"]
        if not isinstance(e, dict) or not e.get("discipline") or e["discipline"] == target:
            continue
        row = {"old_id": old, "new_id": plan["alias"][old], "before": e["discipline"], "after": target,
               "reviewer_email": e.get("reviewed_by")}
        (blocked if is_person(e.get("reviewed_by")) else fixes).append(row)
    return fixes, blocked


def build(docs=None):
    plan = dry.build()
    committed = dry.load(dry.PLAN)
    fresh = dry.plan_doc(plan)
    stale = sorted(k for k in fresh if not k.startswith("_") and committed.get(k) != fresh[k])
    docs = docs or er.load_docs()
    fixes, blocked = discipline_fixes(plan, docs["curation"]["curations"])
    plan["validation"]["P1_matches_the_committed_plan"] = {"pass": not stale, "stale": stale}
    plan["validation"]["V6_no_person_discipline_row_moves"] = {"pass": not blocked, "blocked": blocked}
    plan["discipline_fixes"] = fixes
    plan["apply_moves"] = {old: {"discipline": plan["moves"][old]["discipline_after"]} for old in plan["alias"]}
    return plan, docs


def apply(docs, plan):
    """Pure on in-memory docs. -> (docs, counts)."""
    saved, er.STAMP = er.STAMP, STAMP
    try:
        after, counts = er.apply_plan(docs, {"alias": plan["alias"], "moves": plan["apply_moves"]})
    finally:
        er.STAMP = saved
    cur = after["curation"]["curations"]
    for f in plan["discipline_fixes"]:
        e = cur.get(f["new_id"])
        if isinstance(e, dict) and e.get("discipline") == f["before"]:
            cur[f["new_id"]] = {**e, "discipline": f["after"]}
            counts["overlay_discipline"] += 1
    # The overlay is the fold's bytes (kb/_apply_curation.py overlay_doc): keys sorted, `count` the entries held, so a
    # re-keyed entry does not stay at its old key's place (tests/content_remint_test.py (16f), tests/honors_of_test.py).
    after["curation"]["curations"] = dict(sorted(cur.items()))
    after["curation"]["count"] = len(after["curation"]["curations"])
    return after, counts


def post_gates(before, after, plan, pre_art):
    """kb/_eths_remint.py post_gates, with V5 read for a chained map: an old id that is also a new id (a slot another
    move in this map vacates) is left holding the record that moved in, by its stamp, and nothing else."""
    g = er.post_gates(before, after, {"alias": plan["alias"], "moves": plan["apply_moves"]}, pre_art)
    landing = {new: old for old, new in plan["alias"].items()}
    a = after
    recs = {**a["courses"]["courses"], **a["singletons"]["courses"]}
    wrong_landing = sorted(k for k in set(plan["alias"]) & set(landing)
                           if (recs.get(k) or {}).get(STAMP) != landing[k])
    left = [k for k in g["V5_nothing_left_on_an_old_id"]["left"] if k not in landing]
    full = (set(plan["alias"]) - set(landing))
    left_all = sorted(full & (set(recs) | set(a["memberships"]["memberships"]) | set(a["curation"]["curations"])
                              | {v.get("merge_into") for v in a["curation"]["curations"].values() if isinstance(v, dict)}))
    g["V5_nothing_left_on_an_old_id"] = {"pass": not left and not left_all and not wrong_landing,
                                        "left": sorted(set(left) | set(left_all))[:10],
                                        "landing_slot_wrong": wrong_landing[:10], "landing_slots": len(set(plan["alias"]) & set(landing))}
    disc = {f["new_id"]: f["after"] for f in plan["discipline_fixes"]}
    g["V7_overlay_discipline_follows"] = {"pass": all(
        (a["curation"]["curations"].get(n) or {}).get("discipline") == d for n, d in disc.items())}
    return g


def alias_doc(plan, applied=None):
    aliases = {old: {"new_id": new, "route": new.split(" ")[0], "discipline": plan["moves"][old]["discipline_after"],
                     "from_discipline": plan["moves"][old]["discipline_before"], "how": plan["moves"][old]["how"]}
               for old, new in sorted(plan["alias"].items())}
    return {"_status": "The misfiled-subject re-mint (%s) old->new alias (receipt + rollback inverse) - %s"
                       % (SESSION, "APPLIED" if applied else "DRY RUN, not applied"),
            "_at": DATE, "_scope": [SCOPE], "_go": GO, "_count": len(aliases),
            "_note": "Whole moves only: each M-ID re-keys under its target discipline's common code, keeping its "
                     "number where free, else gap-filled. A map is a simultaneous permutation: a new id may be a slot "
                     "another move in this map vacates (ELEC M9001 -> ENGL M9049 while ENGL M9049 -> ESLN M9049).",
            **({"_applied_at": applied} if applied else {}), "aliases": aliases}


def forwarding_csv(plan):
    f = io.StringIO()
    w = csv.writer(f, lineterminator="\n")
    w.writerow(["old_mid", "new_mid", "reason", "date"])
    for old, new in sorted(plan["alias"].items()):
        m = plan["moves"][old]
        w.writerow([old, new, "%s: %s (%s) -> %s (%s)" % (SCOPE, m["code_before"], m["discipline_before"],
                                                         m["code_after"], m["discipline_after"]), DATE])
    return f.getvalue()


def fresh_read_sql(plan):
    ids = sorted(plan["alias"])
    arr = ",\n    ".join(cra.sql_str(i) for i in ids)
    return ("-- The misfiled-subject re-mint (%s): the fresh read P3 needs. One SELECT, one JSON value; save it as\n"
            "-- live.json and pass it as --fresh-read.\n"
            "with ids(id) as (select unnest(array[\n    %s\n]))\n"
            "select coalesce(json_agg(json_build_object('course_id', k.course_id, 'field', k.field, 'value', k.value,\n"
            "                                           'reviewer_email', k.reviewer_email) order by k.course_id, k.field),\n"
            "                '[]'::json)\n"
            "from public.kb_curation k\n"
            "where k.course_id in (select id from ids)\n"
            "   or (k.field in ('merge_into', 'honors_of') and k.value in (select id from ids));\n" % (SESSION, arr))


def migrations(plan):
    """(apply SQL, rollback SQL): each bot discipline row on a moving id set to its target. Guarded on the old OR the
    new key, so it holds whether supabase-rekey.yml has run yet or not, and on the value and the reviewer, so a row
    a person changed since raises instead of being overwritten."""
    fx = plan["discipline_fixes"]
    A = ["-- declared-rows: public.kb_curation %d" % len(fx),
         "-- The misfiled-subject re-mint (%s): the bot discipline rows on moving ids, set to the target discipline." % SESSION,
         "-- %s." % GO,
         "-- Applied after the merge (supabase-migrate.yml), in the same cron window as supabase-rekey.yml with",
         "-- kb/misfile_remint_out/%s/apply/alias_map.json. Each row matches its old or its new key." % DATE,
         "-- Privacy (Rule 10 a3): course ids and discipline names only.",
         "-- ROLLBACK: kb/migrations/%s_rollback.sql" % MIGRATION_STEM, ""]
    R = ["-- The rollback of kb/migrations/%s.sql: each discipline row back to its before-value." % MIGRATION_STEM, ""]
    for f in fx:
        keys = "(%s, %s)" % (cra.sql_str(f["old_id"]), cra.sql_str(f["new_id"]))
        A.append("do $$ begin update public.kb_curation set value = %s where course_id in %s and field = 'discipline' "
                 "and value = %s and reviewer_email = %s; if not found then raise exception 'stale discipline row %s'; "
                 "end if; end $$;" % (cra.sql_str(f["after"]), keys, cra.sql_str(f["before"]),
                                      cra.sql_str(f["reviewer_email"]), f["old_id"]))
        R.append("update public.kb_curation set value = %s where course_id in %s and field = 'discipline' and value = %s "
                 "and reviewer_email = %s;" % (cra.sql_str(f["before"]), keys, cra.sql_str(f["after"]),
                                               cra.sql_str(f["reviewer_email"])))
    A += ["", "-- Read back: expect %d row(s):" % len(fx),
          "--   select course_id, value from public.kb_curation where field = 'discipline' and course_id in (%s);"
          % ", ".join(cra.sql_str(f["new_id"]) for f in fx)]
    return "\n".join(A) + "\n", "\n".join(R) + "\n"


def report(plan, applied=None):
    v = plan["validation"]
    L = ["# The misfiled-subject re-mint: the plan%s (%s)" % (" and its apply" if applied else "", DATE), "",
         "%s. Written by `kb/_misfile_remint_apply.py`; the dry run is `kb/_misfile_remint_dryrun.py`, its full table "
         "`kb/remint_dryrun/s842_misfile_report.md`." % GO, "", "## Gates", ""]
    L += ["- **%s**: %s" % (k, "pass" if x.get("pass") else "FAIL " + json.dumps({a: b for a, b in x.items() if a != "pass"})[:300])
          for k, x in v.items()]
    held = {}
    for k, m in plan["moves"].items():
        if m["status"] != "planned":
            held.setdefault(m["status"], []).append(k)
    L += ["", "## Totals", "", "- moves: %d (%d keep their number, %d gap-filled)" % (
              len(plan["alias"]), sum(1 for k in plan["alias"] if plan["moves"][k]["how"] == "kept number"),
              sum(1 for k in plan["alias"] if plan["moves"][k]["how"] == "gap-filled")),
          "- overlay discipline rows set to the target: %d (%s)" % (
              len(plan["discipline_fixes"]), ", ".join(f["old_id"] for f in plan["discipline_fixes"]) or "none")]
    L += ["- held, %s: %d" % (s, len(ks)) for s, ks in sorted(held.items())]
    if applied:
        L += ["", "## Applied", "", "- at %s: %s" % (applied, json.dumps(plan.get("applied", {}).get("counts", {})))]
    L += ["", "## Moves", "", "| M-ID | Title | From | To | New id | How |", "|---|---|---|---|---|---|"]
    for old, new in sorted(plan["alias"].items()):
        m = plan["moves"][old]
        L.append("| %s | %s | %s | %s | %s | %s |" % (old, m["title"], m["discipline_before"], m["discipline_after"],
                                                     new, m["how"]))
    L += ["", "## Held by the member check (a split, for Sam)", "", "| M-ID | Title | Why |", "|---|---|---|"]
    for k in sorted(held.get("held_mixed", []) + held.get("held_wrong_target", [])):
        m = plan["moves"][k]
        L.append("| %s | %s | %s |" % (k, m["title"], m.get("member_check") or m["status"]))
    L += ["", "## After the merge", "",
          "1. `supabase-rekey.yml` with `alias_map_path` = `kb/misfile_remint_out/%s/apply/alias_map.json`, before the "
          "next cron's curation sync." % DATE,
          "2. `kb/migrations/%s.sql` runs through `supabase-migrate.yml`." % MIGRATION_STEM if plan["discipline_fixes"]
          else "2. No migration: no live discipline row disagrees with its target.",
          "3. One live SELECT on the receipt: no kb_curation row left on an old id, and the discipline row(s) read back.", ""]
    return "\n".join(L)


def write_outputs(plan, root=ROOT, applied=None):
    d = out_dir(root)
    os.makedirs(d, exist_ok=True)
    er.dump(os.path.join(d, "alias_map.json"), alias_doc(plan, applied))
    with open(os.path.join(d, "mid_forwarding.csv"), "w", encoding="utf-8") as f:
        f.write(forwarding_csv(plan))
    with open(os.path.join(d, "fresh_read.sql"), "w", encoding="utf-8") as f:
        f.write(fresh_read_sql(plan))
    with open(os.path.join(d, "report.md"), "w", encoding="utf-8") as f:
        f.write(report(plan, applied))
    if not plan["discipline_fixes"]:      # nothing live disagrees, so no migration is written (S862)
        return d
    a, r = migrations(plan)
    mig = os.path.join(root, "kb", "migrations")
    with open(os.path.join(mig, MIGRATION_STEM + ".sql"), "w", encoding="utf-8") as f:
        f.write(a)
    with open(os.path.join(mig, MIGRATION_STEM + "_rollback.sql"), "w", encoding="utf-8") as f:
        f.write(r)
    return d


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument("--apply", action="store_true")
    ap.add_argument("--fresh-read", help="live kb_curation rows from apply/fresh_read.sql")
    ap.add_argument("--rollback", action="store_true")
    ap.add_argument("--rekey-skyview", action="store_true")
    a = ap.parse_args(argv)
    d = out_dir()
    rpath = os.path.join(d, "alias_map.json")
    receipt = json.load(open(rpath, encoding="utf-8")) if os.path.exists(rpath) else None
    if a.rollback:
        with open(os.path.join(d, "rollback.json"), encoding="utf-8") as f:
            before = json.load(f)
        docs = er.load_docs()
        for name, delta in before["docs"].items():
            er.dump(os.path.join(HERE, er.FILES[name]), cra.undo_delta(docs[name], delta))
        print("ROLLED BACK the five identity files from %s" % _rel(os.path.join(d, "rollback.json")))
        return 0
    if a.rekey_skyview:
        if not (receipt and receipt.get("_applied_at")):
            sys.exit("--rekey-skyview needs the APPLIED receipt")
        done = er.rekey_skyview({k: v["new_id"] for k, v in receipt["aliases"].items()})
        print("SkyView re-keyed: %s" % done)
        return 0
    if receipt and receipt.get("_applied_at"):
        sys.exit("the receipt is APPLIED: the plan is not rebuilt over it (--rollback first to rebuild)")
    plan, docs = build()
    for k, v in plan["validation"].items():
        print("  %s: %s" % (k, "ok" if v.get("pass") else "FAIL " + json.dumps(v)[:300]))
    if not a.apply:
        write_outputs(plan)
        print("PLAN - %d moves, %d discipline row(s); wrote %s/ and kb/migrations/%s{,_rollback}.sql"
              % (len(plan["alias"]), len(plan["discipline_fixes"]), _rel(d), MIGRATION_STEM))
        return 0 if all(v.get("pass") for v in plan["validation"].values()) else 1
    if not a.fresh_read:
        sys.exit("--apply needs --fresh-read")
    if not receipt:
        sys.exit("--apply needs the reviewed plan's receipt: run without --apply first")
    plan["validation"]["P1b_matches_the_receipt"] = {"pass": receipt["aliases"] == alias_doc(plan)["aliases"]}
    plan["validation"]["P3_fresh_read"] = er.fresh_read_check(cra.read_fresh(a.fresh_read),
                                                              docs["curation"]["curations"], plan)
    bad = [k for k, v in plan["validation"].items() if not v.get("pass")]
    if bad:
        sys.exit("APPLY BLOCKED - " + ", ".join(bad) + ": " + json.dumps({k: plan["validation"][k] for k in bad})[:800])
    before = er.load_docs()
    pre_art = sum(1 for x in before["articulations"].get("articulations", []) if x.get("course_id") in plan["alias"])
    after, counts = apply(er.load_docs(), plan)
    gates = post_gates(before, after, plan, pre_art)
    plan["validation"].update(gates)
    if not all(g["pass"] for g in gates.values()):
        sys.exit("APPLY BLOCKED - the post gates: " + json.dumps(gates)[:800])
    with open(os.path.join(d, "rollback.json"), "w", encoding="utf-8") as f:
        json.dump({"_about": "The before-values of every entry the misfiled-subject re-mint (%s) changed in the five "
                             "identity files, keyed by file, section and entry (null: the entry did not exist). "
                             "`python3 kb/_misfile_remint_apply.py --rollback` restores them; git history holds the "
                             "files byte for byte." % SESSION,
                   "docs": {name: cra.delta_of(before[name], after[name]) for name in er.FILES}},
                  f, ensure_ascii=False, separators=(",", ":"))
        f.write("\n")
    for name in er.FILES:
        er.dump(os.path.join(HERE, er.FILES[name]), after[name])
    plan["applied"] = {"at": DATE, "counts": dict(counts)}
    write_outputs(plan, applied=DATE)
    print("APPLIED - %s. Next: register %s in kb/alias_chain.py ALIAS_MAPS, run kb/_post_apply_chain.py, "
          "`--rekey-skyview` and the era-keyed flag builders (%s); after the merge, supabase-rekey.yml and the migration."
          % (dict(counts), _rel(rpath), ", ".join(FLAG_BUILDERS)))
    return 0


if __name__ == "__main__":
    sys.exit(main())
