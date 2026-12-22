#!/usr/bin/env python3
"""COBIx's live check of the 120 blocked-catalog programs, filed under Sam's calls (2026-11-28, about 4:50 PM PT).

    python3 kb/_catalog_check_round.py            # write the round's file (its pins inside)
    python3 kb/_catalog_check_round.py --check    # exit 1 when the round's file is stale
    python3 kb/_catalog_check_round.py --preread-sql   # the live rows' before-values, one SELECT

WHAT THE ROUND IS. COBIx read the live 2026-27 catalog of 14 colleges for 120 programs the harvest could not place
(the "unverified catalog" programs: the census gave 98 of them page_not_found on 2026-11-29). Each row of
kb/college_reads/blocked_catalog_120_2026-11-28.tsv (committed verbatim) carries a verdict, the title the catalog
prints, the page's address and the call. Sam's calls, as COBIx relayed them:
  (1) EXACT (59): file with a high bar; the source is the catalog URL in the row.
  (2) CLOSE (26): file with a low bar, flagged "close match, verify", with the catalog title shown beside ours; the
      weakest score lowest: West Valley 40773, Taft 46319, Hartnell 30621, Diablo Valley 21147.
  (3) The IGETC and CSU-GE certificates (7): retired and replaced by Cal-GETC, never renamed; the old title scores 0.
  (4) NOT LISTED (28): as the 385 not-in-catalog round (r-not-in-catalog-abc-sam-2026-11-28): kept Active with a low
      bar, flagged "not in current catalog" (its letter B).
Sam, Nov 29: "Land complete records first ... The 59 EXACT and 26 CLOSE pins from the blocked-120 catalog check come
first."

WHAT "FILE" MEANS HERE. The harvest files a program's record from a page only through a capture, a paid read and a
load (.github/workflows/program-requirements-college.yml). A person-named page is a site_pages pin in the college's
entry of kb/program_requirements_reconcile.json (S720), which the capture reads and binds where the page's heading
names the program. This tool writes one file, kb/college_reads/blocked_catalog_120_2026-11-28.json: every row, its
college's slug, the action it takes, its bar, and for each pinned row the pin. Three readers take it:
  * the capture: site_pin_entries() (kb/_program_requirements_college.py) adds round_pins() beside the reconcile
    entry's own site_pages, which win for the same program. A pin for each EXACT and CLOSE row the harvest has not
    already read from its page. A CLOSE pin, and an EXACT pin whose heading prints the title differently ("Child
    Develop." against "Child Development"), names printed_title (and printed_award where the catalog prints another
    award), the title the page's heading prints: site_pinned() binds the pin against it, and the record keeps the
    state's title and award. A Coursedog pin binds on the program's Requisites tab (cd_site_pins);
  * the bar: kb/_program_confidence_bar.py catalog_checks() (EXACT, CLOSE, RETIRED) and not_in_catalog_round()
    (NOT LISTED, beside the 385 round);
  * the census and the Commons status build, through those two.
Rows it cannot pin are named in the file with the reason (already read from that page, a GE pattern with no course
list, retired).

No table is written and nothing is dispatched. Guard: tests/catalog_check_round_test.py.
"""
from __future__ import annotations

import csv
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)

TSV = os.path.join(HERE, "college_reads", "blocked_catalog_120_2026-11-28.tsv")
OUT = os.path.join(HERE, "college_reads", "blocked_catalog_120_2026-11-28.json")
ROUND_ID = "blocked-catalog-120-2026-11-28"
RULINGS = ["r-slo-gates-to-bars-restart-nightly-sam-2026-11-28", "r-no-hard-gates-confidence-bars-sam-2026-11-28",
           "r-not-in-catalog-abc-sam-2026-11-28"]
PROVENANCE = {
    "who": "COBIx (Sam's CTO agent), a live read of each college's 2026-27 catalog; relayed by the S755 conductor",
    "when": "2026-11-28, Sam's calls about 4:50 PM PT; Sam's order of 2026-11-29",
    "calls": {
        "EXACT": "file with a high bar; the source is the catalog URL in the row",
        "CLOSE": "file with a low bar, flagged \"close match, verify\", with the catalog title shown beside ours; the "
                 "weakest score lowest: West Valley 40773 (our noncredit record matched a credit program), Taft "
                 "46319 (no pre-nursing emphasis seen), Hartnell 30621 (different award), DVC 21147 Coaching mapped "
                 "to Fitness Coach",
        "RETIRED": "IGETC/CSU-GE certificates (7): LMC 32882, 32883, 45141; Siskiyous 19000, 19001; Hartnell 19106, "
                   "19107. Mark them retired and replaced by Cal-GETC, not renamed; score the old title 0",
        "NOT LISTED": "treat like the 385 not-in-catalog round; keep them Active with a low bar, flagged \"not in "
                      "current catalog\"",
    },
    "order": "Sam, 2026-11-29: \"Land complete records first ... The 59 EXACT and 26 CLOSE pins from the blocked-120 "
             "catalog check come first.\"",
    "reader_notes": [
        "The Diablo Valley rows were rechecked across all 66 department pages; DVC's catalog search misses known "
        "programs, so a not-found there rests on the department pages, never the search.",
        "El Camino's https certificate is invalid, so its catalog renders only over http://catalog.elcamino.edu/ "
        "(catoid 13 = 2026-27); the rows' addresses are http.",
        "Citrus now loads over https.",
        "Mission's /24-25/ path serves the 2026-27 catalog.",
        "Glendale's and West Valley's program pages show no year.",
    ],
    "also_in": "CPLBrain raw/2026-11-28-cobix-blocked-catalog-120.tsv (handoff 754)",
}

# The TSV's short college names: (the registry's name, as kb/program_requirements_reconcile.json keys it; the slug).
COLLEGES = {
    "San Joaquin Delta": ("San Joaquin Delta College", "san_joaquin_delta"),
    "Diablo Valley": ("Diablo Valley College", "diablo_valley"),
    "Los Medanos": ("Los Medanos College", "los_medanos"),
    "El Camino": ("El Camino College", "el_camino"),
    "Citrus": ("Citrus College", "citrus"),
    "Hartnell": ("Hartnell College", "hartnell"),
    "Merced": ("Merced College", "merced"),
    "Mission": ("Mission College", "mission"),          # mission.elumenapp.com: Mission College, Santa Clara
    "Glendale": ("Glendale Community College", "glendale_community"),
    "West Valley": ("West Valley College", "west_valley"),
    "College of the Siskiyous": ("College of the Siskiyous", "college_of_the_siskiyous"),
    "Taft": ("Taft College", "taft"),
    "Palo Verde": ("Palo Verde College", "palo_verde"),
    "Crafton Hills": ("Crafton Hills College", "crafton_hills"),
}

RETIRED = {("los_medanos", "32882"), ("los_medanos", "32883"), ("los_medanos", "45141"),
           ("college_of_the_siskiyous", "19000"), ("college_of_the_siskiyous", "19001"),
           ("hartnell", "19106"), ("hartnell", "19107")}

# A row a later ruling moved, over the verdict as read (verdict_as_read keeps it). Diablo Valley 12143, Art Digital
# Media 3D Modeling & Animation, is 36 units; the page COBIx matched it to totals 21, which is 15839 Animation's own
# certificate and its filed source. Sam, 2026-12-22: "Looks to me like the animations are not dupes but two diff certs".
RERULED = {("diablo_valley", "12143"): ("NOT LISTED", "Sam, 2026-12-22: a different certificate from 15839 Animation. "
                                        "The page first matched totals 21 units, 15839's; 12143 is 36, and the catalog "
                                        "prints no page for it.")}

# The bars. EXACT adds no factor: the record's own scores set its bar, which is what "a high bar" asks (the check
# never lowers it). CLOSE is CLOSE_BAR, and the four COBIx named weakest score lowest, weakest first as named.
CLOSE_BAR = 40
WEAKEST = {("west_valley", "40773"): 15, ("taft", "46319"): 20, ("hartnell", "30621"): 25,
           ("diablo_valley", "21147"): 30}
RETIRED_BAR = 0
NOT_LISTED_LETTER = "B"     # the 385 round's B: a real program the current catalog does not print, bar 25

# Rows the harvest already read from the page the row names, or that pass: no pin (never a blind reread,
# d-rccd-pilot-no-blind-force-s671). The check's bar and flag still ride on their records.
ALREADY_READ = {
    ("los_medanos", "30467"): "read from this page by S754's read 46239766511 (units gaps, bar 23)",
    ("los_medanos", "30468"): "read from this page by S754's read 46239766511; passes",
    ("los_medanos", "30476"): "read from this page by S754's read 46239766511; passes",
    ("merced", "03473"): "read from this program's Requisites tab; passes",
    ("merced", "03515"): "read from this program's Requisites tab (places none of its list, bar 10): reader work",
    ("merced", "19498"): "read from this program's Requisites tab; passes",
    ("merced", "19505"): "read from this program's Requisites tab; passes",
    ("merced", "44678"): "read from this program's Requisites tab (units gaps, bar 33): reconcile work",
    ("taft", "32456"): "passes on its filed record; no reread",
}
# GE patterns the census already collects with no course list (ge_pattern_certificate): a pin binds only a program
# with a course list, so the row's address is recorded here and nothing else moves.
GE_PATTERN = {("diablo_valley", "45039"), ("los_medanos", "45253")}
# Rows whose page another state program at the college already holds as its filed source, usually the catalog's
# program itself under its own control number (the second reader of 1b2a0221, S755). A pin there would read one page
# for two programs, so these take no pin: each is filed listed_twice, the holder named, kept and never dropped.
# tests/catalog_check_round_test.py compares every pin against every filed source at its college.
HELD = {
    ("diablo_valley", "21147"): "42416",     # Fitness Coach
    ("diablo_valley", "31526"): "43967",
    ("diablo_valley", "33891"): "35114",
    ("hartnell", "12331"): "11803",
    ("hartnell", "18353"): "32037",
    ("hartnell", "30621"): "36694",
    ("west_valley", "40773"): "39654",
    ("west_valley", "41133"): "32435",
    # Citrus 11240 is no longer here (Sam, 2026-11-29, r-round-pins-bind-low-coverage-sam-2026-11-29): the Early
    # Intervention page is its own (coverage 1.0, 15 of 15, in the capture's near miss), and 11242 was filed from it
    # wrongly (coverage 0.65, CHLD168 and CHLD169 read as invented). A site_pages pin in Citrus's reconcile entry
    # re-points 11242 to the general Master Teacher page, and 11240 takes the round's EXACT pin.
    # Six more on Acalog pages, once an address is compared without its &print (S755's held-page test)
    ("san_joaquin_delta", "10139"): "10258",
    ("san_joaquin_delta", "18025"): "22249",
    ("san_joaquin_delta", "18026"): "05594",
    ("san_joaquin_delta", "18336"): "12666",
    ("palo_verde", "04436"): "22479",
    ("palo_verde", "09816"): "43202",
    # Four more on Coursedog, where the holder's filed source is its Requisites tab under the same program address
    ("merced", "03469"): "35569",
    ("merced", "44160"): "44165",
    ("glendale_community", "24432"): "31597",
    ("glendale_community", "30561"): "16972",
}

# Rows whose page is a parent or department index, never the program's own page (Sam's afternoon note, 2026-11-30,
# Part 5 item 3; the Southwestern #4001 lesson). COBIx's CLOSE verdict named the index; a pin there would bind a page
# that lists the award and prints no requirements table for it. Each is held with no pin until its own child page
# is found and bound (a binding check, never a blind filing), or the program is recorded discontinued or retitled.
# child_candidate is a child page the committed Taft capture already read, with the program that holds it as its
# filed source; it is a candidate only. No "holder" key: the gap census must not collect these as listed_twice.
TAFT = "https://taftcollege.smartcatalogiq.com/en/2026-2027/2026-2027-catalog/degrees-and-certificates/"
PARENT_HELD = {
    ("taft", "46197"): {
        "why": "the pinned page is the Occupational Safety and Health parent page: it lists the A.S. and two "
               "certificates and prints no A.S. requirements table",
        "state_title_note": "stale or renamed state title: the state's file says Environmental Health and Safety; the "
                            "catalog prints Occupational Safety and Health (also seen as Occupational / Industrial "
                            "Health and Safety)",
        "child_candidate": TAFT + "occupational-safety-and-health/occupational-safety-and-health-associate-in-science",
        "child_holder": "16725",
        "child_note": "the A.S. child page is already 16725's (Occupational Safety and Health) filed source; 46197 "
                      "is likely a renamed listing of that program, which a person confirms before anything moves",
    },
    ("taft", "46319"): {
        "why": "the pinned page is Liberal Arts with an Area of Emphasis, the parent of eight emphases, none named "
               "Pre-Nursing or Pre-Dental Hygiene",
        "child_candidate": TAFT + "liberal-arts-with-an-area-of-emphasis/"
                                  "liberal-arts-area-of-emphasis-allied-health-associate-in-arts",
        "child_holder": "30009",
        "child_note": "the nearest child is the Allied Health emphasis, 30009's filed source; no child names "
                      "Pre-Nursing, so the program may be discontinued or retitled",
    },
}
# Notes a pinned row carries for the read that files it (Part 5 item 2). Mission 18067's page is the right program,
# and its requirements point at a general education area: "N units from GE area X" is a real requirement, never a
# missing list. Hartnell 19518's heading checks out; the fetched Coursedog HTML showed no course list, which proves
# nothing: the read takes the requirements payload (cd_site_pins binds the Requisites tab) or the PDF.
SHAPES = {("mission", "18067"): "ge_pointer"}
NOTES = {
    ("mission", "18067"): "GE-pointer shape: the requirements point at Cal-GETC Area 3 and print no major list; "
                          "count N units from the GE area as the requirement",
    ("hartnell", "19518"): "list unverified: the heading checks out, and the fetched Coursedog HTML showed no "
                           "course list; read the requirements payload or the PDF, never the overview",
}

# The heading each pinned page prints, where COBIx's catalog_title carries a note beside it.
HEADINGS = {
    "18025": "Computer Network Technician Certificate of Achievement",
    "45195": "Nurse Assistant and Home Health Aide Certificate of Completion",
    "21147": "Certificate of Achievement in Fitness Coach",
    "31526": "Certificate of Achievement in Dance Performance Skills",
    "33891": "Certificate of Achievement in Pre-Apprenticeship",
    "12331": "Agriculture With an Area of Emphasis - AS",
    "30621": "Construction Management and Architecture - AS",
    "03469": "Biology - AST",
    "44160": "Agriculture Systems - Certificate of Completion",
    "24432": "High School Diploma",
    "30561": "Insurance Specialist:Property and Casualty - Associate of Science",
    "19859": "Accounting - CPA Certificate of Achievement",
    "40773": "Professional and Workplace Communication Certificate of Achievement",
    "41133": "Physics 2.0 Associate in Science Degree for Transfer",
    "46197": "Occupational Safety and Health, AS",
    "46319": "Liberal Arts with an Area of Emphasis, AA",
    "04436": "Business Management, Certificate of Achievement",
    "09816": "Fast Track Vocational Nursing, Certificate of Achievement",
    "19505": "HVAC Technician (CN)",
}
# (printed_title, printed_award) a pin names where the heading does not print the state's title, or award, as the
# state's file writes them. printed_award None keeps the state's award.
PRINTED = {
    # EXACT: the same program, the title as the page prints it
    "11240": ("Child Development Master Teacher - Early Intervention", None),
    "44410": ("Hairstyling", None),
    "44462": ("Hairstyling", None),
    "39430": ("Photography", None),
    "15492": ("Retail Management", None),
    "39636": ("Intermediate English for College & Career Success", None),
    "36616": ("Essential Pronunciation & Conversation", None),
    "18067": ("Liberal Arts: Arts and Humanities", None),
    "12144": ("Art Digital Media - Motion Graphics", None),
    # CLOSE: the catalog's own title and, where it differs, its award
    "10139": ("Computer Support", None),
    "18025": ("Computer Network Technician", None),
    "18026": ("Computer Programming", None),
    "18336": ("Computer Web Developer", None),
    "12143": ("Animation", None),
    "21147": ("Fitness Coach", None),
    "31526": ("Dance Performance Skills", "Certificate of Achievement"),
    "33891": ("Pre-Apprenticeship", "Certificate of Achievement"),
    "39637": ("Advanced English for Academic & Professional Development", None),
    "42909": ("College of ESL Success", None),
    "45774": ("Business Communications", None),
    "12331": ("Agriculture With an Area of Emphasis", None),
    "18353": ("Psychology for Transfer", "A.A.-T Degree"),
    "30621": ("Construction Management and Architecture", "A.S. Degree"),
    "03469": ("Biology", "A.S.-T Degree"),
    "44160": ("Agriculture Systems", "Noncredit program"),
    "24432": ("High School Diploma", None),
    "30561": ("Insurance Specialist:Property and Casualty", None),
    "19859": ("Accounting - CPA", None),
    "40773": ("Professional and Workplace Communication", "Certificate of Achievement"),
    "41133": ("Physics 2.0", None),
    "46197": ("Occupational Safety and Health", None),
    "46319": ("Liberal Arts with an Area of Emphasis", None),
    "04436": ("Business Management", "Certificate of Achievement"),
    "09816": ("Fast Track Vocational Nursing", None),
    # A heading that carries its award inside the title (Citrus's "ADT in English") or prints none (DVC's "UC 7
    # Course Pattern"): printed_award "" tests the heading by its title alone; the read keeps the state's award.
    "31430": ("ADT in English", ""),
    "31431": ("ADT in Physics", ""),
    "46431": ("UC 7 Course Pattern", ""),
}


def read_tsv(path: str = TSV) -> list[dict]:
    with open(path, newline="", encoding="utf-8") as fh:
        return list(csv.DictReader(fh, delimiter="\t"))


def verdict_of(row: dict, key: tuple) -> str:
    v = (row.get("verdict") or "").strip().upper()
    if key in RETIRED:
        return "RETIRED"
    if key in RERULED:
        return RERULED[key][0]
    return {"EXACT": "EXACT", "CLOSE": "CLOSE", "NOT LISTED": "NOT LISTED"}[v]


def action_of(verdict: str, key: tuple) -> tuple[str, str | None]:
    """(the action the row takes, why where it takes no pin)."""
    if verdict == "RETIRED":
        return "retire", "retired and replaced by Cal-GETC: never renamed, never read from the Cal-GETC page"
    if verdict == "NOT LISTED":
        return "not_in_catalog", "kept Active in the gap, flagged not in the current catalog (letter B)"
    if key in GE_PATTERN:
        return "ge_pattern_collected", "a GE pattern with no course list, collected as ge_pattern_certificate"
    if key in ALREADY_READ:
        return "already_read", ALREADY_READ[key]
    if key in PARENT_HELD:
        return "held_parent_page", PARENT_HELD[key]["why"]
    if key in HELD:
        return "listed_twice", ("the page is program %s's filed source at the college: filed listed_twice, the "
                                "holder named, never pinned or dropped" % HELD[key])
    return "pin", None


def bar_of(verdict: str, key: tuple) -> int | None:
    if verdict == "CLOSE":
        return WEAKEST.get(key, CLOSE_BAR)
    if verdict == "RETIRED":
        return RETIRED_BAR
    return None


def build(rows: list[dict] | None = None) -> dict:
    rows = read_tsv() if rows is None else rows
    out = []
    for r in rows:
        college, slug = COLLEGES[r["college"].strip()]
        cn = r["cn"].strip()
        key = (slug, cn)
        verdict = verdict_of(r, key)
        action, why = action_of(verdict, key)
        e = {"college": college, "slug": slug, "cn": cn, "our_title": r["our_title"], "our_award": r["our_award"],
             "verdict": verdict, "verdict_as_read": r["verdict"], "call": r["call"],
             "catalog_title": r["catalog_title"] or None, "url": r["url"] or None, "action": action}
        if why:
            e["why_no_pin"] = why
        if verdict in ("EXACT", "CLOSE"):
            e["catalog_heading"] = HEADINGS.get(cn) or r["catalog_title"]
        if cn in PRINTED and action == "pin":
            e["printed_title"], award = PRINTED[cn]
            if award is not None:
                e["printed_award"] = award
        b = bar_of(verdict, key)
        if b is not None:
            e["bar"] = b
        if verdict == "NOT LISTED":
            e["recommendation"] = NOT_LISTED_LETTER
        if action == "listed_twice":
            e["holder"] = HELD[key]
        if action == "held_parent_page":
            e.update({k: v for k, v in PARENT_HELD[key].items() if k != "why"})
        if key in SHAPES:
            e["shape"] = SHAPES[key]
        if key in NOTES:
            e["note"] = NOTES[key]
        if key in RERULED:
            e["note"] = RERULED[key][1]
            e["catalog_title"] = e["url"] = None
            e["call"] = "keep Active, low bar, flag \"not in current catalog\""
        if action == "pin":
            e["pin"] = pin_of(e)
            if key in NOTES:
                e["pin"]["note"] = NOTES[key]
        out.append(e)
    totals: dict = {}
    for e in out:
        totals.setdefault(e["verdict"], 0)
        totals[e["verdict"]] += 1
    actions: dict = {}
    for e in out:
        actions[e["action"]] = actions.get(e["action"], 0) + 1
    return {"round": ROUND_ID, "source": os.path.relpath(TSV, ROOT), "rulings": RULINGS, "provenance": PROVENANCE,
            "bars": {"EXACT": "no factor: the record's own scores set it", "CLOSE": CLOSE_BAR,
                     "CLOSE_weakest": {"%s %s" % k: v for k, v in WEAKEST.items()}, "RETIRED": RETIRED_BAR,
                     "NOT LISTED": "the 385 round's letter B (kb/_program_confidence_bar.py NOT_IN_CATALOG)"},
            "totals": dict(sorted(totals.items())), "actions": dict(sorted(actions.items())), "programs": out}


def pin_of(e: dict) -> dict:
    """The site_pages pin for one row the round pins."""
    words = ("%s %s %s: its own page in the college's 2026-27 catalog, read live by COBIx (%s, %s; Sam's call: %s). "
             "The heading prints %r." % (e["our_title"], e["our_award"].split(" requiring")[0], e["cn"], ROUND_ID,
                                         os.path.relpath(OUT, ROOT), e["call"], e["catalog_heading"]))
    pin = {"url": e["url"], "evidence": words, "catalog_check": e["verdict"].lower(), "round": ROUND_ID}
    if e.get("printed_title"):
        pin["printed_title"] = e["printed_title"]
    if "printed_award" in e:
        pin["printed_award"] = e["printed_award"]
    return pin


def pins(built: dict) -> dict:
    """{registry college name: {control number: pin}} for every row whose action is pin."""
    out: dict = {}
    for e in built["programs"]:
        if e["action"] == "pin":
            out.setdefault(e["college"], {})[e["cn"]] = e.get("pin") or pin_of(e)
    return out


_PINS_CACHE: dict = {}


def round_pins(college: str, path: str = OUT) -> dict:
    """{control number: pin} the committed round pins at one college (registry name); {} where the file is absent.
    kb/_program_requirements_college.py site_pin_entries() adds them beside the college's reconcile entry's own
    site_pages, which win for the same program (a person's pin is never replaced)."""
    if path not in _PINS_CACHE:
        try:
            with open(path, encoding="utf-8") as fh:
                _PINS_CACHE[path] = pins(json.load(fh))
        except (OSError, ValueError):
            _PINS_CACHE[path] = {}
    return dict(_PINS_CACHE[path].get(college) or {})


def _dump(obj) -> str:
    return json.dumps(obj, indent=1, ensure_ascii=False) + "\n"


def preread_sql(built: dict) -> str:
    """One SELECT returning one JSON value: the live rows of the round's 120 programs as they stand before any load
    or display apply this round leads to (the before-values its receipts are checked against). Read-only."""
    keys = ",".join("('%s','%s')" % (e["college"].replace("'", "''"), e["cn"]) for e in built["programs"])
    return ("select json_build_object('at', now(), 'rows', coalesce(json_agg(json_build_object("
            "'college', r.college, 'cn', r.control_number, 'run', r.extracted_run, 'source_url', r.source_url, "
            "'bar', r.checks->'confidence_bar'->'value', 'flags', r.checks->'flags', "
            "'display_bar', r.display->'checks'->'confidence_bar'->'value') "
            "order by r.college, r.control_number), '[]'::json)) "
            "from program_requirement_records r where (r.college, r.control_number) in (%s);" % keys)


def main(argv: list[str]) -> int:
    built = build()
    if "--preread-sql" in argv:
        print(preread_sql(built))
        return 0
    text = _dump(built)
    if "--check" in argv:
        try:
            with open(OUT, encoding="utf-8") as fh:
                same = fh.read() == text
        except OSError:
            same = False
        if not same:
            print("stale: %s (run python3 kb/_catalog_check_round.py)" % os.path.relpath(OUT, ROOT))
            return 1
        print("the blocked-120 round is current")
        return 0
    with open(OUT, "w", encoding="utf-8") as fh:
        fh.write(text)
    by_college = pins(built)
    print("%d programs; verdicts %s; actions %s; %d pins at %d colleges"
          % (len(built["programs"]), built["totals"], built["actions"], sum(len(v) for v in by_college.values()),
             len(by_college)))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
