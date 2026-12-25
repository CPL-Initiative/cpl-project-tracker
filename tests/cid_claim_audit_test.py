"""The C-ID claim audit decides on a course's content (Sam, 2026-11-07).

"The control number characters carry no meaning... The weight of the comparison between
'HIS' and 'HES' has been vastly overweighted. More important factors are the indicator in
the course title, description, slos, soc, CIP." So a lone subject or TOP mismatch never
makes a finding, and a description that matches the group clears a member whose title
differs. Run from the repo root: python3 tests/cid_claim_audit_test.py
"""
import importlib.util
import inspect
import json
import os
import re
import sys
import tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
spec = importlib.util.spec_from_file_location("audit", os.path.join(ROOT, "kb", "_audit_cid_claims.py"))
A = importlib.util.module_from_spec(spec)
spec.loader.exec_module(A)

HIST = ("Survey of world civilizations from prehistory to fifteen hundred, covering ancient Mesopotamia, "
        "Egypt, Greece, Rome, China, India, the Islamic world and medieval Europe, their politics, religion, "
        "economies and cultures")
HEALTH = ("A general education course that offers a basic study of human health and health care as revealed "
          "in the anatomy and physiology of the body, nutrition, exercise, stress management and disease")


def m(cn, n, t, p):
    return {"cn": cn, "n": n, "t": t, "p": p, "c": 0}


group = [
    m("C1", "HIST 1", "World History to 1500", "2205.00"),
    m("C2", "HIS 10", "World Civilizations I", "2205.00"),
    m("C3", "HIST 4A", "History of World Civilizations", "2205.00"),
    m("C4", "HES 1", "Health Science", "0837.00"),             # content disagrees: a finding
    m("C5", "HUM 7", "Ancient Cultures to 1500", "1501.00"),   # subject and TOP differ, title differs, content agrees
    m("C6", "XYZ 2", "Pre-Modern Societies", "4930.00"),       # no description, subject and TOP both differ
    m("C7", "HIST 8", "Premodern Peoples", "0837.00"),         # no description, only TOP differs
]
desc = {"C1": HIST, "C2": HIST + " and Africa", "C3": HIST + " and the Americas", "C4": HEALTH, "C5": HIST + " in art"}
out = {x["n"]: sig for x, sig in A.group_findings("HIST 150", group, set(), desc)}

# Sierra's per-college course catalog honors the claims set aside. The hold reached the dashboard and the peer table, while
# the nightly catalog load read COCI's raw C-ID and put HES 1 Health Science back under HIST 150 (found 2026-12-25).
sys.path.insert(0, os.path.join(ROOT, "kb"))
import _build_college_courses as B  # noqa: E402
held, BUILD = B.held_claims(), inspect.getsource(B.build)

CHECKS = [
    ("a course whose description shares nothing with the group is found", "HES 1" in out),
    ("its signals name the description, not the subject letters", "HES 1" in out and any("description" in s for s in out["HES 1"])
     and not any("subject" in s for s in out["HES 1"])),
    ("a different subject and TOP never outweigh a matching description", "HUM 7" not in out),
    ("with no description, subject and TOP together stand in", "XYZ 2" in out),
    ("with no description, one corroborator alone finds nothing", "HIST 8" not in out),
    ("the catalog build blanks every held claim, HES 1 on HIST 150 among them",
     held.get("CCC000520534") == "HIST 150" and all(B.cid_of(c, k, held) == "" for k, c in held.items())),
    ("another course keeps that C-ID, and a corrected C-ID is read again",
     B.cid_of("HIST 150", "CCC000000001", held) == "HIST 150" and B.cid_of("PHS 100", "CCC000520534", held) == "PHS 100"),
    ("the catalog build takes each C-ID through the hold", "cid_of(claimed, control, held)" in BUILD and '"cid": cid,' in BUILD),
    ("an ASCCC approval clears the claim", "HES 1" not in {x["n"] for x, _ in A.group_findings("HIST 150", group, {("C4", "HIST 150")}, desc)}),
]
# A held course keeps its place (Sky 877, 2026-12-25). West Los Angeles' ADDICST 1 was homed in COUN M1010; a re-mint renamed
# that identity ADDS M1010, nothing renamed the home, and the course sat in no common course at all. The same day the apply
# script would have taken Mt. San Antonio out of AJ 110, because it counted COCI claims and not ASCCC approvals.
import _apply_cid_claim_holds as H  # noqa: E402
import alias_chain  # noqa: E402

HOLDS = H.load_holds()
APPROVED = {}
with open(H.JOINS, encoding="utf-8") as f:
    for row in H.approved_rows(json.load(f)):
        APPROVED.setdefault(row["control_number"], set()).add(row["cid"])


def home_today(home, as_of):
    """The id a home written on as_of carries now: the maps of the re-mints dated after it, in order."""
    later = [p for p in alias_chain.ALIAS_MAPS if (re.search(r"20\d\d-\d\d-\d\d", p) or [""])[0] > as_of]
    return alias_chain.resolve_id(home, alias_chain.load_maps(later))


def others(approval):
    """other_claimants for a held course whose college has a second course, approved under `approval`, claiming nothing."""
    with tempfile.TemporaryDirectory() as d:
        look, join = os.path.join(d, "lookup.js"), os.path.join(d, "joins.json")
        rows = [[0, "CCC1", "AD", "1", "Addiction", 3, "C", "", "AJ 110"], [0, "CCC2", "ADJU", "1", "Justice", 3, "C", "", ""]]
        with open(look, "w", encoding="utf-8") as f:
            f.write("window.X = " + json.dumps({"colleges": ["A College"], "rows": rows}) + ";")
        with open(join, "w", encoding="utf-8") as f:
            json.dump({"joins": [{"control_number": "CCC2", "cid": approval, "college": "A College"}]}, f)
        return H.other_claimants({"college": "A College", "control_number": "CCC1", "claimed_cid": "AJ 110"}, look, join)


STALE = [(h["college"], h["course"], h["home"], home_today(h["home"], h["home_as_of"])) for h in HOLDS
         if home_today(h["home"], h["home_as_of"]) != h["home"]]
CHECKS += [
    ("no later re-mint renamed a hold's home" + (": change it here too " + str(STALE) if STALE else ""), not STALE),
    ("the check sees the rename that lost West Los Angeles' course", home_today("COUN M1010", "2026-11-06") == "ADDS M1010"),
    ("a held course the ASCCC approves under another C-ID is homed there",
     all(h["home"] in APPROVED[h["control_number"]] for h in HOLDS if h["control_number"] in APPROVED)),
    ("no held claim is one the ASCCC approves", not [h for h in HOLDS if h["claimed_cid"] in APPROVED.get(h["control_number"], ())]),
    ("a second course the ASCCC approves keeps the college on the claimed C-ID", others("AJ 110") == 1 and others("AJ 120") == 0),
]
# A claim the ASCCC contradicts, and a group that followed one (Sky 877, 2026-12-25). Merritt's Creative Writing II claimed
# ENGL 100, and twelve other colleges' Creative Writing II followed it into Academic Reading and Writing.
import _audit_cid_claims as A  # noqa: E402

CONFLICT = [{"control_number": "CCC1", "cid": c, "coci_cid": "ENGL 100", "disposition": "coci_conflict", "college": "A ",
             "subject": "ENGL", "number": "2"} for c in ("ENGL 200", "ENGL 205")]
WRONG = {"control_number": "CCC1", "college": "A College", "claimed_cid": "ENGL 100"}


def follow(targets):
    return [r["mid"] for r in A.followers({"ENGL M1": {"official_targets": targets}}, [WRONG])]


ONE, TWO = {"members": 1, "colleges": ["A College"]}, {"members": 2, "colleges": ["A College", "B College"]}
with open(os.path.join(A.ROOT, "kb", "promotions.json"), encoding="utf-8") as f:
    FOLLOWING = A.followers(json.load(f)["promotions"], HOLDS)
CHECKS += [
    ("a course the ASCCC approves elsewhere is listed once, with every approval",
     [r["approved_as"] for r in A.unread_disagreements(CONFLICT, [], [])] == [["ENGL 200", "ENGL 205"]]),
    ("it leaves the list once it is held, or read and left",
     not A.unread_disagreements(CONFLICT, [WRONG], []) and not A.unread_disagreements(CONFLICT, [], [WRONG])),
    ("a group resting on one held claim is found", follow({"C-ID:ENGL 100": ONE}) == ["ENGL M1"]),
    ("a group with a second course or a second C-ID behind it is not",
     not follow({"C-ID:ENGL 100": TWO}) and not follow({"C-ID:ENGL 100": ONE, "C-ID:ENGL 200": TWO})),
    ("no group follows a held claim" + (": set its evidence aside in kb/promotions.json " + str(FOLLOWING) if FOLLOWING else ""),
     not FOLLOWING),
]
for name, ok in CHECKS:
    print(("PASS  " if ok else "FAIL  ") + name)
failed = [n for n, ok in CHECKS if not ok]
print(f"\n{len(CHECKS) - len(failed)}/{len(CHECKS)} passed")
sys.exit(1 if failed else 0)
