#!/usr/bin/env python3
"""Candidate complete pathways for the CPL Pathways front page.

Reads the repo first: the state's bachelor's list, each college's program
ladders, catalog records, MAP exhibits, CAEP adult-school offerings, and the
TMC overlay. Writes kb/reference/cpl_pathways_candidates.json.

A stage is held only when the repo already holds it. An empty stage carries
the one official public URL that would fill it, or the words "none found".
This script fills those URLs from catalog source_url values and from a
college-to-source table written beside the JSON after a public-page read.

  python3 kb/_build_cpl_pathways_candidates.py
"""
from __future__ import annotations

import json
import os
import re
import sys
from collections import defaultdict

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)
sys.path.insert(0, os.path.join(ROOT, "kb"))

from _seed_college_short_names import normalize  # noqa: E402
from _program_requirements_college import file_code  # noqa: E402

STAGES = (
    "high_school",
    "adult_school",
    "certificate",
    "associate",
    "bachelor",
    "career",
)
HS_RE = re.compile(
    r"high school|\bH\.?S\.?\b|\bROP\b|regional occupational|"
    r"unified school|school district|\bCCAP\b|dual enroll",
    re.I,
)
ADULT_RE = re.compile(r"adult school|adult education|adult ed\b", re.I)
ADT_RE = re.compile(r"\bT\b|for Transfer|ADT|A\.A- T|A\.S\. T|A\.A\. T|A\.S- T", re.I)
APPR_RE = re.compile(r"apprentic", re.I)
PAGE = "https://cpl-initiative.github.io/cpl-project-tracker/#cpl-pathways/college/{college}/record/{control}"
COCI = "https://coci2.ccctechcenter.org/programs"
CCCCO_BACC = (
    "https://www.cccco.edu/about-us/chancellors-office/divisions/"
    "educational-services-and-support/what-we-do/curriculum-and-instruction-unit/"
    "curriculum/baccalaureate-degree-program/"
)
ASSIST = "https://assist.org"
CAEP = "https://caladulted.org"
CCCCO_DE = (
    "https://www.cccco.edu/about-us/chancellors-office/divisions/"
    "educational-services-and-support/what-we-do/dual-enrollment/"
)
MAP = "https://map.rccd.edu"

# Official pages read 2026-12-31. A college missing from a column uses the
# statewide directory named in STATEWIDE.
COLLEGE_SOURCES = {}  # filled from kb/reference/cpl_pathways_candidate_sources.json if present

STATEWIDE = {
    "high_school": CCCCO_DE,
    "adult_school": CAEP,
    "certificate": None,
    "associate": None,
    "bachelor": CCCCO_BACC,
    "career": "https://www.labormarketinfo.edd.ca.gov",
}


def load_js(path, name):
    text = open(path, encoding="utf-8").read()
    m = re.search(r"window\.%s\s*=\s*(\{.*\})\s*;?\s*$" % re.escape(name), text, re.S)
    if not m:
        raise SystemExit("could not parse %s in %s" % (name, path))
    return json.loads(m.group(1))


def loose(code):
    raw = file_code(code) if code else ""
    return re.sub(r"[^A-Z0-9]", "", str(raw or "").upper())


def college_key(name):
    return normalize(name or "")


def read_json(path, default=None):
    if not os.path.exists(path):
        return default
    with open(path, encoding="utf-8") as fh:
        return json.load(fh)


def record_path(slug, control):
    if not slug or not control:
        return None
    p = os.path.join(ROOT, "kb", "program_requirements_college", slug, "records", "%s.json" % control)
    return p if os.path.exists(p) else None


def load_record(slug, control):
    p = record_path(slug, control)
    return read_json(p) if p else None


def record_courses(rec):
    codes = set()
    if not rec:
        return codes
    blocks = ((rec.get("record") or {}).get("blocks")) or []
    for b in blocks:
        for c in b.get("courses") or []:
            if c.get("code"):
                codes.add(loose(c["code"]))
            for alt in c.get("alternatives") or []:
                if isinstance(alt, dict) and alt.get("code"):
                    codes.add(loose(alt["code"]))
                elif isinstance(alt, str):
                    codes.add(loose(alt))
    return {c for c in codes if c}


def record_careers(rec):
    careers = ((rec or {}).get("record") or {}).get("program") or {}
    out = careers.get("careers") or []
    return [c for c in out if c]


def record_url(rec):
    url = (rec or {}).get("source_url") or ""
    return url if url.startswith("http") else ""


def load_ladders():
    idx = read_json(os.path.join(ROOT, "kb", "status", "program_ladders", "index.json"), {})
    by_key = {}
    files = {}
    for college, slug in (idx.get("colleges") or {}).items():
        by_key[college_key(college)] = (college, slug)
        path = os.path.join(ROOT, "kb", "status", "program_ladders", slug + ".json")
        files[slug] = read_json(path, {"college": college, "slug": slug, "programs": {}, "pathways": []})
    return by_key, files


def resolve_college(name, by_key):
    hit = by_key.get(college_key(name))
    if hit:
        return hit
    key = college_key(name)
    for k, v in by_key.items():
        if key and (key in k or k in key):
            return v
    return (name, None)


def load_cer():
    data = load_js(os.path.join(ROOT, "credential_reference_data.js"), "CPL_CREDENTIAL_REFERENCE")
    by_college_course = defaultdict(list)  # (college_key, loose_code) -> [{ut, titles, colleges}]
    hs_by_college = defaultdict(list)
    adult_by_college = defaultdict(list)
    creds_by_college_course = defaultdict(set)
    for u in data.get("unified_titles") or []:
        titles = [u.get("ut") or ""]
        for v in u.get("raw_variants") or []:
            if v.get("r"):
                titles.append(v["r"])
        hs_titles = [t for t in titles if HS_RE.search(t)]
        adult_titles = [t for t in titles if ADULT_RE.search(t)]
        hs = bool(hs_titles)
        adult = bool(adult_titles)
        for art in u.get("articulations") or []:
            for loc in art.get("local") or []:
                code = loose("%s %s" % (loc.get("subj") or "", loc.get("num") or ""))
                for college in loc.get("colleges") or []:
                    ck = college_key(college)
                    row = {
                        "ut": u.get("ut"),
                        "titles": titles,
                        "hs_titles": hs_titles,
                        "adult_titles": adult_titles,
                        "code": code,
                        "college": college,
                    }
                    by_college_course[(ck, code)].append(row)
                    creds_by_college_course[(ck, code)].add(u.get("ut"))
                    if hs:
                        hs_by_college[ck].append(row)
                    if adult:
                        adult_by_college[ck].append(row)
    return {
        "by_course": by_college_course,
        "hs": hs_by_college,
        "adult": adult_by_college,
        "creds": creds_by_college_course,
    }


def load_caep():
    data = read_json(os.path.join(ROOT, "kb", "caep_offerings.json"), {})
    tables = data.get("tables") or {}
    rows = []
    college_counties = defaultdict(set)
    for r in data.get("rows") or []:
        def cell(table, i):
            vals = tables.get(table) or []
            if not isinstance(i, int) or i < 0 or i >= len(vals):
                return None
            return vals[i]
        taught = cell("taught_by", r[3])
        inst = cell("institution", r[2]) or ""
        county = cell("county", r[6])
        creds = cell("credentials", r[10]) or []
        item = {
            "program": r[1],
            "institution": inst,
            "taught_by": taught,
            "county": county,
            "credentials": creds,
        }
        rows.append(item)
        if taught == "college_noncredit":
            college_counties[college_key(inst)].add(county)
    adult = [x for x in rows if x["taught_by"] in ("adult_school", "rop")]
    return adult, college_counties


def pathway_for_control(ladder, control):
    control = str(control) if control is not None else ""
    found = []
    for pw in ladder.get("pathways") or []:
        stops = pw.get("stops") or []
        if any(str(s.get("control_number") or "") == control for s in stops):
            found.append(pw)
        elif any(s.get("level") == "bachelor" and not s.get("control_number") for s in stops) and not control:
            found.append(pw)
    return found


def stops_of(pathways):
    seen = {}
    for pw in pathways:
        for s in pw.get("stops") or []:
            key = (s.get("level"), str(s.get("control_number") or ""), s.get("title"))
            seen[key] = s
    return list(seen.values())


def collect_stack(slug, ladder, controls):
    records = {}
    courses = set()
    careers = []
    urls = []
    titles = []
    awards = []
    for cn in controls:
        rec = load_record(slug, cn) if cn else None
        if rec:
            records[str(cn)] = rec
            courses |= record_courses(rec)
            careers.extend(record_careers(rec))
            url = record_url(rec)
            if url:
                urls.append(url)
            titles.append(rec.get("title") or "")
            awards.append(rec.get("award") or "")
    return records, courses, careers, urls, titles, awards


def held_stage(held, evidence, source=None):
    out = {"held": bool(held), "evidence": evidence or []}
    if held:
        out["source"] = None
    else:
        out["source"] = source  # filled later
    return out


def score_stack(college, ck, slug, ladder, stops, cer, adult_rows, college_counties, extra_titles=None):
    levels = defaultdict(list)
    for s in stops:
        levels[s.get("level")].append(s)
    controls = [str(s.get("control_number")) for s in stops if s.get("control_number")]
    records, courses, careers, urls, titles, awards = collect_stack(slug, ladder, controls)
    titles = titles + list(extra_titles or [])
    awards = awards + [s.get("award") or "" for s in stops]

    hs_hits = []
    for row in cer["hs"].get(ck) or []:
        if row["code"] and row["code"] in courses:
            label = (row.get("hs_titles") or [row.get("ut")])[0]
            hs_hits.append("%s → %s" % (label[:80], row["code"]))
    adult_hits = []
    for row in cer["adult"].get(ck) or []:
        if row["code"] and row["code"] in courses:
            label = (row.get("adult_titles") or [row.get("ut")])[0]
            adult_hits.append("%s → %s" % (label[:80], row["code"]))
    nc = levels.get("noncredit") or []
    if nc:
        adult_hits.append("noncredit: " + ", ".join(s.get("title") or "" for s in nc[:3]))

    pathway_creds = set()
    cpl_here = 0
    for code in courses:
        arts = cer["by_course"].get((ck, code)) or []
        if arts:
            cpl_here += 1
        for ut in cer["creds"].get((ck, code)) or []:
            if ut:
                pathway_creds.add(ut.lower())

    counties = college_counties.get(ck) or set()
    # Also accept an adult school whose name shares the college's first word.
    first = (college or "").split()[0].lower() if college else ""
    caep_hits = []
    for row in adult_rows:
        creds = [c.lower() for c in (row["credentials"] or [])]
        overlap = [c for c in creds if c in pathway_creds]
        same_place = (row["county"] in counties) or (first and first in (row["institution"] or "").lower())
        if overlap and same_place:
            caep_hits.append("%s (%s): %s" % (row["institution"], row["program"], ", ".join(overlap[:3])))
        elif same_place and not pathway_creds and row["taught_by"] in ("adult_school", "rop"):
            # county match alone is not a class that leads into this program
            pass
    adult_hits.extend(caep_hits[:5])

    certs = levels.get("certificate") or []
    assoc = levels.get("associate") or []
    bach = levels.get("bachelor") or []

    career_hits = []
    if careers:
        career_hits.extend(careers[:8])
    if any(APPR_RE.search(t or "") for t in titles + awards):
        career_hits.append("apprenticeship")
    field_words = set()
    for t in titles:
        for w in re.findall(r"[A-Za-z]{4,}", t or ""):
            if w.lower() not in {
                "associate", "bachelor", "certificate", "degree", "science",
                "arts", "applied", "technology", "management", "studies",
                "program", "college", "transfer",
            }:
                field_words.add(w.lower())
    for cred in sorted(pathway_creds):
        cred_words = set(re.findall(r"[a-z]{4,}", cred))
        if field_words & cred_words:
            career_hits.append("credential: " + cred)
            break

    catalog = urls[0] if urls else ""
    stages = {
        "high_school": held_stage(bool(hs_hits), hs_hits[:6]),
        "adult_school": held_stage(bool(adult_hits), adult_hits[:6]),
        "certificate": held_stage(bool(certs), ["%s %s" % (s.get("control_number"), s.get("title")) for s in certs[:6]]),
        "associate": held_stage(bool(assoc), ["%s %s" % (s.get("control_number"), s.get("title")) for s in assoc[:6]]),
        "bachelor": held_stage(bool(bach), ["%s %s" % (s.get("control_number"), s.get("title")) for s in bach[:4]]),
        "career": held_stage(bool(career_hits), career_hits[:8]),
    }
    return stages, {
        "cpl_courses": cpl_here,
        "catalog_url": catalog,
        "record_urls": urls[:6],
        "controls": controls,
    }


def apply_hand_ladder(stages, college, title):
    """The curated ladder in cpl_pathways_data.js holds facts MAP does not."""
    text = open(os.path.join(ROOT, "cpl_pathways_data.js"), encoding="utf-8").read()
    if college_key(college) not in college_key("Cerritos College"):
        return
    if "ironworker" not in (title or "").lower() and "ironworker" not in text.lower():
        return
    # Points marked s: "data" on the Start step are repo-held; "confirm" is not.
    start = text.split('id: "start"', 1)
    if len(start) < 2:
        return
    block = start[1].split('id: "noncredit"', 1)[0]
    data_points = re.findall(r'\{ t: "([^"]+)", s: "data" \}', block)
    hs = [p for p in data_points if HS_RE.search(p) and "MAP holds no" not in p]
    adult = [
        p for p in data_points
        if ADULT_RE.search(p) and "MAP holds no" not in p and "high school, ROP or adult school" not in p
    ]
    if hs and not stages["high_school"]["held"]:
        stages["high_school"] = held_stage(True, hs[:4])
    if adult and not stages["adult_school"]["held"]:
        stages["adult_school"] = held_stage(True, adult[:4])
    if 'id: "career"' in text and not stages["career"]["held"]:
        stages["career"] = held_stage(True, ["curated ladder career step"])


def fill_sources(candidate, college_sources):
    college = candidate["college"]
    srcs = college_sources.get(college) or {}
    if not srcs:
        for name, row in college_sources.items():
            if name.startswith("_"):
                continue
            if college_key(name) == college_key(college):
                srcs = row
                break
    catalog = candidate.get("catalog_url") or srcs.get("catalog") or ""
    for stage in STAGES:
        cell = candidate["stages"][stage]
        if cell["held"]:
            cell["source"] = None
            continue
        if stage == "high_school":
            cell["source"] = srcs.get("high_school") or STATEWIDE["high_school"]
        elif stage == "adult_school":
            cell["source"] = srcs.get("adult_school") or STATEWIDE["adult_school"]
        elif stage == "bachelor" and candidate["kind"] == "transfer":
            cell["source"] = srcs.get("bachelor") or ASSIST
        elif stage == "career":
            cell["source"] = catalog or srcs.get("career") or STATEWIDE["career"]
        else:
            cell["source"] = catalog or srcs.get(stage) or (
                CCCCO_BACC if stage == "bachelor" else None
            )
        if not cell["source"]:
            cell["source"] = "none found"


def candidate_id(kind, college, control, title):
    slug = re.sub(r"[^a-z0-9]+", "-", (college or "").lower()).strip("-")
    bit = str(control or re.sub(r"[^a-z0-9]+", "-", (title or "").lower()).strip("-") or "x")
    return "%s-%s-%s" % (kind, slug, bit)


def page_url(college, control):
    if not college or not control:
        return None
    from urllib.parse import quote
    return PAGE.format(college=quote(college), control=control)


def build():
    by_key, ladders = load_ladders()
    bacc = load_js(os.path.join(ROOT, "cpl_baccalaureates_data.js"), "CPL_BACCALAUREATES")
    cer = load_cer()
    adult_rows, college_counties = load_caep()
    tmc = load_js(os.path.join(ROOT, "tmc_college_adts.js"), "CPL_TMC_COLLEGE_ADTS")
    sources_path = os.path.join(ROOT, "kb", "reference", "cpl_pathways_candidate_sources.json")
    college_sources = read_json(sources_path, {}) or {}
    college_sources.update(COLLEGE_SOURCES)

    candidates = []
    seen = set()

    def add(c):
        if c["id"] in seen:
            return
        seen.add(c["id"])
        candidates.append(c)

    # 1. Each CCC bachelor's, scored on the pathways that reach it.
    bacc_controls = set()
    for p in bacc.get("programs") or []:
        college_raw = p["college"]
        college, slug = resolve_college(college_raw, by_key)
        ck = college_key(college)
        ladder = ladders.get(slug) or {"programs": {}, "pathways": []}
        control = str(p.get("control") or "")
        bacc_controls.add((ck, control))
        pathways = pathway_for_control(ladder, control)
        # also pathways whose bachelor stop has this title
        if not pathways:
            for pw in ladder.get("pathways") or []:
                if any(s.get("level") == "bachelor" and (s.get("title") or "") == p["program"] for s in pw.get("stops") or []):
                    pathways.append(pw)
        stops = stops_of(pathways)
        if not any(s.get("level") == "bachelor" for s in stops):
            stops.append({
                "level": "bachelor",
                "control_number": control,
                "title": p["program"],
                "award": p.get("degree") or "Baccalaureate",
            })
        # feeders named on the bachelor's comes_from
        prog = (ladder.get("programs") or {}).get(control) or {}
        for link in prog.get("comes_from") or []:
            cn = str(link.get("control_number") or "")
            if cn and not any(str(s.get("control_number") or "") == cn for s in stops):
                award = link.get("award") or ""
                level = "associate" if re.search(r"A\.\s*[AS]|associate", award, re.I) else "certificate"
                stops.append({"level": level, "control_number": cn, "title": link.get("title"), "award": award})
        stages, meta = score_stack(college, ck, slug, ladder, stops, cer, adult_rows, college_counties, [p["program"]])
        # bachelor is held: the directory lists it
        stages["bachelor"] = held_stage(True, ["%s %s (%s)" % (control, p["program"], p.get("status"))])
        rec = load_record(slug, control)
        if rec and record_url(rec):
            meta["catalog_url"] = record_url(rec)
        add({
            "id": candidate_id("bachelor", college, control, p["program"]),
            "kind": "ccc_bachelor",
            "college": college,
            "title": p["program"],
            "control": control,
            "award": p.get("degree"),
            "status": p.get("status"),
            "cip": p.get("cip"),
            "feeders": [
                {"level": s.get("level"), "control": s.get("control_number"), "title": s.get("title")}
                for s in stops if s.get("level") in ("certificate", "associate", "noncredit")
            ],
            "stages": stages,
            "stages_held": sum(1 for s in STAGES if stages[s]["held"]),
            "cpl_courses": meta["cpl_courses"],
            "catalog_url": meta["catalog_url"],
            "page": page_url(college, control),
        })

        # 2. Each associate or certificate that feeds this bachelor's.
        for s in stops:
            if s.get("level") not in ("certificate", "associate"):
                continue
            cn = str(s.get("control_number") or "")
            if not cn:
                continue
            add({
                "id": candidate_id("feeder", college, cn, s.get("title")),
                "kind": "feeder",
                "college": college,
                "title": s.get("title"),
                "control": cn,
                "award": s.get("award"),
                "leads_to": {"control": control, "title": p["program"], "college": college},
                "stages": stages,
                "stages_held": sum(1 for st in STAGES if stages[st]["held"]),
                "cpl_courses": meta["cpl_courses"],
                "catalog_url": meta["catalog_url"] or record_url(load_record(slug, cn)),
                "page": page_url(college, cn),
            })

    # Curated bachelor's the directory does not list (Cerritos Field Ironworker Supervisor).
    for college, slug in ((v[0], v[1]) for v in by_key.values()):
        ladder = ladders.get(slug) or {}
        ck = college_key(college)
        for pw in ladder.get("pathways") or []:
            for s in pw.get("stops") or []:
                if s.get("level") != "bachelor":
                    continue
                cn = str(s.get("control_number") or "")
                if cn and (ck, cn) in bacc_controls:
                    continue
                if cn:
                    continue  # listed bachelor's already handled; skip unknown numbered ones not in the directory
                stops = pw.get("stops") or []
                stages, meta = score_stack(college, ck, slug, ladder, stops, cer, adult_rows, college_counties, [s.get("title")])
                stages["bachelor"] = held_stage(True, ["curated: %s" % (s.get("title") or "")])
                apply_hand_ladder(stages, college, s.get("title") or "")
                add({
                    "id": candidate_id("bachelor", college, None, s.get("title")),
                    "kind": "ccc_bachelor",
                    "college": college,
                    "title": s.get("title"),
                    "control": None,
                    "award": s.get("award"),
                    "status": s.get("status") or "curated",
                    "feeders": [
                        {"level": x.get("level"), "control": x.get("control_number"), "title": x.get("title")}
                        for x in stops if x.get("level") in ("certificate", "associate", "noncredit")
                    ],
                    "stages": stages,
                    "stages_held": sum(1 for st in STAGES if stages[st]["held"]),
                    "cpl_courses": meta["cpl_courses"],
                    "catalog_url": meta["catalog_url"],
                    "page": page_url(college, next((x.get("control_number") for x in stops if x.get("level") == "associate"), None)),
                    "hand_ladder": True,
                })

    # 3. Transfer pathways the repo already models: ADT pathways in program_ladders.
    tmc_by = tmc.get("by_college") or {}
    for college, slug in ((v[0], v[1]) for v in by_key.values()):
        ladder = ladders.get(slug) or {}
        ck = college_key(college)
        college_tmcs = tmc_by.get(college) or {}
        for pw in ladder.get("pathways") or []:
            stops = pw.get("stops") or []
            if any(s.get("level") == "bachelor" for s in stops):
                continue
            awards = " ".join(str(s.get("award") or "") for s in stops)
            if not ADT_RE.search(awards):
                continue
            stages, meta = score_stack(college, ck, slug, ladder, stops, cer, adult_rows, college_counties, [pw.get("title")])
            # bachelor's stage: held when the TMC overlay maps this college's ADT
            tmc_hit = None
            title_l = (pw.get("title") or "").lower()
            for tid, info in college_tmcs.items():
                t = (info.get("t") or "").lower()
                if t and (t in title_l or title_l in t or tid.replace("-", " ") in title_l):
                    tmc_hit = (tid, info)
                    break
            if tmc_hit:
                stages["bachelor"] = held_stage(
                    True,
                    ["TMC %s → %s (%s)" % (tmc_hit[0], tmc_hit[1].get("t"), tmc_hit[1].get("s"))],
                )
            assoc_cn = next((str(s.get("control_number")) for s in stops if s.get("level") == "associate" and s.get("control_number")), None)
            add({
                "id": candidate_id("transfer", college, pw.get("id"), pw.get("title")),
                "kind": "transfer",
                "college": college,
                "title": pw.get("title"),
                "control": assoc_cn or pw.get("id"),
                "award": next((s.get("award") for s in stops if s.get("level") == "associate"), "ADT"),
                "tmc": tmc_hit[0] if tmc_hit else None,
                "stages": stages,
                "stages_held": sum(1 for st in STAGES if stages[st]["held"]),
                "cpl_courses": meta["cpl_courses"],
                "catalog_url": meta["catalog_url"],
                "page": page_url(college, assoc_cn),
            })

    for c in candidates:
        fill_sources(c, college_sources)
        c["stages_held"] = sum(1 for s in STAGES if c["stages"][s]["held"])

    candidates.sort(key=lambda c: (
        -c["stages_held"],
        0 if c["kind"] == "ccc_bachelor" else 1 if c["kind"] == "transfer" else 2,
        -(c.get("cpl_courses") or 0),
        c["college"],
        c["title"] or "",
    ))

    complete = sum(1 for c in candidates if c["stages_held"] == 6)
    one_short = sum(1 for c in candidates if c["stages_held"] == 5)
    out = {
        "_about": (
            "Candidate complete pathways for the CPL Pathways front page. "
            "Each California community college bachelor's degree, each associate or certificate "
            "that feeds one, and each transfer pathway the program ladders already model. "
            "stages_held counts high school, adult school, certificate, associate, bachelor's and career "
            "as the repo holds them. An empty stage names one official public URL, or 'none found'. "
            "Sorted nearest-to-complete first; ties break by CPL courses already articulated at the college. "
            "Read-only. Built by kb/_build_cpl_pathways_candidates.py. "
            "Does not change waysUp or firstThree."
        ),
        "_as_of": "2026-12-31",
        "_sources": [
            "cpl_baccalaureates_data.js",
            "kb/status/program_ladders/",
            "kb/program_requirements_college/",
            "credential_reference_data.js",
            "kb/caep_offerings.json",
            "tmc_college_adts.js",
            "cpl_pathways_data.js (curated ladder stops, via program_ladders)",
        ],
        "stages": list(STAGES),
        "counts": {
            "candidates": len(candidates),
            "complete": complete,
            "one_short": one_short,
            "ccc_bachelor": sum(1 for c in candidates if c["kind"] == "ccc_bachelor"),
            "feeder": sum(1 for c in candidates if c["kind"] == "feeder"),
            "transfer": sum(1 for c in candidates if c["kind"] == "transfer"),
        },
        "candidates": candidates,
    }
    dest = os.path.join(ROOT, "kb", "reference", "cpl_pathways_candidates.json")
    with open(dest, "w", encoding="utf-8") as fh:
        json.dump(out, fh, indent=2, ensure_ascii=False)
        fh.write("\n")
    print("wrote", dest)
    print(json.dumps(out["counts"], indent=2))
    print("top 10:")
    for c in candidates[:10]:
        print(" ", c["stages_held"], c["kind"], c["college"], c["title"], "cpl", c["cpl_courses"])


if __name__ == "__main__":
    build()
