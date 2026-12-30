#!/usr/bin/env python3
"""The Programs lightning round, item 1 (S765; kb/_item1_round.py): Sam's sort of the 719 page-not-found programs.

Bucket a: every row in exactly one action; a pin only where the page is the college's own section of a district
catalog, an HTML page (never a whole-catalog PDF) and no other program's filed source; the 85+ rows EXACT, the rest
UNCERTAIN with the sort's confidence as their bar and factor; the capture's pins include them beneath a person's. Bucket
b: letter D, the coci_only_not_in_catalog flag, a low bar, never a status. Bucket c: hunt rows in the seed shape,
owner and recheck on each, the short-listing colleges skipped and named. Each file matches its builder."""
from __future__ import annotations

import json
import os
import sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from hunt_recheck import recheck_ok  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "kb"))
import _item1_round as I  # noqa: E402
import _program_confidence_bar as B  # noqa: E402

FAILS = []


def check(ok, what):
    print(("PASS " if ok else "FAIL ") + what)
    if not ok:
        FAILS.append(what)


rows = I.read_csv()
check(len(rows) == 719, "the sort has 719 programs (%d)" % len(rows))
check(sorted({r["bucket"] for r in rows}) == ["a", "b", "c"], "every program sits in bucket a, b or c")

for k, path in I.OUTS.items():
    if os.path.exists(path):
        check(open(path, encoding="utf-8").read() == I._dump(I.BUILDERS[k](rows)),
              "%s matches its builder (python3 kb/_item1_round.py)" % os.path.relpath(path, ROOT))

# ── bucket a ──
if os.path.exists(I.OUT_A):
    a = json.load(open(I.OUT_A, encoding="utf-8"))
    P = a["programs"]
    check(len(P) == sum(r["bucket"] == "a" for r in rows) == 380, "bucket a holds the sort's 380")
    check(sum(e["verdict"] == "EXACT" for e in P) == 59 and all((e["confidence"] >= 85) == (e["verdict"] == "EXACT")
                                                              for e in P), "59 EXACT at 85 or more, the rest UNCERTAIN")
    check(all(e.get("bar") == e["confidence"] and e.get("flag") == "item1_candidate_uncertain"
              for e in P if e["verdict"] == "UNCERTAIN"), "each UNCERTAIN row carries its confidence and the flag")
    check(all(e["action"] in ("pin", "other_college_page", "pdf_page_candidate", "page_held", "weak_heading") for e in P)
          and all(("pin" in e) == (e["action"] == "pin") for e in P)
          and all(e.get("why_no_pin") for e in P if e["action"] != "pin"),
          "every row takes one action; each row with no pin says why")
    check(all(".pdf" not in e["url"].lower() for e in P if e["action"] == "pin"), "no pin names a PDF")
    check(all(I.other_college(e["college"], e["url"]) is None for e in P if e["action"] == "pin"),
          "no pin names another college's section of a district catalog")
    gw = [e for e in P if e["college"] == "Golden West College" and "/coastline/" in e["url"]]
    check(gw and all(e["action"] == "other_college_page" for e in gw),
          "Golden West's candidates on Coastline's pages take no pin (%d)" % len(gw))
    clash = []
    for e in P:
        if e["action"] == "pin":
            held = I.filed_sources(e["slug"]).get(I.page_key(e["url"]), set()) - {e["cn"]}
            if held:
                clash.append((e["slug"], e["cn"], sorted(held)))
    check(not clash, "no pin names a page another program's filed source holds: %r" % clash[:5])
    check(all(e["page_holder"] in I.filed_sources(e["slug"]).get(I.page_key(e["url"]), set())
              for e in P if e["action"] == "page_held"), "each page_held row names its page's holder")
    weak = {(e["slug"], e["cn"]) for e in P if e["action"] == "weak_heading"}
    check({("victor_valley", "38575"), ("college_of_marin", "03411"), ("college_of_marin", "12087"),
           ("santa_ana", "04264"), ("pasadena_city", "33410"), ("pasadena_city", "33411")} <= weak,
          "COBIx's six weak pins take no pin (%d weak_heading)" % len(weak))
    check(all(e["action"] != "pin" or e["confidence"] > I.WEAK_CONF
              or I.shares_title_word(e["title"], I.heading_of(e["evidence"]) or "") for e in P),
          "no pin at 60 or below has a heading that shares no distinctive title word")
    seeds = json.load(open(I.SEEDS, encoding="utf-8"))
    mine = {r["id"]: r for r in seeds["rows"] if r["id"].startswith(I.SEED_PREFIX)}
    held = {}
    for e in P:
        if e["action"] != "pin":
            held[e["action"]] = held.get(e["action"], 0) + 1
    # A row whose programs each have an answer leaves the list, and _row_edits keeps its count and why it is done (S880: the 21
    # programs whose page was found in another college's catalog section).
    rows = {r["kind"][len("programs_item1_"):]: r["frees"]["n"] for r in mine.values() if r["kind"] != "programs_item1_short_listing"}
    done = {e["id"][len(I.SEED_PREFIX):].replace("-", "_"): e["before"]["frees"]["n"] for e in seeds["_row_edits"]
            if e["kind"] == "close" and e["id"].startswith(I.SEED_PREFIX) and e["reason"]}
    check({**done, **rows} == held and not set(done) & set(rows) and done == {"other_college_page": 21},
          "one hunt row a held action, counting its programs, on the list or closed with its reason: %r" % held)
    check(all(r["owner"] and r["found_on"] == "2026-12-02" and recheck_ok(r, "2026-12-09") and r["reason"]
              and 2 <= len(r["examples"]) <= 3 for r in mine.values()),
          "each held-action row has a reason, 2-3 examples, found 2026-12-02, an owner and recheck 2026-12-09 or a later one with its note")
    check("duplicate control number" in mine[I.SEED_PREFIX + "page-held"]["reason"]
          and "24088" in mine[I.SEED_PREFIX + "page-held"]["examples"][0], "the page_held row names Mt. SAC 24088")
    check("only 3 have one" in mine[I.SEED_PREFIX + "pdf-page-candidate"]["reason"]
          and "other 26" in mine[I.SEED_PREFIX + "pdf-page-candidate"]["reason"],
          "the PDF row says 3 of 29 have pdf_pages entries and 26 wait")
    check(seeds["totals"]["rows"] == len(seeds["rows"]), "the seed file's totals are recounted")
    pins = I.a_pins()
    check(sum(len(v) for v in pins.values()) == a["pins"] == sum(e["action"] == "pin" for e in P),
          "a_pins returns every pinned row (%d)" % a["pins"])
    pr = a["paid_read"]
    check(pr["programs"] == a["pins"] and abs(pr["estimate_usd"] - round(0.0707 * a["pins"], 2)) < 0.005
          and pr["estimate_usd"] <= pr["cap_usd"], "the paid read names the pins alone, priced under the cap ($%s)"
          % pr["estimate_usd"])
    check(all(d["only"] for d in pr["dispatches"]) and sum(d["programs"] for d in pr["dispatches"]) == pr["programs"],
          "one dispatch a college names its programs")
    # The capture reads them beneath the blocked-120 round and a person's pin.
    import _program_requirements_college as C  # noqa: E402
    e0 = next(e for e in P if e["action"] == "pin")
    check(C.site_pin_entries(e0["college"]).get(e0["cn"], {}).get("round") == I.ROUND_ID,
          "site_pin_entries carries the round's pin (%s %s)" % (e0["college"], e0["cn"]))
    # The bar: UNCERTAIN adds the item1_candidate factor and the flag; EXACT adds nothing.
    u = next(e for e in P if e["verdict"] == "UNCERTAIN")
    chk = B.catalog_check_of(u["slug"], u["cn"])
    factors, flags = {}, []
    B.apply_catalog_check(factors, flags, chk)
    check(factors == {"item1_candidate": u["confidence"]} and [f["code"] for f in flags] == [B.ITEM1_UNCERTAIN]
          and B.FLAG_WORDS.get(B.ITEM1_UNCERTAIN), "an UNCERTAIN record's bar takes the sort's confidence and the flag")
    x = next(e for e in P if e["verdict"] == "EXACT")
    factors, flags = {}, []
    B.apply_catalog_check(factors, flags, B.catalog_check_of(x["slug"], x["cn"]))
    check(not factors and not flags, "an EXACT record's own scores set its bar")
    # The blocked-120 round reads beneath the newer rounds: its first close match that none of them has read again.
    again = {(e["slug"], str(e["cn"])) for f in B.CATALOG_READ_ROUNDS for e in json.load(open(f, encoding="utf-8"))["programs"]}
    left = next((e for e in json.load(open(B.CATALOG_CHECK_ROUND, encoding="utf-8"))["programs"]
                 if e["verdict"] == "CLOSE" and (e["slug"], str(e["cn"])) not in again), None)
    check(left is None or B.catalog_check_of(left["slug"], left["cn"])["verdict"] == "CLOSE",
          "the blocked-120 round still reads beside it (%s)" % (left and "%s %s" % (left["slug"], left["cn"])))

# ── bucket b ──
if os.path.exists(I.OUT_B):
    b = json.load(open(I.OUT_B, encoding="utf-8"))
    check(len(b["programs"]) == 134 and b["totals"]["n"] == 134, "bucket b holds the sort's 134")
    check(B.NOT_IN_CATALOG.get("D") == ("coci_only_not_in_catalog", 20), "letter D is coci_only_not_in_catalog, bar 20")
    check(I.B_WORDS.lower() in B.FLAG_WORDS["coci_only_not_in_catalog"].lower(), "the flag reads as Sam's label")
    nic = B.not_in_catalog_round()
    # Less the Calbright catalog round's two D programs (S793), filed apart from bucket b.
    calbright = {(e["slug"], e["cn"]) for e in json.load(open(B.CALBRIGHT_ROUND, encoding="utf-8"))["programs"]}
    d = {k for k, v in nic.items() if v["recommendation"] == "D"} - calbright
    # Less the programs the current catalog prints (S811, kb/reference/programs/set_aside_catalog_prints_s811.json):
    # they leave the set-aside, so the round's letter no longer reaches them.
    mine = {(e["slug"], e["cn"]) for e in b["programs"]} - B.catalog_prints()
    # Less the inventory-only round (S819), read first: its own letter stands for a program both name.
    inv = {(e["slug"], e["cn"]) for e in json.load(open(B.INVENTORY_ONLY_ROUND, encoding="utf-8"))["programs"]}
    # Less the rounds that read the catalogs (S880), read first: their own verdict stands for a program both name.
    s880 = {(e["slug"], e["cn"]) for path in B.CATALOG_READ_ROUNDS
            for e in json.load(open(path, encoding="utf-8"))["programs"]}
    d, mine = d - inv - s880, mine - inv - s880
    check(d == mine - {k for k, v in nic.items() if v["recommendation"] != "D"},
          "the census reads every bucket b program as letter D (%d), an earlier round's letter kept" % len(d))
    check(all(not nic[k].get("college_can_correct") for k in d), "D asks nothing of the college")

# ── bucket c ──
if os.path.exists(I.OUT_C):
    c = json.load(open(I.OUT_C, encoding="utf-8"))
    R = c["rows"]
    check(c["totals"]["programs"] + c["totals"]["skipped_short_listing"] == 205, "bucket c's 205 are all accounted")
    check({s["college"] for s in c["skipped"]} == I.C_SHORT, "the three short-listing colleges are skipped and named")
    check(all(x["owner"] and x["recheck_on"] == "2026-12-09" and x["area"] == "programs" and x["frees"]["n"] > 0
              and len(x["examples"]) >= 1 for x in R), "every hunt row has an owner, the recheck date and examples")
    sl = [r for r in json.load(open(I.SEEDS, encoding="utf-8"))["rows"] if r["id"] == I.SEED_PREFIX + "short-listing"]
    check(sl and sl[0]["frees"]["n"] == c["totals"]["skipped_short_listing"] and recheck_ok(sl[0], "2026-12-09"),
          "the three short-listing colleges have one hunt row")
    check({"Crafton Hills College", "West Valley College", "Merced College"} <= {x["college"] for x in R},
          "Crafton Hills, West Valley and Merced have rows")
    check(len({x["key"] for x in R}) == len(R), "hunt keys are distinct")
    check(all(len(x["examples"]) >= min(2, x["frees"]["n"]) and (len(x["examples"]) >= 2 or x.get("examples_note"))
              for x in R), "each row names 2 or 3 examples, or says why it has fewer (COBIx on #4089)")
    crafton = next(x for x in R if x["college"] == "Crafton Hills College")
    check([e.split()[0] for e in crafton["examples"]] == ["04823", "04829", "04840"],
          "Crafton Hills names Biology, Computer Information Systems and Speech, never 30347 (COBIx on #4089)")
    import _collect_hunts as H  # noqa: E402
    seeds = {x["key"] for x in H.seed_rows(ROOT)}
    check({x["key"] for x in R} <= seeds, "kb/_collect_hunts.py reads the item 1 rows")
    built = H.build(ROOT)["rows"]
    blocked = {x["college"] for x in built if x["kind"] == "programs_blocked_site"}
    both = blocked & {x["college"] for x in built if x["kind"] == "programs_item1_page_not_found"}
    check(not both, "a college's programs are counted once: an item 1 row folds into its blocked-host row (%r)" % both)
    cr = [x for x in built if x["college"] == "Crafton Hills College" and x["kind"].startswith("programs_")]
    check(cr and all([e.split()[0] for e in x["examples"]] == ["04823", "04829", "04840"] for x in cr),
          "Crafton Hills' program row shows 04823, 04829 and 04840")

print("%d failed" % len(FAILS) if FAILS else "all passed")
sys.exit(1 if FAILS else 0)
