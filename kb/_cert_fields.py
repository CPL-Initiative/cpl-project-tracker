#!/usr/bin/env python3
"""_cert_fields.py: the certifications a program's page can offer to request (library/adopt/fields/).

Sam, 2026-12-28: "cpl pathways are really all CCC pathways and any with cpl opportunities available or adoptable embedded on
the course cards. should be an opportunity for everyone to see what's already approved and what could be adopted or
requested. there are still hundreds of certifications out there that haven't been evaluated for credit and could be".

kb/_build_adopt_page.py calls build() and writes the folder beside the adoption page's files; cpl_pathways_certs.js reads it.
index.json is read once, when the first pathway opens. A field's certifications are in the file of its first two digits
(51.json is health), read only when a program with certifications to request is opened. Three lists:
  fields    the credential catalog's certifications no California community college has evaluated, by six-digit field code
            (CIP), each with its issuer, its short form and the issuer's page. `programs`, in the index, names each program's code.
  rated     the certifications CPL-AI rated against each college's own courses (tier 1 strong evidence, tier 2 faculty
            interpretation), less those the college already credits, those its course could already adopt, and the courses
            no program's record asks for. Each says which colleges credit it: one some college credits is never a
            certification to request, and `teaches` says where a course could adopt it.
  held      the certifications, licenses and apprenticeships MAP already holds, by who issues each. A program's record names a
            credential and no more, so this is how its page tells CompTIA Network+ from a class called Introduction to Business.

LEFT OUT, each counted and printed by main(): a retired or retiring certification, under either of its listings; an exam
(AP and IB are not certifications); a training school's own program and another state's license (NOT_OURS, below); one with
no field code; one MAP holds under another name (held(), below); a second listing of one already in; one in a field no
program is in; and one whose words match no program's courses. Also left out, and printed by name: one whose issuer asks for a
graduate or professional degree first, or for the license that comes from one (asks_first(), below). No community college's
faculty would weigh a nurse practitioner's certification for a vocational nursing course.

THE MATCH. A field code alone is right about four times in ten (measure(), below), so a certification is read beside the
program's own courses: how many of its own words one course title holds, that title read with the program's. fits() names the
kind of match, and the page's 0 to 100 bar is that kind's own measured share, never a typed figure:
  all    every word of the certification's own        most   half of them or more, and at least two
  part   two or more, under half; or one of two       one    one of three or more
Words every certification carries (certified, technician, level) are no word of its own, and a match on soft words alone
(system, management, design) counts for nothing.

THE SELF-RECALL TEST. measure() puts the rule to the certifications MAP already holds: each takes a field code by the
catalog's own rule, and the answer, which the rule never sees, is the programs whose own courses the crediting college's
credit lines name. right and wrong go in the file as `measured`. A program in the field at the crediting college that lacks
the credited course counts as wrong, so the shares read low rather than high. tests/cert_fields_build_test.py holds it, and
tests/cpl_pathways_certs_match.test.js runs that test and puts the page's own copy of the rule to the same pairs.
"""
import csv
import html
import json
import os
import re
import sys
import unicodedata
from urllib.parse import urlsplit

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import _build_it_ai_credential_catalog as CAT  # noqa: E402  (the catalog's field rule, so the test runs the same one)
import credential_issuers  # noqa: E402
import _build_program_certs as PC  # noqa: E402  (the program records, their course sets and the course code fold)
from _build_program_ladders import EXPORT  # noqa: E402  (the state's program export, which carries the field code)

SCHEMA = 1
MEMBERS = "unified_courses_members.js"
CATALOG = "kb/it_ai_credential_catalog.json"
GRADUATE = "kb/cert_graduate_first.json"    # read title by title; its _about says how to change a line
OVER = ("retired", "retiring")
FLOOR = 25          # a kind of match measured under this stays off the page
LEAST = 30          # pairs a kind needs before its share is worth printing
KINDS = ("all", "most", "part", "one")
WHY = {"retired": "retired or retiring", "exam": "an exam, not a certification", "no field": "no field code",
       "school": "a training school's own program", "state": "another state's license",
       "in MAP": "MAP holds it under this name", "held": "MAP holds it under another name",
       "twice": "a second listing of one already in", "graduate": "needs a graduate or professional degree first", "no program": "in a field no program is in",
       "no match": "its words match no program's courses"}

# ── The words ────────────────────────────────────────────────────────────────────────────────────────────────────────
# Published in the file as `rule`, so the page reads the same lists and only the stem below is written twice.
STOP = set("of in an to by on at or is as be us no and the for with from".split())
PLAIN = set("""certified certification certifications certificate certificates credential credentials license licensed licenses
licensure registered registration registry national nationally american international california state professional
professionals specialist specialists associate associates technician technicians technologist technologists operator
operators practitioner practitioners expert level levels basic advanced intermediate entry master senior core exam
examination examinations test tests series standard standards new board center program programs course courses academy
training introduction introductory fundamentals fundamental essentials foundation foundations general comprehensive it i ii
iii iv v""".split())
SOFT = set("""technology technologies technical tech system systems management manager managers service services information
application applications support solutions solution administration administrator administrative operations office officer
science business professional using""".split())
# Taught in so many fields that one alone says nothing of a program: "design" put a home electronics certification (Designer
# Specialist) under every Interior Design title. Beside the colleges' own credit lines (teaching(), below) it still counts.
BROAD = set("design designs designer designers communication communications programmer programmers programming".split())
ENDS = ("icity", "ship", "ial", "ational", "ations", "ation", "ators", "ator", "ative", "ments", "ment", "ings", "ing", "ians",
        "ian", "ions", "ion", "ists", "ist", "ants", "ant", "ance", "ers", "er", "ors", "or", "ics", "ic", "als", "al", "ed", "es", "s")
# An acronym in parentheses says the name again: "Certified Clinical Medical Assistant (CCMA)".
SAID_AGAIN = re.compile(r"\s*\([A-Z0-9][A-Za-z0-9/+&-]{1,9}\)")


def stem(w):
    """nurse and nursing, mechanic and mechanical, inspector and inspection read as one word."""
    w = re.sub(r"ies$", "y", w)
    if re.search(r"eer(s|ing)?$", w):
        return re.sub(r"(s|ing)$", "", w)
    for _ in range(2):
        for s in ENDS:
            if w.endswith(s) and len(w) - len(s) >= 4:
                w = w[:-len(s)]
                break
        else:
            break
    return w[:-1] if len(w) > 4 and w[-1] in "ey" else w


def telling(t):
    t = re.sub(r"&[a-z]+;", " ", str(t or "").lower()).replace("'", "").replace("’", "")
    return [w for w in re.findall(r"[a-z0-9]+", t) if len(w) > 1 and w not in STOP]


def words(title):
    """A course's or a program's words."""
    return {stem(w) for w in telling(title)}


def own(name):
    """A certification's own words."""
    return {stem(w) for w in telling(SAID_AGAIN.sub(" ", str(name or ""))) if w not in PLAIN and not w.isdigit()}


SOFT_STEMS = {stem(w) for w in SOFT}
ALONE = SOFT_STEMS | {stem(w) for w in BROAD}       # no match on these alone


def fits(mine, titles):
    """(kind, share) of a certification's own words against the titles' words; ("", 0) where none is held."""
    m = 0
    for t in titles:
        both = mine & t
        if both - ALONE:
            m = max(m, len(both))
    n = len(mine)
    if not m:
        return "", 0
    return ("all" if m == n else "most" if m > 1 and m * 2 >= n else "part" if m > 1 or n == 2 else "one"), m / n


def rule():
    """The word lists, as the page reads them."""
    return {"stop": " ".join(sorted(STOP)), "plain": " ".join(sorted(PLAIN)), "soft": " ".join(sorted(ALONE)), "ends": " ".join(ENDS)}


def titles_of(program_title, course_titles):
    """What a certification is read against: the program's title, and each course's title read with it."""
    p = words(program_title)
    return [p] + [words(t) | p for t in course_titles]


# ── Names ────────────────────────────────────────────────────────────────────────────────────────────────────────────
SMALL = {"of", "and", "for", "the", "in", "on", "to", "at", "a", "an"}


def clean(t):
    """A name as a page prints it: entities read, trademark signs and escapes gone, one space between words, and a name
    typed in capitals in title case ("UPC RESIDENTIAL AND COMMERCIAL PLUMBING INSPECTOR")."""
    t = re.sub(r"[©®™]", " ", html.unescape(str(t or ""))).replace("\\", "")
    t = re.sub(r"\s+([,:;)])", r"\1", re.sub(r"\s+", " ", t)).strip(" -")
    if t.isupper() and len(t.split()) > 2:
        t = " ".join(w.lower() if w.lower() in SMALL else w if len(w) < 4 else w.capitalize() for w in t.split())
    return t


def short(name, acronym):
    """The short form people use, only where it is the name's own initials: CCMA, never a test's order number."""
    a = str(acronym or "").strip()
    if not re.fullmatch(r"[A-Z]{3,6}", a):
        return ""
    ws = [w for w in re.findall(r"[A-Za-z]+", SAID_AGAIN.sub(" ", name)) if w.lower() not in STOP and w.lower() != "a"]
    return a if "".join(w[0] for w in ws).upper() == a else ""


# ── Whose it is ──
# "Medical Assistant" beside CCMA and RMA does not say whose it is, so a chip puts the issuer's short name first: ASPT
# Medical Assistant. Initials can be worked out for any issuer and are often not the ones it uses, so they count only where
# the issuer's own web address starts with them (aspt.org), or a listing writes them in parentheses.
WORDS_ON = ("certif", "institut", "net", "intl", "derm", "medic", "nurs")   # resnet.us: RES and net, no RESN


def issuer_short(issuer, links=()):
    """An issuer's short name: its letters in parentheses, its whole name in one or two words, or its initials where its web
    address starts with them. Blank where nothing says so."""
    given = re.search(r"\(([A-Z][A-Za-z0-9&-]*[A-Z][A-Za-z0-9&-]*)\)", issuer)
    if given:
        return given.group(1)
    all_ = [w for w in re.findall(r"[^\s,()]+", issuer) if w.lower() not in SMALL and re.search(r"\w", w)]
    ws = [w for w in all_ if w.lower().strip(".") not in COMPANY]
    if len(ws) <= 2:
        return " ".join(ws)
    parts = [p for u in links for p in re.split(r"[.-]", urlsplit(u).netloc.lower())[:-1]]
    for take in (all_, ws):
        s = "".join(w[0] for w in take if w[0].isalpha()).lower()
        for p in parts:
            rest = p[len(s):] if p.startswith(s) else None
            if len(s) > 2 and (p in ("the" + s, "my" + s, "go" + s) or rest is not None and not (s[-1] + rest).startswith(WORDS_ON)):
                return s.upper()
    return ""


def issuers_short(links_of):
    """{issuer: short name} over {issuer: its pages}; an issuer listed with and without its letters is one."""
    def bare(i):
        return " ".join(w for w in re.findall(r"[a-z0-9]+", plain(re.sub(r"\([^)]*\)", " ", i)).lower()) if w not in COMPANY and w not in SMALL)
    out = {i: issuer_short(i, links) for i, links in links_of.items()}
    by = {bare(i): s for i, s in sorted(out.items()) if s}
    return {i: s or by.get(bare(i), "") for i, s in out.items()}


# ── Held under another name ──────────────────────────────────────────────────────────────────────────────────────────
# The catalog's join to MAP goes by name, so it lists "Automobile & Light Truck Certification - A4 Suspension & Steering"
# as new while 23 colleges credit "ASE A4: Suspension and Steering". The page says no college has evaluated what it lists,
# so a certification leaves the list when MAP holds the same name whoever issues it, or the same own words, or the same test
# number, from the same issuer. California's own licenses count as one issuer. Fire Inspector I is Fire Inspector 1, an
# edition is no other certification (Excel Associate, Office 2019), and neither is a level or a part only one of the two
# writes (Section 608's Type I). What no rule of words can see is in RENAMED.
APART = set("advanced master senior expert essentials essential fundamentals fundamental foundations foundation introduction "
            "introductory entry basic".split())     # these words name another certification: Excel, and Excel Expert
LEVELS = set("associate professional administrator core comprehensive intermediate user".split())
RANKED = set("user journey grade higher rating".split())      # they introduce a level or a kind, and name nothing themselves
EITHER = re.compile(r"\b(?:user|associate|professional|\d) (?:and|or) (?:certified )?(?:user|associate|professional|higher)\b")
EDITION = re.compile(r"[\s,:(-]+(?:microsoft 365 apps|office (?:19|20)\d\d|(?:19|20)\d\d|v?\d+\.\d+)\)?\s*$", re.I)
PART = re.compile(r"\s*\((?:type|part) \w+\)", re.I)
ROMAN = {"i": "1", "ii": "2", "iii": "3", "iv": "4", "v": "5"}
STATE = re.compile(r"california|\bstate\b.*\b(?:board|bureau)|contractors state", re.I)
COMPANY = {"inc", "llc", "ltd", "corporation", "company", "corp"}
CALLED = set("certified certification certifications certificate certificates credential credentials license licensed level the of in "
             "and for to on".split())       # what two listings of one certification write differently


def plain(t):
    return unicodedata.normalize("NFKD", str(t or "")).encode("ascii", "ignore").decode()


def initials(issuer):
    out = {m.lower() for m in re.findall(r"\b[A-Z][A-Z&]{1,7}\b", issuer)}
    for part in re.split(r"[/;(]", re.sub(r"\([^)]*\)", "", issuer)):
        w = [x for x in re.findall(r"[A-Za-z]+", part) if x.lower() not in SMALL]
        if len(w) > 1:
            out.add("".join(x[0] for x in w).lower())
    return out


def by_words(issuer):
    """An issuer's words, less Inc. and what it writes in parentheses."""
    return frozenset(stem(w) for w in telling(re.sub(r"\([^)]*\)", " ", plain(issuer))) if w not in COMPANY)


# One certification under two names, each read against its record (Dec 28, 2026): the courses the crediting colleges' lines
# name, and the issuer's own page. (MAP's title, the issuer as the catalog writes it, its names there.) said() names an entry
# whose title no college credits any more.
FAA = "Federal Aviation Administration"
NCCER = "National Center for Construction Education and Research"
RENAMED = {(name, by_words(issuer)): title for title, issuer, names in (
    ("Autodesk Certified User and Professional: AutoCAD", "Autodesk", ["Autodesk Certified Professional in AutoCAD for Design and Drafting"]),
    ("Autodesk Certified User and Professional: Revit Architecture", "Autodesk", ["Autodesk Certified Professional in Revit for Architectural Design"]),
    ("California Certified Public Accountant (CPA) License", "Association of International Certified Professional Accountants", ["Certified Public Accountant"]),
    ("California Certified Public Accountant (CPA) License", "National Association of State Boards of Accountancy", ["Uniform Certified Public Accountant"]),
    ("Child Development Associate (CDA) Credential", "Council for Professional Recognition",
     ["Center-Based Infant-Toddler Child Development Associate", "Center-Based Preschool Child Development Associate", "Home Visitor Child Development Associate"]),
    ("Emergency Medical Technician: EMT-2 Certification", "California Emergency Medical Services Authority", ["Advanced Emergency Medical Technician (AEMT)"]),
    ("Emergency Medical Technician: EMT-2 Certification", "National Registry of Emergency Medical Technicians", ["Advanced Emergency Medical Technician"]),
    ("ESCO Master Specialist: Light Commercial Air Conditioning", "ESCO Group", ["Master Specialist Hands On Light Commercial Air Conditioning Certification"]),
    ("ESCO Master Specialist: Light Commercial Refrigeration", "ESCO Group", ["Master Specialist Hands On Light Commercial Refrigeration Certification"]),
    ("FAA Commercial Pilot Certificate", FAA, ["Commercial Pilot - Airplane Airman Certification", "Commercial Pilot, Airplane Multi-Engine (AME) Rating",
                                               "Commercial Pilot, Airplane Single Engine (ASE) Rating"]),
    ("FAA Instrument Rating", FAA, ["Airplane Instrument Rating"]),
    ("FAA Pilot Certificate: Helicopter Rating", FAA, ["Commercial Pilot, Helicopter Rating", "Helicopter Class Rating", "Private Pilot, Helicopter Rating"]),
    ("FAA Private Pilot Certificate", FAA, ["Private Pilot, Airplane Multi Engine Rating", "Private Pilot, Airplane Single Engine Rating"]),
    ("Fiber Optics Association Certification", "The Fiber Optic Association", ["Certified Fiber Optic Technician"]),
    ("Fire Inspector 2", "National Fire Protection Association", ["Certified Fire Inspector II"]),
    ("Food Handler Card", "National Restaurant Association Educational Foundation", ["ServSafe Food Handler"]),
    ("GIAC Certified Forensic Examiner (GCFE) or Certified Forensic Analyst (GCFA)", "GIAC", ["GIAC Certified Forensic Examiner"]),
    ("MSSC Certified Production Technician (CPT): Machinist", "Manufacturing Skill Standards Council", ["Certified Production Technician"]),
    ("Medical Insurance Billing and Coding", "National Healthcareer Association", ["Certified Billing and Coding Specialist"]),
    ("NATE Senior Level Efficiency Analyst (CHP-5)", "North American Technician Excellence", ["HVAC Efficiency Analyst - Senior"]),
    ("NCCER Commercial Electrician Level 1", NCCER, ["Electrician"]),
    ("NCCER Construction Foreman Management", NCCER, ["Construction Foreman"]),
    ("Oracle Database SQL Certified Associate (1Z0-071)", "Oracle", ["Oracle AI Database SQL Associate"]),
    ("Pest Control Adviser (PCA) License", "California Department of Pesticide Regulation", ["Agricultural Pest Control Adviser"]),
    ("Photovoltaic NABCEP Test Preparation", "North American Board of Certified Energy Practitioners", ["Photovoltaic Associate"]),
    ("Water Distribution Operator Grade D2", "California State Water Resources Control Board", ["Distribution System Operator"]),
) for name in names}


class Name:
    """A certification's name read for comparison with another's."""
    def __init__(self, title, issuer, parent=""):
        self.title, title, issuer = title, plain(html.unescape(str(title or ""))), plain(issuer)
        self.written = frozenset(re.findall(r"[a-z0-9]+", title.lower())) - CALLED
        while EDITION.search(title):
            title = EDITION.sub("", title)
        bare = [ROMAN.get(w, w) for w in re.findall(r"[a-z0-9]+", SAID_AGAIN.sub(" ", title).lower())]
        self.whole = frozenset(bare)
        self.own = frozenset(own(PART.sub(" ", title)) - {stem(w) for w in RANKED})
        self.tests = set(re.findall(r"\b[a-z]{1,3}\d{1,3}(?:\.\d+)?\b", title.lower()))
        self.apart = {stem(w) for w in telling(title) if w in APART}
        self.level = {w for w in bare if w in LEVELS or (w.isdigit() and len(w) < 3)}
        self.either = bool(EITHER.search(" ".join(bare)))
        self.issued, self.by = issuer, by_words(issuer)
        self.said = [" ".join(w for w in re.findall(r"[a-z0-9]+", part.lower()) if w not in COMPANY) + " "
                     for part in re.sub(r"\([^)]*\)", " ", issuer).split("/") if part.strip()]
        self.letters = initials(issuer)
        # A state board's name may not say California (Structural Pest Control Board); the department above it does.
        self.state = bool(STATE.search(" ".join((issuer, plain(parent), title))))
        self.rest = frozenset(w for w in self.own if w not in self.by | self.letters | {stem(x) for x in self.letters})
        self.full = self.whole - CALLED - self.letters

    def issuer(self, b):
        if self.letters & b.letters:
            return True
        if b.state and not self.state:
            return False
        return bool(self.by and b.by and len(self.by & b.by) * 2 > len(self.by | b.by))

    def rung(self, b):
        """One level, or a level only one of the two writes, or one of the levels MAP's title covers ("User and Professional")."""
        return not self.level or not b.level or self.level == b.level or b.either and bool(self.level & b.level)

    def same(self, b):
        """b is MAP's name for this certification."""
        if len(self.whole) > 1 and self.whole == b.whole or RENAMED.get((self.title, self.by)) == b.title:
            return True
        by = self.issuer(b)
        if by and self.tests & b.tests:
            return True
        if not (self.own and self.own == b.own and (by or self.state or (not b.by and len(self.own) > 1))
                or by and self.rest and self.rest == b.rest):
            return False
        return self.rung(b) and (self.apart == b.apart or len(self.rest) > 2)

    def twin(self, b):
        """b lists this same certification again: one issuer, and the same words but for "certified" and its kin. The catalog
        cuts some issuers' names short (American Education, of American Education Certification Association). Two boards
        whose names share most words are two issuers here: American Board, and American Osteopathic Board, of Pathology."""
        a = {stem("association")}
        return bool(self.full) and self.full == b.full and bool(
            self.letters & b.letters or self.by - a == b.by - a
            or any(x.startswith(y) or y.startswith(x) for x in self.said for y in b.said))


# ── Not ours to request ──
# Listed by Credential Engine as certifications, and read one by one (Dec 28, 2026): a school's own program is no
# certification, and another state's license does not count here.
NOT_OURS = {"Bell-Brown Medical Institute": "school", "National Latino Education Inst. (NLEI)": "school", "Symbol Training Institute": "school",
            "Universal Technical Institute of Arizona": "school", "LARA - Bureau of Professional Licensing": "state", "POST Colorado": "state"}
# A board that certifies physicians, dentists, psychologists or pharmacists. Each asks for the doctor's own license first.
DOCTORS = re.compile(r"^(?:the )?american (?:\w+ )?board of (?!.*\bnurs).*\b(?:\w*medicine|surg\w+|physicians?|psych\w+|\w+olog(?:y|ists?)|"
                     r"pediatrics?|orthodontics|podiatry|optometry|clinical chemistry|medical (?:physics|genetics|examiners)|nutrition)\b|"
                     r"^american osteopathic|^board of pharmacy specialties|\bphysician certification\b", re.I)
# The technologists who work with them: some of the same boards certify them, and they need no such license.
HELPERS = re.compile(r"\b(?:technologist|technician|assistant)s?(?: certification| exam(?:ination)?)?$", re.I)
# A title that names a profession only a graduate or professional degree opens, and what it asks for. A certification that
# needs one and does not say so in its title is in GRADUATE.
FIRST = tuple((re.compile(pattern, re.I), needs) for pattern, needs in (
    (r"\bnurse (?:practitioner|anesthetist|midwife)|\bclinical nurse specialist|\badvanced? practice|\bAPRN\b", "an advanced practice nurse's license"),
    (r"\bphysician assistant", "a physician assistant's license"), (r"\banesthesiologist assistant", "a master's degree"),
    (r"\bpharmacist\b", "a pharmacy degree"), (r"\b(?:certified|ringside) physician\b|- physician$|\bfor the physician\b", "a physician's license"),
    (r"\bschool psychologist", "a graduate degree in school psychology"), (r"\bmaster'?s (?:level|drug)", "a master's degree")))


def by_hand(root, part="certifications"):
    """[(the keys a line goes by, the line)] of the list read by hand: (certification, issuer) for the issuer the line names, and
    for the one that issues it where a source names another body (kb/credential_issuers.py), which the catalog shows."""
    settled = credential_issuers.settled(root)
    with open(os.path.join(root, GRADUATE), encoding="utf-8") as f:
        return [({(clean(r["name"]), clean(i)) for i in (r["issuer"], settled.issuer(r["issuer"], r["name"]))}, r) for r in json.load(f)[part]]


def graduate_first(root):
    """{(certification, issuer): what the issuer asks for first}, from the list read by hand."""
    return {k: r["needs"] for keys, r in by_hand(root) for k in keys}


def not_read(root):
    """The certifications on that list whose issuer's page is still to be read: the public Catalog says "likely" beside them."""
    return {k for keys, r in by_hand(root) if r.get("page") == "not read" for k in keys}


def asks_first(name, issuer, reviewed):
    """What a certification's issuer asks for before anyone may sit for it, where that is a graduate or professional degree or
    the license that comes from one; "" where it is not."""
    if DOCTORS.search(issuer or "") and not HELPERS.search(name or ""):
        return "a doctor's license"
    return reviewed.get((clean(name), clean(issuer))) or next((needs for pattern, needs in FIRST if pattern.search(name or "")), "")


# ── The inputs ───────────────────────────────────────────────────────────────────────────────────────────────────────
def program_codes(root):
    """{control number, no leading zeros: (six-digit field code or "", title)} from the state's program export."""
    out, path = {}, os.path.join(root, EXPORT)
    if not os.path.exists(path):
        return out
    with open(path, encoding="utf-8-sig", newline="") as f:
        for r in csv.DictReader(f):
            m = re.match(r"\s*(\d{2}\.\d{4})", r.get("CIP CODE") or "")
            out[(r.get("CONTROL NUMBER") or "").strip().lstrip("0")] = (m.group(1) if m else "", r.get("TITLE") or "")
    return out


def course_titles(root):
    """{(college, compact code): title} from the course list. The college names are stored in one encoding too many."""
    import json
    path = os.path.join(root, MEMBERS)
    if not os.path.exists(path):
        return {}
    with open(path, encoding="utf-8") as f:
        src = f.read()
    d = json.JSONDecoder().raw_decode(src, src.index("{", src.index("window.CPL_UC_MEMBERS =")))[0]

    def name(v):
        try:
            v = v.encode("cp1252").decode("utf-8")
        except UnicodeError:
            pass
        return re.sub(r" Credit$", "", v)
    colleges, out = [name(c) for c in d["colleges"]], {}
    for rows in d["members"].values():
        for r in rows:
            out[(colleges[r["c"]], PC.compact(r["n"]))] = r.get("t") or ""
    return out


def program(college, control, title, code, courses):
    """A program as the match reads it. courses: {compact code: title, or "" where the course list has none}."""
    named = [t for t in courses.values() if t]
    return {"college": college, "control": control, "title": title, "code": code, "courses": set(courses), "named": named,
            "titles": titles_of(title, named)}


def read_programs(root):
    """Every program with a record, its field code and its own courses."""
    codes, named, out = program_codes(root), course_titles(root), []
    for c in PC.read_programs(root).values():
        for control, p in c["programs"].items():
            code, title = codes.get(control.lstrip("0"), ("", ""))
            out.append(program(c["college"], control, title, code, {k: named.get((c["college"], k)) or "" for k in p["codes"]}))
    return out


def field_code(title, issuer):
    """The code the catalog's own rule gives a certification from its name and issuer, as its build runs it."""
    known, scope = CAT.issuer_of(issuer)
    domain = CAT.domain_of(title, known or issuer or "")
    if known and not (scope == "it" and domain not in CAT.IT_DOMAINS):
        return CAT.cip_of(title, domain)
    return CAT.field_cip(title, None, issuer or "")[0]


# ── The self-recall test ─────────────────────────────────────────────────────────────────────────────────────────────
def pairs(adoption, data, programs):
    """Every (certification MAP holds, same-field program at a college that credits it), with the independent answer: does
    the college's own credit line name one of the program's courses. A college whose lines name no program's course says
    nothing either way and is left out."""
    kinds = data.get("types") or []
    industry = {i for i, t in enumerate(kinds) if t == PC.INDUSTRY}
    at, names = {}, adoption.get("colleges") or []
    for p in programs:
        at.setdefault(p["college"], []).append(p)
    for c in data.get("credentials") or []:
        if not industry.intersection(c.get("y") or []):
            continue
        code = field_code(c["t"], c.get("i"))
        if not code:
            continue
        mine = own(c["t"])
        for k, v in ((adoption.get("credentials") or {}).get(c["t"]) or {}).get("a", {}).items():
            lines = {PC.compact(row[0]) for row in (v[1] or []) if row and row[0]}
            here = at.get(names[int(k)]) or []
            right = {id(p) for p in here if lines & p["courses"]}
            if not right:
                continue
            for p in here:
                if p["code"][:5] == code[:5]:
                    yield {"t": c["t"], "i": c.get("i") or "", "code": code, "program": p, "mine": mine,
                           "near": p["code"] != code, "right": id(p) in right}


def measure(adoption, data, programs):
    """({same or near field: {kind: [right, wrong]}}, how many certifications it stands on)."""
    out = {w: {k: [0, 0] for k in KINDS + ("none",)} for w in ("same", "near")}
    certs = set()
    for x in pairs(adoption, data, programs):
        out["near" if x["near"] else "same"][fits(x["mine"], x["program"]["titles"])[0] or "none"][0 if x["right"] else 1] += 1
        certs.add(x["t"])
    return out, len(certs)


def confidence(measured):
    """Each kind's measured share, 0 to 100. A near field never scores above the same one, and a kind measured under FLOOR,
    or on too few pairs to say, stays out."""
    out = {"same": {}, "near": {}}
    for where in ("same", "near"):
        for k in KINDS:
            right, wrong = measured[where][k]
            if right + wrong < LEAST:
                continue
            n = round(100 * right / (right + wrong))
            if where == "near":
                n = min(n, out["same"].get(k, 0))
            if n >= FLOOR:
                out[where][k] = n
    return out


# ── What the page reads ──────────────────────────────────────────────────────────────────────────────────────────────
def known_first(x):
    """Among equal fits, the certification more people know: Credential Engine's most referenced, more sources, a core one
    in CareerOneStop, and longer listed there."""
    old = re.match(r"\d+", str(x.get("cos_id") or ""))
    return ((x.get("ctdl") or {}).get("rank") or 999, -len(x.get("sources") or []), x.get("cos_type") != "Core",
            int(old.group()) if old else 10 ** 6, clean(x.get("name")).lower())


def candidates(catalog, listed, taken, reviewed):
    """The catalog's certifications nobody has evaluated, best known first; why each other row is left out; and the ones that
    need a graduate degree first. listed: the adoption page's Not yet evaluated rows by (title, issuer), so every row has a
    card to open. taken: MAP's names. reviewed: graduate_first()."""
    out, left, over = [], {}, {}
    for c in catalog:
        if c.get("status") in OVER and c.get("name"):
            n = Name(c["name"], c.get("issuer"), c.get("parent_organization"))
            over.setdefault(n.written, []).append(n)

    def drop(why):
        left[why] = left.get(why, 0) + 1
    for x in sorted((c for c in catalog if c.get("map_status") == "not in MAP" and c.get("name")), key=known_first):
        card = listed.get((x.get("name"), x.get("issuer")))
        if x.get("status") in OVER:
            drop("retired")
        elif x.get("kind") == "exam":
            drop("exam")
        elif x.get("issuer") in NOT_OURS:
            drop(NOT_OURS[x["issuer"]])
        elif not (x.get("cip") or {}).get("code"):
            drop("no field")
        elif not card:
            drop("in MAP")
        else:
            name = Name(x["name"], x.get("issuer"), x.get("parent_organization"))
            if any(name.issuer(n) for n in over.get(name.written, ())):
                drop("retired")     # listed twice, and the other listing says so
            elif any(name.same(m) for m in taken):
                drop("held")
            elif any(o["code"] == x["cip"]["code"] and name.twin(o["name"]) for o in out):
                drop("twice")
            else:
                out.append({"row": x, "code": x["cip"]["code"], "own": own(x["name"]), "name": name, "card": card,
                            "first": asks_first(x["name"], x.get("issuer"), reviewed)})
    # Split off last, so a second listing of one that leaves here is still read as a second listing.
    gone = [o for o in out if o["first"]]
    if gone:
        left["graduate"] = len(gone)
    return [o for o in out if not o["first"]], left, gone


def line(x, issuers):
    """[name, issuer, short form, the issuer's page, the card's title where it differs], blanks at the end dropped."""
    row, name = x["row"], clean(x["row"]["name"])
    link = x["card"].get("u") or ""
    out = [name, issuers.setdefault(clean(row.get("issuer")), len(issuers)), short(name, row.get("acronym")),
           link if re.match(r"https?://", link) and x["card"].get("lk") != "broken" else "",
           row["name"] if row["name"] != name else ""]
    while out[-1] == "":
        out.pop()
    return out


OURS = "California Community Colleges"      # no issuer of a certification: a MAP title it stands on is a college's own course
# Nor is a school, an exam board or the military's transcript: a high school class, AP and a JST are credit of other kinds.
NO_ISSUER = re.compile(r"california community colleges|\b(?:high|adult|charter|cooking) school|school district|\bROPs?\b|regional "
                       r"occupational|office of education|adult and community education|higher education|project lead the way|college "
                       r"board|baccalaureate|\bDANTES\b|council on education|department of defense|"
                       r"u\.s\. (?:army|navy|air force|marine|coast guard)", re.I)


def held(issuers_of, issuers):
    """{MAP's title: issuer index} for the credentials an outside body issues."""
    return {t: issuers.setdefault(clean(i), len(issuers)) for t, i in sorted(issuers_of.items()) if i and not NO_ISSUER.search(i)}


def folded(title):
    """A title's words with its grade in digits: "Grade II or Higher" and "Grade 2 or Higher" are one title."""
    return " ".join(ROMAN.get(w, w) for w in re.findall(r"[a-z0-9]+", plain(title).lower()))


def credit_lines(adoption):
    """{a title MAP holds, folded: {a college that credits it: {a course it names: that course's title}}}."""
    names, out = adoption.get("colleges") or [], {}
    for title, v in (adoption.get("credentials") or {}).items():
        at = out.setdefault(folded(title), {})
        for i, held_ in (v.get("a") or {}).items():
            here = at.setdefault(names[int(i)], {})
            for row in held_[1] or []:
                for k in str((row or [""])[0] or "").split(","):
                    here[PC.compact(k)] = re.sub(r"^\s*[\d.-]+\s*(?:or\s*[\d.]+\s*)?(?:hours?|units?)\s+in\s+|\s*\([^)]*\)\s*$", "", str(row[1] or ""), flags=re.I)
    return out


# ── A course that teaches it ──
# Most of what CPL-AI rates, California colleges credit already: Security+ is credited at 25 of them. That is never a
# certification to request. Where the course teaches it, the college could adopt it (Security+ on Introduction to Network
# Security), and where it does not, the course's card says nothing. CPL-AI's strong evidence alone names the course a
# college credits 40 times in 100, so the titles have to agree as well: a course's title holds most of the certification's
# own words, or shares a third of its words with a course that one crediting college in five credits it for.
# levels(), in tests/cert_fields_build_test.py, puts that to the colleges that credit each one.
ALSO = set("""principles principle beginning beginners lecture lab laboratory part topics topic applied experience work preparation
prep review concepts concept theory practice practices practicum seminar workshop using use hours units""".split())
SPELL = ((r"\bcyber(?=[a-z])", "cyber "), (r"\bpower point\b", "powerpoint"), (r"\bauto\b", "automotive"), (r"\bcomp?tias?\b", "comptia"))
SHARE, CREDITING = 1 / 3, 1 / 5


def title_words(title, but=frozenset()):
    """A title's words with A+ as one of them, less those in but."""
    t = re.sub(r"&[a-z]+;", " ", str(title or "").lower()).replace("'", "").replace("’", "")
    for wrong, right in SPELL:
        t = re.sub(wrong, right, t)
    return {stem(w) for w in re.findall(r"[a-z]\+|[a-z0-9]+", t) if len(w) > 1 and w not in STOP and w not in but and not (but and w.isdigit())}


def teaching(names, lines):
    """teaches(course title, but=a college whose own lines stay out), for one certification: names = [(MAP's title, its
    issuer)], lines = {college: {course: title}}, what the colleges that credit it name."""
    def shared(a, b):
        return a & b if (a & b) - SOFT_STEMS else set()
    brand, by = set(), set()
    for _, issuer in names:
        letters, said_ = {stem(x) for x in initials(plain(issuer))} | initials(plain(issuer)), by_words(issuer)
        by |= letters | said_
        brand |= letters | (said_ if len(said_) == 1 else set())
    mine = min((title_words(SAID_AGAIN.sub(" ", t), PLAIN | {"user"}) - brand for t, _ in names), key=len, default=set())
    theirs = {c: [w for w in (title_words(t, PLAIN | ALSO) - by for t in set(rows.values())) if w] for c, rows in lines.items()}

    def teaches(title, but=None):
        held_ = len(shared(mine, title_words(title) - brand))
        if held_ and (held_ == len(mine) or held_ > 1 and held_ * 2 >= len(mine)):
            return True
        t, at = title_words(title, PLAIN | ALSO) - by, [ws for c, ws in theirs.items() if c != but]
        like = sum(any(len(shared(w, t)) >= SHARE * len(w | t) and shared(w, t) for w in ws) for ws in at)
        return bool(like) and like >= CREDITING * len(at)
    return teaches


def certifications(ai, data, more, agrees, lines, taken=()):
    """What CPL-AI rated, each certification once by the name a page prints: its issuer, its card in the adoption page, the
    names MAP holds it under, and lines, {college that credits it: {course: title}}. taken: MAP's names, as candidates()."""
    rows = [(c, "") for c in data.get("credentials") or []] + [(c, "see") for c in more.get("held") or []] \
        + [(c, "") for c in more.get("harvested") or []]
    cards, order, out = {}, {"exact": 0, "title": 1, "named_under": 2, "related": 3}, {}
    for c, see in rows:
        cards.setdefault(folded(c["t"]), (c, see))
    by_code = {}
    for title, certs in (ai.get("by_exhibit") or {}).items():
        for c in certs:
            by_code.setdefault(c["code"], []).append((order.get(c.get("kind"), 3), folded(title) not in cards, title, c))
    for code, joins in sorted(by_code.items()):
        kind, _, title, c = min(joins, key=lambda j: j[:3])
        prefix = re.sub(r"\d+$", "", code)

        def ours(issuer):
            return agrees(code, issuer) or prefix in initials(plain(issuer))
        card, see = cards.get(folded(title), ({}, ""))
        if kind > 2:
            # A related card names a sister credential. The catalog's own row for this one is the closer place.
            mine = own(c.get("title")) - {stem(prefix)}
            same = [h for h in more.get("harvested") or [] if h.get("i") and ours(h["i"]) and mine and own(h["t"]) - {stem(prefix)} == mine]
            if same:
                card, see = min(same, key=lambda h: (len(h["t"]), h["t"])), ""
        issuer = clean(card.get("i"))
        if OURS in issuer or kind > 2 and not ours(card.get("i")):
            issuer = ""     # no issuer rather than the wrong one
        me = Name(card.get("t") or c.get("title") or title, card.get("i") or "")
        also = {m.title: m for m in taken if me.same(m)}
        for k, _, t, _ in joins:
            if k < 3:
                also.setdefault(t, Name(t, (cards.get(folded(t)) or ({},))[0].get("i") or ""))
        credit = {}
        for t in also:
            for college, courses in lines.get(folded(t), {}).items():
                credit.setdefault(college, {}).update(courses)
        if kind > 2 and credit:
            # Credited under a sister's name: the card is the one the colleges credit.
            t = max(sorted(also), key=lambda x: len(lines.get(folded(x), {})))
            card, see = cards.get(folded(t), (card, see))
        shown = clean(title if kind < 2 else c.get("title") or title)
        x = out.setdefault(shown, {"shown": shown, "issuer": issuer, "card": card, "see": see, "also": {}, "lines": {}, "joins": set(), "rated": []})
        x["also"].update(also)
        x["joins"].update(folded(t) for _, _, t, _ in joins)
        x["rated"].append(c)
        for college, courses in credit.items():
            x["lines"].setdefault(college, {}).update(courses)
    for x in out.values():
        x["joins"] |= {folded(t) for t in x["also"]}
        x["cards"] = [cards[t][0] for t in sorted(x["joins"]) if t in cards]
        x["teaches"] = teaching([(t, plain(m.issued)) for t, m in x["also"].items()], x["lines"]) if x["lines"] else None
    return list(out.values())


def ratings(ai, data, more, agrees, asked=None, adoption=None, taken=(), reviewed=None):
    """CPL-AI's tier 1 and 2 ratings by college and course, each certification once: "certification.tier.areas matched.areas",
    and ".1" after them where other colleges credit it and the course teaches it. What the college credits already, and what
    the course could already adopt, are left out. agrees(code, issuer): the adoption page's own check that an issuer is the
    one a CPL-AI code names. asked: {college: the courses its programs' records ask for}; a course outside them is on no page."""
    columns, names, kept = ai.get("colleges") or [], [], {}
    left = {"credited": 0, "adoptable": 0, "limited": 0, "asked": 0, "taught": 0, "elsewhere": 0, "new": 0}
    every = certifications(ai, data, more, agrees, credit_lines(adoption or {}), taken)
    open_ = [x for x in every if not asks_first(x["shown"], x["issuer"], reviewed or {})]
    left["graduate"] = len(every) - len(open_)
    for n, x in enumerate(open_):
        card, who = x["card"], sorted(x["lines"])
        names.append([x["shown"], x["issuer"], issuer_short(x["issuer"]), card["t"] if card and card["t"] != x["shown"] else "", x["see"], who or ""])
        while names[-1][-1] == "":
            names[-1].pop()
        credited, could = set(who), {}
        for of in x["cards"]:
            credited.update(columns[a[0]] for a in of.get("a") or [])
            for c in of.get("c") or []:
                could.setdefault(columns[c[0]], set()).update(PC.compact(k) for k in str(c[1] or "").split(","))
        for c in x["rated"]:
            for col, courses in c.get("by_college", {}).items():
                college = columns[int(col)] if col.isdigit() else col
                for r in courses:
                    course = PC.compact(r[0])
                    if r[2] > 2:
                        left["limited"] += 1
                    elif college in credited:
                        left["credited"] += 1
                    elif course in could.get(college, ()):
                        left["adoptable"] += 1
                    elif asked is not None and course not in asked.get(college, ()):
                        left["asked"] += 1
                    else:
                        best, was = (r[2], -(r[3] / r[4] if r[4] else 0)), kept.setdefault(college, {}).setdefault(course, {})
                        if n not in was or best < was[n][0]:
                            taught = bool(who) and r[2] == 1 and x["teaches"](r[1])
                            was[n] = (best, "%d.%d.%d.%d%s" % (n, r[2], r[3], r[4], ".1" if taught else ""), "taught" if taught else "elsewhere" if who else "new")
    for rows in kept.values():
        for certs in rows.values():
            for v in certs.values():
                left[v[2]] += 1
    colleges = {c: {k: " ".join(v[1] for v in sorted(certs.values())) for k, certs in sorted(rows.items())}
                for c, rows in sorted(kept.items())}
    return {"names": names, "colleges": colleges}, left


def build(root, data, more, ai, adoption, issuers_of, agrees, stamp):
    """({file name: its data}, what said() prints). issuers_of: {MAP title: issuer}; agrees: see ratings(). No files where the
    match cannot be measured, and main() keeps the last ones."""
    path = os.path.join(root, CATALOG)
    catalog = (json.load(open(path, encoding="utf-8")).get("credentials") or []) if os.path.exists(path) else []
    programs = read_programs(root)
    measured, certs = measure(adoption, data, programs)
    bars = confidence(measured)
    listed = {(h.get("t"), h.get("i")): h for h in more.get("harvested") or [] if h.get("ms") != "inmap"}
    taken = [Name(t, i) for t, i in issuers_of.items() if OURS not in i]
    reviewed = graduate_first(root)
    rows, left, gone = candidates(catalog, listed, taken, reviewed)
    here, reached, asked = {}, {}, {}
    for p in programs:
        asked.setdefault(p["college"], set()).update(p["courses"])
        if p["code"]:
            here.setdefault(p["code"][:5], []).append(p)
    kept = []
    for x in rows:
        near = here.get(x["code"][:5]) or []
        hits = [p for p in near if fits(x["own"], p["titles"])[0] in bars["same" if p["code"] == x["code"] else "near"]]
        if not hits:
            left["no program" if not near else "no match"] = left.get("no program" if not near else "no match", 0) + 1
            continue
        kept.append(x)
        for p in hits:
            reached.setdefault(p["code"], set()).add(p["control"].lstrip("0"))
    links = {}
    for x in kept:
        links.setdefault(clean(x["row"].get("issuer")), []).extend([x["card"]["u"]] if x["card"].get("u") else [])
    short_of, families, issuers = issuers_short(links), {}, {}
    for x in kept:
        f = families.setdefault(x["code"][:2], ({}, {}))
        f[1].setdefault(x["code"], []).append(line(x, f[0]))
    rated, off = ratings(ai, data, more, agrees, asked, adoption, taken, reviewed)
    theirs = held(issuers_of, issuers)

    def listed_issuers(at):
        return [[i, short_of[i]] if short_of.get(i) else [i] for i, _ in sorted(at.items(), key=lambda kv: kv[1])]
    lines = credit_lines(adoption)
    told = {"measured": measured, "certs": certs, "bars": bars, "left": left, "off": off, "kept": len(kept), "held": len(theirs),
            "gone": sorted({t for t in RENAMED.values() if not lines.get(folded(t))}),
            "first": [(clean(x["row"]["name"]), clean(x["row"].get("issuer")), x["first"]) for x in gone],
            "unlisted": sorted(n for n, i in set(reviewed) - {(clean(c.get("name")), clean(c.get("issuer"))) for c in catalog}),
            "programs": sum(len(v) for v in reached.values()), "courses": sum(len(v) for v in rated["colleges"].values())}
    if not bars["same"]:
        return None, told
    files = {two + ".json": {"schema": SCHEMA, "issuers": listed_issuers(at), "fields": dict(sorted(rows.items()))}
             for two, (at, rows) in sorted(families.items())}
    files["index.json"] = {
        "schema": SCHEMA,
        "_about": "Certifications a program's page can offer to request (kb/_cert_fields.py, written by kb/_build_adopt_page.py, "
                  "read by cpl_pathways_certs.js). Each two-digit file: fields = {six-digit field code: [[name, issuer index, "
                  "short form, the issuer's page, the card's title where it differs]]}, best known first, the catalog's "
                  "certifications no California community college has evaluated, less those that need a graduate or professional "
                  "degree first; issuers = [[name, short name]]. Here: "
                  "programs = {field code: the control numbers of its programs}. rule = the word lists the match reads; "
                  "measured = [right, wrong] per kind of match on the certifications MAP already holds, in the same field and "
                  "a near one (four digits); confidence = each kind's share. rated = CPL-AI's certifications ([name, issuer, "
                  "the issuer's short name, the card's title, see where its card takes no request, the colleges that credit "
                  "it]) and, per college and course, certification.tier.skill areas matched.skill areas, then .1 where other "
                  "colleges credit it and the course teaches it. held = {the title of a credential MAP holds: issuer index}, "
                  "where an outside body issues it.",
        "written_at": stamp,
        "counts": {"certifications": len(kept), "fields": sum(len(rows) for _, rows in families.values()), "programs": told["programs"],
                   "measured_on": certs, "rated": len(rated["names"]), "rated_courses": told["courses"], "held": len(theirs)},
        "measured": measured,
        "confidence": bars,
        "rule": rule(),
        "issuers": [i for i, _ in sorted(issuers.items(), key=lambda kv: kv[1])],
        "programs": {c: " ".join(sorted(v)) for c, v in sorted(reached.items())},
        "rated": rated,
        "held": theirs,
    }
    return files, told


def said(told):
    """The lines main() prints: what is in, what is left out and why, and the self-recall counts."""
    m, out = told["measured"], []
    out.append("%d certifications to request reach %d programs; %d courses carry a CPL-AI rating; MAP holds %d with an outside issuer"
               % (told["kept"], told["programs"], told["courses"], told["held"]))
    out.append("  left out: " + ", ".join("%d %s" % (n, WHY[k]) for k, n in sorted(told["left"].items(), key=lambda kv: -kv[1])))
    by = {}
    for name, issuer, needs in told["first"]:
        by.setdefault(needs, []).append("%s (%s)" % (name, issuer))
    out += ["    first %s, %d: %s" % (needs, len(v), "; ".join(v)) for needs, v in sorted(by.items(), key=lambda kv: (-len(kv[1]), kv[0]))]
    if told["unlisted"]:
        out.append("  check %s, the catalog no longer lists %s" % (GRADUATE, "; ".join(told["unlisted"])))
    out.append("  ratings in: %(taught)d other colleges credit and the course teaches, %(elsewhere)d other colleges credit for other "
               "courses, %(new)d no college credits" % told["off"])
    out.append("  ratings left out: %(limited)d limited evidence, %(credited)d the college credits already, "
               "%(adoptable)d the course could already adopt, %(asked)d on a course no program's record asks for; %(graduate)d certifications that need a graduate degree first" % told["off"])
    if told["gone"]:
        out.append("  check RENAMED, no college credits " + "; ".join(told["gone"]))
    for where, words_ in (("same", "same field, six digits"), ("near", "near field, four digits")):
        out.append("  match on %d certifications MAP holds, %s: " % (told["certs"], words_) + ", ".join(
            "%s %d right %d wrong%s" % (k, m[where][k][0], m[where][k][1],
                                        " (%d)" % told["bars"][where][k] if k in told["bars"][where] else "")
            for k in KINDS + ("none",)))
    return out
