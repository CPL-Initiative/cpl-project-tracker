#!/usr/bin/env python3
"""The certifications a program's page can offer to request (kb/_cert_fields.py, library/adopt/fields/).

Sam, 2026-12-28: "should be an opportunity for everyone to see what's already approved and what could be adopted or
requested. there are still hundreds of certifications out there that haven't been evaluated for credit and could be".
Guarded here:
  - a retired certification, an exam, one with no field code and one MAP holds under another name never reach the page;
  - two listings of one certification are one row, and two issuers' certifications of one name stay two;
  - the match reads a certification's own words beside the program's courses, and soft words alone match nothing;
  - CPL-AI's ratings leave out what the college credits already, what its course could adopt, limited evidence, and a
    course no program asks for;
  - an issuer's short name is one it uses itself, never initials worked out for it;
  - each two-digit field has its own file, so a program's page reads the index and one of them, and an empty one goes;
  - the bar is a measured share: a near field never above the same one, nothing under the floor, nothing on too few pairs.
THE SELF-RECALL TEST runs the match on the certifications MAP already holds, against the programs whose courses the
crediting colleges' own credit lines name, and prints right and wrong per kind. --pairs FILE writes those pairs for
tests/cpl_pathways_certs_match.test.js, which puts the page's own copy of the rule to them.

Run from the repo root: python3 tests/cert_fields_build_test.py [--pairs FILE]
"""
import json
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "kb"))
import _build_adopt_page as B  # noqa: E402
import _cert_fields as C  # noqa: E402

results = []


def check(name, cond, why=""):
    results.append((name, bool(cond), why))


# ── The match ──
MA = ["Medical Assisting Theory and Skills", "Medical Terminology", "Clinical Procedures"]


def kind(cert, program, courses):
    return C.fits(C.own(cert), C.titles_of(program, courses))[0]


check("every word of its own in one course, read with the program's title, is all",
      kind("Certified Clinical Medical Assistant (CCMA)", "Medical Assisting", MA) == "all")
check("half its words or more is most, and fewer is part or one",
      [kind("Certified Welding Inspector Bridge", "Welding", ["Welding Inspection"]), kind("Police and Public Safety Psychology", "Police Academy", ["Police Academy"]),
       kind("Certified Pharmacy Compounding Nurse", "Nursing", ["Nursing Care"])] == ["most", "one", "one"],
      str([kind("Certified Welding Inspector Bridge", "Welding", ["Welding Inspection"]), kind("Police and Public Safety Psychology", "Police Academy", ["Police Academy"]),
           kind("Certified Pharmacy Compounding Nurse", "Nursing", ["Nursing Care"])]))
check("a match on soft words alone counts for nothing", kind("Certified Office Manager", "Office Technology", ["Office Management"]) == "")
check("nursing and nurse read as one word, pharmacology and pharmacist as two",
      C.stem("nursing") == C.stem("nurse") and C.stem("pharmacology") != C.stem("pharmacist"))

# ── What reaches the file ──
def row(name, issuer, code="51.0801", **more):
    r = {"name": name, "issuer": issuer, "map_status": "not in MAP", "kind": "certification", "cip": {"code": code}, "sources": ["CareerOneStop"]}
    r.update(more)
    return r


CATALOG = [
    row("Certified Clinical Medical Assistant (CCMA)", "National Healthcareer Association (NHA)", acronym="CCMA", ctdl={"rank": 11}),
    row("Clinical Medical Assistant Certified", "National Healthcareer Association"),
    row("Patient Care Technician", "American Medical Technologists"),
    row("Patient Care Technician", "National Association for Health Professionals"),
    row("Old Medical Assistant", "Someone", status="retired"),
    row("Retiring Medical Assistant", "Someone", status="retiring"),
    row("Sports Science", "International Baccalaureate Organization (IBO)", kind="exam"),
    row("Medical Assistant With No Field", "Someone", code=None),
    row("Automobile & Light Truck Certification - A4 Suspension & Steering", "National Institute for Automotive Service Excellence", code="47.0604"),
    row("Known To MAP Already", "Someone", map_status="in MAP"),
    {"issuer": "A row with no name", "map_status": "not in MAP"},
]
LISTED = {(r.get("name"), r["issuer"]): {"t": r.get("name"), "i": r["issuer"]} for r in CATALOG}
TAKEN = [C.Name("ASE A4: Suspension and Steering", "National Institute for Automotive Service Excellence (ASE)")]
rows, left = C.candidates(CATALOG, LISTED, TAKEN)
names = [(r["row"]["name"], r["row"]["issuer"]) for r in rows]
check("a retired or retiring certification never reaches the file", not any("Old" in n or "Retiring" in n for n, _ in names) and left["retired"] == 2, str(left))
check("an exam and one with no field code stay out, each counted", left.get("exam") == 1 and left.get("no field") == 1, str(left))
check("one MAP holds under another name stays out: ASE's A4", left.get("held") == 1 and not any("A4" in n for n, _ in names), str(names))
check("a second listing of one certification is one row", left.get("twice") == 1 and sum("Clinical" in n for n, _ in names) == 1, str(names))
check("two issuers' certifications of one name stay two", sum(n == "Patient Care Technician" for n, _ in names) == 2, str(names))
TWICE = [(("Administrative Medical Assistant", "American Education"), ("Administrative Medical Assistant", "American Education Certification Association")),
         (("Certified SOLIDWORKS Expert - Simulation", "Dassault Systems/Solidworks Corporation"), ("Certified SOLIDWORKS Expert - Simulation", "SOLIDWORKS")),
         (("Anatomic Pathology", "American Board of Pathology"), ("Certification in Anatomic Pathology", "American Osteopathic Board of Pathology"))]
check("an issuer's name the catalog cut short is that issuer's, and two boards of one field stay two",
      [C.Name(*a).twin(C.Name(*b)) for a, b in TWICE] == [True, True, False], str([C.Name(*a).twin(C.Name(*b)) for a, b in TWICE]))
check("the best known comes first", names[0][0].startswith("Certified Clinical"), str(names))
check("a row whose card is gone from the adoption page stays out", C.candidates(CATALOG[:1], {}, [])[1] == {"in MAP": 1})
check("a name prints clean: entities, trademark signs, escapes and capitals",
      [C.clean("Implementation Professional&copy;Delta"), C.clean("Pipe \\[Certified Welder\\]"), C.clean("UPC RESIDENTIAL AND COMMERCIAL PLUMBING INSPECTOR"), C.clean("Therapist  (OTR\u00ae)")]
      == ["Implementation Professional Delta", "Pipe [Certified Welder]", "UPC Residential and Commercial Plumbing Inspector", "Therapist (OTR)"])
check("the short form is the name's own initials, never an order number",
      [C.short("Certified Clinical Medical Assistant (CCMA)", "CCMA"), C.short("Medical Assistant", "MA2025"), C.short("Entry-Level Welder", "SENSE")] == ["CCMA", "", ""])

# ── Whose it is ──
check("an issuer's short name is its letters in parentheses, a short whole name, or initials its own address starts with",
      [C.issuer_short("National Healthcareer Association (NHA)"), C.issuer_short("American Society of Phlebotomy Technicians", ["https://www.aspt.org/x"]),
       C.issuer_short("CompTIA"), C.issuer_short("Forest Stewards Guild, Inc."), C.issuer_short("The Automatic Transmission Rebuilders Association", ["https://members.atra.com"])]
      == ["NHA", "ASPT", "CompTIA", "", "ATRA"], str([C.issuer_short("Forest Stewards Guild, Inc.")]))
check("initials its address does not carry are left blank, never guessed",
      [C.issuer_short("Residential Energy Services Network", ["https://www.resnet.us"]), C.issuer_short("International Society of Automation Experts", ["https://www.isa.org"]),
       C.issuer_short("American Board of Medical Coders")] == ["", "", ""],
      str([C.issuer_short("Residential Energy Services Network", ["https://www.resnet.us"]), C.issuer_short("International Society of Automation Experts", ["https://www.isa.org"])]))
check("an issuer listed with and without its letters has one short name",
      C.issuers_short({"National Healthcareer Association (NHA)": [], "National Healthcareer Association": []}) == {"National Healthcareer Association (NHA)": "NHA", "National Healthcareer Association": "NHA"})

# ── CPL-AI's ratings ──
DATA = {"credentials": [{"t": "CompTIA Network+", "i": "CompTIA", "a": [[0, 3, ""]], "c": [[1, "CIS 21, CIS 22"]]}]}
MORE = {"held": [{"t": "Registered Dental Assistant (RDA) License", "i": "Dental Board of California"}],
        "harvested": [{"t": "Certified Welder (CW)", "i": "American Welding Society"}, {"t": "CompTIA Data+", "i": "CompTIA"}]}
AI = {"colleges": ["Alpha College", "Beta College"], "by_exhibit": {
    "CompTIA Network+": [{"code": "comptia10", "title": "CompTIA Network+", "kind": "exact", "by_college": {
        "0": [["CIS 1", "Networks", 1, 5, 6, 9]], "1": [["CIS 21", "Networks", 1, 5, 6, 1], ["CIS 30", "Networks II", 2, 4, 6, 2], ["CIS 40", "Web", 3, 1, 6, 3]]}}],
    "CompTIA Data+": [{"code": "comptia6", "title": "CompTIA Data+", "kind": "title", "by_college": {"1": [["CIS 30", "Networks II", 1, 5, 5, 2]]}}],
    "AWS D1.1 Structural Welder Qualification": [{"code": "aws1", "title": "AWS Certified Welder (CW)", "kind": "related", "by_college": {"0": [["WELD 1", "Welding", 1, 7, 9, 4]]}}],
    "Registered Dental Assistant (RDA) License": [{"code": "rda1", "title": "Registered Dental Assistant (RDA)", "kind": "exact", "by_college": {"Calbright College": [["DA 1", "Dental", 2, 3, 9, 5]]}}]}}
rated, off = C.ratings(AI, DATA, MORE, B.issuer_agrees)
who = {n[0]: (i, n) for i, n in enumerate(rated["names"])}
check("a certification the college credits already carries no rating there", "CIS1" not in rated["colleges"].get("Alpha College", {}) and off["credited"] == 1, str(off))
check("one its course could already adopt carries none, and limited evidence carries none",
      sorted(rated["colleges"]["Beta College"]) == ["CIS30"] and off["adoptable"] == 1 and off["limited"] == 1, json.dumps(rated["colleges"]))
check("a course's ratings are the strongest first", rated["colleges"]["Beta College"]["CIS30"] == "%d.1.5.5 %d.2.4.6" % (who["CompTIA Data+"][0], who["CompTIA Network+"][0]),
      rated["colleges"]["Beta College"]["CIS30"])
check("a rating joined to a sister credential opens the catalog's own row for it, with its issuer",
      who["AWS Certified Welder (CW)"][1] == ["AWS Certified Welder (CW)", "American Welding Society", "", "Certified Welder (CW)"], str(who["AWS Certified Welder (CW)"]))
asks, off_asked = C.ratings(AI, DATA, MORE, B.issuer_agrees, {"Alpha College": {"WELD1"}, "Beta College": set(), "Calbright College": {"DA1"}})
check("a course no program's record asks for carries no rating, and is counted", list(asks["colleges"]) == ["Alpha College", "Calbright College"] and off_asked["asked"] == 2, str(off_asked))
check("a card that takes no request says so", who["Registered Dental Assistant (RDA) License"][1][4:] == ["see"], str(who["Registered Dental Assistant (RDA) License"]))
check("a college with no column keeps its own name", rated["colleges"].get("Calbright College", {}).get("DA1"), str(list(rated["colleges"])))

# ── What MAP already holds ──
issuers = {"CompTIA": 0}
check("a credential an outside body issues is told from a class, a high school's course, an exam and military training",
      C.held({"CompTIA Network+": "CompTIA", "Introduction to Business": "California Community Colleges", "Culinary Arts 2": "Valley High School",
              "AP Biology": "College Board", "Military Police": "U.S. Army", "ACSM Exercise Physiologist": "American College of Sports Medicine (ACSM)", "Mystery": ""}, issuers)
      == {"ACSM Exercise Physiologist": 1, "CompTIA Network+": 0} and list(issuers) == ["CompTIA", "American College of Sports Medicine (ACSM)"], str(issuers))

# ── The bar ──
M = {"same": {"all": [80, 20], "most": [70, 30], "part": [10, 5], "one": [10, 90], "none": [1, 99]},
     "near": {"all": [95, 5], "most": [60, 40], "part": [20, 80], "one": [0, 50], "none": [1, 99]}}
check("each kind's bar is its measured share; a near field never above the same one, none on under 30 pairs, none under the floor",
      C.confidence(M) == {"same": {"all": 80, "most": 70}, "near": {"all": 80, "most": 60}}, str(C.confidence(M)))

# ── A whole file, on records of its own ──
PROGRAMS = [C.program("Alpha College", "00429", "Medical Assisting", "51.0801", {"MA305": "Medical Assisting Theory and Skills"}),
            C.program("Alpha College", "00430", "Welding", "48.0508", {"WLD1": "Arc Welding"}),
            C.program("Alpha College", "00431", "No Field", "", {"X1": "Medical Assisting"})]
INDUSTRY = {"types": ["Industry Certification"], "credentials": []}
ADOPTION = {"colleges": ["Alpha College"], "credentials": {}}


def whole(root, pairs):
    """build() with this many right pairs behind the measure."""
    keep = C.read_programs, C.measure
    C.read_programs, C.measure = lambda r: PROGRAMS, lambda *a: ({"same": {k: [pairs, 0] for k in C.KINDS + ("none",)}, "near": {k: [pairs, 0] for k in C.KINDS + ("none",)}}, 1)
    try:
        return C.build(root, INDUSTRY, {"harvested": list(LISTED.values())}, {}, ADOPTION, {}, B.issuer_agrees, "now")
    finally:
        C.read_programs, C.measure = keep


import tempfile  # noqa: E402
with tempfile.TemporaryDirectory() as tmp:
    os.makedirs(os.path.join(tmp, "kb"))
    with open(os.path.join(tmp, C.CATALOG), "w", encoding="utf-8") as f:
        json.dump({"credentials": CATALOG}, f)
    files, told = whole(tmp, 50)
    d, health = files["index.json"], files.get("51.json") or {"fields": {}, "issuers": []}
    check("a field's certifications are in the file of its first two digits, by six-digit code, and the index lists a program under its own, with no leading zeros",
          sorted(files) == ["51.json", "index.json"] and list(health["fields"]) == ["51.0801"] and d["programs"] == {"51.0801": "429"} and "fields" not in d,
          json.dumps([sorted(files), list(health["fields"]), d["programs"]]))
    check("a program with no field code is in no list", "431" not in json.dumps(d["programs"]))
    check("each file says its schema, which the page checks before it reads one", all(f["schema"] == C.SCHEMA == 1 for f in files.values()))
    check("what fits no program's courses is counted, not dropped in silence", told["left"].get("no match") == 2, str(told["left"]))
    check("every line main() prints has its reason in words", all(w in " ".join(C.said(told)) for w in ("retired or retiring", "no field code", "words match no program", "right", "wrong")))
    check("a certification's line is its name, its issuer, its short form and the issuer's page, no blanks at the end",
          health["fields"]["51.0801"][0] == ["Certified Clinical Medical Assistant (CCMA)", 0, "CCMA"] and health["issuers"][0] == ["National Healthcareer Association (NHA)", "NHA"],
          str([health["fields"]["51.0801"][0], health["issuers"]]))
    check("too few pairs to measure the match, and no file is written over the last one", whole(tmp, 10)[0] is None)
    out = os.path.join(tmp, "fields")
    first = B.write_folder(out, dict(files, **{"47.json": {"schema": 1, "issuers": [], "fields": {}}}))
    there = sorted(os.listdir(out))
    again = B.write_folder(out, files)
    check("a field with none left loses its file, a day that changes nothing writes nothing, and a day with no measure keeps the last",
          there == ["47.json", "51.json", "index.json"] and sorted(os.listdir(out)) == ["51.json", "index.json"] and "removed 47.json" in again
          and B.write_folder(out, whole(tmp, 50)[0]) == "unchanged" and "kept the last" in B.write_folder(out, None) and sorted(os.listdir(out)) == ["51.json", "index.json"],
          str([first, there, again]))

# ── The self-recall test, on the certifications MAP holds ──
adoption, data = B.load_json(ROOT, "kb/exhibits_adoption.json"), B.load_json(ROOT, B.OUT)
programs = C.read_programs(ROOT)
m, certs = C.measure(adoption, data, programs)
share = {w: {k: (100 * v[0] / sum(v) if sum(v) else 0) for k, v in m[w].items()} for w in m}
for w, said in (("same", "six digits"), ("near", "four digits")):
    print("recall, %s: %s" % (said, "; ".join("%s %d right, %d wrong (%d%%)" % (k, v[0], v[1], share[w][k]) for k, v in m[w].items())))
print("on %d certifications MAP holds" % certs)
check("the test stands on enough certifications to say anything", certs >= 100, str(certs))
check("in the same field the shares fall in the order the page ranks them", share["same"]["all"] > share["same"]["part"] > share["same"]["one"] > share["same"]["none"], str(share["same"]))
check("in a near field too", share["near"]["all"] > share["near"]["part"] > share["near"]["one"], str(share["near"]))
check("a chip is right more often than not, by a wide margin", min(share["same"]["all"], share["near"]["all"], share["same"]["most"]) >= 60, str(share))
check("a field code alone is not a match: with no shared word it is wrong far more often than right", max(share["same"]["none"], share["near"]["none"]) <= 35, str(share))


# ── CPL-AI's levels, on what colleges credit: a course's card makes a chip of the first alone ──
def levels(ai):
    """{level: [right, wrong]} over the courses CPL-AI rated at a college that credits the certification already: right
    where the college's own credit line names that course."""
    out = {1: [0, 0], 2: [0, 0], 3: [0, 0]}
    for title, certs in ai["by_exhibit"].items():
        credit = {adoption["colleges"][int(i)]: {C.PC.compact(k) for line in v[1] or [] for k in str(line[0] or "").split(",")}
                  for i, v in ((adoption["credentials"].get(title) or {}).get("a") or {}).items()}
        for c in (c for c in certs if c.get("kind") == "exact"):
            for col, courses in c["by_college"].items():
                named = credit.get(ai["colleges"][int(col)] if col.isdigit() else col)
                for r in courses if named else ():
                    out[r[2]][C.PC.compact(r[0]) not in named] += 1
    return out


rated_by = levels(B.load_json(ROOT, "library/adopt/adopt_ai.json"))
hit = {k: 100 * v[0] / max(1, sum(v)) for k, v in rated_by.items()}
print("recall, CPL-AI's levels: %s" % "; ".join("%d %d right, %d wrong (%d%%)" % (k, v[0], v[1], hit[k]) for k, v in rated_by.items()))
check("CPL-AI's strong evidence names the credited course far more often than its faculty interpretation does", sum(rated_by[1]) >= 100 and hit[1] >= 1.5 * hit[2], str(rated_by))

if "--pairs" in sys.argv:
    out = [{"t": x["t"], "near": x["near"], "right": x["right"], "title": x["program"]["title"], "courses": x["program"]["named"]}
           for x in C.pairs(adoption, data, programs)]
    with open(sys.argv[sys.argv.index("--pairs") + 1], "w", encoding="utf-8") as f:
        json.dump({"measured": m, "rule": C.rule(), "pairs": out}, f)

bad = [r for r in results if not r[1]]
for name, ok, why in results:
    print("%s %s%s" % ("PASS" if ok else "FAIL", name, "" if ok or not why else ": " + why))
print("%d/%d checks passed" % (len(results) - len(bad), len(results)))
sys.exit(1 if bad else 0)
