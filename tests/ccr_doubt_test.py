#!/usr/bin/env python3
"""The Courses List's Discipline in doubt job (kb/_ccr_seed_recheck_dryrun.py --doubt; Sam, 2026-11-09). Guards:
  (1) a card enters when its description points elsewhere (the for_a_curator verdict) or TOP alone does;
  (2) a card the description and TOP confirm, or that stays unsettled with TOP silent, does not;
  (3) the description's cards come first, most colleges first; the counts say which signal put each there;
  (4) the file names its discipline, and the procedures store names the active discipline it reads;
  (6) a card leaves only by a ruling or a curation: one the model stops doubting is carried, marked (S766);
  (7) each ruling marked for similar cards names an owner and a recheck date (COBIx, 2026-12-02);
  (9) a card an all-cards confirm answered is settled, not asked about again (Sam, 2026-12-31: KINE M9029).
Pure stdlib; run from the repo root: python3 tests/ccr_doubt_test.py
"""
import json
import os
import sys
import tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "kb"))
import _ccr_seed_recheck_dryrun as R  # noqa: E402

results = []


def check(name, cond):
    results.append((name, bool(cond)))


def card(i, kind_desc, colleges, votes=None):
    return {"id": "KINE M%04d" % i, "title": "T%d" % i, "colleges": colleges, "members": colleges,
            "desc": [["Biological Sciences", 0.2], ["Kinesiology", 0.1]], "desc_kind": kind_desc, "votes": votes or {}}


rows = {
    "top_agrees": [card(1, "desc_agrees_clear", 9), card(2, "desc_differs_clear", 4, {"Kinesiology": 2})],
    "top_differs": [card(3, "desc_agrees_clear", 7, {"Health": 3}), card(4, "desc_differs_close", 2, {"Health": 1})],
    "no_top": [card(5, "desc_differs_clear", 3), card(6, "desc_agrees_thin", 8), card(7, "desc_differs_clear", 5)],
}
cards = R.doubt_cards("Kinesiology", rows)
ids = [c["id"] for c in cards]
check("(1) the description's cards and TOP's alone enter", set(ids) == {"KINE M0003", "KINE M0004", "KINE M0005", "KINE M0007"})
check("(2) confirmed, TOP-agreed and silent unsettled cards stay out", not {"KINE M0001", "KINE M0002", "KINE M0006"} & set(ids))
check("(3) the description's cards first, most colleges first", ids == ["KINE M0007", "KINE M0005", "KINE M0004", "KINE M0003"])
by = {c["id"]: c for c in cards}
check("(3) a card both signals doubt names both", by["KINE M0004"]["why"] == ["description", "top"])
check("(3) a card TOP alone doubts says so", by["KINE M0003"]["why"] == ["top"])

old = R.HERE
with tempfile.TemporaryDirectory() as d:
    R.HERE = d
    try:
        doc = R.write_doubt("Kinesiology", rows)
        disk = json.load(open(os.path.join(d, "ccr_doubt.json"), encoding="utf-8"))
    finally:
        R.HERE = old
check("(3) the counts split the description's cards from TOP's alone", doc["counts"] == {"description": 3, "top_only": 1, "settled": 0, "carried": 0} and disk["counts"] == doc["counts"])
check("(4) the file names its discipline", disk["discipline"] == "Kinesiology" and disk["schema"] == 1)
# (5) Nothing drops silently (Sam's Commons review, 2026-12-02, #3447): a card a ruling drops from the list, and a card a
# save, a merge or a review settled, is named under `settled` with how, never in `cards`.
with tempfile.TemporaryDirectory() as d:
    R.HERE = d
    try:
        cur = {"KINE M0005": {"ruling": {"ruling": "keep"}, "reviewed_at": "2026-11-09T15:00:00Z"}}
        pre = [{"id": "KINE M1142", "title": "First Aid and CPR", "why": ["description", "top"], "moved_to": "Health", "at": "2026-11-28"}]
        doc2 = R.write_doubt("Kinesiology", rows, cur=cur, settled=pre)
    finally:
        R.HERE = old
ids2 = [c["id"] for c in doc2["cards"]]
st = {s["id"]: s for s in doc2["settled"]}
check("(5) a ruled card leaves the cards and is named as settled, kept, with its date",
      "KINE M0005" not in ids2 and st.get("KINE M0005", {}).get("kept") == "Kinesiology" and st["KINE M0005"].get("at") == "2026-11-09")
check("(5) a card settled elsewhere is carried with how", st.get("KINE M1142", {}).get("moved_to") == "Health" and doc2["counts"]["settled"] == 2)
check("(5) settled_how names a move, a merge and a keep, and no reviewer",
      R.settled_how("X", {"discipline": "Kinesiology"}, {"discipline": "Health", "reviewed_at": "2026-11-28T15:28:16Z", "reviewed_by": "a@b"}) == {"moved_to": "Health", "at": "2026-11-28"}
      and R.settled_how("X", {"discipline": "Kinesiology"}, {"merge_into": "KINE M1596"})["merged_into"] == "KINE M1596"
      and R.settled_how("X", {"discipline": "Kinesiology"}, {"discipline": "Kinesiology"})["kept"] == "Kinesiology")
# (6) A card leaves only when a person rules on it or curates it (S766): a card the last file listed that the model no
# longer doubts, with no ruling and no curation, stays, marked carried; a curated one leaves; the file says when it was built.
with tempfile.TemporaryDirectory() as d:
    R.HERE = d
    try:
        prev = {"discipline": "Kinesiology", "cards": [
            {"id": "KINE M0901", "title": "Model moved", "why": ["description"], "colleges": 2},
            {"id": "KINE M0902", "title": "Curated since", "why": ["description"], "colleges": 2},
            {"id": "KINE M0007", "title": "T7", "why": ["description"], "colleges": 5}]}
        cur3 = {"KINE M0902": {"discipline": "Health", "reviewed_at": "2026-12-02T23:09:00Z"}}
        doc3 = R.write_doubt("Kinesiology", rows, cur=cur3, prev=prev)
    finally:
        R.HERE = old
by3 = {c["id"]: c for c in doc3["cards"]}
check("(6) a card the model stopped doubting, with no ruling and no curation, is carried, marked",
      by3.get("KINE M0901", {}).get("carried") is True and doc3["counts"]["carried"] == 1)
check("(6) a curated card is not carried, and a card still in doubt is not doubled",
      "KINE M0902" not in by3 and [c["id"] for c in doc3["cards"]].count("KINE M0007") == 1 and not by3["KINE M0007"].get("carried"))
check("(6) the file says when it was built, in UTC", str(doc3.get("generated_at", "")).endswith("Z"))
# COBIx on #4098: a prior card a person ruled on or curated since, which the model no longer flags, is named under
# settled with how, never dropped from both lists.
with tempfile.TemporaryDirectory() as d:
    R.HERE = d
    try:
        prev4 = {"discipline": "Kinesiology", "cards": [{"id": "KINE M0901", "why": ["description"]}, {"id": "KINE M0902", "why": ["description"]},
                                                        {"id": "KINE M0903", "why": ["top"]}]}
        cur4 = {"KINE M0902": {"discipline": "Health", "reviewed_at": "2026-12-02T23:09:00Z"},
                "KINE M0903": {"ruling": {"ruling": "keep", "at": "2026-11-09T15:01:58Z"}}}
        doc4 = R.write_doubt("Kinesiology", {}, "2026-12-02T23:00:00Z", cur4, [], prev4)
    finally:
        R.HERE = old
st4 = {x["id"]: x for x in doc4["settled"]}
check("(6) ⭐ a carried card ruled or curated since is named in settled with how and its date, never dropped",
      [c["id"] for c in doc4["cards"]] == ["KINE M0901"] and st4.get("KINE M0902", {}).get("moved_to") == "Health"
      and st4["KINE M0902"].get("at") == "2026-12-02" and st4.get("KINE M0903", {}).get("kept") == "Kinesiology"
      and st4["KINE M0903"].get("at") == "2026-11-09")
# (8) A ruling in kb/ccr_procedures.json requests whose save landed is settled by name even when the model no longer
# flags the card (S769: Sam kept KINE M1553 on 2026-11-28, live, and neither list named it). A ruling with no save yet,
# or on another discipline's seed card, stays off the settled list.
with tempfile.TemporaryDirectory() as d:
    R.HERE = d
    try:
        req5 = [{"mid": "KINE M0951", "ruling": "keep", "ruled_on": "2026-11-28"},
                {"mid": "KINE M0952", "ruling": "keep", "ruled_on": "2026-11-28"},
                {"mid": "ARTS M0953", "ruling": "keep", "ruled_on": "2026-11-28"}]
        cur5 = {"KINE M0951": {"discipline": "Kinesiology", "reviewed_at": "2026-11-28T15:28:16+00:00"},
                "ARTS M0953": {"discipline": "Art"}}
        crs5 = {"KINE M0951": {"discipline": "Kinesiology", "common_title": "Sport in Film"},
                "KINE M0952": {"discipline": "Kinesiology", "common_title": "Unsaved"},
                "ARTS M0953": {"discipline": "Art", "common_title": "Other"}}
        doc5 = R.write_doubt("Kinesiology", {}, "2026-12-03T15:00:00Z", cur5, [], None, req5, crs5)
    finally:
        R.HERE = old
st5 = {s["id"]: s for s in doc5["settled"]}
check("(8) a saved ruling the model no longer flags is settled by name, with its title and date; an unsaved one is not",
      st5.get("KINE M0951", {}).get("kept") == "Kinesiology" and st5["KINE M0951"].get("at") == "2026-11-28"
      and st5["KINE M0951"].get("title") == "Sport in Film" and "KINE M0952" not in st5 and "ARTS M0953" not in st5)
# (9) An all-cards confirm (`_bulk_confirms`) is a person's answer: the card leaves, whether the model flags it or the last file
# carried it, and is named under settled with its date. A confirm of a subject the card no longer carries answers nothing.
conf = {"KINE M0005": {"discipline": "Kinesiology", "at": "2026-12-27T17:49:24+00:00"}, "KINE M0901": {"discipline": "Kinesiology", "at": "2026-12-27T17:49:24+00:00"},
        "KINE M0007": {"discipline": "Health", "at": "2026-12-27T17:49:24+00:00"}}
crs9 = {i: {"discipline": "Kinesiology"} for i in conf}
with tempfile.TemporaryDirectory() as d:
    R.HERE = d
    try:
        doc9 = R.write_doubt("Kinesiology", rows, cur=R.with_confirms({"KINE M0901": {"title": "Named"}}, conf, crs9), prev=prev, courses=crs9)
    finally:
        R.HERE = old
in9, st9 = {c["id"] for c in doc9["cards"]}, {x["id"]: x for x in doc9["settled"]}
check("(9) ⭐ a confirmed card leaves the doubt list, flagged or carried, and is named as kept with its date",
      not {"KINE M0005", "KINE M0901"} & in9 and all(st9.get(i, {}).get("kept") == "Kinesiology" and st9[i].get("at") == "2026-12-27" for i in ("KINE M0005", "KINE M0901")))
check("(9) a confirm of another subject than the card carries leaves it on the list", "KINE M0007" in in9 and "KINE M0007" not in st9)
store = json.load(open(os.path.join(ROOT, "kb", "ccr_procedures.json"), encoding="utf-8"))
check("(7) every ruling marked for similar cards and not yet written has an owner and a recheck date",
      all(q.get("owner") and q.get("recheck_on") for q in store.get("requests") or [] if q.get("state") != "written"))
check("(4) the procedures store names the active discipline", bool(store.get("active_discipline")))
live = json.load(open(os.path.join(ROOT, "kb", "ccr_doubt.json"), encoding="utf-8"))
check("(4) the committed job file is the active discipline's", live.get("discipline") == store.get("active_discipline"))

failed = [n for n, ok in results if not ok]
for n, ok in results:
    print(("  ✓ " if ok else "  ✗ ") + n)
print("ccr_doubt_test.py: %d/%d checks passed" % (len(results) - len(failed), len(results)))
sys.exit(1 if failed else 0)
