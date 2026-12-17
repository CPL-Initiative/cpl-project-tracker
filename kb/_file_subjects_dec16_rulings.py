#!/usr/bin/env python3
"""File the Commons Subjects rulings of 2026-12-16 (D1, D2, S1-S16) as kb_curation rows: the forward SQL, its rollback
and its receipt.

WHY. The program lead approved the Dec 16 Commons rulings for Subjects, relayed to this work (Grok Build). The rulings
are committed at docs/notes/subjects-rulings-2026-12-16.md; this filer reads two committed CSVs and nothing else:
  kb/reference/subjects_rulings_2026-12-16.csv   S1-S16, the 16 "Subject titles to check", approved as recommended;
  kb/reference/subjects_d1_peer_votes_2026-12-16.csv  D1, frozen from kb/status/statewide_subject_codes.json by
      --freeze: every code no person has filed whose peers agree (3 or more votes, 75% or more on one common code).
      verdict file where the recommender's call is that same code, hold where it is another (the disagreements stay
      for a person).
D2 writes nothing: the 1,337 shell-title courses stay held (kb/_pile_mint_dryrun.py gives a shell title no decision),
and tests/subjects_dec16_rulings_test.py proves none of these rows releases one.

THE ROWS, one write each, in one file, one transaction:
  1. a guarded UPDATE adds local_title, title_generated and title_added ({by, at, source}) to the three S rows whose
     Dec 3 save holds the common code and no title (S9 GEOGR, S10 HUMAN, S11 H ED), only where the stored value still
     has no title, its common_code is the CSV's, and no title_added is there. It never writes common_code;
  2. an INSERT files the CSV's insert rows (S1-S3, S7, S8, S12, S13, S15, S16) as subject_decision saves:
     SUBJ:<slug>|<code>|<band>, value {local_title, common_code, title_generated, decided_at, source, and "carry":
     false where the code folds onto another (kb/subject_decisions.py: such a save names its own row only, so LA
     Mission BIOL's "Anatomy" never retitles BIOLOGY)};
  3. an INSERT files D1's file rows as statewide filings: course_id _SUBJ_DISC::<CODE>, field
     subject_discipline_confirm, value the MQ discipline of the agreed common code (the Local subjects List's shape).
Both INSERTs run under one cohort, reviewer_email subjects-dec16@bot, ON CONFLICT (course_id, field) DO NOTHING. The
live rows S4-S6 and S14 (the Dec 3 saves) take no write: the receipt names them and the test checks the committed read
holds them.

THE DECLARED COUNT is exact (one write per row); a guarded UPDATE cannot ride a `max` (scripts/supabase_migrate.py). A
row that takes no write (the live table moved since the read) rolls the whole file back with nothing written; refile
from a fresh read. The runner's backup table holds each updated row byte for byte.

No person is named in any value (neutral wording on public surfaces): the saves carry no decided_by, so the sync
(kb/_sync_subject_decisions.py) shows the cohort id. No clock is read; the same CSVs write the same bytes.

  python3 kb/_file_subjects_dec16_rulings.py            write the SQL, the rollback and the receipt from the CSVs
  python3 kb/_file_subjects_dec16_rulings.py --freeze   rewrite the D1 CSV from kb/status/statewide_subject_codes.json
  python3 kb/_file_subjects_dec16_rulings.py --check    exit 1 if a written file differs from what the CSVs give
"""
import csv
import io
import json
import os
import sys
from collections import Counter

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)
import subject_decisions as sd  # noqa: E402
from _file_subjects_college_saves import dumps, rows_md5, sql_text  # noqa: E402  (S761's helpers, one copy)

S_CSV = "kb/reference/subjects_rulings_2026-12-16.csv"
D1_CSV = "kb/reference/subjects_d1_peer_votes_2026-12-16.csv"
NOTE = "docs/notes/subjects-rulings-2026-12-16.md"
STATEWIDE = "kb/status/statewide_subject_codes.json"
CANONICAL = "kb/discipline_canonical_subj4.json"
STATUS = "kb/status/subject_decisions.json"
FORWARD = "kb/migrations/2026-12-17_subjects_dec16_rulings.sql"
ROLLBACK = "kb/migrations/2026-12-17_subjects_dec16_rulings_rollback.sql"
RECEIPT = "kb/migrations/2026-12-17_subjects_dec16_rulings_receipt.json"
COHORT = "subjects-dec16@bot"
DECIDED_AT = "2026-12-16"
SOURCE = "the Commons Subjects rulings of 2026-12-16, approved as recommended; %s" % NOTE
ACTIONS = ("insert", "add_title", "live")
PEER_AGREE, PEER_VOTES = 0.75, 3
D1_COLUMNS = ["code", "verdict", "common_code", "discipline", "peer_lead", "peer_votes", "peer_share", "recommend",
              "recommend_confidence", "class", "courses", "colleges", "note"]
# Codes where the peers and the recommender agree and the course records say the call is wrong (the Collection rules'
# show-me-first check): held for a person with the reason, never filed.
RECORD_CHECK_HOLDS = {
    "NDT": ("its courses are neurodiagnostic (Basic Electroencephalography, at Orange Coast and Sacramento City), "
            "not Dental Technology; held for a person"),
}

# Each titled save's title_generated before the forward file ran, read live on 2026-12-17; the rollback puts it back.
# A save missing here had no such key, and the rollback strips it.
PRIOR_TITLE_GENERATED = {
    "SUBJ:allan_hancock|GEOGR|credit": False,
    "SUBJ:allan_hancock|HUMAN|credit": False,
    "SUBJ:college_of_marin|H ED|credit": False,
}


APPLIED = {
    "run": 49974080258, "at": "2026-12-17T04:16:01Z", "merge_commit": "093ecced3e2be09d785e390ca1c37c83930c8ce6",
    "runner_receipt": "kb/receipts/migration_subjects_dec16_rulings_49974080258.json",
    "backup_table": "public.kb_curation_backup_m20261217041601",
    "live_check": {"at": "2026-12-17T04:24:01Z", "query": "the read-back select at the end of the forward file",
                   "result": {"saves": 9, "filings": 58, "titled": 3},
                   "note": "statewide filings in kb_curation went from 1,320 before the apply to 1,378"},
}


def prior_gen_sql(course_id):
    if course_id not in PRIOR_TITLE_GENERATED:
        return "null"
    return sql_text(json.dumps(PRIOR_TITLE_GENERATED[course_id]))
# The guard every title UPDATE carries, one clause per line, so the test can name each.
GUARD = (
    "k.field = %s" % sql_text(sd.FIELD),
    "k.course_id = v.course_id",
    "coalesce(k.value::jsonb->>'local_title', '') = ''",
    "k.value::jsonb->>'common_code' = v.read_common",
    "k.value::jsonb->'title_added' is null",
    "k.reviewer_email is distinct from %s" % sql_text(COHORT),
)
TITLE_ADDED = {"by": COHORT, "at": DECIDED_AT, "source": SOURCE}


def refuse(why):
    raise SystemExit("REFUSED: " + why)


def read_json(rel):
    with open(os.path.join(ROOT, rel), encoding="utf-8") as f:
        return json.load(f)


def read_csv(rel):
    with open(os.path.join(ROOT, rel), encoding="utf-8", newline="") as f:
        return list(csv.DictReader(f))


def canon():
    """{discipline: canonical SUBJ} and the set of common codes a save may name."""
    disc = {k: v.get("canonical_subj4") for k, v in read_json(CANONICAL).get("disciplines", {}).items()
            if v.get("canonical_subj4")}
    return disc, set(disc.values()) | sd.language_codes(ROOT)


# ── D1: the peer vote and the recommender ────────────────────────────────────
def d1_rows(statewide):
    """Every code no person filed whose peers agree, verdict file (the recommender agrees) or hold (it does not)."""
    out = []
    for c in statewide.get("codes") or []:
        if c.get("class") == "settled" or c.get("filing"):
            continue
        p = c.get("peers") or {}
        if (p.get("votes") or 0) < PEER_VOTES or (p.get("share") or 0) < PEER_AGREE or not p.get("lead"):
            continue
        rec = c.get("recommend") or {}
        agree = rec.get("common") == p["lead"]
        held = RECORD_CHECK_HOLDS.get(c["code"]) if agree else None
        out.append({"code": c["code"], "verdict": "file" if agree and not held else "hold",
                    "note": ("record check: " + held) if held else ("" if agree else "the recommender reads another code"),
                    "common_code": p["lead"], "discipline": rec.get("discipline") if agree else "",
                    "peer_lead": p["lead"], "peer_votes": str(p["votes"]), "peer_share": "%.4f" % p["share"],
                    "recommend": rec.get("common") or "", "recommend_confidence": "%.3f" % (rec.get("confidence") or 0),
                    "class": c.get("class") or "", "courses": str(c.get("courses") or 0),
                    "colleges": str(len(c.get("colleges") or []))})
    return sorted(out, key=lambda r: (r["verdict"], r["code"]))


def d1_csv_text(rows):
    buf = io.StringIO()
    w = csv.DictWriter(buf, fieldnames=D1_COLUMNS, lineterminator="\n")
    w.writeheader()
    for r in rows:
        w.writerow(r)
    return buf.getvalue()


# ── the plan ─────────────────────────────────────────────────────────────────
def s_plan(rows=None):
    """(inserts, title adds, live): the S rows by action, each checked against its key and the canonical codes."""
    rows = read_csv(S_CSV) if rows is None else rows
    _disc, allowed = canon()
    ins, add, live, seen = [], [], [], set()
    for r in rows:
        cid = "%s%s|%s|%s" % (sd.PREFIX, r["slug"], r["code"], r["band"])
        k = sd.parse_key(cid)
        if not k or (k[0], k[1], k[2]) != (r["slug"], r["code"], r["band"]) or r["band"] not in sd.BANDS:
            refuse("%s does not read as SUBJ:<slug>|<code>|<credit or whole>" % cid)
        if cid in seen:
            refuse("two rows give the key %s" % cid)
        seen.add(cid)
        common, title = (r.get("common_code") or "").strip().upper(), (r.get("local_title") or "").strip()
        if not common or common not in allowed:
            refuse("%s: %r is not a canonical SUBJ in %s" % (cid, common, CANONICAL))
        if not title:
            refuse("%s: every S ruling names a title" % cid)
        if r.get("action") not in ACTIONS:
            refuse("%s: the action %r is not one of %s" % (cid, r.get("action"), ", ".join(ACTIONS)))
        carry = (r.get("carry") or "").strip().lower()
        if carry not in ("", "false"):
            refuse("%s: carry is blank or false, got %r" % (cid, carry))
        folds = sd.code_key(sd.base_code(r["slug"], r["code"])) != sd.code_key(r["code"])
        if r["action"] == "insert" and folds and carry != "false":
            refuse("%s folds onto %s: a new save there must set carry false, or it retitles that code"
                   % (cid, sd.base_code(r["slug"], r["code"])))
        gen = (r.get("title_generated") or "").strip().lower() == "true"
        e = {"course_id": cid, "item": r["item"], "slug": r["slug"], "code": r["code"], "band": r["band"],
             "local_title": title, "common_code": common, "title_generated": gen, "carry": carry != "false",
             "folds_to": sd.base_code(r["slug"], r["code"]) if folds else None}
        if r["action"] == "insert":
            value = {"local_title": title, "common_code": common, "title_generated": gen, "decided_at": DECIDED_AT,
                     "source": SOURCE + " (%s)" % r["item"]}
            if carry == "false":
                value["carry"] = False
            e.update(field=sd.FIELD, value=dumps(value))
            ins.append(e)
        elif r["action"] == "add_title":
            add.append(e)
        else:
            live.append(e)
    return ins, add, live


def d1_plan(rows=None):
    """(filings, holds): D1's file rows as statewide filings, each discipline the one whose canonical SUBJ is the
    agreed code; and the hold rows, filed nowhere."""
    rows = read_csv(D1_CSV) if rows is None else rows
    disc, _allowed = canon()
    out, holds, seen = [], [], set()
    for r in rows:
        if r["verdict"] == "hold":
            holds.append(r)
            continue
        if r["code"] in RECORD_CHECK_HOLDS:
            refuse("%s: the record check holds it (%s)" % (r["code"], RECORD_CHECK_HOLDS[r["code"]]))
        if r["verdict"] != "file":
            refuse("%s: the verdict %r is not file or hold" % (r["code"], r["verdict"]))
        if r["recommend"] != r["peer_lead"] or r["common_code"] != r["peer_lead"]:
            refuse("%s: a file row needs the recommender and the peers on one code" % r["code"])
        if float(r["peer_share"]) < PEER_AGREE or int(r["peer_votes"]) < PEER_VOTES:
            refuse("%s: the peers do not agree (%s votes, share %s)" % (r["code"], r["peer_votes"], r["peer_share"]))
        if disc.get(r["discipline"]) != r["common_code"]:
            refuse("%s: the discipline %r is not the one whose canonical SUBJ is %s" % (r["code"], r["discipline"],
                                                                                         r["common_code"]))
        cid = sd.STATEWIDE_PREFIX + r["code"]
        if cid in seen:
            refuse("two rows give the key %s" % cid)
        seen.add(cid)
        out.append({"course_id": cid, "field": sd.STATEWIDE_FIELD, "value": r["discipline"], "code": r["code"],
                    "common_code": r["common_code"], "courses": int(r["courses"])})
    return out, holds


def update_sql(add):
    if not add:
        return ""
    vals = ["    (%s, %s, %s, %s)" % (sql_text(e["course_id"]), sql_text(e["common_code"]), sql_text(e["local_title"]),
                                     "true" if e["title_generated"] else "false") for e in add]
    return ("update public.kb_curation k\n"
            "   set value = (k.value::jsonb || jsonb_build_object('local_title', v.title, 'title_generated', v.gen,\n"
            "                'title_added', %s::jsonb))::text\n"
            "  from (values\n%s\n  ) as v(course_id, read_common, title, gen)\n"
            " where %s;\n" % (sql_text(dumps(TITLE_ADDED)), ",\n".join(vals), "\n   and ".join(GUARD)))


def render(ins, add, live, filings, holds):
    n = len(ins) + len(add) + len(filings)
    rows = ins + filings
    head = [
        "-- declared-rows: public.kb_curation %d" % n,
        "-- The Commons Subjects rulings of 2026-12-16 (D1, S1-S16; D2 writes nothing), as kb_curation rows.",
        "-- Written by kb/_file_subjects_dec16_rulings.py from %s and %s (the note %s)." % (S_CSV, D1_CSV, NOTE),
        "-- Exact count %d, one write per row:" % n,
        "--   %d guarded UPDATEs add the approved title to a Dec 3 save that holds the code and no title (%s);" % (
            len(add), ", ".join(e["item"] for e in add)),
        "--   %d INSERTs file the S rows with no save yet (%s), as subject_decision;" % (
            len(ins), ", ".join(e["item"] for e in ins)),
        "--   %d INSERTs file D1's peer-agreed codes as statewide filings (_SUBJ_DISC::<CODE>); %d disagreements held." % (
            len(filings), len(holds)),
        "-- Live already, no write: %s (the Dec 3 saves)." % ", ".join(e["item"] for e in live),
        "-- INSERT rows md5 %s, under one cohort, reviewer_email %s, ON CONFLICT DO NOTHING. The UPDATE adds only" % (
            rows_md5(rows), COHORT),
        "-- local_title, title_generated and title_added, never common_code. A max cannot carry an UPDATE",
        "-- (scripts/supabase_migrate.py), so the count is exact: where the live table differs from the read, a row takes",
        "-- no write and the runner rolls the whole file back with nothing written; refile from a fresh read.",
        "-- Applies from main through kb/migrations/.apply (supabase-migrate.yml) once the PR merges.",
        "-- Privacy (Rule 10 a3): a college slug, a subject code, a title, a common code or an MQ discipline per row, and",
        "-- the cohort id; no student or staff detail. kb/governance_surface_map.json maps both fields to DR-25.",
        "-- RECEIPT: %s" % RECEIPT,
        "-- ROLLBACK: %s" % ROLLBACK,
        "",
    ]
    vals = ["  (%s, %s, %s, %s)" % (sql_text(r["course_id"]), sql_text(r["field"]), sql_text(r["value"]),
                                    sql_text(COHORT)) for r in rows]
    body = (update_sql(add) + "\ninsert into public.kb_curation (course_id, field, value, reviewer_email) values\n"
            + ",\n".join(vals) + "\non conflict (course_id, field) do nothing;\n")
    tail = ("\n-- Read back (expect saves %d, filings %d, titled %d):\n"
            "select json_build_object(\n"
            "  'saves', count(*) filter (where reviewer_email = %s and field = %s),\n"
            "  'filings', count(*) filter (where reviewer_email = %s and field = %s),\n"
            "  'titled', count(*) filter (where field = %s and value::jsonb->'title_added'->>'by' = %s))\n"
            "from public.kb_curation where field in (%s, %s);\n"
            % (len(ins), len(filings), len(add), sql_text(COHORT), sql_text(sd.FIELD), sql_text(COHORT),
               sql_text(sd.STATEWIDE_FIELD), sql_text(sd.FIELD), sql_text(COHORT), sql_text(sd.FIELD),
               sql_text(sd.STATEWIDE_FIELD)))
    forward = "\n".join(head) + "\n" + body + tail
    strip = ""
    if add:
        strip = ("update public.kb_curation k\n"
                 "   set value = (case when v.prior_gen is null\n"
                 "                     then k.value::jsonb - 'local_title' - 'title_generated' - 'title_added'\n"
                 "                     else (k.value::jsonb - 'local_title' - 'title_added')\n"
                 "                          || jsonb_build_object('title_generated', v.prior_gen::jsonb) end)::text\n"
                 "  from (values\n%s\n  ) as v(course_id, title, prior_gen)\n"
                 " where k.field = %s and k.course_id = v.course_id\n"
                 "   and k.value::jsonb->'title_added'->>'by' = %s and k.value::jsonb->>'local_title' = v.title;\n"
                 % (",\n".join("    (%s, %s, %s)" % (sql_text(e["course_id"]), sql_text(e["local_title"]),
                                                    prior_gen_sql(e["course_id"])) for e in add),
                    sql_text(sd.FIELD), sql_text(COHORT)))
    rollback = (
        "-- declared-rows: public.kb_curation %d\n"
        "-- Rollback of %s. Per docs/reference/data_write_rollback.md, read live first and hold out any row changed\n"
        "-- since the apply, then set the count to the rows this will touch. It strips local_title and title_added from\n"
        "-- the %d saves the forward file titled (where the title is still the one it added) and puts back each save's\n"
        "-- Dec 3 title_generated, read live on 2026-12-17; the runner's backup table, named in the apply receipt, holds\n"
        "-- the byte-exact text. It deletes the cohort's %d inserts (%d saves, %d statewide filings); a row a person\n"
        "-- saved under the same key stays.\n"
        "%s"
        "delete from public.kb_curation where reviewer_email = %s\n"
        "  and field in (%s, %s);\n"
        % (n, FORWARD, len(add), len(rows), len(ins), len(filings), strip, sql_text(COHORT), sql_text(sd.FIELD),
           sql_text(sd.STATEWIDE_FIELD)))
    return forward, rollback


def receipt(ins, add, live, filings, holds):
    n = len(ins) + len(add) + len(filings)
    return {
        "_what": ("Receipt for %s: the Commons Subjects rulings of 2026-12-16. %d kb_curation writes, one each: %d "
                  "guarded title UPDATEs, %d subject_decision INSERTs and %d statewide filings under one cohort; "
                  "%d D1 disagreements held; D2 writes nothing." % (FORWARD, n, len(add), len(ins), len(filings),
                                                                    len(holds))),
        "migration": FORWARD, "rollback": ROLLBACK, "filer": "kb/_file_subjects_dec16_rulings.py",
        "source_csvs": [S_CSV, D1_CSV], "source_note": NOTE, "table": "public.kb_curation",
        "cohort_reviewer_email": COHORT, "decided_at": DECIDED_AT, "status": "applied", "applied": APPLIED,
        "declared_rows": "-- declared-rows: public.kb_curation %d (exact: one write per row)" % n,
        "rows_md5": rows_md5(ins + filings),
        "rows_md5_rule": "md5 of each INSERT row's course_id, a tab and its value, joined by newline, in course_id order",
        "s_rulings": {
            "insert": [{"item": e["item"], "key": e["course_id"], "local_title": e["local_title"],
                        "common_code": e["common_code"], "carry": e["carry"], "folds_to": e["folds_to"]} for e in ins],
            "add_title": [{"item": e["item"], "key": e["course_id"], "local_title": e["local_title"],
                           "before": {"common_code": e["common_code"], "local_title": None},
                           "folds_to": e["folds_to"]} for e in add],
            "live": [{"item": e["item"], "key": e["course_id"], "local_title": e["local_title"],
                      "common_code": e["common_code"], "folds_to": e["folds_to"]} for e in live]},
        "d1": {"rule": ("a code no person filed whose peers agree (%d or more votes, %.0f%% or more on one common code); "
                        "filed where the recommender's call is that code, held where it is another"
                        % (PEER_VOTES, PEER_AGREE * 100)),
               "read_from": "%s as committed when %s was frozen" % (STATEWIDE, D1_CSV),
               "filed": len(filings), "filed_courses": sum(f["courses"] for f in filings),
               "agreed": len(filings) + sum(1 for h in holds if h["code"] in RECORD_CHECK_HOLDS),
               "held": len(holds), "held_by_class": dict(sorted(Counter(h["class"] for h in holds).items())),
               "held_by_record_check": [{"code": h["code"], "why": RECORD_CHECK_HOLDS[h["code"]]} for h in holds
                                        if h["code"] in RECORD_CHECK_HOLDS],
               "filed_by_common": dict(sorted(Counter(f["common_code"] for f in filings).items()))},
        "d2": ("The 1,337 shell-title courses stay held: kb/_pile_mint_dryrun.py gives a shell title no decision, and "
               "tests/subjects_dec16_rulings_test.py applies these rows to the committed read and checks the held "
               "shell-title count and Santiago Canyon AME 021 Period 1."),
        "before_value": ("The three titled saves are the Dec 3 cohort's rows (subjects-s771@bot): common_code as listed, "
                         "no local_title (read live on 2026-12-17 and in %s). The runner's backup table holds each byte "
                         "for byte." % STATUS),
        "apply_how": ("From main, after the PR merges on a green test and COBIx's No blockers, through kb/migrations/.apply "
                      "(supabase-migrate.yml), which this PR points at the file."),
        "undo_all": ("%s: strips local_title and title_added from the three titled saves, puts back each one's prior "
                     "title_generated, and deletes the cohort's inserts; read "
                     "live first and hold out any row changed since the apply." % ROLLBACK),
        "proof": ("the read-back select at the end of %s; then the Subjects sync (kb/_sync_subject_decisions.py) carries "
                  "the rows into %s." % (FORWARD, STATUS)),
    }


def outputs():
    ins, add, live = s_plan()
    filings, holds = d1_plan()
    forward, rollback = render(ins, add, live, filings, holds)
    rec = json.dumps(receipt(ins, add, live, filings, holds), ensure_ascii=False, indent=2) + "\n"
    return {FORWARD: forward, ROLLBACK: rollback, RECEIPT: rec}


def main(argv):
    if "--freeze" in argv:
        with open(os.path.join(ROOT, D1_CSV), "w", encoding="utf-8", newline="") as f:
            f.write(d1_csv_text(d1_rows(read_json(STATEWIDE))))
    files = outputs()
    if "--check" in argv:
        stale = []
        for rel, text in files.items():
            try:
                with open(os.path.join(ROOT, rel), encoding="utf-8") as f:
                    if f.read() != text:
                        stale.append(rel)
            except OSError:
                stale.append(rel)
        if stale:
            print("behind its CSVs: %s; run python3 kb/_file_subjects_dec16_rulings.py" % ", ".join(stale))
            return 1
        print("the Dec 16 Subjects filing is current")
        return 0
    for rel, text in files.items():
        with open(os.path.join(ROOT, rel), "w", encoding="utf-8") as f:
            f.write(text)
    ins, add, live = s_plan()
    filings, holds = d1_plan()
    print("%s written: %d saves, %d title adds, %d statewide filings (D1), %d D1 held, %d S rows live already"
          % (FORWARD, len(ins), len(add), len(filings), len(holds), len(live)))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
