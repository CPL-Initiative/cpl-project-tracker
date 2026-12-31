#!/usr/bin/env python3
"""S755: COBIx's live check of the 120 blocked-catalog programs, filed under Sam's calls of 2026-11-28.

    python3 tests/catalog_check_round_test.py

WHY. Sam (2026-11-28, about 4:50 PM PT; order 2026-11-29: "The 59 EXACT and 26 CLOSE pins from the blocked-120 catalog
check come first"): EXACT files with a high bar; CLOSE files with a low bar and the flag "close match, verify", the
catalog's title beside ours, the four COBIx named weakest lowest; the seven IGETC and CSU-GE certificates are retired
for Cal-GETC, never renamed, their old title scored 0; NOT LISTED is treated as the 385 not-in-catalog round (kept
Active, low bar, flagged). kb/_catalog_check_round.py builds the round's file from COBIx's TSV; the capture reads its
pins (site_pin_entries, site_pinned, cd_site_pins), and the bar reads its checks (kb/_program_confidence_bar.py).

THE FAILURE MODES GUARDED.
  1. The round's file drifts from the TSV, or its counts from COBIx's (59 EXACT, 26 CLOSE, 7 retired, 28 NOT LISTED).
  2. A pin on a row the harvest already read from that page (a blind reread), on a retired certificate (a rename), on
     a NOT LISTED row, or on a GE pattern with no course list.
  3. A pin whose heading cannot bind it (it would read no page), or that binds another pinned row's page at the same
     college (the S652 self-recall rule for a new matcher): each pin is tested on every pinned heading at its college.
  4. printed_title loosens a person's hand pin: only the round's pins may name it.
  5. The Coursedog road binds a pin on the program's Requisites tab, never another program's.
  6. The bars: EXACT adds no factor; CLOSE is low and flagged with both titles, the weakest four lower in COBIx's
     order; RETIRED scores 0 and is flagged, never refused (HARD_RULES unchanged); NOT LISTED takes the 385 round's B.
  7. The census: a NOT LISTED row stays in the gap flagged B, and a retired GE-pattern certificate is collected at 0.
  8. A person's pin in the reconcile entry wins over the round's for the same program.
Pure stdlib, no network.
"""
import contextlib
import json
import os
import shutil
import sys
import tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "kb"))
import _catalog_check_round as CR  # noqa: E402
import _program_confidence_bar as B  # noqa: E402
import _program_requirements_college as C  # noqa: E402
import _harvest_gap_census as G  # noqa: E402

FAILS = []
N = [0]


def check(ok, what):
    N[0] += 1
    print(("ok   " if ok else "FAIL ") + what)
    if not ok:
        FAILS.append(what)


# ── 1. the file and its counts ──
rows = CR.read_tsv()
built = CR.build(rows)
with open(CR.OUT, encoding="utf-8") as fh:
    committed = json.load(fh)
check(committed == built, "the committed round file is the TSV's build (python3 kb/_catalog_check_round.py)")
verdicts = {}
for r in rows:
    verdicts[r["verdict"]] = verdicts.get(r["verdict"], 0) + 1
check(len(rows) == 120 and verdicts == {"EXACT": 59, "CLOSE": 33, "NOT LISTED": 28},
      "the TSV holds COBIx's 120: 59 EXACT, 33 CLOSE (26 and the 7 GE certificates), 28 NOT LISTED: %r" % verdicts)
check(built["totals"] == {"CLOSE": 25, "EXACT": 59, "NOT LISTED": 29, "RETIRED": 7},
      "the round files 59 EXACT, 25 CLOSE, 7 retired and 29 NOT LISTED (DVC 12143, Sam 2026-12-22): %r" % built["totals"])
check(len({(e["slug"], e["cn"]) for e in built["programs"]}) == 120
      and all(os.path.isdir(os.path.join(ROOT, "kb", "program_requirements_college", e["slug"]))
              for e in built["programs"]),
      "one entry per program, each at a harvested college's folder")
check({(e["slug"], e["cn"]) for e in built["programs"] if e["verdict"] == "RETIRED"} == CR.RETIRED
      and all(r["call"].startswith("retired_replaced_cal_getc") for r in rows
              if (CR.COLLEGES[r["college"]][1], r["cn"]) in CR.RETIRED),
      "the seven retired are the rows COBIx called retired_replaced_cal_getc")

# ── 2. which rows pin ──
P = [e for e in built["programs"] if e["action"] == "pin"]
by_action = built["actions"]
check(by_action == {"already_read": 9, "ge_pattern_collected": 2, "held_parent_page": 2, "listed_twice": 18,
                    "not_in_catalog": 29, "pin": 53, "retire": 7},
      "53 pins (49 EXACT, 4 CLOSE); 9 already read from their page, 18 on a page another program holds, 2 on a "
      "parent page (Taft, S758), 2 GE patterns, 7 retired, 29 not listed: %r"
      % by_action)
check(sum(1 for e in P if e["verdict"] == "EXACT") == 49 and sum(1 for e in P if e["verdict"] == "CLOSE") == 4,
      "the pins are EXACT and CLOSE rows alone")
# S758 (Sam's afternoon note, Part 5 item 3): a parent or department index is never pinned as the program's page.
held = {e["cn"]: e for e in built["programs"] if e["action"] == "held_parent_page"}
check(set(held) == {"46197", "46319"} and all(e["slug"] == "taft" and "pin" not in e and "holder" not in e
                                               and e.get("child_candidate") for e in held.values()),
      "Taft 46197 and 46319 are held on their parent pages: no pin, no listed_twice holder, a child candidate named")
check("stale or renamed" in held["46197"].get("state_title_note", ""),
      "46197's stale or renamed state title is recorded")
# Part 5 item 2: the shape and the note the reads carry.
by_cn = {(e["slug"], e["cn"]): e for e in built["programs"]}
check(by_cn[("mission", "18067")].get("shape") == "ge_pointer" and by_cn[("mission", "18067")]["action"] == "pin",
      "Mission 18067 is pinned with the GE-pointer shape")
check(by_cn[("hartnell", "19518")]["pin"].get("note", "").startswith("list unverified"),
      "Hartnell 19518's pin carries the list-unverified note")
READY = {"citrus": {"11234", "11240", "31430", "31431", "36543", "44410", "44462", "46167"},
         "diablo_valley": {"12144", "18918", "31151", "39371", "39430", "43757", "46431"},
         "los_medanos": {"36611", "36616", "38619", "39636", "39637", "42909", "45774"}, "mission": {"06325"}}
ready = [by_cn[(s_, c)] for s_, cs in READY.items() for c in cs]
check(len(ready) == 23 and all(e["action"] == "pin" for e in ready)
      and sum(e["verdict"] == "EXACT" for e in ready) == 20 and sum(e["verdict"] == "CLOSE" for e in ready) == 3,
      "the note's ready pins are pinned, less DVC 12143 (Sam, 2026-12-22): 20 EXACT, 3 CLOSE")
check(by_cn[("diablo_valley", "39430")]["pin"].get("printed_title") == "Photography",
      "DVC 39430 binds on the heading as printed (Photography), the state's typo kept on the record")
check(all(e["url"] and e["url"].startswith(("http://", "https://")) for e in P)
      and all(e["pin"]["round"] == CR.ROUND_ID and e["pin"]["url"] == e["url"] for e in P),
      "each pin names its row's catalog address and the round")
check(all(e["url"].startswith("http://catalog.elcamino.edu/") for e in P if e["slug"] == "el_camino"),
      "El Camino's pins are http (its https certificate is invalid; catoid 13 is 2026-27)")
for slug in ("san_joaquin_delta", "el_camino"):
    cap = json.load(open(os.path.join(ROOT, "kb", "program_requirements_college", slug, "capture.json")))
    base, cat = (cap.get("acalog") or {}).get("base"), (cap.get("acalog") or {}).get("catoid")
    mine = [e for e in P if e["slug"] == slug]
    check(mine and all(C.ac_pin_in_catalog(e["url"], cat, base) for e in mine),
          "%s: every pin is a program page of the catalog its capture reads (catoid %s)" % (slug, cat))
for e in built["programs"]:
    if e["action"] != "already_read":
        continue
    src = {s["control_number"]: s for s in json.load(open(os.path.join(ROOT, "kb", "program_requirements_college",
                                                                         e["slug"], "sources.json")))}
    s = src.get(e["cn"]) or {}
    u = ((s.get("source") or {}) if isinstance(s.get("source"), dict) else {}).get("url") or ""
    check(u and (e["slug"] == "taft" or u.split("&print")[0].rstrip("/").startswith(e["url"].rstrip("/"))),
          "%s %s is already read from a page (%s): no pin, no blind reread" % (e["slug"], e["cn"], u[:70]))

# ── 2b. a pin never names a page another program at the college holds (the second reader of 1b2a0221) ──
def held_pages(slug):
    out = {}
    for s_ in json.load(open(os.path.join(ROOT, "kb", "program_requirements_college", slug, "sources.json"))):
        u = ((s_.get("source") or {}) if isinstance(s_.get("source"), dict) else {}).get("url")
        if u:
            out.setdefault(C._page_key(u.split("&print")[0]), set()).add(str(s_.get("control_number")))
    return out


HELDP = {slug: held_pages(slug) for slug in {e["slug"] for e in built["programs"]}}


def holders(e):
    """The programs whose filed source is the row's page: the same address (an Acalog page without its &print), or a
    Coursedog program's Requisites tab under it."""
    k = C._page_key(e["url"].split("&print")[0])
    tab = "/programs/" in k and "coursedog" in k or k.startswith(("https://catalog.mccd.edu/", "https://catalog.glendale.edu/"))
    return set().union(*[v for u, v in HELDP[e["slug"]].items() if u == k or (tab and u.startswith(k + "/"))]
                       or [set()])
import _program_requirements_reconcile as R  # noqa: E402


def repointed(e):
    """The holders a person's site_pages pin in the college's reconcile entry moves to another page (Citrus 11242,
    Sam 2026-11-29): the next capture reads them there, so the row's page is theirs no longer."""
    entry = (R.load_steps().get(e["college"]) or {}).get("site_pages") or {}
    k = C._page_key(e["url"].split("&print")[0])
    return {cn for cn, pin in entry.items() if C._page_key((pin.get("url") or "").split("&print")[0]) != k}


clash = []
for e in P:
    who = holders(e) - repointed(e)
    if who - {e["cn"]}:
        clash.append((e["slug"], e["cn"], sorted(who)))
check(not clash, "no round pin names a page another program's filed source holds at its college: %r" % clash)
d = by_cn[("diablo_valley", "12143")]
check(d["action"] == "not_in_catalog" and "pin" not in d and d["url"] is None and d["verdict_as_read"] == "CLOSE",
      "DVC 12143 (36 units) takes no pin on 15839 Animation's 21-unit page: two certificates (Sam, 2026-12-22)")
twice = {(e["slug"], e["cn"]): e for e in built["programs"] if e["action"] == "listed_twice"}
named = {k: e["holder"] for k, e in twice.items()}
check(named == CR.HELD and all(
    e["holder"] in holders(e) for e in twice.values()),
      "the 18 on a held page are filed listed_twice, each naming the program whose filed source the page is: %r"
      % sorted(named.items()))
check(all("pin" not in e for e in twice.values()), "none of the 18 is pinned")

# ── 3. the heading test, and its self-recall on the pinned headings ──
def page(e, heading=None):
    h = heading or e["catalog_heading"]
    return {"url": e["url"], "h1": h, "title": "", "body": h}


def binds(e, pg):
    pin = e["pin"]
    prog = {"control_number": e["cn"], "title": e["our_title"], "award": e["our_award"]}
    if C.site_heading_names(pg, prog)[0]:
        return True
    if not C.pin_printed(pin):
        return False
    return C.site_heading_names(pg, dict(prog, title=pin["printed_title"],
                                         award=pin.get("printed_award", prog["award"]) or None))[0]


unbound = [e["cn"] for e in P if not binds(e, page(e))]
check(not unbound, "every pin binds on the heading COBIx read on its page: unbound %r" % unbound)
wrong = [(e["cn"], o["cn"]) for e in P for o in P if o is not e and o["slug"] == e["slug"] and binds(e, page(o))]
pairs = sum(1 for e in P for o in P if o is not e and o["slug"] == e["slug"])
check(not wrong, "no pin binds another pinned program's heading at its college: %d wrong of %d pairs %r"
      % (len(wrong), pairs, wrong))
check(all(e.get("printed_title") for e in P if e["verdict"] == "CLOSE" and not binds(dict(e, pin={}), page(e))),
      "a CLOSE pin whose heading misses our title names the catalog's own (printed_title)")

# ── 4. printed_title is the round's alone ──
# 12143 as COBIx read it, before Sam ruled it a different certificate: the fixture for a CLOSE pin.
reruled, CR.RERULED = CR.RERULED, {}
fit = next(e for e in CR.build()["programs"] if e["cn"] == "12143")
CR.RERULED = reruled
hand = dict(fit["pin"])
hand.pop("round")
check(fit["pin"].get("printed_title") == "Animation" and C.pin_printed(fit["pin"]) and not C.pin_printed(hand),
      "only a pin naming the round reads its printed_title")
CODES = ["ARTDM 120", "ARTDM 121", "ARTDM 130"]
body = "Certificate of Achievement in Animation\nRequired Courses\n" + "".join(
    "%s Course %d 3\n" % (c, k) for k, c in enumerate(CODES)) + "Total 9\n"
got = {"url": fit["url"], "final_url": fit["url"], "title": "", "h1": fit["catalog_heading"], "body": body,
       "content": body, "links": []}
pg = {"url": fit["url"], "title": "", "h1": fit["catalog_heading"], "body": body, "content": body, "got": got,
      "codes": C.page_net(got)}
prog = {"control_number": "12143", "title": fit["our_title"], "award": fit["our_award"], "shape": "certificate",
        "status": "Active", "closed_list": [{"code": c} for c in CODES], "load_id": "1"}
bound = C.site_pinned([prog], [pg], {"12143": fit["pin"]})
check("best" in bound.get("12143", {}) and bound["12143"]["best"].get("pinned") is True,
      "the round's CLOSE pin binds 12143 on the Animation page it names: %r"
      % {k: v for k, v in bound.get("12143", {}).items() if k != "best"})
refused = C.site_pinned([prog], [pg], {"12143": hand})
check("why" in refused.get("12143", {}) and "heading" in refused["12143"]["why"],
      "the same pin without the round is refused on its heading, as every hand pin is")
given, account = C.with_site_pins({}, bound, {"12143": fit["pin"]})
check(account["12143"]["bound"] is True and given["12143"]["best"]["url"] == fit["url"],
      "the capture's site_pins account names the bound page")
# A refused round pin files the page it names with low_page_coverage (Sam: "file, low bar"), never not_found; a hand
# pin refused on the same page reads no page, as before.
bare = dict(pg, h1="Program Requirements", body=body.replace("Certificate of Achievement in Animation\n", ""))
bare["got"] = dict(got, h1="Program Requirements", body=bare["body"], content=bare["body"])
REG = {"catalog_url": "https://dvc.elumenapp.com/", "catalog_year": "2026-2027"}
low = C.round_pin_low_source("Diablo Valley College", prog, REG, fit["pin"], [bare], set())
check("why" in C.site_pinned([prog], [bare], {"12143": fit["pin"]}).get("12143", {})
      and low and low.get("low_coverage") is True and low["source"]["url"] == fit["url"]
      and low.get("method") != "not_found",
      "a refused round pin is filed from its page with low_coverage: %r" % {k: (low or {}).get(k) for k in
                                                                           ("method", "low_coverage")})
check(C.round_pin_low_source("Diablo Valley College", prog, REG, hand, [bare], set()) is None
      and C.round_pin_low_source("Diablo Valley College", prog, REG, fit["pin"], [bare], {fit["url"]}) is None
      and C.round_pin_low_source("Diablo Valley College", prog, REG, fit["pin"], [], set()) is None,
      "never for a hand pin, a page another program was given, or a page not read")
bsrc = B.assess({"control_number": "12143", "record": {"blocks": [], "program": {}},
                 "score": {"coverage": {"pass": False, "placed": 1, "listed": 3}, "invented": {"pass": True},
                           "arithmetic": {"pass": True, "status": "equal"}}}, low, college="diablo_valley")
check("low_page_coverage" in [f["code"] for f in bsrc[B.FLAGS]] and bsrc["refused"] is None,
      "its record's bar carries low_page_coverage and the close-match flag: %r" % [f["code"] for f in bsrc[B.FLAGS]])
src7 = open(os.path.join(ROOT, "kb", "_program_requirements_college.py"), encoding="utf-8").read()
check("low := round_pin_low_source(" in src7, "the capture files a refused round pin through round_pin_low_source")

# ── 5. the Coursedog road ──
hart = {"12331": {"pin": {"url": "https://hartnell.catalog.prod.coursedog.com/programs/AS.AGRI", "round": CR.ROUND_ID}},
        "19518": next(e for e in P if e["cn"] == "19518"),
        "18353": {"url": "https://hartnell.catalog.prod.coursedog.com/programs/AAT.PSY",
                  "pin": {"url": "https://hartnell.catalog.prod.coursedog.com/programs/AAT.PSY", "round": CR.ROUND_ID}}}
tabs = [{"url": "https://hartnell.catalog.prod.coursedog.com/programs/AS.AGRI/requirements-ipyf8", "code": "AS.AGRI"},
        {"url": "https://hartnell.catalog.prod.coursedog.com/programs/AA.SPA/requirements-ipyf8", "code": "AA.SPA"},
        {"url": "https://hartnell.catalog.prod.coursedog.com/programs/AS.AGRI2/requirements-ipyf8", "code": "AS.AGRI2"}]
cd = C.cd_site_pins({cn: e["pin"] for cn, e in hart.items()}, tabs)
check(cd["12331"]["url"] == tabs[0]["url"] and cd["19518"]["url"] == tabs[1]["url"]
      and cd["18353"]["url"] == hart["18353"]["pin"]["url"],
      "a Coursedog pin takes its own program's Requisites tab; a program no tab was read for keeps its address "
      "(refused as not read)")
src = open(os.path.join(ROOT, "kb", "_program_requirements_college.py"), encoding="utf-8").read()
check("site_pins = cd_site_pins(site_pin_entries(college), pages)" in src,
      "the capture's Coursedog road reads the college's pins")

# ── 6. the bars ──
SCORE = {"coverage": {"pass": True, "placed": 3, "listed": 3}, "invented": {"pass": True},
         "arithmetic": {"pass": True, "status": "equal"}}


def rec(cn):
    return {"control_number": cn, "record": {"blocks": [], "program": {}}, "score": SCORE}


def key(e):
    return e["slug"], str(e["cn"])


# Two rows of this round: a close match on a page another program holds, and a program not listed. A round that read the catalogs
# (S880) stands over this one for the programs it read, and the newer rounds have read every one of both kinds again. So the
# bars and the census below take this round's verdicts and its letters as filed (as_filed, NIC).
ROWS = [e for f in B.MISSING_RECORDS_ROUNDS for e in json.load(open(f, encoding="utf-8"))["programs"]]
NEWER = {key(e) for f in B.CATALOG_READ_ROUNDS for e in json.load(open(f, encoding="utf-8"))["programs"]}
HELD = next(e for e in built["programs"] if e["verdict"] == "CLOSE" and e["action"] == "listed_twice")
GONE = next(e for e in built["programs"] if e["verdict"] == "NOT LISTED")


@contextlib.contextmanager
def as_filed():
    """In this block the bars and the census read this round's verdicts with no newer round over them."""
    live, filed = B.catalog_checks, B.catalog_checks(missing=())
    B.catalog_checks = lambda: filed
    try:
        yield filed
    finally:
        B.catalog_checks = live


again = [e for e in built["programs"] if e["verdict"] == "NOT LISTED" or e["action"] == "listed_twice"]
check(len(again) == 47 and {key(e) for e in again} <= NEWER and key(HELD) not in B.catalog_checks(),
      "a newer round has read each of the %d not listed or on another program's page again, and stands over this one" % len(again))
base = B.assess(rec(HELD["cn"]), {"control_number": HELD["cn"]})
with as_filed():
    close = B.assess(rec(HELD["cn"]), {"control_number": HELD["cn"]}, college=HELD["slug"])
exact = B.assess(rec("05584"), {"control_number": "05584"}, college="san_joaquin_delta")
ret = B.assess(rec("32882"), {"control_number": "32882"}, college="los_medanos")
check(exact[B.BAR] == B.assess(rec("05584"), {"control_number": "05584"})[B.BAR] and exact[B.FLAGS] == [],
      "EXACT adds no factor and no flag: the record's own scores set its high bar")
words = [f["words"] for f in close[B.FLAGS] if f["code"] == B.CLOSE_MATCH]
check(close[B.BAR]["factors"].get("catalog_check") == HELD["bar"] <= CR.CLOSE_BAR
      and close[B.BAR]["value"] == min(HELD["bar"], base[B.BAR]["value"])
      and words and repr(HELD.get("catalog_heading") or HELD["catalog_title"]) in words[0] and repr(HELD["our_title"]) in words[0] and close["refused"] is None,
      "CLOSE: a low catalog_check factor and the close-match flag, the catalog's title beside ours: %r" % words)
w = [CR.WEAKEST[k] for k in (("west_valley", "40773"), ("taft", "46319"), ("hartnell", "30621"),
                              ("diablo_valley", "21147"))]
others = {e["bar"] for e in built["programs"] if e["verdict"] == "CLOSE" and (e["slug"], e["cn"]) not in CR.WEAKEST}
check(w == sorted(w) and max(w) < CR.CLOSE_BAR and others == {CR.CLOSE_BAR} and CR.CLOSE_BAR <= 40,
      "the four COBIx named weakest score lowest, in his order, under every other CLOSE bar: %r" % w)
check(ret[B.BAR]["value"] == 0 and [f["code"] for f in ret[B.FLAGS]][-1:] == [B.RETIRED_CAL_GETC]
      and ret["refused"] is None and "retired" not in " ".join(B.HARD_RULES),
      "RETIRED: the old title scores 0 and is flagged, never refused; HARD_RULES is unchanged")
check(B.retired_record({"verdict": "RETIRED"})[B.BAR]["value"] == 0, "a retired certificate with no record is 0")
# The two 11-28 rounds as filed (item 1 adds D). prints=None: a program the current catalog prints stays in its round's
# file and leaves the letters by CATALOG_PRINTS. Which programs those are is read from the missing-records rounds below.
NIC = B.not_in_catalog_round((B.NOT_IN_CATALOG_ROUND, B.CATALOG_CHECK_ROUND), prints=None)
letters = {}
for v in NIC.values():
    letters[v["recommendation"]] = letters.get(v["recommendation"], 0) + 1
nl = [(e["slug"], e["cn"]) for e in built["programs"] if e["verdict"] == "NOT LISTED"]
check(letters == {"A": 27, "B": 78, "C": 309} and all(NIC[k]["recommendation"] == "B" for k in nl),
      "the rounds hold the 385 (27 A, 49 B, 309 C) and the 29 NOT LISTED as B: %r" % letters)
f = B.not_in_catalog_fields(NIC[nl[0]])
check(f == {"not_in_catalog": "B", "bar": 25, "flags": ["not_in_current_catalog"]},
      "a NOT LISTED row carries the B flag and bar 25, never a status: %r" % f)
r385 = B.not_in_catalog_round(B.NOT_IN_CATALOG_ROUND, prints=None)
check(len(r385) == 385 and not (set(r385) & set(nl)), "the 385 round reads alone, and shares no program with the 28")


def printed_by_a_round(found):
    """The programs these rows of the missing-records rounds say the current catalog prints under their own title (EXACT),
    each with a record on file from the batch its row names. A close match is not one: it keeps letter R until a person
    verifies it."""
    out = set()
    for e in found:
        batch = (e.get("record") or {}).get("batch")
        if e["verdict"] == "EXACT" and batch:
            with open(os.path.join(ROOT, e["record"]["file"]), encoding="utf-8") as fh:
                if (json.load(fh).get("hand_filed") or {}).get("batch") == batch:
                    out.add(key(e))
    return out


def unlettered(prints=B.CATALOG_PRINTS):
    """The programs of the 385 that lose their letter to a list of printed programs."""
    return set(r385) - set(B.not_in_catalog_round(B.NOT_IN_CATALOG_ROUND, prints=prints))


left, found = unlettered(), printed_by_a_round(ROWS) & set(r385)
check(left and left == set(r385) & B.catalog_prints() == found,
      "a program of the 385 the current catalog prints takes no letter, and a missing-records round filed each one's record: "
      "%d of them, and on one side alone %r" % (len(left), sorted(left ^ found)))
# The same comparison goes red on a list, or on a round's row, that says something else.
prints = json.load(open(B.CATALOG_PRINTS, encoding="utf-8"))["programs"]
more = {"no round has read": min(set(r385) - NEWER),
        "a round looked for and did not find": min(key(e) for e in ROWS if key(e) in r385 and e["verdict"] == "NOT LISTED"),
        "a round filed as a close match": min(key(e) for e in ROWS if key(e) in r385 and e["verdict"] == "CLOSE")}
lists = {"a program that %s" % why: prints + [{"slug": k[0], "cn": k[1]}] for why, k in more.items()}
lists["no line for a program a round filed"] = [p for p in prints if key(p) != min(found)]
seen = []
with tempfile.TemporaryDirectory() as folder:
    for what, programs in lists.items():
        path = os.path.join(folder, "prints.json")
        with open(path, "w", encoding="utf-8") as fh:
            json.dump({"programs": programs}, fh)
        if unlettered(path) != found:
            seen.append(what)
check(seen == list(lists), "red on a list with %s" % ", with ".join(lists))
other = [dict(e, record=dict(e["record"], batch="another_batch")) if key(e) == min(found) else e for e in ROWS]
check(printed_by_a_round(other) & set(r385) == found - {min(found)}, "red on a row whose record on file is another batch's")


# ── 7. the census ──
with as_filed() as filed:
    lt = B.listed_twice_record(filed[key(HELD)])
check(lt[B.BAR]["value"] == HELD["bar"] and [f["code"] for f in lt[B.FLAGS]] == ["listed_twice", B.CLOSE_MATCH]
      and HELD["holder"] in lt[B.FLAGS][0]["words"] and lt["refused"] is None,
      "a held-page program is collected listed_twice at its CLOSE bar, the holder named: %r" % lt[B.FLAGS][0]["words"])
def write(base, slug, college, sources):
    d = os.path.join(base, slug)
    os.makedirs(os.path.join(d, "records"))
    json.dump({"college": college, "cost_per_program": 0.1}, open(os.path.join(d, "summary.json"), "w"))
    json.dump({"college": college, "catalog_url": "https://catalog.%s.edu/" % slug},
              open(os.path.join(d, "capture.json"), "w"))
    json.dump(sources, open(os.path.join(d, "sources.json"), "w"))


tmp = tempfile.mkdtemp()
try:
    folders, universe = {}, []
    for e, method in ((by_cn[("los_medanos", "32882")], "no_closed_list"), (GONE, "not_found"), (HELD, "page_claimed")):
        folders.setdefault((e["slug"], e["college"]), []).append(
            {"control_number": e["cn"], "title": e["our_title"], "method": method, "source": None})
        universe.append({"college": e["college"], "control_number": e["cn"], "title": e["our_title"]})
    for (slug, college), sources in folders.items():
        write(tmp, slug, college, sources)
    with as_filed():
        r = G.census(universe, G.read_committed(tmp), None, {}, None, parked={}, not_in_catalog=NIC)
        r0 = G.census(universe, G.read_committed(tmp), None, {}, None, parked={}, not_in_catalog={})
    gap = {g["control_number"]: g for g in r["programs"]}
    mem = {m["control_number"]: m for m in r["collected_with_gaps"]["members"]}
    gone = gap.get(GONE["cn"]) or {}
    check(gone.get("flags") == ["not_in_current_catalog"] and gone["bar"] == 25
          and gone["not_in_catalog"] == "B" and r["not_in_catalog_round"]["in_gap"] == {"B": 1},
          "a NOT LISTED program stays in the gap and the universe, flagged B with bar 25")
    check("32882" in mem and mem["32882"]["bar"] == 0 and B.RETIRED_CAL_GETC in mem["32882"]["flags"]
          and r["catalog_check"]["retired_collected"] == 1,
          "a retired IGETC certificate is collected at 0 with its flag, never renamed: %r" % mem.get("32882"))
    kept = mem.get(HELD["cn"]) or {}
    check(kept and HELD["cn"] not in gap and kept["bar"] == HELD["bar"] and "listed_twice" in kept["flags"],
          "the census keeps a held-page program, collected listed_twice, never dropped: %r" % kept)
    check([{k: v for k, v in g.items() if k not in ("not_in_catalog", "bar", "flags")} for g in r["programs"]]
          == r0["programs"], "the round changes nothing on a gap row beyond its flag, bar and letter")
finally:
    shutil.rmtree(tmp)

# ── 8. a person's pin wins ──
real = C.site_pin_entries("El Camino College")
import _program_requirements_reconcile as R  # noqa: E402
entry = (R.load_steps().get("El Camino College") or {}).get("site_pages") or {}
check(all(real[cn] == pin for cn, pin in entry.items())
      and all(real[cn]["round"] == CR.ROUND_ID for cn in real if cn not in entry)
      and {e["cn"] for e in P if e["slug"] == "el_camino"} <= set(real),
      "site_pin_entries keeps the entry's pins and adds the round's where the entry names none")

# The missing-records rounds (S880) and the records read from another program's page (S881): their own tests, run here so
# the step that names this test runs them all. Each is a process of its own and writes nothing in the repo, so they run
# four at once (S881: one after another they took six minutes of every pull request). Each one's lines print whole.
import concurrent.futures  # noqa: E402
import subprocess  # noqa: E402
BESIDE = ("catalog_check_round_s880_test.py",
          "missing_records_s880f_test.py", "missing_records_s880g_test.py", "missing_records_s880h_test.py",
          "missing_records_s880i_test.py", "missing_records_s880j_test.py", "missing_records_s880k_test.py",
          "missing_records_s880l_test.py", "missing_records_s880m_test.py", "missing_records_s880p_test.py",
          "missing_records_s880q_test.py", "missing_records_s880r_test.py", "missing_records_s880s_test.py",
          "missing_records_s880t_test.py", "missing_records_s880u_test.py", "missing_records_s880v_test.py",
          "missing_records_s880w_test.py", "missing_records_s880x_test.py", "missing_records_s880y_test.py",
          "missing_records_s880z_test.py", "program_records_no_course_test.py", "program_records_namesake_test.py")


def beside(words):
    return subprocess.run([sys.executable, os.path.join(os.path.dirname(os.path.abspath(__file__)), words)],
                          stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)


with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
    for words, ran in zip(BESIDE, pool.map(beside, BESIDE)):
        print("\n── tests/%s\n%s" % (words, ran.stdout), flush=True)
        check(ran.returncode == 0, "tests/%s passes" % words)

print("\n%d checks, %d failed" % (N[0], len(FAILS)))
sys.exit(1 if FAILS else 0)
