#!/usr/bin/env python3
"""_program_webcms_extract.py: a college's WebCMS programs-of-study extract, as add-only rows for
public.program_webcms_extract (S765, 2026-12-02).

COBIx's load note (relayed by Sam, 2026-12-02, "nothing needed from Sam"): load Pedro's Mt. SAC WebCMS extract
INSERT-only, new rows only, with a receipt; the Programs bot owns this area and COBIx reviews. The file carries program
fields and program outcome text, one row per program and award, and no course lists, so it never joins to an outline.
It is evidence beside COCI and the program record: no row here sets a program's status, award, units or outcomes, and
nothing here writes program_requirement_records, coci_college_programs or course_outcomes.

THE KEY MAP (the note, section 3):
  control_number  Program_Control_Number_SP00 zero-padded to 5 digits; a blank stays null. SP00 repeats across a
                  program's awards, so it never identifies one row.
  fingerprint     md5 of college | padded SP00 | program type | approved date | title. Exact duplicate rows collapse
                  to one; (college, fingerprint) is the table's key, so a rerun adds nothing.
  row_class       against the committed COCI program export (tmc/source_data/coci_program_export_2026-06-17.csv),
                  the programs COCI lists as Active, Active - Teachout Only or Approved (kb/_commons_data_live.py's
                  set): agree (COCI holds the control number and the award family matches; every title matched),
                  coci_award_null (COCI holds it with no award, the row supplies one), award_conflict (the award
                  family differs), not_in_coci, no_control_number. Award families: degree (A.A., A.S., A.A-T, A.S-T,
                  B.S.), credit certificate (Certificate of Achievement, Skills Certificate, Credit Certificate) and
                  noncredit (Noncredit Certificate, COCI's Noncredit program).
  Text            HTML stripped, entities decoded, whitespace collapsed. plo_text = _DevelopedSLODescription,
                  goals_objectives = _ProgramGoalsObjectives. _OtherProgramGoal, _MainCompetencies and
                  _SampleProgramLevel are blank on every row and skipped. Each record carries _TopCode twice with the
                  same value; json keeps the last.

FLAGS AND CONFIDENCE (the note, section 4; Sam's Dec 1 rule: load now, flag, delete in a batch later if needed):
  agree 80 (+ units_differs_from_record, top_differs_from_coci, cip_malformed, webcms_status_approved_in_coci,
  plo_text_present_record_has_outcomes where they hold) · coci_award_null 70 + award_from_webcms_only ·
  award_conflict 20 + webcms_award_conflict · not_in_coci 40 + not_in_coci, webcms_status_inactive ·
  no_control_number 25 + no_control_number and webcms_status_deleted or webcms_status_draft.
  The two record flags compare with the program record: by default the committed Mt. SAC record files the program
  record load read (RECORDS_DIR); --records names a JSON of the live read in their place,
  [{control_number, total_min, total_max, has_outcomes}], from this module's RECORDS_SQL. units_differs_from_record
  holds when both sides state units and either end differs.

Usage:
  python3 kb/_program_webcms_extract.py --dry                 the counts, against the note's
  python3 kb/_program_webcms_extract.py --records R.json --sql kb/migrations/<load>.sql --receipt <receipt>.json
Guard: tests/program_webcms_extract_test.py.
"""
from __future__ import annotations

import argparse
import collections
import csv
import glob
import hashlib
import html
import json
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
SRC = os.path.join("kb", "reference", "programs", "mtsac", "webcms", "20261202_MtSACOfficialPOS.json")
SRC_SHA256 = "38122f19772d2f07454191c9d37c8f90c52a02b77ebb9f0bbc834eba984fd861"
COCI = os.path.join("tmc", "source_data", "coci_program_export_2026-06-17.csv")
CIP = os.path.join("kb", "reference", "CIPCode2020.csv")
RECORDS_DIR = os.path.join("kb", "program_requirements_college", "mt_san_antonio", "records")
COLLEGE = "Mt. San Antonio College"
COCI_COLLEGE = "MT. SAN ANTONIO"
READ_RUN = 2026120201          # this load's run: the undo deletes by it
COCI_KEPT = {"Active", "Active - Teachout Only", "Approved"}
# The note's dry-run expectations (section 5): a differing count stops the load.
EXPECT = {"read": 293, "collapsed": 9, "load": 284,
          "classes": {"agree": 219, "coci_award_null": 6, "award_conflict": 44, "not_in_coci": 4,
                      "no_control_number": 11}}
CONFIDENCE = {"agree": 80, "coci_award_null": 70, "award_conflict": 20, "not_in_coci": 40, "no_control_number": 25}
CLASS_FLAGS = {"coci_award_null": ["award_from_webcms_only"], "award_conflict": ["webcms_award_conflict"],
               "not_in_coci": ["not_in_coci"], "no_control_number": ["no_control_number"]}
RECORDS_SQL = ("select json_agg(json_build_object('control_number', control_number, 'total_min', total_min, "
               "'total_max', total_max, 'has_outcomes', coalesce(jsonb_typeof(record->'program'->'outcomes') = 'array' "
               "and jsonb_array_length(record->'program'->'outcomes') > 0, false)) order by control_number) "
               "from public.program_requirement_records where college = 'Mt. San Antonio College';")
# Before and after the load: the four tables that must not change, and this table's Mt. SAC rows (0 before; the table
# is new, so before the table migration the last key reads null).
LIVE_COUNTS_SQL = (
    "select json_build_object("
    "'program_requirement_records', (select count(*) from public.program_requirement_records "
    "where college = 'Mt. San Antonio College'), "
    "'coci_college_programs', (select count(*) from public.coci_college_programs "
    "where college ilike '%san antonio%'), "
    "'program_source_registry', (select count(*) from public.program_source_registry), "
    "'course_outcomes', (select count(*) from public.course_outcomes where college = 'Mt. San Antonio College'), "
    "'program_webcms_extract_exists', to_regclass('public.program_webcms_extract') is not null);")
# The live COCI rows the flags could be read against (the dry run reads the committed 2026-06-17 export).
COCI_LIVE_SQL = (
    "select json_agg(json_build_object('control_number', control_number, 'award', award, 'top_code', top_code, "
    "'status', status) order by control_number) from public.coci_college_programs where college ilike '%san antonio%';")
COLUMNS = ["college", "control_number", "program_title", "program_type", "coci_award", "row_class", "webcms_status",
           "approved_date", "top_code", "cip_code", "soc_code", "program_goal", "units_min", "units_max",
           "goals_objectives", "catalog_description", "plo_text", "developed_slo", "slo_link", "fingerprint",
           "source_sha256", "confidence", "flags", "read_run"]

WEBCMS_FAMILY = {"Associate in Science Degree": "degree", "Associate in Arts Degree": "degree",
                 "Associate in Science for Transfer": "degree", "Associate in Arts for Transfer": "degree",
                 "Certificate of Achievement": "credit_certificate", "Skills Certificate": "credit_certificate",
                 "Credit Certificate": "credit_certificate", "Noncredit Certificate": "noncredit"}


def clean(v) -> str:
    """HTML stripped, entities decoded, whitespace collapsed."""
    s = "" if v is None else str(v)
    s = re.sub(r"<[^>]+>", " ", s)
    s = html.unescape(s)
    return re.sub(r"\s+", " ", s).strip()


def pad(sp00):
    """Program_Control_Number_SP00 as five digits ("03001"); a blank stays None."""
    s = "" if sp00 is None else str(sp00).strip()
    if not s:
        return None
    return s.zfill(5) if s.isdigit() else s


def coci_family(award: str):
    a = (award or "").strip()
    if not a:
        return None
    if a.startswith(("A.S.", "A.A", "Baccalaureate")):
        return "degree"
    if a.startswith("Certificate of Achievement"):
        return "credit_certificate"
    if a.startswith("Noncredit"):
        return "noncredit"
    return "other:" + a


def top6(s):
    """'050200 *Accounting' or '0502.00* Accounting' -> '050200'; anything else -> None."""
    m = re.match(r"\s*(\d{4})\.?(\d{2})", s or "")
    return m.group(1) + m.group(2) if m else None


def cip6(s, valid):
    """A CIP code as six digits when it is one the CIP 2020 taxonomy holds, else None."""
    t = (s or "").strip()
    m = re.fullmatch(r"(\d{2})\.?(\d{4})", t)
    if not m:
        return None
    code = m.group(1) + m.group(2)
    return code if code in valid else None


def units_differ(a, b) -> bool:
    """True when both sides state units and either end differs (a missing max reads as the min)."""
    (amin, amax), (bmin, bmax) = a, b
    if amin is None or bmin is None:
        return False
    return amin != bmin or (amax if amax is not None else amin) != (bmax if bmax is not None else bmin)


def committed_records(root=ROOT) -> dict:
    """control number -> {total_min, total_max, has_outcomes} from the committed Mt. SAC program records (the files
    the program record load read). RECORDS_SQL is the live read of the same; --records takes it in their place."""
    out = {}
    for p in sorted(glob.glob(os.path.join(root, RECORDS_DIR, "*.json"))):
        with open(p, encoding="utf-8") as f:
            d = json.load(f)
        prog = (d.get("record") or {}).get("program") or {}
        tu = prog.get("total_units") or {}
        out[str(d.get("control_number"))] = {"total_min": tu.get("min"), "total_max": tu.get("max"),
                                             "has_outcomes": bool(prog.get("outcomes"))}
    return out


def fmt(v):
    return "?" if v is None else ("%g" % v)


def num(s):
    if isinstance(s, (int, float)) and not isinstance(s, bool):
        return float(s)
    t = (s or "").strip()
    try:
        return float(t) if t else None
    except ValueError:
        return None


def date10(s):
    t = (s or "").strip()
    return t[:10] if re.match(r"\d{4}-\d{2}-\d{2}", t) else None


def fingerprint(college, cn, program_type, approved, title) -> str:
    return hashlib.md5("|".join([college, cn or "", program_type, approved or "", title]).encode("utf-8")).hexdigest()


def load_cip(root=ROOT) -> set:
    out = set()
    with open(os.path.join(root, CIP), newline="", encoding="utf-8-sig", errors="replace") as f:
        for r in csv.DictReader(f):
            c = (r.get("CIPCode") or "").strip().lstrip("=").strip('"')
            m = re.fullmatch(r"(\d{2})\.(\d{4})", c)
            if m:
                out.add(m.group(1) + m.group(2))
    return out


def load_coci(root=ROOT, college=COCI_COLLEGE) -> dict:
    """control number -> the COCI program row, for the kept statuses only."""
    out = {}
    with open(os.path.join(root, COCI), newline="", encoding="utf-8-sig", errors="replace") as f:
        for r in csv.DictReader(f):
            if r["COLLEGE"] == college and r["STATUS"] in COCI_KEPT:
                out[r["CONTROL NUMBER"]] = r
    return out


def load_coci_all(root=ROOT, college=COCI_COLLEGE) -> list:
    with open(os.path.join(root, COCI), newline="", encoding="utf-8-sig", errors="replace") as f:
        return [r for r in csv.DictReader(f) if r["COLLEGE"] == college]


def coci_units(r):
    """(min, max) from COCI's MAJOR UNITS ('28.00-28.00/29.00-29.00': min range / max range), else CERT UNITS."""
    for col in ("MAJOR UNITS", "CERT UNITS"):
        s = (r.get(col) or "").strip()
        if s:
            parts = s.split("/")
            lo = num(parts[0].split("-")[0])
            hi = num(parts[-1].split("-")[0]) if len(parts) > 1 else num(parts[0].split("-")[-1])
            return lo, hi
    return None, None


def title_key(s):
    return re.sub(r"\W+", "", (s or "").lower())


def convert(records_in, coci, cip_valid, sha256, prr=None, coci_all=None):
    """(rows to load, report). prr: control number -> {total_min, total_max, has_outcomes} or None."""
    rows, seen, collapsed = [], {}, []
    for r in records_in:
        cn = pad(r.get("Program_Control_Number_SP00"))
        title = clean(r.get("ProgramTitle"))
        ptype = clean(r.get("_ProgramType"))
        approved = date10(r.get("MtSACAprovedDate"))
        fp = fingerprint(COLLEGE, cn, ptype, approved, title)
        if fp in seen:
            collapsed.append({"control_number": cn, "title": title, "program_type": ptype, "approved_date": approved,
                              "fingerprint": fp})
            continue
        seen[fp] = True
        status = clean(r.get("COCI_ProposalStatus"))
        c = coci.get(cn) if cn else None
        fam = WEBCMS_FAMILY.get(ptype)
        if not cn:
            klass = "no_control_number"
        elif c is None:
            klass = "not_in_coci"
        elif coci_family(c["AWARD"]) is None:
            klass = "coci_award_null"
        elif coci_family(c["AWARD"]) == fam:
            klass = "agree"
        else:
            klass = "award_conflict"
        flags = list(CLASS_FLAGS.get(klass, []))
        cip_raw = clean(r.get("_CIPCode"))
        cip = cip6(cip_raw, cip_valid)
        top = top6(r.get("_TopCode"))
        umin, umax = num(r.get("_MinimumUnits")), num(r.get("_MaximumUnits"))
        plo = clean(r.get("_DevelopedSLODescription"))
        if cip_raw and not cip:
            flags.append("cip_malformed")
        if klass == "agree":
            if top and top != top6(c.get("TOP CODE")):
                flags.append("top_differs_from_coci")
            if c["STATUS"] == "Approved":
                flags.append("webcms_status_approved_in_coci")
            rec = (prr or {}).get(cn)
            if rec is not None:
                if units_differ((umin, umax), (num(rec.get("total_min")), num(rec.get("total_max")))):
                    flags.append("units_differs_from_record")
                if plo and rec.get("has_outcomes"):
                    flags.append("plo_text_present_record_has_outcomes")
        if status in ("Inactive", "Deleted", "Draft"):
            flags.append("webcms_status_" + status.lower())
        rows.append({
            "college": COLLEGE, "control_number": cn, "program_title": title, "program_type": ptype,
            "coci_award": (c["AWARD"].strip() or None) if c else None, "row_class": klass, "webcms_status": status or None,
            "approved_date": approved, "top_code": top, "cip_code": cip, "soc_code": clean(r.get("_SOCCode")) or None,
            "program_goal": clean(r.get("_ProgramGoal")) or None, "units_min": umin, "units_max": umax,
            "goals_objectives": clean(r.get("_ProgramGoalsObjectives")) or None,
            "catalog_description": clean(r.get("_CatalogDescription")) or None, "plo_text": plo or None,
            "developed_slo": clean(r.get("_DevelopedSLO")) or None,
            "slo_link": (r.get("_SLOLink") or "").strip() or None,   # kept as printed
            "fingerprint": fp, "source_sha256": sha256, "confidence": CONFIDENCE[klass],
            "flags": sorted(set(flags), key=flags.index), "read_run": READ_RUN})
    rows.sort(key=lambda x: (x["college"], x["fingerprint"]))
    return rows, report(records_in, rows, collapsed, coci_all, prr)


def hunts(rows, coci_all):
    """The note's three hunt rows (section 6), counted from the rows."""
    active_by_title = collections.defaultdict(list)
    for c in coci_all or []:
        if c["STATUS"] == "Active":
            active_by_title[title_key(c["TITLE"])].append(c)
    gone = []
    for r in rows:
        if r["webcms_status"] in ("Deleted", "Inactive"):
            hits = active_by_title.get(title_key(r["program_title"])) or []
            fam = WEBCMS_FAMILY.get(r["program_type"])
            hits = [h for h in hits if coci_family(h["AWARD"]) == fam] or hits
            if hits and r["control_number"] is None:
                gone.append({"title": r["program_title"], "webcms_status": r["webcms_status"],
                             "coci_control_number": hits[0]["CONTROL NUMBER"], "coci_award": hits[0]["AWARD"]})
    return {"award_conflict": [r for r in rows if r["row_class"] == "award_conflict"],
            "no_control_number": [r for r in rows if r["row_class"] == "no_control_number"],
            "gone_in_webcms_active_in_coci": gone}


def report(records_in, rows, collapsed, coci_all, prr):
    flags = collections.Counter(f for r in rows for f in r["flags"])
    agree_flags = collections.Counter(f for r in rows if r["row_class"] == "agree" for f in r["flags"])
    h = hunts(rows, coci_all)
    return {
        "read": len(records_in), "collapsed": len(collapsed), "load": len(rows),
        "classes": dict(collections.Counter(r["row_class"] for r in rows)),
        "flags": dict(flags), "agree_flags": dict(agree_flags),
        "with_plo_text": sum(1 for r in rows if r["plo_text"]),
        "with_goals_objectives": sum(1 for r in rows if r["goals_objectives"]),
        "with_valid_cip": sum(1 for r in rows if r["cip_code"]),
        "with_units": sum(1 for r in rows if r["units_min"] is not None or r["units_max"] is not None),
        "record_flags_computed": prr is not None,
        "collapsed_rows": collapsed,
        "hunts": {"award_conflict": len(h["award_conflict"]), "no_control_number": len(h["no_control_number"]),
                  "gone_in_webcms_active_in_coci": len(h["gone_in_webcms_active_in_coci"])},
    }


def differences(rep) -> list:
    out = []
    for k in ("read", "collapsed", "load"):
        if rep[k] != EXPECT[k]:
            out.append("%s: %s, the note says %s" % (k, rep[k], EXPECT[k]))
    for k, v in EXPECT["classes"].items():
        if rep["classes"].get(k, 0) != v:
            out.append("class %s: %s, the note says %s" % (k, rep["classes"].get(k, 0), v))
    return out


def lit(v):
    if v is None:
        return "null"
    if isinstance(v, bool):
        return "true" if v else "false"
    if isinstance(v, (int, float)):
        return ("%g" % v) if isinstance(v, float) else str(v)
    if isinstance(v, list):
        return "array[%s]::text[]" % ", ".join(lit(x) for x in v) if v else "'{}'::text[]"
    return "'" + str(v).replace("'", "''") + "'"


def sql(rows, rep, name, receipt_path) -> str:
    head = [
        "-- %s: Mt. SAC's WebCMS programs-of-study extract into public.program_webcms_extract (S765, 2026-12-02)." % name,
        "-- declared-rows: public.program_webcms_extract %d max" % len(rows),
        "--",
        "-- COBIx's load note, relayed by Sam on 2026-12-02 (\"nothing needed from Sam\"): INSERT-only, new rows only,",
        "-- one row per program and award from Pedro's extract (%s, sha256 %s)." % (SRC.replace(os.sep, "/"), SRC_SHA256),
        "-- Generated by kb/_program_webcms_extract.py; never hand-edited. Classes: %s." % ", ".join(
            "%s %d" % (k, rep["classes"].get(k, 0)) for k in EXPECT["classes"]),
        "-- Needs the table first: kb/migrations/2026-12-02_s765_program_webcms_extract_table.sql.",
        "-- Receipt: %s. Undo: delete from public.program_webcms_extract where college='%s' and read_run = %d;"
        % (receipt_path, COLLEGE, READ_RUN),
        "",
        "insert into public.program_webcms_extract (%s) values" % ", ".join(COLUMNS),
    ]
    vals = ["  (%s)" % ", ".join(lit(r[c]) for c in COLUMNS) for r in rows]
    return "\n".join(head) + "\n" + ",\n".join(vals) + "\non conflict (college, fingerprint) do nothing;\n"


def read_source(path):
    raw = open(path, "rb").read()
    return raw, json.loads(raw)


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("--src", default=os.path.join(ROOT, SRC))
    ap.add_argument("--records", help="JSON of RECORDS_SQL's live read (program_requirement_records)")
    ap.add_argument("--dry", action="store_true")
    ap.add_argument("--sql", help="write the load migration here")
    ap.add_argument("--receipt", help="write the dry-run receipt here")
    ap.add_argument("--name", default="s765_mtsac_webcms_pos_load")
    a = ap.parse_args(argv)
    raw, data = read_source(a.src)
    sha = hashlib.sha256(raw).hexdigest()
    if sha != SRC_SHA256:
        print("STOP: the source's sha256 is %s, the note's is %s" % (sha, SRC_SHA256))
        return 2
    if a.records:
        got = json.load(open(a.records, encoding="utf-8")) or []
        prr = {str(x["control_number"]): x for x in got}
        records_from = a.records
    else:
        prr = committed_records()
        records_from = RECORDS_DIR.replace(os.sep, "/") + " (committed, %d files)" % len(prr)
    rows, rep = convert(data, load_coci(), load_cip(), sha, prr, load_coci_all())
    diff = differences(rep)
    print(json.dumps({k: v for k, v in rep.items() if k != "collapsed_rows"}, indent=1))
    print("record flags read from " + records_from)
    if diff:
        print("STOP, the dry run differs from the note:\n  " + "\n  ".join(diff))
        return 1
    print("dry run matches the note: read %(read)d, collapsed %(collapsed)d, load %(load)d" % rep)
    if a.sql:
        rel = os.path.relpath(a.receipt, ROOT) if a.receipt else "(none)"
        with open(a.sql, "w", encoding="utf-8") as f:
            f.write(sql(rows, rep, a.name, rel))
    if a.receipt:
        h = hunts(rows, load_coci_all())
        with open(a.receipt, "w", encoding="utf-8") as f:
            json.dump({"name": a.name, "table": "public.program_webcms_extract", "college": COLLEGE,
                       "read_run": READ_RUN, "source": SRC.replace(os.sep, "/"), "source_sha256": sha,
                       "provenance": "Pedro, Mt. SAC WebCMS programs-of-study extract, provided 2026-12-02 at Sam's "
                                     "request; COBIx's load note of 2026-12-02",
                       "records_compared_with": records_from,
                       "coci_compared_with": COCI.replace(os.sep, "/") + " (statuses %s)" % ", ".join(sorted(COCI_KEPT)),
                       "dry_run": {k: v for k, v in rep.items()},
                       "hunt_examples": {
                           "award_conflict": ["%s %s (%s; COCI: %s)" % (r["control_number"], r["program_title"],
                                              r["program_type"], r["coci_award"]) for r in h["award_conflict"]],
                           "no_control_number": ["%s (%s %s)" % (r["program_title"], r["webcms_status"],
                                                 r["approved_date"]) for r in h["no_control_number"]],
                           "gone_in_webcms_active_in_coci": h["gone_in_webcms_active_in_coci"]},
                       "top_differs_from_coci": ["%s %s: file %s, COCI %s" % (
                           r["control_number"], r["program_title"], r["top_code"],
                           top6(load_coci()[r["control_number"]]["TOP CODE"]))
                           for r in rows if "top_differs_from_coci" in r["flags"]],
                       "units_differs_from_record": ["%s %s: file %s-%s, record %s-%s" % (
                           r["control_number"], r["program_title"], fmt(r["units_min"]), fmt(r["units_max"]),
                           fmt(num(prr[r["control_number"]].get("total_min"))),
                           fmt(num(prr[r["control_number"]].get("total_max"))))
                           for r in rows if "units_differs_from_record" in r["flags"]],
                       "live": {"note": "the conductor runs these and records the results here; the four tables "
                                        "must not change",
                                "before_after_sql": LIVE_COUNTS_SQL, "records_sql": RECORDS_SQL,
                                "coci_sql": COCI_LIVE_SQL, "before": None, "after": None,
                                "expect_after": {"program_webcms_extract": len(rows)}},
                       "undo": "delete from public.program_webcms_extract where college='%s' and read_run = %d;"
                               % (COLLEGE, READ_RUN)}, f, indent=1, ensure_ascii=False)
            f.write("\n")
    return 0


if __name__ == "__main__":
    sys.exit(main())
