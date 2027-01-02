#!/usr/bin/env python3
"""The apply of the ruled course moves (kb/_course_subject_moves_apply.py): what it refuses, and an undo that brings every byte back.

  1. The committed map, SQL, undo and receipt are the ones the committed plan writes, and no number is given twice.
  2. A class outside the ruled list stops it, unless its whole common course is ruled to move.
  3. A person's own placement stops it: a saved home, "this course belongs here", a local subject code placed elsewhere.
  4. An id that did not go through kb/alias_chain.py stops it.
  5. The undo restores files that were changed, added and removed, and writes nothing when the rollback file misses one row.
  6. A credit record follows a course only when it names that course of that college; one that names another stays, and is listed.
  7. The live rows must be the overlay's, and no live row may stand on a number that is to be given out.

It reads committed files that no daily build writes, except the subject tables. Run: python3 tests/course_subject_moves_apply_test.py
"""
import copy
import hashlib
import json
import os
import subprocess
import sys
import tempfile
from collections import defaultdict

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path[:0] = [os.path.join(ROOT, "kb")]
import _build_inactive_cards as inactive  # noqa: E402
import _course_subject_moves as M  # noqa: E402
import _course_subject_moves_apply as A  # noqa: E402
import _rekey_kb_curation_supabase as live_rekey  # noqa: E402
import _two_course_moves as two  # noqa: E402
import alias_chain  # noqa: E402

N, FAILS = [0], []


def check(name, ok, detail=""):
    N[0] += 1
    print(("PASS " if ok else "FAIL ") + name + ("" if ok else "  " + repr(detail)[:600]))
    if not ok:
        FAILS.append(name)


def stops(f, *args):
    try:
        f(*args)
    except SystemExit as e:
        return str(e)
    return ""


# ---- 1. the committed files -------------------------------------------------------------------------------------------
rows, plan = M.listed(), json.loads(two.read(M.PLAN))
receipt, aliases, back = (json.loads(two.read(f)) for f in (A.RECEIPT, A.MAP, A.UNDO_MAP))
full = dict(plan, rows=receipt["rows"])
flat = {k: v["new_id"] for k, v in aliases["aliases"].items()}
check("the map is the plan's", flat == plan["alias"], len(flat))
check("the undo map reads it right to left", {v["new_id"]: k for k, v in back["aliases"].items()} == flat)
check("done_when is the one the plan writes, and short enough to paste", receipt["done_when"] == A.done_when(full) and len(receipt["done_when"]["sql"]) < 5000, len(receipt["done_when"]["sql"]))


def dated_ruling():
    """Two re-mints hold one number: the older gave it to another course. A ruling from between them names the newer course."""
    import _disciplines_to_confirm as confirm
    chain = list(alias_chain.ALIAS_MAPS)
    with tempfile.TemporaryDirectory() as tmp:
        try:
            alias_chain.ALIAS_MAPS[:] = []
            for day, pair in (("2020-01-10", {"ARCH M1009": "ARCH M1029"}), ("2020-03-10", {"ARCH M1009": "DRAF M1095"})):
                os.makedirs(os.path.join(tmp, day))
                alias_chain.ALIAS_MAPS.append(os.path.join(tmp, day, "alias_map.json"))
                json.dump({"aliases": {k: {"new_id": v} for k, v in pair.items()}}, open(alias_chain.ALIAS_MAPS[-1], "w"))
            os.makedirs(os.path.join(tmp, "kb/reference"))
            json.dump({"rulings": [{"mid": "ARCH M1009", "ruling": "move", "to": "Drafting/CADD", "at": "2020-02-10T07:32:00-08:00"}]},
                      open(os.path.join(tmp, "kb/reference/misfile_rulings.json"), "w"))
            courses = {"ARCH M1029": {"discipline": "Architecture"}, "DRAF M1095": {"discipline": "Drafting/CADD"}}
            return (confirm.ruled_here(tmp, courses), confirm.ruled_elsewhere(tmp, courses),
                    confirm.current_map(["ARCH M1009"], courses, {"ARCH M1009": "2020-02-10"}), confirm._batch_now({"ARCH M1009"}, "2020-03-10", courses))
        finally:
            alias_chain.ALIAS_MAPS[:] = chain


check("a dated ruling follows only the re-mints after it", dated_ruling() == ({"DRAF M1095"}, {}, {"ARCH M1009": "DRAF M1095"}, {"DRAF M1095"}), dated_ruling())
sky = [{"i": "A", "ar": 1}, {"i": "B"}, {"i": "C", "ar": 2}]
check("SkyView's credit count leaves with the record, and no other course's moves", A.rings({"credit": [{"moves": True, "card": "A", "goes_to": "B"}]},
      [{"course_id": "B"}], sky) == {"A": [1, 0], "B": [0, 1]} and sky == [{"i": "A"}, {"i": "B", "ar": 1}, {"i": "C", "ar": 2}], sky)
made = json.loads(two.read("kb/coci_minted_courses.json"))["courses"]
if aliases.get("_applied_at"):
    bare = [e["new_id"] for e in plan["groups"] if e.get("how") == "new number" and not (made.get(e["new_id"]) or {}).get("description")]
    check("every new home carries a description of one of its courses", not bare, bare)
last = A.last_read({"read_at": "2027-01-02T06:40:16+00:00", "rows": [["B", "unified_title", "x", "a@bot", "", False], ["A", "discipline", None, "person", "", False]]})
check("the read before the merge is short, names no person, and expects nothing saved since", len(last["sql"]) < 2000 and last["expect"] == {
    "rows": 2, "md5": hashlib.md5(b"A|discipline||person\nB|unified_title|x|a@bot").hexdigest(), "saved_since": []}, last)
check("the SQL and its undo are the ones the plan writes", A.migration(full, receipt["live_read_at"]) == (two.read(A.SQL), two.read(A.SQL_BACK)))
check("the receipt holds every merge row of the plan", [r for r in receipt["rows"] if r in plan["rows"]] == plan["rows"])
check("the live re-key can run in one order: no number is both left and given", not set(flat) & set(flat.values())
      and len(live_rekey.order_pairs(flat)) == len(flat))
check("a card that already stands under its new code keeps its number", not [k for k, v in flat.items() if k[:4] == v[:4]])
check("every row the SQL changes or removes was a pass's own", all(not r["before"] or two.is_bot(r["before"]["saved_by"]) for r in receipt["rows"]))
check("the receipt holds the plan's credit records, each with its file and its before-value",
      [{k: v for k, v in r.items() if k not in ("file", "before", "after")} for r in receipt["credit"]] == plan["credit"]
      and all(r["after"] == (r["goes_to"] if r["moves"] else r["before"]) for r in receipt["credit"]))
also = {r["course_id"]: r["after"] for r in receipt["rows"] if r["kind"] == "also listed"}
check("every second subject the ruling names is a row", all(s in also.get(x["home"], "") for x in plan["second"] for s in x["under"]),
      [x for x in plan["second"] if x["home"] not in also][:3])
check("no second listing is the common course's own subject", not [k for k, v in also.items() if M.disciplines()[plan["alias"].get(k, k)[:4].strip()] in v.split(", ")])
check("every credit record that loses offers says why, and no whole common course loses one", all(x["why"] for x in plan["offers"]["records"])
      and not [x for x in plan["offers"]["records"] if x["after"] < x["before"] and x["was_on"] in {c["card"] for c in plan["courses"] if c["how"] == "whole"}])

# ---- made-up cards ----------------------------------------------------------------------------------------------------
TEXT = {"solid": "parts assemblies and drawings modeled in solid modeling software for mechanical design",
        "weld": "shielded metal arc welding of plate in flat and overhead position with safety practice"}
COURSES = {  # control number: (card, college, title, text, goes to)
    "A1": ("MANU M1901", "Alpha", "Solid Modeling", "solid", "DRAF"), "A2": ("MANU M1901", "Beta", "Press Work", "weld", None),
    "C1": ("INDT M1901", "Alpha", "Plate Welding", "weld", "CNST"), "C2": ("INDT M1901", "Beta", "Plate Welding", "weld", "CNST"),
    "D1": ("AGAS M1901", "Gamma", "Bee Keeping", "weld", None)}


def documents():
    members = defaultdict(list)
    for cn, c in COURSES.items():
        members[c[0]].append({"control_number": cn, "college": c[1], "subject": "X", "course_number": cn, "units": 3.0})
    name = M.disciplines()
    return {"courses": {"courses": {k: {"course_id": k, "common_title": v[0]["control_number"], "discipline": name[k[:4]], "subject_4letter": k[:4]}
                                    for k, v in members.items()}},
            "singletons": {"courses": {}}, "memberships": {"memberships": dict(members)}, "articulations": {"articulations": [], "identities": {}},
            "curation": {"curations": {"AGAS M1901": {"unified_title": "Bees", "reviewed_by": "curator"}}, "_bulk_confirms": {
                "INDT M1901": {"discipline": "Industrial Technology", "at": "2026-12-27T00:00:00+00:00"}}}}


asked = [{"control_number": cn, "college": c[1], "course": "X " + cn, "title": c[2], "common_course": c[0], "subject_from": c[0][:4], "subject_to": c[4],
          "how": "some" if cn == "A1" else "whole", "kind": "made up", "confidence": 90, "second": "Industrial Technology" if cn == "C1" else ""}
         for cn, c in COURSES.items() if c[4]]
said, texts = {cn: (c[2], c[1]) for cn, c in COURSES.items()}, {cn: TEXT[c[3]] for cn, c in COURSES.items()}
docs = documents()
src = {"cards": A.cards_of(docs), "official": {}, "credit": defaultdict(list), "shared": set(), "names": {}, "course": {},
       "college": {cn: c[1] for cn, c in COURSES.items()}, "listed": {cn: ("Credit Course", 3) for cn in COURSES}, "minted": {}}
small = M.route(asked, src, said, texts)
read = {"read_at": "2027-01-01T00:00:00+00:00", "rows": [["INDT M1901", A.BULK, "Industrial Technology", "cc-subjects-s879@bot", "2026-12-27T00:00:00+00:00", False]]}
small = A.with_followers(small, docs["curation"], read)
after = A.carried_out(small, copy.deepcopy(docs))
check("a bulk approval that names the old subject goes with its common course", [r["kind"] for r in small["rows"]].count("bulk approval") == 1
      and not after["curation"]["_bulk_confirms"], small["rows"])
check("the made-up apply passes every gate", A.after_gates(docs, after, small, {}) == {}, A.after_gates(docs, after, small, {}))
check("the second subject reaches its common course", after["curation"]["curations"][small["alias"]["INDT M1901"]]["cross_listed_disciplines"] == "Industrial Technology")
held_row = copy.deepcopy(docs["curation"])
held_row["curations"]["INDT M1901"] = {"cross_listed_disciplines": "Welding", "reviewed_by": "x@bot"}
both = [r for r in A.with_followers(M.route(asked, src, said, texts), held_row, read)["rows"] if r["kind"] == "also listed"]
check("a second subject already there stays beside it, with its before-value", [(r["after"], r["before"]["value"]) for r in both] == [("Welding, Industrial Technology", "Welding")], both)
mine = copy.deepcopy(read)
mine["rows"][0][3] = "person"
kept = A.with_followers(M.route(asked, src, said, texts), docs["curation"], mine)
check("a person's own bulk approval stays, and is listed", not [r for r in kept["rows"] if r["field"] == A.BULK] and len(kept["left_as_saved"]) == 1, kept["left_as_saved"])

# ---- 2. a class outside the list ----------------------------------------------------------------------------------------
quiet = {"cards": two.Cards({}, {}, {}, {})}
check("the committed plan moves the ruled classes alone", not A.only_the_ruled(plan, rows, quiet), A.only_the_ruled(plan, rows, quiet)[:3])
more = copy.deepcopy(plan)
more["courses"].append(dict(next(c for c in plan["courses"] if c["how"] == "some"), control_number="ZZ1", line=None))
check("a class the list does not name stops it", any("ZZ1" in b for b in A.only_the_ruled(more, rows, quiet)), A.only_the_ruled(more, rows, quiet))
turned = copy.deepcopy(plan)
next(c for c in turned["courses"] if c["route"] == "mint")["to"] = "BUSI"
check("a ruled class sent to another subject stops it", A.only_the_ruled(turned, rows, quiet))
part = next(x["card"] for x in plan["recode"] if x["why"].startswith("every class"))
full_ = next(x["card"] for x in plan["recode"] if not x["why"].startswith("every class"))
for what, card_, stopped in (("a class that would ride along where only some were ruled stops it", part, True),
                             ("one that joined a whole common course since rides along", full_, False)):
    beside = {"cards": two.Cards({card_: [{"control_number": "ZZ1"}]}, {}, {}, {})}
    check(what, bool(A.only_the_ruled(plan, rows, beside)) == stopped, A.only_the_ruled(plan, rows, beside)[:3])


def broken(change):
    d = copy.deepcopy(after)
    change(d)
    return A.after_gates(docs, d, small, {})


bad = broken(lambda d: d["curation"]["curations"].update({"CN:D1": {"merge_into": "MANU M1901", "reviewed_by": "x@bot"}}))
check("a course outside the list that changed its common course stops it", bad.get("a course outside the list changed its common course") == ["D1"], bad)
bad = broken(lambda d: d["curation"]["curations"].pop("CN:A1"))
check("a listed course that did not arrive stops it", bad.get("a course is not where the plan puts it") == ["A1"], bad)
bad = broken(lambda d: d["curation"]["curations"]["AGAS M1901"].update(unified_title="Honey"))
check("a person's save that changed stops it", bad.get("a person's save changed") == ["AGAS M1901"], bad)
bad = broken(lambda d: d["articulations"]["articulations"].append({"course_id": "INDT M1901"}))
check("an old number left in one file stops it", bad.get("an old number is left") == ["INDT M1901"], bad)

# ---- 3. a person's own placement ---------------------------------------------------------------------------------------
free = {"read_at": "now", "rows": []}
mint = next(c for c in plan["courses"] if c["route"] == "mint" and c["how"] == "some" and c["card"] != c["home"])
line = rows[mint["line"] - 2]
check("the committed plan overrides no one in an empty read", not A.by_hand(plan, free, rows))
for what, row in (("saved a home for a course", ["CN:" + mint["control_number"], "merge_into", "ZZZZ M1001"]),
                  ("said a course belongs where it is", ["CN:" + mint["control_number"], "mid_member_confirm", mint["card"]]),
                  ("saved a subject on its common course", [mint["card"], "discipline", "Business"]),
                  ("merged a common course that takes a new number", [next(iter(plan["alias"])), "merge_into", "ZZZZ M1001"]),
                  ("placed its local subject code elsewhere", ["CRS:%s|%s|%s" % (line["college"].lower().replace(" ", "_"), *line["course"].rsplit(" ", 1)),
                                                              "course_subject_decision", json.dumps({"common_code": "ZZZZ"})])):
    found = A.by_hand(plan, dict(free, rows=[row + ["person", "2027-01-02T00:00:00+00:00", False]]), rows)
    check("it stops when a person " + what, found, row)
check("a pass's own row is no person's", not A.by_hand(plan, dict(free, rows=[["CN:" + mint["control_number"], "merge_into", "ZZZZ M1001", "x@bot", None, False]]), rows))
held = M.route(asked, src, said, texts, M.saved_rows(dict(free, rows=[["CN:A1", "merge_into", "MANU M1901", "person", None, False]])))
check("the plan made with that save leaves the course where the person put it", [c["route"] for c in held["courses"] if c["control_number"] == "A1"] == ["stays"])

# ---- 4. an id that did not go through the chain ---------------------------------------------------------------------------
card, pending, load = mint["card"], alias_chain.pending_maps, alias_chain.load_maps
alias_chain.pending_maps = lambda *a, **k: (["a later re-mint"], [])
alias_chain.load_maps = lambda paths: [{card: {"new_id": "ZZZZ M1999"}} for _p in paths]
found = A.through_the_chain(plan, rows)
alias_chain.pending_maps, alias_chain.load_maps = pending, load
check("a plan on an id a later re-mint moved stops it", found and "ZZZZ M1999 today" in found[0], found[:2])
check("the committed plan is on the ids the chain gives", not A.through_the_chain(plan, rows), A.through_the_chain(plan, rows)[:3])

# ---- 5. the undo -------------------------------------------------------------------------------------------------------
FILES = {"kb/lines.json": ('{\n "a": 1,\n "b": 2,\n "c": "é\u2028"\n}\n', '{\n "b": 2,\n "c": "ü\u2028",\n "d": 4\n}\n'),
         "kb/one_line.json": ('{"rows":[' + ",".join('"AAAA M%04d"' % i for i in range(900)) + "]}",
                              '{"rows":[' + ",".join('"%s M%04d"' % ("BBBB" if i % 97 == 0 else "AAAA", i) for i in range(1, 905)) + "]}"),
         "kb/no_end.txt": ("x\ny", "x\ny\nz\n"), "kb/new.json": (None, "{}\n"), "kb/gone.txt": ("old\n", None), "kb/same.txt": ("s\n", "s\n")}


def put(root, which):
    for rel, pair in FILES.items():
        path = os.path.join(root, rel)
        os.makedirs(os.path.dirname(path), exist_ok=True)
        if pair[which] is not None:
            with open(path, "w", encoding="utf-8", newline="") as f:
                f.write(pair[which])
        elif os.path.exists(path):
            os.remove(path)


def stand(root):
    return {os.path.relpath(os.path.join(d, n), root): open(os.path.join(d, n), "rb").read() for d, _s, names in os.walk(root)
            if ".git" not in d.split(os.sep) for n in names if n != "rollback.json"}


with tempfile.TemporaryDirectory() as tmp:
    real, A.ROOT = A.ROOT, tmp
    here, two.ROOT = two.ROOT, tmp
    try:
        put(tmp, 0)
        for cmd in (["init", "-q"], ["add", "-A"], ["-c", "user.name=t", "-c", "user.email=t@example.org", "-c", "commit.gpgsign=false", "commit", "-qm", "before"]):
            subprocess.run(["git", "-C", tmp, *cmd], check=True, capture_output=True)
        first = stand(tmp)
        put(tmp, 1)
        second, files = stand(tmp), A.record_rollback()
        check("the rollback file names every file that changed, and no other", sorted(files) == sorted(k for k, (a, b) in FILES.items() if a != b), sorted(files))
        whole = two.read(A.ROLLBACK)

        def with_change(change, sign=True):
            doc = json.loads(whole)
            change(doc["files"])
            if sign:
                doc["_sha256_of_files"] = A.digest(doc["files"])
            two.write(A.ROLLBACK, json.dumps(doc))
            return stops(A.undo, tmp), stand(tmp) == second
        said_, still = with_change(lambda f: f["kb/one_line.json"]["before"].pop(3))
        check("a rollback file that misses one row stops the undo, and nothing is written", "misses a row" in said_ and still, (said_, still))
        said_, still = with_change(lambda f: f.pop("kb/gone.txt"), sign=False)
        check("one that misses a whole file stops it too", "not as the apply wrote it" in said_ and still, (said_, still))
        two.write(A.ROLLBACK, whole)
        two.write("kb/lines.json", "{}\n")
        check("a file that changed after the apply stops it", "changed after the apply" in stops(A.undo, tmp) and two.read("kb/no_end.txt") == FILES["kb/no_end.txt"][1])
        put(tmp, 1)
        check("the undo brings every byte back", A.undo(tmp) == len(files) and stand(tmp) == first, sorted(set(stand(tmp).items()) ^ set(first.items()))[:3])
    finally:
        A.ROOT, two.ROOT = real, here

# ---- 6. the credit records ---------------------------------------------------------------------------------------------------
def record(exhibit, number, college="Alpha", **more):
    return dict({"course_id": "MANU M1901", "exhibit_id": exhibit, "exhibit_title": exhibit, "unified_title": exhibit, "identity_system": "M-ID",
                 "earned_by_colleges": [college], "local_courses": [{"subject": "X", "number": number, "title": "T"}], "adoption_leverage": ["Beta"],
                 "adoption_leverage_count": 1}, **more)


OWN, SAYS = record("E-OWN", "A1"), record("E-OTHER", "A7")          # the course that leaves; another course of the same college
TWO = record("E-TWO", "A1", local_courses=[{"subject": "X", "number": "A1", "title": "T"}, {"subject": "X", "number": "A2", "title": "T"}])
BOTH = record("E-BOTH", "A1", earned_by_colleges=["Alpha", "Beta"])
AWAY = record("E-AWAY", "A2", college="Beta")                       # a course of another college, which stays on the common course
filed = [OWN, SAYS, TWO, BOTH, AWAY]
paper = copy.deepcopy(docs)
paper["articulations"] = {"articulations": copy.deepcopy(filed), "identities": {"MANU M1901": {"identity_system": "M-ID", "colleges_offering": ["Alpha", "Beta"]}}}
credit = defaultdict(list, {"MANU M1901": filed})
with_credit = M.route(asked, dict(src, cards=A.cards_of(paper), credit=credit), said, texts)
verdict = {r["exhibit"]: r["moves"] for r in with_credit["credit"]}
check("a record moves only when it names that course of that college and no other", verdict == {"E-OWN": True, "E-OTHER": False, "E-TWO": False, "E-BOTH": False}, verdict)
check("the plan's own records pass", not A.credit_is_its_own(with_credit, filed), A.credit_is_its_own(with_credit, filed))
moved = A.carried_out(with_credit, copy.deepcopy(paper))
home = next(c["new_id"] for c in with_credit["courses"] if c["control_number"] == "A1")
got = {g["exhibit_id"]: g for g in moved["articulations"]["articulations"]}
check("the record lands on its course's new home and the others stay", [got[e]["course_id"] for e in ("E-OWN", "E-OTHER", "E-TWO", "E-BOTH", "E-AWAY")]
      == [home] + ["MANU M1901"] * 4, {k: v["course_id"] for k, v in got.items()})
entry = moved["articulations"]["identities"].get(home) or {}
check("the new home has its entry, with the college that teaches it, and no college is offered a course it does not teach",
      entry.get("colleges_offering") == ["Alpha"] and entry.get("discipline") == M.disciplines()["DRAF"] and got["E-OWN"]["adoption_leverage"] == [], (entry, got["E-OWN"]))
check("the file's own counts are right", (moved["articulations"]["identities_with_articulations"], moved["articulations"]["total_adoption_leverage"]) == (2, 4))
check("that apply passes every gate", A.after_gates(paper, moved, with_credit, {}) == {}, A.after_gates(paper, moved, with_credit, {}))
for what, which in (("another course's record marked to move", "E-OTHER"), ("the course's own record marked to stay", "E-OWN")):
    wrong = copy.deepcopy(with_credit)
    for r in wrong["credit"]:
        r["moves"] = (not r["moves"]) if r["exhibit"] == which else r["moves"]
    check(what + " stops it", [which in b for b in A.credit_is_its_own(wrong, filed)] == [True], A.credit_is_its_own(wrong, filed))
renamed = copy.deepcopy(filed)
renamed[0]["course_id"] = "MANU M1999"
check("a record that is not where the plan read it stops it", any("not on file" in b for b in A.credit_is_its_own(with_credit, renamed)))
for what, change in (("left behind", lambda a: a["articulations"][0].update(course_id="MANU M1901")), ("taken along although it stays", lambda a: a["articulations"][1].update(course_id=home)),
                     ("lost", lambda a: a["articulations"].pop()), ("moved to a home with no entry", lambda a: a["identities"].pop(home)),
                     ("changed beyond its common course", lambda a: a["articulations"][1].update(credit_recommendations=["9 hours"]))):
    after_it = copy.deepcopy(moved)
    change(after_it["articulations"])
    check("a record %s stops it" % what, A.after_gates(paper, after_it, with_credit, {}).get("a credit record is not where the plan puts it"))

# Between the apply and the next daily build the credential reference still names the card a record left.
def reference(*cids):
    return {"unified_titles": [{"articulations": [{"cid": c} for c in cids]}]}


late, links = reference("HLTH M1", "CNST M1"), {"articulations": [{"course_id": "HTEC M2", inactive.MOVED_CREDIT: "HLTH M1"},
                                                                 {"course_id": "CNST M3", inactive.MOVED_CREDIT: "CNST M1"}, {"course_id": "CNST M1"}]}
check("the stamp is one name in both files", inactive.MOVED_CREDIT == M.CREDIT_STAMP)
check("a reference built before the apply stops the flag builder until it follows the records that moved", stops(inactive.assert_links_agree, links, late))
inactive.follow_moved_credit(links, late)
check("it follows a record off a card that holds none now, and leaves a card that still holds one", late == reference("HTEC M2", "CNST M1")
      and not stops(inactive.assert_links_agree, links, late), late)
stray = reference("WELD M9")
inactive.follow_moved_credit(links, stray)
check("a link no moved record explains still stops it", stops(inactive.assert_links_agree, links, stray))
recoded = reference("AUTO M7")
inactive.follow_moved_credit({"articulations": [{"course_id": "HTEC M2", inactive.MOVED_CREDIT: "INDT M7"}]}, recoded, [{"INDT M7": "AUTO M7"}])
check("it follows one off a card that took another number in the same apply", recoded == reference("HTEC M2"), recoded)

# ---- 7. the live read ----------------------------------------------------------------------------------------------------
over = docs["curation"]
check("a read that is the overlay's passes", not A.agrees(small, read, over["curations"], over["_bulk_confirms"]), A.agrees(small, read, over["curations"], over["_bulk_confirms"]))
late = copy.deepcopy(read)
late["rows"].append(["MANU M1901", "merge_into", "INDT M1901", "x@bot", None, False])
check("a row saved since the sync stops it", any("MANU M1901 merge_into" in b for b in A.agrees(small, late, over["curations"], over["_bulk_confirms"])))
late["rows"][-1] = [small["alias"]["INDT M1901"], "honors_note", "x", "x@bot", None, False]
check("a live row on a number to be given out stops it", any("to be given out" in b for b in A.agrees(small, late, over["curations"], over["_bulk_confirms"])))

print("%d checks, %d failed" % (N[0], len(FAILS)))
sys.exit(1 if FAILS else 0)
