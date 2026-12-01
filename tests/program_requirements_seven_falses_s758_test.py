#!/usr/bin/env python3
"""The seven lookup falses (S758): six oracle retargets and one hold.

WHY. The title-and-award lookup loads a college's found pages only when its live capture's self-test reads false 0
(d-lookup-loads-on-false-zero-s757n). Seven falses held three colleges: Chabot 4, Crafton Hills 2, Orange Coast 1.
COBIx checked each against the live pages (2026-11-30): six were the oracle's fault, the page the closed-list search
had filed as the program's own; the matcher had found the right page. Chabot prints each of four programs twice,
once under node 6084 with a misprinted award, and the search filed the misprint; Crafton Hills' Teacher certificate
was filed on Master Teacher's page and Social Justice Studies on the Ethnic Studies AA-T. The seventh, Orange Coast
32235 (Mathematics A.S.-T), has no page: the only transfer-degree page prints Mathematics 2.0, control number 46863.

WHAT this pins:
  1. each retarget: the filed source, its record's source_url (page_moved_from the old page) and a site_pages pin
     in kb/program_requirements_reconcile.json all name the page COBIx checked, so the next capture binds there;
  2. ncl_held_out: a named gap with reason successor_printed is left out of the self-test and counted held_out,
     and its page stays claimed (a fixture shows the false it would otherwise score);
  3. Orange Coast 32235 is that gap, held, with no pin and no retarget to the 46863 page; 46863 joins the harvest
     (Sam, afternoon note of 2026-11-30: add 46863, keep 32235 a named gap) through Orange Coast's added_programs
     entry, with no closed list, so the catalog lookup reads it from its own page;
  4. replayed on each college's filed capture, every live false the capture reported is now its program's own page
     or a held program, so each reads false 0.
Run from repo root: python3 tests/program_requirements_seven_falses_s758_test.py
"""
import json
import os
import sys
import tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "kb"))
import _program_requirements_college as C  # noqa: E402

failures, checks = [], [0]


def check(cond, msg):
    checks[0] += 1
    if not cond:
        failures.append(msg)


CQ = "https://chabot.curriqunet.com/catalog/alias/catalog2026-27/iq/4077/"
CH = "https://craftonhills.smartcatalogiq.com/en/2026-2027/catalog/credit-programs/"
RETARGETS = {
    ("chabot", "Chabot College"): {"01080": (CQ + "6084/6168", CQ + "4082/5869"),
                                   "13596": (CQ + "6084/6216", CQ + "4082/5861"),
                                   "40799": (CQ + "6084/6180", CQ + "4082/5945"),
                                   "41087": (CQ + "6084/6292", CQ + "4080/5157")},
    ("crafton_hills", "Crafton Hills College"): {
        "11766": (CH + "child-development-cdev/master-teacher-certificate-of-achievement",
                  CH + "child-development-cdev/teacher-certificate-of-achievement"),
        "41675": (CH + "ethnic-studies-eths/associate-in-art-in-social-justice-ethnic-studies-for-transfer-aat-degree",
                  CH + "sociology-soci/social-justice-studies-associate-in-arts-for-transfer-degree-aa-t")},
}
OCC_AST = "https://catalog.cccd.edu/orange-coast/pathways/math-science-engineering/mathematics/" \
          "mathematics-associate-science-degree-transfer-ast/"


def load(slug, name):
    with open(os.path.join(C.COLLEGE_DIR, slug, name)) as fh:
        return json.load(fh)


# ── 1. the six retargets: source, record and pin agree ───────────────────────────────────────────
for (slug, college), progs in sorted(RETARGETS.items()):
    src = {s["control_number"]: s for s in load(slug, "sources.json")}
    pins = C.site_pin_entries(college)
    for cn, (old, new) in sorted(progs.items()):
        s = src.get(cn) or {}
        so = s.get("source") or {}
        rec = load(slug, os.path.join("records", cn + ".json"))
        # S759: once a capture binds the pin, the source it files is the page itself (source.pinned) and carries no
        # retargeted mark; a record a paid read then extracts from that page carries no page_moved_from either
        # (Crafton Hills, capture 46590726828 and read 46594911879). A source that names the page with neither mark,
        # or a record on the page with no page_moved_from and no bound pin under it, still fails.
        bound = so.get("pinned") is True
        check(so.get("url") == new and ((so.get("retargeted") or {}).get("from") == old or bound),
              "1 %s %s: the filed source names the checked page, retargeted from the old one or read from it under "
              "its pin (%s)" % (slug, cn, so.get("url")))
        check(rec.get("source_url") == new
              and (rec.get("page_moved_from") == old or (bound and "page_moved_from" not in rec)),
              "1 %s %s: the record reads from the checked page, page_moved_from the old or extracted from the pinned "
              "page (%s)" % (slug, cn, rec.get("source_url")))
        check((pins.get(cn) or {}).get("url") == new,
              "1 %s %s: a site_pages pin binds the checked page (%s)" % (college, cn, (pins.get(cn) or {}).get("url")))

# ── 2. ncl_held_out and the self-test's hold, on a fixture ───────────────────────────────────────
with tempfile.TemporaryDirectory() as tmp:
    check(C.ncl_held_out(tmp) == set() and C.ncl_held_out(None) == set(), "2 no named-gaps file holds nothing")
    with open(os.path.join(tmp, "named_gaps_s999.json"), "w") as fh:
        json.dump({"programs": [{"control_number": "2", "reason": "successor_printed", "successor": "9"},
                                {"control_number": "3", "reason": "list_printed_as_range"}]}, fh)
    check(C.ncl_held_out(tmp) == {"2"}, "2 only successor_printed is held (%s)" % sorted(C.ncl_held_out(tmp)))

B = "https://catalog.example.edu/programs/"
progs = [{"control_number": cn, "title": t, "award": a, "closed_list": [{}]}
         for cn, t, a in (("1", "Accounting", "A.S. Degree"), ("2", "Mathematics", "A.S. T Degree"),
                          ("4", "Biology", "A.S. Degree"), ("5", "Chemistry", "A.S. Degree"))]
pg = lambda slug, h1: {"url": B + slug + "/", "title": h1, "h1": h1}  # noqa: E731
pages = C.ncl_pages([pg("accounting-as", "Accounting, A.S. Degree"), pg("biology-as", "Biology, A.S. Degree"),
                     pg("chemistry-as", "Chemistry, A.S. Degree"), pg("math-dept", "Mathematics Department"),
                     pg("math-ast", "Mathematics 2.0, Associate in Science for Transfer")])
own = {"1": C.page_stem(B + "accounting-as/"), "2": C.page_stem(B + "math-dept/"),
       "4": C.page_stem(B + "biology-as/"), "5": C.page_stem(B + "chemistry-as/")}
bare = C.ncl_self_test(progs, pages, own)
held = C.ncl_self_test(progs, pages, own, None, {"2"})
# Since #4019 the oracle is tested too: a program filed from a page that does not name it (here a department page),
# found on a page that does, is an oracle suspect rather than a false. Untested, program 2 lands on its successor's
# page either way, as a false or as a suspect whose candidate is the successor: the hold keeps both out.
bare_two = [m for m in bare["false_matches"] + bare.get("oracle_suspect_matches", []) if m["control_number"] == "2"]
check(bool(bare_two) and all("math-ast" in (m.get("page") or m.get("found_page") or "") for m in bare_two),
      "2 untested hold: the program with no page of its own lands on its successor's page (%s)" % bare)
check(held["false"] == 0 and held["false_off_own"] == 0 and held.get("held_out") == 1
      and not held.get("oracle_suspects")
      and held["tested"] == bare["tested"] + bare.get("oracle_suspects", 0) - 1,
      "2 held: the program is not tested, counted held_out, never a suspect, and nothing else moves (%s)" % held)
check("held_out" not in bare, "2 a self-test that holds nothing carries no held_out key")

# ── 3. Orange Coast 32235: held, never retargeted to the 46863 page ──────────────────────────────
occ = os.path.join(C.COLLEGE_DIR, "orange_coast")
gaps = {g["control_number"]: g for g in load("orange_coast", "named_gaps_s727.json")["programs"]}
g = gaps.get("32235") or {}
check(g.get("reason") == "successor_printed" and g.get("successor") == "46863" and "held_from_self_test" in g,
      "3 32235 is a successor_printed gap naming 46863, with why it is held (%s)" % g.get("reason"))
check("32235" in C.ncl_held_out(occ), "3 ncl_held_out holds 32235")
osrc = {s["control_number"]: s for s in load("orange_coast", "sources.json")}
check(C.page_stem((osrc["32235"].get("source") or {}).get("url")) != C.page_stem(OCC_AST)
      and "32235" not in C.site_pin_entries("Orange Coast College"),
      "3 32235 is neither filed on nor pinned to the Mathematics 2.0 page")
import _program_requirements_reconcile as R  # noqa: E402
added = (R.load_steps().get("Orange Coast College") or {}).get("added_programs") or {}
a = added.get("46863") or {}
check(a.get("title") == "Mathematics 2.0" and C.page_stem(a.get("url")) == C.page_stem(OCC_AST),
      "3 46863 Mathematics 2.0 is added to Orange Coast's harvest, its page the transfer-degree page (Sam, Nov 30)")
progs = C.with_added_programs([{"control_number": "32235", "title": "Mathematics", "award": "A.S. T Degree",
                                "closed_list": [{"code": "MATH A180"}]}], added)
p46 = [p for p in progs if p["control_number"] == "46863"]
check([p["control_number"] for p in progs] == ["32235", "46863"] and p46 and p46[0]["closed_list"] == []
      and p46[0]["shape"] == "adt",
      "3 college_programs() adds 46863 beside 32235, with no closed list, read as a transfer degree")
check(C.with_added_programs([{"control_number": "46863", "title": "Mathematics 2.0", "status": "Active"}],
                            added)[0].get("status") == "Active",
      "3 where the state's read lists 46863, its row wins and nothing is added")
check("32235" not in added and g.get("reason") == "successor_printed",
      "3 32235 stays a named gap, not retired and not added")

# ── 4. each filed capture's live falses, replayed on the new oracle ──────────────────────────────
for slug in ("chabot", "crafton_hills", "orange_coast"):
    d = os.path.join(C.COLLEGE_DIR, slug)
    src = {s["control_number"]: s for s in load(slug, "sources.json")}
    st = (load(slug, "capture.json").get("catalog_lookup") or {}).get("self_test") or {}
    hold = C.ncl_held_out(d)
    live = st.get("false_matches", [])[:st.get("false", 0)]
    left = [m["control_number"] for m in live if m["control_number"] not in hold
            and C.page_stem(m["page"]) != C.page_stem((src[m["control_number"]].get("source") or {}).get("url"))]
    # A capture filed after the retargets (Crafton Hills, Orange Coast: S758) reads false 0 itself, so none is left.
    check(not left and (live or st.get("false") == 0), "4 %s: the capture's %d live falses are each the program's own page or held (left %s)"
          % (slug, len(live), left))

print("%d checks, %d failures" % (checks[0], len(failures)))
for f in failures:
    print("FAIL:", f)
sys.exit(1 if failures else 0)
