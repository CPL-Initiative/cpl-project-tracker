#!/usr/bin/env python3
"""The Commons Subjects rulings of 2026-12-16 (D1, D2, S1-S16): kb/_file_subjects_dec16_rulings.py, the migration it
writes, and the Subjects build's reading of a folded code's save.

WHAT THIS GUARDS (each a way a ruling would be lost, widened or misapplied):
  (1) S1-S16: all 16 rows, each keyed on its own local code (never another), 9 new saves, 3 titles added to the Dec 3
      saves, 4 live already; a new save on a code that folds onto another must set carry false;
  (2) the live rows: the committed read holds S4-S6 and S14 with the ruled title and common code;
  (3) D1: the rule (peers agree at 3 votes and 75%, the recommender on the same code) on a fixture, and the frozen list:
      every file row passes it, every disagreement is held, NDT is held by the record check;
  (4) the SQL: rebuilt from the CSVs it matches the committed files byte for byte; the runner reads an exact count of
      70; INSERT only under one cohort, ON CONFLICT DO NOTHING; the title UPDATE's guard; no person named in a value;
      the rollback deletes only the cohort; kb/migrations/.apply names the file;
  (5) the build: a folded-from row shows its own save (folded_to) while the mint's for_row still reads none there, a
      carry-false save stays on its own code, and the sync passes carry false through and writes nothing otherwise;
  (6) the committed titles file: HUMAN reads COUN, DEISLTK, DIESEL, HLTHHOC and AD ST read their Dec 3 saves;
  (7) D2: with every row this filing writes applied to the committed read, the pile mint plan holds as many
      shell-title courses as the committed held list (1,337 at filing), Santiago Canyon AME "Period 1" among them,
      and no shell title is decided.
Run: python3 tests/subjects_dec16_rulings_test.py
"""
import copy
import csv
import json
import os
import re
import sys
import tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, os.path.join(ROOT, "kb"))
sys.path.insert(0, os.path.join(ROOT, "scripts"))
import _file_subjects_dec16_rulings as F  # noqa: E402
import subject_decisions as sd  # noqa: E402
import _sync_subject_decisions as sync  # noqa: E402
import supabase_migrate as M  # noqa: E402

FAILS = []


def check(name, cond, why=None):
    print(("PASS " if cond else "FAIL ") + name + ("" if cond or why is None else "  [%s]" % (why,)))
    if not cond:
        FAILS.append(name)


def text(rel):
    with open(os.path.join(ROOT, rel), encoding="utf-8") as f:
        return f.read()


def refused(fn, *a):
    try:
        fn(*a)
    except SystemExit as e:
        return str(e)
    return None


# ── (1) S1-S16 ────────────────────────────────────────────────────────────────
s_rows = F.read_csv(F.S_CSV)
ins, add, live = F.s_plan()
check("(1) the CSV holds S1-S16, one row each", [r["item"] for r in s_rows] == ["S%d" % i for i in range(1, 17)])
check("(1) 9 new saves, 3 titles added, 4 live", (len(ins), len(add), len(live)) == (9, 3, 4))
check("(1) every key names the row's own local code (local codes never change)",
      all(e["course_id"] == "SUBJ:%s|%s|%s" % (e["slug"], e["code"], e["band"]) for e in ins + add + live))
check("(1) S10 HUMAN takes COUN, S11 H ED keeps ATTR, S13 ACR keeps AUTB",
      {e["item"]: e["common_code"] for e in ins + add}.get("S10") == "COUN"
      and {e["item"]: e["common_code"] for e in add}.get("S11") == "ATTR"
      and {e["item"]: (e["local_title"], e["common_code"]) for e in ins}.get("S13") == ("Automotive Collision Repair", "AUTB"))
nocarry = sorted(e["item"] for e in ins if not e["carry"])
check("(1) the three saves on folding codes name their own row only (S2, S15, S16)", nocarry == ["S15", "S16", "S2"], nocarry)
bad = [dict(r) for r in s_rows]
for r in bad:
    if r["item"] == "S2":
        r["carry"] = ""
check("(1) a new save on a folding code without carry false is refused",
      "carry false" in (refused(F.s_plan, bad) or ""))
bad2 = [dict(r) for r in s_rows]
bad2[0]["common_code"] = "ZZZZ"
check("(1) a common code the canonical file does not hold is refused", "canonical" in (refused(F.s_plan, bad2) or ""))

# ── (2) the live rows ──────────────────────────────────────────────────────────
status = json.loads(text(F.STATUS))
held = {d["key"]: d for d in status.get("decisions") or []}
check("(2) S4-S6 and S14 are live in the committed read with the ruled title and common code",
      all(held.get(e["course_id"]) and held[e["course_id"]]["local_title"] == e["local_title"]
          and held[e["course_id"]]["common_code"] == e["common_code"] for e in live),
      [e["item"] for e in live if not held.get(e["course_id"])])
# Applied on 2026-12-17: once the nightly sync reads it back, each titled save carries the ruled title.
check("(2) the three titled saves hold the ruled common code, and no title or the ruled one, in the committed read",
      all(held.get(e["course_id"]) and held[e["course_id"]]["common_code"] == e["common_code"]
          and (held[e["course_id"]]["local_title"] or e["local_title"]) == e["local_title"] for e in add))

# ── (3) D1 ────────────────────────────────────────────────────────────────────
fixture = {"codes": [
    {"code": "AGREE", "class": "peers", "peers": {"votes": 4, "lead": "CHEM", "share": 1.0},
     "recommend": {"common": "CHEM", "discipline": "Chemistry", "confidence": 0.9}, "courses": 3, "colleges": [["A", 3]]},
    {"code": "DIFFER", "class": "peers", "peers": {"votes": 5, "lead": "WEXP", "share": 0.8},
     "recommend": {"common": "BUSI", "discipline": "Business", "confidence": 0.4}, "courses": 2, "colleges": [["A", 2]]},
    {"code": "FEW", "class": "titles", "peers": {"votes": 2, "lead": "CHEM", "share": 1.0},
     "recommend": {"common": "CHEM", "discipline": "Chemistry", "confidence": 0.9}, "courses": 1, "colleges": [["A", 1]]},
    {"code": "SPLIT", "class": "peers_split", "peers": {"votes": 9, "lead": "CHEM", "share": 0.6},
     "recommend": {"common": "CHEM", "discipline": "Chemistry", "confidence": 0.5}, "courses": 1, "colleges": [["A", 1]]},
    {"code": "DONE", "class": "settled", "filing": {"common": "CHEM"}, "peers": {"votes": 9, "lead": "CHEM", "share": 1.0},
     "recommend": {"common": "CHEM", "discipline": "Chemistry", "confidence": 1.0}, "courses": 1, "colleges": [["A", 1]]},
    {"code": "NDT", "class": "peers", "peers": {"votes": 4, "lead": "DENT", "share": 0.75},
     "recommend": {"common": "DENT", "discipline": "Dental Technology", "confidence": 0.2}, "courses": 1, "colleges": [["A", 1]]},
]}
got = {r["code"]: r["verdict"] for r in F.d1_rows(fixture)}
check("(3) D1 files where peers and recommender agree, holds a disagreement and the record-check code, skips the rest",
      got == {"AGREE": "file", "DIFFER": "hold", "NDT": "hold"}, got)
d1 = F.read_csv(F.D1_CSV)
files = [r for r in d1 if r["verdict"] == "file"]
check("(3) every frozen file row: the recommender and the peers on one code, 3+ votes, 75%+",
      all(r["recommend"] == r["peer_lead"] == r["common_code"] and int(r["peer_votes"]) >= 3
          and float(r["peer_share"]) >= 0.75 for r in files))
check("(3) every frozen hold row is a disagreement or a record-check hold",
      all(r["recommend"] != r["peer_lead"] or r["code"] in F.RECORD_CHECK_HOLDS for r in d1 if r["verdict"] == "hold"))
check("(3) 58 filed and 68 held at filing (59 agreed, NDT held by the record check)",
      (len(files), len(d1) - len(files)) == (58, 68), (len(files), len(d1) - len(files)))
filings, holds = F.d1_plan()
check("(3) a filing's value is the discipline whose canonical SUBJ is the agreed code",
      all(F.canon()[0].get(f["value"]) == f["common_code"] for f in filings))

# ── (4) the SQL ───────────────────────────────────────────────────────────────
outs = F.outputs()
check("(4) the committed SQL, rollback and receipt rebuild byte for byte", all(text(k) == v for k, v in outs.items()),
      [k for k, v in outs.items() if text(k) != v])
fwd, rb = text(F.FORWARD), text(F.ROLLBACK)
decl, _maxes, why = M.declarations(fwd)
check("(4) the runner reads an exact count of 70 on public.kb_curation and no max",
      decl == {("public", "kb_curation"): 70} and not M.max_tables(fwd) and why is None, (decl, why))
check("(4) one INSERT, ON CONFLICT (course_id, field) DO NOTHING, every row under the cohort",
      fwd.count("insert into public.kb_curation") == 1 and "on conflict (course_id, field) do nothing;" in fwd
      and len(re.findall(r"^  \('.*, 'subjects-dec16@bot'\),?$", fwd, re.M)) == len(re.findall(r"^  \('", fwd, re.M)) == 67)
check("(4) the title UPDATE carries every guard clause and never writes common_code",
      all(g in fwd for g in F.GUARD) and "'common_code', v." not in fwd)
check("(4) no person is named in a written value", not re.search(r"\b(Sam|Ashley|Jessica|Malone)\b", fwd))
check("(4) no DELETE, TRUNCATE or DROP in the forward file", not re.search(r"\b(delete|truncate|drop)\b", fwd, re.I))
check("(4) the rollback deletes only the cohort's rows",
      "delete from public.kb_curation where reviewer_email = 'subjects-dec16@bot'" in rb and rb.count("delete from") == 1)
undo = re.findall(r"^    \('(SUBJ:[^']*)', '[^']*', ('false'|'true'|null)\),?$", rb, re.M)
check("(4) the rollback puts back each titled save's prior title_generated instead of dropping it",
      len(undo) == 3 and all(c in F.PRIOR_TITLE_GENERATED and g == F.prior_gen_sql(c) for c, g in undo)
      and "|| jsonb_build_object('title_generated', v.prior_gen::jsonb)" in rb, undo)
trig = M.parse_trigger(text("kb/migrations/.apply"))


def _not_yet_applied(path):
    """A migration filed before this one but applied after it (S833, #5028: #5013's Dec 16 file went to the pointer
    on Dec 17, after this file). Its receipt beside it says it is not applied; a file name alone cannot tell."""
    rec = (path or "")[:-len(".sql")] + "_receipt.json" if (path or "").endswith(".sql") else ""
    try:
        r = json.loads(text(rec))
    except Exception:
        return False
    status = str((r.get("apply") or {}).get("status") or r.get("status") or "")
    return bool(status) and not status.lower().startswith("applied")


def _applied_at(path):
    """When a migration's receipt says it applied ("applied": {"at": ...} or a status "APPLIED YYYY-MM-DD HH:MMZ"),
    as a sortable "YYYY-MM-DDTHH:MM" string, or "" when the receipt does not say."""
    rec = (path or "")[:-len(".sql")] + "_receipt.json" if (path or "").endswith(".sql") else ""
    try:
        r = json.loads(text(rec))
    except Exception:
        return ""
    at = str((r.get("applied") or {}).get("at") or "") if isinstance(r.get("applied"), dict) else ""
    if not at:
        st = str((r.get("apply") or {}).get("status") or r.get("status") or "")
        m = re.match(r"\s*APPLIED\s+(\d{4}-\d{2}-\d{2})[ T](\d{2}:\d{2})", st, re.I)
        at = (m.group(1) + "T" + m.group(2)) if m else ""
    return at.replace(" ", "T")[:16]


def _applied_after_forward(path):
    """An earlier-dated migration applied after this one (S835: #5035 applied the Dec 16 coordinator file at
    2026-12-17 20:13Z, after this file's 04:16Z, and the pointer still names it). Both receipts carry the time."""
    a, f = _applied_at(path), _applied_at(F.FORWARD)
    return bool(a and f and a > f)


check("(4) kb/migrations/.apply names this file, a later migration, or an earlier one not yet applied or applied after it",
      trig.get("file") == F.FORWARD or (trig.get("file") or "") > F.FORWARD or _not_yet_applied(trig.get("file"))
      or _applied_after_forward(trig.get("file")), trig)

# ── (5) the build reads a folded code's save ──────────────────────────────────
canon_doc = json.loads(text(F.CANONICAL))
doc = {"decisions": [
    {"key": "SUBJ:los_angeles_trade_technical|DEISLTK|whole", "local_title": "Diesel and Related Technology",
     "common_code": "DIES", "who": "x", "at": "2026-12-03"},
    {"key": "SUBJ:los_angeles_mission|BIOL|whole", "local_title": "Anatomy", "common_code": "BIOL", "carry": False,
     "who": "x", "at": "2026-12-17"}]}
D = sd.Decisions(doc, canon_doc, sd.read_slugs(ROOT), sd.nc_codes_table())
r, by = D.resolve("los_angeles_trade_technical", "DEISLTK", "whole")
check("(5) a folded-from row shows its own save, naming the code it carried to",
      by == "subject_decision" and r and r["folded_to"] == "DIESLTK" and r["common_code"] == "DIES", r)
check("(5) the mint still reads the carried save on the fold target only",
      D.for_row("los_angeles_trade_technical", "DEISLTK", "whole") is None
      and (D.for_row("los_angeles_trade_technical", "DIESLTK", "whole") or {}).get("common_code") == "DIES")
r2, _ = D.resolve("los_angeles_mission", "BIOLOGY", "credit")
check("(5) a carry-false save never reaches the fold target (BIOLOGY keeps its own title)",
      not (r2 and r2.get("local_title") == "Anatomy"), r2)
check("(5) a carry-false save stands on its own code",
      (D.for_row("los_angeles_mission", "BIOL", "whole") or {}).get("local_title") == "Anatomy")
slugs = sd.read_slugs(ROOT)
row = lambda v: {"course_id": "SUBJ:cypress|ACR|credit", "field": sd.FIELD, "value": json.dumps(v),
                 "reviewed_at": "2026-12-17T00:00:00", "reviewer_label": "subjects-dec16@bot"}
a = sync.shape([row({"common_code": "AUTB", "carry": False})], slugs=slugs)["decisions"][0]
b = sync.shape([row({"common_code": "AUTB"})], slugs=slugs)["decisions"][0]
check("(5) the sync passes carry false through, and writes no carry key otherwise",
      a.get("carry") is False and "carry" not in b, (a, b))

# ── (6) the committed titles file ─────────────────────────────────────────────
titles = json.loads(text("kb/status/local_subject_titles.json"))
cols = titles["columns"]
rows = {(c["slug"], r[0]): r for c in titles["colleges"] for r in c["rows"]}
ic, idec, iname = cols.index("common"), cols.index("decision"), cols.index("printed_name")
want = {("allan_hancock", "HUMAN"): ("COUN", None, "HUSV"),
        ("los_angeles_trade_technical", "DEISLTK"): ("DIES", "Diesel and Related Technology", "DIESLTK"),
        ("los_angeles_trade_technical", "DIESEL"): ("DIES", "Diesel and Related Technology", "DIESLTK"),
        ("los_angeles_trade_technical", "HLTHHOC"): ("HTEC", "Health Occupations", "HLTHOCC"),
        ("glendale_community", "AD ST"): ("COUN", "Addiction Studies", "ADST")}
# A folded-from code whose courses the COCI Lookup now files wholly under the target (Hancock HUMAN under HUSV, the
# S835 lookup refresh) has no row of its own; then the target row must read the same common subject.
def _off(k, cm, t, to):
    if not rows.get(k):
        tgt = rows.get((k[0], to))
        return not tgt or tgt[ic] != cm
    return rows[k][ic] != cm or (t and rows[k][iname] != t) or (rows[k][idec] or {}).get("folded_to") != to
miss = [k for k, (cm, t, to) in want.items() if _off(k, cm, t, to)]
check("(6) the folded-from rows read their own saves (HUMAN is COUN, not HUMA)", not miss, miss)

# ── (7) D2: the shell titles stay held ────────────────────────────────────────
pm_rows = [{"course_id": e["course_id"], "field": e["field"], "value": e["value"], "reviewed_at": "2026-12-17T00:00:00",
            "reviewer_label": F.COHORT} for e in ins + filings]
new = sync.shape(pm_rows, slugs=slugs)
after = copy.deepcopy(status)
after["decisions"] = (after.get("decisions") or []) + new["decisions"]
after["statewide"] = (after.get("statewide") or []) + new["statewide"]
for d in after["decisions"]:
    for e in add:
        if d["key"] == e["course_id"]:
            d["local_title"], d["title_generated"] = e["local_title"], True
# A decision on the shell titles' own code, so the hold is tested where a decision could reach it.
sc_slug = sd.slugs_by_college(ROOT).get(sd.college_key("Santiago Canyon College"))
after["decisions"].append({"key": "SUBJ:%s|AME|credit" % sc_slug, "college": sc_slug, "code": "AME", "band": "credit",
                           "local_title": "Aviation Maintenance", "common_code": "AVIA", "who": "test", "at": "2026-12-17"})
check("(7) the probe decision names a canonical common code", "AVIA" in F.canon()[1] and bool(sc_slug), sc_slug)
check("(7) every row this filing writes reads back through the sync",
      len(new["decisions"]) == len(ins) and len(new["statewide"]) == len(filings) and not new.get("unreadable"))
import _pile_mint_dryrun as pm  # noqa: E402
with tempfile.TemporaryDirectory() as tmp:
    p = os.path.join(tmp, "subject_decisions.json")
    with open(p, "w", encoding="utf-8") as f:
        json.dump(after, f)
    inp = pm.load_inputs()
    inp["subject_decisions"] = sd.load(ROOT, inp["canon_doc"], path=p)
    plan = pm.compute_plan(inp, "2026-12-17")
shell = plan["held"]["shell_title_no_convention"]
committed_shell = json.loads(text("kb/status/held_subject_codes.json"))["totals"]["by_reason"].get("shell_title_no_convention")
check("(7) D2: every shell-title course stays held (%s held, the committed list %s)" % (len(shell), committed_shell),
      len(shell) == committed_shell and committed_shell >= 1337)
check("(7) D2: Santiago Canyon AME 021 Period 1 stays held",
      any(h["college"].startswith("Santiago Canyon") and h["subject"] == "AME" and h["title"] == "Period 1" for h in shell))
check("(7) D2: no shell title is decided", not any(pm.shell_pattern(r.get("title")) for r in plan.get("decided") or []))

print("\n%d failed" % len(FAILS) if FAILS else "\nall passed")
sys.exit(1 if FAILS else 0)
