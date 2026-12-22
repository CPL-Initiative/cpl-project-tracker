#!/usr/bin/env python3
"""The 235 ready misfile moves, S862: the plan Sam approved on 2026-12-22 (Rule 7). It moves nothing itself.

Three reads agree on 235 of the 365 weaker misfile flags (kb/_misfile_joint_read.py, S861). Sam, in session 2026-12-22:
"Execute all 235 rows in the `ready` group". The other 130 wait for his ruling. The apply is kb/_misfile_ready_apply.py.

THE MEMBER CHECK (Sam, 2026-12-19, "Build with the check") applies here too: kb/remint_dryrun/s862_member_check.json
records a read of every member course (code, title, description where the title leaves doubt) of all 235. The planner is
kb/_misfile_remint_dryrun.py compute_plan, with the same holds: a person's row, a target with split codes, a mixed group.
Five of the 235 would be held by one of those; his ruling names all 235, so RULED carries them, each with what it keeps.

Four Addiction Studies courses already carry the right discipline through a bot's row while the id still reads COUN.
They are planned too (rekey_same), so the family moves together.

  kb/remint_dryrun/s862_ready_plan.json   per M-ID: before, after, status, the would-be id
  kb/remint_dryrun/s862_ready_report.md   the same, to read

The ids are a snapshot: a load or a re-mint in between can take a slot. Rerun this before an apply, which is a separate
script and a separate go.

    python3 kb/_misfile_ready_dryrun.py
"""
import json
import os
import sys
from collections import Counter

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import _misfile_remint_dryrun as dry  # noqa: E402  (compute_plan, load)

D = os.path.join(HERE, "remint_dryrun")
JOINT = os.path.join(D, "s861_misfile_recommendations.json")
CHECK = os.path.join(D, "s862_member_check.json")
PLAN = os.path.join(D, "s862_ready_plan.json")
REPORT = os.path.join(D, "s862_ready_report.md")
ASK = "Sam, in session 2026-12-22 (S862): 'Execute all 235 rows in the `ready` group'"
RULED = {
    "ARTS M1096": {"why": "mixed: Evergreen Valley's DESGN 31 Design Modelmaking sits beside two interior design courses; "
                          "the group moves whole and that course is a later split"},
    "CNST M1133": {"why": "mixed: Victor Valley's CT 119 Load Calculations and Circuit Design sits beside an air "
                          "conditioning course; the group moves whole and that course is a later split"},
    "ITIS M1123": {"why": "Sam's own title save moves with it, unchanged"},
    "ITIS M1124": {"why": "Sam's own title save moves with it, unchanged"},
    "EDUC M1057": {"why": "Kinesiology uses ATHL and KINE; KINE, as the 2026-12-21 split used", "code": "KINE"},
}


def flags_of(joint):
    """The ready rows as the planner's flags. The confidence is the session's own."""
    return [{"mid": r["mid_today"], "title": r["title"], "belongs_in": r["subject"][0], "confidence": r["confidence"],
             "why": r["reason"]} for r in joint["rows"] if r["group"] == "ready"]


def build():
    joint, docs = dry.load(JOINT), dry.er.load_docs()
    plan = dry.compute_plan(docs["courses"]["courses"], docs["singletons"]["courses"], docs["curation"]["curations"],
                            dry.load(dry.SEED)["disciplines"], flags_of(joint), dry.rec.load_id_reservations(),
                            vacated=dry.er.ever_minted_ids(), drawn=dry.er.skyview_ids(),
                            checks=dry.load(CHECK)["checks"], min_confidence=joint["ready_at"], rekey_same=True, ruled=RULED)
    return {**plan, "ask": ASK, "date": "2026-12-22"}


def report(plan):
    mv, st = plan["moves"], Counter(v["status"] for v in plan["moves"].values())
    L = ["# The 235 ready misfile moves: the approved plan (S862, 2026-12-22)", "",
         "%s. Each course below was read as misfiled by all three readers, then every member course "
         "was read. The apply's own record is `kb/misfile_remint_out/2026-12-22/apply/`." % ASK, "", "## Totals", ""]
    L += ["- %s: %d" % kv for kv in sorted(st.items())]
    L += ["- keep their number: %d; take the next free number: %d" % (len(plan["alias"]) - plan["gapfilled"], plan["gapfilled"]),
          "", "## Checks", ""]
    L += ["- %s: %s" % (k, "pass" if v["pass"] else "FAIL " + json.dumps(v)) for k, v in plan["validation"].items()]
    L += ["", "## Moved on Sam's ruling, past a hold", ""]
    L += ["- %s %s: %s" % (k, mv[k]["title"], v["why"]) for k, v in RULED.items() if k in mv]
    L += ["", "## Held", "", "| M-ID | Title | Target | Status | Why |", "|---|---|---|---|---|"]
    for k, v in sorted(mv.items()):
        if v["status"] != "planned":
            L.append("| %s | %s | %s | %s | %s |" % (k, v["title"], v["discipline_after"], v["status"],
                                                    v.get("member_check") or "; ".join(v["person"]) or "the target has split codes"))
    L += ["", "## Planned", "", "| M-ID | Title | From | To | New id | How | Confidence |", "|---|---|---|---|---|---|---|"]
    for k, v in sorted(mv.items()):
        if v["status"] == "planned":
            L.append("| %s | %s | %s | %s | %s | %s | %s |" % (k, v["title"], v["discipline_before"], v["discipline_after"],
                                                              v["new_id"], v["how"], v["confidence"]))
    return "\n".join(L) + "\n"


def plan_doc(plan):
    return {"_status": "The approved plan (S862). The apply is kb/_misfile_ready_apply.py.",
            "_generated_by": "kb/_misfile_ready_dryrun.py",
            **{k: plan[k] for k in ("ask", "date", "min_confidence", "validation", "alias", "moves")}}


def main():
    plan = build()
    dry.er.dump(PLAN, plan_doc(plan))
    with open(REPORT, "w", encoding="utf-8") as f:
        f.write(report(plan))
    print("DRY RUN -", dict(Counter(v["status"] for v in plan["moves"].values())), plan["gapfilled"], "gap-filled")
    bad = [k for k, v in plan["validation"].items() if not v["pass"]]
    print("checks:", "all pass" if not bad else bad)
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
