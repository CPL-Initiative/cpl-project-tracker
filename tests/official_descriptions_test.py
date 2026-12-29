#!/usr/bin/env python3
"""A course with a C-ID or a common course number (CCN) shows the official description, word for word (Sam, 2026-12-27).

"on the course descriptions, any time there is a CID or CCN, we just go with the official text. We only need to draft descriptions for MIDs
and standalones."

THE FAILURE MODE. The builder of unified_courses_details.js filled a C-ID it had no text for from kb/reference/coci_courses.json, whose
`description` is the most common COLLEGE text under the number, and labeled it "C-ID". So 360 courses showed one college's catalog text as if
it were the descriptor (CHEM 101, ENGL 100, HOSP 130), and the CCN courses had no official text on file at all.

A. The two official files hold text, and a CCN's says which template it came from.
B. kb/official_descriptions.py: the official text wins over a saved, minted or college text; two numbers show two texts; a number with no
   official text keeps what it had under a label that says so; an M-ID keeps its text and its label.
C. kb/_read_ccn_templates.py: a page's header or footer never lands inside a description, Part 2 (the college's own) is never read, and a
   doubtful template is refused.
D. The builder, run on a small folder through its UC_KB_DIR / UC_OUT_DIR seam: the file the pages read holds the official text, and a college's
   text without its raw codes and opening lines (kb/description_text.py; its rules are in tests/description_text_test.py).

Run from the repo root:  python3 tests/official_descriptions_test.py
"""
import contextlib
import importlib.util
import io
import json
import os
import sys
import tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT)
sys.path.insert(0, os.path.join(ROOT, "kb"))
import _read_ccn_templates as templates  # noqa: E402
import draft_descriptions as dd  # noqa: E402
import official_descriptions as od  # noqa: E402

fails = []


def check(label, got, want=True):
    ok = got == want
    print(("  ok   " if ok else "  FAIL ") + label + ("" if ok else "\n         got  %r\n         want %r" % (got, want)))
    if not ok:
        fails.append(label)


def raises(kind, f, *a):
    try:
        f(*a)
    except kind as e:
        return str(e) or True
    return False


# ---------------------------------------------------------------------------------------------------------------
print("A. the official files")
with open(os.path.join(od.REF, "cid_descriptors.json"), encoding="utf-8") as fh:
    cids = json.load(fh)["descriptors"]
with open(os.path.join(od.REF, "ccn_courses.json"), encoding="utf-8") as fh:
    registry = json.load(fh)
ccns = registry["courses"] + registry["templates_only"]
table = od.load()
check("every C-ID descriptor on file has a description", [d["descriptor"] for d in cids if not (d.get("description") or "").strip()], [])
without = [c["ccn"] for c in registry["courses"] if not c.get("description")]
print("       C-IDs %d, CCNs %d; CCNs with no template text on file: %s" % (len(cids), len(ccns), ", ".join(without) or "none"))
check("a refresh of the CCN list from COCI kept the template text (python3 kb/_read_ccn_templates.py DIR --fetch reads it again)",
      len(without) * 10 <= len(registry["courses"]))
check("a CCN's text names the Chancellor's Office PDF it was read from",
      [c["ccn"] for c in ccns if c.get("description") and not (c["template"]["url"].startswith("https://www.cccco.edu/")
                                                               and len(c["template"]["sha256"]) == 64)], [])
check("no page header, footer or form wording is inside a CCN's text",
      [c["ccn"] for c in ccns if templates.LEFT_OVER.search(c.get("description") or "")], [])
check("the text a C-ID or CCN course shows is its file's, letter for letter",
      [d["descriptor"] for d in cids if od.official(d["descriptor"], table)["d"] != d["description"]]
      + [c["ccn"] for c in ccns if c.get("description") and od.official(c["ccn"], table)["d"] != c["description"]], [])

# ---------------------------------------------------------------------------------------------------------------
print("B. the rule")
T = {"AAA 100": {"d": "Official A.", "s": od.CID}, "BBB 200 S": {"d": "Official B.", "s": od.CID}, "CCC C1000": {"d": "Official C.", "s": od.CCN}}
college = {"d": "One college's words.", "s": "local catalog (most common, COCI)"}
check("the official text wins over what the course had", od.choose("AAA 100", "C-ID", T, college), {"d": "Official A.", "s": od.CID})
check("a CCN's does too, saying it is the CCN template's", od.choose("CCC C1000", "CCN-ID", T, college), {"d": "Official C.", "s": od.CCN})
check("a course with two numbers shows both texts, each led by its number", od.choose("AAA 100, BBB 200 S", "C-ID", T, college),
      {"d": "AAA 100: Official A.\n\nBBB 200 S: Official B.", "s": od.EACH})
check("two numbers with one official text missing claim nothing", od.official("AAA 100, ZZZ 900", T), None)
check("a number with no official text keeps the text it had, labeled as a college's", od.choose("ZZZ 900", "C-ID", T, college),
      {"d": "One college's words.", "s": od.NO_OFFICIAL})
check("that label never calls the text official", "no official text is on file" in od.NO_OFFICIAL)
check("a number with no text of any kind shows none", od.choose("ZZZ 900", "CCN-ID", T, None), None)
check("an M-ID keeps its text and its label", od.choose("AAA M1000", "M-ID", T, college) is college)
check("the caller's table is not handed out to be changed", od.official("AAA 100", T) is T["AAA 100"], False)
with tempfile.TemporaryDirectory() as td:
    check("a folder without the files holds nothing", od.load(td), {})
    with open(os.path.join(td, "cid_descriptors.json"), "w", encoding="utf-8") as fh:
        fh.write("{ not json")
    check("a broken file stops the build, never read as no official text", bool(raises(ValueError, od.load, td)))

# ---------------------------------------------------------------------------------------------------------------
print("C. the template reader")
PDF = """Phase IIA CCN Template | 1
Date: 6-16-2025
Subject Code: AAA
Proposed Course Number (Identical): C1000

Catalog/Course Description:

  Part 1: (Identical and Required)
  This course covers the first idea, and carries it
CCN Phase 1 Template
Developed by CCN Workgroup,
Based on CCN Task Force
Recommendations
Updated: 11-20-2205
\f                    2
  over to the next page.

  Part 2: (Optional) The college adds its own words here.
  One college's words.
"""
check("a description that crosses a page reads as one, without the page's header and footer", templates.part_one(PDF),
      "This course covers the first idea, and carries it over to the next page.")
check("furniture the reader does not know is refused, never kept",
      "furniture" in str(raises(ValueError, templates.part_one, PDF.replace("CCN Phase 1 Template", "CCN Phase 1 Template, draft"))))
check("a text cut short is refused", "full stop" in str(raises(ValueError, templates.part_one, PDF.replace("next page.", "next page"))))
check("a template with no Part 1 is refused, never read from Part 2",
      "Part 1" in str(raises(ValueError, templates.part_one, PDF.replace("Part 1: (Identical and Required)", "Description"))))
check("the page's links give each number its PDF, honors and support letters kept",
      templates.templates('<a href="/a.pdf?la=en&amp;hash=1">Phase I CCN Template <b>Intro to A</b> AAA C1000H (PDF)</a>'
                          '<a href="/b.pdf">Phase IIB CCN Template Lab B BBB C1001LH (PDF)</a><a href="/c.pdf">AAA C1000 guidance</a>'),
      {"AAA C1000H": "/a.pdf?la=en&hash=1", "BBB C1001LH": "/b.pdf"})

# ---------------------------------------------------------------------------------------------------------------
print("D. the builder")
spec = importlib.util.spec_from_file_location("gen", os.path.join(ROOT, "excel_to_dashboard.py"))
gen = importlib.util.module_from_spec(spec)
spec.loader.exec_module(gen)


def course(cid, system, **more):
    return dict({"common_title": "Course " + cid, "id_system": system, "subject": cid.split()[0], "typical_units": 3}, **more)


# A college's text as the spreadsheet holds it, and what the page should show of it.
SHOWN = "Students plan, cut and join steel plate, and they learn to read a welding plan and to work safely in the shop."
RAW = "WELD-10 : Welding _x000D_ Prerequisite: None_x000D_ Units: 3.00_x000D_ Description: " + SHOWN
FILES = {
    "common_courses.json": {
        "AAA 100": course("AAA 100", "C-ID", description="A stale copy of the descriptor.", description_source="C-ID"),
        "AAA 110": course("AAA 110", "C-ID"),
        "AAA 100, BBB 200 S": course("AAA 100, BBB 200 S", "C-ID"),
        "ZZZ 900": course("ZZZ 900", "C-ID"),
        "ZZZ 910": course("ZZZ 910", "C-ID")},
    "coci_minted_courses.json": {"courses": {"AAA M1000": {
        "common_title": "A common course", "subject": "AAA", "description": "An M-ID's drafted words.", "description_source": "synthesized"},
        "AAA M1010": {"common_title": "Welding", "subject": "AAA", "description_source": "local catalog (COCI)", "description": RAW}}},
    "coci_minted_singletons.json": {"courses": {"AAA M2000": {"common_title": "A stand-alone course", "subject": "AAA"}}},
    # A saved description stands on a stand-alone course. On a C-ID it gives way too, and the build says so.
    "coci_curation.json": {"curations": {"AAA 110": {"description": "A saved description."}, "AAA M2000": {"description": "A person's words."}}},
    os.path.join("reference", "cid_descriptors.json"): {"descriptors": [
        {"descriptor": n, "title": "Course " + n, "description": "The official words of %s." % n} for n in ("AAA 100", "AAA 110", "BBB 200 S")]},
    os.path.join("reference", "ccn_courses.json"): {"courses": [
        {"ccn": "CCC C1000", "subject": "CCC", "title": "Course C", "description": "The official words of CCC C1000."}], "templates_only": []},
    # The most common college text under each number: what these courses showed, labeled "C-ID" by the builder, before the rule.
    os.path.join("reference", "coci_courses.json"): {"courses": {n: {"description": "One college's words for %s." % n}
                                                                 for n in ("AAA 100", "AAA 110", "ZZZ 900", "CCC C1000")}}}
with tempfile.TemporaryDirectory() as td:
    kdir, odir = os.path.join(td, "kb"), os.path.join(td, "out")
    os.makedirs(os.path.join(kdir, "reference"))
    os.makedirs(odir)
    for name, body in FILES.items():
        with open(os.path.join(kdir, name), "w", encoding="utf-8") as fh:
            json.dump(body, fh)
    was = {k: os.environ.get(k) for k in ("UC_KB_DIR", "UC_OUT_DIR")}
    os.environ.update(UC_KB_DIR=kdir, UC_OUT_DIR=odir)
    said = io.StringIO()
    try:
        with contextlib.redirect_stdout(said):
            gen.export_unified_courses()
    finally:
        for k, v in was.items():
            os.environ.pop(k) if v is None else os.environ.update({k: v})
    with open(os.path.join(odir, "unified_courses_details.js"), encoding="utf-8") as fh:
        text = fh.read()
shown = json.loads(text[text.index("window.CPL_UC_DETAILS = ") + len("window.CPL_UC_DETAILS = "):].rstrip().rstrip(";"))
check("a C-ID course shows the descriptor's words, not its stale copy or a college's", shown.get("AAA 100"),
      {"d": "The official words of AAA 100.", "s": od.CID})
check("a saved description gives way to the official text", shown.get("AAA 110"), {"d": "The official words of AAA 110.", "s": od.CID})
check("a course with two C-IDs shows both", shown.get("AAA 100, BBB 200 S"),
      {"d": "AAA 100: The official words of AAA 100.\n\nBBB 200 S: The official words of BBB 200 S.", "s": od.EACH})
check("a CCN course shows its template's words", shown.get("CCC C1000"), {"d": "The official words of CCC C1000.", "s": od.CCN})
check("a C-ID with no official text on file keeps today's text and says whose it is", shown.get("ZZZ 900"),
      {"d": "One college's words for ZZZ 900.", "s": od.NO_OFFICIAL})
check("a C-ID with no text at all shows none", "ZZZ 910" in shown, False)
check("an M-ID keeps its drafted description", shown.get("AAA M1000"), {"d": "An M-ID's drafted words.", "s": "synthesized"})
check("a college's text shows without its raw codes and its opening lines", shown.get("AAA M1010"), {"d": SHOWN, "s": "local catalog (COCI)"})
check("a stand-alone course keeps its saved description", shown.get("AAA M2000"), {"d": "A person's words.", "s": "curated"})
log = said.getvalue()
check("the build counts them and names each with no official text",
      "the official description shows on 4 of 6 C-ID and CCN courses; no official text on file for ZZZ 900, ZZZ 910" in log)
check("the build names each saved description set aside", "a saved description gives way to the official text on AAA 110" in log)

# E. A draft (Sam, 2026-12-27: "Write the 2,514 drafts") stands behind the official text and behind a person's saved text, says it is a draft,
# and follows its course through a re-mint.
print("E. the drafts")
label = od.DRAFT % 9
pile = {i: {"d": "A draft.", "s": label} for i in ("ACCT M1116", "ITIS 150", "ZZZ 999", "ENGL C1000")}
shown = lambda i, system, kept: od.choose(i, system, od.load(), kept, pile)
old = {"d": "One college's text.", "s": "local catalog (representative/modal)"}
check("an M-ID shows its draft, labeled with the number of texts", shown("ACCT M1116", "M-ID", old), {"d": "A draft.", "s": label})
check("the label opens on the word Draft, which the pages look for", label.startswith("Draft from 9 college catalog texts"))
check("a description a person saved is never replaced", shown("ACCT M1116", "M-ID", {"d": "Saved.", "s": "curated"})["d"], "Saved.")
check("a C-ID with an official text never shows a draft", shown("ITIS 150", "C-ID", old)["s"], od.CID)
check("a CCN with an official text never shows a draft", shown("ENGL C1000", "CCN-ID", old)["s"], od.CCN)
check("a C-ID with no official text on file takes none either", shown("ZZZ 999", "C-ID", old), {"d": old["d"], "s": od.NO_OFFICIAL})
check("an M-ID with no draft keeps what it had", shown("ACCT M1", "M-ID", old), old)
import alias_chain  # noqa: E402
chain = list(alias_chain.ALIAS_MAPS)
moved, to = next((k, alias_chain.resolve_id(k, alias_chain.load_maps(chain[-1:]))) for k in alias_chain.load_alias(chain[-1]))
said = {moved: {"d": "x", "also": "", "from": ["1"] * 5}}
check("a draft follows its course through a later re-mint", list(od._today({"ids_through": chain[-2], "drafts": said})), [to])
check("and stays put when the store already knows it", list(od._today({"ids_through": chain[-1], "drafts": said})), [moved])
texts = ["Covers welding safety, blueprint reading and metal cutting for the shop."] * 2 + ["Covers welding safety and metal cutting."] * 3 + ["Kiln glazing."]
one = {"description": "Covers welding safety, blueprint reading, and metal cutting used in a shop that joins and shapes metal.", "some_also": ""}
check("a draft whose words the texts share breaks nothing", [b for b in dd.judge(dict(one, description="Welding safety, blueprint reading, metal cutting, welding, cutting metal, reading blueprint, shop safety, and metal shop welding."), texts, share=3)], [])
check("a word one text in six names is refused", "glazing 1" in "".join(dd.judge(dict(one, description=one["description"] + " Includes kiln glazing."), texts, share=3)))
check("a title and a draft that say opposite things wait", dd.against("Great Religions of the Eastern World", "Surveys major Western religions"), "eastern")
check("an intermediate draft under a title for beginners waits (FTVE M1060)", dd.against("Introduction to Digital Filmmaking and Video Production", "Intermediate study of digital filmmaking"), "introduction")
check("the fourth term of an elementary course may continue", dd.against("Elementary Piano 4", "Continues instruction in piano"), None)
# F. Courses move, and a draft written from the ones that left no longer speaks for the card (S880, 2026-12-29: a card that kept only its appraisal
# courses read "the management of real property"). The page waits on it at once; the tool names it, and lays the new one over the store.
print("F. a draft whose courses have left")
one = dict(pile["ACCT M1116"], **{"from": list("abcdef")})
beside = lambda here: od.choose("ACCT M1116", "M-ID", od.load(), old, {"ACCT M1116": one}, here=lambda: set(here))["s"]
check("two thirds of its courses are still on the card: the draft shows", beside("abcdxy"), label)
check("fewer: the college text shows until the draft is written again", beside("abcxyz"), old["s"])
check("the page prints the draft's words and label, and no control number", od.choose("ACCT M1116", "M-ID", od.load(), old, {"ACCT M1116": one}, here=lambda: set("abcdef")), {"d": "A draft.", "s": label})
weld = "Covers welding safety, blueprint reading and metal cutting for the shop, with practice in joining metal and shaping metal."
bake = "Covers bread baking, dough handling and oven safety for the kitchen, with practice in shaping loaves and in sanitation."
store = {"drafts": {i: {"d": weld, "also": "", "from": list(f)} for i, f in (("AAA M1", "abcde"), ("AAA M2", "fghij"), ("AAA M3", "klmno"), ("AAA M4", "pqrst"))}, "held": {"AAA M6": ["waits"]}}
cards_now = {"AAA M1": [("C", n) for n in "abcde"], "AAA M2": [("C", n) for n in "vwxyz"], "AAA M3": [("C", "k")], "AAA M5": [("C", n) for n in "12345"], "AAA M6": [("C", n) for n in "67890"]}
today = [("AAA M1", "Welding", [weld] * 5, list("abcde")), ("AAA M2", "Baking", [bake] * 5, list("vwxyz")), ("AAA M5", "Baking 2", [bake] * 5, list("12345")), ("AAA M6", "Baking 3", [bake] * 5, list("67890"))]
found = dd.stale(today, cards_now, store)
check("the tool names each one: no card, too few texts, to write again, none yet; a held one stays held", {k: list(v) for k, v in found.items()},
      {"gone": ["AAA M4"], "few": ["AAA M3"], "again": ["AAA M2"], "new": ["AAA M5"]})
with tempfile.TemporaryDirectory() as folder:
    put = lambda name, x: open(os.path.join(folder, name), "w", encoding="utf-8").write(json.dumps(x))
    put("courses.json", [today[1], today[2]]), put("stale.json", found), put("store.json", store)
    put("out_001.json", [{"id": "AAA M2", "description": bake, "some_also": ""}, {"id": "AAA M5", "description": "Covers glass blowing.", "some_also": ""}])
    kept, dd.STORE = dd.STORE, os.path.join(folder, "store.json")
    dd.store(folder, over=True)
    got, dd.STORE = json.load(open(dd.STORE, encoding="utf-8")), kept
check("the new draft goes over the old, the two dead ones leave, one that breaks a rule is held, and every other draft stays as it was",
      ({i: x["from"][0] for i, x in got["drafts"].items()}, sorted(got["held"]), got["drafts"]["AAA M1"] == store["drafts"]["AAA M1"]), ({"AAA M1": "a", "AAA M2": "v"}, ["AAA M5", "AAA M6"], True))
if os.path.exists(dd.STORE):
    n, bad = dd.verify()
    check("the store keeps its own rules (%s drafts)" % format(n, ","), bad, [])

print("\n%s" % ("FAILED: " + "; ".join(fails) if fails else "all checks passed"))
sys.exit(1 if fails else 0)
