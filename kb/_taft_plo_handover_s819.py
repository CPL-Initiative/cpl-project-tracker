#!/usr/bin/env python3
"""Taft College's program outcomes from the handed-over 2026-27 catalog, as one add-only load with one undo (S819).

Sam, 2026-12-16, in session: "Pull `cobix/handoff-20261215-commons-cards` and load Taft's program outcomes from
`handoffs/20261215/taft-plo/FOR_SKY.md` as one add-only PR with an undo. It covers 185 outcomes on 45 programs (42
existing records, including Art History 31290 going from 2 to 5 outcomes, plus 3 outcomes-only records), and every
outcome has a receipt to the catalog file's sha256 and line. A block whose lead-in names a degree's major covers only
that degree, not the certificates in its section. Skip Modern Policing 46515 and the 2 local-only certificates."
And, the same day, relayed by the conductor: "Under Sam's Dec 15 ruling, the Taft program-outcomes load now also covers
11 certificates in the Administrative Services, Early Care, Management and Welding sections (51 outcomes, in
`handoffs/20261215/taft-plo/staged/taft/section_certificates/`), where the outcomes block in front of the degree applies
to the whole section. Put them in the same add-only PR as the 185."

THE HAND-OVER (COBIx's Programs bot, branch cobix/handoff-20261215-commons-cards at aa56ff5d, folder
handoffs/20261215/taft-plo/) is filed under kb/program_requirements_handover/taft_2026-27/: plo_rows.csv (one row an
outcome, with its block, Word paragraph and text line), manifest.csv, section_certs_manifest.json and counts.json, byte
for byte. The catalog's plain text (987 KB, sha256 TEXT_SHA256) stays on the hand-over branch; catalog_lines.json holds
the lines this load cites (each block's heading, its lead-in and every outcome's own line), cut from that text by
`--lines-from`, so --check proves every outcome against a printed line without the whole file in the tree.

THE TWO RULES, kept apart (plan()):
  own block      A block belongs to the one program its award heading names. A block whose lead-in names a degree's
                 major covers only that degree: no other program takes it, in any section, by inference.
  section level  Sam's ruling of Dec 15, 4:19 PM PT: in Taft's Administrative Services, Early Care, Management and
                 Welding sections the block in front of the degree also counts for the certificates of that section.
                 It applies to exactly the 11 certificates section_certs_manifest.json lists, under the four blocks
                 SECTION_BLOCKS names, and to nothing else: a section-level row outside either list stops the build.
THE SKIPS, each counted and printed (nothing drops silently):
  already held   4 programs whose records hold the block's outcomes (36178, 30014, 30016; 40806 in a second printing).
  local only     2 blocks of locally approved certificates with no Active state program (blocks 27 and 37).
  46515          Modern Policing: not in the handed file (the online catalog prints it under an older title); no row
                 of the hand-over names it, and the build stops if one ever does.

ADD-ONLY. An outcome is added, never rewritten or removed. Each of the 50 existing records keeps the outcomes it has
(Art History 31290 keeps its 2) and takes the printed ones it lacks, compared as exact text, in the catalog's order;
the live write appends to the row's own array and runs only while that array is still the one filed here, so a second
run adds nothing twice. The 6 programs with no record are filed outcomes-only under outcomes_only/ (never records/: an
outcomes-only file is not a requirements record, and the college load, the scorer and the display never read it) and
inserted as rows whose record holds the program's heading and outcomes and no blocks.

THE COHORT KEY. Every written row carries checks.plo_handover = {batch, flag, confidence, application}; one filter,
checks->'plo_handover'->>'batch' = BATCH, finds the whole batch (load_rows carries the same block from the record
file, so a later college load or reread posts it again). The flag is the bare source_handover_taft_catalog_2026_27 and
the confidence is the hand-over's 0-100 match score for that program.

WHAT THIS WRITES, every value from the hand-over files:
  records   kb/program_requirements_college/taft/records/<cn>.json (50) and outcomes_only/<cn>.json (6)
  SQL       kb/migrations/2026-12-16_s819_taft_plo_handover.sql (50 guarded appends and 6 inserts, all 56 or it
            raises and writes nothing) and its _rollback.sql (one statement takes the whole batch back)
  receipt   kb/receipts/program_requirement_records_taft_plo_handover_s819.json: every row, its outcomes before, each
            added outcome with its text line, every skip with its reason, the undo and the live SELECT.

    python3 kb/_taft_plo_handover_s819.py                    # write the records, the SQL and the receipt
    python3 kb/_taft_plo_handover_s819.py --check            # fail when any of them no longer matches the hand-over
    python3 kb/_taft_plo_handover_s819.py --lines-from TXT   # cut catalog_lines.json again from the catalog text
Guard: tests/taft_plo_handover_s819_test.py.
"""
from __future__ import annotations

import argparse
import collections
import copy
import csv
import hashlib
import json
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)
import _program_records_read_again as read_again  # noqa: E402  (a record filed since by a later read)

COLLEGE = "Taft College"
SLUG = "taft"
DEST = os.path.join(HERE, "program_requirements_college", SLUG)
RECORDS = os.path.join(DEST, "records")
OUTCOMES_ONLY = os.path.join(DEST, "outcomes_only")
HANDOVER = os.path.join(HERE, "program_requirements_handover", "taft_2026-27")
LINES = os.path.join(HANDOVER, "catalog_lines.json")
MIGRATION = os.path.join(HERE, "migrations", "2026-12-16_s819_taft_plo_handover.sql")
ROLLBACK = os.path.join(HERE, "migrations", "2026-12-16_s819_taft_plo_handover_rollback.sql")
RECEIPT = os.path.join(HERE, "receipts", "program_requirement_records_taft_plo_handover_s819.json")

SESSION = "S819"
BATCH = "taft_plo_handover_20261216"
FLAG = "source_handover_taft_catalog_2026_27"
HANDOVER_RUN = "20261216"   # the 6 outcomes-only rows' run: no model read made them; any later read's run is higher
CATALOG_YEAR = "2026-2027"
DOCX_SHA256 = "5895bc99e10b3539ab9019e3aec9a9107056cb1c3dc6e263c121a25430c22e2e"
TEXT_SHA256 = "05859f2bb3822b9b33ea61044b9e601b4b428fd0ec9fa7a8dd042a7057981b4e"
SOURCE = {"document": "Taft College 2026-2027 Catalog (Word file handed over by Sam on Dec 15, 2026)",
          "docx_sha256": DOCX_SHA256, "text_sha256": TEXT_SHA256,
          "text_file": "handoffs/20261215/taft-plo/taft-2026-27-catalog.txt",
          "branch": "cobix/handoff-20261215-commons-cards", "commit": "aa56ff5d782f47af287d5e732a244ca9de0f1479",
          "handover": "kb/program_requirements_handover/taft_2026-27/",
          "by": "COBIx's Programs bot (cobi-cto)", "filed_by": "S819 (SkyYellowlegs's worker)"}

# Rule "own block": the actions that attach a block to the one program its award heading names.
OWN_EXISTING = ("add_outcomes_to_existing_record", "complete_partial_outcomes")
OWN_NEW = ("outcomes_only_no_record_yet",)
# Rule "section level" (Sam, Dec 15, 4:19 PM PT): the four blocks in front of a degree, by block number, with the
# degree each sits in front of. The certificates come from section_certs_manifest.json and from nowhere else.
SECTION_BLOCKS = {"2": "10426", "18": "02115", "36": "19723", "51": "19722"}
SECTION_EXISTING = ("section_level_add_outcomes_to_existing_record",)
SECTION_NEW = ("section_level_outcomes_only_no_record_yet",)
SECTION_RULING = ("Sam, 2026-12-15, 4:19 PM PT: the outcomes block before a degree also counts for the certificates in "
                  "the same section (Administrative Services, Early Care, Management, Welding)")
# The skips. An action outside every list here stops the build.
SKIP_ACTIONS = {
    "keep_existing_same": "the record already holds these outcomes",
    "keep_existing_wording_differs": "the record already holds these outcomes, from a second printing in its own "
                                     "award section; the committed text stays",
    "block_no_active_coci_program": "a locally approved certificate with no Active state program (local only)",
}
SKIP_PROGRAMS = {"46515": "Associate of Science in Modern Policing: not in the handed file; the online catalog prints "
                          "4 outcomes under the older title Criminal Justice Administration, a different source and "
                          "a different title (Sam, 2026-12-16: skip)"}
NAMES_DEGREE = re.compile(r"\b(major|degree)\b", re.I)


def _csv(name: str) -> list[dict]:
    with open(os.path.join(HANDOVER, name), encoding="utf-8", newline="") as fh:
        return list(csv.DictReader(fh))


def _json(path: str):
    with open(path, encoding="utf-8") as fh:
        return json.load(fh)


def squash(s: str) -> str:
    return re.sub(r"\s+", " ", s or "").strip()


def unmarked(line: str) -> str:
    """A printed line without its list number or bullet."""
    return squash(re.sub(r"^\s*(?:\d+[.)]|[•·\-–])\s*", "", line))


# ── the catalog lines this load cites ────────────────────────────────────────
def outcome_lines(text: str, lines: list[str], heading: int, known: dict | None = None) -> list[int]:
    """The 1-based line numbers an outcome is printed on, looked for in the 40 lines after its block's heading. One
    line where a line holds the outcome; two where the hand-over joined an outcome printed across two bullets."""
    want = squash(text)
    span = range(heading, min(heading + 40, len(lines)))
    for i in span:
        if unmarked(lines[i]) == want or squash(lines[i]) == want:
            return [i + 1]
    for i in span:
        if want in squash(lines[i]):
            return [i + 1]
    for i in span:
        if i + 1 < len(lines) and squash(unmarked(lines[i]) + " " + unmarked(lines[i + 1])) == want:
            return [i + 1, i + 2]
    return []


def cut_lines(text_path: str) -> dict:
    """catalog_lines.json from the catalog's plain text: refused unless the file is the one the hand-over names."""
    with open(text_path, "rb") as fh:
        raw = fh.read()
    got = hashlib.sha256(raw).hexdigest()
    if got != TEXT_SHA256:
        raise SystemExit("%s is sha256 %s, not the hand-over's %s" % (text_path, got, TEXT_SHA256))
    lines = raw.decode("utf-8").split("\n")
    out = {}
    for r in _csv("plo_rows.csv"):
        h = int(r["text_file_line"])
        for n in (h, h + 1):
            out[str(n)] = lines[n - 1]
        for n in outcome_lines(r["outcome_text"], lines, h):
            out[str(n)] = lines[n - 1]
    return {"text_sha256": TEXT_SHA256, "text_file": SOURCE["text_file"], "branch": SOURCE["branch"],
            "commit": SOURCE["commit"], "total_lines": len(lines),
            "note": "The catalog lines this load cites, by 1-based line number, as the plain text prints them.",
            "lines": {k: out[k] for k in sorted(out, key=int)}}


def cited() -> list[str]:
    """The cited lines as a sparse list the size of the file, so a line number reads as it does in the text."""
    doc = _json(LINES)
    if doc.get("text_sha256") != TEXT_SHA256:
        raise SystemExit("catalog_lines.json was cut from another file")
    lines = [""] * int(doc["total_lines"])
    for k, v in doc["lines"].items():
        lines[int(k) - 1] = v
    return lines


# ── the plan ─────────────────────────────────────────────────────────────────
def plan() -> tuple[list[dict], list[dict], dict]:
    """(programs to load, skips with the reason, the rule counts), from the hand-over files."""
    rows = _csv("plo_rows.csv")
    lines = cited()
    certs = {str(c["control_number"]): c for c in _json(os.path.join(HANDOVER, "section_certs_manifest.json"))}
    for cn, c in certs.items():
        if str(c["block"]) not in SECTION_BLOCKS:
            raise SystemExit("%s: the section manifest names block %s, outside the four ruled sections" % (cn, c["block"]))
    groups = collections.OrderedDict()
    for r in rows:
        groups.setdefault((r["block"], r["control_number"], r["action"]), []).append(r)
    lead = {r["block"]: lines[int(r["text_file_line"])] for r in rows}
    head_bad = sorted({r["block"] for r in rows if "outcome" not in lines[int(r["text_file_line"]) - 1].lower()}, key=int)
    if head_bad:
        raise SystemExit("blocks whose cited line is not an outcomes heading: %s" % head_bad)
    load, skips, own_of = [], [], {}
    for (block, cn, action), rs in groups.items():
        rs = sorted(rs, key=lambda r: int(r["outcome_seq"]))
        if cn in SKIP_PROGRAMS:
            raise SystemExit("%s is a program Sam said to skip, and the hand-over now stages it" % cn)
        if action in SKIP_ACTIONS:
            skips.append({"block": int(block), "control_number": cn or None,
                          "catalog_award_heading": rs[0]["catalog_award_heading"], "outcomes": len(rs),
                          "action": action, "why": SKIP_ACTIONS[action]})
            if cn:
                own_of[block] = cn
            continue
        if action in OWN_EXISTING + OWN_NEW:
            if block in own_of:
                raise SystemExit("block %s is attached to two programs as their own (%s, %s)" % (block, own_of[block], cn))
            own_of[block] = cn
            application = "own_block"
        elif action in SECTION_EXISTING + SECTION_NEW:
            if block not in SECTION_BLOCKS or cn not in certs or str(certs[cn]["block"]) != block:
                raise SystemExit("%s: a section-level row for block %s, which the Dec 15 ruling does not cover" % (cn, block))
            application = "section_level_ruling_2026_12_15"
        else:
            raise SystemExit("%s: an action this load does not know: %s" % (cn, action))
        if rs[0]["coci_status"] != "Active" or rs[0]["source_sha256"] != DOCX_SHA256:
            raise SystemExit("%s: not an Active program of the handed file" % cn)
        outs = []
        for r in rs:
            at = outcome_lines(r["outcome_text"], lines, int(r["text_file_line"]))
            if not at:
                raise SystemExit("%s outcome %s: not printed after line %s" % (cn, r["outcome_seq"], r["text_file_line"]))
            outs.append({"seq": int(r["outcome_seq"]), "text": r["outcome_text"], "text_file_lines": at})
        if len({o["text"] for o in outs}) != len(outs):
            raise SystemExit("%s: the block prints one outcome twice" % cn)
        load.append({"cn": cn, "block": int(block), "action": action, "application": application,
                     "new": action in OWN_NEW + SECTION_NEW, "title": rs[0]["coci_title"], "award": rs[0]["coci_award"],
                     "section": rs[0]["section"], "award_heading": rs[0]["catalog_award_heading"],
                     "confidence": int(rs[0]["confidence"]), "docx_paragraph_index": int(rs[0]["docx_paragraph_index"]),
                     "text_file_line": int(rs[0]["text_file_line"]), "lead_in": lead[block], "outcomes": outs})
    by_cn = collections.Counter(p["cn"] for p in load)
    if any(n > 1 for n in by_cn.values()):
        raise SystemExit("a program takes two blocks: %s" % [c for c, n in by_cn.items() if n > 1])
    # Rule "own block", measured: every block whose lead-in names a major or a degree, and who else takes it.
    naming = sorted((b for b, t in lead.items() if NAMES_DEGREE.search(t)), key=int)
    extra = collections.defaultdict(list)
    for p in load:
        if p["application"] != "own_block":
            extra[str(p["block"])].append(p["cn"])
    for b, cns in extra.items():
        if own_of.get(b) != SECTION_BLOCKS[b]:
            raise SystemExit("block %s sits in front of %s, not the degree the ruling names" % (b, own_of.get(b)))
    if sorted(c for cns in extra.values() for c in cns) != sorted(certs):
        raise SystemExit("the section-level rows are not exactly the manifest's certificates")
    rules = {"blocks": len(lead), "blocks_whose_lead_in_names_a_major_or_degree": len(naming),
             "of_those_kept_to_their_one_program": len([b for b in naming if b not in extra]),
             "of_those_shared_under_the_dec_15_ruling": {b: sorted(extra[b]) for b in sorted(extra, key=int)},
             "blocks_shared_by_inference": 0,
             "section_level_certificates": len(certs), "skipped_program_46515_rows_in_handover": 0}
    load.sort(key=lambda p: p["cn"])
    return load, skips, rules


# ── the records ──────────────────────────────────────────────────────────────
def handover_block(p: dict, before: list | None, added: list[dict]) -> dict:
    return {"session": SESSION, "batch": BATCH, "flag": FLAG, "confidence": p["confidence"],
            "application": p["application"], "action": p["action"],
            **({"ruling": SECTION_RULING, "section_block_degree_control_number": SECTION_BLOCKS[str(p["block"])]}
               if p["application"] != "own_block" else {}),
            "source": {**SOURCE, "section": p["section"], "award_heading_in_catalog": p["award_heading"],
                       "heading": "Program Learning Outcomes", "block_number": p["block"],
                       "docx_paragraph_index": p["docx_paragraph_index"], "text_file_line": p["text_file_line"],
                       "block_lead_in": p["lead_in"]},
            "before": None if before is None else {"outcomes": before},
            "added": added}


def build_records() -> tuple[dict, dict, list[dict], list[dict], dict]:
    """({cn: record file}, {cn: outcomes-only file}, the plan, the skips, the rule counts)."""
    load, skips, rules = plan()
    recs, only = {}, {}
    for p in load:
        path = os.path.join(RECORDS, p["cn"] + ".json")
        catalog = [o["text"] for o in p["outcomes"]]
        if p["new"]:
            # A later read may have filed the record since (kb/_program_records_read_again.py, S880): its manifest names
            # this outcomes-only file as what the record replaced, and the file stays as the undo.
            if os.path.isfile(path) and not (read_again.replaced(SLUG, p["cn"]) or {}).get("path", "").endswith("outcomes_only/%s.json" % p["cn"]):
                raise SystemExit("%s: the hand-over says no record, and one is filed" % p["cn"])
            only[p["cn"]] = {
                "college": COLLEGE, "control_number": p["cn"], "title": p["title"], "award": p["award"],
                "catalog_year": CATALOG_YEAR, "source_url": None, "outcomes_only": True,
                "record": {"program": {"section_heading": p["award_heading"], "outcomes": catalog}, "blocks": []},
                "extracted_run": HANDOVER_RUN,
                "plo_handover": handover_block(p, None, p["outcomes"]),
                "note": "Outcomes only: the program has no requirements record yet. Not a requirements record, so it "
                        "is filed outside records/ and the college load never posts it.",
            }
            continue
        if not os.path.isfile(path):
            raise SystemExit("%s: the hand-over names a committed record, and none is filed" % p["cn"])
        rec = _json(path)
        prog = rec["record"]["program"]
        h = rec.get("plo_handover")
        before = list(h["before"]["outcomes"]) if h else list(prog.get("outcomes") or [])
        # Add-only: the outcomes the record holds stay first, as filed; a printed outcome it already holds (exact
        # text) is not added again.
        added = [o for o in p["outcomes"] if o["text"] not in before]
        after = before + [o["text"] for o in added]
        if after != catalog:
            raise SystemExit("%s: its %d outcomes are not the start of the catalog's %d" % (p["cn"], len(before), len(catalog)))
        if not added:
            raise SystemExit("%s: nothing to add; it belongs with the kept records" % p["cn"])
        rec = copy.deepcopy(rec)
        rec["record"]["program"]["outcomes"] = after
        rec["plo_handover"] = handover_block(p, before, added)
        recs[p["cn"]] = rec
    return recs, only, load, skips, rules


# ── the SQL ──────────────────────────────────────────────────────────────────
def _q(v) -> str:
    if v is None:
        return "null"
    return "'" + str(v).replace("'", "''") + "'"


def _qj(v) -> str:
    return _q(json.dumps(v, ensure_ascii=False, sort_keys=True, separators=(",", ":"))) + "::jsonb"


def checks_block(h: dict) -> dict:
    """What rides in checks.plo_handover (load_rows in kb/_program_requirements_college.py copies the same keys)."""
    return {k: h.get(k) for k in ("batch", "flag", "confidence", "application")}


def live_select(keys: list[str]) -> str:
    return ("select count(*) as rows, count(*) filter (where jsonb_array_length(record->'program'->'outcomes') > 0) "
            "as with_outcomes, sum(jsonb_array_length(record->'program'->'outcomes')) as outcomes, "
            "sum(jsonb_array_length(record->'program'->'outcomes')) filter (where control_number = '31290') as "
            "art_history_31290 from public.program_requirement_records where college = %s and "
            "checks->'plo_handover'->>'batch' = %s;" % (_q(COLLEGE), _q(BATCH)))


def expected_live(recs: dict, only: dict) -> dict:
    n = lambda d: sum(len(r["record"]["program"]["outcomes"]) for r in d.values())  # noqa: E731
    return {"rows": len(recs) + len(only), "with_outcomes": len(recs) + len(only), "outcomes": n(recs) + n(only),
            "art_history_31290": len(recs["31290"]["record"]["program"]["outcomes"])}


def migration_sql(recs: dict, only: dict) -> str:
    upd, ins = sorted(recs), sorted(only)
    n_added = sum(len(recs[c]["plo_handover"]["added"]) for c in upd) + sum(
        len(only[c]["record"]["program"]["outcomes"]) for c in ins)
    vals = ",\n".join("  (%s, %s, %s, %s)" % (
        _q(cn), _qj(recs[cn]["plo_handover"]["before"]["outcomes"]),
        _qj([o["text"] for o in recs[cn]["plo_handover"]["added"]]), _qj(checks_block(recs[cn]["plo_handover"])))
        for cn in upd)
    ivals = ",\n".join("  (%s, %s, %s, %s, %s, %s, %s)" % (
        _q(cn), _q(only[cn]["title"]), _q(only[cn]["award"]), _q(CATALOG_YEAR), _qj(only[cn]["record"]),
        _qj({"plo_handover": {**checks_block(only[cn]["plo_handover"]), "outcomes_only": True}}), HANDOVER_RUN)
        for cn in ins)
    exp = expected_live(recs, only)
    return f"""-- declared-rows: public.program_requirement_records {len(upd) + len(ins)}
-- Taft College's program outcomes from the handed-over 2026-27 catalog (S819; Sam, in session, 2026-12-16), from
-- COBIx's hand-over (kb/program_requirements_handover/taft_2026-27/). Built by kb/_taft_plo_handover_s819.py; --check
-- fails when this file no longer matches the hand-over. Receipt:
-- kb/receipts/program_requirement_records_taft_plo_handover_s819.json.
-- ADD-ONLY: {n_added} outcomes on {len(upd) + len(ins)} programs. {len(upd)} guarded appends: each row keeps the
-- outcomes it holds and takes the printed ones it lacks at the end of its own array (31290 Art History keeps its 2 and
-- takes 3); nothing else in the record changes. The guard: the row's outcomes are still exactly the ones filed before
-- the hand-over, so a second run finds them changed and adds nothing twice. {len(ins)} INSERTs: outcomes-only rows for
-- programs with no row (a heading, the outcomes and no blocks), unchecked, run {HANDOVER_RUN}, ON CONFLICT DO NOTHING.
-- Every row takes checks.plo_handover (batch {BATCH}, flag {FLAG}, its 0-100 confidence), the one filter
-- that finds or removes the batch. The statement writes all {len(upd) + len(ins)} rows or raises, so nothing is written.
-- The runner copies each updated row into program_requirement_records_backup_m<version> first.
-- Privacy (Rule 10 a3): public catalog data; no student or staff detail.
-- ROLLBACK: kb/migrations/2026-12-16_s819_taft_plo_handover_rollback.sql
with v(control_number, before, added, handover) as (values
{vals}),
x(control_number, program_title, award, catalog_year, record, checks, extracted_run) as (values
{ivals}),
g as (select count(*) as n from v join public.program_requirement_records r
        on r.college = {_q(COLLEGE)} and r.control_number = v.control_number
       where coalesce(r.record->'program'->'outcomes', '[]'::jsonb) = v.before),
u as (
update public.program_requirement_records r
   set record = jsonb_set(r.record, '{{program,outcomes}}',
                          coalesce(r.record->'program'->'outcomes', '[]'::jsonb) || v.added),
       checks = r.checks || jsonb_build_object('plo_handover', v.handover)
  from v, g
 where g.n = {len(upd)} and r.college = {_q(COLLEGE)} and r.control_number = v.control_number
   and coalesce(r.record->'program'->'outcomes', '[]'::jsonb) = v.before
returning r.control_number),
n as (
insert into public.program_requirement_records (
  college, control_number, program_title, award, catalog_year, source_url, measure, total_min, total_max,
  record, checks, checked, checked_by, checked_at, extracted_run)
select {_q(COLLEGE)}, x.control_number, x.program_title, x.award, x.catalog_year, null::text, 'units', null::numeric,
       null::numeric, x.record, x.checks, false, null::text, null::timestamptz, x.extracted_run::bigint
  from x
 where (select n from g) = {len(upd)}
on conflict (college, control_number) do nothing
returning control_number)
select case when (select count(*) from u) = {len(upd)} and (select count(*) from n) = {len(ins)}
            then json_build_object('batch', {_q(BATCH)},
                                   'appended', (select json_agg(control_number order by control_number) from u),
                                   'inserted', (select json_agg(control_number order by control_number) from n))
            else ('s819 guard: ' || (select n from g) || ' of {len(upd)} rows hold the outcomes filed before, '
                  || (select count(*) from u) || ' appended, ' || (select count(*) from n)
                  || ' of {len(ins)} inserted')::int::text::json end as returned;

-- Read back (one row): expect rows {exp["rows"]}, with_outcomes {exp["with_outcomes"]}, outcomes {exp["outcomes"]},
-- art_history_31290 {exp["art_history_31290"]}.
--   {live_select(upd + ins)}
"""


def rollback_sql(recs: dict, only: dict) -> str:
    upd, ins = sorted(recs), sorted(only)
    vals = ",\n".join("  (%s, %s, %s)" % (
        _q(cn), _qj(recs[cn]["plo_handover"]["before"]["outcomes"]), _qj(recs[cn]["record"]["program"]["outcomes"]))
        for cn in upd)
    return f"""-- declared-rows: public.program_requirement_records {len(upd) + len(ins)}
-- Rollback for kb/migrations/2026-12-16_s819_taft_plo_handover.sql (S819), NOT applied. One statement takes the whole
-- batch back, found by its cohort key checks->'plo_handover'->>'batch' = {_q(BATCH)}: each of the
-- {len(upd)} appended rows gets the outcomes it held before (written here, so no backup table is needed; the runner's
-- backup holds the same rows whole) and loses the key, only while its outcomes are still the ones this load left; the
-- {len(ins)} outcomes-only rows are removed only while unchecked at run {HANDOVER_RUN}. It writes all {len(upd) + len(ins)} or raises.
with v(control_number, before, after) as (values
{vals}),
r as (
update public.program_requirement_records t
   set record = jsonb_set(t.record, '{{program,outcomes}}', v.before), checks = t.checks - 'plo_handover'
  from v
 where t.college = {_q(COLLEGE)} and t.control_number = v.control_number
   and t.checks->'plo_handover'->>'batch' = {_q(BATCH)} and t.record->'program'->'outcomes' = v.after
returning t.control_number),
d as (
delete from public.program_requirement_records
 where college = {_q(COLLEGE)} and control_number in ({", ".join(_q(c) for c in ins)})
   and checks->'plo_handover'->>'batch' = {_q(BATCH)} and checked is not true and extracted_run = {HANDOVER_RUN}
returning control_number)
select case when (select count(*) from r) = {len(upd)} and (select count(*) from d) = {len(ins)}
            then json_build_object('restored', (select json_agg(control_number order by control_number) from r),
                                   'removed', (select json_agg(control_number order by control_number) from d))
            else ('s819 rollback: ' || (select count(*) from r) || ' of {len(upd)} restored, '
                  || (select count(*) from d) || ' of {len(ins)} removed')::int::text::json end as returned;
"""


def receipt(recs: dict, only: dict, load: list[dict], skips: list[dict], rules: dict) -> dict:
    rows = []
    for p in load:
        f = only[p["cn"]] if p["new"] else recs[p["cn"]]
        h = f["plo_handover"]
        rows.append({"control_number": p["cn"], "title": p["title"], "award": p["award"],
                     "write": "insert" if p["new"] else "append", "application": p["application"],
                     "confidence": p["confidence"], "block": p["block"], "text_file_line": p["text_file_line"],
                     "docx_paragraph_index": p["docx_paragraph_index"],
                     "outcomes_before": [] if p["new"] else h["before"]["outcomes"],
                     "added": h["added"], "outcomes_after": len(f["record"]["program"]["outcomes"])})
    by = lambda k, v: [r for r in rows if r[k] == v]  # noqa: E731
    n = lambda rs: sum(len(r["added"]) for r in rs)   # noqa: E731
    own, sec = by("application", "own_block"), [r for r in rows if r["application"] != "own_block"]
    exp = expected_live(recs, only)
    return {
        "session": SESSION, "college": COLLEGE, "table": "public.program_requirement_records",
        "migration": os.path.relpath(MIGRATION, ROOT), "rollback": os.path.relpath(ROLLBACK, ROOT),
        "batch": BATCH, "flag": FLAG, "cohort_filter": "checks->'plo_handover'->>'batch' = '%s'" % BATCH,
        "source": SOURCE,
        "counts": {
            "programs": len(rows), "outcomes_added": n(rows),
            "appended_to_existing_rows": len(by("write", "append")), "inserted_outcomes_only_rows": len(by("write", "insert")),
            "own_block": {"programs": len(own), "outcomes_added": n(own),
                          "existing": len([r for r in own if r["write"] == "append"]),
                          "outcomes_only": len([r for r in own if r["write"] == "insert"])},
            "section_level_ruling_2026_12_15": {"programs": len(sec), "outcomes_added": n(sec),
                                                "existing": len([r for r in sec if r["write"] == "append"]),
                                                "outcomes_only": len([r for r in sec if r["write"] == "insert"])},
            "outcomes_already_held_and_kept": sum(len(r["outcomes_before"]) for r in rows),
            "skipped": {"already_held": {"programs": len([s for s in skips if s["action"].startswith("keep_")]),
                                         "outcomes": sum(s["outcomes"] for s in skips if s["action"].startswith("keep_"))},
                        "local_only_certificates": {
                            "blocks": len([s for s in skips if s["action"] == "block_no_active_coci_program"]),
                            "outcomes": sum(s["outcomes"] for s in skips if s["action"] == "block_no_active_coci_program")},
                        "modern_policing_46515": {"programs": len(SKIP_PROGRAMS), "outcomes_in_handover": 0}},
        },
        "rules": rules, "section_ruling": SECTION_RULING,
        "skipped": skips + [{"control_number": cn, "outcomes": 0, "action": "skip_named_by_sam", "why": why}
                            for cn, why in sorted(SKIP_PROGRAMS.items())],
        "rows": rows,
        "undo": "Apply kb/migrations/2026-12-16_s819_taft_plo_handover_rollback.sql through kb/migrations/.apply: one "
                "statement that restores the %d appended rows' outcomes and removes the %d outcomes-only rows, every "
                "one found by checks->'plo_handover'->>'batch' = '%s'."
                % (len(by("write", "append")), len(by("write", "insert")), BATCH),
        "live_select": live_select([r["control_number"] for r in rows]),
        "live_select_expected": exp,
        "live_select_result": {"rows": 56, "with_outcomes": 56, "outcomes": 236, "art_history_31290": 5,
                               "read_at": "2026-12-16T04:44Z", "apply_run": 49719904128},
        "live_select_note": "Run after the load (supabase-migrate.yml run 49719904128, success): the row matches live_select_expected.",
    }


def dump(obj) -> str:
    return json.dumps(obj, ensure_ascii=False, indent=1) + "\n"


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("--check", action="store_true")
    ap.add_argument("--lines-from", metavar="TXT", help="cut catalog_lines.json from the catalog's plain text")
    a = ap.parse_args(argv)
    if a.lines_from:
        with open(LINES, "w", encoding="utf-8") as fh:
            fh.write(dump(cut_lines(a.lines_from)))
        print("wrote %s" % os.path.relpath(LINES, ROOT))
        return 0
    recs, only, load, skips, rules = build_records()
    want = {os.path.join(RECORDS, cn + ".json"): dump(r) for cn, r in recs.items()}
    want.update({os.path.join(OUTCOMES_ONLY, cn + ".json"): dump(r) for cn, r in only.items()})
    want[MIGRATION] = migration_sql(recs, only)
    want[ROLLBACK] = rollback_sql(recs, only)
    rc = receipt(recs, only, load, skips, rules)
    want[RECEIPT] = dump(rc)
    c = rc["counts"]
    print("Taft program outcomes, batch %s: %d outcomes added on %d programs (%d existing rows appended, %d "
          "outcomes-only rows inserted)" % (BATCH, c["outcomes_added"], c["programs"], c["appended_to_existing_rows"],
                                            c["inserted_outcomes_only_rows"]))
    for k in ("own_block", "section_level_ruling_2026_12_15"):
        print("  %s: %d programs, %d outcomes (%d existing, %d outcomes-only)"
              % (k, c[k]["programs"], c[k]["outcomes_added"], c[k]["existing"], c[k]["outcomes_only"]))
    print("  rule, own block: %d of %d blocks have a lead-in naming a major or degree; %d kept to their one program, "
          "%d shared under the Dec 15 ruling with %d certificates, %d shared by inference"
          % (rules["blocks_whose_lead_in_names_a_major_or_degree"], rules["blocks"],
             rules["of_those_kept_to_their_one_program"], len(rules["of_those_shared_under_the_dec_15_ruling"]),
             rules["section_level_certificates"], rules["blocks_shared_by_inference"]))
    print("  kept, never rewritten: %d outcomes already on the rows (31290 Art History: %d kept, %d added)"
          % (c["outcomes_already_held_and_kept"], len(recs["31290"]["plo_handover"]["before"]["outcomes"]),
             len(recs["31290"]["plo_handover"]["added"])))
    s = c["skipped"]
    print("  skipped: %d programs already holding their outcomes (%d outcomes); %d local-only certificate blocks "
          "(%d outcomes); Modern Policing 46515 (%d rows in the hand-over)"
          % (s["already_held"]["programs"], s["already_held"]["outcomes"], s["local_only_certificates"]["blocks"],
             s["local_only_certificates"]["outcomes"], s["modern_policing_46515"]["outcomes_in_handover"]))
    if a.check:
        stale = []
        for path, text in sorted(want.items()):
            cur = open(path, encoding="utf-8").read() if os.path.isfile(path) else None
            if cur != text:
                stale.append(os.path.relpath(path, ROOT))
        if stale:
            print("STALE: %s; rerun kb/_taft_plo_handover_s819.py" % ", ".join(stale))
            return 1
        print("Taft program-outcomes hand-over: current (%d files)" % len(want))
        return 0
    os.makedirs(OUTCOMES_ONLY, exist_ok=True)
    for path, text in want.items():
        with open(path, "w", encoding="utf-8") as fh:
            fh.write(text)
    print("wrote %d files" % len(want))
    return 0


if __name__ == "__main__":
    sys.exit(main())
