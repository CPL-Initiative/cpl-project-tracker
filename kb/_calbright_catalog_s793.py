#!/usr/bin/env python3
"""Calbright College's 2026-27 catalog, handed over and loaded (S793; Sam, 2026-12-11).

Sam, in session, 2026-12-11: "load Calbright's 2026-27 catalog ... Load the 50 program-level SLOs for 10 Active
programs (nine onto existing records, plus the new Data Analysis record 42338 ...). In the same PR, add the clock
hours and change 44618 CHW and 38571 Medical Coding from units to hours. Pair the noncredit IT Support Program with
Active 38573, not 46480. Flag 41215 and 42862 as possibly COCI-only."

The hand-over (COBIx's Programs bot, branch cobix/handoff-20261210, handoffs/20261210/programs/
calbright_catalog_20261210/) is filed under kb/program_requirements_handover/calbright_credit_2026-27/: its summary,
manifest, the 52 outcome rows (plo_rows.csv: 50 program outcomes and Career Readiness's 2), the 27 course rows with
clock hours (course_rows.csv) and the text of the catalog's program pages (PDF pages 20-51). The 102-page PDF
(sha256 2667bbe5...) stays at its public address; it is the catalog the Oct 17 capture already read.

WHAT THIS WRITES, every value from the hand-over files, nothing typed in:
  records  kb/program_requirements_college/calbright_credit/records/<cn>.json for the 11 catalog programs with a COCI
           match: the program outcomes, each course's clock hours, the program's clock-hour total and measure "hours"
           (44618 and 38571 move from "units"), the program page as source_url, rescored by the harvest's scorer, and a
           catalog_handover block (the committed values before, the source, flag and confidence). 42338 Data Analysis
           is a new record built from its program page. 38573 takes the noncredit Information Technology Support
           Program; 46480, the Approved credit certificate of the same title, is left as filed (PAIRING).
  SQL      kb/migrations/<date>_s793_calbright_catalog_records.sql: a guarded UPDATE of the 10 live rows and an INSERT
           of 42338, as one statement that writes all 11 or raises; the pre-read and the rollback beside it.
  receipt  kb/receipts/program_requirement_records_calbright_catalog_s793.json: every row, its before-values as the
           hand-over recorded them, its after-values, and every program the load leaves out with the reason.
The live rows hold what load_rows() in kb/_program_requirements_college.py posts for these files, so the next college
load or reread reads the same thing. Each loaded row keeps its extraction run (42338 takes HANDOVER_RUN), so a later
model read of the catalog replaces it the usual way.

POSSIBLY COCI-ONLY (41215, 42862): the two Active programs the whole catalog does not print. They have no record, so
no live row changes: kb/reference/programs/calbright_catalog_round_2026-12-11.json files them as letter D,
coci_only_not_in_catalog, bar 20 (kb/_program_confidence_bar.py reads it ahead of the Nov 28 round, whose letter C
said "no catalog was available to check").

    python3 kb/_calbright_catalog_s793.py           # write the records, the SQL, the round file and the receipt
    python3 kb/_calbright_catalog_s793.py --check   # fail when any of them no longer matches the hand-over
"""
from __future__ import annotations

import argparse
import copy
import csv
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)

COLLEGE = "Calbright College Credit"
SLUG = "calbright_credit"
DEST = os.path.join(HERE, "program_requirements_college", SLUG)
RECORDS = os.path.join(DEST, "records")
HANDOVER = os.path.join(HERE, "program_requirements_handover", "calbright_credit_2026-27")
PAGES = os.path.join(HANDOVER, "program_pages_20-51.txt")
MIGRATION = os.path.join(HERE, "migrations", "2026-12-11_s793_calbright_catalog_records.sql")
PREREAD = os.path.join(HERE, "migrations", "2026-12-11_s793_calbright_catalog_records_preread.sql")
ROLLBACK = os.path.join(HERE, "migrations", "2026-12-11_s793_calbright_catalog_records_rollback.sql")
RECEIPT = os.path.join(HERE, "receipts", "program_requirement_records_calbright_catalog_s793.json")
ROUND = os.path.join(HERE, "reference", "programs", "calbright_catalog_round_2026-12-11.json")

CATALOG_URL = ("https://www.calbright.edu/wp-content/uploads/2026/09/"
               "Final-Calbright-College-Academic-Catalog-2026-2027-September-18-2026.docx.pdf")
CATALOG_SHA256 = "2667bbe54b42479edc282bc64af057c13f777579929a7a779f50ed2780962d5f"
CATALOG_YEAR = "2026-2027"
FLAG = "source_handover_calbright_catalog_2026_27"
CONFIDENCE = 90          # the hand-over bar the Delta and Monterey Peninsula hand-overs carried
HANDOVER_RUN = "20261211"  # 42338's extraction run: no model read made it; any later read's run is higher
SESSION = "S793"
PAIRING = {"catalog_program": "Information Technology Support Program", "paired_with": "38573",
           "not": "46480",
           "why": "The catalog program is noncredit (a Certificate of Competency); 38573 is the Active noncredit "
                  "program. 46480 has the same title but is an Approved credit Certificate of Achievement, and its "
                  "record is left as filed."}
COCI_ONLY = ("41215", "42862")
STATUS_TO_LOAD = ("Active", "Approved")


def _csv(name: str) -> list[dict]:
    with open(os.path.join(HANDOVER, name), encoding="utf-8", newline="") as fh:
        return list(csv.DictReader(fh))


def norm(code: str) -> str:
    return (code or "").replace(" ", "").upper()


def page_text(first: int, last: int) -> str:
    """The catalog text of PDF pages first..last, as the hand-over extracted it."""
    with open(PAGES, encoding="utf-8") as fh:
        pages = fh.read().split("\f")
    out = []
    for p in pages:
        head, _, body = p.partition("\n")
        n = int(head.split()[3])
        if first <= n <= last:
            out.append(body)
    return "\n".join(out)


def plan() -> tuple[list[dict], list[dict]]:
    """(programs to load, programs left out with the reason), from the manifest, in control-number order."""
    manifest = _csv("manifest.csv")
    plos, courses = _csv("plo_rows.csv"), _csv("course_rows.csv")
    pages = sorted(int(m["pdf_page"]) for m in manifest)
    load, out = [], []
    for m in manifest:
        cn = (m.get("control_number") or "").strip()
        if not cn:
            out.append({"catalog_program": m["catalog_program"], "why": "no COCI program (not a program record): "
                        "its %s learning outcomes stay in career_readiness.json" % m["catalog_outcomes"]})
            continue
        if m["coci_status"] not in STATUS_TO_LOAD:
            out.append({"control_number": cn, "why": "COCI status %s" % m["coci_status"]})
            continue
        first = int(m["pdf_page"])
        nxt = [p for p in pages if p > first]
        last = nxt[0] if nxt else first
        outs = sorted((r for r in plos if r["control_number"] == cn), key=lambda r: int(r["outcome_seq"]))
        crs = [r for r in courses if r["control_number"] == cn]
        load.append({"cn": cn, "m": m, "outcomes": [r["outcome_text"] for r in outs],
                     "outcome_pages": sorted({int(r["pdf_page"]) for r in outs}),
                     "courses": crs, "hours": int(m["catalog_clock_hours"]), "first": first, "last": last})
    load.sort(key=lambda x: x["cn"])
    return load, out


def new_record(p: dict) -> dict:
    """A record in record shape 6 for a program with no committed record (42338), built from its program page."""
    m = p["m"]
    return {
        "college": COLLEGE, "control_number": p["cn"], "shape": "noncredit", "title": m["coci_title"],
        "award": m["coci_award"], "source_url": None, "record_shape": 6, "model": None, "stop_reason": None,
        "usage": None, "cost_usd": 0, "ms": None, "seconds": None, "parts": None, "error": None, "score": None,
        "record": {"program": {"section_heading": m["catalog_program"], "measure": "hours",
                               "total_units": {"min": None, "max": None}, "open_elective_units": None,
                               "degree_elective_units": {"min": None, "max": None}, "ge_pattern": None,
                               "degree_total": {"min": None, "max": None}, "ge_units": {"min": None, "max": None},
                               "electives_fill_degree": False, "outcomes": [], "careers": []},
                   "blocks": [{"name": "Core Courses", "rule": "all", "minimum": None, "option_group": None,
                               "stated": {"min": None, "max": None},
                               "courses": [{"code": norm(c["code"]), "units": None, "units_max": None,
                                            "alternatives": [], "catalog_addition": False}
                                           for c in p["courses"]]}],
                   "course_outcomes": [], "missing_explained": [],
                   "notes": ["Filed by hand from the catalog's program page (the S793 hand-over), not a model read. "
                             "The catalog prints a Core Courses table: every course is required."]},
        "extracted_run": HANDOVER_RUN,
    }


def filled(rec: dict, p: dict) -> dict:
    """The record with the catalog's values: outcomes, clock hours, the total, measure hours, the program page."""
    rec = copy.deepcopy(rec)
    prog = rec["record"]["program"]
    hours = {norm(c["code"]): int(c["clock_hours"]) for c in p["courses"]}
    placed = set()
    for b in rec["record"]["blocks"]:
        for c in b["courses"]:
            k = norm(c["code"])
            if k in hours:
                c["units"] = hours[k]
                placed.add(k)
    missing = sorted(set(hours) - placed)
    if missing:
        raise SystemExit("%s: the catalog prints %s, which the record does not place" % (p["cn"], missing))
    prog["outcomes"] = list(p["outcomes"])
    prog["measure"] = "hours"
    prog["total_units"] = {"min": p["hours"], "max": p["hours"]}
    rec["source_url"] = "%s#page=%d" % (CATALOG_URL, p["first"])
    rec["catalog_year"] = CATALOG_YEAR
    return rec


def rescore(rec: dict, p: dict) -> dict:
    import _program_requirements_score as S
    import _program_requirements_reconcile as R
    closed = [{"code": c, "units": None} for c in p["m"]["course_file_codes"].split()]
    return S.score(rec["record"], closed, page_text(p["first"], p["last"]), rec.get("award"),
                   R.prefix_aliases(COLLEGE, year=CATALOG_YEAR), R.packed_codes(COLLEGE))


def build_records() -> tuple[dict, list[dict], list[dict]]:
    """{cn: record as filed}, the before-values of each, and the programs left out."""
    load, out = plan()
    recs, before = {}, []
    for p in load:
        path = os.path.join(RECORDS, p["cn"] + ".json")
        m = p["m"]
        if os.path.isfile(path):
            with open(path, encoding="utf-8") as fh:
                cur = json.load(fh)
            h = cur.get("catalog_handover")
            base = copy.deepcopy(cur)
            if h and h.get("before") is None:   # filed by this script from the page alone: build it again
                base = None
            elif h:   # a filed record: start again from the values it held before the hand-over
                prior = h["before"]
                base["record"]["program"].update(copy.deepcopy(prior["program"]))
                for b, units in zip(base["record"]["blocks"], prior["block_units"]):
                    for c, u in zip(b["courses"], units):
                        c["units"] = u
                base["source_url"] = prior["source_url"]
                if prior.get("catalog_year") is None:
                    base.pop("catalog_year", None)
                else:
                    base["catalog_year"] = prior["catalog_year"]
                base["score"] = copy.deepcopy(prior["score"])
                base.pop("catalog_handover")
        elif m["has_committed_record"] == "True":
            raise SystemExit("%s: the manifest names a committed record, and none is filed" % p["cn"])
        else:
            base = None
        if base is not None:
            bp = base["record"]["program"]
            if bp["measure"] != m["record_measure"] or len(bp.get("outcomes") or []) != int(m["record_outcomes"] or 0):
                raise SystemExit("%s: the filed record is no longer the one the hand-over compared (measure %s, "
                                 "%d outcomes)" % (p["cn"], bp["measure"], len(bp.get("outcomes") or [])))
            prior = {"program": {k: copy.deepcopy(bp.get(k)) for k in ("measure", "total_units", "outcomes")},
                     "block_units": [[c["units"] for c in b["courses"]] for b in base["record"]["blocks"]],
                     "source_url": base.get("source_url"), "catalog_year": base.get("catalog_year"),
                     "score": base.get("score"), "extracted_run": str(base.get("extracted_run"))}
            rec = filled(base, p)
        else:
            prior = None
            rec = filled(new_record(p), p)
        rec["score"] = rescore(rec, p)
        rec["catalog_handover"] = {
            "session": SESSION, "ruling": "Sam, in session, 2026-12-11",
            "source": {"document": "Calbright College Academic Catalog 2026-2027, effective July 1, 2026",
                       "url": CATALOG_URL, "sha256": CATALOG_SHA256, "pdf_pages": [p["first"], p["last"]],
                       "outcome_pages": p["outcome_pages"],
                       "handover": "kb/program_requirements_handover/calbright_credit_2026-27/"},
            "flag": FLAG, "confidence": CONFIDENCE, "coci_status": m["coci_status"],
            "action": "new_record" if prior is None else "outcomes_hours_measure",
            "before": prior,
            **({"pairing": PAIRING} if p["cn"] == PAIRING["paired_with"] else {}),
        }
        recs[p["cn"]] = rec
        before.append({"control_number": p["cn"], "before": prior})
    return recs, before, out


SOURCES = os.path.join(DEST, "sources.json")


def sources_with_new(recs: dict) -> list:
    """sources.json with the new record's entry read from its program page (method pdf_pages, the hand-over's PDF
    slice), in place of the harvest's no_closed_list entry, which it keeps as handover_before. Every other entry is
    left as the reader filed it."""
    with open(SOURCES, encoding="utf-8") as fh:
        src = json.load(fh)
    load, _ = plan()
    pages = {p["cn"]: p for p in load}
    out = []
    for e in src:
        cn = str(e.get("control_number"))
        rec = recs.get(cn)
        if rec is None or rec["catalog_handover"]["action"] != "new_record":
            out.append(e)
            continue
        prior = e.get("handover_before") or {k: v for k, v in e.items() if k != "control_number"}
        p = pages[cn]
        codes = [c["code"] for b in rec["record"]["blocks"] for c in b["courses"]]
        out.append({"control_number": cn, "title": e.get("title"), "award": e.get("award"), "shape": e.get("shape"),
                    "method": "pdf_pages", "coverage": 1.0, "codes_found": codes,
                    "source": {"url": rec["source_url"], "title": None, "h1": None, "text_from": "pdf_pages",
                               "label": None, "pages": list(range(p["first"], p["last"] + 1)),
                               "extractor": "hand-over (%s)" % SESSION},
                    "listed": len(p["m"]["course_file_codes"].split()),
                    "text_chars": len(page_text(p["first"], p["last"])),
                    "handover_before": prior})
    return out


def _q(v) -> str:
    if v is None:
        return "null"
    if isinstance(v, bool):
        return "true" if v else "false"
    if isinstance(v, (int, float)):
        return repr(v)
    return "'" + str(v).replace("'", "''") + "'"


def _qj(v) -> str:
    return _q(json.dumps(v, ensure_ascii=False, sort_keys=True, separators=(",", ":"))) + "::jsonb"


HEADER = """-- declared-rows: public.program_requirement_records {n}
-- Calbright College's 2026-27 catalog (S793; Sam, in session, 2026-12-11), from COBIx's hand-over
-- (kb/program_requirements_handover/calbright_credit_2026-27/). Built by kb/_calbright_catalog_s793.py; --check
-- fails when this file no longer matches the committed records. Receipt:
-- kb/receipts/program_requirement_records_calbright_catalog_s793.json.
-- {u} guarded UPDATEs: each row takes the program outcomes, the clock hours, the total and measure "hours" (44618 and
-- 38571 move from "units") and its program page, as load_rows() posts the committed record. The guard: the row holds
-- the run the hand-over compared, no person checked it, its measure is the one the hand-over recorded and it has no
-- program outcomes yet. 1 INSERT: 42338 Data Analysis, unchecked, run {run}, ON CONFLICT DO NOTHING.
-- The statement writes all {n} rows or raises, so nothing is written. The runner copies each updated row into
-- program_requirement_records_backup_m<version> first; the UPDATE also returns each row's before-values.
-- 38573 takes the noncredit Information Technology Support Program; 46480 (Approved credit) is not touched.
-- Privacy (Rule 10 a3): public catalog data; no student or staff detail. The workflow writer of this table,
-- program-requirements-college.yml, is dismissed in kb/governance_surface_map.json for the same reason.
-- ROLLBACK: kb/migrations/2026-12-11_s793_calbright_catalog_records_rollback.sql
"""


def rows_for(recs: dict) -> list[dict]:
    import _program_requirements_college as C
    rows, skipped = C.load_rows(COLLEGE)
    by = {r["control_number"]: r for r in rows}
    bad = [s for s in skipped if s["control_number"] in recs]
    if bad:
        raise SystemExit("load_rows leaves out %s" % bad)
    return [by[cn] for cn in sorted(recs)]


def migration_sql(rows: list[dict], before: dict) -> str:
    upd = [r for r in rows if before.get(r["control_number"])]
    ins = [r for r in rows if not before.get(r["control_number"])]
    vals = ",\n".join(
        "  (%d, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)" % (
            i + 1, _q(r["control_number"]), before[r["control_number"]]["extracted_run"],
            _q(before[r["control_number"]]["program"]["measure"]), _q(r["program_title"]), _q(r["award"]),
            _q(r["catalog_year"]), _q(r["source_url"]), _q(r["measure"]), _q(r["total_min"]), _q(r["total_max"]),
            _qj(r["record"]), _qj(r["checks"]))
        for i, r in enumerate(upd))
    ivals = ",\n".join(
        "  (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, false, null::text, null::timestamptz, %s::bigint)" % (
            _q(COLLEGE), _q(r["control_number"]), _q(r["program_title"]), _q(r["award"]), _q(r["catalog_year"]),
            _q(r["source_url"]), _q(r["measure"]), _q(r["total_min"]), _q(r["total_max"]),
            _qj(r["record"]) + ", " + _qj(r["checks"]), r["extracted_run"])
        for r in ins)
    return HEADER.format(n=len(rows), u=len(upd), run=HANDOVER_RUN) + f"""
with v(i, control_number, before_run, before_measure, program_title, award, catalog_year, source_url, measure,
       total_min, total_max, record, checks) as (values
{vals}),
g as (select count(*) as n from v join public.program_requirement_records r
        on r.college = {_q(COLLEGE)} and r.control_number = v.control_number
       where r.extracted_run = v.before_run and r.checked is not true and r.measure = v.before_measure
         and coalesce(jsonb_array_length(r.record->'program'->'outcomes'), 0) = 0),
b as (select v.i, r.control_number, r.program_title, r.award, r.catalog_year, r.source_url, r.measure, r.total_min,
             r.total_max, r.record, r.checks, r.extracted_run
        from v join public.program_requirement_records r
          on r.college = {_q(COLLEGE)} and r.control_number = v.control_number),
u as (
update public.program_requirement_records r
   set program_title = v.program_title, award = v.award, catalog_year = v.catalog_year, source_url = v.source_url,
       measure = v.measure, total_min = v.total_min, total_max = v.total_max, record = v.record, checks = v.checks
  from v, g
 where g.n = {len(upd)} and r.college = {_q(COLLEGE)} and r.control_number = v.control_number
   and r.extracted_run = v.before_run and r.checked is not true and r.measure = v.before_measure
   and coalesce(jsonb_array_length(r.record->'program'->'outcomes'), 0) = 0
returning v.i, r.control_number),
n as (
insert into public.program_requirement_records (
  college, control_number, program_title, award, catalog_year, source_url, measure, total_min, total_max,
  record, checks, checked, checked_by, checked_at, extracted_run)
select * from (values
{ivals}) as x(college, control_number, program_title, award, catalog_year, source_url, measure, total_min, total_max,
             record, checks, checked, checked_by, checked_at, extracted_run)
 where (select n from g) = {len(upd)}
on conflict (college, control_number) do nothing
returning control_number)
select case when (select count(*) from u) = {len(upd)} and (select count(*) from n) = {len(ins)}
            then json_build_object('updated', (select json_agg(control_number order by control_number) from u),
                                   'inserted', (select json_agg(control_number) from n),
                                   'before', (select json_agg(json_build_object(
                                       'control_number', b.control_number, 'program_title', b.program_title,
                                       'award', b.award, 'catalog_year', b.catalog_year, 'source_url', b.source_url,
                                       'measure', b.measure, 'total_min', b.total_min, 'total_max', b.total_max,
                                       'record', b.record, 'checks', b.checks, 'extracted_run', b.extracted_run)
                                       order by b.i) from b where b.i in (select i from u)))
            else ('s793 guard: ' || (select n from g) || ' of {len(upd)} rows matched the guard, '
                  || (select count(*) from u) || ' updated, ' || (select count(*) from n)
                  || ' of {len(ins)} inserted (42338 already live?)')::int::text::json end as returned;

-- Read back: expect {len(upd)} rows with outcomes and measure hours, and 42338 at run {HANDOVER_RUN}.
--   select json_build_object('with_plos', count(*) filter (where jsonb_array_length(record->'program'->'outcomes') > 0),
--     'hours', count(*) filter (where measure = 'hours'), 'plos', sum(jsonb_array_length(record->'program'->'outcomes')))
--   from public.program_requirement_records where college = {_q(COLLEGE)}
--     and control_number in ({", ".join(_q(r["control_number"]) for r in rows)});
"""


def preread_sql(rows: list[dict], before: dict) -> str:
    keys = ", ".join(_q(r["control_number"]) for r in rows)
    return f"""-- Pre-read for kb/migrations/2026-12-11_s793_calbright_catalog_records.sql (S793), read-only: one SELECT, one JSON
-- value. Each of the {len(rows)} control numbers as it stands live (run, checked, measure, total, outcome count), what
-- the guard expects, and the state's status of each program and of 42338's courses.
select json_build_object(
'rows', (select json_agg(json_build_object('cn', r.control_number, 'run', r.extracted_run, 'checked', r.checked,
                 'measure', r.measure, 'total_min', r.total_min,
                 'plos', coalesce(jsonb_array_length(r.record->'program'->'outcomes'), 0)) order by r.control_number)
           from public.program_requirement_records r
          where r.college = {_q(COLLEGE)} and r.control_number in ({keys})),
'expect', json_build_object('updated_run', {next(iter(b for b in before.values() if b))["extracted_run"]},
                            'unchecked', true, 'plos', 0, 'absent', json_build_array('42338')),
'coci', (select json_agg(json_build_object('cn', p.control_number, 'status', p.status) order by p.control_number)
           from public.coci_college_programs p
          where p.college = {_q(COLLEGE)} and p.control_number in ({keys}, '41215', '42862', '46480')),
'courses_42338', (select json_agg(json_build_object('code', c.course_code, 'course_cn', c.course_control_number))
                    from public.coci_program_courses c
                   where c.college = {_q(COLLEGE)} and c.program_control_number = '42338'));
"""


def rollback_sql(rows: list[dict], before: dict) -> str:
    upd = [r for r in rows if before.get(r["control_number"])]
    ins = [r for r in rows if not before.get(r["control_number"])]
    ukeys = ", ".join(_q(r["control_number"]) for r in upd)
    return f"""-- declared-rows: public.program_requirement_records {len(rows)}
-- Rollback for kb/migrations/2026-12-11_s793_calbright_catalog_records.sql (S793), NOT applied. Before it runs, put the
-- forward run's version (its migrate receipt, backup_tables) in place of VERSION below: the runner's backup table holds
-- each of the {len(upd)} updated rows whole as it stood. The forward UPDATE's returned "before" holds the same values.
-- It restores a row only while its extracted_run still equals its backup copy's (the forward run leaves that run
-- unchanged, so this stops a restore over a later re-read, not over a later edit) and no person checked it since,
-- and it deletes 42338 only while it is unchecked at run
-- {HANDOVER_RUN}. It writes all {len(rows)} or raises.
with r as (
update public.program_requirement_records t
   set program_title = b.program_title, award = b.award, catalog_year = b.catalog_year, source_url = b.source_url,
       measure = b.measure, total_min = b.total_min, total_max = b.total_max, record = b.record, checks = b.checks
  from public.program_requirement_records_backup_mVERSION b
 where t.college = {_q(COLLEGE)} and b.college = t.college and b.control_number = t.control_number
   and t.control_number in ({ukeys}) and t.checked is not true and t.extracted_run = b.extracted_run
returning t.control_number),
d as (
delete from public.program_requirement_records
 where college = {_q(COLLEGE)} and control_number in ({", ".join(_q(r["control_number"]) for r in ins)})
   and checked is not true and extracted_run = {HANDOVER_RUN}
returning control_number)
select case when (select count(*) from r) = {len(upd)} and (select count(*) from d) = {len(ins)}
            then json_build_object('restored', (select json_agg(control_number) from r),
                                   'deleted', (select json_agg(control_number) from d))
            else ('s793 rollback: ' || (select count(*) from r) || ' of {len(upd)} restored, '
                  || (select count(*) from d) || ' of {len(ins)} deleted')::int::text::json end as returned;
"""


def round_file() -> dict:
    with open(os.path.join(HANDOVER, "coci_not_in_catalog.json"), encoding="utf-8") as fh:
        nic = json.load(fh)
    rows = [e for e in nic if e.get("status") == "Active"]
    progs = []
    for e in rows:
        cn = str(e.get("control_number"))
        if cn not in COCI_ONLY:
            raise SystemExit("an Active program outside the catalog that Sam did not name: %s" % cn)
        progs.append({"college": COLLEGE, "slug": SLUG, "cn": cn, "title": e.get("title"), "award": e.get("award"),
                      "recommendation": "D", "flag": "coci_only_not_in_catalog", "bar": 20,
                      "evidence": "the college's whole 2026-27 catalog (102 pages, sha256 %s...) prints no page for "
                                  "this program; its state course list is %s"
                                  % (CATALOG_SHA256[:8], ", ".join(e.get("state_course_list") or []) or "empty")})
    if sorted(p["cn"] for p in progs) != sorted(COCI_ONLY):
        raise SystemExit("the hand-over's Active programs outside the catalog are %s" % [p["cn"] for p in progs])
    return {"round": "calbright-catalog-2026-12-11", "session": SESSION,
            "ruling": "Sam, in session, 2026-12-11: \"Flag 41215 and 42862 as possibly COCI-only.\"",
            "source": "kb/program_requirements_handover/calbright_credit_2026-27/coci_not_in_catalog.json",
            "label": "active on the CO curriculum inventory but not in the current college catalog",
            "flag": "coci_only_not_in_catalog", "letter": "D", "bar": 20,
            "rule": "the college's whole current catalog was read (a hand-over of the full PDF) and printed nothing "
                    "for the program; read ahead of the Nov 28 round, whose letter C rested on no catalog to check",
            "totals": {"n": len(progs), "colleges": 1},
            "programs": sorted(progs, key=lambda p: p["cn"])}


def receipt(rows: list[dict], before: dict, out: list[dict], recs: dict) -> dict:
    return {
        "session": SESSION, "college": COLLEGE, "table": "public.program_requirement_records",
        "migration": os.path.relpath(MIGRATION, ROOT), "preread": os.path.relpath(PREREAD, ROOT),
        "rollback": os.path.relpath(ROLLBACK, ROOT), "flag": FLAG, "confidence": CONFIDENCE,
        "source": {"url": CATALOG_URL, "sha256": CATALOG_SHA256, "catalog_year": CATALOG_YEAR},
        "counts": {"updated": sum(1 for r in rows if before.get(r["control_number"])),
                   "inserted": sum(1 for r in rows if not before.get(r["control_number"])),
                   "program_outcomes": sum(len(recs[r["control_number"]]["record"]["program"]["outcomes"])
                                           for r in rows),
                   "active_programs": sum(1 for r in rows if recs[r["control_number"]]["catalog_handover"]
                                          ["coci_status"] == "Active"),
                   "active_outcomes": sum(len(recs[r["control_number"]]["record"]["program"]["outcomes"])
                                          for r in rows if recs[r["control_number"]]["catalog_handover"]
                                          ["coci_status"] == "Active"),
                   "units_to_hours": sorted(cn for cn, b in before.items() if b and b["program"]["measure"] == "units"),
                   "left_out": len(out)},
        "pairing": PAIRING, "possibly_coci_only": os.path.relpath(ROUND, ROOT),
        "left_out": out,
        "rows": [{"control_number": r["control_number"], "action": "update" if before.get(r["control_number"])
                  else "insert", "before": before.get(r["control_number"]),
                  "after": {"measure": r["measure"], "total_min": r["total_min"], "total_max": r["total_max"],
                            "source_url": r["source_url"],
                            "outcomes": len(r["record"]["program"]["outcomes"]),
                            "course_hours": [[c["code"], c["units"]] for b in r["record"]["blocks"]
                                             for c in b["courses"]],
                            "checks": r["checks"], "extracted_run": r["extracted_run"]}}
                 for r in rows],
        "undo": "kb/migrations/2026-12-11_s793_calbright_catalog_records_rollback.sql, VERSION from the apply's "
                "migrate receipt; or restore from program_requirement_records_backup_m<version> and delete 42338 at "
                "run %s" % HANDOVER_RUN,
    }


def dump(obj) -> str:
    return json.dumps(obj, ensure_ascii=False, indent=1) + "\n"


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("--check", action="store_true")
    a = ap.parse_args(argv)
    recs, before_list, out = build_records()
    before = {b["control_number"]: b["before"] for b in before_list}
    want = {os.path.join(RECORDS, cn + ".json"): dump(r) for cn, r in recs.items()}
    want[SOURCES] = dump(sources_with_new(recs))
    if not a.check:
        for path, text in want.items():
            with open(path, "w", encoding="utf-8") as fh:
                fh.write(text)
    rows = rows_for(recs)
    files = dict(want)
    files[MIGRATION] = migration_sql(rows, before)
    files[PREREAD] = preread_sql(rows, before)
    files[ROLLBACK] = rollback_sql(rows, before)
    files[ROUND] = dump(round_file())
    files[RECEIPT] = dump(receipt(rows, before, out, recs))
    stale = []
    for path, text in files.items():
        try:
            with open(path, encoding="utf-8") as fh:
                have = fh.read()
        except OSError:
            have = None
        if have != text:
            stale.append(os.path.relpath(path, ROOT))
            if not a.check:
                os.makedirs(os.path.dirname(path), exist_ok=True)
                with open(path, "w", encoding="utf-8") as fh:
                    fh.write(text)
    for s in out:
        print("left out: %s: %s" % (s.get("control_number") or s.get("catalog_program"), s["why"]))
    c = receipt(rows, before, out, recs)["counts"]
    print("%d rows (%d updated, %d inserted), %d program outcomes (%d on %d Active programs), units to hours %s"
          % (len(rows), c["updated"], c["inserted"], c["program_outcomes"], c["active_outcomes"],
             c["active_programs"], c["units_to_hours"]))
    if a.check and stale:
        print("stale against the hand-over: %s (run python3 kb/_calbright_catalog_s793.py)" % ", ".join(stale))
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
