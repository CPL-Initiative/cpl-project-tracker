#!/usr/bin/env python3
"""Re-mint step 5 (S850): apply the split list for the misfile groups the S842 dry run held.

THE LIST is kb/remint_dryrun/s849_split_list.json (S849, #5202, built by kb/_misfile_split_list.py; nobody has edited
a placement since). It places every member course of the 49 held groups by its own local subject and title; TOP never
decides (Rule 7) and units never split an identity. The rulings it carries out: Sam, 2026-12-19, "Build with the
check" (r-remint-moves-only-agreeing-groups-sam-2026-12-19: a mixed group is held for a split, not moved whole).

WHAT THIS PASS DOES, by the list's kind:
  held_mixed (19)        The group splits into one part per placed code. The id stays with the courses its own title
                         names (decided S850; the list's "the current code keeps the id" mislabeled the hub cards,
                         whose bot display title names the leaving part), re-keyed onto that part's code when it
                         differs (keep the number when free); a bot's display title naming a leaving course is
                         deleted, so the kept card shows its own title. Every other
                         part: own member rows take a new id under the part's code; cards merged into the hub leave
                         with their part (the part's card with the hub's code, else the largest, becomes the home, and
                         the part's other cards point to it).
                         HVAC M1002 also splits by course within Auto Body: custom interiors keep the card, and the
                         custom painting courses take their own (the lane's open pick, decided S850).
  held_no_code (26)      The whole group re-keys onto the picked code (keep the number when free); cards merged into
                         it follow the re-key.
  held_wrong_target (2), held_person (2)  Nothing changes.

The apply reuses kb/_content_remint_apply.py's apply_plan (members move to their part, new records join, pointers
change, kb/_eths_remint.py re-keys the moving ids). Nothing here reads or writes Supabase: the pointer writes are a
guarded migration under kb/migrations/ applied after the merge through supabase-migrate.yml, and the id re-keys move
live rows with supabase-rekey.yml from the receipt.

    python3 kb/_misfile_split_apply.py                           # the plan -> kb/misfile_remint_out/2026-12-21/apply/
    python3 kb/_misfile_split_apply.py --apply --fresh-read <live.json>
    python3 kb/_misfile_split_apply.py --rekey-skyview           # after the apply, SkyView's point ids
    python3 kb/_misfile_split_apply.py --rollback                # the five files back from apply/rollback.json
Undo order: supabase-rekey.yml with apply/undo_rekey_map.json FIRST (the live ids back), then the _rollback.sql, then
--rollback; report.md step 4 spells it out.
"""
import argparse
import csv
import io
import json
import os
import re
import sys
from collections import defaultdict

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)
import _authority_recode_dryrun as rec  # noqa: E402  (Allocator, kept_number, load_id_reservations)
import _content_remint_apply as cra  # noqa: E402  (apply_plan, member_rows, children_of, post_gates, delta_of, ...)
import _eths_remint as er  # noqa: E402  (load_docs, dump, fresh_read_check, rekey_skyview, FILES)
import _mapped_remint as mr  # noqa: E402  (code_of)
import alias_chain as ac  # noqa: E402  (the one chain: imported, never restated)
from _flags import is_person  # noqa: E402
from _suggest_unclassified import load_js  # noqa: E402

DATE = "2026-12-21"
SESSION = "S850"
SCOPE = "misfile-split"
STAMP = "_misfile_split_from"
SPLIT_STAMP = "_misfile_split_part_from"
LIST = os.path.join(HERE, "remint_dryrun", "s849_split_list.json")
MIGRATION_STEM = "2026-12-21_s850_misfile_split_pointers"
OWN_RECEIPT = "kb/misfile_remint_out/%s/apply/alias_map.json" % DATE
GO = ("Sam, 2026-12-19 (r-remint-moves-only-agreeing-groups-sam-2026-12-19, 'Build with the check'): a mixed group is "
      "held for a split; the split list kb/remint_dryrun/s849_split_list.json (S849, #5202) places each member course")
FLAG_BUILDERS = ("kb/_build_not_applicable.py", "kb/_build_inactive_cards.py", "kb/_build_retired_cards.py",
                 "kb/_build_noncredit_mirror_pairs.py")
# A split by course inside one code (decided S850, the lane's open pick): (group, code) -> [(pattern on the title,
# label, reason)]; a member that matches none stays in the code's main part.
SUBPART = {
    ("HVAC M1002", "AUTB"): [(r"Paint", "custom painting",
                              "custom painting is a different course from custom interiors (the card's own title)")],
}


def out_dir(root=ROOT):
    return os.path.join(root, "kb", "misfile_remint_out", DATE, "apply")


def _rel(p):
    return os.path.relpath(p, ROOT).replace(os.sep, "/")


ROMAN = {"i": "1", "ii": "2", "iii": "3", "iv": "4"}


def norm(s):
    """A title for comparison: lower case, punctuation as spaces, a trailing roman numeral as its digit."""
    w = re.sub(r"[^a-z0-9]+", " ", (s or "").lower()).split()
    if w and w[-1] in ROMAN:
        w[-1] = ROMAN[w[-1]]
    return " ".join(w)


def nsp(s):
    return re.sub(r"\s+", " ", (s or "").strip())


def load_inputs(root=ROOT):
    docs = er.load_docs(os.path.join(root, "kb"))
    with open(LIST, encoding="utf-8") as f:
        sl = json.load(f)
    chain = [p for p in ac.ALIAS_MAPS if p != OWN_RECEIPT]
    vacated = set()
    for m in ac.load_maps(chain):
        for old, v in m.items():
            vacated.add(old)
            if ac.step(v):
                vacated.add(ac.step(v))
    return {"docs": docs, "list": sl, "vacated": vacated, "reservations": rec.load_id_reservations(),
            "members_js": load_js(os.path.join(root, "unified_courses_members.js")),
            "lookup": load_js(os.path.join(root, "coci_lookup_data.js"))}


def units_of(cid, docs, children):
    """(college, 'SUBJ NUM') -> ('own', row) or ('child', child id): every course the List shows on the card."""
    out = {}
    for m in cra.member_rows(cid, docs):
        out[(nsp(m.get("college")), nsp(mr.code_of(m)))] = ("own", m)
    for k in children.get(cid, []):
        for m in cra.member_rows(k, docs):
            out[(nsp(m.get("college")), nsp(mr.code_of(m)))] = ("child", k)
    return out


def part_key(g, m):
    for pat, label, why in SUBPART.get((g["id"], m["to"]), []):
        if re.search(pat, m["title"]):
            return (m["to"], label), why
    return (m["to"], ""), None


def build_plan(I):
    docs, sl = I["docs"], I["list"]
    courses, singletons = docs["courses"]["courses"], docs["singletons"]["courses"]
    cur = docs["curation"]["curations"]
    children = cra.children_of(cur)
    real = (set(courses) | set(singletons) | set(cur) | set((I["members_js"] or {}).get("members") or {})
            | {r[10] for r in (I["lookup"] or {}).get("rows") or [] if len(r) > 10 and r[10]})
    alloc = rec.Allocator(real | I["vacated"], I["reservations"])
    v = defaultdict(list)
    moves, splits, groups, pointers, held_pointers, manifest = {}, {}, {}, [], [], {}
    disc_fix_blocked, title_fixes = [], []

    def want_id(cid, code):
        want = rec.kept_number(cid, code)
        if alloc.free(want):
            alloc.taken.add(want)
            return want, "kept number"
        return alloc.place(cid, code, prefer_keep=False, reason="%s -> %s (%s)" % (cid, code, SCOPE))

    for g in sl["groups"]:
        cid, kind = g["id"], g["kind"]
        rec_ = courses.get(cid) or singletons.get(cid)
        if rec_ is None:
            v["V0_groups_stand"].append("%s is not in the catalog" % cid)
            continue
        if (cur.get(cid) or {}).get("merge_into"):
            v["V0_groups_stand"].append("%s is merged into %s" % (cid, cur[cid]["merge_into"]))
        if kind in ("held_wrong_target", "held_person"):
            groups[cid] = {"kind": kind, "action": "stays", "why": g["members"][0]["why"] if g["members"] else ""}
            continue
        if (cur.get(cid) or {}).get("discipline"):
            disc_fix_blocked.append(cid)   # a discipline row on the hub would hold the card under its old subject
        units = units_of(cid, docs, children)
        listed = {(nsp(m["college"]), nsp(m["course"])): m for m in g["members"]}
        if set(listed) != set(units):
            v["V1_list_matches_the_card"].append("%s: %s" % (cid, sorted(set(listed) ^ set(units))[:4]))
            continue
        # parts: key (code, label) -> {"members": own rows, "children": {child: [courses]}, "courses": [...]}
        parts = defaultdict(lambda: {"members": [], "children": defaultdict(list), "courses": [], "why": None})
        for key, m in listed.items():
            pk, why = part_key(g, m)
            p = parts[pk]
            p["courses"].append(m)
            p["why"] = p["why"] or why
            u = units[key]
            if u[0] == "own":
                row = u[1]
                p["members"].append({"college": row.get("college"), "code": mr.code_of(row),
                                     "control_number": row.get("control_number"), "discipline": m["subject_to"],
                                     "top_code": (row.get("top_code") or "").split(":")[0].strip(), "from": "split list"})
            else:
                p["children"][u[1]].append("%s (%s)" % (m["course"], m["college"]))
        for k, p in parts.items():
            for ch, cs in p["children"].items():
                # a merged card straddling two parts cannot leave whole
                others = [k2 for k2, p2 in parts.items() if k2 != k and ch in p2["children"]]
                if others:
                    v["V1b_cards_merged_in_do_not_straddle"].append("%s: %s in %s and %s" % (cid, ch, k, others))
        # THE KEEPER (decided S850, d-misfile-split-id-follows-its-title-s850): the id stays with the courses its own
        # title names. A card with member rows of its own was minted for them and its common_title is theirs; a hub
        # card with none has only its title. Where the title names no part alone, the part in the current code keeps
        # it, else the largest.
        title = norm(rec_.get("common_title"))
        named = [k for k, p in parts.items() if any(norm(m["title"]) == title for m in p["courses"])]
        if len(named) == 1:
            keeper, keeper_why = named[0], "the part holding the course that carries the card's own title keeps the id"
        elif (g["code_now"], "") in parts:
            keeper, keeper_why = (g["code_now"], ""), "the part in the group's current code keeps the id"
        else:
            keeper = sorted(parts, key=lambda k: (-len(parts[k]["courses"]), k))[0]
            keeper_why = "the largest part keeps the id (no part holds the card's own title alone)"
        # A bot's display title (unified_title) naming a course that leaves would mislabel the kept card: the row is
        # deleted and the card shows its own title. A person's title is never touched (held, listed).
        ut = (cur.get(cid) or {}).get("unified_title")
        if ut and len(parts) > 1 and not any(norm(m["title"]) == norm(ut) for m in parts[keeper]["courses"]):
            fix = {"course_id": cid, "before": ut, "after_shows": rec_.get("common_title"),
                   "reviewer_email": (cur.get(cid) or {}).get("reviewed_by"),
                   "reviewed_at": (cur.get(cid) or {}).get("reviewed_at")}
            (v["held_titles"] if is_person(fix["reviewer_email"]) else title_fixes).append(fix)
        kcode = keeper[0]
        subj = {m["to"]: m["subject_to"] for m in g["members"]}
        if kcode != g["code_now"]:
            new, how = want_id(cid, kcode)
            moves[cid] = {"old_id": cid, "title": rec_.get("common_title") or "", "discipline": subj[kcode], "route": kcode,
                          "discipline_before": rec_.get("discipline"), "new_id": new, "how": how,
                          "source": "minted" if cid in courses else "singleton",
                          "why": ("every course is %s: %s" % (subj[kcode], g["members"][0]["why"]) if len(parts) == 1
                                  else keeper_why)}
        out_parts = []
        for k in sorted(parts, key=lambda k: (k != keeper, -len(parts[k]["courses"]), k)):
            p = parts[k]
            code, label = k
            part = {"discipline": subj[code], "code": code, "label": label, "keeps_id": k == keeper,
                    "members": p["members"], "children": {c: sorted(x) for c, x in sorted(p["children"].items())},
                    "courses": len(p["courses"]), "why": p["why"]}
            if k == keeper:
                part["new_id"], part["how"] = (moves[cid]["new_id"] if cid in moves else cid), keeper_why
            elif p["members"]:
                part["new_id"], part["how"] = want_id(cid, code)
                part["how"] = "a new id for its own member rows (%s)" % part["how"]
            else:
                home = sorted(p["children"], key=lambda c: (c.split(" ")[0] != code, -len(p["children"][c]), c))[0]
                part["home"], part["new_id"] = home, home
                part["how"] = "the card merged in that carries the part's code becomes the home"
                if home.split(" ")[0] != code:
                    # no card of the part carries its code: the largest becomes the home and re-keys onto the code,
                    # so the part's card files under its own subject (an M-ID's prefix matches its discipline)
                    hr = courses.get(home) or singletons.get(home)
                    if (cur.get(home) or {}).get("discipline"):
                        disc_fix_blocked.append(home)
                    new, how = want_id(home, code)
                    moves[home] = {"old_id": home, "title": hr.get("common_title") or "", "discipline": subj[code],
                                   "route": code, "discipline_before": hr.get("discipline"), "new_id": new, "how": how,
                                   "source": "minted" if home in courses else "singleton",
                                   "why": "the home of the %s part of %s; no card of the part carries %s" % (
                                       subj[code], cid, code)}
                    part["new_id"] = new
                    part["how"] = "the largest card merged in becomes the home and re-keys onto %s" % code
            if not part["keeps_id"]:
                for c in sorted(p["children"]):
                    was = cur.get(c) or {}
                    home = part.get("home", part["new_id"])
                    ptr = {"course_id": c, "op": "delete" if c == home else "update", "before": cid,
                           "after": None if c == home else home, "card": cid,
                           "discipline": part["discipline"], "reviewer_email": was.get("reviewed_by"),
                           "reviewed_at": was.get("reviewed_at")}
                    (held_pointers if is_person(was.get("reviewed_by")) else pointers).append(ptr)
            out_parts.append(part)
        manifest[cid] = [dict(m, part="%s%s" % (m["to"], " (%s)" % pk[1] if pk[1] else ""),
                              new_id=next(q["new_id"] for q in out_parts if (q["code"], q["label"]) == pk))
                         for m in g["members"] for pk in [part_key(g, m)[0]]]
        groups[cid] = {"kind": kind, "action": "move whole" if len(parts) == 1 else "split into %d" % len(parts),
                       "parts": out_parts}
        if any(p["members"] for p in out_parts if not p["keeps_id"]):
            splits[cid] = {"source": "%s, %s" % (SESSION, "the split list"), "kept_discipline": subj[kcode],
                           "parts": [dict(p, members=p["members"]) for p in out_parts]}
    alias = {k: x["new_id"] for k, x in moves.items()}
    new_split_ids = [p["new_id"] for s in splits.values() for p in s["parts"] if not p["keeps_id"] and p["members"]]
    new_ids = list(alias.values()) + new_split_ids
    stamped = sorted({r.get(STAMP) or r.get(SPLIT_STAMP) for r in list(courses.values()) + list(singletons.values())
                      if r.get(STAMP) or r.get(SPLIT_STAMP)})
    after = list_after(docs, pointers, moves, splits)
    expect_mismatch = []
    for cid, gg in groups.items():
        for p in gg.get("parts", []):
            at = cid if p["keeps_id"] else p.get("home", p["new_id"])
            if after.get(at, 0) < p["courses"]:
                expect_mismatch.append((cid, p["code"], p["label"], p["new_id"], p["courses"],
                                        after.get(p["new_id"], 0)))
    validation = {
        "V0_groups_stand": {"pass": not v["V0_groups_stand"], "problems": v["V0_groups_stand"]},
        "P0_not_applied": {"pass": not stamped, "stamped_from": stamped},
        "V1_list_matches_the_card": {"pass": not v["V1_list_matches_the_card"], "problems": v["V1_list_matches_the_card"]},
        "V1b_cards_merged_in_do_not_straddle": {"pass": not v["V1b_cards_merged_in_do_not_straddle"],
                                                "problems": v["V1b_cards_merged_in_do_not_straddle"]},
        "V2_new_ids_unique_and_free": {"pass": all(new_ids) and len(set(new_ids)) == len(new_ids)
                                       and not (set(new_ids) & (real | I["vacated"])), "new_ids": sorted(new_ids)},
        "V3_code_follows_the_part": {"pass": all(x["new_id"].split(" ")[0] == x["route"] for x in moves.values())
                                     and all(p["new_id"].split(" ")[0] == p["code"] for gg in groups.values()
                                             for p in gg.get("parts", []))},
        "V4_no_discipline_row_on_a_moving_hub": {"pass": not disc_fix_blocked, "ids": disc_fix_blocked},
        "V5_no_persons_pointer": {"pass": not held_pointers, "held": [p["course_id"] for p in held_pointers]},
        "V6_each_part_lands_whole": {"pass": not expect_mismatch, "problems": expect_mismatch[:10]},
        "V7_no_persons_title": {"pass": not v["held_titles"], "held": v["held_titles"]},
    }
    return {"date": DATE, "scope": SCOPE, "go": GO, "list": _rel(LIST), "moves": moves, "updates": {}, "held": [],
            "alias": alias, cra.SPLITS_FIELD: splits, "groups": groups, "manifest": manifest, "pointers": pointers,
            "held_pointers": held_pointers, "title_fixes": title_fixes, "cross_lists": [], "gapfilled": alloc.gapfilled, "validation": validation}


def list_after(docs, pointers, moves, splits):
    """id -> courses the List shows after the pass (own rows plus every card merged in), keyed by the pre-move id
    for a moving hub."""
    cur = docs["curation"]["curations"]
    ptr = {k: (x.get("merge_into") if isinstance(x, dict) else None) for k, x in cur.items()}
    for p in pointers:
        ptr[p["course_id"]] = p["after"]
    own = defaultdict(int)
    for k in set(docs["courses"]["courses"]) | set(docs["singletons"]["courses"]):
        own[k] = len(cra.member_rows(k, docs))
    for cid, s in splits.items():
        for p in s["parts"]:
            if p["members"]:
                if p["keeps_id"]:
                    own[cid] = len(p["members"])
                else:
                    own[p["new_id"]] = len(p["members"])
    out = defaultdict(int)
    for k, n in own.items():
        root, seen = k, set()
        while ptr.get(root) and root not in seen:
            seen.add(root)
            root = ptr[root]
        out[root] += n
    return out


def apply_plan(docs, plan):
    """The display-title fixes on the overlay, then kb/_content_remint_apply.py's apply_plan under this pass's
    stamps (it copies the docs first, so the caller's docs stay the before-image)."""
    import copy
    docs = copy.deepcopy(docs)
    cur = docs["curation"]["curations"]
    for t in plan["title_fixes"]:
        e = cur.get(t["course_id"])
        if not isinstance(e, dict) or e.get("unified_title") != t["before"]:
            raise SystemExit("APPLY BLOCKED: the overlay's unified_title on %s is not the plan's" % t["course_id"])
        e.pop("unified_title")
        if not [k for k in e if not k.startswith("reviewed")]:
            cur.pop(t["course_id"])
    saved = (cra.STAMP, cra.SPLIT_STAMP, cra.SESSION, cra.SCOPE)
    cra.STAMP, cra.SPLIT_STAMP, cra.SESSION, cra.SCOPE = STAMP, SPLIT_STAMP, SESSION, SCOPE
    try:
        return cra.apply_plan(docs, plan)
    finally:
        cra.STAMP, cra.SPLIT_STAMP, cra.SESSION, cra.SCOPE = saved


def alias_doc(plan, applied=None):
    aliases = {}
    for cid, g in sorted(plan["groups"].items()):
        if "parts" not in g:
            continue
        e = {"new_id": plan["alias"].get(cid, cid), "route": (plan["moves"].get(cid) or {}).get("route", cid.split(" ")[0])}
        if cid in plan["moves"]:
            e["discipline"] = plan["moves"][cid]["discipline"]
        if len(g["parts"]) > 1:
            e[cra.SPLITS_FIELD] = [{"part": p["discipline"] + (" (%s)" % p["label"] if p["label"] else ""),
                                    "new_id": p["new_id"], "is_plurality": p["keeps_id"], "route": p["code"],
                                    "discipline": p["discipline"], "members": len(p["members"]),
                                    "cards_merged_in": sorted(p["children"])} for p in g["parts"]]
        aliases[cid] = e
    # The homes a split re-keys onto their part's code are moves outside any group (COBIx on #5204): without them the
    # live re-key would leave the pointers the migration writes at the home's old id.
    for cid, x in sorted(plan["moves"].items()):
        if cid not in aliases:
            aliases[cid] = {"new_id": x["new_id"], "route": x["route"], "discipline": x["discipline"],
                            "home_of": x["why"]}
    aliases = dict(sorted(aliases.items()))
    return {"_status": "The misfile split (%s, re-mint step 5) old->new alias (receipt + rollback inverse) - %s"
                       % (SESSION, "APPLIED" if applied else "DRY RUN, not applied"),
            "_at": plan["date"], "_scope": [SCOPE], "_go": GO, "_count": len(aliases),
            "_note": "A re-key maps old -> new and keeps the number where free. A split id that stays maps to itself; "
                     "its other parts ride in `splits` (a new id for own member rows, or the home card merged in), so "
                     "a stored id resolves to the kept part through kb/alias_chain.py.",
            **({"_applied_at": applied} if applied else {}), "aliases": aliases}


def forwarding_csv(plan):
    f = io.StringIO()
    w = csv.writer(f, lineterminator="\n")
    w.writerow(["old_mid", "new_mid", "reason", "date"])
    for k, x in sorted(plan["moves"].items()):
        w.writerow([k, x["new_id"], "%s: %s -> %s" % (SCOPE, k.split(" ")[0], x["route"]), plan["date"]])
    for cid, g in sorted(plan["groups"].items()):
        for p in g.get("parts", []):
            if not p["keeps_id"]:
                w.writerow([cid, p["new_id"], "%s: split, the %s part" % (SCOPE, p["discipline"]), plan["date"]])
    return f.getvalue()


def migrations(plan):
    """(apply SQL, rollback SQL): the pointer writes, each a bot's row guarded on its value and reviewer."""
    ptr = plan["pointers"]
    A = ["-- declared-rows: public.kb_curation %d" % (len(ptr) + len(plan["title_fixes"])),
         "-- The misfile split (%s, re-mint step 5): the kb_curation pointer writes of %s." % (SESSION, SCOPE),
         "-- %s." % GO,
         "-- Applied after the merge (supabase-migrate.yml from kb/migrations/.apply), in the same cron window as",
         "-- supabase-rekey.yml with kb/misfile_remint_out/%s/apply/alias_map.json. Plan: the same folder's plan.json." % plan["date"],
         "-- A card merged into a split hub leaves with its part: it becomes the part's home (its merge_into row",
         "-- deleted) or points to the home. Every row is a bot's; each statement is guarded on its value and",
         "-- reviewer and raises when the row differs, so nothing is written from a stale read.",
         "-- A bot's display title (unified_title) on a kept card that names a course which left is deleted, so the",
         "-- card shows its own title. Run this BEFORE supabase-rekey.yml: every guard names the pre-re-key id.",
         "-- Privacy (Rule 10 a3): course ids and pointers only.",
         "-- ROLLBACK: kb/migrations/%s_rollback.sql" % MIGRATION_STEM, ""]
    R = ["-- The rollback of kb/migrations/%s.sql: every pointer back to its hub." % MIGRATION_STEM, ""]
    for p in ptr:
        g = ("course_id = %s and field = 'merge_into' and value = %s and reviewer_email = %s"
             % (cra.sql_str(p["course_id"]), cra.sql_str(p["before"]), cra.sql_str(p["reviewer_email"])))
        if p["op"] == "update":
            A.append("do $$ begin update public.kb_curation set value = %s where %s; if not found then raise exception "
                     "'stale pointer %s'; end if; end $$;" % (cra.sql_str(p["after"]), g, p["course_id"]))
            R.append("update public.kb_curation set value = %s where course_id = %s and field = 'merge_into' and value = %s;"
                     % (cra.sql_str(p["before"]), cra.sql_str(p["course_id"]), cra.sql_str(p["after"])))
        else:
            A.append("do $$ begin delete from public.kb_curation where %s; if not found then raise exception "
                     "'stale pointer %s'; end if; end $$;" % (g, p["course_id"]))
            R.append("insert into public.kb_curation (course_id, field, value, reviewer_email, reviewed_at) values "
                     "(%s, 'merge_into', %s, %s, %s) on conflict do nothing;"
                     % (cra.sql_str(p["course_id"]), cra.sql_str(p["before"]), cra.sql_str(p["reviewer_email"]),
                        cra.sql_str(p["reviewed_at"]) + "::timestamptz" if p.get("reviewed_at") else "now()"))
    for t in plan["title_fixes"]:
        A.append("do $$ begin delete from public.kb_curation where course_id = %s and field = 'unified_title' and value = %s "
                 "and reviewer_email = %s; if not found then raise exception 'stale title %s'; end if; end $$;"
                 % (cra.sql_str(t["course_id"]), cra.sql_str(t["before"]), cra.sql_str(t["reviewer_email"]), t["course_id"]))
        R.append("insert into public.kb_curation (course_id, field, value, reviewer_email, reviewed_at) values "
                 "(%s, 'unified_title', %s, %s, %s) on conflict do nothing;"
                 % (cra.sql_str(t["course_id"]), cra.sql_str(t["before"]), cra.sql_str(t["reviewer_email"]),
                    cra.sql_str(t["reviewed_at"]) + "::timestamptz" if t.get("reviewed_at") else "now()"))
    A += ["", "-- Read back: expect 0 rows (no pointer left on its old hub):",
          "--   select course_id, value from public.kb_curation where field = 'merge_into' and (course_id, value) in (%s);"
          % ", ".join("(%s, %s)" % (cra.sql_str(p["course_id"]), cra.sql_str(p["before"])) for p in ptr[:3]) + " ..."]
    return "\n".join(A) + "\n", "\n".join(R) + "\n"


def fresh_read_sql(plan):
    ids = sorted(set(plan["alias"]) | set(plan[cra.SPLITS_FIELD]) | {p["course_id"] for p in plan["pointers"]}
                 | {cid for cid, g in plan["groups"].items() if "parts" in g})
    arr = ",\n    ".join(cra.sql_str(i) for i in ids)
    return ("-- The misfile split (%s): the fresh read P3 needs. One SELECT, one JSON value; save it as live.json\n"
            "-- and pass it as --fresh-read.\n"
            "with ids(id) as (select unnest(array[\n    %s\n]))\n"
            "select coalesce(json_agg(json_build_object('course_id', k.course_id, 'field', k.field, 'value', k.value,\n"
            "                                           'reviewer_email', k.reviewer_email) order by k.course_id, k.field),\n"
            "                '[]'::json)\n"
            "from public.kb_curation k\n"
            "where k.course_id in (select id from ids)\n"
            "   or (k.field in ('merge_into', 'honors_of') and k.value in (select id from ids));\n" % (SESSION, arr))


def report(plan, applied=None):
    v = plan["validation"]
    L = ["# The misfile split: the plan%s (%s, re-mint step 5)" % (" and its apply" if applied else "", plan["date"]), "",
         "%s. Written by `kb/_misfile_split_apply.py` from `%s`." % (GO, plan["list"]), "", "## Gates", ""]
    L += ["- **%s**: %s" % (k, "pass" if x.get("pass") else "FAIL " + json.dumps({a: b for a, b in x.items() if a != "pass"})[:300])
          for k, x in v.items()]
    mv = plan["moves"]
    L += ["", "## Re-keys (%d)" % len(mv), "", "| Old id | New id | How | Title | Subject before | Subject | Why |",
          "|---|---|---|---|---|---|---|"]
    L += ["| %s | %s | %s | %s | %s | %s | %s |" % (k, x["new_id"], x["how"], x["title"], x["discipline_before"],
                                                    x["discipline"], x["why"]) for k, x in sorted(mv.items())]
    L += ["", "## Splits", ""]
    for cid, g in sorted(plan["groups"].items()):
        if len(g.get("parts", [])) < 2:
            continue
        L += ["### %s (%s)" % (cid, g["action"]), ""]
        for p in g["parts"]:
            ms = "; ".join("%s %s" % (m["college"], m["code"]) for m in p["members"]) or "none"
            ch = "; ".join("%s: %s" % (k, ", ".join(x)) for k, x in p["children"].items()) or "none"
            L.append("- **%s%s** -> `%s` (%s). Own rows: %s. Cards merged in: %s." % (
                p["discipline"], " (%s)" % p["label"] if p["label"] else "", p["new_id"], p["how"], ms, ch))
        L.append("")
    L += ["## Unchanged", ""]
    L += ["- %s (%s): %s" % (cid, g["kind"].replace("held_", ""), g["why"]) for cid, g in sorted(plan["groups"].items())
          if "parts" not in g]
    L += ["", "## Pointers (%d to write)" % len(plan["pointers"]), ""]
    L += ["- %s: %s %s -> %s (%s)" % (p["course_id"], p["op"], p["before"], p["after"] or "its own card", p["discipline"])
          for p in plan["pointers"]]
    L += ["", "## Display titles removed (%d)" % len(plan["title_fixes"]), ""]
    L += ["- %s: the bot's title %r named a course that leaves; the card shows %r" % (t["course_id"], t["before"], t["after_shows"])
          for t in plan["title_fixes"]]
    L += ["", "A hub that keeps the id with no own rows keeps its record's counts; the nightly build reads the List.", "",
          "## The apply, in one cron window (after COBIx's No blockers and the merge)", "",
          "1. In this PR: the five identity files re-keyed and split, the receipt registered in `kb/alias_chain.py` "
          "ALIAS_MAPS, `kb/_post_apply_chain.py` run, SkyView re-keyed and the era-keyed flag files rebuilt.",
          "2. After the merge: the migration first (`kb/migrations/.apply` names it, so supabase-migrate.yml applies it on main), then dispatch `supabase-rekey.yml` with `alias_map_path=kb/misfile_remint_out/%s/apply/alias_map.json`, "
          "once it reads applied (its guards name the pre-re-key ids): `kb/migrations/%s.sql`." % (plan["date"], MIGRATION_STEM),
          "3. Dispatch the daily build; one live SELECT on the receipt shows the rows (Done means live).",
          "4. Undo, in this order: (a) dispatch `supabase-rekey.yml` with `alias_map_path=kb/misfile_remint_out/%s/apply/undo_rekey_map.json` "
          "(every re-key read right to left, new id back to old, keys and merge_into values alike), so the live rows stand on the ids "
          "the rollback's guards name; (b) apply `kb/migrations/%s_rollback.sql`, which puts every pointer back on its hub and the "
          "bot titles back; (c) `python3 kb/_misfile_split_apply.py --rollback` restores the five files from `apply/rollback.json`; "
          "(d) drop the map from ALIAS_MAPS." % (plan["date"], MIGRATION_STEM), ""]
    return "\n".join(L)


def undo_rekey_doc(aliases_doc):
    """The live re-keys read right to left (new -> old), in the shape supabase-rekey.yml reads. A hub mapped to itself
    moves nothing and is left out. Never registered in ALIAS_MAPS: it exists only to undo the live re-key."""
    inv = {}
    for old, v in sorted(aliases_doc["aliases"].items()):
        new = v["new_id"]
        if new and new != old:
            assert new not in inv, "two old ids re-key onto %s: no undo is well defined" % new
            inv[new] = {"new_id": old, "undoes": "%s -> %s" % (old, new)}
    return {"_status": "The undo of the misfile split's live re-keys (%s): run supabase-rekey.yml with this file BEFORE "
                       "kb/migrations/%s_rollback.sql" % (SESSION, MIGRATION_STEM),
            "_count": len(inv), "aliases": inv}


def write_outputs(plan, root=ROOT, applied=None):
    d = out_dir(root)
    os.makedirs(d, exist_ok=True)
    er.dump(os.path.join(d, "plan.json"), plan)
    adoc = alias_doc(plan, applied)
    er.dump(os.path.join(d, "alias_map.json"), adoc)
    er.dump(os.path.join(d, "undo_rekey_map.json"), undo_rekey_doc(adoc))
    er.dump(os.path.join(d, "split_manifest.json"), {"_status": "member-level split manifest" + (" - APPLIED" if applied else ""),
                                                     "_at": plan["date"], "members": plan["manifest"]})
    for name, text in (("mid_forwarding.csv", forwarding_csv(plan)), ("fresh_read.sql", fresh_read_sql(plan)),
                       ("report.md", report(plan, applied))):
        with open(os.path.join(d, name), "w", encoding="utf-8") as f:
            f.write(text)
    a, r = migrations(plan)
    for stem, text in ((MIGRATION_STEM, a), (MIGRATION_STEM + "_rollback", r)):
        with open(os.path.join(root, "kb", "migrations", stem + ".sql"), "w", encoding="utf-8") as f:
            f.write(text)
    return d


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument("--apply", action="store_true")
    ap.add_argument("--fresh-read", help="live kb_curation rows from apply/fresh_read.sql (JSON list)")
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
        done = er.rekey_skyview({k: x["new_id"] for k, x in receipt["aliases"].items() if x["new_id"] != k})
        print("SkyView re-keyed: %s" % done)
        return 0
    if receipt and receipt.get("_applied_at"):
        sys.exit("the receipt is APPLIED: the plan is not rebuilt over it (--rollback first to rebuild)")
    I = load_inputs()
    plan = build_plan(I)
    for k, x in plan["validation"].items():
        print("  %s: %s" % (k, "ok" if x.get("pass") else "FAIL " + json.dumps(x)[:400]))
    if not a.apply:
        write_outputs(plan)
        print("PLAN - %d re-keys, %d split(s) with own rows, %d pointers; wrote %s/ and kb/migrations/%s{,_rollback}.sql"
              % (len(plan["alias"]), len(plan[cra.SPLITS_FIELD]), len(plan["pointers"]), _rel(d), MIGRATION_STEM))
        return 0 if all(x.get("pass") for x in plan["validation"].values()) else 1
    if not a.fresh_read:
        sys.exit("--apply needs --fresh-read")
    if not receipt:
        sys.exit("--apply needs the reviewed plan's receipt: run without --apply first")
    plan["validation"]["P1_matches_receipt"] = {"pass": receipt["aliases"] == alias_doc(plan)["aliases"]}
    hubs = {cid for cid, g in plan["groups"].items() if "parts" in g}
    plan["validation"]["P3_fresh_read"] = er.fresh_read_check(cra.read_fresh(a.fresh_read), I["docs"]["curation"]["curations"],
                                                              {"alias": {**{h: h for h in hubs}, **plan["alias"]}})
    bad = [k for k, x in plan["validation"].items() if not x.get("pass")]
    if bad:
        sys.exit("APPLY BLOCKED - " + ", ".join(bad) + ": " + json.dumps({k: plan["validation"][k] for k in bad})[:800])
    before = I["docs"]
    after, counts = apply_plan(before, plan)
    gates = cra.post_gates(before, after, plan)
    plan["validation"].update(gates)
    if not all(g["pass"] for g in gates.values()):
        sys.exit("APPLY BLOCKED - the post gates: " + json.dumps(gates)[:800])
    with open(os.path.join(d, "rollback.json"), "w", encoding="utf-8") as f:
        json.dump({"_about": "The before-values of every entry the misfile split (%s) changed in the five identity files, "
                             "keyed by file, section and entry (null: the entry did not exist). `python3 "
                             "kb/_misfile_split_apply.py --rollback` restores them; git history holds the files byte "
                             "for byte." % SESSION,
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
