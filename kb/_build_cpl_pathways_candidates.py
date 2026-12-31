#!/usr/bin/env python3
"""Candidate complete pathways for CPL Pathways, and the families of them that hold every stage.

One row for each community college bachelor's degree, each certificate or associate degree that feeds one, and each
transfer pathway the program ladders model. Six stages: high school, adult school, certificate, associate degree,
bachelor's degree, career. Rows that lead to one bachelor's degree are one family and share its stages.

A stage is held only when a record on file shows it, at that college:
  high school    a class the college gives credit for whose own title names a high school or its district, or that MAP
                 files as high school coursework
  adult school   an adult school's class first, then a college's noncredit: a class the college gives credit for, the
                 pathway's own noncredit programs, or a school in the college's own region that teaches a class for a
                 credential that earns credit there (library/adult-ed-cpl-starting-points/classes_by_credential.json)
  career         the careers a program's catalog page names, an apprenticeship, or a credential that is itself the name of
                 an occupation the Centers of Excellence project
The first two and that credential count only through a course in the pathway's own field: field_of(). In a transfer pathway
the course must be one the transfer degree itself lists, since that degree is what carries a student to the bachelor's.

An empty stage carries the one official public address that would fill it, or the words "none found". Those come from the
catalog's own address and from a table read from public pages (kb/reference/cpl_pathways_candidate_sources.json).

Writes kb/reference/cpl_pathways_candidates.json, every row, and kb/reference/cpl_pathways_families.json, the complete
families alone, each stage with the page of CPL Pathways that shows it. The front page draws one card for each family.

  python3 kb/_build_cpl_pathways_candidates.py

Test: tests/cpl_pathways_candidates.test.js.
"""
from __future__ import annotations

import json
import os
import re
import sys
from collections import Counter, defaultdict
from copy import deepcopy
from datetime import datetime
from zoneinfo import ZoneInfo

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)
sys.path.insert(0, os.path.join(ROOT, "kb"))

import _build_roep_display as roep  # noqa: E402  the program pages' own joins of MAP's exhibits to a college's courses
from _seed_college_short_names import normalize  # noqa: E402
from _program_requirements_college import file_code  # noqa: E402

STAGES = ("high_school", "adult_school", "certificate", "associate", "bachelor", "career")
# What an exhibit's own title says of where its class was taught, in the words the site's school reader knows
# (cpl_pathways_schools.js), and MAP's letter for how it was learned: H, high school coursework (SAH, an AP exam, is no
# class); N, noncredit.
HIGH_TITLE = re.compile(
    r"high school|\bH\.?S\.?(?![\w-]| ?\d)|\bHigh$|\bCCHS\b|\bROPS?\b|\bNOCROP\b|regional occupational|\bunified\b|"
    r"joint union|school district|\bJ?UHSD\b|\bHJUHSD\b|learn 4 life|\bCCAP\b|dual enroll", re.I)
ADULT_TITLE = re.compile(r"adult (school|education)|adult ed\b", re.I)
HIGH_ID = re.compile(r"^MAP(?!SA)[A-Z]*H-", re.I)
ADT_RE = re.compile(r"\bT\b|for Transfer|ADT|A\.A- T|A\.S\. T|A\.A\. T|A\.S- T", re.I)
APPR_RE = re.compile(r"apprentic", re.I)
PAGE = "https://cpl-initiative.github.io/cpl-project-tracker/#cpl-pathways/college/{college}/record/{control}"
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
CLASS_LIST = os.path.join(ROOT, "library", "adult-ed-cpl-starting-points", "classes_by_credential.json")
OCCUPATIONS = os.path.join(HERE, "reference", "coe_occupation_demand_2024_2029.json")
EXHIBIT_OWNERS = os.path.join(HERE, "reference", "map_cpl_opportunities_verified.json")
HAND_DRAWN = os.path.join(ROOT, "cpl_pathways_data.js")
OUT = os.path.join(HERE, "reference", "cpl_pathways_candidates.json")
OUT_FAMILIES = os.path.join(HERE, "reference", "cpl_pathways_families.json")

# A college missing from the table of public pages uses the statewide address of the stage.
STATEWIDE = {
    "high_school": CCCCO_DE,
    "adult_school": CAEP,
    "career": "https://www.labormarketinfo.edd.ca.gov",
}


def load_js(path, name):
    text = open(path, encoding="utf-8").read()
    m = re.search(r"window\.%s\s*=\s*(\{.*\})\s*;?\s*$" % re.escape(name), text, re.S)
    if not m:
        raise SystemExit("could not parse %s in %s" % (name, path))
    return json.loads(m.group(1))


def college_key(name):
    return normalize(name or "")


def read_json(path, default=None):
    if not os.path.exists(path):
        return default
    with open(path, encoding="utf-8") as fh:
        return json.load(fh)


def load_record(slug, control):
    if not slug or not control:
        return None
    return read_json(os.path.join(ROOT, "kb", "program_requirements_college", slug, "records", "%s.json" % control))


def record_careers(rec):
    program = ((rec or {}).get("record") or {}).get("program") or {}
    return [c for c in program.get("careers") or [] if c]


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


# ── what each college has on file ────────────────────────────────────────────────────────────────────────────────
def load_exhibits():
    """{COLLEGE: {course: [(exhibit title, credential, exhibit id)]}}, by the joins the program pages are built with
    (kb/_build_roep_display.py): each exhibit at the college that holds it, on that college's own course. Colleges share a
    credential's name and never its exhibits, so another college's school class is not evidence here."""
    statewide = roep.load_js_object(roep.STATEWIDE, "CPL_STATEWIDE")
    facts, codes_at, feed = roep.exhibit_facts(statewide), roep.adopt_page_codes()[1], defaultdict(list)
    for a in (read_json(roep.ARTICS, {}) or {}).get("articulations") or []:
        colleges = [c for c in a.get("earned_by_colleges") or [] if c]
        codes = ["%s %s" % (x.get("subject"), x.get("number")) for x in a.get("local_courses") or [] if x.get("subject") and x.get("number")]
        if len(colleges) > 1 and len(codes) > 1:
            continue  # the feed does not say whose course is whose; MAP's live view, below, does
        for college in colleges:
            for code in codes:
                feed[(roep.norm_college(college), roep.ck(code))].append({
                    "exhibit": a.get("exhibit_id"), "title": a.get("exhibit_title"),
                    "credential": a.get("unified_title"), "type": a.get("cpl_type_description"), "recs": []})
    joined, _ = roep.exhibit_course_index(statewide, codes_at, feed, facts)
    owner = {k.upper(): roep.norm_college(v.get("college"))
             for k, v in ((read_json(EXHIBIT_OWNERS, {}) or {}).get("found") or {}).items()}
    held = defaultdict(lambda: defaultdict(list))

    def put(college, course, title, credential, exhibit):
        row = (title or "", credential or "", exhibit or "")
        if row not in held[college][course]:
            held[college][course].append(row)

    for (college, course), rows in joined.items():
        for f in rows:
            if f.get("exhibit"):
                put(college, course, f.get("title"), f.get("credential"), f["exhibit"])
                continue
            # MAP's view names the credential and not which of its exhibits. Where every one of them that is this college's
            # own names a school, the course holds a school's class, whichever it is.
            put(college, course, "", f.get("credential"), "")
            own = [facts[i.upper()] for i in f.get("candidates") or [] if owner.get(i.upper()) == college and i.upper() in facts]
            if own and all(door_of(x["title"], x["exhibit"]) for x in own):
                for x in own:
                    put(college, course, x["title"], f.get("credential"), x["exhibit"])
    for (college, course), rows in roep.adoption_index()[1].items():
        for f in rows:
            put(college, course, "", f.get("credential"), "")
    for college, courses in ((read_json(roep.MAP_READ, {}) or {}).get("colleges") or {}).items():
        for code, entry in courses.items():
            for t in (entry or {}).get("titles") or []:
                if t.get("source") != "ACE":
                    put(roep.norm_college(college), roep.ck(code), t.get("title"), "", "")
    return held


def load_classes():
    """({credential: [(1 for an adult school or 0 for a college, school, class, region)]}, {college: region})."""
    data = read_json(CLASS_LIST, {}) or {}
    schools = data.get("schools") or []
    by = {}
    for credential, rows in (data.get("classes") or {}).items():
        by[credential.lower()] = [(schools[i][2], schools[i][0], name, schools[i][1]) for i, name in rows]
    return by, {college_key(k): v for k, v in (data.get("colleges") or {}).items()}


def load_occupations():
    """Each occupation of the Centers of Excellence's projections, by the name of one person in it."""
    rows = (read_json(OCCUPATIONS, {}) or {}).get("occupations") or []
    return {re.sub(r"s$", "", r["title"].lower()): r["title"] for r in rows}


# ── the rules ────────────────────────────────────────────────────────────────────────────────────────────────────
def door_of(title, exhibit):
    """Where an exhibit's class was taught: "high", "adult", "noncredit", or "" where neither its title nor its id says."""
    title, exhibit = str(title or ""), str(exhibit or "")
    if ADULT_TITLE.search(title):
        return "adult"
    if HIGH_TITLE.search(title) or HIGH_ID.match(exhibit):
        return "high"
    return "noncredit" if roep.MODE_N_ID.match(exhibit) else ""


def subject(code):
    """The subject a course code opens with: EMS of EMS-50, AUTO of AUTO A1, ADJUS of ADJUS200."""
    words = [w for w in re.split(r"[\s\-]+", str(file_code(code) or "").upper()) if w]
    at = next((i for i, w in enumerate(words) if re.search(r"\d", w)), None)
    if at is None:
        return "".join(words)
    return "".join(words[:at]) or re.match(r"[A-Z]*", words[at]).group(0)


def courses_of(rec):
    """(every course the award lists, the courses it requires), each {course: its code as the catalog prints it}."""
    listed, required = {}, {}
    for block in ((rec or {}).get("record") or {}).get("blocks") or []:
        for course in block.get("courses") or []:
            for one in [course] + list(course.get("alternatives") or []):
                code = one.get("code") if isinstance(one, dict) else one
                if code:
                    listed.setdefault(roep.ck(code), code)
                    if one is course and block.get("rule") == "all":
                        required.setdefault(roep.ck(code), code)
    return listed, required


def field_of(rec):
    """The award's courses in its own field, {course: its code}. A subject is one the award is built on when it makes up at
    least a quarter of the courses the award requires, or of all the courses it lists."""
    listed, required = courses_of(rec)
    built_on = set()
    for courses in (listed, required):
        count = Counter(subject(c) for c in courses.values())
        built_on |= {s for s, n in count.items() if s and 4 * n >= len(courses)}
    return {k: c for k, c in listed.items() if subject(c) in built_on}


def program_of(slug, stop):
    """One program of a pathway as the rules read it."""
    control = str(stop.get("control_number") or "")
    rec = load_record(slug, control)
    return {"control": control, "level": stop.get("level"), "title": stop.get("title") or "", "award": stop.get("award") or "",
            "into": str(stop.get("into") or ""), "courses": courses_of(rec)[0], "field": field_of(rec),
            "careers": record_careers(rec), "url": record_url(rec), "named": (rec or {}).get("title") or ""}


def school_steps(programs, held, classes, region):
    """What opens the first two stages: [{stage, rank, text, course, control}], each course in its program's own field.
    held: the college's exhibits by course. classes: the class list by credential. An adult school ranks before a noncredit
    program of the college's own, and a college's noncredit class for a credential comes last. MAP's letter for high school
    coursework speaks only where no title names a school."""
    out = []

    def add(stage, rank, text, course, p):
        out.append({"stage": stage, "rank": rank, "text": text, "course": course, "control": p["control"]})

    for p in programs:
        if p["level"] == "noncredit":
            add("adult_school", 1, "noncredit: %s" % p["title"], "", p)
            continue
        for key, code in p["field"].items():
            for title, credential, exhibit in held.get(key) or []:
                door = door_of(title, exhibit)
                if door == "high":
                    add("high_school", 0 if HIGH_TITLE.search(title) else 1, "%s \u2192 %s" % (title, code), key, p)
                elif door:
                    add("adult_school", 0 if door == "adult" else 2, "%s \u2192 %s" % (title, code), key, p)
                for adult, school, name, at in classes.get(credential.lower()) or [] if credential else []:
                    if region is not None and at == region:
                        add("adult_school", 0 if adult else 3, "%s: %s, for %s \u2192 %s" % (school, name, credential, code), key, p)
    if any(x["stage"] == "high_school" and not x["rank"] for x in out):
        out = [x for x in out if x["stage"] != "high_school" or not x["rank"]]
    return sorted(out, key=lambda x: x["rank"])


def career_steps(programs, held, occupations):
    """What opens the last stage: the careers the programs' own catalog pages name, an apprenticeship, or a credential in the
    field that is itself the name of an occupation: [{text, control}], the credential's with cred, its name."""
    out = [{"text": c, "control": p["control"]} for p in programs for c in p["careers"]]
    if any(APPR_RE.search(" ".join((p["title"], p["named"], p["award"]))) for p in programs):
        out.append({"text": "apprenticeship", "control": ""})
    for p in programs:
        for key, code in p["field"].items():
            for _, credential, _ in held.get(key) or []:
                job = occupations.get(re.sub(r"\s*\([^)]*\)\s*$", "", credential).strip().lower())
                if job:
                    out.append({"text": "%s \u2192 %s, the name of an occupation the Centers of Excellence project (%s)" % (credential, code, job),
                                "control": p["control"], "cred": credential})
    return out


def once(items):
    return list(dict.fromkeys(items))


def held_stage(evidence):
    return {"held": bool(evidence), "evidence": evidence, "source": None}


def stages_of(programs, held, classes, region, occupations, through=None, written=None):
    """(a family's six stages, the steps behind its first two, those behind its last). through: a transfer pathway's
    transfer degree, the one program whose courses its schools must lead to. written: what a person wrote (by_hand)."""
    if through:
        into = [p for p in programs if p["control"] == through or p["level"] == "noncredit" and p["into"] == through]
    first = school_steps(into if through else programs, held, classes, region)
    last = career_steps(programs, held, occupations)
    if written:
        first, last = first + written[0], last + written[1]

    def programs_at(level, most):
        return ["%s %s" % (p["control"], p["title"]) for p in programs if p["level"] == level][:most]

    def schools_at(stage):
        return once(x["text"] for x in first if x["stage"] == stage)[:6]

    return {
        "high_school": held_stage(schools_at("high_school")),
        "adult_school": held_stage(schools_at("adult_school")),
        "certificate": held_stage(programs_at("certificate", 6)),
        "associate": held_stage(programs_at("associate", 6)),
        "bachelor": held_stage(programs_at("bachelor", 4)),
        "career": held_stage(once(x["text"] for x in last)[:8]),
    }, first, last


def by_hand(college, programs, classes, region, text=None):
    """(first steps, last steps, title) of a pathway a person wrote (cpl_pathways_data.js), which holds what MAP does not: the
    card whose training prepares a student for one of the pathway's courses by the college's own exam, the high school and
    the adult school that teach to it, and the work at the end."""
    text = open(HAND_DRAWN, encoding="utf-8").read() if text is None else text
    at = re.search(r'kind: "ladder",\s*college: "%s"' % re.escape(college), text)
    if not at:
        return [], [], ""
    way, start = text[at.end():].split('id: "start"', 1)
    control = re.search(r'control: "(\d+)"', way).group(1)
    points = re.findall(r'\{ t: "([^"]+)", s: "data" \}', start.split('id: "noncredit"', 1)[0])
    first = []
    for card, words in re.findall(r'\["([^"]+)", "([^"]+)"\]', way.split("before: {", 1)[1].split("apprenticeship: {", 1)[0]):
        codes = once(c for p in programs for c in p["field"].values() if re.search(r"\b%s\b" % re.escape(c), words))
        for name in once(k.split(":")[0] for k in classes) if codes else []:
            if not card.lower().startswith(name):
                continue
            for point in points:
                if name in point.lower() and re.search(r"\b[A-Z]\w+ High\b", point):
                    first.append({"stage": "high_school", "rank": 0, "text": point, "course": codes[0], "control": control})
            for k, rows in classes.items():
                for adult, school, taught, place in rows if k.split(":")[0] == name else []:
                    if region is not None and place == region:
                        first.append({"stage": "adult_school", "rank": 0 if adult else 3, "course": codes[0], "control": control,
                                      "text": "%s: %s, for the %s \u2192 %s" % (school, taught, card, codes[0])})
    work = re.search(r'career: \{ text: "([^"]+)"', way)
    return (sorted(first, key=lambda x: x["rank"]), [{"text": work.group(1), "control": control}] if work else [],
            re.search(r'title: "([^"]+)"', way.split("way: {", 1)[1]).group(1))


def pages_of(programs, first, last):
    """The page of CPL Pathways that shows each stage, in the words the page opens by: control, a program; at, the stop of its
    pathway; cred, a credential's page. The six are one way through: the certificate that most of the school steps lead to,
    the associate degree it leads into, and the bachelor's degree, or the transfer degree where the bachelor's is a
    university's. A program's page shows the schools and the careers of its own record, so each stage opens one that has them."""
    def steps(p, stage=None):
        mine = [x for x in first if x["control"] == p["control"] and stage in (None, x["stage"])]
        return len({x["stage"] for x in mine}), len({x["course"] for x in mine})

    def at(level):
        return sorted((p for p in programs if p["level"] == level and p["control"]), key=steps, reverse=True)

    certificate = at("certificate")[0]
    degree = next((p for p in at("associate") if p["control"] == certificate["into"]), None) or at("associate")[0]
    bachelor = next(iter(at("bachelor")), None)
    way = [degree, certificate] + [bachelor] * bool(bachelor) + programs
    written = {x["control"] for x in last if x["control"] and "cred" not in x}

    def before(stage):
        return {"control": next(p["control"] for p in [certificate] + way if steps(p, stage)[1]), "at": "before"}

    work = next(({"control": p["control"], "at": "career"} for p in way if p["control"] in written), None)
    top = {"control": bachelor["control"]} if bachelor else {"control": degree["control"]}
    if any(p["level"] == "bachelor" for p in programs) and not bachelor:
        top["at"] = "bachelor"
    return {"high_school": before("high_school"), "adult_school": before("adult_school"), "certificate": {"control": certificate["control"]},
            "associate": {"control": degree["control"]}, "bachelor": top, "career": work or {"cred": next(x["cred"] for x in last if "cred" in x)}}


def fill_sources(candidate, college_sources):
    college = candidate["college"]
    srcs = college_sources.get(college) or next(
        (row for name, row in college_sources.items() if not name.startswith("_") and college_key(name) == college_key(college)), {})
    catalog = candidate.get("catalog_url") or srcs.get("catalog") or ""
    for stage in STAGES:
        cell = candidate["stages"][stage]
        if cell["held"]:
            continue
        if stage in ("high_school", "adult_school"):
            cell["source"] = srcs.get(stage) or STATEWIDE[stage]
        elif stage == "bachelor" and candidate["kind"] == "transfer":
            cell["source"] = srcs.get("bachelor") or ASSIST
        elif stage == "career":
            cell["source"] = catalog or srcs.get("career") or STATEWIDE["career"]
        else:
            cell["source"] = catalog or srcs.get(stage) or (CCCCO_BACC if stage == "bachelor" else "none found")


def candidate_id(kind, college, control, title):
    slug = re.sub(r"[^a-z0-9]+", "-", (college or "").lower()).strip("-")
    bit = str(control or re.sub(r"[^a-z0-9]+", "-", (title or "").lower()).strip("-") or "x")
    return "%s-%s-%s" % (kind, slug, bit)


def page_url(college, control):
    if not college or not control:
        return None
    from urllib.parse import quote
    return PAGE.format(college=quote(college), control=control)


def pathways_to(ladder, control, title):
    """The college's own pathways that reach a bachelor's degree, by its control number or, where none names it, its title."""
    ways = [w for w in ladder.get("pathways") or [] if any(str(s.get("control_number") or "") == control for s in w.get("stops") or [])]
    return ways or [w for w in ladder.get("pathways") or []
                    if any(s.get("level") == "bachelor" and (s.get("title") or "") == title for s in w.get("stops") or [])]


def stops_of(pathways):
    seen = {}
    for pw in pathways:
        for s in pw.get("stops") or []:
            seen[(s.get("level"), str(s.get("control_number") or ""), s.get("title"))] = s
    return list(seen.values())


def build():
    """(every row, the complete families)."""
    by_key, ladders = load_ladders()
    bacc = load_js(os.path.join(ROOT, "cpl_baccalaureates_data.js"), "CPL_BACCALAUREATES")
    tmc_by = load_js(os.path.join(ROOT, "tmc_college_adts.js"), "CPL_TMC_COLLEGE_ADTS").get("by_college") or {}
    exhibits, (classes, regions), occupations = load_exhibits(), load_classes(), load_occupations()
    college_sources = read_json(os.path.join(HERE, "reference", "cpl_pathways_candidate_sources.json"), {}) or {}
    candidates, families, seen = [], [], set()

    def score(college, slug, stops, title, through=None, written=False):
        """The programs of a pathway, its stages, the pages that show them and the two figures of every row."""
        programs = [program_of(slug, s) for s in stops]
        held, region = exhibits.get(roep.norm_college(college)) or {}, regions.get(college_key(college))
        hand = by_hand(college, programs, classes, region) if written else None
        stages, first, last = stages_of(programs, held, classes, region, occupations, through, hand)
        courses = {k for p in programs for k in p["courses"]}
        return programs, stages, (first, last, hand and hand[2]), sum(1 for k in courses if held.get(k)), next((p["url"] for p in programs if p["url"]), "")

    def add(row, stages, cpl_courses, catalog, page):
        if row["id"] in seen:
            return
        seen.add(row["id"])
        row.update(stages=deepcopy(stages), stages_held=sum(1 for s in STAGES if stages[s]["held"]),
                   cpl_courses=cpl_courses, catalog_url=catalog, page=page)
        fill_sources(row, college_sources)
        candidates.append(row)

    def family(college, title, programs, stages, steps, cpl_courses):
        if all(stages[s]["held"] for s in STAGES):
            pages = pages_of(programs, *steps[:2])
            families.append({"college": college, "title": steps[2] or title, "transfer": not any(p["level"] == "bachelor" for p in programs),
                             "cpl_courses": cpl_courses, "open": pages["associate"], "stages": pages})

    # 1. Each community college bachelor's degree, on the pathways that reach it, and each award that feeds it.
    listed = set()
    for p in bacc.get("programs") or []:
        college, slug = resolve_college(p["college"], by_key)
        ladder = ladders.get(slug) or {}
        control = str(p.get("control") or "")
        listed.add((college_key(college), control))
        stops = stops_of(pathways_to(ladder, control, p["program"]))
        if not any(s.get("level") == "bachelor" for s in stops):
            stops.append({"level": "bachelor", "control_number": control, "title": p["program"], "award": p.get("degree") or "Baccalaureate"})
        for link in ((ladder.get("programs") or {}).get(control) or {}).get("comes_from") or []:
            cn, award = str(link.get("control_number") or ""), link.get("award") or ""
            if cn and not any(str(s.get("control_number") or "") == cn for s in stops):
                stops.append({"level": "associate" if re.search(r"A\.\s*[AS]|associate", award, re.I) else "certificate",
                              "control_number": cn, "title": link.get("title"), "award": award})
        programs, stages, steps, cpl_courses, catalog = score(college, slug, stops, p["program"])
        stages["bachelor"] = held_stage(["%s %s (%s)" % (control, p["program"], p.get("status"))])  # the state's list holds it
        name = "%s: %s, bachelor's degree" % (college, p["program"])
        add({"id": candidate_id("bachelor", college, control, p["program"]), "kind": "ccc_bachelor", "family": name,
             "college": college, "title": p["program"], "control": control, "award": p.get("degree"), "status": p.get("status"), "cip": p.get("cip"),
             "feeders": [{"level": s.get("level"), "control": s.get("control_number"), "title": s.get("title")}
                         for s in stops if s.get("level") in ("certificate", "associate", "noncredit")]},
            stages, cpl_courses, record_url(load_record(slug, control)) or catalog, page_url(college, control))
        family(college, p["program"], programs, stages, steps, cpl_courses)
        for s in stops:
            cn = str(s.get("control_number") or "")
            if cn and s.get("level") in ("certificate", "associate"):
                add({"id": candidate_id("feeder", college, cn, s.get("title")), "kind": "feeder", "family": name,
                     "college": college, "title": s.get("title"), "control": cn, "award": s.get("award"),
                     "leads_to": {"control": control, "title": p["program"], "college": college}},
                    stages, cpl_courses, record_url(load_record(slug, control)) or catalog, page_url(college, cn))

    colleges = list(by_key.values())
    for college, slug in colleges:
        ladder = ladders.get(slug) or {}
        for pw in ladder.get("pathways") or []:
            stops = pw.get("stops") or []
            top = next((s for s in stops if s.get("level") == "bachelor"), None)
            # 2. A bachelor's degree the state's list does not hold yet, on a pathway a person wrote.
            if top and not top.get("control_number"):
                programs, stages, steps, cpl_courses, catalog = score(college, slug, stops, top.get("title"), written=True)
                stages["bachelor"] = held_stage(["curated: %s" % (top.get("title") or "")])
                add({"id": candidate_id("bachelor", college, None, top.get("title")), "kind": "ccc_bachelor",
                     "family": "%s: %s, bachelor's degree" % (college, re.sub(r"^B\.\s*[AS]\.,\s*", "", top.get("title") or "")),
                     "college": college, "title": top.get("title"), "control": None, "award": top.get("award"), "status": top.get("status") or "curated",
                     "feeders": [{"level": s.get("level"), "control": s.get("control_number"), "title": s.get("title")}
                                 for s in stops if s.get("level") in ("certificate", "associate", "noncredit")], "hand_ladder": True},
                    stages, cpl_courses, catalog,
                    page_url(college, next((s.get("control_number") for s in stops if s.get("level") == "associate"), None)))
                family(college, pw.get("title") or top.get("title"), programs, stages, steps, cpl_courses)
            # 3. A transfer pathway: one that ends at an associate degree for transfer.
            degree = next((str(s["control_number"]) for s in stops if s.get("control_number") and ADT_RE.search(str(s.get("award") or ""))), None)
            if top or not degree:
                continue
            programs, stages, steps, cpl_courses, catalog = score(college, slug, stops, pw.get("title"), through=degree)
            title = (pw.get("title") or "").lower()
            tmc = next(((tid, info) for tid, info in (tmc_by.get(college) or {}).items()
                        if (info.get("t") or "") and (info["t"].lower() in title or title in info["t"].lower() or tid.replace("-", " ") in title)), None)
            if tmc:
                stages["bachelor"] = held_stage(["TMC %s \u2192 %s (%s)" % (tmc[0], tmc[1].get("t"), tmc[1].get("s"))])
            associate = next((s for s in stops if s.get("level") == "associate" and s.get("control_number")), {})
            add({"id": candidate_id("transfer", college, pw.get("id"), pw.get("title")), "kind": "transfer",
                 "family": "%s: %s, transfer" % (college, pw.get("title")), "college": college, "title": pw.get("title"),
                 "control": str(associate.get("control_number") or pw.get("id")), "award": associate.get("award") or "ADT", "tmc": tmc[0] if tmc else None},
                stages, cpl_courses, catalog, page_url(college, associate.get("control_number")))
            family(college, pw.get("title"), programs, stages, steps, cpl_courses)
    return candidates, families


FIELD_RULE = (
    "A high school or adult school stage, and a career that rests on a credential, counts only through a course in the "
    "pathway's own field: one whose subject makes up at least a quarter of the courses its certificate or degree requires, or "
    "of all the courses it lists. A first aid course on a list of choices is no step into early childhood education. In a "
    "transfer pathway the course must be one the transfer degree itself lists.")
SOURCES = [
    "cpl_baccalaureates_data.js",
    "kb/status/program_ladders/",
    "kb/program_requirements_college/",
    "statewide_data.js, kb/coci_articulations.json, kb/exhibits_adoption.json and kb/program_requirements_pilot/map_cr_by_course.json (the exhibits each college holds on its own courses, joined as kb/_build_roep_display.py joins them)",
    "kb/reference/map_cpl_opportunities_verified.json (the college that owns each exhibit)",
    "library/adult-ed-cpl-starting-points/classes_by_credential.json (rebuilt nightly)",
    "kb/reference/coe_occupation_demand_2024_2029.json",
    "tmc_college_adts.js",
    "cpl_pathways_data.js (the pathway a person wrote)",
]


def write(path, doc):
    with open(path, "w", encoding="utf-8") as fh:
        json.dump(doc, fh, indent=2, ensure_ascii=False)
        fh.write("\n")
    print("wrote", os.path.relpath(path, ROOT))


def main():
    rows, families = build()
    kinds = ("ccc_bachelor", "transfer", "feeder")

    def nearest(c):
        full = c["stages_held"] == len(STAGES)
        return (-c["stages_held"], (-c["cpl_courses"], c["family"]) if full else (0, ""), kinds.index(c["kind"]),
                -c["cpl_courses"], c["college"], c["title"] or "")

    rows.sort(key=nearest)
    families.sort(key=lambda f: (-f["cpl_courses"], f["college"], f["title"]))
    day = datetime.now(ZoneInfo("America/Los_Angeles")).date().isoformat()
    counts = {"candidates": len(rows), "complete": sum(1 for c in rows if c["stages_held"] == 6),
              "one_short": sum(1 for c in rows if c["stages_held"] == 5),
              "families": len({c["family"] for c in rows}), "complete_families": len(families)}
    counts.update({k: sum(1 for c in rows if c["kind"] == k) for k in ("ccc_bachelor", "feeder", "transfer")})
    write(OUT, {
        "_about": (
            "Candidate complete pathways for CPL Pathways: each California community college bachelor's degree, each certificate or "
            "associate degree that feeds one, and each transfer pathway the program ladders model. family names the bachelor's degree "
            "or transfer program a row leads to; its rows share its stages. stages_held counts high school, adult school, certificate, "
            "associate, bachelor's and career, each held only where a record on file shows it at that college. " + FIELD_RULE + " "
            "An empty stage names one official public URL, or 'none found'. The complete families come first, then the rows nearest to "
            "complete; ties break by the courses of the pathway that have CPL at the college. "
            "Built by kb/_build_cpl_pathways_candidates.py."),
        "_as_of": day, "_sources": SOURCES, "stages": list(STAGES), "counts": counts, "candidates": rows})
    write(OUT_FAMILIES, {
        "_about": (
            "The complete families of kb/reference/cpl_pathways_candidates.json, which the front page of CPL Pathways features, most "
            "courses with CPL first. open is the page the card opens; stages names the page that shows each stage: control, a "
            "program; at, the stop of its pathway; cred, a credential's page. transfer: the bachelor's degree is a university's. "
            "Built by kb/_build_cpl_pathways_candidates.py."),
        "_as_of": day, "families": families})
    print(json.dumps(counts))
    for f in families:
        print(" ", f["college"] + ":", f["title"])


if __name__ == "__main__":
    main()
