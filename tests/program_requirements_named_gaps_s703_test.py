#!/usr/bin/env python3
"""S703's named gaps for the census page-not-found levers (Ohlone, San Joaquin Delta, Mt. San Antonio, Santa Barbara
City, Orange Coast): kb/program_requirements_college/<slug>/no_record_s703.json; and S713's for City College of San
Francisco (no_record_s713.json).

    python3 tests/program_requirements_named_gaps_s703_test.py

Each file names its capture and page read; each program appears once, carries a reason the file defines, has no
record file, and is one the college's filed capture reads with no page (not_found or page_claimed). A program a
later read binds leaves its file, so this test fails until the file is updated. Pure stdlib.
"""
import json
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FAILS = []
N = [0]


def check(ok, what):
    N[0] += 1
    print(("ok   " if ok else "FAIL ") + what)
    if not ok:
        FAILS.append(what)


# S773n (2026-12-04): Mt. San Antonio 22161 and Orange Coast 18998 left their files when item 1's paid reads filed a
# record for each (27 to 26 at both). S880 (2026-12-28): Mt. San Antonio 36115, 43777 and 43999 left theirs when their
# records were filed (26 to 23). S880 (2026-12-29): 13 of Santa Barbara City's (26 to 13) and three of Orange Coast's (26
# to 23) left theirs the same way.
SLUGS = {"ohlone": 34, "san_joaquin_delta": 5, "mt_san_antonio": 23, "santa_barbara_city": 13, "orange_coast": 23,
         # S713: City College of San Francisco's lever 4, filed the same way (no_record_s713.json). S880: Cal-GETC 45768
         # left it when its record was filed (47 to 46).
         "city_of_san_francisco": (46, "no_record_s713.json")}
for slug, want in SLUGS.items():
    want, name = want if isinstance(want, tuple) else (want, "no_record_s703.json")
    folder = os.path.join(ROOT, "kb", "program_requirements_college", slug)
    gaps = json.load(open(os.path.join(folder, name)))
    cap = json.load(open(os.path.join(folder, "capture.json")))
    no_page = {n["control_number"] for n in cap.get("not_found") or []} | \
              {n["control_number"] for n in cap.get("page_claimed") or []} | \
              set(cap.get("refused_staged") or [])   # S758: a sources_from read stages a refused program here (stage_held)
    cns = [p["control_number"] for p in gaps["programs"]]
    check(len(cns) == len(set(cns)) == want, "%s: %d programs, once each" % (slug, want))
    check(gaps.get("capture") and (gaps.get("page_read") or gaps.get("page_reads")) and gaps.get("written"),
          "%s: the file names its capture, its page read and when it was written" % slug)
    check(all(p["reason"] in gaps["reasons"] for p in gaps["programs"]) and set(gaps["reasons"]) ==
          {p["reason"] for p in gaps["programs"]}, "%s: every reason is defined, and every defined one is used" % slug)
    check(not [cn for cn in cns if os.path.exists(os.path.join(folder, "records", cn + ".json"))],
          "%s: no gap program has a record file" % slug)
    check(not [cn for cn in cns if cn not in no_page],
          "%s: every gap program is one the filed capture reads with no page" % slug)
    held = [p for p in gaps["programs"] if p["reason"] == "page_held_by_another_program"]
    check(all(p.get("held_by") and p["held_by"] != p["control_number"] and p["held_by"] not in cns for p in held),
          "%s: each held page names its holder, another program and no gap" % slug)

# S713: City College of San Francisco's seven pinned programs are each held (held_s713.json) or, since S880, filed with a
# record of their own (the batch hand_filed_20261228_missing), on the page the reconcile entry pins; none of the 53 is
# two of held, a gap and filed.
_ccsf = os.path.join(ROOT, "kb", "program_requirements_college", "city_of_san_francisco")
_pins = (json.load(open(os.path.join(ROOT, "kb", "program_requirements_reconcile.json")))["colleges"]
         ["City College of San Francisco"].get("pdf_pages") or {})
_held = {h["control_number"]: h for h in json.load(open(os.path.join(_ccsf, "held_s713.json")))["held"]}
_gaps = {p["control_number"] for p in json.load(open(os.path.join(_ccsf, "no_record_s713.json")))["programs"]}
_batch = json.load(open(os.path.join(ROOT, "kb", "program_requirements_college", "hand_filed_20261228_missing.json")))
_filed = {r["control_number"] for r in _batch["colleges"]["city_of_san_francisco"]["records"]}
check(set(_pins) == set(_held) | _filed and not set(_held) & _gaps and not _filed & (set(_held) | _gaps),
      "city_of_san_francisco: each of the seven pins is held or filed with a record, never both, and none is a gap")
check(_filed and all(os.path.exists(os.path.join(_ccsf, "records", cn + ".json")) for cn in _filed),
      "city_of_san_francisco: each filed program has its record file: %s" % sorted(_filed))
check(all(_held[cn]["page"] == _pins[cn]["page"] and _held[cn].get("reason") and "share" in _held[cn] for cn in _held),
      "city_of_san_francisco: each held program names its pinned page, its share and its reason")

print("\n%d/%d checks passed" % (N[0] - len(FAILS), N[0]))
sys.exit(1 if FAILS else 0)
