#!/usr/bin/env python3
"""S755: a page a catalog-check round's pin bound is sent to the extraction on the pin (Sam, 2026-11-29,
r-delta-unlock-sendable-joins-sam-2026-11-29).

    python3 tests/round_pin_sendable_s755_test.py

WHY. San Joaquin Delta's pin capture bound the right page for its five local degrees (05584 Accounting AS, 19694
Real Estate AS, 19742 Psychology AA, 19752 Spanish Language AA, 32820 Psychiatric Technology AS), and sendable()
then dropped all five from read 46297780396: each page names under half of the state's listed courses, and the
fallback, title_award_match, asks for the label's award 1, which an Acalog heading's closing "AS" never earns
(label_score reads no "AS" there; heading_award_tail runs on eLumen alone). Sam's call: the pin already chose the
page, so a bound round pin with page text is sendable, and below 0.50 coverage its bar flags low_page_coverage. The
fix is sendable on the pin. No heading rule changes: heading_award_tail stays off Acalog (it took El Camino 19861's
page, h1 "Marketing, AS", S727).

THE FAILURE MODES GUARDED.
  1. A bound round pin's page below MIN_COVERAGE is not sent (Delta's five), or is sent without the flag.
  2. A hand pin's page, or an unpinned page, below MIN_COVERAGE with no title-and-award label is sent (the change
     loosens a person's pin or the near-miss rule).
  3. A round pin's source with no text is sent.
  4. The capture does not stamp the round on the source it files from a round pin (bound, or refused and filed low
     by round_pin_low_source), so the extraction cannot tell it from a hand pin.
  5. heading_award_tail is turned on for Acalog.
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
import _program_requirements_extract as X  # noqa: E402

FAILS = []
N = [0]


def check(ok, what):
    N[0] += 1
    print(("ok   " if ok else "FAIL ") + what)
    if not ok:
        FAILS.append(what)


BASE = "https://catalog.deltacollege.edu/preview_program.php?catoid=14&poid=%s&print"
REG = {"catalog_url": "https://catalog.deltacollege.edu/", "catalog_year": "2026-2027", "catalog_platform": "acalog"}


def page(url, h1, lines):
    body = h1 + "\n" + "\n".join(lines)
    got = {"url": url, "final_url": url, "title": "", "h1": h1, "body": body, "content": body, "links": []}
    return {"url": url, "title": "", "h1": h1, "body": body, "content": body, "got": got, "codes": C.page_net(got)}


def program(cn, title, award, codes, shape="degree"):
    return {"control_number": cn, "title": title, "award": award, "shape": shape, "status": "Active",
            "closed_list": [{"code": c} for c in codes], "load_id": "1"}


def round_pin(cn, url):
    pin = {"url": url.replace("&print", ""), "evidence": "test", "catalog_check": "exact", "round": CR.ROUND_ID}
    return C.ac_site_pins({cn: pin}, "https://catalog.deltacollege.edu", 14)[cn]


# ── 1. Delta's Accounting AS: the round pin binds, the label reads no award, coverage 0.3 ──
GE = ["General Education Requirements: Area 1A, Area 1B, Area 2, Area 3A, Area 4"]
AS_PAGE = page(BASE % "3253", "Accounting, AS", GE + ["Required Courses", "ACCT 1A - Financial 4",
                                                     "ACCT 1B - Managerial 4", "ACCT 11 - Payroll 3", "Total 11"])
AS = program("05584", "Accounting", "A.S. Degree", ["ACCT 1A", "ACCT 1B", "ACCT 11", "ACCT 30", "ACCT 31", "ACCT 32",
                                                     "BUS 70", "BUS 71", "BUS 72", "BUS 73"])
pin = {"05584": round_pin("05584", AS_PAGE["url"])}
got = C.site_pinned([AS], [AS_PAGE], pin)["05584"]
best = got.get("best") or {}
check(best.get("pinned") is True and best.get("round") == CR.ROUND_ID,
      "a bound round pin's candidate carries its round: %r" % {k: best.get(k) for k in ("pinned", "round")})
rec = C.source_record("San Joaquin Delta College", AS, REG, best, "sitemap_page")
# The capture's own stamping (kb/_program_requirements_college.py, after source_record for a pinned best).
rec["source"]["pinned"] = True
if best.get("round"):
    rec["source"]["round"] = best["round"]
code = open(os.path.join(ROOT, "kb", "_program_requirements_college.py"), encoding="utf-8").read()
check('rec["source"]["round"] = best["round"]' in code and 'rec["source"]["round"] = pin["round"]' in code,
      "the capture stamps the round on the source it files from a round pin, bound or filed low")
check((rec["source"].get("label") or {}).get("award") != 1 and rec["coverage"] < X.MIN_COVERAGE,
      "the case as Delta filed it: no award on the label, coverage under the bar (%.2f)" % rec["coverage"])
check(not B.title_award_match(rec), "title_award_match still refuses it: the label rule is unchanged")
check(X.round_pinned(rec) and X.sendable(rec), "a bound round pin's page with its text is sent on the pin")

# ── 2. a hand pin, and an unpinned page, read as before ──
hand = json.loads(json.dumps(rec))
del hand["source"]["round"]
check(not X.sendable(hand), "the same page under a hand pin (no round) is not sent below the bar")
loose = json.loads(json.dumps(hand))
del loose["source"]["pinned"]
check(not X.sendable(loose), "the same page unpinned is not sent below the bar")
hand_pin = {"05584": {"url": AS_PAGE["url"], "evidence": "a person's pin"}}
got_h = C.site_pinned([AS], [AS_PAGE], hand_pin)["05584"]
check("round" not in (got_h.get("best") or {}), "a hand pin's candidate carries no round: %r"
      % {k: v for k, v in got_h.items() if k != "best"})

# ── 3. no text, nothing sent ──
empty = dict(rec, text="")
check(not X.sendable(empty), "a round pin's source with no text is not sent")
check(not X.round_pinned({"source": {"round": CR.ROUND_ID}}), "a round with no page address is no round pin")

# ── 4. the bar: below half the flag, at or above it none ──
FILED = {"control_number": "05584", "record": {"blocks": [], "program": {}},
         "score": {"coverage": {"pass": False, "placed": 3, "listed": 10}, "invented": {"pass": True},
                   "arithmetic": {"pass": True, "status": "equal"}}}
codes = [f["code"] for f in B.assess(FILED, rec, college="san_joaquin_delta")[B.FLAGS]]
check("low_page_coverage" in codes, "the round pin's record below half its listed share flags low_page_coverage: %r"
      % codes)
check("low_page_coverage" not in [f["code"] for f in B.assess(FILED, hand, college="san_joaquin_delta")[B.FLAGS]],
      "a hand pin's record with no title-and-award label is flagged as before (no low_page_coverage)")
high = dict(rec, coverage=0.6)
check("low_page_coverage" not in [f["code"] for f in B.assess(FILED, high, college="san_joaquin_delta")[B.FLAGS]],
      "at or above half the share, a round pin's record carries no low flag")
zero = dict(rec, coverage=0.0)
check("low_page_coverage" in [f["code"] for f in B.assess(FILED, zero, college="san_joaquin_delta")[B.FLAGS]],
      "a round pin's page that prints none of the listed courses (Delta 32820) carries the flag too")

# ── 5. a refused round pin filed low (round_pin_low_source) carries its round and is sent ──
MISS = page(BASE % "3192", "Program Overview", ["Required Courses", "NURSPT 10 - Psychiatric Nursing 4",
                                                "NURSPT 11 - Psychiatric Nursing 4", "Total 8"])
PT = program("32820", "Psychiatric Technology", "A.S. Degree", ["NURSPT 50", "NURSPT 51", "NURSPT 52A"])
pt_pin = round_pin("32820", MISS["url"])
low = C.round_pin_low_source("San Joaquin Delta College", PT, REG, pt_pin, [MISS], set())
check(low is not None and low["source"].get("round") == CR.ROUND_ID and low.get("low_coverage") is True,
      "round_pin_low_source stamps the round on the page it files low: %r"
      % (None if low is None else {k: low["source"].get(k) for k in ("round", "label")}))
check(low is not None and X.sendable(low), "its page is sent on the pin, label award None")
check(C.round_pin_low_source("San Joaquin Delta College", PT, REG, {"url": MISS["url"], "evidence": "hand"},
                             [MISS], set()) is None, "a hand pin is never filed low there")

# ── 6. the Acalog heading rule is unchanged ──
check(AS_PAGE["h1"] == "Accounting, AS" and (best.get("label") or {}).get("award") != 1,
      "an Acalog heading's closing 'AS' still reads no award on the label (heading_award_tail stays off Acalog)")

# ── 7. Delta's five degrees as filed: dropped without the round, sent with it ──
with open(os.path.join(ROOT, "kb", "program_requirements_college", "san_joaquin_delta", "sources.json"),
          encoding="utf-8") as fh:
    filed = {x["control_number"]: x for x in json.load(fh)}
FIVE = ["05584", "19694", "19742", "19752", "32820"]
as_filed = {cn: X.sendable(dict(filed[cn], text="x")) for cn in FIVE}
stamped = {cn: X.sendable(dict(filed[cn], text="x", source=dict(filed[cn]["source"], round=CR.ROUND_ID)))
           for cn in FIVE if filed[cn]["source"].get("round") is None}
check(all(filed[cn]["source"].get("pinned") for cn in FIVE) and all(stamped.values()),
      "each of Delta's five degrees sits on its pinned page, and with its round stamped it is sent: %r" % stamped)
check(all(filed[cn]["source"].get("round") or not as_filed[cn] for cn in FIVE),
      "as read 46297780396 filed them (no round on the source) they were not sent: %r" % as_filed)

print("%d checks, %d failed" % (N[0], len(FAILS)))
sys.exit(1 if FAILS else 0)
