#!/usr/bin/env python3
"""S755: a catalog-check round's pin binds at low coverage (Sam, 2026-11-29, r-round-pins-bind-low-coverage-sam-2026-11-29).

    python3 tests/round_pin_low_bind_s755_test.py

WHY. San Joaquin Delta's free capture (run 46286476338) refused all 19 of its EXACT round pins: the heading named
each program, and candidates() then turned the page away on the coarse net ("the page's code tokens name 0 of 6
listed courses") or the share ("coverage 0.40 in innerText"). The pages' codes are read: the S703 page read 45026053479
printed NURSPT 10 to 41L on Psychiatric Technician's &print page and DMEDIA 9011 to 9031 on Digital Media Content
Entrepreneurship's, and the state's lists name other codes. Five of the 19 (the local degrees) also missed
round_pin_low_source(), whose rule B check read the degree pages' general-education text without the pin's heading.
Sam's call: a round pin whose heading names the program and whose only refusal is the listed share binds, filed with
low_page_coverage; a hand pin keeps its behavior exactly; the wrong document, garbage text and a page another program
holds stay hard. And Citrus 11242 moves to its own Master Teacher page, 11240 taking the Early Intervention page.

THE FAILURE MODES GUARDED.
  1. A round pin refused only by the coarse net or the share reads no page (Delta's 19), or binds without the flag.
  2. A hand pin on the same page binds (the low bind loosens a person's pin).
  3. A round pin binds on a page assign() gave another program, on a course-descriptions page, or on a failed load.
  4. A round pin binds low where the page passes the share (the low flag on a good page).
  5. Citrus: 11242 stays on the Early Intervention page, or 11240 stays listed_twice.
  6. Two pins bind one page (the second reader of #3983): a round pin on a page an earlier pin bound, round or hand
     (case E2), binds too; or a holder its own pin moves elsewhere still holds its old page.
Pure stdlib, no network.
"""
import json
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "kb"))
import _catalog_check_round as CR  # noqa: E402
import _program_confidence_bar as B  # noqa: E402
import _program_requirements_college as C  # noqa: E402

FAILS = []
N = [0]


def check(ok, what):
    N[0] += 1
    print(("ok   " if ok else "FAIL ") + what)
    if not ok:
        FAILS.append(what)


CERT = "Certificate of Achievement requiring 30S/45Q to fewer than 60S/90Q units"
BASE = "https://catalog.deltacollege.edu/preview_program.php?catoid=14&poid=%s&print"


def page(url, h1, lines, error=None):
    """A loaded Acalog &print page: its heading, then its lines."""
    body = h1 + "\n" + "\n".join(lines)
    got = {"url": url, "final_url": url, "title": "", "h1": h1, "body": body, "content": body, "links": []}
    if error:
        got["error"] = error
    return {"url": url, "title": "", "h1": h1, "body": body, "content": body, "got": got, "codes": C.page_net(got)}


def program(cn, title, award, codes, shape="certificate"):
    return {"control_number": cn, "title": title, "award": award, "shape": shape, "status": "Active",
            "closed_list": [{"code": c} for c in codes], "load_id": "1"}


def round_pin(cn, url):
    """A round pin as the round files it (no &print), read as the Acalog road reads it (ac_site_pins)."""
    pin = {"url": url.replace("&print", ""), "evidence": "test", "catalog_check": "exact", "round": CR.ROUND_ID}
    if "deltacollege" not in url:
        return pin
    return C.ac_site_pins({cn: pin}, "https://catalog.deltacollege.edu", 14)[cn]


# ── 1. Delta's Psychiatric Technician: the page prints NURSPT codes, the state lists others (0 of 6) ──
PT_PAGE = page(BASE % "3194", "Psychiatric Technician Certificate of Achievement",
               ["Required Courses"] + ["NURSPT %s - Psychiatric Nursing %d 4" % (c, k) for k, c in
                                       enumerate(["10", "10L", "11", "11L", "12", "12L", "20", "21"])] + ["Total 32"])
PT = program("10257", "Psychiatric Technician", CERT, ["PSYT 10", "PSYT 11", "PSYT 12", "PSYT 20", "PSYT 21",
                                                       "PSYT 22"])
check(C.page_codes(PT_PAGE["body"]) >= {C.P.norm_code("NURSPT 10"), C.P.norm_code("NURSPT 10L")},
      "the &print page's codes are read (NURSPT 10 ...): the 0 of 6 is the state's list, not the reader")
pin = {"10257": round_pin("10257", PT_PAGE["url"])}
got = C.site_pinned([PT], [PT_PAGE], pin)["10257"]
best = got.get("best") or {}
check(best.get("pinned") is True and best.get("low_coverage") is True and best.get("coverage") == 0.0
      and (got.get("low_why") or "").startswith("coarse net: the page's code tokens name 0 of 6"),
      "a round pin refused only by the coarse net binds low: %r" % {k: v for k, v in got.items() if k != "best"})
given, account = C.with_site_pins({}, {"10257": got}, pin)
check(account["10257"]["bound"] is True and account["10257"].get("low_page_coverage") is True
      and given["10257"]["best"]["url"] == PT_PAGE["url"],
      "the capture's site_pins account names the page bound, at low coverage: %r" % account["10257"])

# The coverage share alone (Delta's Accounting Clerk, 0.45): 4 of 9 listed print.
AC_PAGE = page(BASE % "3320", "Accounting Clerk Certificate of Achievement",
               ["Required Courses", "ACCT 1A - Financial 4", "ACCT 11 - Payroll 3", "BUS 18A - Math 3",
                "CSA 20 - Spreadsheets 3", "Total 13"])
AC = program("07276", "Accounting Clerk", CERT, ["ACCT 1A", "ACCT 11", "BUS 18A", "CSA 20", "ACCT 50", "ACCT 51",
                                                 "ACCT 52", "BUS 70", "BUS 71"])
got_ac = C.site_pinned([AC], [AC_PAGE], {"07276": round_pin("07276", AC_PAGE["url"])})["07276"]
check((got_ac.get("best") or {}).get("low_coverage") is True and round(got_ac["best"]["coverage"], 2) == 0.44,
      "a round pin refused only by the share binds low at the coverage it earns: %r"
      % {k: v for k, v in got_ac.items() if k != "best"})

# A local degree, its page printing the general-education pattern beside its list (Delta's five degrees).
GE = ["General Education Requirements: Area 1A, Area 1B, Area 2, Area 3A, Area 4"]
AS_PAGE = page(BASE % "3253", "Accounting, AS", GE + ["Required Courses", "ACCT 1A - Financial 4",
                                                     "ACCT 1B - Managerial 4", "ACCT 11 - Payroll 3", "Total 11"])
AS = program("05584", "Accounting", "A.S. Degree", ["ACCT 1A", "ACCT 1B", "ACCT 11", "ACCT 30", "ACCT 31", "ACCT 32",
                                                     "BUS 70", "BUS 71", "BUS 72", "BUS 73"], "degree")
got_as = C.site_pinned([AS], [AS_PAGE], {"05584": round_pin("05584", AS_PAGE["url"])})["05584"]
check((got_as.get("best") or {}).get("low_coverage") is True,
      "a local degree's page, its GE pattern beside the list, binds low under the pin's heading: %r"
      % {k: v for k, v in got_as.items() if k != "best"})

# ── 2. a hand pin on the same page keeps its behavior exactly ──
hand = {"10257": {"url": PT_PAGE["url"], "evidence": "a person's pin"}}
got_h = C.site_pinned([PT], [PT_PAGE], hand)["10257"]
check("best" not in got_h and got_h["why"].startswith("the pinned page is no candidate: coarse net"),
      "a hand pin on the same page stays refused: %r" % got_h)

# ── 3. the refusals that stay hard ──
got_held = C.site_pinned([PT], [PT_PAGE], pin, {C._page_key(PT_PAGE["url"]): "32820"})["10257"]
check("best" not in got_held and "32820" in got_held["why"],
      "a page assign() gave another program stays refused: %r" % got_held)
got_own = C.site_pinned([PT], [PT_PAGE], pin, {C._page_key(PT_PAGE["url"]): "10257"})["10257"]
check((got_own.get("best") or {}).get("low_coverage") is True, "a page assign() gave the program itself binds low")
desc = page("https://catalog.example.edu/course-descriptions/psychiatric-technician-certificate-achievement/",
            "Psychiatric Technician Certificate of Achievement", PT_PAGE["body"].split("\n")[1:])
got_d = C.site_pinned([PT], [desc], {"10257": round_pin("10257", desc["url"])})["10257"]
check("best" not in got_d, "a course-descriptions page (rule B, the wrong document) stays refused: %r" % got_d)
bad = page(BASE % "3194", "Psychiatric Technician Certificate of Achievement", [], error="net::ERR_TIMED_OUT")
got_b = C.site_pinned([PT], [bad], pin)["10257"]
check("best" not in got_b, "a failed load (garbage text) stays refused: %r" % got_b)
blank = page(BASE % "3194", "Psychiatric Technician Certificate of Achievement", [])
blank["body"] = blank["content"] = blank["got"]["body"] = blank["got"]["content"] = ""
check(C.round_low_bind(PT, desc) == (None, None) and C.round_low_bind(PT, bad) == (None, None)
      and C.round_low_bind(PT, blank) == (None, None) and C.round_low_bind(PT, PT_PAGE)[0] is not None,
      "round_low_bind itself refuses the descriptions page, the failed load and an empty page")

# ── 4. a page that passes binds as before, never low ──
OK_PAGE = page(BASE % "3194", "Psychiatric Technician Certificate of Achievement",
               ["Required Courses"] + ["PSYT %s - Psychiatric Nursing %d 4" % (c, k) for k, c in
                                       enumerate(["10", "11", "12", "20", "21", "22"])] + ["Total 24"])
got_ok = C.site_pinned([PT], [OK_PAGE], pin)["10257"]
check("best" in got_ok and not got_ok["best"].get("low_coverage") and "low_why" not in got_ok,
      "a round pin whose page passes binds as before, with no low flag")

# ── 5. the record and its bar ──
REG = {"catalog_url": "https://catalog.deltacollege.edu/", "catalog_year": "2026-2027"}
rec = C.source_record("San Joaquin Delta College", PT, REG, best, "sitemap_page")
src = open(os.path.join(ROOT, "kb", "_program_requirements_college.py"), encoding="utf-8").read()
check('if best and best.get("low_coverage"):' in src and 'rec["low_coverage"] = True' in src
      and "site_pinned(programs, pages, site_pins, held)" in src,
      "the capture files a low bind's record with low_coverage, and hands site_pinned assign()'s pages")
rec["low_coverage"] = True
bar = B.assess({"control_number": "10257", "record": {"blocks": [], "program": {}},
                "score": {"coverage": {"pass": False, "placed": 0, "listed": 6}, "invented": {"pass": True},
                          "arithmetic": {"pass": True, "status": "equal"}}}, rec, college="san_joaquin_delta")
check(rec["method"] == "sitemap_page" and "low_page_coverage" in [f["code"] for f in bar[B.FLAGS]]
      and bar["refused"] is None,
      "the bound record is filed, its bar flagged low_page_coverage: %r" % [f["code"] for f in bar[B.FLAGS]])

# ── 6. Citrus: 11242 moves to its own page, 11240 takes the Early Intervention page ──
built = json.load(open(CR.OUT, encoding="utf-8"))
e40 = next(e for e in built["programs"] if e["slug"] == "citrus" and e["cn"] == "11240")
check(e40["action"] == "pin" and e40["verdict"] == "EXACT" and ("citrus", "11240") not in CR.HELD
      and e40["pin"]["printed_title"] == "Child Development Master Teacher - Early Intervention",
      "Citrus 11240 is pinned EXACT to the Early Intervention page, no longer listed_twice")
pins = C.site_pin_entries("Citrus College")
GEN = "https://catalog.citruscollege.edu/disciplines/child-development/" \
      "child-development-master-teacher-certificate-achievement/"
EI = "https://catalog.citruscollege.edu/disciplines/child-development/" \
     "child-development-master-teacher-early-intervention-certificate-achievement/"
check(pins["11242"]["url"] == GEN and pins["11242"].get("reread") is True and "round" not in pins["11242"]
      and pins["11240"]["url"] == EI and pins["11240"]["round"] == CR.ROUND_ID,
      "Citrus's reconcile entry re-points 11242 to the general page, marked for a re-read; the round pins 11240")
EI_CODES = ["CHLD %d" % n for n in (110, 111, 112, 113, 114, 115, 116, 120, 121, 150, 160, 162, 168, 169, 170)]
GEN_CODES = EI_CODES[:11] + ["CHLD 165", "CHLD 166"]
gen = page(GEN, "Certificate in Child Development Master Teacher",
           ["Required Courses"] + ["%s - Child Development 3" % c for c in GEN_CODES] + ["Total 39"])
ei = page(EI, "Certificate in Child Development Master Teacher - Early Intervention",
          ["Required Courses"] + ["%s - Child Development 3" % c for c in EI_CODES] + ["Total 45"])
p40 = program("11240", "Child Develop. Master Teacher: Early Intervention Specialty", CERT, EI_CODES)
p42 = program("11242", "Child Development Master Teacher", CERT, GEN_CODES)
bound = C.site_pinned([p40, p42], [gen, ei], C.cd_site_pins(pins, [gen, ei]))
check(bound["11240"].get("best", {}).get("url") == EI and bound["11242"].get("best", {}).get("url") == GEN
      and not bound["11240"]["best"].get("low_coverage") and not bound["11242"]["best"].get("low_coverage"),
      "on the two pages, 11240 binds the Early Intervention page and 11242 the general one: %r"
      % {cn: (g.get("best") or {}).get("url") or g.get("why") for cn, g in bound.items()})
swap = C.site_pinned([p42], [ei], {"11242": dict(pins["11242"], url=EI)})["11242"]
check("best" not in swap, "11242's pin never binds the Early Intervention page's heading: %r" % swap)

# ── 7. a page a pin binds holds it from the pins read after it (the second reader of #3983) ──
PT2 = program("10258", "Psychiatric Technician", CERT, ["PSYT 30", "PSYT 31", "PSYT 32"])
two = C.site_pinned([PT, PT2], [PT_PAGE], {"10257": pin["10257"], "10258": dict(pin["10257"])})
check("best" in two["10257"] and "best" not in two["10258"] and two["10258"].get("listed_twice") == "10257"
      and "10257" in two["10258"]["why"],
      "two round pins on one page: the first binds low, the second is refused listed_twice, the holder named: %r"
      % two["10258"])
two_r = C.site_pinned([PT, PT2], [PT_PAGE], {"10258": dict(pin["10257"]), "10257": pin["10257"]})
check(two_r == two, "the order is stable: the dict's order never decides which pin holds the page")
e2 = C.site_pinned([PT, PT2], [OK_PAGE], {"10257": {"url": OK_PAGE["url"], "evidence": "a person's pin"},
                                         "10258": dict(pin["10257"])})
check("best" in e2["10257"] and "best" not in e2["10258"] and e2["10258"].get("listed_twice") == "10257",
      "a round pin on a page a hand pin binds (case E2) is refused listed_twice; the hand pin binds: %r" % e2["10258"])
PT0 = dict(PT2, control_number="10250")
e2b = C.site_pinned([PT0, PT], [OK_PAGE], {"10250": dict(pin["10257"]), "10257": {"url": OK_PAGE["url"],
                                                                                   "evidence": "a person's pin"}})
check("best" in e2b["10257"] and e2b["10250"].get("listed_twice") == "10257",
      "the hand pin is read first whatever its control number, and keeps its page: %r" % e2b["10250"])

# A holder that its own pin moves elsewhere no longer holds its old page (Citrus 11242 off 11240's page).
low40 = program("11240", "Child Develop. Master Teacher: Early Intervention Specialty", CERT,
                EI_CODES[:3] + ["CHLD %d" % n for n in range(300, 310)])
ei_key = C._page_key(EI)
moved = C.site_pinned([low40, p42], [gen, ei], C.cd_site_pins(pins, [gen, ei]), {ei_key: "11242"})
check(moved["11240"].get("best", {}).get("low_coverage") is True and moved["11242"]["best"]["url"] == GEN,
      "11242's reconcile pin moves it off the Early Intervention page, so 11240 binds there low: %r"
      % {cn: g.get("why") for cn, g in moved.items()})
stays = C.site_pinned([low40, p42], [gen, ei], {"11240": pins["11240"]}, {ei_key: "11242"})
check("best" not in stays["11240"] and stays["11240"].get("listed_twice") == "11242",
      "without the repin, assign()'s holder keeps the page and 11240 is refused listed_twice: %r" % stays["11240"])

print("\n%d checks, %d failed" % (N[0], len(FAILS)))
sys.exit(1 if FAILS else 0)
