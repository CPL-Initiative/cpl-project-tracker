#!/usr/bin/env python3
"""Re-mint step 5 (S850): the misfile split, applied from kb/remint_dryrun/s849_split_list.json.

Guards the failure modes, read from the committed identity files (no network):
  1  every course the split list places lands, through the overlay's pointers, on a card whose code is the code the
     list placed it under (a pointer left on the old hub would file it by the hub's code);
  2  the id stays with the courses its own title names: no kept card shows a bot display title (unified_title) that
     names a course which left it (the S849 hubs carried the leaving part's title);
  3  the groups the list holds (a person's curation, a wrongly targeted move) stand on their ids;
  4  the receipt is APPLIED and registered in kb/alias_chain.py ALIAS_MAPS, and the migration's guards name the
     pre-re-key ids (it runs before supabase-rekey.yml).
"""
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "kb"))
import _content_remint_apply as cra  # noqa: E402
import _course_subject_moves as csm  # noqa: E402
import _eths_remint as er  # noqa: E402
import _mapped_remint as mr  # noqa: E402
import _misfile_split_apply as msa  # noqa: E402
import alias_chain as ac  # noqa: E402

passed = failed = 0


def check(name, ok, detail=""):
    global passed, failed
    if ok:
        passed += 1
        print("PASS", name)
    else:
        failed += 1
        print("FAIL", name, detail)


def nsp(s):
    return re.sub(r"\s+", " ", (s or "").strip())


docs = er.load_docs()
cur = docs["curation"]["curations"]
courses, singletons = docs["courses"]["courses"], docs["singletons"]["courses"]
with open(msa.LIST, encoding="utf-8") as f:
    sl = json.load(f)
receipt_path = os.path.join(msa.out_dir(), "alias_map.json")
with open(receipt_path, encoding="utf-8") as f:
    receipt = json.load(f)
with open(os.path.join(msa.out_dir(), "plan.json"), encoding="utf-8") as f:
    plan = json.load(f)

# where each course sits now: (college, "SUBJ NUM") -> card holding its row
where = {}
for cid in set(courses) | set(singletons):
    for m in cra.member_rows(cid, docs):
        where.setdefault((nsp(m.get("college")), nsp(mr.code_of(m))), set()).add(cid)


def root(cid):
    seen = set()
    while isinstance(cur.get(cid), dict) and cur[cid].get("merge_into") and cid not in seen:
        seen.add(cid)
        cid = cur[cid]["merge_into"]
    return cid


moving = [g for g in sl["groups"] if g["kind"] in ("held_mixed", "held_no_code")]
wrong = []
# A course the later ruled list names (kb/_course_subject_moves.py, January 1, 2027) goes where that list sends it.
later = {(nsp(r["college"]), nsp(r["local_code"].replace("-", " ") + " " + r["course_number"])): r["subject_to"] for r in csm.listed()}
for g in moving:
    hub_now = receipt["aliases"][g["id"]]["new_id"]
    for m in g["members"]:
        holders = where.get((nsp(m["college"]), nsp(m["course"]))) or set()
        roots = {root(h) for h in holders}
        # the course's card is the one among its holders that was on this group (the hub, its part or its home)
        mine = {r for r in roots if r.split(" ")[0] in (m["to"], later.get((nsp(m["college"]), nsp(m["course"].replace("-", " ")))))}
        if not mine:
            wrong.append((g["id"], m["college"], m["course"], m["to"], sorted(roots)[:3]))
check("1 every placed course lands on a card of its placed code (%d groups, %d courses)"
      % (len(moving), sum(len(g["members"]) for g in moving)), not wrong, wrong[:5])

hub_left = [g["id"] for g in moving if g["id"] in courses or g["id"] in singletons]
moved = [g["id"] for g in moving if receipt["aliases"][g["id"]]["new_id"] != g["id"]]
check("1b no moved hub is left under its old id", not (set(hub_left) & set(moved)), sorted(set(hub_left) & set(moved)))

norm = msa.norm
bad_titles = []
for g in moving:
    new = receipt["aliases"][g["id"]]["new_id"]
    ut = (cur.get(new) or {}).get("unified_title")
    if not ut:
        continue
    kept = next(p for p in plan["groups"][g["id"]]["parts"] if p["keeps_id"])
    pk = (kept["code"], kept["label"])
    titles = {norm(m["title"]) for m in g["members"] if msa.part_key(g, m)[0] == pk}
    if norm(ut) not in titles:
        bad_titles.append((g["id"], new, ut))
check("2 no kept card shows a display title of a course that left it", not bad_titles, bad_titles[:5])
check("2b the five bot titles naming a leaving course are the ones removed",
      sorted(t["course_id"] for t in plan["title_fixes"]) == ["ARTS M1011", "ARTS M1075", "CHEM M1088", "HIST M1128", "HVAC M1002"],
      [t["course_id"] for t in plan["title_fixes"]])

held = [g for g in sl["groups"] if g["kind"] in ("held_wrong_target", "held_person")]
check("3 the held groups stand on their ids (%s)" % ", ".join(g["id"] for g in held),
      all(g["id"] in courses and g["id"] not in receipt["aliases"] for g in held))

check("4 the receipt is APPLIED and registered in ALIAS_MAPS",
      receipt.get("_applied_at") == msa.DATE and msa.OWN_RECEIPT in ac.ALIAS_MAPS)
missing = sorted(k for k, x in plan["moves"].items() if (receipt["aliases"].get(k) or {}).get("new_id") != x["new_id"])
check("4a every re-key in the plan, the homes included, is in the receipt's alias map with its new id (%d)"
      % len(plan["moves"]), not missing, missing[:5])
with open(os.path.join(ROOT, "kb", "migrations", msa.MIGRATION_STEM + ".sql"), encoding="utf-8") as f:
    sql = f.read()
olds = set(re.findall(r"value = '([A-Z]{3,4} M[0-9A-Z]{4})' and reviewer_email", sql))
check("4b the migration's guards name pre-re-key ids and run before supabase-rekey.yml",
      olds and not (olds & set(receipt["aliases"][k]["new_id"] for k in receipt["aliases"] if receipt["aliases"][k]["new_id"] != k))
      and "BEFORE supabase-rekey.yml" in sql)

# The undo (second reader, S850): the rollback's guards name the hub ids, so the live re-key is undone FIRST, with a
# map that reads every re-key right to left; one that misses a re-key leaves a row on an id the rollback never finds.
with open(os.path.join(ROOT, os.path.dirname(msa.OWN_RECEIPT), "undo_rekey_map.json"), encoding="utf-8") as f:
    undo = json.load(f)["aliases"]
fwd = {k: v["new_id"] for k, v in receipt["aliases"].items() if v["new_id"] != k}
check("4c the undo map reads every live re-key right to left (%d), and the receipt's report runs it before the rollback SQL"
      % len(fwd), {v["new_id"]: k for k, v in undo.items()} == fwd
      and "undo_rekey_map.json" in open(os.path.join(ROOT, os.path.dirname(msa.OWN_RECEIPT), "report.md"), encoding="utf-8").read())

print("\n%d/%d passed" % (passed, passed + failed))
sys.exit(1 if failed else 0)
