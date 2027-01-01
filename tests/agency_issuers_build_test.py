#!/usr/bin/env python3
"""The Agency Issuers list of College Collections (kb/_build_agency_issuers.py, S881).

WHAT THIS GUARDS. Compiled by hand on December 18, 2026, the list went wrong in four ways, and each is a check here:
  (S) an issuer on a MAP exhibit read "exhibit not yet articulated": a row says In MAP or Not in MAP, and nothing of credit;
  (M) one issuer had a row for each spelling, cut-off name and stray word: a merged spelling has no row of its own;
  (P) a parent organization stood as the issuer of its boards' licenses, so one license counted twice: it has no row, and a
      credential whose source names it goes to the issuer kb/reference/credential_issuers.json gives;
  (B) the figures were typed: the builder writes them, keeps every name it leaves off in a file, and touches no other list.

The first part builds a small tree of made-up issuers. The second builds the real one in memory, so a night that moves the
data cannot turn it red; no figure of the real list is typed here.

Run from the repo root: python3 tests/agency_issuers_build_test.py
"""
import contextlib
import io
import json
import os
import shutil
import sys
import tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "kb"))
import _build_agency_issuers as B  # noqa: E402
import credential_issuers  # noqa: E402

fails, ran = [], 0


def check(name, ok, got=""):
    global ran
    ran += 1
    print(("ok   " if ok else "FAIL ") + name + ("" if ok else "  " + str(got)[:600]))
    if not ok:
        fails.append(name)


def cred(issuer, name, state="not in MAP", **more):
    return dict({"issuer": issuer, "name": name, "map_status": state, "kind": "certification", "domain": "Trades", "sources": ["Source A"]}, **more)


def title(*names):
    return [{"issuing_agency": n} for n in names]


RULES = {
    "aliases": {"Welders Soc of America": "American Welders Society", "The American Welders Society Inc": "American Welders Society"},
    "aliases_by_credential": {"Academy of": {"Crew Chief": "Academy of Fire", "Range Officer": "Academy of Police"},
                              "Carpenters North / Carpenters South": {"Millwright": "Carpenters North", "Drywall": "Carpenters South"}},
    "parent_organizations": {"Board of Nurses": "Department of Licenses", "Board of Roofers": "Department of Licenses",
                             "Far Institute": "Stay Group (SG)"},
    "parent_only": {"Department of Licenses": "Its boards issue the licenses."},
    "not_issuers": {"Employer Issued": "A placeholder, not a named agency."},
}
# The catalog's own build has settled Plumber already; the title Roofer is MAP's, so the list's build settles that one.
SETTLED = {"issuers": {"Board of Plumbers": {"Department of Licenses": ["Plumber", "Pipefitter"]}, "Board of Roofers": {"Department of Licenses": ["Roofer"]}},
           "held": [{"named": "Department of Licenses", "credential": "Barber", "why": "Two boards."}]}
CATALOG = [
    cred("American Welders Society", "Certified Welder", "articulated"),
    cred("American  Welders Society&#8203;", "Certified Welder "),                    # the same credential from a second source
    cred("Welders Soc of America", "Weld Inspector", sources=["Source B"]),
    cred("Academy of", "Crew Chief"), cred("Academy of", "Range Officer"), cred("Academy of", "Drone Pilot"),
    cred("Department of Licenses", "Nurse", kind="license"), cred("Department of Licenses", "Barber", kind="license"),
    cred("Board of Plumbers", "Plumber", kind="license", source_issuer="Department of Licenses"),
    cred("Quiet Council", "Quiet Badge", "exhibit, not yet articulated"),
    cred("Far Institute", "Far Badge"),
]
REFERENCE = {
    "Weld Theory": title("The American Welders Society Inc"),
    "Nurse": title("Board of Nurses"), "Roofer": title("Department of Licenses"), "Millwright": title("Carpenters North / Carpenters South"),
    "Drywall": title("Carpenters North / Carpenters South"), "Tile Setter": title("Carpenters North / Carpenters South"),
    "Slow Badge": title("Slow Agency"), "Old Badge": title("Gone Group"), "Kept Badge": title("Stay Group", "Board of Nurses"),
    "Shop Class": title("Valley High School"), "On the Job": title("Employer Issued"), "Not Classified": title(None, ""),
}
LOCAL = {"raw " + t: {"unified_title": t} for t in REFERENCE if t != "Old Badge"}
LOCAL.update({"old 1": {"unified_title": "Old Badge", "left_map": {"decision": "removed"}}, "old 2": {"unified_title": "Old Badge", "left_map": {"decision": "removed"}},
              "left": {"unified_title": "Kept Badge", "left_map": {"decision": "removed"}}, "_about": {"note": "no title here"}})
KEPT = {"ppm": {"L": ["Mapper"], "R": [["A college", "Asked", "", "", "", "1"]]}, "training_agencies": {"L": ["Lines"], "R": [["A trainer", "Articulated", "", "", "", "4"]]}}
REGISTRY = {"_about": "old words", "_as_of": "2026-12-18", "ppm": KEPT["ppm"], "agency_issuers": {"L": [], "R": [["Welders Soc of America", "In MAP, exhibit not yet articulated"]]},
            "training_agencies": KEPT["training_agencies"]}


def tree(rules=RULES, catalog=CATALOG, reference=REFERENCE, local=LOCAL):
    root = tempfile.mkdtemp(prefix="agency_issuers_")
    for rel, data in ((B.CATALOG, {"_inputs": {"cer_generated_at": "2026-12-30T07:00:00+00:00"}, "credentials": catalog}), (B.REFERENCE, reference),
                      (B.LOCAL, local), (B.RULES, rules), (credential_issuers.FILE, SETTLED), (B.OUT, REGISTRY)):
        os.makedirs(os.path.dirname(os.path.join(root, rel)), exist_ok=True)
        with open(os.path.join(root, rel), "w", encoding="utf-8") as f:
            json.dump(data, f)
    return root


def run(root, *flags):
    out = io.StringIO()
    with contextlib.redirect_stdout(out):
        rc = B.main(["--root", root] + list(flags))
    return rc, out.getvalue()


def named(part):
    """name -> its row, by column."""
    return {r[0]: dict(zip(["status"], r[1:2]), **dict(zip(part["L"], r[5:]))) for r in part["R"]}


root = tree()
before = open(os.path.join(root, B.OUT), encoding="utf-8").read()
rc, said = run(root, "--check")
check("(B) --check says which files are behind their sources, and writes nothing", rc == 1 and B.OUT in said and B.LEFT_OFF in said
      and open(os.path.join(root, B.OUT), encoding="utf-8").read() == before and not os.path.exists(os.path.join(root, B.LEFT_OFF)), (rc, said))
rc, said = run(root)
text = open(os.path.join(root, B.OUT), encoding="utf-8").read()
doc = json.loads(text)
rows = named(doc[B.PART])
check("(B) the list is written, one row for each issuer and no more", rc == 0 and sorted(rows) == sorted([
    "American Welders Society", "Academy of", "Academy of Fire", "Academy of Police", "Board of Nurses", "Board of Plumbers", "Board of Roofers", "Carpenters North", "Carpenters South",
    "Carpenters North / Carpenters South", "Far Institute", "Quiet Council", "Slow Agency", "Stay Group (SG)"]) and len(doc[B.PART]["R"]) == len(rows), sorted(rows))
check("(B) the two other lists stay as they are", all(doc[k] == v for k, v in KEPT.items()) and doc["_as_of"] == "2026-12-18", doc)
check("(B) the list carries the day of the data it read", doc[B.PART]["as_of"] == "2026-12-30T07:00:00+00:00", doc[B.PART].get("as_of"))
rc, said2 = run(root)
check("(B) a second run finds nothing to write, and --check passes", rc == 0 and "unchanged" in said2 and run(root, "--check")[0] == 0
      and open(os.path.join(root, B.OUT), encoding="utf-8").read() == text, said2)

check("(S) an issuer on a MAP exhibit with no credit reads In MAP, and one MAP never names reads Not in MAP",
      rows["Slow Agency"]["status"] == "In MAP" and rows["Quiet Council"]["status"] == "In MAP" and rows["Far Institute"]["status"] == "Not in MAP",
      {k: v["status"] for k, v in rows.items()})
check("(S) no row and no heading of the list speaks of credit", not any(w in json.dumps(doc[B.PART]).casefold() for w in ("articulated", "no credit"))
      and {r[1] for r in doc[B.PART]["R"]} == {"In MAP", "Not in MAP"}, doc[B.PART])

weld = rows["American Welders Society"]
check("(M) three spellings are one row under the settled name, with the others beside it", weld["Issuer name variants in COBI"].split("; ") == ["The American Welders Society Inc", "Welders Soc of America"], weld)
check("(M) its credentials and exhibits are counted together, a credential with two catalog rows once",
      (weld["Catalog credentials"], weld["Catalog credentials in MAP"], weld["MAP exhibits naming this issuer"], weld["Catalog sources"]) == (2, 1, 1, "Source A, Source B"), weld)
check("(M) a cut-off name is placed by credential, and its row holds only the one nobody placed",
      (rows["Academy of Fire"]["Sample catalog credentials"], rows["Academy of Police"]["Sample catalog credentials"], rows["Academy of"]["Sample catalog credentials"]) == ("Crew Chief", "Range Officer", "Drone Pilot"), rows)
check("(M) a label that joins two bodies is split the same way, and the title held keeps the label",
      (rows["Carpenters North"]["Sample MAP exhibits"], rows["Carpenters South"]["Sample MAP exhibits"], rows["Carpenters North / Carpenters South"]["Sample MAP exhibits"]) == ("Millwright", "Drywall", "Tile Setter"), rows)

check("(P) a parent organization has no row, and is named on its board's", "Department of Licenses" not in rows and rows["Board of Nurses"]["Parent organization"] == "Department of Licenses"
      and rows["Quiet Council"]["Parent organization"] == "", rows["Board of Nurses"])
check("(P) a parent with a row of its own reads the same there and on its issuer's row", rows["Far Institute"]["Parent organization"] == "Stay Group (SG)"
      and rows["Stay Group (SG)"]["Issuer name variants in COBI"] == "Stay Group", (rows["Far Institute"], sorted(rows)))
check("(P) a credential whose source names the parent stands under its own issuer, from the catalog and from a MAP title",
      (rows["Board of Plumbers"]["Sample catalog credentials"], rows["Board of Plumbers"]["status"]) == ("Plumber", "Not in MAP")
      and (rows["Board of Roofers"]["Sample MAP exhibits"], rows["Board of Roofers"]["status"], rows["Board of Roofers"]["Parent organization"]) == ("Roofer", "In MAP", "Department of Licenses"),
      (rows["Board of Plumbers"], rows["Board of Roofers"]))
check("(P) and the parent is no spelling of the issuer's name", (rows["Board of Roofers"]["Issuer name variants in COBI"], rows["Board of Plumbers"]["Issuer name variants in COBI"]) == ("", ""), rows["Board of Roofers"])
check("(P) the list counts the credentials that name the parent alone, for the page to say", doc[B.PART]["waiting"] == {"Department of Licenses": 2}, doc[B.PART]["waiting"])
issuers, left = B.gather(CATALOG, REFERENCE, B.removed_titles(LOCAL), B.Rules(RULES))
holds = lambda t, its: sorted(k for k, it in its.items() if t in it.titles or B.name_key(t) in it.credentials)  # noqa: E731
check("(P) a license its board issues counts under the board alone", holds("Nurse", issuers) == ["board of nurses"], holds("Nurse", issuers))

off_text = open(os.path.join(root, B.LEFT_OFF), encoding="utf-8").read()
off = {k: v for k, v in json.loads(off_text).items() if k != "_about"}
check("(B) what the list leaves out is in a file beside it, each name under its reason", off == {
    "waiting": {"Department of Licenses": ["Barber", "Nurse"]},
    "not_placed": {"Academy of": ["Drone Pilot"], "Carpenters North / Carpenters South": ["Tile Setter"]},
    "left_off": {"A placeholder, not a named agency.": ["Employer Issued"], "A school, by its name.": ["Valley High School"]},
    "left_map": ["Old Badge"], "no_credential": ["pipefitter (Board of Plumbers)"]}, off)
check("(B) the file holds one name to a line, so a new one is one line of a diff", all('"%s"' % n in {x.strip().rstrip(",") for x in off_text.split("\n")} for n in ("Barber", "Nurse", "Old Badge", "Valley High School")), off_text)
for what, line in (("the licenses waiting for their issuer", "waiting for the issuer to be named, 2 of Department of Licenses: Barber; Nurse"), ("the credential no rule places", "not placed, so the name keeps its row, 1 of Academy of: Drone Pilot"),
                   ("the title held", "1 of Carpenters North / Carpenters South: Tile Setter"), ("a title that left MAP", "left MAP, so it names no issuer: Old Badge"),
                   ("a school", "A school, by its name. Valley High School"), ("a placeholder, with its reason", "A placeholder, not a named agency. Employer Issued"),
                   ("a decision that meets no credential", "a decision that meets no credential: pipefitter (Board of Plumbers)")):
    check("(B) the run says %s" % what, line in said, said)
with open(os.path.join(root, B.LEFT_OFF), "w", encoding="utf-8") as f:
    f.write(off_text.replace("Valley High School", "Hill High School"))
rc, said3 = run(root, "--check")
check("(B) --check reads the left-off file too", rc == 1 and B.LEFT_OFF in said3 and B.OUT not in said3, (rc, said3))
rc, said3 = run(root, "--quiet")
check("(B) a run mends the file that is behind and leaves the other", rc == 0 and B.LEFT_OFF in said3 and B.OUT not in said3
      and open(os.path.join(root, B.LEFT_OFF), encoding="utf-8").read() == off_text, said3)
check("(B) a title with one local title still in MAP names its issuer, one with none does not", "Stay Group (SG)" in rows and "Gone Group" not in rows, sorted(rows))

twice = json.loads(json.dumps(RULES))
twice["aliases"]["WELDERS SOC. OF AMERICA"] = "Another Society"
bad = tree(rules=twice)
try:
    run(bad)
    check("(M) one spelling sent to two issuers stops the build", False, "it built")
except SystemExit as e:
    check("(M) one spelling sent to two issuers stops the build", "two issuers for one spelling" in str(e), e)
for d in (root, bad):
    shutil.rmtree(d)

# The real tree, in memory. Every check follows the decisions file, so a new decision needs no edit here.
D, SET = B.load(ROOT, B.RULES), B.load(ROOT, credential_issuers.FILE)
rules = B.Rules(D, credential_issuers.settled(ROOT))
part, left = B.build(ROOT)
issuers, _ = B.gather(B.load(ROOT, B.CATALOG)["credentials"], B.load(ROOT, B.REFERENCE), B.removed_titles(B.load(ROOT, B.LOCAL)), rules)
real = named(part)
folds = {B.fold(n) for n in real}
own = [a for a, to in D["aliases"].items() if B.fold(a) != B.fold(to) and B.fold(a) in folds]
check("real: none of the %d merged spellings has a row of its own" % len(D["aliases"]), len(D["aliases"]) > 50 and not own, own)
still = [n for n in D["aliases_by_credential"] if B.fold(n) in folds and n not in left["not_placed"]]
check("real: a name placed by credential has a row only for a credential nobody placed", len(D["aliases_by_credential"]) > 10 and not still, still)
check("real: the Department of Consumer Affairs is a parent organization with no row", "California Department of Consumer Affairs" in D["parent_only"]
      and not [n for n in D["parent_only"] if B.fold(n) in folds], [n for n in D["parent_only"] if B.fold(n) in folds])
astray = [(c, named, rules.issuer(named, c)[0]) for to, sources in SET["issuers"].items() for named, creds in sources.items() for c in creds
          if B.fold(rules.issuer(named, c)[0]) != B.fold(rules.issuer(to, c)[0]) or B.fold(rules.issuer(to, c)[0]) in rules.parent_only]
check("real: each credential whose source names another body stands under the issuer the file gives", len(SET["issuers"]) > 50 and not astray, astray[:5])
own_parent = [n for n, r in real.items() if r["Parent organization"] and B.fold(r["Parent organization"]) in {B.fold(x) for x in r["Issuer name variants in COBI"].split("; ")}]
check("real: no issuer has its parent organization among the spellings of its name", not own_parent, own_parent[:5])
loose = [(h["credential"], rules.issuer(h["named"], h["credential"])[0]) for h in SET["held"] + SET["kept"]
         if B.fold(rules.issuer(h["named"], h["credential"])[0]) != B.fold(rules.alias.get(B.fold(h["named"]), h["named"]))]
check("real: a credential held for a check keeps the body its source names", not loose, loose[:5])
lcsw = [t for t in B.load(ROOT, B.REFERENCE) if t.startswith("Licensed Clinical Social Worker")]
check("real: Licensed Clinical Social Worker counts once, under the Board of Behavioral Sciences", len(lcsw) >= 1 and all(
    holds(t, issuers) == [B.fold("California Board of Behavioral Sciences")] for t in lcsw), [(t, holds(t, issuers)) for t in lcsw])
kin = {n: r["Parent organization"] for n, r in real.items() if r["Parent organization"]}
check("real: each parent organization the file names stands on its issuer's row", kin == {n: p for n, p in D["parent_organizations"].items() if n in real} and len(kin) >= 2, kin)
check("real: every row reads In MAP or Not in MAP", len(real) == len(part["R"]) > 1000 and {r["status"] for r in real.values()} == {"In MAP", "Not in MAP"}, {r["status"] for r in real.values()})
gone, state = B.removed_titles(B.load(ROOT, B.LOCAL)), {B.fold(n): r["status"] for n, r in real.items()}
missed = sorted({n for t, records in B.load(ROOT, B.REFERENCE).items() if t not in gone for n in (B.clean(r.get("issuing_agency")) for r in records)
                 if n and not any(n in names for names in left["left_off"].values()) and state.get(B.fold(rules.issuer(n, t)[0])) != "In MAP"})
check("real: every issuer a MAP exhibit names is on the list as In MAP, or is named among those left off", not missed, missed)

print()
if fails:
    print("%d of %d failed" % (len(fails), ran))
    sys.exit(1)
print("all %d passed" % ran)
