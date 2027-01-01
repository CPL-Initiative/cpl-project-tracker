#!/usr/bin/env python3
"""Who issues a credential whose source names another body: kb/credential_issuers.py, its file and the credential catalog (S881).

WHAT THIS GUARDS. The state's license list names the Department of Consumer Affairs over the board that issues each
license, and certification lists name an association over its certifying body. kb/reference/credential_issuers.json gives
the issuer of each such credential. Four ways that goes wrong, each a check here:
  (F) the file gives one credential two issuers, or settles one it also holds: the build stops;
  (C) the catalog changes the issuer and loses something: a row, its skills, its MAP exhibit, its IDs, or what the source named;
  (K) a list keyed by issuer and name keeps the source's issuer, so a credential's skills or its graduate-degree note go missing;
  (R) a line of the two mapping files is dropped without a word: the receipt holds every line, and its counts add up.

The first part uses made-up rows. The second builds the real catalog in memory, since main rebuilds the committed one after
each merge, and types no figure of it.

Run from the repo root: python3 tests/credential_issuers_test.py
"""
import collections
import copy
import glob
import json
import os
import sys
import tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "kb"))
import _build_it_ai_credential_catalog as CAT  # noqa: E402
import _cert_fields  # noqa: E402
import credential_issuers as CI  # noqa: E402
from credential_key import credential_key  # noqa: E402

fails, ran = [], 0


def check(name, ok, got=""):
    global ran
    ran += 1
    print(("ok   " if ok else "FAIL ") + name + ("" if ok else "  " + str(got)[:600]))
    if not ok:
        fails.append(name)


def load(rel):
    with open(os.path.join(ROOT, rel), encoding="utf-8") as f:
        return json.load(f)


def stops(doc):
    try:
        CI.Settled(doc)
    except SystemExit as e:
        return str(e)
    return ""


FILE = {"issuers": {"Board of Barbers": {"Department of Licenses": ["Barber", "Barber Instructor"]},
                    "Weld Certification Board": {"Weld Association": ["Certified Welder", "Weld Inspector"]}},
        "held": [{"named": "Department of Licenses", "credential": "Boxer", "why": "Two boards."}]}

# ── (F) The file ──
with tempfile.TemporaryDirectory() as bare:
    try:
        CI.settled(bare)
        silent = True
    except FileNotFoundError:
        silent = False
check("(F) a missing file stops the build, and never reads as a file that names no credential", not silent)
S = CI.Settled(FILE)
check("(F) a credential in the file goes to its issuer, whatever the case and marks of its name",
      (S.issuer("Department of Licenses", "Barber"), S.issuer("DEPARTMENT OF LICENSES", "barber ")) == ("Board of Barbers",) * 2, S.moves)
check("(F) a credential it does not list keeps the issuer its source names, and so does a held one",
      (S.issuer("Department of Licenses", "Plumber"), S.issuer("Department of Licenses", "Boxer"), S.issuer("Another Group", "Barber")) == ("Department of Licenses",) * 2 + ("Another Group",))
twice, held, chain = (copy.deepcopy(FILE) for _ in range(3))
twice["issuers"]["Board of Hair"] = {"Department of Licenses": ["Barber"]}
held["issuers"]["Board of Sports"] = {"Department of Licenses": ["Boxer"]}
chain["issuers"]["Board of Hair"] = {"Board of Barbers": ["Barber"]}
for what, doc, words in (("two issuers for one credential", twice, "two issuers for one credential"), ("a credential held and settled at once", held, "held and settled at once"),
                         ("an issuer settled a second time", chain, "is settled again")):
    check("(F) %s stops the build" % what, words in stops(doc), stops(doc))


# ── (C) The catalog's step, on made-up rows ──
def row(issuer, name, **more):
    return dict({"issuer": issuer, "name": name, "tech_giant": False, "acronym": None, "cos_id": None, "ctid": None, "url": None, "skills": None, "status": None,
                 "domain": "Not yet assigned", "cip": {"code": None}, "sources": ["Source A"], "map": None}, **more)


MAP_ = {"titles": ["Certified Welder"], "colleges": ["A College"], "units": 3, "articulation_lines": 1}
ROWS = [
    row("Weld Association", "Certified Welder", acronym="CW", cos_id="1-A", ctid="ce-1", url="https://weld.example/cw", skills=["Weld a joint"], sources=["Source B"],
        cip={"code": "48.0508"}, domain="Trades", map=MAP_),
    row("Weld Certification Board", "Certified Welder", cos_id="2-A"),
    row("Weld Association", "Weld Inspector", cos_id="3-A"),
    row("Weld Association", "Weld History Badge"),
    row("Department of Licenses", "Barber", cos_id="4-A"),
    row("Twin Group", "One Name", cos_id="5-A"), row("Twin Group", "One Name", cos_id="6-A"),
]
given = copy.deepcopy(ROWS)
related = {id(given[0])}
out, one_row = CAT.settle_issuers(given, S, {CI.fold("Weld Certification Board"): "Weld Association"}, related)
at = collections.defaultdict(list)
for r in out:
    at[(r["issuer"], r["name"])].append(r)
weld = (at[("Weld Certification Board", "Certified Welder")] or [{}])[0]
check("(C) a credential goes under its issuer, and the row keeps what the source named",
      [(r["cos_id"], r["source_issuer"]) for r in at[("Board of Barbers", "Barber")]] == [("4-A", "Department of Licenses")]
      and [r["source_issuer"] for r in at[("Weld Certification Board", "Weld Inspector")]] == ["Weld Association"], sorted(at))
check("(C) a credential the file does not name stays under the association", len(at[("Weld Association", "Weld History Badge")]) == 1 and "source_issuer" not in at[("Weld Association", "Weld History Badge")][0], sorted(at))
check("(C) one credential listed under both bodies is one row, the one that named the issuer", one_row == 1 and len(at[("Weld Certification Board", "Certified Welder")]) == 1 and weld.get("cos_id") == "2-A", weld)
check("(C) the one row takes the skills, the CTID, the field, the exhibit and the sources it lacked",
      (weld.get("skills"), weld.get("ctid"), weld.get("cip"), weld.get("domain"), weld.get("map"), weld.get("sources")) == (["Weld a joint"], "ce-1", {"code": "48.0508"}, "Trades", MAP_, ["Source A", "Source B"]), weld)
check("(C) and holds the other listing: its issuer, name, short form, IDs and page",
      weld.get("also_listed") == [{"source_issuer": "Weld Association", "name": "Certified Welder", "acronym": "CW", "cos_id": "1-A", "ctid": "ce-1", "url": "https://weld.example/cw"}], weld.get("also_listed"))
check("(C) a person's mark that a row is another credential than MAP's stays on the one row", id(weld) in related)
check("(C) no other row is lost, two rows of one name included", len(out) == len(ROWS) - 1 and len(at[("Twin Group", "One Name")]) == 2, len(out))
check("(C) every row of an issuer with a parent organization names it, and no other row does",
      {(r["issuer"], r.get("parent_organization")) for r in out if r.get("parent_organization")} == {("Weld Certification Board", "Weld Association")}
      and all(r.get("parent_organization") for r in out if r["issuer"] == "Weld Certification Board"), [(r["issuer"], r.get("parent_organization")) for r in out])
both = [row("Weld Association", "Certified Welder", map=dict(MAP_, titles=["Welder, Certified"], colleges=["B College"])), row("Weld Certification Board", "Certified Welder", map=copy.deepcopy(MAP_))]
m = CAT.settle_issuers(both, S, {}, set())[0][0]["map"]
check("(C) two listings MAP holds under two titles keep both", (m["titles"], m["colleges"], m["units"], m["articulation_lines"]) == (["Certified Welder", "Welder, Certified"], ["A College", "B College"], 6, 2), m)

# ── The real files ──
REAL, BUILT = CI.settled(ROOT), CAT.build()
CATALOG = BUILT["credentials"]
still = [(r["issuer"], r["name"]) for r in CATALOG if credential_key(r["issuer"], r["name"]) in REAL.moves]
check("real: no catalog row carries an issuer the file replaces", len(REAL.moves) > 300 and not still, still[:5])
keys = collections.Counter(credential_key(r["issuer"], r["name"]) for r in CATALOG)
check("real: one credential of one issuer is one row", max(keys.values()) == 1, [k for k, n in keys.items() if n > 1][:5])
parents, DOC = CI.parents(ROOT), load(CI.FILE)
orphan = [(to, body) for to, sources in DOC["issuers"].items() for body in sources if body == "California Department of Consumer Affairs" and parents.get(CI.fold(to)) != body]
check("real: each board that issues a license of the Department of Consumer Affairs has it as its parent organization", not orphan, orphan)
wrong = [r["name"] for r in CATALOG if r.get("parent_organization") != parents.get(CI.fold(r["issuer"]))]
check("real: each catalog row names the parent organization its issuer has, or none", not wrong, wrong[:5])

# ── (K) The two lists keyed by issuer and name ──
skills = load("library/adopt/credential_skills.json")["skills"]
check("(K) no issuer's skills sit under an issuer the file replaces", len(skills) > 100 and not [k for k in skills if k in REAL.moves], [k for k in skills if k in REAL.moves])
first, notes = _cert_fields.graduate_first(ROOT), load(_cert_fields.GRADUATE)["certifications"]
moved = [(r["name"], REAL.issuer(r["issuer"], r["name"]), r["needs"]) for r in notes if REAL.issuer(r["issuer"], r["name"]) != r["issuer"]]
unmet = [(n, i) for n, i, needs in moved if _cert_fields.asks_first(n, i, first) != needs]
check("(K) a graduate-degree note is read under the issuer the catalog shows", len(moved) > 0 and not unmet, unmet)
check("(K) and under the one the note names", all(_cert_fields.asks_first(r["name"], r["issuer"], first) for r in notes))

# ── (R) The receipt ── A later receipt of the same name may move a line again; the newest line stands.
newest = {}
for path in sorted(glob.glob(os.path.join(ROOT, "kb", "receipts", "credential_issuers_*.json"))):
    with open(path, encoding="utf-8") as f:
        R = json.load(f)
    lines = [dict(zip(R["columns"], x)) for x in R["lines"]]
    told = {f["name"]: dict(collections.Counter(x["outcome"] for x in lines if x["file"] == f["name"])) for f in R["files"]}
    name = os.path.basename(path)
    check("(R) %s: every line of its files is there once, with an outcome" % name, all(sum(told[f["name"]].values()) == f["lines"] for f in R["files"])
          and len({(x["file"], x["line"]) for x in lines}) == len(lines) == sum(f["lines"] for f in R["files"]), told)
    check("(R) %s: its counts are the counts of its lines" % name, R["counts"] == told, (R["counts"], told))
    check("(R) %s: a line that moved nothing says why, and one that moved names its issuer and evidence" % name,
          not [x for x in lines if (x["outcome"] in ("held", "left out") and not x["why"]) or (x["outcome"] == "moved" and not (x["after"] and x["evidence"] and x["after"] != x["before"]))])
    for x in lines:
        newest[(x["before"], x["credential"])] = x
in_file = collections.defaultdict(set)
for to, sources in DOC["issuers"].items():
    for creds in sources.values():
        in_file[to] |= set(creds)
lost = [(x["credential"], x["after"]) for x in newest.values() if x["outcome"] == "moved" and x["credential"] not in in_file[x["after"]]]
check("(R) each line that moved is in the file under its issuer", len(newest) > 500 and not lost, (len(newest), lost[:5]))
waits = {h["credential"] for h in DOC["held"]} | {h["credential"] for h in DOC["kept"]}
gone = [x["credential"] for x in newest.values() if x["outcome"] in ("held", "left out") and x["credential"] not in waits]
check("(R) each line held or left out is in the file with its reason", not gone and all(h["why"] for h in DOC["held"] + DOC["kept"]), gone[:5])

print()
if fails:
    print("%d of %d failed" % (len(fails), ran))
    sys.exit(1)
print("all %d passed" % ran)
