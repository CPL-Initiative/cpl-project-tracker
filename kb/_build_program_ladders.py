#!/usr/bin/env python3
"""Where each program leads and what it starts from, for CPL Pathways' catalog-record view (Sam, 2026-11-27).

WHY. Sam, 2026-11-27: "is it feasible to add a section ... that could expand to show a program such as the field iron
worker BS that the AS feeds into?", then, on the data-based indicators: "yes, measure and build it", and "would be
nice to see a very compact set of cards in a top section of the pathway view showing the stackable possibilities".
The catalog-record view fetches one small file per college, kb/status/program_ladders/<slug>.json, and draws the
stack (the certificates a program starts from, the program, the degrees and bachelor's it leads to) above its
requirement blocks.

THE RECORDS. Every program record under kb/program_requirements_college/<slug>/records/, with the skip rules of
kb/_build_roep_display.py college_records(): no record, an error, or a record that places none of its listed courses
(places_none) is left out. The pilot's records (kb/program_requirements_pilot/records/) stand in for their college
folder's copy, since CPL Pathways shows the pilot's copy for those programs; the title, award and shape come from the
folder's copy, or, for a pilot program the folder lacks, the award from cpl_pathways_roep_data.js and the shape from
the award's words (Noncredit, Certificate, Degree). A record's course set is every course
code in its blocks, alternatives included, through file_code (the one rewrite of a stored code), upper case, spaces
collapsed.

WHICH RECORD IS WHICH. The record's shape decides: "certificate" is a certificate; "degree" and "adt" are associate
degrees, except a degree whose award reads Baccalaureate, which is a bachelor's; "noncredit" takes no link and may
join a pathway; "other" takes neither.

THE LINKS a record's page draws, each within one college.
  contains    Every course code of a certificate with at least 3 codes appears in a degree's set.
  mostly      At least 80% of such a certificate's codes appear in a degree's set, short of all; shared and of give
              the counts.
  same_field  An associate degree and a bachelor's whose titles agree on a leading word (below) and whose program CIP
              codes agree on the first 4 digits, or one of which states none (joins(), the rule its pathway keeps too).
              The bachelor's is active in the COCI program export (tmc/source_data/coci_program_export_2026-06-17.csv)
              or has a record here. Sam ruled a PROGRAM's CIP reliable (2026-09-25). TOP codes are never read: repo
              doctrine makes TOP a last-in-line signal (docs/kb-notes/methodology-top-is-a-last-in-line-signal.md).
  curated     A hand-built ladder that no file holds yet (CURATED below, each with its source).
A link is written both ways: a certificate's leads_to names the degree, the degree's comes_from names the certificate.
The links, the counts and the pathways all compare letters and digits (loose), since a college prints one course as
AG 259A and as AG259A.

N OF M COURSES COUNT (2026-12-27). A degree can list every course of a certificate and take only some of them: Rio
Hondo's Corrections A.S. (03239) lists the four courses of certificate 38641 and asks for 6 units of them, two
courses. kb/_program_course_count.py reads both records' lists and counts, with the state's Fall 2025 course table
(STATE_COURSES) for the units of a course no record of the college prints. Where the degree's lists have no place for
a course they name, or no more than half the courses count, the link carries counts and asks (counts of the asks
courses the certificate asks for count), and the page prints them in place of "Every course carries in" and "Most
courses carry in". A certificate can name 16 courses, 13 of them in the degree, and ask for four of which one counts
(De Anza's Hindi certificate 45187 in the Mandarin degree 45128). Where the records do not show how many count, the
link carries listed, and the page says that the courses are listed (Cerritos 43127 in the English degree 31114, which
also takes "any language course other than English").

THE LEADING WORD. Two titles agree when the first telling word of one is a word of the other. COMMON_WORDS
(technology, technician, management and the like) tell nothing. Without it the page led Foothill's Sports Medicine to
Respiratory Care, which share a CIP and no word.

THE PATHWAYS (the CPL Pathways mock approved 2026-12-27; its new views read these). A pathway is the associate degrees
one college gives one title, with what joins them:
  certificate  80% or more of its courses are in the degree, and a title word or the 4-digit CIP agrees; or all of
               them are in it and make up a third of its list. The closest degree takes it: the same title first, then
               the most courses that count. `also` names the other degrees it fits.
  noncredit    The same test, each course read as its credit version (kb/noncredit_mirror_pairs.json, the rows marked
               public), or the same title.
  bachelor     The same_field rule above. It stands in the same field; a hand entry alone says that credit carries in
               (`carries`).
  by hand      CURATED.
A pathway's id is its lowest associate control number, so it holds when a newer degree joins or a title is reworded. Each
certificate and noncredit stop says which degree it leads `into` and its N of M (counts, asks). A stop has no N of M
where the records do not prove one: a record prints units that no list of its accounts for (proven() in the counter),
or a noncredit program joined by its title has no credit version on file. CIP 99.9999 is the export's "Unknown": it
states no field, so it reads as blank and agrees with nothing.

THE EXPORT'S COLLEGES. The export names a college in upper-case short form (CERRITOS, MIRA COSTA). It maps to a
record college through kb/college_short_names.json (short_caps, then its canonical name), then through that file's
normalize(); an export college that maps to no record college takes no link, and main() prints the count.

Each file: {"college", "slug", "programs": {control_number: {"leads_to": [...], "comes_from": [...]}}, "pathways":
[{"id", "title", "stops": [...]}]}: only programs with a link, only pathways something joins. A link: control_number
(null for a curated target with none), title, award, kind, and where they apply shared, of, counts, asks, listed (true
where the records show no count), cip (where both programs state it), units ([min, max] from the record), pathway (a CPL
Pathways pathway id: the curated ladder's, or the baccalaureate directory's card), record (true when a catalog record
for it is on file), status (a bachelor's the export does not call Active), note.
A stop: level, control_number, title, award, units (with measure "hours" where the record counts hours), and where they
apply into, counts, asks, also, kind, cip, status (a bachelor's the export does not call Active), carries, pathway,
record, note.
index.json maps each college's name to its slug. search.json lists every program once, in its pathway or alone, with the
careers its record names (search_doc() gives the rows). No clock is read, so the same inputs write the same bytes.

Usage: python3 kb/_build_program_ladders.py            (write every file)
       python3 kb/_build_program_ladders.py --check    (fail if a committed file is stale or missing)
"""
import csv
import functools
import glob
import json
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)

import _program_course_count as C  # noqa: E402  (N of M: the courses of a certificate that count in a degree)
from assist._build_cb05_transfer_status import CB_COLLEGE_ALIASES, norm_college  # noqa: E402  (the state's names)
from _program_requirements_score import places_none  # noqa: E402  (the skip rule _build_roep_display.py applies)
from _program_requirements_college import file_code  # noqa: E402  (the one rewrite of a stored code)
from _seed_college_short_names import normalize  # noqa: E402  (the one college-name fold)

COLLEGE_RECORDS = os.path.join("kb", "program_requirements_college")
PILOT_RECORDS = os.path.join("kb", "program_requirements_pilot", "records")
EXPORT = os.path.join("tmc", "source_data", "coci_program_export_2026-06-17.csv")
SHORT_NAMES = os.path.join("kb", "college_short_names.json")
BACC = "cpl_baccalaureates_data.js"
PILOT_DISPLAY = "cpl_pathways_roep_data.js"
MIRROR_PAIRS = os.path.join("kb", "noncredit_mirror_pairs.json")
STATE_COURSES = os.path.join("kb", "reference", "cb_course_basic_fall2025.csv")
OUT_DIR = os.path.join("kb", "status", "program_ladders")
MIN_CODES = 3
MOSTLY = 0.8
THIRD = 1 / 3
LEVELS = ("noncredit", "certificate", "associate", "bachelor")

# Hand-built ladders no file holds yet. Source: cpl_pathways_data.js, the Cerritos ironworker ladder
# (id "cerritos-ironworker-ladder"), whose "bachelor" step opens the pathway "cerritos-field-ironworker-bs" and says
# "The A.S. credit carries into the lower division" (`carries`); Sam, 2026-11-27, asked for the B.S. the A.S. (42158)
# feeds into.
CURATED = [
    {"college": "Cerritos College", "from": "42158",
     "to": {"control_number": None, "title": "B.S., Field Ironworker Supervisor", "award": "Baccalaureate of Science",
            "pathway": "cerritos-field-ironworker-bs", "note": "First cohort Spring 2027", "carries": True}},
]

# The export's spellings the short-name file and normalize() do not fold (measured 2026-11-27: "L.A." is spelled
# out below, and these two read in another order or form).
EXPORT_SPELLING = {"L.A. TRADE-TECH": "Los Angeles Trade Technical", "SAN FRANCISCO CITY": "City of San Francisco",
                   "EAST L.A.": "East Los Angeles", "WEST L.A.": "West Los Angeles",
                   "MIRA COSTA COLLEGE": "MiraCosta College"}                              # the state's course table

KIND_ORDER = {"curated": 0, "contains": 1, "mostly": 2, "same_field": 3}

# The words of a program title that say nothing of what it teaches: no link by title rests on one.
COMMON_WORDS = frozenset("""
a an and or of the for to in on with at by from general transfer degree certificate certification achievement associate
science arts art aa as aat ast bs ba program programs level levels i ii iii iv v 1 2 3 4 5 basic beginning beginner
intermediate advanced introduction introductory intro fundamentals foundations foundation option options emphasis
concentration track pathway plan technology technologies technician technicians technical tech studies study applied
career entry professional specialist assistant assisting skills training core noncredit credit non cte competency
completion proficiency preparation prep comprehensive administration management services service systems system
""".split())
DEGREE_WORDS = re.compile(
    r"\b(a\.?\s?[as]\.?(-|\s)?t?\.?|associate (in|of) (arts|science)s?|for transfer|transfer|degree"
    r"|certificate( of (achievement|completion|competency))?|program)\b")


def title_words(title):
    """The telling words of a title in order, each cut to its stem: "Automotive Technician Training" reads automot."""
    out = []
    for w in re.findall(r"[a-z0-9]+", str(title or "").lower()):
        if w not in COMMON_WORDS and len(w) > 1:
            w = re.sub(r"ies$", "y", w)
            out.append((re.sub(r"(ing|ers|er|ors|or|es|s)$", "", w) if len(w) > 5 else re.sub(r"s$", "", w))[:7])
    return out


def leads_agree(a, b):
    """Whether the first telling word of one title is a word of the other."""
    x, y = title_words(a), title_words(b)
    return bool(x and y and (x[0] in y or y[0] in x))


def joins(bachelor, degree, bachelor_cip, degree_cip):
    """Whether a bachelor's stands in an associate degree's field: a leading word agrees, and the CIP agrees or one side
    states none. The degree's page and its pathway both ask this."""
    return leads_agree(bachelor["title"], degree["title"]) and (
        not bachelor_cip or not degree_cip or bachelor_cip == degree_cip)


def same_title(title):
    """The title with its award words and punctuation folded: a local degree and its transfer degree read the same."""
    return " ".join(re.findall(r"[a-z0-9]+", DEGREE_WORDS.sub(" ", str(title or "").lower())))


@functools.lru_cache(maxsize=None)
def code_key(code):
    return re.sub(r"\s+", " ", str(file_code(code) or "").strip().upper())


@functools.lru_cache(maxsize=None)
def loose(code):
    """A code as letters and digits with no leading zeros. One course is filed as ELTE 105 and ELTE105, BUS-101 and
    BUS 101, HORT 54C and HORT054C, within a college and in the state's table."""
    return re.sub(r"(?<!\d)0+(?=\d)", "", re.sub(r"[^A-Z0-9]", "", code_key(code)))


def course_set(record):
    out = set()
    for b in (record or {}).get("blocks") or []:
        for c in b.get("courses") or []:
            for x in [c] + list(c.get("alternatives") or []):
                k = code_key(x.get("code")) if isinstance(x, dict) else ""
                if k:
                    out.add(k)
    return out


def level(shape, award):
    if shape in ("certificate", "noncredit"):
        return shape
    if shape in ("degree", "adt"):
        return "bachelor" if re.match(r"\s*baccalaureate", str(award or ""), re.I) else "associate"
    return None


def shape_from_award(award):
    a = str(award or "")
    if re.search(r"noncredit", a, re.I):
        return "noncredit"
    if re.search(r"certificate", a, re.I):
        return "certificate"
    if re.search(r"degree|baccalaureate", a, re.I):
        return "degree"
    return "other"


def read_pilot_awards(root):
    path = os.path.join(root, PILOT_DISPLAY)
    if not os.path.exists(path):
        return {}
    src = open(path, encoding="utf-8").read()
    d = json.loads(src[src.index("{"):src.rindex("}") + 1])
    return {(p.get("college"), str(p.get("control_number"))): str(p.get("award") or "") for p in d.get("programs") or []}


def usable(filed):
    return filed and not filed.get("error") and filed.get("record") and not places_none(filed.get("score"))


def units_of(record):
    t = ((record or {}).get("program") or {}).get("total_units") or {}
    lo, hi = t.get("min"), t.get("max")
    if lo is None and hi is None:
        return None
    lo = hi if lo is None else lo
    hi = lo if hi is None else hi
    return [int(v) if float(v).is_integer() else v for v in (lo, hi)]


def read_records(root):
    """{slug: {"college": name, "programs": {control: program}}}; a program: title, award, level, codes, units, record."""
    colleges, slug_of = {}, {}
    for cap in sorted(glob.glob(os.path.join(root, COLLEGE_RECORDS, "*", "capture.json"))):
        folder = os.path.dirname(cap)
        slug = os.path.basename(folder)
        progs, name = {}, None
        for path in sorted(glob.glob(os.path.join(folder, "records", "*.json"))):
            filed = json.load(open(path, encoding="utf-8"))
            name = name or filed.get("college")
            if usable(filed):
                progs[str(filed["control_number"])] = filed
        name = name or json.load(open(cap, encoding="utf-8")).get("college")
        if not name:
            continue
        colleges[slug] = {"college": name, "filed": progs}
        slug_of[name] = slug
    pilot_award = read_pilot_awards(root)
    for path in sorted(glob.glob(os.path.join(root, PILOT_RECORDS, "*.json"))):
        filed = json.load(open(path, encoding="utf-8"))
        slug = slug_of.get(filed.get("college"))
        if not (slug and usable(filed)):
            continue
        ctl = str(filed["control_number"])
        mine = colleges[slug]["filed"].get(ctl) or {}
        # The pilot's record carries its own shape words and no award: the folder's copy names them where it has
        # the program, else the pilot display build's award does (cpl_pathways_roep_data.js).
        award = mine.get("award") or pilot_award.get((filed["college"], ctl)) or ""
        colleges[slug]["filed"][ctl] = dict(filed, award=award, title=mine.get("title") or filed.get("title"),
                                            shape=mine.get("shape") or shape_from_award(award))
    out = {}
    for slug, c in colleges.items():
        progs = {}
        for ctl, f in c["filed"].items():
            progs[ctl] = {"title": str(f.get("title") or "").strip(), "award": str(f.get("award") or "").strip(),
                          "level": level(f.get("shape"), f.get("award")), "codes": course_set(f["record"]),
                          "units": units_of(f["record"]), "record": f["record"]}
        out[slug] = {"college": c["college"], "programs": progs}
    return out


def read_export(root):
    path = os.path.join(root, EXPORT)
    with open(path, encoding="utf-8-sig", newline="") as f:
        return list(csv.DictReader(f))


def cip4(cip):
    """The first four digits of a program CIP; None where the export states none or says 99.9999, Unknown."""
    m = re.match(r"\s*(\d{2}\.\d{2})", str(cip or ""))
    return m.group(1) if m and m.group(1) != "99.99" else None


def export_college_map(root, export_names, record_names):
    """{export college: record college name}."""
    by_norm = {}
    for n in record_names:
        by_norm.setdefault(normalize(n), n)
    short = {}
    try:
        d = json.load(open(os.path.join(root, SHORT_NAMES), encoding="utf-8"))
        for k, rows in d.items():
            if k == "_meta" or not isinstance(rows, list):
                continue
            for r in rows:
                short.setdefault(str(r.get("short_caps") or "").strip().upper(), r.get("canonical"))
    except (OSError, ValueError):
        pass
    out = {}
    for e in export_names:
        canon = short.get(e.strip().upper())
        hit = by_norm.get(normalize(canon)) if canon else None
        spelled = EXPORT_SPELLING.get(e.strip().upper(), e)
        out[e] = hit or by_norm.get(normalize(spelled)) or by_norm.get(normalize(spelled.replace("L.A.", "Los Angeles")))
    return out


def read_bacc_ids(root):
    """{(export college, control): directory pathway id} from the baccalaureate directory."""
    path = os.path.join(root, BACC)
    if not os.path.exists(path):
        return {}
    src = open(path, encoding="utf-8").read()
    d = json.loads(src[src.index("{"):src.rindex("}") + 1])
    return {(str(p.get("coci_college") or "").strip(), str(p.get("control") or "").strip()): p["id"]
            for p in d.get("programs") or [] if p.get("id")}


def read_versions(root, slug_of):
    """{slug: {noncredit code: its credit versions' codes}} from the mirror pairs marked public."""
    out, path = {}, os.path.join(root, MIRROR_PAIRS)
    if os.path.exists(path):
        for r in json.load(open(path, encoding="utf-8")).get("rows") or []:
            slug = slug_of.get(normalize(r.get("college")))
            if r.get("public") and slug:
                out.setdefault(slug, {}).setdefault(code_key(r.get("nc_code")), set()).add(code_key(r.get("credit_code")))
    return out


def read_state_units(root, records):
    """{slug: {course as letters and digits: (least, most units)}} from the state's Fall 2025 course table."""
    path = os.path.join(root, STATE_COURSES)
    if not os.path.exists(path):
        return {}
    table = {}
    with open(path, encoding="utf-8-sig", newline="") as f:
        for r in csv.DictReader(f):
            units = [float(r[k]) for k in ("CB_UNITS_MINIMUM", "CB_UNITS_MAXIMUM") if re.fullmatch(r"[\d.]+", r[k].strip())]
            if units and max(units) > 0:
                name = norm_college(r["College_name_long"])
                mine, key = table.setdefault(CB_COLLEGE_ALIASES.get(name, name), {}), loose(r["CB_COURSE_ID"])
                units += mine.get(key, ())
                mine[key] = (min(u for u in units if u > 0), max(units))
    slug_of = {c["college"]: s for s, c in records.items()}
    named = export_college_map(root, sorted(table), list(slug_of))
    return {slug_of[college]: table[name] for name, college in named.items() if college}


class Counts:
    """N of M between the programs of one college, each record's lists read once. `keys`: each program's courses as
    letters and digits, the way the counts and the pathways compare them."""

    def __init__(self, progs, versions=None, state=None):
        self.progs, self.state, self.plans, self.done = progs, state, {}, {}
        self.keys = {ctl: {loose(k) for k in p["codes"]} for ctl, p in progs.items()}
        self.versions = {loose(k): {loose(v) for v in vs} for k, vs in (versions or {}).items()}
        self.units = C.college_units([p["record"] for p in progs.values() if p.get("record")], loose)

    def plan(self, ctl, versions=None):
        if ctl not in self.plans:
            p = self.progs[ctl]
            self.plans[ctl] = (C.plan(p["record"], loose, self.units, versions, self.state) if p.get("record")
                               else C.as_listed(self.keys[ctl]))
        return self.plans[ctl]

    def of(self, ctl, degree):
        """(N, M) for a certificate, or for a noncredit program by its courses' credit versions."""
        if (ctl, degree) not in self.done:
            mirrored = self.versions if self.progs[ctl]["level"] == "noncredit" else None
            self.done[(ctl, degree)] = C.count(self.plan(ctl, mirrored), self.plan(degree))
        return self.done[(ctl, degree)]

    def short(self, ctl, degree):
        """What a link adds where "carries in" would claim too much. counts and asks: the degree's lists have no place
        for a course they name, or no more than half the courses count. listed: the records do not show how many do."""
        (n, m), pair = self.of(ctl, degree), (self.plan(ctl), self.plan(degree))
        proven = C.proven(*pair, n, m)
        if n < m and (C.short_of_room(*pair, self.keys[degree], n, m) or (2 * n <= m and proven)):
            return {"counts": n, "asks": m}
        return {} if proven or C.all_count(*pair, n, m) else {"listed": True}

    def said(self, ctl, degree):
        """N of M as a pathway's stop carries it; {} where the records do not prove one."""
        n, m = self.of(ctl, degree)
        return {"counts": n, "asks": m} if m and C.proven(self.plan(ctl), self.plan(degree), n, m) else {}


def closest(ctl, progs, degrees, field, counts):
    """The degrees a certificate or a noncredit program fits by the pathway rule, the closest first."""
    p = progs[ctl]
    codes = [counts.versions.get(k, set()) if p["level"] == "noncredit" else {k} for k in counts.keys[ctl]]
    if len(codes) < (2 if p["level"] == "noncredit" else MIN_CODES):
        return []
    fits = []
    for d in degrees:
        q, theirs = progs[d], counts.keys[d]
        inside = sum(1 for k in codes if k & theirs)
        if inside < MOSTLY * len(codes):
            continue
        same = same_title(p["title"]) == same_title(q["title"])
        word = same or bool(set(title_words(p["title"])) & set(title_words(q["title"])))
        cip = bool(field.get(ctl)) and field.get(ctl) == field.get(d)
        share = len(codes) / len(theirs)
        if word or cip or (inside == len(codes) and share >= THIRD):
            n, m = counts.of(ctl, d)
            fits.append(((same, n / m if m else 0, word and cip, word, min(share, 1), -len(theirs)), d))
    fits.sort(key=lambda f: f[0], reverse=True)              # a tie keeps the lower control number first
    return [d for _, d in fits]


def stop(ctl, p, **extra):
    e = {"level": p["level"], "control_number": ctl, "title": p["title"], "award": p["award"]}
    if p.get("units"):
        e["units"] = p["units"]
        if C.in_hours(p.get("record")):
            e["measure"] = "hours"
    e.update({k: v for k, v in extra.items() if v not in (None, [])})
    return e


def pathways(progs, field, counts, bachelors, by_hand):
    """One college's pathways. `bachelors`: {control: (program, extra keys)}; `by_hand`: {associate: [bachelor stop]}."""
    degrees = sorted(k for k, p in progs.items() if p["level"] == "associate")
    group, of = {}, {}
    for d in degrees:
        group.setdefault(same_title(progs[d]["title"]), []).append(d)
    for ds in group.values():
        of.update({d: ds[0] for d in ds})
    joined = {ds[0]: {"noncredit": [], "certificate": [], "bachelor": []} for ds in group.values()}

    for ctl in sorted(progs):
        p = progs[ctl]
        if p["level"] not in ("certificate", "noncredit"):
            continue
        fits = closest(ctl, progs, degrees, field, counts)
        if fits:
            also = [dict({"control_number": d, "title": progs[d]["title"]}, **counts.said(ctl, d)) for d in fits[1:]]
            joined[of[fits[0]]][p["level"]].append(stop(ctl, p, into=fits[0], **counts.said(ctl, fits[0]), also=also))
        elif p["level"] == "noncredit" and same_title(p["title"]) in group:
            d = group[same_title(p["title"])][0]
            joined[d]["noncredit"].append(stop(ctl, p, into=d, **(counts.said(ctl, d) if counts.of(ctl, d)[0] else {})))
    for ctl, (b, extra) in sorted(bachelors.items()):
        for ds in group.values():
            on = [d for d in ds if joins(b, progs[d], field.get(ctl), field.get(d))]
            if on:
                cip = field.get(ctl) if any(field.get(d) == field.get(ctl) for d in on) else None
                joined[ds[0]]["bachelor"].append(stop(ctl, b, kind="same_field", cip=cip, **extra))
    for d, stops in by_hand.items():
        if d in of:
            joined[of[d]]["bachelor"] += stops

    out = []
    for ds in group.values():
        on = joined[ds[0]]
        if any(on.values()):
            for lv in ("noncredit", "certificate"):          # the shortest first, by its courses or else its units
                on[lv].sort(key=lambda e: (e.get("asks") or (0 if e.get("measure") else (e.get("units") or [0])[0] / 3),
                                           e["title"].lower(), e["control_number"]))
            title = min((progs[d]["title"] for d in ds), key=len)
            out.append({"id": ds[0], "title": title,
                        "stops": on["noncredit"] + on["certificate"] + [stop(d, progs[d]) for d in ds] + on["bachelor"]})
    return sorted(out, key=lambda w: (w["title"].lower(), w["id"]))


def entry(ctl, p, kind, **extra):
    e = {"control_number": ctl, "title": p["title"], "award": p["award"], "kind": kind}
    e.update({k: v for k, v in extra.items() if v is not None})
    if p.get("units"):
        e["units"] = p["units"]
    return e


def link(ladders, a, a_entry, b, b_entry):
    """a leads to b."""
    ladders.setdefault(a, {"leads_to": [], "comes_from": []})["leads_to"].append(b_entry)
    ladders.setdefault(b, {"leads_to": [], "comes_from": []})["comes_from"].append(a_entry)


def order(items):
    lv = {"certificate": 0, "associate": 1, "bachelor": 2}
    return sorted(items, key=lambda e: (lv.get(e.pop("_level", "associate"), 1), KIND_ORDER.get(e["kind"], 9),
                                        -(e.get("shared") or 0), e["title"].lower(), str(e.get("control_number") or "")))


def build(root=ROOT, records=None, export=None, bacc_ids=None, versions=None, state=None):
    records = read_records(root) if records is None else records
    export = read_export(root) if export is None else export
    bacc_ids = read_bacc_ids(root) if bacc_ids is None else bacc_ids
    if versions is None:
        versions = read_versions(root, {normalize(c["college"]): s for s, c in records.items()})
    state = read_state_units(root, records) if state is None else state
    stats = {"certificates": 0, "contained": 0, "contains_pairs": 0, "mostly_pairs": 0, "mostly_certs": 0,
             "contains_short": 0, "mostly_short": 0, "listed_pairs": 0, "bachelors_active": 0, "bachelors_mapped": 0,
             "bachelors_linked": 0, "same_field_pairs": 0, "same_cip_only": 0, "curated": 0, "export_colleges": 0,
             "export_colleges_mapped": 0}
    ladders = {slug: {} for slug in records}
    counts = {slug: Counts(c["programs"], versions.get(slug), state.get(slug)) for slug, c in records.items()}

    for slug, c in records.items():
        progs, keys = c["programs"], counts[slug].keys
        certs = [(k, p) for k, p in progs.items() if p["level"] == "certificate" and len(keys[k]) >= MIN_CODES]
        degrees = [(k, p) for k, p in progs.items() if p["level"] in ("associate", "bachelor")]
        stats["certificates"] += sum(1 for p in progs.values() if p["level"] == "certificate")
        for ck, cp in certs:
            inside, mostly, of = False, False, len(keys[ck])
            for dk, dp in degrees:
                shared = len(keys[ck] & keys[dk])
                if shared == of:
                    kind, inside = "contains", True
                elif shared >= MOSTLY * of:
                    kind, mostly = "mostly", True
                else:
                    continue
                pair = dict(counts[slug].short(ck, dk), shared=shared, of=of, record=True)
                stats[kind + "_pairs"] += 1
                stats[kind + "_short"] += "counts" in pair
                stats["listed_pairs"] += "listed" in pair
                link(ladders[slug], ck, dict(entry(ck, cp, kind, **pair), _level="certificate"),
                     dk, dict(entry(dk, dp, kind, **pair), _level=dp["level"]))
            stats["contained"] += inside
            stats["mostly_certs"] += mostly or inside

    # Every program's field and status at its record college. TOP CODE is never read.
    active = [r for r in export if str(r.get("STATUS") or "").strip().lower() == "active"]
    names = sorted({str(r.get("COLLEGE") or "").strip() for r in active if r.get("COLLEGE")})
    slug_by_name = {c["college"]: s for s, c in records.items()}
    cmap = export_college_map(root, sorted({str(r.get("COLLEGE") or "").strip() for r in export}), slug_by_name)
    stats["export_colleges"] = len(names)
    stats["export_colleges_mapped"] = sum(1 for n in names if cmap.get(n))
    field, status, bachelors = {}, {}, {slug: {} for slug in records}
    for r in export:
        slug, ctl = slug_by_name.get(cmap.get(str(r.get("COLLEGE") or "").strip())), str(r.get("CONTROL NUMBER") or "").strip()
        if slug:
            field.setdefault(slug, {})[ctl] = cip4(r.get("CIP CODE"))
            status[(slug, ctl)] = str(r.get("STATUS") or "").strip()

    # The bachelor's degrees of each college: the active ones, then any other with a record.
    by_college = {}
    for r in active:
        by_college.setdefault(str(r.get("COLLEGE") or "").strip(), []).append(r)
    for ename in names:
        rows = by_college[ename]
        found = [r for r in rows if re.match(r"\s*baccalaureate", r.get("AWARD") or "", re.I)]
        stats["bachelors_active"] += len(found)
        slug = slug_by_name.get(cmap.get(ename))
        if not slug:
            continue
        stats["bachelors_mapped"] += len(found)
        progs = records[slug]["programs"]
        for b in found:
            bctl = str(b.get("CONTROL NUMBER") or "").strip()
            bp = progs.get(bctl) or {"title": str(b.get("TITLE") or "").strip(), "level": "bachelor",
                                     "award": str(b.get("AWARD") or "").strip(), "units": None}
            bachelors[slug][bctl] = (bp, {"pathway": bacc_ids.get((ename, bctl)), "record": bctl in progs})
    for slug, c in records.items():
        for ctl, p in c["programs"].items():
            if p["level"] == "bachelor" and ctl not in bachelors[slug]:
                bachelors[slug][ctl] = (p, {"record": True, "status": status.get((slug, ctl)) or None})

    # Each over the associate degrees in its field, for the degree's page: the same rule as its pathway.
    for slug, found in bachelors.items():
        cips = field.get(slug, {})
        degrees = [(k, p) for k, p in sorted(records[slug]["programs"].items()) if p["level"] == "associate"]
        for bctl, (bp, card) in sorted(found.items()):
            hit = False
            for ak, ap in degrees:
                bcip, acip = cips.get(bctl), cips.get(ak)
                if not joins(bp, ap, bcip, acip):
                    stats["same_cip_only"] += bool(bcip) and bcip == acip
                    continue
                hit, cip = True, bcip if bcip == acip else None
                stats["same_field_pairs"] += 1
                link(ladders[slug], ak, dict(entry(ak, ap, "same_field", cip=cip, record=True), _level="associate"),
                     bctl, dict(entry(bctl, bp, "same_field", cip=cip, **card), _level="bachelor"))
            stats["bachelors_linked"] += hit

    by_hand = {}
    for cur in CURATED:
        slug = slug_by_name.get(cur["college"])
        src = slug and records[slug]["programs"].get(cur["from"])
        if not src:
            continue
        t = dict(cur["to"])
        e = {"control_number": t.pop("control_number"), "title": t.pop("title"), "award": t.pop("award"),
             "kind": "curated", "_level": "bachelor"}
        e.update(t)
        ladders[slug].setdefault(cur["from"], {"leads_to": [], "comes_from": []})["leads_to"].append(e)
        by_hand.setdefault(slug, {}).setdefault(cur["from"], []).append(
            dict({"level": "bachelor"}, **{k: v for k, v in e.items() if k != "_level"}))
        stats["curated"] += 1

    docs = {}
    for slug in sorted(ladders):
        progs = {}
        for ctl in sorted(ladders[slug]):
            v = ladders[slug][ctl]
            progs[ctl] = {"leads_to": order(v["leads_to"]), "comes_from": order(v["comes_from"])}
        ways = pathways(records[slug]["programs"], field.get(slug, {}), counts[slug], bachelors[slug],
                        by_hand.get(slug, {}))
        if progs or ways:
            docs[slug] = {"college": records[slug]["college"], "slug": slug, "programs": progs, "pathways": ways}
    ways = [w for d in docs.values() for w in d["pathways"]]
    kinds = [{e["level"] for e in w["stops"]} for w in ways]
    stats.update(pathways=len(ways), pathway_colleges=sum(1 for d in docs.values() if d["pathways"]),
                 gathered=len({(s, e["control_number"]) for s, d in docs.items() for w in d["pathways"]
                               for e in w["stops"] if e["control_number"]}),
                 reach_bachelor=sum(1 for k in kinds if "bachelor" in k),
                 from_noncredit=sum(1 for k in kinds if "noncredit" in k))
    index = {"colleges": {d["college"]: s for s, d in sorted(docs.items())}}
    return docs, index, stats


def nearest(title, ways):
    """The pathway a bachelor's belongs to when several reach it: the same title, then the most words they share, then
    the fewest others, then the same field."""
    mine = set(title_words(title))

    def far(w):
        theirs = set(title_words(w["title"]))
        cip = any(e["title"] == title and e.get("cip") for e in w["stops"])
        return same_title(w["title"]) != same_title(title), -len(mine & theirs), len(theirs - mine), not cip, w["id"]
    return min(ways, key=far)


def search_doc(records, docs):
    """search.json: every program with a record once, and each bachelor's a pathway reaches.

    A row is [college, id, title, stops], or [college, id, title, stops, reaches], the college as a place in
    `colleges`: a pathway, or one program no pathway gathers, whose id is its control number. A stop is [level, control
    number, title], or [level, control number, title, careers]: the level as a place in `levels` (null where the record
    names no award), the careers as the record prints them. A bachelor's that several pathways reach is a stop of the
    nearest; the others name its control number in `reaches`.
    """
    def row_stop(e, progs):
        careers = (((progs.get(e["control_number"]) or {}).get("record") or {}).get("program") or {}).get("careers")
        lv = LEVELS.index(e["level"]) if e["level"] in LEVELS else None
        return [lv, e["control_number"], e["title"]] + ([careers] if careers else [])

    slugs, rows = sorted(records), []
    for at, slug in enumerate(slugs):
        progs, ways, reach = records[slug]["programs"], (docs.get(slug) or {}).get("pathways") or [], {}
        for w in ways:
            for e in w["stops"]:
                if e["level"] == "bachelor" and e["control_number"]:
                    reach.setdefault(e["control_number"], (e["title"], []))[1].append(w)
        home = {ctl: nearest(title, ws)["id"] for ctl, (title, ws) in reach.items()}
        mine, seen = [], set()
        for w in ways:
            here = [e for e in w["stops"] if home.get(e["control_number"], w["id"]) == w["id"]]
            others = [e["control_number"] for e in w["stops"] if home.get(e["control_number"], w["id"]) != w["id"]]
            seen.update(e["control_number"] for e in here)
            mine.append([at, w["id"], w["title"], [row_stop(e, progs) for e in here]] + ([others] if others else []))
        for ctl, p in progs.items():
            if ctl not in seen:
                mine.append([at, ctl, p["title"], [row_stop(dict(p, control_number=ctl), progs)]])
        rows += sorted(mine, key=lambda r: (r[2].lower(), r[1]))
    return {"colleges": [records[s]["college"] for s in slugs], "levels": list(LEVELS), "rows": rows}


def dump(doc):
    return json.dumps(doc, ensure_ascii=False, separators=(",", ":"), sort_keys=False) + "\n"


def folder(docs, index, search):
    """{path: text} for every file the folder holds."""
    files = {os.path.join(OUT_DIR, s + ".json"): dump(d) for s, d in docs.items()}
    files[os.path.join(OUT_DIR, "index.json")] = dump(index)
    files[os.path.join(OUT_DIR, "search.json")] = dump(search)
    return files


def main(argv):
    records = read_records(ROOT)
    docs, index, stats = build(records=records)
    search = search_doc(records, docs)
    files = folder(docs, index, search)
    out = os.path.join(ROOT, OUT_DIR)
    os.makedirs(out, exist_ok=True)
    stray = sorted(p for p in glob.glob(os.path.join(out, "*.json")) if os.path.relpath(p, ROOT) not in files)
    if "--check" in argv:
        stale = [p for p, t in files.items() if not os.path.exists(os.path.join(ROOT, p))
                 or open(os.path.join(ROOT, p), encoding="utf-8").read() != t]
        stale += [os.path.relpath(p, ROOT) for p in stray]
        if stale:
            print("STALE: %d files under %s (%s). Run python3 kb/_build_program_ladders.py"
                  % (len(stale), OUT_DIR, ", ".join(sorted(stale)[:5])))
            return 1
        print("ok: %d files under %s are current" % (len(files), OUT_DIR))
        return 0
    for p in stray:
        os.remove(p)
    for p, t in files.items():
        with open(os.path.join(ROOT, p), "w", encoding="utf-8") as f:
            f.write(t)
    print("wrote %d files under %s" % (len(files), OUT_DIR))
    print("  certificates %(certificates)d; wholly inside a degree %(contained)d (%(contains_pairs)d pairs); "
          "inside at 80%% or more %(mostly_certs)d (%(mostly_pairs)d pairs short of all)" % stats)
    print("  pairs whose degree has no place for a course it lists: %(contains_short)d of the pairs wholly inside, "
          "%(mostly_short)d of the others; %(listed_pairs)d where the records do not show how many count" % stats)
    print("  export colleges %(export_colleges_mapped)d of %(export_colleges)d mapped; active bachelor's "
          "%(bachelors_active)d, %(bachelors_mapped)d at a mapped college, %(bachelors_linked)d linked "
          "(%(same_field_pairs)d associate pairs; %(same_cip_only)d left out, a CIP and no title word); "
          "curated %(curated)d" % stats)
    print("  pathways %(pathways)d at %(pathway_colleges)d colleges, gathering %(gathered)d programs; "
          "%(reach_bachelor)d reach a bachelor's, %(from_noncredit)d start before college" % stats)
    print("  search.json: %d rows, %d programs" % (len(search["rows"]), sum(len(r[3]) for r in search["rows"])))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
