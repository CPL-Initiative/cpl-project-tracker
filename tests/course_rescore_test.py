#!/usr/bin/env python3
"""The Courses and M-IDs rescore (kb/_row_audit.py; S819, the rulings of Dec 15 and Dec 16, 2026).

The rulings: a card's score credits the curation already done. A person's receipt (a ruling, a confirm, a statewide
subject filing) counts in full. A value an automatic check confirmed, with a receipt and a passed check, counts at a
partial-credit weight, one setting whose default is 0.75. A statewide filing match that depends on the Nov 24 bulk
confirm by subject code (the filings saved within one minute, 2026-11-24 12:46 UTC) counts at that same partial
credit, never as a person's confirm.

Failure modes this file guards:

1. A CARD MOVES DOWN. A receipt only promotes: on the committed tree every card is scored with and without the
   receipts, and no card's score may be lower with them. No discipline value changes either.
2. THE BULK CONFIRM COUNTS IN FULL. A filing match that depends on one bulk filing reads ai-checked, on a fixture and
   on every such card in the tree; a match whose codes all come from the other filings, and a card with a person's
   own receipt, still read curated. An all cards confirm by common subject reads the same way: partial credit on every
   card that still carries the confirmed discipline, never a person's confirm of that card.
3. THE WEIGHT IS TYPED IN, OR DRIFTS. One setting: env COBI_AI_CHECKED_WEIGHT, then kb/status/confidence_settings.json,
   then the default 0.75; a value outside 0 to 1 falls back to 0.75; the committed file says 0.75. More weight never
   scores fewer cards at 85 or better (0.50, 0.75 and 0.80 on the tree).
4. THE COUNTS MOVE UNSEEN. The figures move with every daily build, so two pins: (a) relations that hold on any tree
   (the receipts roughly double the cards at 85 or better; fewer cards need repair; the bulk filings do not lift the
   count at 90 the way a full confirm would); (b) the exact figures COBIx measured on main 0109d887e8 (85 or better
   4,322 to 9,204, 90 or better 2,352 to 4,954, needs repair 516 to 397, 7,980 cards up, 0 down; 5,913 at weight
   0.50 and 9,543 at 0.80), checked whenever the tree still holds that base and those receipts, and reported as
   moved, never failed, once a build has changed them.
5. THE CARD'S FIGURES ARE NOT THE AUDITOR'S. stats.receipt_credit and stats.score_counts are computed from the two
   scorings and agree with the readiness tiers.

Run from repo root: python3 tests/course_rescore_test.py   (about 40 s: it scores the committed tree four times)
"""
import glob
import hashlib
import json
import os
import re
import subprocess
import sys
import tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
KB = os.path.join(ROOT, "kb")
sys.path.insert(0, KB)
os.environ.pop("COBI_AI_CHECKED_WEIGHT", None)
import _row_audit as RA  # noqa: E402

results = []


def check(name, cond, detail=None):
    results.append((name, bool(cond), detail))


# ── 3. the weight is one setting, default 0.75 ──────────────────────────────
check("the default partial-credit weight is 0.75", RA.AI_CHECKED_WEIGHT_DEFAULT == 0.75)
SETTINGS = os.path.join(KB, RA.AI_CHECKED_WEIGHT_FILE)
check("the committed setting says 0.75 (kb/status/confidence_settings.json)",
      os.path.exists(SETTINGS) and json.load(open(SETTINGS, encoding="utf-8")).get("ai_checked_weight") == 0.75)
check("the auditor scores an AI-checked value at the setting", RA.STATE_SCORE["ai-checked"] == 0.75, RA.STATE_SCORE["ai-checked"])
check("a person's receipt scores in full, above the partial credit", RA.STATE_SCORE["curated"] == 1.0 > RA.STATE_SCORE["ai-checked"])


def weight_with(env=None, file_body=None):
    """_ai_checked_weight() in a scratch kb folder, with this env value and this settings file."""
    code = ("import sys, os, json; sys.path.insert(0, %r); import _row_audit as RA; RA.HERE = sys.argv[1]; "
            "print(RA._ai_checked_weight())" % KB)
    with tempfile.TemporaryDirectory() as tmp:
        os.makedirs(os.path.join(tmp, "status"))
        if file_body is not None:
            with open(os.path.join(tmp, RA.AI_CHECKED_WEIGHT_FILE), "w", encoding="utf-8") as f:
                f.write(file_body)
        e = dict(os.environ)
        e.pop("COBI_AI_CHECKED_WEIGHT", None)
        if env is not None:
            e["COBI_AI_CHECKED_WEIGHT"] = env
        out = subprocess.run([sys.executable, "-c", code, tmp], capture_output=True, text=True, env=e)
        return float(out.stdout.strip().splitlines()[-1]) if out.returncode == 0 and out.stdout.strip() else out.stderr


check("no env and no file: 0.75", weight_with() == 0.75, weight_with())
check("the settings file sets it", weight_with(file_body='{"ai_checked_weight": 0.6}') == 0.6)
check("the env value wins over the file", weight_with(env="0.5", file_body='{"ai_checked_weight": 0.6}') == 0.5)
for bad in ("1.5", "-0.1", "high"):
    check("an env value of %s falls back to 0.75" % bad, weight_with(env=bad) == 0.75, weight_with(env=bad))
check("a file value outside 0 to 1 falls back to 0.75", weight_with(file_body='{"ai_checked_weight": 7}') == 0.75)
check("an unreadable settings file falls back to 0.75", weight_with(file_body="{not json") == 0.75)

# ── 2. the bulk confirm is partial credit (fixture) ─────────────────────────
check("the bulk confirm is pinned to its minute, never 'the busiest minute'", RA.BULK_CONFIRM_MINUTE == "2026-11-24T12:46")


def receipts_for(statewide, courses, memberships, curation=None, requests=None, bulk=None):
    """_load_receipts over a scratch kb folder that holds these statewide filings and these keep rulings alone."""
    held = RA.HERE
    with tempfile.TemporaryDirectory() as tmp:
        os.makedirs(os.path.join(tmp, "status"))
        with open(os.path.join(tmp, RA.SUBJECT_DECISIONS), "w", encoding="utf-8") as f:
            json.dump({"statewide": statewide}, f)
        with open(os.path.join(tmp, RA.PROCEDURES), "w", encoding="utf-8") as f:
            json.dump({"requests": requests or []}, f)
        RA.HERE = tmp
        try:
            return RA._load_receipts(courses, {}, curation or {}, memberships, None, bulk)
        finally:
            RA.HERE = held


BULK_AT, OTHER_AT = "2026-11-24T12:46:31.", "2026-11-04T13:50:06."
FILINGS = [{"code": "ZZA", "discipline": "Zoology Fixture", "at": BULK_AT},
           {"code": "ZZB", "discipline": "Zoology Fixture", "at": OTHER_AT},
           {"code": "ZZC", "discipline": "Zoology Fixture", "at": OTHER_AT},
           {"code": "ZZD", "discipline": "Botany Fixture", "at": OTHER_AT}]
COURSES = {k: {"discipline": "Zoology Fixture"} for k in ("ZOOL M1", "ZOOL M2", "ZOOL M3", "ZOOL M4", "ZOOL M5")}
MEM = {"ZOOL M1": [{"subject": "ZZA"}],                         # one bulk filing
       "ZOOL M2": [{"subject": "ZZB"}, {"subject": "ZZC"}],     # the other filings alone
       "ZOOL M3": [{"subject": "ZZA"}, {"subject": "ZZB"}],     # mixed: depends on a bulk filing
       "ZOOL M4": [{"subject": "ZZA"}],                         # a bulk filing, and a person's keep ruling
       "ZOOL M5": [{"subject": "ZZB"}, {"subject": "ZZD"}]}     # one code is filed under another discipline
R = receipts_for(FILINGS, COURSES, MEM, requests=[{"mid": "ZOOL M4", "ruling": "keep", "ruled_on": "2026-11-09"}])
check("a match on a bulk filing alone is recorded as bulk", (R.get("ZOOL M1") or {}).get("class") == "bulk", R.get("ZOOL M1"))
check("a match on the other filings alone keeps a person's full credit", (R.get("ZOOL M2") or {}).get("class") == "human", R.get("ZOOL M2"))
check("a match that depends on one bulk filing among others is bulk", (R.get("ZOOL M3") or {}).get("class") == "bulk", R.get("ZOOL M3"))
check("a person's own receipt on the card wins over the bulk filing", (R.get("ZOOL M4") or {}).get("class") == "human"
      and "keep ruling" in R["ZOOL M4"]["source"], R.get("ZOOL M4"))
check("a card with a code filed elsewhere takes no filing receipt", "ZOOL M5" not in R, R.get("ZOOL M5"))
check("a card the overlay already curates takes no receipt",
      "ZOOL M2" not in receipts_for(FILINGS, COURSES, MEM, curation={"ZOOL M2": {"discipline": "Zoology Fixture"}}))


def applied(card, state, value="Zoology Fixture", receipts=R):
    fields = {"discipline": {"state": state, "value": value}}
    RA._apply_receipts(card, fields, receipts)
    return fields["discipline"]


m1, m2, m4 = applied("ZOOL M1", "seed-untouched"), applied("ZOOL M2", "seed-untouched"), applied("ZOOL M4", "seed-untouched")
check("⭐ a Nov 24 bulk-filing match scores as AI-checked, never curated",
      m1["state"] == "ai-checked" and m1["receipt_class"] == "bulk_confirm" and m1["was"] == "seed-untouched", m1)
check("the other filings, and a card-tied person's receipt, score curated",
      m2["state"] == "curated" and m2["receipt_class"] == "person" and m4["state"] == "curated", (m2, m4))
check("a receipt never changes the value", m1["value"] == "Zoology Fixture" and m2["value"] == "Zoology Fixture")
check("a receipt for another value than the card carries does nothing",
      applied("ZOOL M2", "seed-untouched", value="Botany Fixture") == {"state": "seed-untouched", "value": "Botany Fixture"})
check("a curated field is left as it is", applied("ZOOL M1", "curated") == {"state": "curated", "value": "Zoology Fixture"})
better = next(s for s, v in RA.STATE_SCORE.items() if RA.STATE_SCORE["ai-checked"] < v < 1.0)
check("partial credit never lowers a field that already scores higher (%s)" % better, applied("ZOOL M1", better)["state"] == better)
check("a card with no receipt is untouched", applied("ZOOL M9", "seed-untouched") == {"state": "seed-untouched", "value": "Zoology Fixture"})

# ── 6. credit by the confirm's choice (Sam, 2026-12-16, 8:59 AM PT; #4923) ──
# A batch 1 only confirm is a plain `discipline` row: the overlay reads it curated, in full. An all cards confirm is a
# `discipline_bulk_confirm` row: the sync folds it beside the entries and the auditor gives it the partial-credit
# setting, as it does the Nov 24 bulk confirm. The two are told apart by the row's own field, nothing else.
import _apply_curation as AC  # noqa: E402
from _disciplines_to_confirm import current_map  # noqa: E402  (the resolver the auditor reads these confirms through)

PERSON, STAMP = "curator@example.org", "2026-12-17T18:00:00+00:00"
ROWS = [{"course_id": "ZOOL M6", "field": RA.BULK_CONFIRM_FIELD, "value": "Zoology Fixture", "reviewer_email": PERSON, "reviewed_at": STAMP},
        {"course_id": "ZOOL M7", "field": "discipline", "value": "Zoology Fixture", "reviewer_email": PERSON, "reviewed_at": STAMP},
        {"course_id": "ZOOL M4", "field": RA.BULK_CONFIRM_FIELD, "value": "Zoology Fixture", "reviewer_email": PERSON, "reviewed_at": STAMP},
        {"course_id": "ZOOL M8", "field": RA.BULK_CONFIRM_FIELD, "value": "Botany Fixture", "reviewer_email": PERSON, "reviewed_at": STAMP},
        {"course_id": "ZOOL M9", "field": RA.BULK_CONFIRM_FIELD, "value": "Zoology Fixture", "reviewer_email": "cohort-s1@bot", "reviewed_at": STAMP}]
cur6, _skipped6, honors6 = AC.fold_rows(ROWS, live=set())
bulk6 = AC.fold_bulk_confirms(ROWS)
doc6 = AC.overlay_doc(cur6, honors6, "2026-12-17T19:00:00Z", bulk6)
check("the sync and the auditor name the same field and the same overlay key",
      AC.BULK_CONFIRM_FIELD == RA.BULK_CONFIRM_FIELD == "discipline_bulk_confirm" and RA.BULK_CONFIRMS_KEY in doc6)
check("⭐ an all cards row never becomes a card's entry: only the batch 1 row is folded as a person's save",
      sorted(cur6) == ["ZOOL M7"] and cur6["ZOOL M7"]["discipline"] == "Zoology Fixture", sorted(cur6))
check("the all cards rows land beside the entries, a person's only, each with its value and stamp",
      sorted(bulk6) == ["ZOOL M4", "ZOOL M6", "ZOOL M8"] and bulk6["ZOOL M6"] == {"discipline": "Zoology Fixture", "at": STAMP}, bulk6)
# S880: 2,780 all cards answers of December 26 and 27 were filed by two batches, and the fold read a person's account
# alone, so none of them earned the partial credit. The batches are named one by one, each with the file that holds it.
batch_rows = [dict(ROWS[0], course_id="ZOOL M1%d" % n, reviewer_email=who)
              for n, who in enumerate(sorted(AC.RULED_BATCHES) + ["cohort-s1@bot", "cc-subjects-s881@bot", ""])]
check("⭐ an all cards answer filed by a named batch counts; any other batch account decides nothing",
      sorted(AC.fold_bulk_confirms(batch_rows)) == ["ZOOL M1%d" % n for n in range(len(AC.RULED_BATCHES))], batch_rows)
filed = {who: sum(1 for line in open(os.path.join(ROOT, path), encoding="utf-8")
                  if "'%s'" % AC.BULK_CONFIRM_FIELD in line and "'%s'" % who in line) for who, path in AC.RULED_BATCHES.items()}
# A committed batch file is final, so its count is exact: a new batch adds its own line here.
FILED = {"cc-subjects-s879@bot": 2335, "cc-subjects-s880@bot": 445, "cc-subjects-s880c@bot": 35}
check("each named batch's file holds its all cards answers under that account", filed == FILED, filed)
check("a named batch is no person: its rows never verify a card", not any(AC.is_person(who) for who in AC.RULED_BATCHES))
# A batch filed later: every all cards row a committed migration inserts sits under an account the fold counts. The two December
# batches sat uncounted until #5646, and nothing said so.
ROW = re.compile(r"\('(?:[^']|'')+',\s*'%s',\s*'(?:[^']|'')*',\s*'([^']+)'" % AC.BULK_CONFIRM_FIELD)
inserted = {}
for path in sorted(glob.glob(os.path.join(ROOT, "kb", "migrations", "*.sql"))):
    if not path.endswith("_rollback.sql"):
        for who in ROW.findall(open(path, encoding="utf-8").read()):
            inserted.setdefault(who, set()).add(os.path.basename(path))
check("⭐ every filed all cards answer counts: a new batch is named in RULED_BATCHES, or files its rows under another field",
      set(AC.RULED_BATCHES) <= set(inserted) and all(AC.carries_a_ruling(who) for who in inserted), {k: sorted(v) for k, v in inserted.items()})
check("with no all cards row the overlay is byte-identical to the fold before the field existed",
      AC.serialize(AC.overlay_doc(cur6, honors6, "x", AC.fold_bulk_confirms(ROWS[1:2]))) == AC.serialize(AC.overlay_doc(cur6, honors6, "x")))
C6 = {k: {"discipline": "Zoology Fixture"} for k in ("ZOOL M4", "ZOOL M6", "ZOOL M7", "ZOOL M8")}
R6 = receipts_for([], C6, {}, curation=cur6, requests=[{"mid": "ZOOL M4", "ruling": "keep", "ruled_on": "2026-11-09"}], bulk=doc6[RA.BULK_CONFIRMS_KEY])
check("an all cards confirm is a bulk receipt; a person's own receipt on the card still wins; another value confirms nothing",
      (R6.get("ZOOL M6") or {}).get("class") == "bulk" and (R6.get("ZOOL M4") or {}).get("class") == "human" and "ZOOL M8" not in R6 and "ZOOL M7" not in R6, R6)


def scored6(weight):
    """(all cards card, batch 1 card): each discipline field's score at this setting."""
    held = RA.STATE_SCORE["ai-checked"]
    RA.STATE_SCORE["ai-checked"] = weight
    try:
        a = {"discipline": {"state": "seed-untouched", "value": "Zoology Fixture"}}
        RA._apply_curation_overlay(None, a, cur6.get("ZOOL M6"))
        RA._apply_receipts("ZOOL M6", a, R6)
        b = {"discipline": {"state": "seed-untouched", "value": "Zoology Fixture"}}
        RA._apply_curation_overlay(None, b, cur6.get("ZOOL M7"))
        RA._apply_receipts("ZOOL M7", b, R6)
        return (a["discipline"]["state"], RA.STATE_SCORE[a["discipline"]["state"]]), (b["discipline"]["state"], RA.STATE_SCORE[b["discipline"]["state"]])
    finally:
        RA.STATE_SCORE["ai-checked"] = held


a75, b75 = scored6(RA._ai_checked_weight())
a60, b60 = scored6(0.6)
check("⭐ an all cards confirm scores at the partial-credit setting, never a typed 0.75",
      a75 == ("ai-checked", RA._ai_checked_weight()) and RA._ai_checked_weight() == RA.STATE_SCORE["ai-checked"], a75)
check("⭐ a batch 1 only confirm scores as a full human receipt", b75 == ("curated", 1.0), b75)
check("⭐ changing the setting moves only the all cards confirm", a60 == ("ai-checked", 0.6) and b60 == b75 == ("curated", 1.0), (a60, b60))
check("an all cards confirm never lowers a field that already scores higher, and never touches a curated one",
      applied("ZOOL M6", better, receipts=R6)["state"] == better and applied("ZOOL M6", "curated", receipts=R6)["state"] == "curated")

# ── 1, 2, 4, 5. the committed tree, scored with and without the receipts ────
cards, flags, before = RA.audit()
now, was = RA.best_scores(cards, flags), RA.best_scores(before, flags)
down = sorted(i for i in now if i in was and now[i] < was[i] - RA.SCORE_EPS)
up = [i for i in now if i in was and now[i] > was[i] + RA.SCORE_EPS]
check("the same cards are scored both ways", set(now) == set(was) and len(cards) == len(before), (len(now), len(was)))
check("⭐ no card moves down (0 cards)", not down, down[:10])
rows_down = [(a["row_id"], a["row_kind"]) for a, b in zip(before, cards) if b["faculty_trust_score"] < a["faculty_trust_score"] - RA.SCORE_EPS]
check("no row moves down either (a merge target's two rows included)", not rows_down
      and all(a["row_id"] == b["row_id"] and a["row_kind"] == b["row_kind"] for a, b in zip(before, cards)), rows_down[:10])
changed = [(a["row_id"], a["faculty_fields"]["discipline"].get("value"), b["faculty_fields"]["discipline"].get("value"))
           for a, b in zip(before, cards)
           if a["faculty_fields"]["discipline"].get("value") != b["faculty_fields"]["discipline"].get("value")]
check("no discipline value changes: a receipt only confirms the value the card carries", not changed, changed[:5])

disc = [c["faculty_fields"]["discipline"] for c in cards]
bulk = [f for f in disc if f.get("receipt_class") == "bulk_confirm"]
# The two receipts the auditor gives partial credit as a bulk confirm, by how each begins. A third kind fails here.
BULK_RECEIPTS = ("Nov 24 bulk confirm by subject code", "all-cards confirm by common subject")
odd = [f for f in bulk if f["state"] != "ai-checked" or not f["receipt"].startswith(BULK_RECEIPTS)]
check("⭐ on the tree, every bulk-dependent filing match and every all cards confirm reads ai-checked, never curated",
      bulk and not odd, odd[:3])
full = [f for f in disc if f.get("state") == "curated" and str(f.get("receipt", "")).startswith(BULK_RECEIPTS)]
check("no curated field rests on a bulk filing or an all cards confirm", not full, full[:3])
# When the all cards field landed (#4923) the overlay held none of these confirms, and a check here said so; the first
# 489 were saved on 2026-12-27. What holds with any number of them is that each one counts.
overlay = json.load(open(os.path.join(KB, "coci_curation.json"), encoding="utf-8"))
minted = json.load(open(os.path.join(KB, "coci_minted_courses.json"), encoding="utf-8"))["courses"]
confirms = overlay.get(RA.BULK_CONFIRMS_KEY) or {}
at_now = current_map(confirms, minted)
field_of = {c["row_id"]: c["faculty_fields"]["discipline"] for c in cards if c["row_kind"] == "Course"}


def counts(mid, confirmed):
    """The confirm scores at the partial credit or better (a person's own save or receipt). It says nothing about a
    card since merged into another, or one that carries a different discipline now."""
    f = field_of.get(mid) or {}
    if mid not in minted or (overlay["curations"].get(mid) or {}).get("merge_into") or f.get("value") != confirmed:
        return True
    return RA.STATE_SCORE.get(f.get("state"), 0.0) >= RA.STATE_SCORE["ai-checked"]


lost = [cid for cid, b in confirms.items() if not counts(at_now[cid], b["discipline"])]
check("⭐ on the tree, every all cards confirm counts: a card that still carries the confirmed discipline scores at the "
      "partial credit or better", not lost, (len(lost), lost[:5]))
check("a person's receipts still read curated, and the seed re-check's confirms read ai-checked",
      any(f.get("receipt_class") == "person" and f["state"] == "curated" for f in disc)
      and all(f["state"] == "ai-checked" for f in disc if f.get("receipt_class") == "ai_checked"))
sd = json.load(open(os.path.join(KB, RA.SUBJECT_DECISIONS), encoding="utf-8")).get("statewide") or []
n_bulk = sum(1 for x in sd if x.get("discipline") and str(x.get("at") or "")[:16] == RA.BULK_CONFIRM_MINUTE)
check("the bulk filings are read from the file by their minute: at most the ruling's 1,309, never more", 0 < n_bulk <= 1309, n_bulk)

st = RA._stats(cards, flags, before)
rc = st["receipt_credit"]
check("stats carry the two scorings' counts, computed here the same way",
      rc["with"] == RA.score_counts(now) and rc["without"] == RA.score_counts(was) and st["score_counts"] == rc["with"]
      and rc["cards_up"] == len(up) and rc["cards_down"] == len(down) == 0, rc)
check("the count at 85 or better is the readiness tier's ready count", rc["with"]["at_85"] == st["faculty_readiness"]["ready"]
      and rc["with"]["needs_repair"] == st["faculty_readiness"].get("needs_repair", 0), (rc["with"], dict(st["faculty_readiness"])))
check("stats name the weight and the pinned minute", rc["ai_checked_weight"] == 0.75 and rc["bulk_confirm_minute"] == RA.BULK_CONFIRM_MINUTE)
check("each credited card is counted once, under one kind", sum(rc["credited"].values()) >= rc["cards_up"] > 0
      and set(rc["credited"]) == {"person", "ai_checked", "bulk_confirm"}, rc["credited"])
check("stats without a second scoring carry no receipt_credit (the card then says nothing)", "receipt_credit" not in RA._stats(cards, flags))

# The Commons status carries those stats to the card untouched (kb/_build_commons_status.py row_course).
import _build_commons_status as CS  # noqa: E402

with tempfile.TemporaryDirectory() as tmp:
    os.makedirs(os.path.join(tmp, "kb", "row_audit"))
    meta = {"_generated_at": "2026-12-16T00:00:00+00:00", "_faculty_weights": RA.FACULTY_WEIGHTS, "_field_state_score": RA.STATE_SCORE}
    with open(os.path.join(tmp, "kb", "row_audit", "latest.json"), "w", encoding="utf-8") as f:
        json.dump(dict(meta, stats=json.loads(json.dumps(st)), rows=[]), f)
    facts = CS.row_course(tmp)["facts"]
    check("the card's facts are the auditor's: ready, the count at 90 and the receipt credit",
          facts["ready"] == rc["with"]["at_85"] and facts["at_90"] == rc["with"]["at_90"] and facts["receipt_credit"] == json.loads(json.dumps(rc)), facts)
    with open(os.path.join(tmp, "kb", "row_audit", "latest.json"), "w", encoding="utf-8") as f:
        json.dump(dict(meta, stats=json.loads(json.dumps(RA._stats(before, flags))), rows=[]), f)
    old = CS.row_course(tmp)["facts"]
    check("an audit with no second scoring gives the card no receipt credit", old["receipt_credit"] is None and old["ready"] == rc["without"]["at_85"], old)

W, B = rc["with"], rc["without"]
check("the receipts lift the cards at 85 or better by more than half again (4,322 to 9,204 when measured)", W["at_85"] >= 1.5 * B["at_85"], (B, W))
check("and the cards at 90 or better, and fewer need repair", W["at_90"] > B["at_90"] and W["needs_repair"] <= B["needs_repair"], (B, W))
check("the bulk filings count as partial credit: most of the lift stops short of 90 (full credit put 8,016 of 9,954 there)",
      W["at_90"] < 0.7 * W["at_85"], (W["at_90"], W["at_85"]))


def at_weight(w):
    held = RA.STATE_SCORE["ai-checked"]
    RA.STATE_SCORE["ai-checked"] = w
    try:
        c, f, _ = RA.audit(with_before=False)
        return RA.score_counts(RA.best_scores(c, f))
    finally:
        RA.STATE_SCORE["ai-checked"] = held


W50, W80 = at_weight(0.50), at_weight(0.80)
check("more weight never scores fewer cards at 85 or better (0.50, 0.75, 0.80)", W50["at_85"] <= W["at_85"] <= W80["at_85"]
      and W50["at_85"] < W80["at_85"], (W50, W, W80))
check("at any weight the receipts score no fewer cards than none", W50["at_85"] >= B["at_85"] and W50["at_90"] >= B["at_90"], (B, W50))

# ── 4b. the measured figures, while the tree still holds that base and those receipts ──
# COBIx's rerun on origin/main 0109d887e8 (handoffs/20261216/rescore/evidence/cobix_rerun_on_main.json on
# cobix/handoff-20261216-rescore at 1ccd14cf24), reproduced by S819 on the same commit. The fingerprint is the base
# counts and every receipt as the auditor read it; a daily build that moves either reports "moved" and the relations
# above carry the guard.
MEASURED = {"counted": 15885, "without": {"at_85": 4322, "at_90": 2352, "needs_repair": 516},
            "with": {"at_85": 9204, "at_90": 4954, "needs_repair": 397}, "cards_up": 7980,
            "at_85_weight_0.50": 5913, "at_85_weight_0.80": 9543, "bulk_filings": 1309,
            "receipts_sha256": "bab7a197b6c1c2a3b4245bb1e90bdf7fdc5ff419d9438f5e33d568594dfe75b4"}
fields = {c["row_id"]: c["faculty_fields"]["discipline"] for c in cards}
digest = hashlib.sha256(json.dumps(sorted((i, f.get("receipt_class"), f.get("value")) for i, f in fields.items()
                                          if f.get("receipt_class")), ensure_ascii=False).encode("utf-8")).hexdigest()
same_tree = len(now) == MEASURED["counted"] and B == MEASURED["without"] and digest == MEASURED["receipts_sha256"]
if same_tree:
    check("⭐ the measured tree: 85 or better 4,322 to 9,204, 90 or better 2,352 to 4,954, needs repair 516 to 397",
          W == MEASURED["with"], W)
    check("the measured tree: 7,980 cards up, 0 down, 1,309 bulk filings",
          len(up) == MEASURED["cards_up"] and not down and n_bulk == MEASURED["bulk_filings"], (len(up), len(down), n_bulk))
    check("the measured tree: 5,913 at 85 or better at weight 0.50 and 9,543 at 0.80",
          W50["at_85"] == MEASURED["at_85_weight_0.50"] and W80["at_85"] == MEASURED["at_85_weight_0.80"], (W50, W80))
    check("the measured tree: KINE M1152 goes 0.80 to 0.96 on its keep ruling (the better of its two rows)",
          abs(was.get("KINE M1152", 0) - 0.80) < 0.005 and abs(now.get("KINE M1152", 0) - 0.96) < 0.005,
          (was.get("KINE M1152"), now.get("KINE M1152")))
else:
    print("  note the tree has moved since the measured base (0109d887e8): %d counted, without %s, with %s, %d up; "
          "the exact figures are not compared, the relations above are." % (len(now), B, W, len(up)))

fails = [r for r in results if not r[1]]
for name, ok, detail in results:
    print("  %s %s%s" % ("ok  " if ok else "FAIL", name, "" if ok or detail is None else "  -> %r" % (detail,)))
print("course_rescore_test.py: %d/%d checks passed%s" % (len(results) - len(fails), len(results),
                                                         "" if "same_tree" not in dir() or same_tree else " (measured figures not compared: the tree moved)"))
if "--digest" in sys.argv:
    print("receipts_sha256", digest)
sys.exit(1 if fails else 0)
