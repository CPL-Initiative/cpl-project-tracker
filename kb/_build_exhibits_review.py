#!/usr/bin/env python3
"""_build_exhibits_review.py — the Exhibits tab's Review queue, one record per held title.

Sam, Open Asks Sheet 147 card 1 (2026-10-31, "merge"): one Exhibits tab in the Catalog Commons
replaces the CER and EACR, and Review is built first. The drawn card is the mock-up at version 26
(docs/visuals/2026-10-30-cer-exhibits-redesign-mockup.html): the canonical title is the focus, the
local titles sit under it in small print, and the college chips say where the exhibit is
articulated and who could adopt it.

What it joins, all committed files:
  kb/cer_procedures_out/latest.json   the held titles (needs_you) and the step each is in
  kb/unclassified_suggestions.json    `aligned`: the course each title's exhibit articulates to,
                                      which names the proposal (Sam, 2026-10-30: "if there's a M-ID
                                      title aligned show it and let it determine the proposed
                                      classifyer")
  statewide_data.js                   each title's exhibits: their IDs and where they are articulated;
                                      per credential, what each college articulated (its credit
                                      recommendations and units) and the exhibits in MAP
  unified_courses_members.js          the colleges holding a course of the aligned identity, and
                                      those courses (a could-adopt chip opens them); each local course's
                                      identity, and how many colleges hold each identity
  unified_courses_data.js             the C-ID, CCN and M-ID titles in each card's subject area (Same subject)
  statewide_prescriptive.js           the colleges that already teach a course mapped to a credential's
                                      M-ID identity, and the courses (every college teaching one):
                                      Exhibit Adoption's could-adopt since Sam's ruling of 2026-09-24
  kb/unified_titles.json              the local titles already under the proposed title
  kb/credentials.json                 whether the proposed title is a credential yet, its training site
  kb/credential_review_overlay.json   the training sites a curator set in the credential panel, which
                                      stand in for the records' own
  kb/exhibit_audit/latest.json        the Names tile, and which titles still wait: the daily fold can settle
                                      a held title between the nightly run and this build
  kb/unclassified_assignments.json    titles a person or a rule saved since, which the fold has not added
  kb_curation (live, read only)       the same assignments read fresh with --live, by the anon key the tab uses: the
                                      live set replaces the overlay, so a save or a clear since the last sync
                                      counts (#3223, S649). The file records which set it read and when.

A decided title stays decided (#3223, S649): the file lists the held titles it left out as decided, and a
build with no live read refuses (exit 3) to write the Review file when one of them would come back as a card
(stale_assignments()), so a rebuild on a stale overlay cannot re-propose a card a person decided. Ship the
code and let the nightly or daily run rebuild the file; the tab reconciles a card against kb_curation on
load either way.

Students per title are not here: they are a reviewer-only read of map_student_credit, k=10
(exhibit_title_students(), kb/migrations/), and the tab asks for them with each title's `ids`.

Could adopt never reads EACR's `potential_names`: that list is every college with a program under
one of the exhibit's TOP codes or a course carrying one of its C-IDs, and Exhibit Adoption took it off
every screen on 2026-09-24 (Sam; Rule 7, TOP is a last-in-line signal). A held title's could-adopt
colleges hold a course of the aligned identity, else teach a course mapped to the proposed credential
(the prescriptive layer), else none are named.

Runs nightly at the end of cer-procedures.yml and daily from daily-dashboard.yml. Writes
kb/exhibits_review.json, kb/exhibits_review_courses.json and kb/exhibits_review_subjects.json (the
Review queue and its Same subject lists) and kb/exhibits_adoption.json (the credential panel's "Who could adopt it?", Exhibit Adoption's
per-credential view folded into the Exhibits tab), which exhibits.js reads.

Usage, from the repo root:
  python3 kb/_build_exhibits_review.py [--root DIR] [--out PATH] [--quiet] [--live] [--overlay-fresh]
"""
import argparse
import datetime as dt
import json
import os
import re
import statistics
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from _suggest_unclassified import load_js, norm_college  # noqa: E402
import cert_naming  # noqa: E402
import credential_aliases  # noqa: E402
import exhibit_paths  # noqa: E402
import title_in_use  # noqa: E402
import _cer_procedures as cer  # noqa: E402  (the quality gate and the course-title tidy, #4791 F3/F4)

SCHEMA = 1
OUT = "kb/exhibits_review.json"
COURSES_OUT = "kb/exhibits_review_courses.json"
SUBJECTS_OUT = "kb/exhibits_review_subjects.json"
ADOPTION_OUT = "kb/exhibits_adoption.json"
TEACHES = "teaches:"   # the courses file's key for a credential's prescriptive courses

PROPOSED = "Proposed"
WORDING = "Wording check"
TWO_ISSUERS = "Two issuers"
CONFLICT = "Conflict with the reference"
STEPS = [PROPOSED, WORDING, TWO_ISSUERS, CONFLICT]

KIND_WORD = {"ccn": "CCN", "cid": "C-ID", "mid": "M-ID"}

# Where a proposal came from (Sam's two rulings in session, 2026-11-12; the record's `proposal_source`):
#   in_use_statewide   a statewide exhibit already in the reference, same issuer (kb/title_in_use.py)
#   in_use_most_used   the most used title in the reference, same issuer (kb/title_in_use.py)
#   course             the course the exhibit articulates to (M-ID, C-ID, CCN or the college's own course)
#   official_name      the certification's official name (kb/cert_naming.py, the credential watch's catalog)
#   classifier, procedure, reference   the classifier's title, a CER procedure's, a person-reviewed one
SRC_STATEWIDE, SRC_MOST_USED = title_in_use.STATEWIDE, title_in_use.MOST_USED
SRC_COURSE, SRC_OFFICIAL = "course", "official_name"
SRC_CLASSIFIER, SRC_PROCEDURE, SRC_REFERENCE = "classifier", "procedure", "reference"
CATALOG = "kb/it_ai_credential_catalog.json"
STATEWIDE_RECS = "fact-sheet/statewide_recs.js"
UNDER_CAP = 40   # local titles kept per proposed title; the count says how many in all


def iso_now():
    return dt.datetime.now(dt.timezone.utc).replace(microsecond=0).isoformat().replace("+00:00", "Z")


def load_json(root, rel, default=None):
    path = os.path.join(root, rel)
    if not os.path.exists(path):
        return default
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def step_of(item):
    """The CER step a held title is in, from the reason the procedures run wrote."""
    if item.get("fold_report"):
        return CONFLICT
    why = item.get("why") or ""
    if why.startswith("the classifier's title has"):
        return WORDING
    if "join two issuers" in why:
        return TWO_ISSUERS
    return PROPOSED


def basis_of(aligned):
    """'C-ID ARTS 250', or the college's own course when no common identity names it."""
    if not aligned:
        return ""
    word = KIND_WORD.get(aligned.get("kind"))
    if word:
        return word + " " + aligned["id"]
    return "the course " + aligned.get("code", "")


def is_credit_by_exam(ex):
    """Every exhibit behind the local title is credit by exam: its MAP id (kb/exhibit_paths.py), else MAP's CPL type."""
    paths = sorted({exhibit_paths.path_of(i) for i in ex.get("ids") or []} - {""})
    types = ex.get("types") or []
    return paths == ["cx"] if paths else (bool(types) and all(t == "Credit By Exam" for t in types))


def course_title_fits(ex, issuer=""):
    """Sam, in session, 2026-11-12 (`sam-cert-title-official-name-not-mid-2026-11-12`): "The MID title works well for
    cx because those are single course exhibits...but many if not most industry certs like Firefighter 1, POST, Real
    Estate Sales, Comptia Network+ have several CRs and need a non-course based canonical title that best aligns with
    the official name of the cert or license or training program". A course's title names the exhibit only when every
    exhibit behind the local title is credit by exam (its MAP id, kb/exhibit_paths.py; MAP's CPL type where no id
    names a path) and the exhibits carry at most one credit recommendation. A college-issued exhibit (the proposal's
    issuer is California Community Colleges) is a course of the college's, so its course title stands too (the review
    of #3168: AJ 61 keeps C-ID AJ 124's "Legal Aspects of Evidence"). Returns (fits, why not)."""
    paths = sorted({exhibit_paths.path_of(i) for i in ex.get("ids") or []} - {""})
    types = sorted(ex.get("types") or [])
    if not paths and not types:
        return True, ""   # no exhibit record says what path it is: an unknown is no evidence, so the course title stands
    cbe = is_credit_by_exam(ex)
    n = len(ex.get("recs") or [])
    if (cbe and n <= 1) or (issuer or "").strip() == title_in_use.LOCAL_ISSUER:
        return True, ""
    if not cbe:
        kind = exhibit_paths.PATHS[paths[0]][0] if len(paths) == 1 else (types[0].lower() if len(types) == 1 else "")
        return False, (kind + ", not credit by exam") if kind else "not credit by exam"
    return False, "%d credit recommendations" % n


def proposal_of(item, aligned, course_ok=True, in_reference=()):
    """The proposed canonical title, its issuer, where it came from, and the alternates a person
    should see beside it. `course_ok` (course_title_fits) says whether the aligned course's title may name it; when
    it may not, the classifier's or the procedure's title leads (a course title stands only when nothing else is)."""
    props = [item["proposal"]] if item.get("proposal") else list(item.get("proposals") or [])
    first = props[0] if props else {}
    if item.get("fold_report"):
        # A conflict proposes the reference's person-reviewed title; the saved assignment is the
        # current decision it disagrees with.
        standing = item.get("standing") or []
        return {"title": standing[0] if standing else first.get("title", ""),
                "issuer": first.get("issuer", ""), "from": "the reference, reviewed by a person",
                "saved": first.get("title", ""), "alternates": standing[1:], "source": SRC_REFERENCE}
    alternates = [p.get("title", "") for p in props[1:] if p.get("title")]
    raw = item.get("raw_title") or ""
    if aligned and first.get("title") and aligned.get("kind") == "mid" and cer.hint_only(raw, aligned["title"], in_reference):
        # F4 (Sam's 103 rulings, 2026-12-14, #4791): an M-ID title that is not the course's own words nor a title in
        # the reference is a hint beside the classifier's title, never the shown one (row 22: Construction Ia was
        # shown M-ID CARP M1072's Construction Equipment Operator IA; Sam kept Construction 1A).
        if course_ok:   # a course title the gate set aside is never offered (course_title_fits)
            alternates.insert(0, aligned["title"])
        aligned = None
    if aligned and (course_ok or not first.get("title")):
        # F3 (#4791): the course title goes out tidied the way Sam keeps one (ADVANCED PROGRAMMABLE CONTROLLERS ->
        # Programmable Controllers Advanced, Construction I -> Construction 1), then through the procedures run's
        # own quality gate; a tidied title that still fails it yields to the classifier's title.
        shown = cer.tidy_course_title(aligned["title"])
        if cer.residue(shown, cer.ISSUER_CCC, "course") and first.get("title"):
            alternates.insert(0, shown)
        else:
            if first.get("title") and first["title"] != shown:
                alternates.insert(0, first["title"])
            return {"title": shown, "issuer": first.get("issuer", ""),
                    "from": basis_of(aligned), "alternates": alternates, "source": SRC_COURSE}
    who = first.get("procedure") or "the classifier"
    return {"title": first.get("title", ""), "issuer": first.get("issuer", ""),
            "from": who if who.startswith("the ") else "the " + who + " rule",
            "alternates": alternates, "source": SRC_PROCEDURE if first.get("procedure") else SRC_CLASSIFIER}


def _norm_name(text):
    return " ".join(re.sub(r"[^a-z0-9+#]+", " ", re.sub(r"\([^)]*\)", " ", (text or "").lower())).split())


def official_names(catalog):
    """issuer (normalized, its parenthetical short name dropped) -> {name (case and spacing folded): the issuer's own
    spelling}, from the credential watch's joined catalog (kb/it_ai_credential_catalog.json). Read only."""
    out = {}
    for c in (catalog or {}).get("credentials") or []:
        iss, name = _norm_name(c.get("issuer")), (c.get("name") or "").strip()
        if iss and name:
            out.setdefault(iss, {}).setdefault(" ".join(name.lower().split()), name)
            # F6 (#4791): a ruled name's alias spellings read as that name (Kia Service Technician: Maintenance is
            # Kia Elite Certification: Maintenance Technician, Sam's ruling of 2026-12-14).
            for alias in c.get("aliases") or []:
                out[iss].setdefault(" ".join(str(alias).lower().split()), name)
    return out


def official_name(names, title, issuer):
    """The issuer's own spelling of `title` when its catalog lists that name (case and spacing aside), else ""."""
    got = names.get(_norm_name(issuer)) or {}
    return got.get(" ".join((title or "").lower().split()), "")


# Pages that list a credential for others, never the issuer's own: a catalog row whose link is one of these is no issuer page.
AGGREGATOR_HOSTS = ("careeronestop.org", "credentialengine.org", "credentialfinder.org")
NAME_SOURCE_LEVELS = ("strong", "partial", "limited")
NAMED_SOURCES = (SRC_OFFICIAL, SRC_STATEWIDE, SRC_MOST_USED)


def official_urls(catalog):
    """(issuer, name), both normalized as official_names folds them -> the issuer's own page for that credential, from the
    credential watch's catalog (kb/it_ai_credential_catalog.json). A row with no web link, or whose link is an
    aggregator's (AGGREGATOR_HOSTS), gives none. Read only."""
    out = {}
    for c in (catalog or {}).get("credentials") or []:
        url = (c.get("url") or "").strip()
        m = re.match(r"https?://(?:www\.)?([^/]+)", url, re.I)
        if not m or any(m.group(1).lower().endswith(h) for h in AGGREGATOR_HOSTS):
            continue
        key = (_norm_name(c.get("issuer")), " ".join((c.get("name") or "").lower().split()))
        if key[0] and key[1]:
            out.setdefault(key, url)
    return out


def name_source(title, issuer, urls, in_use=None):
    """How well a proposed name is sourced, {"url", "level"} (COBIx on #3223, 6859080666, taken by the S648 conductor,
    cpl_memory d-official-name-source-confidence-s648): `strong` when the credential watch's catalog holds the issuer's
    own page for it, `partial` when a sibling exhibit in the reference already carries it (`in_use`, or the title is
    already in the reference: an official name taken from it, which settle() gives no in_use), else `limited`. No
    person signs off before a title is proposed, and a limited source never holds a proposal back: the level is shown
    beside it in words. Anything missing reads `limited`."""
    url = (urls or {}).get((_norm_name(issuer), " ".join((title or "").lower().split())), "") if title else ""
    if url:
        return {"url": url, "level": "strong"}
    return {"url": "", "level": "partial" if in_use else "limited"}


def record_name_source(prop, urls, in_reference):
    """The `name_source` a Review record carries, or None when its proposal is no official name and no title in use (a
    classifier's, a procedure's or a course's title). An official name taken from the reference reads partial though
    settle() gave it no in_use (the review of #3241: EMS 20's Emergency Medical Technician has exhibits under it)."""
    if (prop or {}).get("source", SRC_CLASSIFIER) not in NAMED_SOURCES:
        return None
    title = prop.get("title") or ""
    return name_source(title, prop.get("issuer", ""), urls, prop.get("in_use") or title in (in_reference or ()))


def use_count(o):
    """"11 local titles, at 19 colleges": the reason an in-use proposal gives on the card."""
    words = "%d local title%s" % (o["locals"], "" if o["locals"] == 1 else "s")
    if o.get("adopted"):
        words += ", at %d college%s" % (o["adopted"], "" if o["adopted"] == 1 else "s")
    return words


def settle(prop, raw, ex, index, statewide, names, in_reference, set_aside=""):
    """Sam's two rulings of 2026-11-12, after the course gate in proposal_of: (1) a title already in use, by the one
    rule exhibits.js also follows (kb/title_in_use.py), before a new one; (2) an industry certification, license or
    training program with nothing in use takes its official name where the repo holds one (kb/cert_naming.py, already
    applied by the caller; the credential watch's catalog), else keeps the classifier's title and is flagged
    `needs_official_name`. Returns the proposal with `source` and, where they apply, `in_use` and
    `needs_official_name`. Never reads TOP, never calls a model or the network.

    `set_aside`, the course title the gate refused, is asked of the rule too when the proposal's own title finds
    nothing: it is never proposed, but it can point at the title in use (Firefighter Recruit Academy Certificate: the
    classifier's Firefighter 1 Academy keeps itself under rule (g), and M-ID FIRE M1219's Firefighter Academy points
    at the statewide Firefighter 1, Sam's call). A credit-by-exam card keeps its own issuer (rule (h); the review of
    #3168): a college's noncredit course for an ASE test stays the college's."""
    title = prop["title"]
    own = is_credit_by_exam(ex)
    a = title_in_use.in_use(index, statewide, title, raw, prop.get("issuer", ""), own_issuer=own) if title else None
    if not a and set_aside and set_aside != title:
        b = title_in_use.in_use(index, statewide, set_aside, raw, prop.get("issuer", ""), own_issuer=own)
        if b and b["o"]["t"] != title:
            a = dict(b, kind=SRC_STATEWIDE) if b["kind"] == title_in_use.SELF else b
    if a and a["kind"] == title_in_use.SELF:
        # The proposal is itself a statewide exhibit: the card's source line says so, as it does for a join (COBIx, #3168).
        out = dict(prop, source=SRC_STATEWIDE,
                   in_use={"title": a["o"]["t"], "locals": a["o"]["locals"], "adopted": a["o"]["adopted"]})
        out["from"] = "the statewide exhibit in use (%s)" % use_count(a["o"])
        return out
    if a:
        o = a["o"]
        word = "the statewide exhibit in use" if a["kind"] == SRC_STATEWIDE else "the most used title in the reference"
        out = dict(prop, title=o["t"], issuer=o["issuer"], source=a["kind"],
                   alternates=[title] + [x for x in prop.get("alternates") or [] if x not in (title, o["t"])],
                   in_use={"title": o["t"], "locals": o["locals"], "adopted": o["adopted"]})
        out["from"] = "%s (%s)" % (word, use_count(o))
        return out
    paths = {exhibit_paths.path_of(i) for i in ex.get("ids") or []} - {""}
    cert = paths == {"ic"} if paths else "Industry Certification" in (ex.get("types") or [])
    issuer = title_in_use.issuer_for(title, prop.get("issuer", ""))
    if (not cert or not title or title in in_reference or prop.get("source") == SRC_OFFICIAL
            or issuer == title_in_use.LOCAL_ISSUER):
        return prop
    named = official_name(names, title, issuer)
    if named:
        return dict(prop, title=named, source=SRC_OFFICIAL, alternates=[x for x in prop.get("alternates") or []
                                                                        if x != named])
    return dict(prop, needs_official_name=True)


def clean_college(name):
    """The members file carries a few names as COCI sent them: 'CaÃ±ada College', 'Cypress College '."""
    name = (name or "").strip()
    if "Ã" in name:
        try:
            name = name.encode("latin-1").decode("utf-8")
        except (UnicodeEncodeError, UnicodeDecodeError):
            pass
    return name


def exhibits_by_raw(statewide, raws):
    """raw title -> {ids, art, types, recs}: every exhibit record that lists the raw, with MAP's CPL types and the
    distinct credit recommendations (course, credit) the exhibits carry, which course_title_fits reads."""
    want, out = set(raws), {}
    for x in statewide.get("exhibits") or []:
        hits = [r for r in x.get("raw_titles") or [] if r in want]
        if not hits:
            continue
        ids = x.get("exhibit_ids") or [i for i in (x.get("exhibit_id") or "").split("|") if i]
        for raw in hits:
            rec = out.setdefault(raw, {"ids": [], "art": [], "types": [], "recs": []})
            if x.get("cpl_type") and x["cpl_type"] not in rec["types"]:
                rec["types"].append(x["cpl_type"])
            for r in x.get("credit_recs") or []:
                pair = [(r.get("course") or "").strip(), (r.get("credit") or "").strip()]
                if any(pair) and pair not in rec["recs"]:
                    rec["recs"].append(pair)
            for i in ids:
                if i not in rec["ids"]:
                    rec["ids"].append(i)
            for c in map(clean_college, x.get("adopter_names") or []):
                if c not in rec["art"]:
                    rec["art"].append(c)
    return out


def exhibits_without_recs(statewide, verified):
    """Every exhibit in MAP's statewide data whose records carry no credit recommendation, one row per MAP id, for the
    MAP team's worklist (Sam, 2026-11-22, S705: an exhibit with no credit recommendation "would not be a valid exhibit
    and would need map team follow up"; "yes, add the MAP team worklist for flagged exhibits"). The college is the one
    MAP's exhibit list names as the exhibit's owner (kb/reference/map_cpl_opportunities_verified.json `found`), blank
    when that read predates the exhibit. Sorted by college, a blank college last, then title and id."""
    found = (verified or {}).get("found") or {}
    rows = []
    for x in statewide.get("exhibits") or []:
        if any((r.get("course") or "").strip() or (r.get("credit") or "").strip() for r in x.get("credit_recs") or []):
            continue
        ids = x.get("exhibit_ids") or [i for i in (x.get("exhibit_id") or "").split("|") if i]
        titles = {(r.get("id") or ""): (r.get("title") or "").strip() for r in x.get("exhibit_records") or []}
        for i in ids:
            owner = found.get(i) or found.get(i.upper()) or {}
            rows.append({"id": i, "title": titles.get(i) or (x.get("raw_titles") or [x.get("title") or ""])[0],
                         "type": x.get("cpl_type") or "", "college": owner.get("college") or ""})
    rows.sort(key=lambda r: (not r["college"], r["college"].lower(), r["title"].lower(), r["id"]))
    return rows


def teaching_colleges(prescriptive, title):
    """college name -> [[code, "", units]] for the courses a college already teaches that map to the
    credential's M-ID identity (statewide_prescriptive.js), in the courses file's row shape."""
    out = {}
    for c in ((prescriptive or {}).get(title) or {}).get("colleges") or []:
        rows = []
        for x in c.get("courses") or []:
            row = [" ".join(p for p in ((x.get("subject") or "").strip(), (x.get("number") or "").strip()) if p),
                   "", x.get("units")]
            if row[0] and row not in rows:
                rows.append(row)
        have = out.setdefault(clean_college(c.get("college")), [])
        have.extend(r for r in rows if r not in have)
    return {c: rows for c, rows in out.items() if c and rows}


def _lz_key(code):
    """A course code's match key with no leading zero on a number ("HVAC/R 001" and "HVAC/R 1" agree)."""
    return re.sub(r"(?<!\d)0+(?=\d)", "", _code_key(code))


# An identity that never carries a credit line from one discipline to another (COBIx's blocker on #5243, S857): the
# work-experience umbrella (WEXP, one shared course for every discipline's cooperative education: WEXP M1001 holds 106
# colleges' Agriculture, Business, Fashion and Political Science work experience, so West LA's DEN AST 912 made every
# one of them a Dental Assisting adopter), and any identity kb/_flags.py marks not applicable (internship, independent
# study, a code-only listing).
UMBRELLA_PREFIXES = ("WEXP",)


def not_applicable_identities(root=None):
    """The identity ids kb/coci_not_applicable.json flags, every kind."""
    doc = load_json(root or os.path.dirname(HERE), "kb/coci_not_applicable.json", {}) or {}
    return set((doc.get("cards") or {}).keys())


def bridges(ident, skip=()):
    """True when an identity may carry could adopt from one college's credit line to another college."""
    return bool(ident) and not str(ident).upper().startswith(UMBRELLA_PREFIXES) and ident not in skip


def identity_course_index(members, skip=()):
    """(normalized college, leading-zero-free course key) -> the identity ids the members file files that course under.
    An identity that does not bridge (bridges()) is left out."""
    names = [norm_college(clean_college(n)) for n in members.get("colleges") or []]
    out = {}
    for ident, rows in (members.get("members") or {}).items():
        if not bridges(ident, skip):
            continue
        for r in rows or []:
            c = r.get("c")
            if c is None or c >= len(names) or not r.get("n"):
                continue
            ids = out.setdefault((names[c], _lz_key(r["n"])), [])
            if ident not in ids:
                ids.append(ident)
    return out


def articulated_identities(art, members, index=None, skip=()):
    """The identities (M-ID, C-ID or CCN, as Unified Courses files them) of the local courses the articulating colleges
    name in their credit lines. A line names its course as the college wrote it ("Air Conditioning (AIRC) 133",
    "TECALC 087"); the code in parentheses stands in for a subject name before it."""
    index = identity_course_index(members, skip) if index is None else index
    found = []
    for college, lines in art.items():
        ck = norm_college(college)
        for course, _credit in lines:
            keys = [_lz_key(course)]
            m = re.match(r"^.*\(([A-Z][A-Z0-9/&-]*)\)\s*(\S.*)$", course or "")
            if m:
                keys.append(_lz_key(m.group(1) + " " + m.group(2)))
            for k in keys:
                for ident in index.get((ck, k)) or []:
                    if ident not in found:
                        found.append(ident)
    return found


def rec_units(credit):
    """The leading figure of a credit recommendation ("3 hours in Child Growth" -> 3.0): Exhibit
    Adoption's own rule (_rec_units in excel_to_dashboard.py), so a college's units read the same."""
    m = re.search(r"(\d+(?:\.\d+)?)", credit or "")
    return float(m.group(1)) if m else 0.0


def adoption_file(statewide, prescriptive, members=None, skip=None):
    """Exhibit Adoption's per-credential view, for the credential panel: per canonical credential,
    what each articulating college articulated (its distinct credit recommendation lines and their
    units), the courses each could-adopt college already teaches, the exhibits in MAP, the CIP sector
    and the peer benchmark (the median college's units). Classified cards only: an unclassified card
    is a held title, which the Review queue carries."""
    by = {}
    for x in statewide.get("exhibits") or []:
        if x.get("is_classified") is False:
            continue
        ut = x.get("unified_title") or ""
        if not ut:
            continue
        rec = by.setdefault(ut, {"art": {}, "records": [], "cip": x.get("cip_sector") or ""})
        if not rec["cip"]:
            rec["cip"] = x.get("cip_sector") or ""
        recs = x.get("credit_recs") or []
        for college, idx in (x.get("adopter_rec_idx") or {}).items():
            lines = rec["art"].setdefault(clean_college(college), [])
            for i in idx:
                if 0 <= i < len(recs):
                    line = [(recs[i].get("course") or "").strip(), (recs[i].get("credit") or "").strip()]
                    if line not in lines:
                        lines.append(line)
        for college in x.get("adopter_names") or []:
            rec["art"].setdefault(clean_college(college), [])
        for r in x.get("exhibit_records") or []:
            row = [r.get("id") or "", (r.get("title") or "").strip(), r.get("units")]
            if row[0] and row[0] not in [k[0] for k in rec["records"]]:
                rec["records"].append(row)
    for ut, p in (prescriptive or {}).items():
        if ut in by or (p or {}).get("n_colleges"):
            by.setdefault(ut, {"art": {}, "records": [], "cip": ""})
    skip = not_applicable_identities() if skip is None else skip
    index = identity_course_index(members, skip) if members else None
    out = {}
    for ut in sorted(by):
        rec = by[ut]
        art = {c: lines for c, lines in sorted(rec["art"].items()) if c}
        units = {c: round(sum(rec_units(l[1]) for l in lines), 2) for c, lines in art.items() if lines}
        could = {c: rows for c, rows in sorted(teaching_colleges(prescriptive, ut).items()) if c not in art}
        # The articulated courses' own identities in Unified Courses (S857): the prescriptive layer reads
        # kb/coci_articulations.json, whose course ids for OSHA 30, S-190, EPA 608 and FAA A&P are one-college M-IDs
        # minted before their courses joined the shared identity (Palo Verde's FST 148 is FIRE M1020, 12 colleges).
        for ident in (articulated_identities(art, members, index, skip) if members else []):
            for c, rows in identity_colleges(members, ident).items():
                if c in art or not c:
                    continue
                have = could.setdefault(c, [])
                for code, _title, u in rows:
                    row = [code, "", u]
                    if row not in have:
                        have.append(row)
        could = dict(sorted(could.items()))
        entry = {"a": {c: [units.get(c, 0.0), lines] for c, lines in art.items()}}
        if could:
            entry["c"] = could
        if rec["records"]:
            entry["x"] = sorted(rec["records"])
        if rec["cip"]:
            entry["s"] = rec["cip"]
        vals = [u for u in units.values() if u]
        if vals:
            entry["p"] = round(statistics.median(vals), 2)
        out[ut] = entry
    names = sorted({c for e in out.values() for k in ("a", "c") for c in e.get(k, {})}, key=str.lower)
    at = {c: i for i, c in enumerate(names)}
    for e in out.values():
        for k in ("a", "c"):
            if k in e:
                e[k] = {str(at[c]): v for c, v in e[k].items()}
    return {
        "schema": SCHEMA,
        "_about": "The Exhibits tab's credential panel, \"Who could adopt it?\" (kb/_build_exhibits_review.py): "
                  "Exhibit Adoption's per-credential view. Per canonical credential: a = college index -> "
                  "[units, [[course, credit recommendation]]] for each college that articulated it; c = college "
                  "index -> [[course, \"\", units]] for each college that already teaches a course mapped to its "
                  "M-ID identity (statewide_prescriptive.js) or holds a course under the identity of a course an articulating "
                  "college names (unified_courses_members.js); never the TOP or C-ID program overlap; "
                  "x = [[exhibit id, MAP title, units]]; s = the "
                  "CIP sector; p = the median articulating college's units (the peer benchmark).",
        "written_at": iso_now(),
        "sources": {"statewide": statewide.get("generated_at")},
        "cip_sectors": statewide.get("cip_sectors") or {},
        "colleges": names,
        "credentials": out,
    }


def course_index(members):
    """(college, course code), both normalized -> {code, title, units, cn}: each local course in the members file, the
    one source the tab's Course details panel reads (unified_courses_members.js)."""
    names = [norm_college(clean_college(n)) for n in members.get("colleges") or []]
    out = {}
    for ident, rows in (members.get("members") or {}).items():
        for r in rows or []:
            c = r.get("c")
            if c is None or c >= len(names) or not r.get("n"):
                continue
            out.setdefault((names[c], _code_key(r["n"])), {"code": r["n"].strip(), "title": (r.get("t") or "").strip(),
                                                           "units": r.get("u"), "cn": r.get("cn") or "",
                                                           "ident": ident, "top": r.get("p") or ""})
    return out


# ── Same subject (Sam, 3:16 PM PT 2026-11-18, relayed by COBIx on #3358): the Related titles panel showed three
# titles for Las Positas's Emerald High School exhibit behind ECE 64, and the widely used ECE titles were a tab away.
# Each card names the subject of its main local course (the one with the most units, the first on a tie), and
# kb/exhibits_review_subjects.json lists every C-ID, CCN and M-ID title in that subject with how many colleges hold
# it, from the identities map. The subject is the course identity's own SUBJ4 and the discipline its identities
# carry: the identities whose SUBJ4 is one of that discipline's, and those whose discipline was set by a signal other
# than TOP. A TOP-inferred discipline never votes (Rule 7, TOP is a last-in-line signal). Only when the identity's
# SUBJ4 has no identity in Unified Courses does the course's TOP code stand in, as a search aid, under the key
# "TOP nnnn". The tab ranks the list against the card; the file ranks nothing and applies nothing.
TOP_DSRC = {"top_code", "top_division"}
SUBJECT_ROW_CAP = 600   # titles kept per subject; the file says how many in all
# Every other discipline, so a reviewer can look in another subject (Sam, 2026-11-22: "looking at this course under
# business, but I suspect it should be under CIS. Need to be able to change the Subject in the Course Sidebar so I can
# see if there is a common Introduction to Computers course to use"). Each holds its most widely taught titles.
OTHER_SUBJECT_CAP = 250


def _prefix(ident):
    return (ident or "").split(" ", 1)[0].upper()


def subject_index(data, members):
    """The identities map read once: SUBJ4 -> rows, SUBJ4 -> its discipline (the modal discipline of its identities,
    TOP-inferred ones held out), and identity -> how many colleges hold it."""
    by_prefix, votes = {}, {}
    for r in (data or {}).get("rows") or []:
        p = _prefix(r.get("id"))
        if not p or not r.get("title"):
            continue
        by_prefix.setdefault(p, []).append(r)
        if r.get("disc") and r.get("dsrc") not in TOP_DSRC:
            votes.setdefault(p, {}).setdefault(r["disc"], 0)
            votes[p][r["disc"]] += 1
    disc = {p: sorted(v.items(), key=lambda kv: (-kv[1], kv[0]))[0][0] for p, v in votes.items()}
    colleges = {i: len({m.get("c") for m in rows or [] if m.get("c") is not None})
                for i, rows in ((members or {}).get("members") or {}).items()}
    return {"by_prefix": by_prefix, "disc": disc, "colleges": colleges}


def subject_key(course, sidx):
    """The subject a local course sits in: its identity's SUBJ4 when Unified Courses holds that SUBJ4, else its TOP
    code's four digits (a search aid), else ""."""
    p = _prefix((course or {}).get("ident"))
    if p and p in sidx["by_prefix"]:
        return p
    top = re.sub(r"[^0-9]", "", (course or {}).get("top") or "")[:4]
    return "TOP " + top if len(top) == 4 else ""


def _units(r):
    lo, hi = r.get("umin"), r.get("umax")
    if lo is None and hi is None:
        lo = hi = r.get("units")
    return lo, hi


def subject_rows(key, sidx, cap=SUBJECT_ROW_CAP):
    """{disc, rows: [[id, title, colleges, units low, units high, system]], total} for one subject key, the most
    colleges first."""
    if key.startswith("TOP "):
        four = key[4:]
        rows = [r for rs in sidx["by_prefix"].values() for r in rs
                if re.sub(r"[^0-9]", "", str(r.get("top") or ""))[:4] == four]
        disc = ""
    else:
        disc = sidx["disc"].get(key, "")
        prefixes = {p for p, d in sidx["disc"].items() if disc and d == disc} | {key}
        rows = [r for p in sorted(prefixes) for r in sidx["by_prefix"].get(p, [])]
        if disc:
            rows += [r for p, rs in sidx["by_prefix"].items() if p not in prefixes for r in rs
                     if r.get("disc") == disc and r.get("dsrc") not in TOP_DSRC]
    seen, out = set(), []
    for r in rows:
        if r["id"] in seen:
            continue
        seen.add(r["id"])
        lo, hi = _units(r)
        out.append([r["id"], r["title"].strip(), sidx["colleges"].get(r["id"], 0), lo, hi, r.get("id_system") or "M-ID"])
    out.sort(key=lambda x: (-x[2], x[1].lower(), x[0]))
    return {"disc": disc, "total": len(out), "rows": out[:cap]}


def main_course(courses):
    """The index of the local course a card's subject comes from: the most units, the first on a tie."""
    best = -1
    for i, c in enumerate(courses or []):
        if best < 0 or (c[3] or 0) > (courses[best][3] or 0):
            best = i
    return best


def _code_key(code):
    return re.sub(r"[^A-Z0-9]", "", (code or "").upper())


LOCAL_COURSES_CAP = 4
DESC_CAP = 360   # characters of a course's COCI description a card carries; the full text is in the COCI Lookup


def coci_descriptions(root):
    """(code, control number) -> the course's COCI description, read from the COCI Lookup's shards (coci_lookup_desc_<letter>.js,
    keyed by the code's first letter as exhibits.js reads them), each shard once and only when asked."""
    shards = {}

    def get(code, cn):
        if not cn:
            return ""
        key = code[:1].upper() if code[:1].isalpha() else "0"
        if key not in shards:
            path = os.path.join(root, "coci_lookup_desc_%s.js" % key)
            shards[key] = {}
            if os.path.exists(path):
                with open(path, encoding="utf-8") as f:
                    src = f.read()
                at = src.find("] = {")
                if at >= 0:
                    shards[key] = json.loads(src[at + 4:src.rindex("}") + 1])
        d = " ".join((shards[key].get(cn) or "").split())
        return d if len(d) <= DESC_CAP else d[:DESC_CAP].rsplit(" ", 1)[0] + "…"
    return get


def local_courses(ex, cindex, desc=None):
    """The local courses behind a card's exhibits, [college, code, title, units, control number, credit line], from its
    credit recommendations at the colleges that articulate it. Sam, 4:57 AM PT 2026-11-13 (#3223): "the local course
    title has been the most helpful thing for me to see in many of these decisions", so the card's side panel lists
    them above Words in common, with no 26 MB read on a click. The seventh field is the course's COCI description, cut at
    DESC_CAP; the tab marks it a lead for a noncredit course (#3219: COCI descriptions are unreliable there)."""
    out, seen = [], set()
    for code, credit in ex.get("recs") or []:
        if not code:
            continue
        for college in ex.get("art") or []:
            got = cindex.get((norm_college(college), _code_key(code)))
            if not got or (college, got["code"]) in seen:
                continue
            seen.add((college, got["code"]))
            out.append([college, got["code"], got["title"], got["units"], got["cn"], credit])
    out = out[:LOCAL_COURSES_CAP]
    for row in out:
        row.append(desc(row[1], row[4]) if desc else "")
    return out


# A course code left in a proposal, "(CNT 7285)": the Wording check's reason (#3223).
CODE_IN_PARENS = re.compile(r"\s*\(([A-Z]{2,6}[\s-]*\d{1,4}[A-Z]{0,2})\)\s*$")
STOP = {"the", "and", "of", "for", "in", "a", "an", "to", "inc", "institute", "association", "national", "american",
        "council", "society", "board", "california", "state", "department", "international", "certification"}


def _brand_words(issuer):
    return {w for w in re.findall(r"[a-z0-9]+", (issuer or "").lower()) if len(w) >= 3 and w not in STOP}


def _fold(w):
    """"technicians" reads "technician": a plural never decides the issuer test."""
    return w[:-1] if len(w) > 3 and w.endswith("s") and not w.endswith("ss") else w


ISSUER_TAGS = "kb/reference/issuer_tags.json"
# Words that join an issuer's name and never count toward it.
JOINERS = {"of", "the", "and", "for", "in", "a", "an", "to", "on", "at", "inc", "llc"}
_TAGS_CACHE = {}


def issuer_tags(root=None):
    """issuer -> {"tags": [...], "acronyms": [...]}, from kb/reference/issuer_tags.json (the S648 conductor: the issuer
    list is finite, so its tags are data). `tags` are phrases matched in any case, a trailing "#" asking for a level token
    after the phrase; `acronyms` are the issuer's short tags, matched only as written. An unreadable file gives none, so
    every title falls back to the words of its issuer's name."""
    path = os.path.join(root or os.path.dirname(HERE), ISSUER_TAGS)
    if path not in _TAGS_CACHE:
        try:
            with open(path, encoding="utf-8") as f:
                doc = json.load(f) or {}
        except (OSError, ValueError):
            doc = {}
        tags, acr = doc.get("tags") or {}, doc.get("acronyms") or {}
        _TAGS_CACHE[path] = {k: {"tags": list(tags.get(k) or []), "acronyms": list(acr.get(k) or [])}
                             for k in set(tags) | set(acr)}
    return _TAGS_CACHE[path]


def _entry(tags, issuer):
    """(phrase tags, acronyms) for an issuer; a bare list (a test's fixture) is phrase tags only."""
    got = (tags or {}).get(issuer) or []
    if isinstance(got, dict):
        return list(got.get("tags") or []), list(got.get("acronyms") or [])
    return list(got), []


def _tokens(text):
    return re.findall(r"[a-z0-9]+", (text or "").lower())


LEVEL = re.compile(r"^\d+[a-z]?$")


def _has_phrase(said, tag):
    """True when the phrase stands in `said` (tokens, lower case) as whole tokens; a trailing "#" asks for a level token
    after it ("Fire Prevention #": "Fire Prevention 1A", never "Fire Prevention Technology")."""
    level = tag.rstrip().endswith("#")
    tt = _tokens(tag.rstrip().rstrip("#"))
    if not tt:
        return False
    for i in range(len(said) - len(tt) + 1):
        if said[i:i + len(tt)] == tt and (not level or (i + len(tt) < len(said) and LEVEL.match(said[i + len(tt)]))):
            return True
    return False


def _has_acronym(text, acronym):
    """True when the acronym stands in `text` as written, as whole tokens ("POST" never matches "Post Production")."""
    want = re.findall(r"[A-Za-z0-9]+", acronym or "")
    have = re.findall(r"[A-Za-z0-9]+", text or "")
    return bool(want) and any(have[i:i + len(want)] == want for i in range(len(have) - len(want) + 1))


def issuer_named(title, issuer, tags=None):
    """True when `title` carries its issuer, by one rule (the S648 conductor on #3241): one of the issuer's phrase tags
    (issuer_tags; "Disney", "LEED", "Fire Inspector") stands in the title in any case, or one of its acronyms ("ASE",
    "NREMT", "POST") as written; or the title holds every word of an issuer's name of one or two words ("CompTIA", "Pro
    Board"); or more than half the words of a longer name ("Emergency Medical Technician", three of the five words of the
    National Registry of Emergency Medical Technicians). The name is the issuer outside its parentheses, joining words
    (JOINERS) aside, a plural folded. So "Fire Inspector 1" is not the National Fire Protection Association's on "fire",
    "Shielded Metal Arc Welding" not the American Welding Society's on "welding", nor "Dental Assisting" the Dental
    Assisting Board's on two of four words. COBIx on #3233 (6856966574): one shared word "would let its generic titles
    match on phrase alone". A title several issuers carry is settled in named_credential."""
    said = _tokens(title)
    if not said or not issuer:
        return False
    phrases, acronyms = _entry(issuer_tags() if tags is None else tags, issuer)
    if any(_has_phrase(said, t) for t in phrases) or any(_has_acronym(title, a) for a in acronyms):
        return True
    name = [_fold(w) for w in _tokens(re.sub(r"\([^)]*\)", " ", issuer)) if w not in JOINERS]
    if not name:
        return False
    have = {_fold(w) for w in said}
    shared = sum(1 for w in set(name) if w in have)
    if len(set(name)) <= 2:
        return shared == len(set(name))
    return 2 * shared > len(set(name))


_NUMERALS = {"i": "1", "ii": "2", "iii": "3", "iv": "4", "v": "5"}


def title_key(title):
    """A reference title folded for comparing across issuers: case, spacing and the numerals I to V ("Fire Inspector I" is
    "fire inspector 1"); "+" stays ("CompTIA A+" is not "CompTIA A")."""
    return " ".join(_NUMERALS.get(w, w) for w in re.findall(r"[a-z0-9+]+", (title or "").lower()))


def issuer_key(issuer, aliases=None):
    """One key per issuer, however it is spelled: an alias the tag file names ("PayrollOrg" is the American Payroll
    Association), else the name without its parenthetical, case and spacing folded ("National Registry of Emergency
    Medical Technicians" and its "(NREMT)" spelling are one)."""
    a = (issuer or "").strip()
    a = (aliases or {}).get(a, a)
    return " ".join(re.sub(r"\([^)]*\)", " ", a).lower().split())


def credential_issuers(tags=None, catalog_issuers=None):
    """issuer_key -> True for the issuers that count as a credential's issuer when a title is shared: one with tags or
    acronyms in kb/reference/issuer_tags.json, or one the credential watch's catalog lists (an industry issuer). A high
    school, an ROP or an adult school that carries a title is a trainer's twin, never a second issuer (COBIx on #3241,
    6860799161)."""
    tags = issuer_tags() if tags is None else tags
    aliases = issuer_aliases()
    out = {}
    for k in tags:
        phrases, acronyms = _entry(tags, k)
        if phrases or acronyms:
            out[issuer_key(k, aliases)] = True
    for k in catalog_issuers or ():
        out[issuer_key(k, aliases)] = True
    return out


def issuer_aliases(root=None):
    """alias -> the issuer's one spelling, from kb/reference/issuer_tags.json `aliases`."""
    path = os.path.join(root or os.path.dirname(HERE), ISSUER_TAGS)
    try:
        with open(path, encoding="utf-8") as f:
            return (json.load(f) or {}).get("aliases") or {}
    except (OSError, ValueError):
        return {}


def shared_titles(creds=None, index=None, counts=None):
    """title_key -> the issuers (one key each, issuer_key) other than the colleges themselves that carry it, from every
    record of kb/credentials.json and the index's issuer for each title. A college-issued twin is no second issuer; with
    `counts` (credential_issuers), neither is a school or trainer outside it, and two spellings of one issuer are one."""
    aliases = issuer_aliases()
    out = {}

    def add(t, a):
        a = (a or "").strip()
        if not a or a == title_in_use.LOCAL_ISSUER:
            return
        k = issuer_key(a, aliases)
        if counts is not None and k not in counts:
            return
        out.setdefault(title_key(t), set()).add(k)
    for t, recs in (creds or {}).items():
        for r in recs if isinstance(recs, list) else []:
            if isinstance(r, dict):
                add(t, r.get("issuing_agency"))
    for o in index or []:
        add(o["t"], o.get("issuer"))
    return out


# An acronym followed by a number is a standard's reference ("NFPA 1041", "ISO 9001"), not the issuer's credential.
_STANDARD_NUMBER = re.compile(r"^\d{3,5}$")


def _own_acronym(text, acronym, title=""):
    """True when the acronym stands in `text` as written and as the issuer's mark: not followed by a standard's number,
    unless the reference title itself carries that reference ("Swiftwater & Flood Rescue Operations (NFPA 1670)")."""
    want = re.findall(r"[A-Za-z0-9]+", acronym or "")
    have = re.findall(r"[A-Za-z0-9]+", text or "")
    own = re.findall(r"[A-Za-z0-9]+", title or "")
    n = len(want)
    for i in range(len(have) - n + 1):
        if have[i:i + n] != want:
            continue
        nxt = have[i + n] if i + n < len(have) else ""
        if _STANDARD_NUMBER.match(nxt) and not any(own[j:j + n + 1] == want + [nxt] for j in range(len(own) - n)):
            continue
        return True
    return False


def named_credential(texts, index, tags=None, shared=None, own=None):
    """The reference title of an industry issuer that a course title or a credit recommendation names as a phrase, the
    longest when several do, else None. The title must be two words or more and carry its issuer (issuer_named): its
    tag, its acronym, or its name, "CompTIA Cloud+", issuer CompTIA. A title that more than one issuer carries
    (shared_titles; "Fire Inspector 1" is SFT's, NFPA's, ICC's and Cal-JAC's) names none of them unless the text itself
    carries that issuer's acronym ("SFT Fire Instructor 1"): the S648 conductor, on COBIx's finding of 17:42Z
    2026-11-13 (#3241), "a bare title several issuers share goes to a person". Two hits of one length name none, and a
    person confirms every card. Sam, 2026-11-13 (#3223), on CNT 7285 "Cloud Infrastructure: CompTIA Cloud+
    Certification": "for those appearing to be for industry certs, the proposed title should attempt to be the official
    cert title"."""
    blob = " ".join(t for t in texts if t)
    if not blob:
        return None
    # The acronym that settles a shared title counts only in the course's own title (`own`), never in a credit line
    # that cites a standard (COBIx on #3241, 6860780079).
    mine = " ".join(t for t in (texts if own is None else own) if t)
    tags = issuer_tags() if tags is None else tags
    shared = shared_titles(None, index) if shared is None else shared
    hits = []
    for o in index:
        t, iss = o["t"], o.get("issuer") or ""
        if not iss or iss == title_in_use.LOCAL_ISSUER or len(t) < 6 or len(t.split()) < 2:
            continue
        if not issuer_named(t, iss, tags):
            continue
        if not re.search(r"(?<![A-Za-z0-9])" + re.escape(t) + r"(?![A-Za-z0-9+])", blob, re.I):
            continue
        if len(shared.get(title_key(t)) or ()) > 1 and not any(_own_acronym(mine, a, t) for a in _entry(tags, iss)[1]):
            continue   # several issuers carry this title and the course's own title names none of them: a person picks
        hits.append(o)
    if not hits:
        return None
    hits.sort(key=lambda o: -len(o["t"]))
    if len(hits) > 1 and len(hits[1]["t"]) == len(hits[0]["t"]):
        return None   # two titles of one length: no lead, so a person picks
    return hits[0]


def leftover_code_proposal(prop, ex, courses, index, raw, wording=False, tags=None, shared=None):
    """A proposal that still carries a course code ("Computer Networking Technology (CNT 7285)", the department and the
    leftover code) takes, in order: for an industry-certification exhibit, the credential its course title or credit
    line names (named_credential); for credit by exam or noncredit, the local course title; else it stands. A college's
    exam never takes the certification's title or issuer (Sam's ruling A, 2026-11-11), and an industry certification
    never takes a course title (his ruling of 2026-11-12). Sam, 4:57 AM
    PT 2026-11-13 (#3223): the local course title "should be taken into account when suggesting proposed titles for
    exhibits that appear to be for cx or noncredit". Returns the new proposal or None."""
    m = CODE_IN_PARENS.search(prop.get("title") or "")
    codes = {_code_key(c[1]) for c in courses} | {_code_key(r[0]) for r in ex.get("recs") or [] if r[0]}
    # The code is the course's own, or the procedures run held the card for a code left in (a noncredit "ESL 220A"
    # whose credit recommendation names its mirrored credit course, ESL 120A).
    if not m or (_code_key(m.group(1)) not in codes and not wording):
        return None
    titles = [c[2] for c in courses if c[2]]
    # The CPL path decides both branches: an exhibit on the `ic` path (a mix that includes it too, and MAP's CPL type
    # where no id names a path) may take the credential its course names and never a course title; any other takes
    # the course title and never the credential (COBIx's review of #3233).
    paths = {exhibit_paths.path_of(i) for i in ex.get("ids") or []} - {""}
    industry = "ic" in paths or (not paths and "Industry Certification" in (ex.get("types") or []))
    hit = named_credential(titles + [r[1] for r in ex.get("recs") or []], index, tags, shared, own=titles) if industry else None
    alts = [prop["title"]] + [a for a in prop.get("alternates") or [] if a != prop["title"]]
    if hit:
        return dict(prop, title=hit["t"], issuer=hit["issuer"], source=SRC_OFFICIAL, alternates=alts,
                    **{"from": "the credential its course names (%s)" % titles[0] if titles else "its credit recommendation"})
    # Sam's ruling of 2026-11-12 keeps a course title off an industry-certification exhibit, whatever its units say.
    noncredit = bool(courses) and all(not c[3] for c in courses)
    if titles and not industry and (is_credit_by_exam(ex) or noncredit or re.match(r"^\s*Noncredit\b", raw or "", re.I)):
        own = titles[0]
        if CODE_IN_PARENS.search(own) or own == prop["title"]:
            return None
        return dict(prop, title=own, source=SRC_COURSE, alternates=alts,
                    **{"from": "the local course title (%s %s)" % (courses[0][0], courses[0][1])})
    return None


def identity_colleges(members, ident):
    """college name -> [[code, title, units]] for the courses an identity holds at each college."""
    names = members.get("colleges") or []
    out = {}
    for r in (members.get("members") or {}).get(ident) or []:
        c = r.get("c")
        if c is None or c >= len(names):
            continue
        row = [(r.get("n") or "").strip(), (r.get("t") or "").strip(), r.get("u")]
        lst = out.setdefault(clean_college(names[c]), [])
        if row not in lst:
            lst.append(row)
    return out


def under_index(unified_titles):
    """canonical title -> the local titles under it."""
    idx = {}
    for raw, rec in (unified_titles or {}).items():
        t = (rec or {}).get("unified_title") if isinstance(rec, dict) else None
        if t:
            idx.setdefault(t, []).append(raw)
    for v in idx.values():
        v.sort(key=str.lower)
    return idx


def name_list(creds, field):
    """Every distinct name the reference's credential records give in `field`, sorted."""
    out = set()
    for recs in creds.values():
        for r in recs if isinstance(recs, list) else []:
            v = " ".join(str((r or {}).get(field) or "").split()) if isinstance(r, dict) else ""
            if v:
                out.add(v)
    return sorted(out, key=str.lower)


LIVE_URL = "https://hvuwhnbuahrtptokpqfh.supabase.co"
LIVE_PAGE = 1000
UNCLASS_PREFIX = "_UNCLASSIFIED::"


def anon_key():
    """The public anon key the Exhibits tab itself reads with (cpl_session.js, the one the page ships), or
    SUPABASE_ANON_KEY. Public by design: anon may select course_id, field, value and reviewed_at on kb_curation
    (kb/migrations/2026-11-09_kb_curation_hide_reviewer_email.sql) under the read policy kb_curation_read."""
    key = os.environ.get("SUPABASE_ANON_KEY")
    if key:
        return key
    with open(os.path.join(os.path.dirname(HERE), "cpl_session.js"), encoding="utf-8") as f:
        return anon_key_in(f.read())


def anon_key_in(text):
    """The anon key a script declares (`var|let|const SUPABASE_ANON = "..."`, any quote style), or ValueError."""
    m = re.search(r"""\b(?:var|let|const)\s+SUPABASE_ANON\s*=\s*(["'`])([^"'`\s]+)\1""", text)
    if not m:
        raise ValueError("no anon key in cpl_session.js")
    return m.group(2)


def live_rows(key):
    """Every non-clear `_UNCLASSIFIED::` unified_title_assignment row, read as the tab reads them: the anon key,
    Range-paged (Rule 10 b), and checked complete against the first page's exact count."""
    import urllib.request
    url = (LIVE_URL + "/rest/v1/kb_curation?select=course_id,field,value"
           "&course_id=like." + UNCLASS_PREFIX + "%25&field=eq.unified_title_assignment&order=course_id.asc")
    rows, start, total = [], 0, None
    while True:
        headers = {"apikey": key, "Authorization": "Bearer " + key, "Accept": "application/json",
                   "Range-Unit": "items", "Range": "%d-%d" % (start, start + LIVE_PAGE - 1)}
        if start == 0:
            headers["Prefer"] = "count=exact"
        with urllib.request.urlopen(urllib.request.Request(url, headers=headers), timeout=30) as r:
            page = json.load(r) or []
            if start == 0:
                span = (r.headers.get("Content-Range") or "").rsplit("/", 1)[-1]
                total = int(span) if span.isdigit() else None
        rows.extend(page)
        if len(page) < LIVE_PAGE:
            break
        start += LIVE_PAGE
    if total is None:
        raise ValueError("no row count in Content-Range")
    if len(rows) < total:
        raise ValueError("short read")
    return rows


def live_assignments(wanted=True):
    """(assignments, read_at) read fresh from kb_curation when `wanted` (the runs pass --live), else (None, None).
    The tab's rule: a raw title is decided when its unified_title_assignment is non-empty; a clear deletes the
    row. This builder writes no row. A failed or short read falls back to the committed overlay, said aloud (the
    error's type and code only)."""
    if not wanted:
        return None, None
    try:
        at = iso_now()
        out = {}
        for row in live_rows(anon_key()):
            cid, v = row.get("course_id") or "", (row.get("value") or "").strip()
            if cid.startswith(UNCLASS_PREFIX) and row.get("field") == "unified_title_assignment" and v:
                out[cid[len(UNCLASS_PREFIX):]] = {"unified_title": v}
        return out, at
    except Exception as e:  # noqa: BLE001 - any failed read means the overlay, never a stop
        why = type(e).__name__ + (" %s" % e.code if getattr(e, "code", None) else "")
        if isinstance(e, ValueError):
            why += ": " + str(e)
        print("::warning title=Exhibits review read the overlay::the live assignment read failed (%s); "
              "the Review file is built from kb/unclassified_assignments.json" % why)
        return None, None


def assignments_read(data):
    """The `sources.assignments` stamp a Review file carries: {"read": "live"|"overlay", "at": the read or the
    overlay's last change, "decided": the held raw titles this build left out because a title is saved for them}."""
    return ((data or {}).get("sources") or {}).get("assignments") or {}


def stale_assignments(prior, data):
    """Why `data` must not replace `prior`, or "". Content, not times: an overlay build is refused only when a raw
    title the committed file left out as decided would come back as a card, which is the stale-overlay failure
    itself (the sync leaves `_synced_at` alone when nothing changed, so a time says nothing). A live build reads
    the decisions themselves, a clear included, and is never refused."""
    now, before = assignments_read(data), assignments_read(prior)
    if now.get("read") == "live":
        return ""
    back = sorted(set(before.get("decided") or []) & {h.get("raw") for h in (data or {}).get("held") or []})
    if not back:
        return ""
    return ("%d title%s the committed Review file left out as decided would come back as cards (%s), because this "
            "build's overlay does not hold their saved titles. Ship the code only and let the nightly or daily run "
            "rebuild it, or build with --live."
            % (len(back), "" if len(back) == 1 else "s", "; ".join(back[:3]) + ("; and more" if len(back) > 3 else "")))


def build(root, live=None):
    """`live` is live_assignments()'s pair; with no live set the committed overlay decides."""
    report = load_json(root, "kb/cer_procedures_out/latest.json", {}) or {}
    sugg = load_json(root, "kb/unclassified_suggestions.json", {}) or {}
    aligned_all = sugg.get("aligned") or {}
    statewide = load_js(os.path.join(root, "statewide_data.js"))
    verified = load_json(root, "kb/reference/map_cpl_opportunities_verified.json", {}) or {}
    members = load_js(os.path.join(root, "unified_courses_members.js"))
    pres_path = os.path.join(root, "statewide_prescriptive.js")
    prescriptive = load_js(pres_path) if os.path.exists(pres_path) else {}
    under = under_index(load_json(root, "kb/unified_titles.json", {}))
    creds = load_json(root, "kb/credentials.json", {}) or {}
    site_lists = {t: e["training_sites"] for t, e in
                  ((load_json(root, "kb/credential_review_overlay.json", {}) or {}).get("overrides") or {}).items()
                  if isinstance(e, dict) and e.get("training_sites") is not None}
    audit = load_json(root, "kb/exhibit_audit/latest.json", {}) or {}
    overlay = load_json(root, "kb/unclassified_assignments.json", {}) or {}
    live_set, live_at = live or (None, None)
    if live_set is not None:
        saved, read = live_set, {"read": "live", "at": live_at}
    else:
        saved, read = overlay.get("assignments") or {}, {"read": "overlay", "at": overlay.get("_synced_at") or ""}
    cards = audit.get("title_cards") or []
    still = {c.get("raw_title") for c in cards
             if not c.get("unified_title") and "unclassified_in_map" in (c.get("tags") or [])}

    # A conflict is never in the queue (the reference already holds the raw) and its saved assignment is
    # the point, so only the other steps drop a title that was folded or saved since the run.
    needs = [n for n in report.get("needs_you") or []
             if n.get("fold_report") or not cards
             or (n.get("raw_title") in still and n.get("raw_title") not in saved)]
    dropped = len(report.get("needs_you") or []) - len(needs)
    # The titles left out because a title is saved for them: the guard's content (stale_assignments).
    read["decided"] = sorted({n.get("raw_title") for n in report.get("needs_you") or []
                              if not n.get("fold_report") and cards and n.get("raw_title") in still
                              and n.get("raw_title") in saved})
    by_raw = exhibits_by_raw(statewide, [n.get("raw_title") for n in needs])
    adoption = adoption_file(statewide, prescriptive, members, not_applicable_identities(root))
    # The titles in use (Sam, 2026-11-12): the reference's titles with their issuer, local titles and colleges, the
    # same counts kb/_build_exhibits_related.py writes for the Related titles panel, and the statewide list.
    unified = load_json(root, "kb/unified_titles.json", {}) or {}
    index = title_in_use.index_from_reference(creds, unified, adoption["credentials"], credential_aliases.load(root))
    in_reference = {o["t"] for o in index}
    statewide_titles = title_in_use.statewide_from_js(os.path.join(root, STATEWIDE_RECS))
    catalog = load_json(root, CATALOG, {})
    names_on_file, urls_on_file = official_names(catalog), official_urls(catalog)
    tags_on_file = issuer_tags(root)
    shared_on_file = shared_titles(creds, index, credential_issuers(tags_on_file, [c.get("issuer") for c in
                                                                                  catalog.get("credentials") or []]))
    cindex, descs = course_index(members), coci_descriptions(root)
    data_path = os.path.join(root, "unified_courses_data.js")
    sidx = subject_index(load_js(data_path) if os.path.exists(data_path) else {}, members)
    items, courses, subjects = [], {}, {}
    for n in needs:
        raw = n.get("raw_title") or ""
        if not raw:
            continue
        step = step_of(n)
        ex = by_raw.get(raw) or {"ids": [], "art": [], "types": [], "recs": []}
        aligned = aligned_all.get(raw) if step != CONFLICT else None
        first = n.get("proposal") or (n.get("proposals") or [{}])[0] or {}
        course_ok, course_why = course_title_fits(ex, first.get("issuer", "")) if aligned else (True, "")
        prop = proposal_of(n, aligned, course_ok, in_reference)
        mine = local_courses(ex, cindex, descs)
        if step != CONFLICT:
            got = leftover_code_proposal(prop, ex, mine, index, raw, wording=step == WORDING, tags=tags_on_file,
                                         shared=shared_on_file)
            if got:
                prop = got
            # A CompTIA exam series is a search alias, never part of the title (cert_naming.series_aside): the card
            # carries it as `series_aliases`, and the proposal keeps its source. A local course title goes out as the
            # course has it: no course carries the stripped form.
            course = prop.get("source") == SRC_COURSE
            bare, series = (prop["title"], []) if course else cert_naming.series_aside(prop["title"], prop.get("issuer", ""))
            if series:
                prop = dict(prop, title=bare, series_aliases=series,
                            alternates=[a for a in prop.get("alternates") or [] if a != bare and not cert_naming.SERIES.search(a)])
            # A proposal based on a certification goes out in the format (kb/cert_naming.py, Sam's ruling of
            # 2026-11-11); the form the rule or the classifier wrote stays beside it as an alternate. A
            # conflict's proposal is a title a person already approved, which only the rename batch moves.
            formed = cert_naming.canonical(prop["title"], prop.get("issuer", ""), series=not course)
            if formed != prop["title"]:
                prop = dict(prop, alternates=[prop["title"]] + [a for a in prop.get("alternates") or [] if a != formed],
                            title=formed, source=SRC_OFFICIAL)
            prop = settle(prop, raw, ex, index, statewide_titles, names_on_file, in_reference,
                          set_aside=aligned["title"] if aligned and not course_ok else "")
        typed = [clean_college(c) for c in n.get("colleges") or []]
        art = ex["art"] or typed
        art_keys = {norm_college(c) for c in art}
        title = prop["title"]
        basis, same, could, key = "", False, [], ""
        if aligned:
            basis = basis_of(aligned)
            if aligned["id"] not in courses:
                courses[aligned["id"]] = identity_colleges(members, aligned["id"])
            could = sorted((c for c in courses[aligned["id"]] if norm_college(c) not in art_keys),
                           key=str.lower)
            same = bool(could)
            key = aligned["id"] if same else ""
        if not could and title:
            # No same-identity course outside the articulating colleges: the colleges that already
            # teach a course mapped to the proposed credential (Exhibit Adoption's could-adopt), else none.
            teach_key = TEACHES + title
            if teach_key not in courses:
                courses[teach_key] = teaching_colleges(prescriptive, title)
            could = sorted((c for c in courses[teach_key] if norm_college(c) not in art_keys), key=str.lower)
            key = teach_key if could else ""
            if not courses[teach_key]:
                del courses[teach_key]
        rec = {
            "raw": raw,
            "step": step,
            "why": n.get("why") or "",
            "colleges": typed,
            "title": title,
            "issuer": prop["issuer"],
            "from": prop["from"],
            "proposal_source": prop.get("source", SRC_CLASSIFIER),
            "ids": ex["ids"],
            "art": art,
            "could": could,
            "basis": basis,
            "same": same,
        }
        if key:
            rec["courses_key"] = key
        # The credit recommendations the card's exhibits carry, [course, credit] (Sam, 2026-11-22: "need to clearly see
        # what college course this is articulated with (the credit recommendation)... if there is no cr on the exhibit
        # that should be flagged clearly and would not be a valid exhibit and would need map team follow up"). An empty
        # list is the flag; the tab says it in words.
        rec["credit_recs"] = (ex.get("recs") or [])[:12]
        if mine:
            rec["local_courses"] = mine
            at_main = main_course(mine)
            skey = subject_key(cindex.get((norm_college(mine[at_main][0]), _code_key(mine[at_main][1]))), sidx)
            # Keyed by the discipline's name, so two SUBJ4s of one discipline (CDEV, ECE) share one list.
            name = sidx["disc"].get(skey) or skey
            if skey and name not in subjects:
                subjects[name] = subject_rows(skey, sidx)
            if skey and subjects[name]["rows"]:
                rec["subject"] = name
                rec["subject_course"] = at_main
        conf = (n.get("proposal") or {}).get("confidence")
        if isinstance(conf, (int, float)):
            rec["confidence"] = conf
        if prop.get("saved"):
            rec["saved"] = prop["saved"]
        if prop.get("alternates"):
            rec["alternates"] = prop["alternates"]
        if prop.get("in_use"):
            rec["in_use"] = prop["in_use"]
        if prop.get("needs_official_name"):
            rec["needs_official_name"] = True
        if prop.get("series_aliases"):
            rec["series_aliases"] = prop["series_aliases"]
        got_source = record_name_source(prop, urls_on_file, in_reference)
        if got_source:
            rec["name_source"] = got_source
        if aligned and not course_ok and prop.get("source") != SRC_COURSE:
            # The course's title, set aside, and why (Sam's ruling of 2026-11-12): the card's course line still names it.
            rec["course_title_set_aside"] = {"title": aligned["title"], "basis": basis_of(aligned), "why": course_why}
        if aligned:
            rec["aligned_id"] = aligned["id"]
            rec["course"] = aligned.get("code", "")
            rec["course_college"] = aligned.get("college", "")
            if aligned.get("ambiguous"):
                rec["ambiguous"] = aligned["ambiguous"]
        others = [r for r in under.get(title, []) if r != raw]
        if others:
            rec["under"] = others[:UNDER_CAP]
            rec["under_count"] = len(others)
        cred = creds.get(title)
        if cred:
            rec["exists"] = True
            if title in site_lists:
                sites = [s["site"] + (" (" + s["college"] + ")" if s.get("college") else "") for s in site_lists[title]]
            else:
                sites = sorted({(c or {}).get("training_agency") or "" for c in cred} - {""})
            if sites:
                rec["trainers"] = sites
        items.append(rec)

    # Without students (a reviewer-only read), the most widely articulated title leads.
    items.sort(key=lambda r: (-len(r["art"]), r["raw"].lower()))
    # A college is named once, in `colleges`; the records carry its index (468 titles each listing
    # up to a hundred could-adopt colleges were 1.9 MB as names).
    names = sorted({c for r in items for c in r["art"] + r["could"] + r["colleges"]}
                   | {lc[0] for r in items for lc in r.get("local_courses") or []}
                   | {c for by in courses.values() for c in by}, key=str.lower)
    at = {c: i for i, c in enumerate(names)}
    for r in items:
        for k in ("art", "could", "colleges"):
            r[k] = [at[c] for c in r[k]]
        for lc in r.get("local_courses") or []:
            lc[0] = at[lc[0]]
    # The courses behind a could-adopt chip open on a click, so they sit in their own file the
    # tab loads then (unified_courses_members.js's pattern): identity -> college index -> rows.
    course_file = {"schema": SCHEMA, "colleges": names,
                   "courses": {i: {str(at[c]): rows for c, rows in sorted(by.items())}
                               for i, by in sorted(courses.items())}}
    # Every discipline the identities map names, beside the cards' own subjects, at OTHER_SUBJECT_CAP titles each.
    for p, dname in sorted(sidx["disc"].items()):
        if dname and dname not in subjects:
            subjects[dname] = subject_rows(p, sidx, OTHER_SUBJECT_CAP)
    subject_file = {"schema": SCHEMA,
                    "_about": "The Same subject list beside each Review card (kb/_build_exhibits_review.py): every C-ID, "
                              "CCN and M-ID title in the subject of the card's main local course, as [id, title, colleges, "
                              "units low, units high, system], the most colleges first, keyed by the discipline's name (or the SUBJ4, or "
                              "\"TOP nnnn\" when only the course's TOP code places it). A card names its key in `subject` and "
                              "the course it came from in `subject_course`. Every other discipline the identities map names is listed "
                              "too, at its 250 most widely taught titles, so a reviewer can look in another subject.",
                    "subjects": {k: v for k, v in sorted(subjects.items()) if v["rows"]}}
    review = credential_aliases.review_list(root)
    titled = sum(1 for c in cards if c.get("unified_title"))
    waiting = sum(1 for c in cards if not c.get("unified_title")
                  and "unclassified_in_map" in (c.get("tags") or []))
    counts = {s: sum(1 for r in items if r["step"] == s) for s in STEPS}
    return {
        "schema": SCHEMA,
        "_about": "The Exhibits tab's Review queue (kb/_build_exhibits_review.py): one record per "
                  "title the CER procedures held, with its proposed canonical title and where that "
                  "came from, its exhibits, where it is articulated and who could adopt it. "
                  "Students per title are a reviewer-only read (exhibit_title_students).",
        "written_at": iso_now(),
        "sources": {
            "procedures_run": report.get("_generated_at"),
            "suggestions": sugg.get("_generated_at"),
            "statewide": statewide.get("generated_at"),
            "audit": audit.get("generated_at") or audit.get("_generated_at"),
            "assignments": read,
        },
        "tiles": {
            "names": {"n": titled, "of": len(cards), "waiting": waiting},
            "aligned": {"n": sum(1 for r in items if r.get("course")), "of": len(items)},
            "saved_not_folded": report.get("saved_not_folded"),
            "settled_since_run": dropped,
            # Sam's Exhibits review list (COBIx, issue comment 6827701373, point 2): renamed titles a person should
            # look at, from the one resolver, so the card and the Commons scorecard agree.
            "review_list": {"n": len(review), "unacknowledged": sum(1 for r in review if r["kind"].endswith("not acknowledged"))},
        },
        "review_list": review,
        "steps": counts,
        "colleges": names,
        # The names an issuer or training-site box offers as Sam types (2026-10-31: "it should search
        # for text matches for existing items and present option to click with each text entry").
        "issuers": name_list(creds, "issuing_agency"),
        "sites": sorted(set(name_list(creds, "training_agency"))
                        | {(s.get("site") or "").strip() for ss in site_lists.values() for s in ss
                           if isinstance(s, dict)} - {""}, key=str.lower),
        # The MAP team's worklist of exhibits with no credit recommendation, statewide (exhibits_without_recs).
        "no_cr": {"of": len(statewide.get("exhibits") or []),
                  "owners_read": (verified or {}).get("checked_at"),
                  "rows": exhibits_without_recs(statewide, verified)},
        "held": items,
    }, course_file, adoption, subject_file


def dump(data, list_key):
    """JSON with each entry of `list_key` on its own line, so a nightly diff reads by title."""
    head = {k: v for k, v in data.items() if k != list_key}
    body = json.dumps(head, ensure_ascii=False, indent=1)[:-2]
    entries = data[list_key]
    if isinstance(entries, dict):
        rows = ["  %s: %s" % (json.dumps(k, ensure_ascii=False), json.dumps(v, ensure_ascii=False))
                for k, v in entries.items()]
        return body + ',\n "%s": {\n%s\n }\n}\n' % (list_key, ",\n".join(rows))
    rows = ["  " + json.dumps(v, ensure_ascii=False) for v in entries]
    return body + ',\n "%s": [\n%s\n ]\n}\n' % (list_key, ",\n".join(rows))


def _unstamped(d, stamp_key):
    """The file without its stamps: `stamp_key`, and a live read's time, which changes every run."""
    out = {k: v for k, v in (d or {}).items() if k != stamp_key}
    if stamp_key and assignments_read(out).get("read") == "live":
        out["sources"] = dict(out["sources"], assignments={k: v for k, v in assignments_read(out).items() if k != "at"})
    return out


def write_if_changed(path, data, list_key, stamp_key=None):
    """Leave the file alone when nothing but its stamp would change."""
    if os.path.exists(path):
        with open(path, encoding="utf-8") as f:
            try:
                prior = json.load(f)
            except ValueError:
                prior = None
        strip = lambda d: _unstamped(d, stamp_key)  # noqa: E731
        if prior is not None and strip(prior) == strip(json.loads(json.dumps(data))):
            return False
    with open(path, "w", encoding="utf-8") as f:
        f.write(dump(data, list_key))
    return True


def prior_file(path):
    try:
        with open(path, encoding="utf-8") as f:
            return json.load(f)
    except (OSError, ValueError):
        return {}


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("--root", default=os.path.dirname(HERE))
    ap.add_argument("--out", default=None, help="the review file (the courses file is written beside it)")
    ap.add_argument("--quiet", action="store_true")
    ap.add_argument("--overlay-fresh", action="store_true",
                    help="the overlay was synced in this run (daily_build.sh step 3): build from it without the stale guard")
    ap.add_argument("--live", action="store_true",
                    help="read the saved title assignments from kb_curation (anon, read only); else the overlay decides")
    a = ap.parse_args(argv)
    data, course_file, adoption, subject_file = build(a.root, live_assignments(a.live))
    out = a.out or os.path.join(a.root, OUT)
    courses_out = os.path.join(os.path.dirname(out), os.path.basename(COURSES_OUT))
    adoption_out = os.path.join(os.path.dirname(out), os.path.basename(ADOPTION_OUT))
    subjects_out = os.path.join(os.path.dirname(out), os.path.basename(SUBJECTS_OUT))
    outputs = [(out, data, "held", "written_at"), (courses_out, course_file, "courses", None),
               (subjects_out, subject_file, "subjects", None), (adoption_out, adoption, "credentials", "written_at")]
    # In the daily the overlay was synced minutes ago, so a refusal there could only be wrong (a clear synced on
    # purpose); the guard stays for cer-procedures.yml, which syncs no overlay, and for local builds.
    why = "" if a.overlay_fresh else stale_assignments(prior_file(out), data)
    if why:
        # The Review file, its courses and its subjects stay as committed; the adoption view reads no decision and still
        # rebuilds.
        print("::warning title=Exhibits review not rebuilt::" + why)
        outputs = outputs[3:]
    wrote = [p for p, d, k, st in outputs if write_if_changed(p, d, k, st)]
    if not a.quiet:
        print("exhibits review: %d held | steps %s | aligned %d | adoption %d credentials | %s"
              % (len(data["held"]), data["steps"], data["tiles"]["aligned"]["n"], len(adoption["credentials"]),
                 "wrote " + ", ".join(wrote) if wrote else "unchanged"))
    return 3 if why else 0


if __name__ == "__main__":
    sys.exit(main())
