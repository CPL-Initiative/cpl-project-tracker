#!/usr/bin/env python3
"""The certifications a program's page can offer to request (kb/_cert_fields.py, library/adopt/fields/).

Sam, 2026-12-28: "should be an opportunity for everyone to see what's already approved and what could be adopted or
requested. there are still hundreds of certifications out there that haven't been evaluated for credit and could be".
Guarded here:
  - a retired certification, an exam, one with no field code and one MAP holds under another name never reach the page, nor
    a training school's own program or another state's license;
  - two listings of one certification are one row, and two issuers' certifications of one name stay two;
  - the match reads a certification's own words beside the program's courses, and soft words alone match nothing;
  - a certification whose issuer asks for a graduate or professional degree first, or for the license that comes from one, never
    reaches the page: by its issuer, by its title, or by the list read by hand (kb/cert_graduate_first.json). Each is printed by
    name with what the issuer asks for. What a registered nurse, a technician or a teacher can earn stays;
  - CPL-AI's ratings leave out what the college credits already, what its course could adopt, limited evidence, and a
    course no program asks for;
  - a certification any California community college credits is never one to request: under another name MAP holds it, it
    leaves the list; rated by CPL-AI, it says which colleges credit it, and whether the course teaches it;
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
import re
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
SOFTER = [("Designer Specialist", "Interior Design", ["Introduction to Interior Design"]), ("Certified Associate: Programmer", "Engineering", ["Programming in MATLAB"]),
          ("General Communications Technician - Level 1", "Cybersecurity", ["Professional Communications"])]
check("nor does a word taught in every field: a home electronics designer is no interior designer, and an interior designer still is",
      [kind(*x) for x in SOFTER] == ["", "", ""] and kind("Certified Interior Designer", *SOFTER[0][1:]) == "all", str([kind(*x) for x in SOFTER]))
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
    row("Bilingual Medical Assistant", "National Latino Education Inst. (NLEI)"),
    row("Nurse Practitioner Certification", "LARA - Bureau of Professional Licensing"),
    row("Medical Assistant Supervision", "American Board of Family Medicine"),
    {"issuer": "A row with no name", "map_status": "not in MAP"},
]
LISTED = {(r.get("name"), r["issuer"]): {"t": r.get("name"), "i": r["issuer"]} for r in CATALOG}
TAKEN = [C.Name("ASE A4: Suspension and Steering", "National Institute for Automotive Service Excellence (ASE)")]
rows, left, gone = C.candidates(CATALOG, LISTED, TAKEN, {})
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
AGAIN = [row("Microsoft 365 Fundamentals", "Microsoft", code="11.0101", status="retired"), row("Microsoft 365 Certified: Fundamentals", "Microsoft", code="11.0101"),
         row("Microsoft 365 Certified: Fundamentals", "Another Issuer", code="11.0101")]
rows_, left_, _ = C.candidates(AGAIN, {(r["name"], r["issuer"]): {"t": r["name"], "i": r["issuer"]} for r in AGAIN}, [], {})
check("a retired certification listed again without the flag stays out, and another issuer's of that name stays in",
      [r["row"]["issuer"] for r in rows_] == ["Another Issuer"] and left_["retired"] == 2, str([left_, [r["row"] for r in rows_]]))
# A state board issues the license, and its name may not say California; the department above it does (S881).
BOARD = dict(row("Structural Pest Control Field Representative", "Structural Pest Control Board"), parent_organization="California Department of Consumer Affairs")
HELD = [C.Name("Structural Pest Control Field Representative License", "California Department of Consumer Affairs")]
of_board = C.candidates([BOARD], {(BOARD["name"], BOARD["issuer"]): {"t": BOARD["name"], "i": BOARD["issuer"]}}, HELD, {})
check("a license MAP holds under the state's name stays out when the catalog names its board", of_board[0] == [] and of_board[1] == {"held": 1}, str(of_board[1]))
check("the best known comes first", names[0][0].startswith("Certified Clinical"), str(names))
check("a training school's own program and another state's license stay out, each counted", (left.get("school"), left.get("state")) == (1, 1) and not any("Bilingual" in n or "Nurse" in n for n, _ in names), str(left))
# ── A board that certifies doctors ── Each issuer is one the catalog holds.
SAYS = [bool(C.DOCTORS.search(i)) for i in (
    "American Board of Professional Psychology", "American Board of Emergency Medicine (ABEM)", "American Osteopathic Board of Pathology", "American Board of Pediatric Dentistry",
    "Board of Pharmacy Specialties", "American Board of Oral and Maxillofacial Surgeons", "American College of Sports Medicine", "National Academy of Sports Medicine",
    "Dental Assisting National Board", "American Board of Managed Care Nursing", "American Board of Certification for Gastroenterology Nurses",
    "American Board of Opticianry and the National Contact Lens Examiners", "American Board of Cardiovascular Perfusion")]
check("a board of physicians, dentists, psychologists or pharmacists is known, and one of nurses, opticians or trainers is not one", SAYS == [True] * 6 + [False] * 7, str(SAYS))
check("a doctors' board leaves the list, counted, and the build knows its name", left.get("graduate") == 1 and [x["row"]["name"] for x in gone] == ["Medical Assistant Supervision"]
      and not any("Supervision" in n for n, _ in names), str([left, names]))

# ── What needs a graduate or professional degree first ── The titles are the catalog's own.
REVIEWED = C.graduate_first(ROOT)
TITLES = (("Family Nurse Practitioner", 1), ("Certified Nurse Midwife", 1), ("Certified Registered Nurse Anesthetists", 1), ("Adult-Gerontology Clinical Nurse Specialist Certification", 1),
          ("Certified Wound Care Nurse - Advance Practice", 1), ("Physician Assistant - Certified", 1), ("Certified Anesthesiologist Assistants", 1), ("Certified Physician Executive", 1),
          ("Certified Correctional Health Professional - Physician", 1), ("Certification for Competency in Cardiac Electrophysiology for the Physician", 1), ("Certified Specialty Pharmacist", 1), ("Nationally Certified School Psychologist", 1), ("Masters Level - Registered Addiction Specialist", 1),
          ("Certified Wound Care Nurse", 0), ("Orthopaedic Physician's Assistant Certification", 0), ("Certified Coding Specialist - Physician-based", 0), ("Certified Specialist Physician Practice Management", 0),
          ("Certified Pharmacy Technician", 0), ("Master Level Sign Language", 0), ("Registered Nurse Assistant at Surgery - Certified", 0), ("Certified Professional Midwife", 0))
check("⭐ a title that names a graduate profession is known by it, and a nurse's, a technician's or a coder's is not one",
      [bool(C.asks_first(t, "Any Issuer", {})) for t, _ in TITLES] == [bool(y) for _, y in TITLES], str([t for t, y in TITLES if bool(C.asks_first(t, "Any Issuer", {})) != bool(y)]))
check("a doctors' board's certification for the technologist who works with them needs no doctor's license",
      [C.asks_first(*x, REVIEWED) for x in (("Registered Sleep Technologist Certification", "American Board of Sleep Medicine"), ("Certified Nerve Conduction Technologist", "American Board of Electrodiagnostic Medicine"),
                                            ("Sleep Medicine", "American Board of Sleep Medicine"))] == ["", "", "a doctor's license"])
check("a certification that does not say so in its title is on the list read by hand, under its own issuer and no other",
      C.asks_first("National Certified Counselor", "National Board for Certified Counselors", REVIEWED) == "a master's in counseling"
      and not C.asks_first("National Certified Counselor", "Another Issuer", REVIEWED))
AGAIN = [row("Psychiatric-Mental Health Nurse Practitioner", "American Nurses Credentialing Center"), row("Certified Psychiatric-Mental Health Nurse Practitioner", "American Nurses Credentialing Center")]
two = C.candidates(AGAIN, {(r["name"], r["issuer"]): {"t": r["name"]} for r in AGAIN}, [], {})
check("a second listing of one that leaves is still a second listing", (len(two[0]), two[1]) == (0, {"twice": 1, "graduate": 1}), str(two[1]))
check("a row whose card is gone from the adoption page stays out", C.candidates(CATALOG[:1], {}, [], {})[1] == {"in MAP": 1})
check("a name prints clean: entities, trademark signs, escapes and capitals",
      [C.clean("Implementation Professional&copy;Delta"), C.clean("Pipe \\[Certified Welder\\]"), C.clean("UPC RESIDENTIAL AND COMMERCIAL PLUMBING INSPECTOR"), C.clean("Therapist  (OTR\u00ae)")]
      == ["Implementation Professional Delta", "Pipe [Certified Welder]", "UPC Residential and Commercial Plumbing Inspector", "Therapist (OTR)"])
check("the short form is the name's own initials, never an order number",
      [C.short("Certified Clinical Medical Assistant (CCMA)", "CCMA"), C.short("Medical Assistant", "MA2025"), C.short("Entry-Level Welder", "SENSE")] == ["CCMA", "", ""])

# ── One certification under two names ── (the catalog's name and issuer, MAP's title and issuer: each pair is real)
MOS, NFPA, FAA = "Microsoft Office Specialist: ", "National Fire Protection Association", "Federal Aviation Administration"
ONE = [("Certified Fire Inspector I", NFPA, "Fire Inspector 1", NFPA + " (NFPA)"),
       (MOS + "Excel Associate, Office 2019", "Microsoft", MOS + "Excel", "Microsoft"),
       (MOS + "Word Expert, Microsoft 365 Apps", "Microsoft", MOS + "Word or Word Expert", "Microsoft"),
       ("Section 608 Technician Certification (Type I)", "Environmental Protection Agency", "EPA Section 608 Technician Certification", "U.S. Environmental Protection Agency (EPA)"),
       ("Remote Pilot Certificate", FAA, "FAA Remote Pilot Certificate (Part 107)", FAA + " (FAA)"),
       ("AutoCAD Certified Professional", "Autodesk", "Autodesk Certified User and Professional: AutoCAD", "Autodesk"),
       ("Commercial Carpenter", C.NCCER, "NCCER Commercial Carpenter Journey Level", "NCCER"),
       ("ServSafe Food Handler", "National Restaurant Association Educational Foundation", "Food Handler Card", "California Department of Public Health"),
       ("Uniform Certified Public Accountant", "National Association of State Boards of Accountancy", "California Certified Public Accountant (CPA) License", "California Board of Accountancy")]
TWO = [(MOS + "Excel Associate, Office 2019", "Microsoft", MOS + "Excel Expert", "Microsoft"),
       ("Certified Fire Inspector I", NFPA, "Fire Inspector 2", NFPA + " (NFPA)"),
       ("Electrician", "Another Issuer", "NCCER Commercial Electrician Level 1", "NCCER"),
       ("IoT Fundamentals Certificate", "ISACA", "IoT Fundamentals", "Cisco"),
       ("CISSP - Management", "ISC2", "CISSP: Certified Information Systems Security Professional", "ISC2"),
       ("Registered Dental Assistant", "American Medical Technologists", "Registered Dental Assistant (RDA) License", "Dental Board of California")]
told_ = lambda ps: [a for a, i, t, j in ps if C.Name(a, i).same(C.Name(t, j))]  # noqa: E731
check("a certification MAP holds under another name is known: an edition, a grade in Roman numerals, a part, a level, a name of its own",
      told_(ONE) == [p[0] for p in ONE], str([p[0] for p in ONE if p[0] not in told_(ONE)]))
check("another level, another grade and another issuer's certification stay their own", told_(TWO) == [], str(told_(TWO)))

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

# ── One that some college credits ── Security+ is approved at Alpha for a network security course; Excel Expert at Gamma,
# for advanced spreadsheets, under a name of MAP's that covers two levels; Data+ at none.
CREDIT = {"colleges": ["Alpha College", "Gamma College"], "credentials": {
    "CompTIA Security+": {"a": {"0": [3, [["CIS 9", "3 hours in Network Security"]]]}}, "CompTIA Data+": {"a": {}},
    MOS + "Excel or Excel Expert": {"a": {"1": [3, [["CIS 4", "3 hours in Advanced Spreadsheets"]]]}}}}
SECURE = {"colleges": ["Alpha College", "Beta College"], "by_exhibit": {
    "CompTIA Security+": [{"code": "comptia1", "title": "CompTIA Security+", "kind": "exact", "by_college": {
        "0": [["CIS 9", "Network Security", 1, 10, 10, 1]],
        "1": [["CIS 50", "Introduction to Network Security", 1, 9, 10, 2], ["CIS 51", "Web Page Design", 1, 7, 10, 3], ["CIS 52", "Network Security II", 2, 5, 10, 4]]}}],
    "CompTIA Data+": [{"code": "comptia6", "title": "CompTIA Data+", "kind": "title", "by_college": {"1": [["CIS 50", "Introduction to Network Security", 1, 5, 5, 2]]}}],
    MOS + "Excel Expert": [{"code": "microsoft9", "title": MOS + "Excel Expert", "kind": "exact", "by_college": {"1": [["CIS 60", "Spreadsheets for Business", 1, 6, 7, 5]]}}]}}
SEC = {"credentials": [{"t": "CompTIA Security+", "i": "CompTIA", "a": [[0, 3, ""]], "c": []}, {"t": MOS + "Excel Expert", "i": "Microsoft", "a": [], "c": []}]}
sure, off_sure = C.ratings(SECURE, SEC, MORE, B.issuer_agrees, None, CREDIT, [C.Name(t, i) for t, i in (("CompTIA Security+", "CompTIA"), (MOS + "Excel or Excel Expert", "Microsoft"))])
at = {n[0]: i for i, n in enumerate(sure["names"])}
beta = sure["colleges"].get("Beta College", {})
check("a rated certification says which colleges credit it, under any name MAP holds it, and one that none credits says nothing",
      [sure["names"][at[n]][5:] for n in ("CompTIA Security+", MOS + "Excel Expert", "CompTIA Data+")] == [[["Alpha College"]], [["Gamma College"]], []], str(sure["names"]))
check("where other colleges credit it and the course teaches it, the rating says so; a course on something else, and a weaker rating, do not",
      beta == {"CIS50": "%d.1.5.5 %d.1.9.10.1" % (at["CompTIA Data+"], at["CompTIA Security+"]), "CIS51": "%d.1.7.10" % at["CompTIA Security+"],
               "CIS52": "%d.2.5.10" % at["CompTIA Security+"], "CIS60": "%d.1.6.7.1" % at[MOS + "Excel Expert"]}
      and (off_sure["taught"], off_sure["elsewhere"], off_sure["new"]) == (2, 2, 1), json.dumps([beta, off_sure]))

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
    os.makedirs(os.path.join(tmp, "kb", "reference"), exist_ok=True)
    with open(os.path.join(tmp, "kb", "reference", "credential_issuers.json"), "w", encoding="utf-8") as f:   # the build stops where it is missing
        json.dump({"issuers": {}, "held": []}, f)
    try:
        whole(tmp, 50)
        stopped = False
    except FileNotFoundError as e:
        stopped = C.GRADUATE in str(e)
    check("a build that cannot find the list read by hand stops, and offers nothing it was meant to leave out", stopped)
    with open(os.path.join(tmp, C.GRADUATE), "w", encoding="utf-8") as f:
        json.dump({"certifications": [{"issuer": "Someone", "name": "Not In The Catalog", "needs": "a master's degree"}]}, f)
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
          health["fields"]["51.0801"][0] == ["Certified Clinical Medical Assistant (CCMA)", 0, "CCMA"] and health["issuers"][0] == ["National Healthcareer Association (NHA)", "NHA"]
          and not any("Board of Family Medicine" in i[0] or len(i) > 2 for i in health["issuers"]), str([health["fields"]["51.0801"][0], health["issuers"]]))
    check("each one left out is printed by name with what its issuer asks for, and so is a line of the list the catalog has lost",
          any(re.search(r"first a doctor's license, 1: Medical Assistant Supervision \(American Board of Family Medicine\)", x) for x in C.said(told))
          and any("no longer lists Not In The Catalog" in x for x in C.said(told)) and "1 needs a graduate or professional degree first" in C.said(told)[1], str(C.said(told)[:4]))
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

# ── What any college credits is never one to request, on the catalog and the ratings as they stand ── The key here is not the
# rule's: a name less its parentheses and the word certified, and an issuer less Inc., both alike.
def bare(s, drop=()):
    return " ".join(sorted(w for w in re.findall(r"[a-z0-9+#]+", re.sub(r"\([^()]*\)", " ", str(s or "").lower())) if w not in drop))


CERT = "certified certification certifications certificate certificates credential license the of and in for a an".split()
more = B.load_json(ROOT, B.OUT_MORE)
issuers_of = {t: "" for t in adoption["credentials"]}
issuers_of.update((c["t"], c.get("i") or "") for c in data["credentials"] + more["held"])
credited = {(bare(t, CERT), bare(issuers_of.get(t), ("inc", "llc"))): t for t, v in adoption["credentials"].items() if v.get("a") and issuers_of.get(t)}
live = [r for r in B.load_json(ROOT, C.CATALOG)["credentials"] if r.get("name")]
taken = [C.Name(t, i) for t, i in issuers_of.items() if C.OURS not in i]
open_to = C.candidates(live, {(r["name"], r.get("issuer")): {"t": r["name"], "i": r.get("issuer")} for r in live}, taken, REVIEWED)[0]
plain_held = [r["row"]["name"] for r in open_to if (bare(r["row"]["name"], CERT), bare(r["row"].get("issuer"), ("inc", "llc"))) in credited]
check("no certification to request carries the name and the issuer of one a college credits", len(open_to) > 1000 and not plain_held, str(plain_held[:9]))

# ── What needs a graduate degree first, on the catalog as it stands ──
offered = {(C.clean(r["row"]["name"]), C.clean(r["row"].get("issuer"))) for r in open_to}
NEVER = re.compile(r"nurse (?:practitioner|midwife|anesthetist)|clinical nurse specialist|advanced? practice|physician assistant|certified physician|pharmacist|school psychologist|forensic certified public", re.I)
still = sorted(n for n, _ in offered if NEVER.search(n))
check("⭐ nothing that needs a graduate degree first is offered: no nurse practitioner, physician assistant, pharmacist or forensic CPA", not still, str(still[:9]))
check("⭐ and nothing on the list read by hand, nor any doctors' board, is offered", not offered & set(REVIEWED) and not [i for n, i in offered if C.DOCTORS.search(i) and not C.HELPERS.search(n)], str(sorted(offered & set(REVIEWED))[:9]))
STAYS = ("Psychiatric Technician", "PMH-BC", "Certified Coding Specialist - Physician-based", "Certified Paraoptometric Assistant", "Veterinary Dental Technician - VTS (Dentistry)",
         "Certified Specialist Physician Practice Management", "Certified Pharmacy Technician Educator", "National Board Certification", "Certified Wound Care Nurse")
gone_too = [t for t in STAYS if not any(t in n for n, _ in offered)]
check("⭐ what a technician, a coder, a registered nurse or a teacher can earn is still offered", not gone_too, str(gone_too))
waiting = {k for keys, _ in C.by_hand(ROOT, "stays") for k in keys}
held_ = {(C.clean(r["name"]), C.clean(r.get("issuer"))) for r in live}
unlisted = sorted((r["name"], r["issuer"]) for part in ("certifications", "stays") for keys, r in C.by_hand(ROOT, part) if not keys & held_)
check("every line of the list names a certification the catalog holds", not unlisted, str(unlisted[:9]))
check("a title in doubt is still offered until its issuer's page is read", len(waiting) > 0 and not [x for x in waiting if C.asks_first(*x, REVIEWED)], str([x for x in waiting if C.asks_first(*x, REVIEWED)][:9]))

ai = B.load_json(ROOT, "library/adopt/adopt_ai.json")
lines = C.credit_lines(adoption)
certs_ = C.certifications(ai, data, more, B.issuer_agrees, lines, taken)
silent = [t for t, joined in ai["by_exhibit"].items() for c in joined if c.get("kind") != "related" and lines.get(C.folded(t))
          and not any(set(lines[C.folded(t)]) <= set(x["lines"]) for x in certs_ if c["code"] in {r["code"] for r in x["rated"]})]
check("every rated certification a college credits carries its colleges", len(certs_) > 30 and any(x["lines"] for x in certs_) and not silent, str(silent))


# ── A course that teaches it, on what colleges credit ── each college judged with its own lines kept out
def taught():
    """[right, wrong] of strong evidence alone, and of strong evidence where the course's title agrees too."""
    out = [0, 0], [0, 0]
    for x in (x for x in certs_ if x["lines"]):
        for c in x["rated"]:
            for col, courses in c["by_college"].items():
                college = ai["colleges"][int(col)] if col.isdigit() else col
                for r in courses if college in x["lines"] else ():
                    if r[2] == 1:
                        wrong = C.PC.compact(r[0]) not in x["lines"][college]
                        out[0][wrong] += 1
                        out[1][wrong] += x["teaches"](r[1], college)
    return out


alone, agreed = taught()
print("strong evidence alone: %d right, %d wrong (%d%%); where the course's title agrees: %d right, %d wrong (%d%%)"
      % (*alone, 100 * alone[0] / max(1, sum(alone)), *agreed, 100 * agreed[0] / max(1, sum(agreed))))
check("the course's title drops wrong ratings and keeps the right ones",
      agreed[0] >= .75 * alone[0] and agreed[0] / max(1, sum(agreed)) >= 1.1 * alone[0] / max(1, sum(alone)), str([alone, agreed]))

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
