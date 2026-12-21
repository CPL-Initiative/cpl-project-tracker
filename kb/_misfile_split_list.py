#!/usr/bin/env python3
"""Re-mint step 4 (S849): the split list for the misfile groups the S842 dry run held. DRY RUN, nothing applied.

Sam, 2026-12-19 (r-remint-moves-only-agreeing-groups-sam-2026-12-19): "Build with the check." A misfiled-subject
re-mint moves a group only when every member course agrees; mixed groups are held for a split. The S842 dry run
(kb/_misfile_remint_dryrun.py, applied for its 123 whole moves in S843) held 49 groups:

  held_mixed (19)        member courses of two or more subjects under one id: each member is placed by its own
                         local subject and title (PLACE below), so the group splits into one part per subject.
  held_no_code (26)      the target is an umbrella with per-subject codes (Kinesiology: KINE or ATHL; Foreign
                         Languages: SPAN; Agricultural Production: AGPS): the code is picked for the group.
  held_wrong_target (2)  the member check read the course as rightly filed: no move.
  held_person (2)        a person's own curation names the id: it stays as curated (person-settled wins).

Each placement carries its reason in plain words. TOP is never the deciding signal (CLAUDE.md Rule 7): a member is
placed by its local subject code and its title. Units never split an identity and play no part. The part whose
subject is the group's current one keeps the id; where none is, the apply (kb/_content_remint_apply.py's split, under
the re-mint playbook) gives each part its id. Writes kb/remint_dryrun/s849_split_list.json and .md.

    python3 kb/_misfile_split_list.py           # write the list
    python3 kb/_misfile_split_list.py --check   # fail when the committed list is stale or a member is unplaced
"""
import argparse
import json
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)
from _closest_mid import load_js  # noqa: E402

PLAN = os.path.join(HERE, "remint_dryrun", "s842_misfile_plan.json")
CANON = os.path.join(HERE, "discipline_canonical_subj4.json")
MEMBERS = os.path.join(ROOT, "unified_courses_members.js")
OUT = os.path.join(HERE, "remint_dryrun", "s849_split_list")

STAY = "stay"   # the member stays in the group's current subject
# PLACE: group id -> [(pattern on "SUBJECT NUMBER title", target code or STAY, reason)], first match wins.
PLACE = {
    "ARTS M1011": [(r"^(ART|ARTH) ", STAY, "an art history course"), (r"^DANC", "DANC", "a dance history course"),
                   (r"^MUS", "MUSI", "a music course"), (r"^PHOT", "PHOT", "a photography history course"),
                   (r"^THTR", "THTR", "a theater costume course")],
    "ARTS M1520": [(r"^ART ", STAY, "an art history course"), (r"^DRAMA", "THTR", "a theater history course")],
    "ARTS M1604": [(r"^ART ", STAY, "an art history course"), (r"^DNCE", "DANC", "a dance history course")],
    "ELEC M9054": [(r"^(ESL|ESLN)\b", "ESLN", "a noncredit ESL course"), (r"Spanish", "SPAN", "a high school Spanish course"),
                   (r"English", "ENGL", "a high school English course")],
    "MATH M1350": [(r"^FS ", "FTVE", "a film studies course"), (r"^MAT ", "MULT", "a multimedia visual effects course")],
    "HVAC M1002": [(r"Interiors", "AUTB", "custom auto interiors, an auto body course (a different course from the painting ones)"),
                   (r"Paint", "AUTB", "an auto custom painting course")],
    "MUSI M1586": [(r"^DANCE", "DANC", "a dance masterclass"), (r"^MUS ", STAY, "a music masterclass")],
    "ARTS M1075": [(r"^(ART|ETHS) G123", STAY, "Race and Ethnicity in American Art (cross-listed)"),
                   (r"^(ETHN|MUS) 150", "MUSI", "Race and Ethnicity in American Music"),
                   (r"^TA ", "THTR", "a theater performance course")],
    "ARTH M1035": [(r"^ARTH ", STAY, "an art history course"), (r"^DANC", "DANC", "a dance course")],
    "ARTH M1620": [(r"^(ARHI|ARTH|ART) ", STAY, "a Chicanx art history course"), (r"^Music", "MUSI", "a music course")],
    "CHEM M1088": [(r"Essential Math", "MATH", "a math skills course for engineers and scientists"),
                   (r"^PHY", "PHYS", "a physics course")],
    "EDUC M1053": [(r"^RECR ", "KINE", "a recreational activities skills course"),
                   (r"Adapted", "PEDS", "an adapted physical education course")],
    "ELEC M1097": [(r"Electricians", STAY, "an electrician apprenticeship course"), (r"Plumbers", "PLMB", "a plumber apprenticeship course")],
    "ELEC M1098": [(r"Electricians", STAY, "an electrician apprenticeship course"), (r"Plumbers", "PLMB", "a plumber apprenticeship course")],
    "ELEC M1099": [(r"Electricians", STAY, "an electrician apprenticeship course"), (r"Plumbers", "PLMB", "a plumber apprenticeship course")],
    "ELEC M9058": [(r"Math", "MATH", "an exit exam math preparation course"), (r"English", "ENGL", "an exit exam English preparation course")],
    "FASH M1136": [(r"^FASH ", STAY, "a fashion careers course"), (r"^NUTR ", "FDNT", "a nutrition course (its local subject is Nutrition)")],
    "HIST M1128": [(r"^HIS", STAY, "a California history and geography course"), (r"^GEOG ", "GEOG", "a field geography course")],
    "MANU M1016": [(r"^A S T ", "AUTO", "automotive air conditioning (Automotive Service Technology)"),
                   (r"^MET ", "HVAC", "building air conditioning"), (r"^A IND ", STAY, "industrial air conditioning")],
}
# The umbrella groups: one code for the whole group, and the reason.
UMBRELLA_PICK = {
    "ELEC M9003": ("SPAN", "high school Spanish"), "ELEC M9007": ("SPAN", "high school Spanish"),
    "ETHS M1251": ("ATHL", "intercollegiate lacrosse, an athletics course"),
    "POLS M1090": ("AGPS", "field and vegetable crops, a plant science course"),
    "FDNT M1013": ("AGPS", "plant nutrition, a plant science course"),
    "FDNT M1014": ("AGPS", "plant nutrition, a plant science course"),
    "EDUC M1056": ("KINE", "soccer theory; ATHL instead if it serves the intercollegiate team"),
}
UMBRELLA_DEFAULT = ("KINE", "a physical activity or outdoor skills course")


def code_of(m):
    return re.sub(r"\s+", " ", (m.get("n") or "").strip())


def build():
    plan = json.load(open(PLAN, encoding="utf-8"))["moves"]
    canon = json.load(open(CANON, encoding="utf-8"))["disciplines"]
    disc_of = {}
    for d, e in canon.items():
        if e.get("canonical_subj4"):
            disc_of.setdefault(e["canonical_subj4"], d)
        for u in e.get("umbrella_codes") or []:
            disc_of.setdefault(u, d)
    M = load_js(MEMBERS, "CPL_UC_MEMBERS")
    cols = M["colleges"]
    rows = M["members"]
    groups, unplaced = [], []
    for kind in ("held_mixed", "held_no_code", "held_wrong_target", "held_person"):
        for x in sorted((v for v in plan.values() if v["status"] == kind), key=lambda v: v["old_id"]):
            cid, here = x["old_id"], x["code_before"]
            g = {"id": cid, "kind": kind, "title": x["title"], "subject_now": x["discipline_before"], "code_now": here,
                 "s842_target": x["discipline_after"], "members": []}
            for m in rows.get(cid) or []:
                line = "%s %s" % (code_of(m), m.get("t") or "")
                to, why = here, None
                if kind == "held_mixed":
                    hit = next(((t, w) for p, t, w in PLACE.get(cid, []) if re.search(p, line.strip())), None)
                    if hit is None:
                        unplaced.append((cid, line))
                    else:
                        to, why = (here if hit[0] == STAY else hit[0]), hit[1]
                elif kind == "held_no_code":
                    to, why = UMBRELLA_PICK.get(cid, UMBRELLA_DEFAULT)
                elif kind == "held_wrong_target":
                    why = "the member check read it as rightly filed: %s" % (x.get("member_check") or "")
                else:
                    why = "a person's own curation names this id: " + "; ".join(x.get("person") or [])
                g["members"].append({"college": cols[m["c"]] if "c" in m else None, "course": code_of(m),
                                     "title": (m.get("t") or "").strip(), "to": to, "subject_to": disc_of.get(to), "why": why})
            parts = {}
            for mm in g["members"]:
                parts.setdefault(mm["to"], 0)
                parts[mm["to"]] += 1
            g["parts"] = [{"code": k, "subject": disc_of.get(k), "courses": n, "keeps_id": k == here} for k, n in sorted(parts.items())]
            g["action"] = ("stay" if kind in ("held_wrong_target", "held_person") else
                           "move whole" if len(parts) == 1 else "split into %d" % len(parts))
            groups.append(g)
    return {"_status": "DRY RUN, nothing applied (S849, re-mint step 4). Each held S842 group with a placement per member course.",
            "_generated_by": "kb/_misfile_split_list.py",
            "ruling": "r-remint-moves-only-agreeing-groups-sam-2026-12-19: mixed groups are held for a split",
            "counts": {k: sum(1 for g in groups if g["kind"] == k) for k in ("held_mixed", "held_no_code", "held_wrong_target", "held_person")},
            "member_courses": sum(len(g["members"]) for g in groups),
            "unplaced": unplaced, "groups": groups}


def report(doc):
    out = ["# The split list for the held misfile groups (DRY RUN, S849, re-mint step 4)", "",
           "Nothing is applied. Sam, 2026-12-19: mixed groups are held for a split. Each member course below is placed by "
           "its own local subject and title; TOP never decides. The part in the group's current subject keeps the id.", "",
           "Counts: " + ", ".join("%s %d" % (k.replace("held_", ""), v) for k, v in doc["counts"].items()) +
           "; %d member courses." % doc["member_courses"], ""]
    for g in doc["groups"]:
        out.append("## %s, %s (%s): %s" % (g["id"], g["title"], g["kind"].replace("held_", ""), g["action"]))
        out.append("")
        out.append("| College | Course | Title | To | Why |")
        out.append("|---|---|---|---|---|")
        for m in g["members"]:
            out.append("| %s | %s | %s | %s %s | %s |" % (m["college"], m["course"], m["title"], m["to"], m["subject_to"] or "",
                                                         m["why"] or ""))
        out.append("")
    return "\n".join(out) + "\n"


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument("--check", action="store_true")
    a = ap.parse_args(argv)
    doc = build()
    js = json.dumps(doc, indent=1, ensure_ascii=False) + "\n"
    md = report(doc)
    if doc["unplaced"]:
        print("UNPLACED member courses:", doc["unplaced"])
        return 1
    if a.check:
        stale = [p for p, t in ((OUT + ".json", js), (OUT + ".md", md))
                 if not os.path.exists(p) or open(p, encoding="utf-8").read() != t]
        print("stale: %s" % stale if stale else "the split list is current")
        return 1 if stale else 0
    for p, t in ((OUT + ".json", js), (OUT + ".md", md)):
        with open(p, "w", encoding="utf-8") as f:
            f.write(t)
    print(doc["counts"], doc["member_courses"], "member courses")
    return 0


if __name__ == "__main__":
    sys.exit(main())
