#!/usr/bin/env python3
"""Guards kb/exhibit_ai_checked.py, ruling D13 (Sam's Dec 16 Commons rulings): the nightly stamp marks May-classified
exhibit titles at 0.9+ confidence as reviewed, counted as AI-checked partial credit (0.75) on the review-stamp measure,
with human override and undo.

Pinned:
  1. ELIGIBILITY. Only an unstamped May entry at 0.9 or more, still in MAP, with no person's saved assignment, is
     stamped; 0.89, a June entry, a stamped entry, a title MAP no longer lists and a person-saved title are not.
  2. THE STAMP AND ITS RECEIPT. reviewed_at, reviewed_by (the cohort) and review_kind land together; the receipt names
     every title with its before-values; a second night changes nothing and writes no receipt.
  3. HUMAN OVERRIDE. A person's same-title save takes the stamp over (full credit); a person's different-title save
     re-points the entry through the fold's supersede lane; a cohort's save displaces it only when newer than
     the stamp (Sam, 2026-12-23), and never displaces a person's save or an earlier cohort's; a person's own review
     still stands as a conflict.
  4. UNDO. --undo unstamps exactly the AI-checked titles, keeps every other stamp, and holds the nightly.
  5. THE MEASURE. The Commons Exhibit row's pair counts an AI-checked stamp at the one weight kb/_row_audit.py reads
     (0.75 by default), and its facts keep the stamped count, the AI-checked count and the weight.
  6. THE TREE. Every title the nightly would stamp on the committed reference meets the ruling's filter.

No network. Run from repo root: python3 tests/exhibit_ai_checked_test.py
"""
import io
import json
import os
import shutil
import sys
import tempfile
from contextlib import redirect_stdout
from datetime import datetime, timezone

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "kb"))
os.environ.pop("COBI_AI_CHECKED_WEIGHT", None)
import exhibit_ai_checked as A  # noqa: E402
from curator_label import LABEL  # noqa: E402  (what the served file holds for a person)
import _fold_unclassified as fu  # noqa: E402
import _build_commons_status as B  # noqa: E402
import _row_audit as RA  # noqa: E402

results = []


def check(name, cond, why=""):
    results.append((name, bool(cond), why))


NOW = datetime(2026, 12, 17, 8, 0, tzinfo=timezone.utc)
PERSON = "map@rccd.edu"


def may(title, conf, **kw):
    e = {"unified_title": title, "confidence_title": conf, "classified_at": "2026-05-20",
         "classified_by": "claude-opus-4-7 (Phase 3 batch classify)", "reviewed_at": None, "reviewed_by": None}
    e.update(kw)
    return e


def fixture(tmp, assignments=None):
    kb = os.path.join(tmp, "kb")
    os.makedirs(kb, exist_ok=True)
    ut = {
        "CompTIA A+ cert": may("CompTIA A+", 0.98),
        "Serv Safe": may("ServSafe Food Protection Manager", 0.9),
        "Just under": may("Just Under", 0.89),
        "June title": dict(may("June Title", 0.99), classified_at="2026-06-02"),
        "Person stamped": may("Person Stamped", 0.95, reviewed_at="2026-10-31", reviewed_by=PERSON),
        "Cohort stamped": may("Cohort Stamped", 0.95, reviewed_at="2026-11-01", reviewed_by="cer-clep-fold-skyteaberry@bot"),
        "Left MAP": may("Left Map", 0.97),
        "Person saved": may("Person Saved", 0.96),
        "AWS CCP": may("AWS Certified Cloud Practitioner", 0.97),
    }
    with open(os.path.join(kb, "unified_titles.json"), "w", encoding="utf-8") as f:
        json.dump(ut, f, indent=2, ensure_ascii=False)
    with open(os.path.join(kb, "exhibit_left_map.json"), "w", encoding="utf-8") as f:
        json.dump({"titles": {"Left MAP": {"used": False}}}, f)
    overlay = {"assignments": assignments if assignments is not None else {
        "Person saved": {"unified_title": "Person Saved", "reviewed_by": PERSON, "reviewed_at": "2026-06-03T17:00:00+00:00"},
        "AWS CCP": {"unified_title": "AWS Certified Cloud Practitioner", "reviewed_by": "cer-procedure-classifier@bot",
                    "reviewed_at": "2026-11-02T07:50:00+00:00"},
    }}
    with open(os.path.join(kb, "unclassified_assignments.json"), "w", encoding="utf-8") as f:
        json.dump(overlay, f)
    return kb


def ut_of(tmp):
    with open(os.path.join(tmp, "kb", "unified_titles.json"), encoding="utf-8") as f:
        return json.load(f)


def receipts(tmp):
    d = os.path.join(tmp, A.RECEIPTS_REL)
    return sorted(os.listdir(d)) if os.path.isdir(d) else []


def quiet(fn, *a, **kw):
    with redirect_stdout(io.StringIO()):
        return fn(*a, **kw)


tmp = tempfile.mkdtemp()
try:
    # ── 1 and 2: eligibility, the stamp, the receipt, a quiet second night ──
    fixture(tmp)
    dry = quiet(A.apply, tmp, NOW, names=False, write=False)
    check("a dry run writes nothing", receipts(tmp) == [] and not A.is_ai_checked(ut_of(tmp)["CompTIA A+ cert"]), dry)
    s = quiet(A.apply, tmp, NOW, names=False)
    ut = ut_of(tmp)
    stamped = sorted(k for k, e in ut.items() if A.is_ai_checked(e))
    check("only the unstamped May titles at 0.9+ still in MAP with no person's save are stamped",
          stamped == ["AWS CCP", "CompTIA A+ cert", "Serv Safe"], stamped)
    check("0.89, June, a person's stamp, a cohort's stamp, a title MAP no longer lists and a person-saved title stay as they were",
          ut["Just under"]["reviewed_at"] is None and ut["June title"]["reviewed_at"] is None
          and ut["Person stamped"]["reviewed_by"] == LABEL and ut["Cohort stamped"]["reviewed_by"].startswith("cer-clep")
          and ut["Left MAP"]["reviewed_at"] is None and ut["Person saved"]["reviewed_at"] is None, ut)
    e = ut["Serv Safe"]
    check("the stamp writes the day, the cohort and the kind together",
          e["reviewed_at"] == "2026-12-17" and e["reviewed_by"] == A.COHORT == "exhibit-ai-checked-d13@bot"
          and e["review_kind"] == "ai_checked", e)
    check("the cohort signs as a bot, so the Commons counts it among the cohorts, never as a person",
          B.is_cohort(A.COHORT) and not A.is_person(A.COHORT))
    rs = receipts(tmp)
    rec = json.load(open(os.path.join(tmp, A.RECEIPTS_REL, rs[0]), encoding="utf-8")) if rs else {}
    check("one receipt, naming every stamped title with its before-values and the ruling",
          len(rs) == 1 and rec.get("count") == 3 and sorted(r["raw"] for r in rec["rows"]) == stamped
          and all(r["before"] == {"reviewed_at": None, "reviewed_by": None} for r in rec["rows"])
          and "D13" in rec.get("ruling", ""), rec)
    s2 = quiet(A.apply, tmp, NOW, names=False)
    check("a second night stamps nothing and writes no receipt", s2["stamped"] == 0 and s2["handed"] == 0
          and len(receipts(tmp)) == 1, s2)

    # ── 3: human override ──
    with open(os.path.join(tmp, "kb", "unclassified_assignments.json"), "w", encoding="utf-8") as f:
        json.dump({"assignments": {
            "Person saved": {"unified_title": "Person Saved", "reviewed_by": PERSON, "reviewed_at": "2026-06-03T17:00:00+00:00"},
            "CompTIA A+ cert": {"unified_title": "CompTIA A+", "reviewed_by": "jessica@example.edu",
                                "reviewed_at": "2026-12-18T16:00:00+00:00"},
            "AWS CCP": {"unified_title": "AWS Certified Cloud Practitioner", "reviewed_by": "cer-procedure-x@bot",
                        "reviewed_at": "2026-12-18T16:00:00+00:00"}}}, f)
    h = quiet(A.apply, tmp, NOW, names=False)
    ut = ut_of(tmp)
    check("a person's same-title save takes the stamp over: the curator label and the save's time, no AI-checked kind",
          h["handed"] == 1 and ut["CompTIA A+ cert"]["reviewed_by"] == LABEL
          and ut["CompTIA A+ cert"]["reviewed_at"] == "2026-12-18T16:00:00+00:00"
          and "review_kind" not in ut["CompTIA A+ cert"], ut["CompTIA A+ cert"])
    check("a cohort's same-title save leaves the AI-checked stamp", A.is_ai_checked(ut["AWS CCP"]), ut["AWS CCP"])

    aic = may("ServSafe Food Protection Manager", 0.9, reviewed_at="2026-12-17", reviewed_by=A.COHORT, review_kind="ai_checked")
    ref = {"Serv Safe": aic, "Mine": may("Mine", 0.95, reviewed_at="2026-10-31", reviewed_by=PERSON)}
    person_row = {"unified_title": "ServSafe Manager", "reviewed_by": PERSON, "reviewed_at": "2026-12-18T10:00:00+00:00"}
    bot_row = dict(person_row, reviewed_by="cer-procedure-classifier@bot")
    c, sk, sup, rev, st, con = fu.classify({"Serv Safe": person_row}, ref)
    check("the fold: a person's different title supersedes an AI-checked stamp (human override)",
          [r["raw"] for r in sup] == ["Serv Safe"] and not con, (sup, con))
    c, sk, sup, rev, st, con = fu.classify({"Serv Safe": bot_row}, ref)
    check("the fold: a cohort's title newer than the stamp supersedes it (Sam, 2026-12-23)",
          [r["raw"] for r in sup] == ["Serv Safe"] and not con and not st, (sup, con, st))
    for at in ("2026-07-07T10:00:00+00:00", "2026-12-16T23:59:59+00:00", None):
        c, sk, sup, rev, st, con = fu.classify({"Serv Safe": dict(bot_row, reviewed_at=at)}, ref)
        check("the fold: a cohort's title older than the stamp is stale (%s)" % at,
              not sup and [r["raw"] for r in st] == ["Serv Safe"], (sup, con, st))
    for who in (PERSON, "cer-clep-fold-skyteaberry@bot"):
        c, sk, sup, rev, st, con = fu.classify({"Serv Safe": bot_row}, {"Serv Safe": may(
            "ServSafe Food Protection Manager", 0.9, reviewed_at="2026-10-31", reviewed_by=who)})
        check("the fold: a newer cohort title never supersedes a title saved by %s" % who,
              not sup and [r["raw"] for r in con] == ["Serv Safe"], (sup, con, st))
    c, sk, sup, rev, st, con = fu.classify({"Mine": dict(person_row, unified_title="Other")}, ref)
    check("the fold: a person's own review still stands as a conflict", not sup and [r["raw"] for r in con] == ["Mine"], (sup, con))

    # ── 4: undo, and the hold ──
    u = quiet(A.undo, tmp, NOW)
    ut = ut_of(tmp)
    check("undo unstamps exactly the AI-checked titles",
          u["unstamped"] == 2 and ut["Serv Safe"]["reviewed_at"] is None and ut["Serv Safe"]["reviewed_by"] is None
          and "review_kind" not in ut["Serv Safe"] and ut["AWS CCP"]["reviewed_at"] is None, u)
    check("undo keeps a person's takeover, a person's stamp and another cohort's stamp",
          ut["CompTIA A+ cert"]["reviewed_by"] == LABEL and ut["Person stamped"]["reviewed_by"] == LABEL
          and ut["Cohort stamped"]["reviewed_by"].startswith("cer-clep"), ut)
    check("undo writes its receipt and the hold", any(r.startswith("undo_") for r in receipts(tmp))
          and os.path.exists(os.path.join(tmp, A.HOLD_REL)))
    held = quiet(A.apply, tmp, NOW, names=False)
    check("the nightly stamps nothing while the hold stands", held["held"] and not any(A.is_ai_checked(e) for e in ut_of(tmp).values()),
          held)
finally:
    shutil.rmtree(tmp)

# ── 5: the measure ──
check("the weight is the course auditor's one setting (0.75 by default)",
      A.ai_checked_weight() == RA._ai_checked_weight() == 0.75)
check("credited: every stamp counts 1, an AI-checked one the weight, rounded to a whole title",
      A.credited(100, 0, 0.75) == 100 and A.credited(100, 40, 0.75) == 90 and A.credited(10, 3, 0.75) == 9
      and A.credited(10, 10, 1.0) == 10 and A.credited(10, 10, 0.0) == 0)

tmp = tempfile.mkdtemp()
try:
    kb = os.path.join(tmp, "kb")
    os.makedirs(kb)
    ut = {"A": may("A", 0.95, reviewed_at="2026-12-17", reviewed_by=A.COHORT, review_kind="ai_checked"),
          "B": may("B", 0.95, reviewed_at="2026-12-17", reviewed_by=A.COHORT, review_kind="ai_checked"),
          "C": may("C", 0.95, reviewed_at="2026-12-17", reviewed_by=A.COHORT, review_kind="ai_checked"),
          "D": may("D", 0.95, reviewed_at="2026-12-17", reviewed_by=A.COHORT, review_kind="ai_checked"),
          "P": may("P", 0.95, reviewed_at="2026-10-31", reviewed_by=PERSON),
          "Q": may("Q", 0.95, reviewed_at="2026-11-01", reviewed_by="cer-clep-fold-skyteaberry@bot"),
          "U": may("U", 0.7)}
    json.dump(ut, open(os.path.join(kb, "unified_titles.json"), "w"))
    json.dump({"A": [{"issuing_agency": "X", "reviewed_at": None}]}, open(os.path.join(kb, "credentials.json"), "w"))
    row = B.row_exhibit(tmp)
    f = row["facts"]
    check("the Commons Exhibit row: the pair counts four AI-checked stamps as three titles beside a person's and a cohort's",
          f["stamped"] == 6 and f["ai_checked"] == 4 and f["ai_checked_weight"] == 0.75 and f["credited"] == 5
          and row["pair"][0]["n"] == 5, (f, row["pair"]))
    check("the Commons Exhibit row: the AI-checked stamps stay among the cohort's, so person plus cohort is every stamp",
          f["person"] == 1 and f["cohort"] == 5 and f["person"] + f["cohort"] == f["stamped"], f)
    check("the pair's words say how many are AI-checked and the weight",
          "4 AI-checked, each counted at 0.75" in row["pair"][0]["words"], row["pair"][0]["words"])
    os.environ["COBI_AI_CHECKED_WEIGHT"] = "0.5"
    try:
        f5 = B.row_exhibit(tmp)["facts"]
    finally:
        os.environ.pop("COBI_AI_CHECKED_WEIGHT", None)
    check("changing the one setting moves the credit", f5["ai_checked_weight"] == 0.5 and f5["credited"] == 4, f5)
finally:
    shutil.rmtree(tmp)

# ── 6: the committed tree ──
real = json.load(open(os.path.join(ROOT, A.UT_REL), encoding="utf-8"))
left = set((json.load(open(os.path.join(ROOT, A.LEFT_REL), encoding="utf-8")).get("titles") or {}))
persons = A.person_saves(json.load(open(os.path.join(ROOT, A.OVERLAY_REL), encoding="utf-8")))
todo, _hand = A.plan(real, left, persons)
check("on the tree, every title the D13 route would stamp is an unstamped May title at 0.9+ still in MAP with no person's save",
      all(str(real[r]["classified_at"]).startswith("2026-05") and real[r]["confidence_title"] >= 0.9
          and not real[r].get("reviewed_at") and r not in left and r.strip() not in persons for r in todo), len(todo))
night = quiet(A.apply, ROOT, NOW, write=False)
odd = [r["raw"] for r in night.get("rows", []) if not r.get("handed_to_person") and r["raw"] not in set(todo) and not r.get("evidence")]
check("⭐ on the tree, every title the nightly would stamp comes by the D13 route or carries its evidence", night["held"] or (len(night["rows"]) == night["stamped"] + night["handed"] and not odd), odd[:3])
check("the dry run counts what holds each name left for a look", night["held"] or sum(night["names_left"].values()) > 0, night.get("names_left"))
check("on the tree, no person's stamp is ever AI-checked",
      not any(A.is_ai_checked(e) and A.is_person(e.get("reviewed_by")) for e in real.values()))

failed = [r for r in results if not r[1]]
for name, ok, why in results:
    print(("PASS " if ok else "FAIL ") + name + ("" if ok else "  -- %s" % (why,)))
print("%d passed, %d failed" % (len(results) - len(failed), len(failed)))
sys.exit(1 if failed else 0)
