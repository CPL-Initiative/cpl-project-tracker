#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""What CPL can THIS college create or adopt, against the occupations its REGION needs?

Built for the CPL Initiative's regional college meetings (Sam, Ashley and Sigrid,
2026-09-16). A college sits in the room and wants one thing: show me, against the
occupations my area actually has, what I could award CPL for today and what I would
have to build. Fifth instrument in the San Joaquin crosswalk lineage, and the first
that takes the REGION's occupation list rather than one partner's:

  kb/_build_partner_crosswalk.py           a partner's occupations -> CPL, statewide
  kb/_build_college_offering_crosswalk.py  those occupations -> ONE college, hand-curated
  kb/_build_domain_cpl_crosswalk.py        a DOMAIN -> every college, where the chain breaks
  kb/_build_occupation_cpl_crosswalk.py    an occupation -> every verified exhibit/college/course
  kb/_build_regional_cpl_opportunity.py    THIS ONE: a region's occupations x one college

THE DELIVERABLE IS THE CROSS, NOT EITHER COLUMN
-----------------------------------------------
Inherited unchanged from the Delta run, and it is the whole point:

                    | exhibit exists, college on it | exists, not on it | nothing anywhere
    college teaches |  ADOPT NOW (paperwork only)   |  ADOPT            |  BUILD FIRST-IN-STATE
    partial         |  ...                          |  ...              |  ...
    teaches nothing |  (not this college's move)    |  ...              |  (not a CPL question)

⚠️ "No exhibit exists anywhere" and "an exhibit exists and this college is not on
it" are the SAME EMPTY CELL and OPPOSITE next steps. Never collapse them.

EVERY MATCH IS A CANDIDATE WITH ITS EVIDENCE ATTACHED
-----------------------------------------------------
The Delta run answered "does this college teach it" from a HAND-CURATED offering map
-- 139 subject-matter rulings for one college. That does not scale to a region, so
here the match is MECHANICAL and is never presented as a determination. Every row
carries the program title, the course code and the exhibit title that produced it,
so the college staff in the room can confirm or kill it on sight. In a regional
meeting the curator IS in the room; this tool's job is to put a short, checkable
list in front of them, not to decide.

⚠️ A CAPABILITY CAN BE INVISIBLE TO A PROGRAM SEARCH (Delta run, 2026-08-19): its
10-course plumbing apprenticeship sits under no plumbing-named COCI program and the
prefix reads as construction. So the COURSE catalog is searched too, and a course-only
hit is reported as `partial`, never as `none`.

    python3 kb/_build_regional_cpl_opportunity.py \
        --college "Santa Rosa Junior College" \
        --occupations kb/reference/bay_region_coe_demand_2024_2029.json \
        --region-label "Bay Region"

Outputs to kb/regional_cpl_out/<date>-<slug>/ : the workbook, the HTML page, and
crosswalk.json (the run receipt, up to 16 MB). A run makes all three again from
committed files, so none is committed: the region files that
kb/_emit_regional_opps_data.py writes from the receipts are. An older receipt is in
the private bucket cpl-receipts.
"""
import argparse, base64, datetime, html, json, math, os, re, sys
from collections import defaultdict, Counter
from functools import lru_cache
from zoneinfo import ZoneInfo

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


@lru_cache(maxsize=None)
def load_window_json(rel):
    """Read once per run: the program and course files are read for every college."""
    with open(os.path.join(ROOT, rel), encoding="utf-8") as fh:
        s = fh.read()
    return json.loads(s[s.index("{"):].rstrip().rstrip(";"))


def jload(rel):
    with open(os.path.join(ROOT, rel), encoding="utf-8") as fh:
        return json.load(fh)


# ── reading a title ──────────────────────────────────────────────────────────
# THREE KINDS OF WORD, AND ONE OF THEM MAKES A MATCH (2027-01-02). A FIELD word says
# what the work is about: welding, dental, carpentry. A JOB word says what a person
# does there: technician, driver, manager. The same job on both sides helps a match
# and never makes one. A FRAME word says how a title is put together: introduction,
# certificate, specialist. It counts for nothing.
#
# The counts below are of 2027-01-02, over the 541 occupations against every program
# (P) and course (C) title of the 117 colleges, each title once per college that lists
# it. A word enters a table on a counted pair, never on suspicion.
FRAME = frozenset("""a an and or of the for to in on with without except all other others
general miscellaneous not elsewhere classified including includes level entry first line
workers worker occupations occupation tender tenders setter setters related
studies study program programs certificate certification
introduction introductory beginning intermediate advanced fundamentals basic basics
principles skills training course courses degree associate applied
academy apprentice apprentices apprenticeship apprenticeships trainee trainees internship
foundation foundations essential essentials technique techniques option emphasis
concentration core concepts topics honors review theory practicum practice practices
workshop seminar seminars experience career careers readiness pathway pathways
milestone module modules bundle year years iii license licenses licensed qualification
exam examination standards journey journeyman journeyperson journeypersons only nccer
adviser advisers advisor advisors agent agents breeder breeders caretaker caretakers
helper helpers provider providers representative representatives sales salesperson
salespersons specialist specialists""".split())

# The jobs by kind. Two titles that name one kind of job name the same work in a field.
JOBS = dict(
    assist="assistant assistants assisting aide aides",
    attend="attendant attendants",
    clerk="clerical clerk clerks",
    drive="driver drivers driving",
    entry="entry",
    inspect="inspection inspections inspector inspectors",
    install="installation installations installer installers",
    labor="laborer laborers trades",
    maintain="maintenance mechanic mechanics",
    make="maker makers making",
    manage="manage management manager managers managing supervision supervisor supervisors",
    officer="officer officers",
    operate="operation operations operator operators",
    repair="repair repairer repairers",
    science="science sciences",
    service="service services servicing",
    support="support",
    teach="instructor instructors trainer trainers",
    techn="technician technicians technologist technologists technology technologies")
KINDS = defaultdict(set)
for _kind, _words in JOBS.items():
    for _word in _words.split():
        KINDS[_word].add(_kind)
STOP = FRAME | set(KINDS)

# ⚠️ AN EXCEPTION RUNS TO THE END OF THE TITLE. It was cut at the first comma until
# 2027-01-02, so "Dispatchers, Except Police, Fire, and Ambulance" kept fire and
# ambulance and matched Fire Technology. 27 of the 541 titles carry one, 5 of them
# read differently now, and none starts a new subject after it.
EXCEPT = re.compile(r",?\s*\b(?:except|excluding|other than)\b(.*)$", re.I)
ALLOTHER = re.compile(r",?\s*\ball other\b.*$", re.I)
AND_OTHER = re.compile(r"\band other\b", re.I)
PRE = re.compile(r"\bpre[- ](\w+)", re.I)
NOISE = re.compile(r"\bentry[- ]level\b|\bnon[- ]\w+"
                   r"|\bsciences?,? technology,? engineering\b.*?\bmath\w*", re.I)
# Two words that name one field count as one: a college that teaches public safety need
# not teach dispatching, child care is childcare, and AI tools cut no metal.
ONE_WORD = re.compile(r"\b(?:public safety|motion pictures?|child care"
                      r"|(?:ai|hand|power) tools?)\b", re.I)
# A short form is its own words: 21 colleges name a program CNC or numerical control, 22
# HVAC, 6 EMT, and the occupations spell each of them out.
SHORT = ((re.compile(r"\b(?:computer(?:ized)? )?numerical(?:ly)? control(?:led)?(?: tool)?\b", re.I),
          "cnc"),
         (re.compile(r"\bHVAC[/-]?R\b"), "heating air conditioning refrigeration"),
         (re.compile(r"\bHVAC\b"), "heating air conditioning"),
         (re.compile(r"\bEMT\b"), "emergency medical technician"),
         (re.compile(r"\b(?:IT|Information Technology(?: \(IT\))?)"
                     r"(?= (?:customer |technical )?support\b| help ?desk\b)", re.I), "computer user"))
# What ends one part of a title and starts the next.
SPLIT = re.compile(r"\s*(?:[,;:/()&|]|--|\s[-–—]\s"
                   r"|\b(?:and|or|of|for|in|with|including|to|the)\b)\s*", re.I)
# After the last plural name of a PERSON a title only qualifies: "Painters, Construction
# and Maintenance" are painters, and construction is where they paint. These plurals
# name things.
THINGS = frozenset("materials products vehicles".split())


def clean_title(s, shown=None):
    """Strip the exclusion clauses SOC titles use. 'Dispatchers, Except Police,
    Fire, and Ambulance' is about dispatchers and is explicitly NOT about police
    or fire; tokenizing the whole string inverts its meaning. Pre-nursing is not
    nursing, so 'pre-' stays on its word. `shown` collects {word: what the title
    writes} for each word that is joined or spelled out here."""
    def put(m, new):
        if shown is not None:
            was = m.group() if m.group().isupper() else m.group().split(" (")[0].lower()
            shown.update((w, was) for w in new.lower().split())
        return new

    s = NOISE.sub(" ", ALLOTHER.sub("", EXCEPT.sub("", s or "")))
    for short, words in SHORT:
        s = short.sub(lambda m: put(m, words), s)
    s = PRE.sub(lambda m: m.group(1) if m.group(1).lower() in STOP else put(m, "pre" + m.group(1)), s)
    return ONE_WORD.sub(lambda m: put(m, m.group().replace(" ", "")), s).strip(" ,;")


def toks(s):
    return [t for t in re.split(r"[^a-z0-9]+", (s or "").lower())
            if len(t) > 2 and t not in STOP]


def _dedupe(seq):
    """The same course arrives from two articulations. Keep first-seen order."""
    seen, out = set(), []
    for x in seq:
        if x not in seen:
            seen.add(x); out.append(x)
    return out


# ── one word, and the person who works at it ─────────────────────────────────
# ⚠️ -er, -or AND -ing DERIVE A WORD *AND* END ORDINARY WORDS, so cutting one can land
# on a DIFFERENT word. Measured 2026-09-16 joining the 369 California licenses to the
# 541 COE occupations: "engineer" reduced to "engine" and put Bus and Truck Mechanics
# and Diesel Engine Specialists against Engineer In Training (8 pairs), and "actors"
# reduced to "act" and put Actors against the California Residential Mortgage Lending
# Act. No coverage rule can catch either: by the time coverage runs, the collapsed
# token is a genuine member of both sets.
#
# ⚠️ "IS THE BARE WORD ALSO IN PLAY" IS THE WRONG TEST, AND IT WAS TRIED FIRST. For a
# true agent noun the bare word being present is exactly when the merge is RIGHT:
# Roofers/Roof, Floral Designers/Floral Design, Data Entry Keyers/10-Key. So the words
# that keep their ending are NAMED here. Cut, they pair: engineer with engine (P 535,
# C 2,519), tapers with tap dance (C 215), accounting with account clerks (P 27,
# C 175), fallers with the fall term (C 134), parking with parks (C 59), lighting with
# light (P 14, C 53), writing and reading with writers and meter readers (C 94),
# building with builders (C 39), recording with record clerks (C 26), actor with act
# (C 19), machining with machine (C 17), conductor, customer, grounding, lathing,
# plating, posting and processing (C 2 to 9 each).
WHOLE = frozenset("""engineer actor taper faller customer accounting parking recording
processing machining lathing building reading writing conductor lighting plating posting
grounding""".split())
# Two spellings of one word, where no ending says so: what each joins is right in all
# but a few of its pairs (officiating C 40, telecommunicators C 33, auto P 32, acting
# P 30, collision P 28, corrections P 18, preparers P 14, processors P 5, mortuary P 1).
SAME_WORD = {"acting": "actor", "auto": "automotive", "collision": "body",
             "corrections": "correctional", "mortuary": "mortician",
             "officiating": "official", "preparer": "preparation",
             "preparers": "preparation", "processor": "processing",
             "processors": "processing", "telecommunicators": "dispatcher"}


def _singular(t):
    if len(t) > 4:
        if t.endswith("ies"):
            return t[:-3] + "y"
        if t.endswith(("sses", "xes", "ches", "shes", "zzes")):
            return t[:-2]
        if t.endswith("s") and not t.endswith(("ss", "us", "is")):
            return t[:-1]
    return t


def stem(t):
    t = _singular(SAME_WORD.get(t, t))
    while t not in WHOLE and len(t) > 4 and t.endswith(("ing", "er", "or")):
        t = t[:-3] if t.endswith("ing") else t[:-2]
    return t[:-1] if t not in WHOLE and len(t) > 4 and t.endswith("e") else t


def tokset(s):
    return {stem(t) for t in toks(s)}


# ⚠️ A PERSON AND A TRADE RARELY SHARE A STEM, and cutting further to make them share one
# is how engineer became engine. So the two are TIED instead: photographers say
# (photograph, er) and photography says the same, hygienists say (hygien, ist) and so
# does hygiene. A tie needs both endings, so it cannot land on a third word. Until
# 2027-01-02 no such pair met: Photographers reached 2 of the 69 colleges with a
# photography program, Dental Hygienists 1 of the 15 with dental hygiene, and each of
# them on another program (Dental Assistant).
def _person(word):
    """What a person's name says of the trade: {(root, ending)}."""
    t, out = _singular(word), set()
    if len(t) >= 7 and t.endswith(("ist", "ian")):
        out.add((t[:-3], t[-3:]))
    if len(word) >= 7 and word.endswith(("ers", "ors")):
        out.add((word[:-3], word[-3:-1]))
    if word.startswith("firefight"):
        out.add(("fire", "fighter"))
    return out


def _trade(word):
    """What a trade's name says of its people: {(root, ending): sure}. A tie that is
    not sure (distributors and distribution) holds only where each title is that one
    word. Left untied as doubtful: electric and electricians, art and artists,
    janitorial and janitors, and machine save in a shop (MACHINE_SHOP)."""
    out = {}
    if word == "machine":
        return out
    if word == "fire":
        out[word, "fighter"] = True                 # Firefighters, Fire Technology
    if word.endswith("ry"):
        out[word[:-2], "er"] = True                 # carpenters, carpentry
    if word.endswith("y"):                          # photographers, cosmetologists, historians
        out[word[:-1], "er"] = out[word[:-1], "ist"] = out[word[:-1], "ian"] = True
    if word.endswith("e"):
        out[word[:-1], "ist"] = True                # hygienists, hygiene
    if word.endswith("ing"):
        out[word[:-3], "ist"] = True                # machinists, machining
    if word.endswith("ion"):
        out[word, "ist"] = True                     # receptionists, reception
        out[word[:-3], "or"] = False                # distributors, distribution
    if word != "electric":
        out[word, "ian"] = True                     # musicians, music
    if word.endswith("al"):
        out[word[:-2], "ian"] = False               # electricians, electrical
    return out


# Machine Learning and machine shorthand train no machinist; these titles do.
MACHINE_SHOP = re.compile(r"\bmachine (?:tool|shop|technolog|trade|and metal)"
                          r"|\b(?:cnc|milling|numerical(?:ly)? control\w*)\b.*\bmachine", re.I)
# Endings of a word that names a trade or its people: welding, welder, cosmetology.
CRAFT = ("ing", "ogy", "phy", "try", "er", "ers", "or", "ors", "ist", "ists", "ian", "ians")
PERSONS = ("ers", "ors", "ists", "ians")


class Field:
    """One field word of a title: as it is written there, the people and the trades it
    can be tied to, whether it names persons, and whether it names a trade."""
    __slots__ = ("words", "people", "trades", "persons", "craft")

    def __init__(self, *words):
        self.words, self.people, self.trades = set(words), set(), {}
        self.persons = self.craft = False

    def add(self, word, shown):
        self.words.add(shown.get(word, word))
        self.people |= _person(word)
        self.trades.update(_trade(_singular(word)))
        self.persons = self.persons or word.endswith(PERSONS + ("ics",))
        self.craft = self.craft or word.endswith(CRAFT)


class Part:
    """One part of a title: its field words in order, its kinds of job, whether it only
    qualifies, whether it ends on a plural name, and the person it ends on."""
    __slots__ = ("roots", "jobs", "aside", "named", "person")

    def __init__(self, roots, jobs, named, person):
        self.roots, self.jobs, self.aside = roots, jobs, False
        self.named, self.person = named, person


class Title:
    """One title, read once. `fields` {stem: Field}; `parts` [Part]; `jobs` every kind
    of job it names; `left_out` the stems its exception names; `asks` and `offers` the
    keys on which an occupation and a candidate can meet, so that two titles with
    nothing in common cost one look."""
    __slots__ = ("fields", "parts", "jobs", "left_out", "asks", "offers")


@lru_cache(maxsize=None)
def read(title):
    title = title or ""
    fields, parts, jobs, every, last, spare, shown = {}, [], set(), set(), -1, {}, {}
    for text in SPLIT.split(clean_title(title, shown).lower()):
        words = [t for t in re.split(r"[^a-z0-9]+", text or "") if len(t) > 2]
        if not words:
            continue
        kinds = set().union(*(KINDS.get(t, ()) for t in words))
        jobs |= kinds
        roots = []
        for t in words:
            if t in ("sales", "maintenance"):
                spare[t] = len(parts)               # the field, where a title has no other
            if t not in STOP:
                roots.append(stem(t))
                fields.setdefault(roots[-1], Field()).add(t, shown)
        end = words[-1]
        named = end.endswith("s") and not end.endswith("ss") and end not in THINGS
        if not roots and not any(p.roots for p in parts):
            every |= kinds                          # "First-Line Supervisors of ..." holds for all
        elif not roots and named:
            for p in parts:                         # "... Technicians and Mechanics" holds for
                p.jobs |= kinds                     # the parts before it
        if named:
            last = len(parts)
        person = stem(end) if end not in STOP and end.endswith(PERSONS) and named else None
        parts.append(Part(roots, kinds, named, person))
    if parts and AND_OTHER.search(title):           # "Farmers, Ranchers, and Other Agricultural
        for p in parts[:-1]:                        # Managers" manage farms
            p.jobs |= parts[-1].jobs
    if not fields:
        for t, n in spare.items():
            fields[stem(t)] = Field(t)
            parts[n].roots.append(stem(t))
    if "machin" in fields and MACHINE_SHOP.search(title):
        fields["machin"].trades["machin", "ist"] = True
    for n, p in enumerate(parts):
        if n < last and not p.named:                # "Electrical and Electronics Drafters" are
            to = next(q for q in parts[n + 1:] if q.named)      # electrical drafters
            p.jobs |= to.jobs
            if to.person and p.roots and to.person not in p.roots:
                p.roots.append(to.person)
        p.jobs |= every
        p.aside = 0 <= last < n
    out = Title()
    out.fields, out.parts, out.jobs = fields, [p for p in parts if p.roots or p.jobs], jobs
    gone = EXCEPT.search(title)
    out.left_out = tokset(ALLOTHER.sub("", gone.group(1))) if gone else set()
    people = {x for f in fields.values() for x in f.people}
    trades = {x for f in fields.values() for x in f.trades}
    out.asks = set(fields) | {("person",) + x for x in people} | \
        {("trade",) + x for x in trades if x[1] in ("ist", "ian")}
    out.offers = set(fields) | {("person",) + x for x in trades} | {("trade",) + x for x in people}
    return out


# ── what one shared word is worth ────────────────────────────────────────────
# ⚠️ ONE EVERYDAY WORD IS NOT A MATCH. "Helpers--Production Workers" met Crop
# Production, Dance Production and Business Document Production, and "First-Line
# Supervisors of Personal Service Workers" met Personal Trainer, on one shared word.
# These words never carry a match by themselves, save beside the jobs named here
# ("medical" with an assistant on both sides), or, with "alone", where the word is the
# whole of its part. Each earned its place by the wrong pairs it keeps out of the nine
# regions, counted in titles at a college: production 3,943, engineer 3,171, health
# 2,033, machine 1,518, equipment 1,014, paint 932, food 820, teacher 810, medical 495,
# plant 463, model 340, part 334, security 326, computer 265, personal 220, care 201,
# preparation 159, information 158, programming 150, healthcare 147, social 127, design
# 104, interview 95, dispatch 82, physical 78, system 71, engine 66, life 65, vehicle 56,
# sport 48, planning 41, entertainment and laboratory 40, residential 33, the rest 1 to 28.
EVERYDAY = {w: frozenset() for w in """abstract aid brak bridg build care chang check clean
condition contract control design dispatch engin equipment extraction feed fib fil finish
government handl health healthcar information interview knitt laboratory life machin
material mix mot news operat ord paint part personal physical plann plant pow practical
preparation prevention process production programm pump read removal residential runn safe
search serv sport station storag structur system technical unit user vehicl writ""".split()}
EVERYDAY.update((w, frozenset(jobs.split())) for w, jobs in dict(
    building="inspect", comput="support repair", engineer="techn",
    entertainment="attend manage", flight="attend", food="service manage science",
    ground="labor maintain", medical="assist", model="make", radio="repair",
    security="manage", social="assist", teach="assist", tell="alone",
    truck="drive maintain").items())
# These two jobs agree whatever word stands between: Computer Network Support.
CLOSE = frozenset("assist support".split())
# After these the trade is the word before: Diesel Engine Specialists, Power Plant.
TAIL = frozenset("engin plant preparation".split())
# One spelling, two senses: the word on the left is another trade beside any word or job
# on the right. Counted the same way: construction 632 (clothes, costumes, landscapes,
# and how a building burns), safety 117 (children's health and nutrition), conditioning
# 75 and electronics 25 (an automobile's, with the ASE A7 and A6 credentials), surgical
# 70 (the medical-surgical nurse), nurse 50 (a nursing assistant is no vocational nurse),
# transportation 41 (its technology mends vehicles, and officers move prisoners),
# insurance 26 (medical billing), health 20 (dental), drafting 16 (sewing patterns),
# security 15 (computers, homeland), chemical 14 (a barber's), library 12 (research
# skills), home, industrial and travel 11 each, and the rest 1 to 9. A farm's machinery
# management is one of them: 13 colleges were told to adopt it for their mechanics.
SENSE = {w: frozenset(beside.split()) for w, beside in dict(
    air="brak", artist="film today", assembly="languag",
    cardiovascular="diseas respiratory strength weight", care="child respiratory",
    chemical="barb behavioral cosmetology service",
    condition="ase automotiv honda truck vehicl",
    construction="apparel cloth corset costum fashion fire garment landscap sew",
    draft="pattern", electronic="ase automotiv", equipment="boss",
    file="comput data window", fire="ceramic", health="dental",
    home="business energy financ inspect network trauma", human="fact",
    industrial="maintain", instrument="digital", insuranc="cod medical",
    library="apa lightroom research", machinery="manage", medical="imag",
    motorcycl="polic prison sport teach", nurs="assist", plant="aircraft",
    procurement="culinary food foodservic hospitality", rigg="animation direct",
    safety="child nutrition", sale="equin hors",
    security="comput homeland information script", surgical="dental medical veterinary",
    telephon="data interpret radio", transportation="escap officer prison techn",
    travel="chines italian languag literatur photo portugues russian spanish wilderness",
    truck="fire").items()}
ON_WHEELS = frozenset("automotiv transportation vehicl".split())
# A course about a field does not train for it: Dance History, Music Appreciation.
ABOUT = frozenset("appreciation history".split())
# A shared job counts as a second word where it is a telling one: every trade has
# technicians and repairers.
TELLING = frozenset("attend clerk drive inspect labor maintain make manage officer operate "
                    "service teach".split())
# In a list of trades, a word that other trades use too: test preparation (P 3, C 118),
# laser cutting (P 7, C 38), sound sampling (C 4), a computer's assembler (C 1).
LOOSE = frozenset("assembl cutt sampl test".split())


def _main(roots):
    """The word a part is about: its last, and the one before where the last is a tail. A
    part that says CNC is about it, whatever follows."""
    n = len(roots)
    while n > 1 and roots[n - 1] in TAIL:
        n -= 1
    return {roots[-1], roots[n - 1]} | {"cnc"} & set(roots) if roots else set()


def _trades_listed(A):
    """Is this occupation a plain list of trades: Welders, Cutters, Solderers, and
    Brazers? Each is an occupation of its own, so a title that names one of them (Gas
    Metal Arc Welding) needs no second word."""
    own = [p for p in A.parts if p.roots]
    return (len(own) > 1 and not A.left_out and not any(p.aside for p in own)
            and all(len(p.roots) == 1 and A.fields[p.roots[0]].persons for p in own))


def _shared(A, B):
    """{stem in A: stem in B}, and the stems tied by an ending that is not sure."""
    both, unsure = {w: w for w in A.fields if w in B.fields}, set()
    for w, f in A.fields.items():
        if w in both:
            continue
        for v, g in B.fields.items():
            ties = [g.trades[x] for x in f.people if x in g.trades] + \
                   [f.trades[x] for x in g.people if x in f.trades and x[1] in ("ist", "ian")]
            if ties:
                both[w] = v
                if not any(ties):
                    unsure.add(w)
                break
    return both, unsure


class Matcher:
    """Conservative title matcher. A hit needs two shared field words (or one and a
    telling job) over half of the occupation's, or one shared word that is what a title
    is about and the whole of one side. `corpus` only ranks: a rare word puts a match
    higher, and never decides one.

    Scored on tests/fixtures/occupation_match_pairs.json and on the 139 rulings of
    kb/_score_occupation_matcher.py. Where a root is doubtful the pair stays unmatched: a
    wrong pair sends a college to work on nothing."""

    def __init__(self, corpus):
        self.df = Counter()
        self.n = max(1, len(corpus))
        for s in corpus:
            T = read(s)
            self.df.update(set(T.fields) | {("job", k) for k in T.jobs})

    def idf(self, t):
        return math.log(self.n / (1 + self.df.get(t, 0)))

    def hit(self, a, b):
        """`a` is the occupation, `b` the candidate. Returns None, or what made the
        match: `shared` the stems it met on, `words` the same as the candidate writes
        them, `cover` their share of the occupation's, `score` and `rest` (the
        candidate's other words) to order matches by, `kind`."""
        A, B = read(a), read(b)
        if A.asks.isdisjoint(B.offers):
            return None
        both, unsure = _shared(A, B)
        theirs = set(both.values())
        if not both or A.left_out & set(B.fields):
            return None
        if any(SENSE[v] & (set(B.fields) | B.jobs)
               and not (SENSE[v] | ON_WHEELS - {v}) & (set(A.fields) | A.jobs)
               for v in theirs & set(SENSE)):
            return None
        jobs = set().union(*(p.jobs for p in A.parts if set(p.roots) & set(both)))
        # Driving a truck and mending one are two jobs, and a laborer does not manage.
        if "drive" in jobs and not B.jobs & {"drive", "operate"}:
            return None
        if "drive" in B.jobs and "drive" not in jobs and not (jobs or A.jobs) <= {"labor"}:
            return None
        if "labor" in jobs and "manage" in B.jobs and "manage" not in jobs:
            return None
        same = jobs & B.jobs
        everyday = all(w in EVERYDAY for w in both) and not {"engin", "truck"} <= set(both)
        fits = frozenset().union(*(EVERYDAY.get(x, ()) for pair in both.items() for x in pair))
        kind = self._two(A, B, both, everyday and not fits & same, bool(TELLING & same)) or \
            self._one(A, B, both, unsure, everyday, fits)
        if not kind:
            return None
        # A list of trades is matched by any one of them, however rare the word.
        words = 0 if _trades_listed(A) else sum(self.idf(v) for v in theirs)
        return dict(shared=sorted(theirs), words=sorted({w for v in theirs for w in B.fields[v].words}),
                    cover=round(len(both) / len(A.fields), 2),
                    score=round(words + sum(self.idf(("job", k)) for k in same), 2),
                    rest=len(B.fields) - len(theirs), kind=kind)

    # ⚠️ ONE SHARED WORD IS A MATCH ONLY WHEN IT IS THE WHOLE OF ONE SIDE. Measured
    # 2026-09-16 on Santa Rosa: without this, "Audiovisual Equipment Installers" matched
    # "Diesel Equipment Technology" on `equipment`, and "Aircraft Service Attendants"
    # matched "Personal Care Attendant" on `attendant`. Both titles carry two words and
    # agree on the weaker one. "Paralegals and Legal Assistants" against "Paralegal
    # Studies" holds because `studies` is frame and the program reduces to {paralegal}.
    #
    # ⚠️ RARITY WAS TRIED HERE AND IS THE WRONG SIGNAL (2026-09-16, measured). It did not
    # stop "Engineering" from collecting Locomotive, Ship, Rail Yard and Stationary
    # Engineers (at 220 programs a 2% floor still called `engineer` rare), and it cost
    # real rows: Welders, Cutters, Solderers, and Brazers stopped reaching Welding,
    # Automotive Body and Related Repairers stopped reaching Automotive Body Technology,
    # Nursing Assistants stopped reaching Nursing. Delta's decision F1 fell 0.653 ->
    # 0.630. Rarity runs BACKWARDS here: a college with several welding programs serves
    # welders MORE, not less. What is left is words with two senses, and EVERYDAY, SENSE
    # and the word a title is about answer that.
    def _two(self, A, B, both, everyday, telling):
        words = len(both) + telling
        if words < 2 or words / len(A.fields) < 0.50:
            return None
        aside = set().union(*(p.roots for p in A.parts if p.aside)) & set(both)
        # One word that the occupation is not about, and a job: "Industrial Maintenance" is
        # a mechanic's trade, "Hotel Front Office Operations" runs no office machine.
        few = {"maintain"} if len(both) == 1 else set(JOBS)
        for p in A.parts:
            mine = set(p.roots) & set(both)
            if not p.aside and ((mine and len(mine) + len(aside) > 1) or _main(p.roots) & mine
                                or p.jobs & B.jobs & few - {"labor"}):
                break
        else:
            return None
        if everyday and not any(len(set(p.roots)) > 1 and set(p.roots) <= set(both) for p in A.parts):
            return None
        return "two"

    def _one(self, A, B, both, unsure, everyday, fits):
        if len(both) != 1 or ABOUT & set(B.fields):
            return None
        (w, v), = both.items()
        alone = len(A.fields) == 1 or len(B.fields) == 1
        if not alone and not (B.fields[v].craft and w not in LOOSE and _trades_listed(A)):
            return None
        if w in unsure and not len(A.fields) == len(B.fields) == 1:
            return None
        own = [p for p in A.parts if w in p.roots and not p.aside]
        if not own:
            return None
        same = set().union(*(p.jobs for p in own)) & B.jobs
        theirs = any(v in _main(p.roots) for p in B.parts)
        if everyday:
            whole = any(p.roots == [w] or (p.roots[0] == w and p.roots[1:] and set(p.roots[1:]) <= TAIL)
                        for p in own)
            fit = same & fits or ("alone" in fits and any(p.roots == [w] for p in own))
            return "common" if same & fits & CLOSE or (whole and theirs and fit) else None
        main = any(w in _main(p.roots) for p in own)
        if main and theirs:
            return "main"
        if same - {"labor", "repair"}:
            return "job"
        return "person" if main and len(A.fields) == 1 and A.fields[w].persons else None


# ── identity ─────────────────────────────────────────────────────────────────
def make_resolver():
    """College name -> canonical, through the committed roster. Never hand-rolled:
    COCI ships SHORT_CAPS ('ALAMEDA'), MAP ships display names."""
    DM = jload("kb/fire_electrical_domain_map.json")
    roster = jload("kb/college_short_names.json")["colleges"]
    ALIAS = DM["join"]["aliases"]
    FOLD = {k: v for k, v in DM["join"]["folds"].items() if not k.startswith("_")}
    caps = {c["short_caps"]: c["canonical"] for c in roster}

    def norm(s):
        s = (s or "").lower().replace("ñ", "n")
        s = re.sub(r"\b(community|junior|college)\b", "", s)
        return re.sub(r"[^a-z0-9]+", "", s)

    n2c = {}
    for c in roster:
        for k in [c["canonical"], c["short"], c["short_caps"]] + c.get("aliases", []):
            n2c.setdefault(norm(k), c["canonical"])

    def R(n):
        n = FOLD.get(n, n)
        r = ALIAS.get(n) or caps.get(n) or n2c.get(norm(n))
        return FOLD.get(r, r) if r else None
    return R, DM


# ── who is in the room ───────────────────────────────────────────────────────
# The newest committed baseline, never a folder named here: a pinned date kept
# reading 2026-08-23 after the 2026-11-10 re-baseline (COBIx on #3019). This
# builder reads district, college_name and entity_kind, which the two share.
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _college_identity_latest import latest_crosswalk_path  # noqa: E402
IDENTITY = os.path.relpath(latest_crosswalk_path(), ROOT)


def identity_rows():
    """The committed college/district taxonomy: 120 entities, 73 districts.

    It carries no region field, so region selection reads a separate roster —
    see `swp_colleges()`.

    ⚠️ THIS DOCSTRING USED TO SAY THE SWP ROSTER EXISTED NOWHERE IN THIS REPO
    AND THAT NO REGION SCHEME MAY STAND IN FOR IT. The first half stopped being
    true on 2026-09-16, when the roster was derived from county and applied to
    `map_colleges.swp_region`; the second half was sound, and `--region` was
    violating it at the same time by reading the fire/electrical macro-region.
    Measured 2026-09-17: `--region "Bay Area"` returned 23 colleges where the
    consortium has 28, dropping Berkeley City, Cabrillo, Cañada, Hartnell and
    Monterey Peninsula with nothing on the page to say so. Use `--swp-region`
    for a consortium; `--region` stays for the proximity grouping it names."""
    return jload(IDENTITY)["colleges"]


SWP_ROSTER = "kb/reference/swp_region_roster.json"


def swp_colleges(code_or_name):
    """Every college in one Strong Workforce consortium, by code (`Bay`) or name
    (`Bay Area`). Reads the roster committed at `kb/reference/swp_region_roster.json`
    rather than Supabase, because the sandbox cannot reach `*.supabase.co`
    (Rule 10c) — the file carries the query that refreshes it."""
    R = jload(SWP_ROSTER)["regions"]
    want = (code_or_name or "").strip().lower()
    for code, blk in R.items():
        if want in (code.lower(), blk["name"].lower()):
            return blk["colleges"], blk["name"]
    raise SystemExit("Unknown Strong Workforce region %r. Known: %s"
                     % (code_or_name, ", ".join(sorted(R))))


def select_colleges(names, districts, region, R, swp_region=None):
    """Resolve a multi-select into a set of canonical college names, and say
    where each came from so the page can show the filter that produced it."""
    rows = identity_rows()
    by_district = defaultdict(list)
    for r in rows:
        if r.get("district") and r.get("entity_kind") == "college":
            by_district[r["district"]].append(r["college_name"])

    picked, why = {}, {}
    for n in (names or []):
        c = R(n) or n
        picked[c] = True
        why[c] = "college"
    for d in (districts or []):
        matches = [k for k in by_district if k.lower() == d.lower()] or \
                  [k for k in by_district if d.lower() in k.lower()]
        if not matches:
            raise SystemExit("No district matches %r. Known districts: %d — try e.g. %r"
                             % (d, len(by_district), sorted(by_district)[0]))
        for k in matches:
            for c in by_district[k]:
                c = R(c) or c
                picked.setdefault(c, True)
                why.setdefault(c, "district: %s" % k)
    if swp_region:
        cols, label = swp_colleges(swp_region)
        for c in cols:
            c = R(c) or c
            picked.setdefault(c, True)
            why.setdefault(c, "Strong Workforce region: %s" % label)
    if region:
        DM = jload("kb/fire_electrical_domain_map.json")
        for r in DM["receipts"]["college_courses"]:
            if r["region"].lower() == region.lower():
                c = R(r["college"]) or r["college"]
                picked.setdefault(c, True)
                why.setdefault(c, "region: %s" % r["region"])
    return sorted(picked), why


# ── what we tell a college about how good these matches are ─────────────────
# ⚠️ ONE SOURCE, THREE SURFACES. The workbook, the screen page and the handout all
# carry this; three copies would drift the first time the score moves. Numbers
# come from kb/_score_occupation_matcher.py against the 139 occupations a human
# ruled on at San Joaquin Delta College — re-run it and update BOTH here. The COBI
# data files read them from here too (kb/_emit_regional_opps_data.py).
#
# 2027-01-02: 41 of 42 occupations shown there hold up (49 of 54 before), and they are
# 41 of the 96 the reviewer found (49 before, 14 of them on a wrong program). Statewide,
# from 126 rows read by hand, 7 a region for each rule: 58 of 63 hold up, 5 are
# doubtful and none is wrong (27, 8 and 28 before), and the match finds 17 of 45
# occupations whose programs the federal CIP to SOC crosswalk names (9 before). The
# words say what both measures support.
MATCH_ACCURACY = dict(
    rulings=139,
    precision="about nine in ten",
    recall="about 40%",
    scored_on="2027-01-02",
    scored_at="San Joaquin Delta College",
)
ACCURACY_HEAD = "How good are these matches?"
ACCURACY_BODY = (
    "Checked against %(rulings)d occupations reviewed by hand at one college: "
    "%(precision)s of the rows shown hold up, and the list finds %(recall)s of what "
    "the reviewer found. Read a row as a candidate and a gap as unconfirmed. "
    "Faculty confirm every match before a college acts on it." % MATCH_ACCURACY
)


# ── the college's own capability ─────────────────────────────────────────────
def college_capability(college, R):
    """What this college actually offers: Active/Approved COCI programs (CTE flagged)
    and its full course catalog. Both, because a capability can be invisible to a
    program search."""
    d = load_window_json("coci_programs_data.js")
    CO, AW, ST = d["colleges"], d["awards"], d["statuses"]
    progs = []
    for r in d["rows"]:
        if R(CO[r[0]]) != college or ST[r[6]] not in ("Active", "Approved"):
            continue
        # r[4] is the program's CIP code ("05.0200"); its first two digits are
        # the CIP SECTOR — Sam's word for the 2-digit level, the same grouping
        # cip_crosswalk.js labels from CIP_CROSSWALK.fams.
        progs.append(dict(title=r[2].strip(), award=AW[r[5]], units=r[7],
                          cte=(r[9] == 1), cip=(r[4] or "").strip()))

    t = load_window_json("tmc_college_courses.js")
    names, courses = t["colleges"], t["courses"]
    cat = []
    for i, nm in enumerate(names):
        if R(nm) != college:
            continue
        for row in (courses.get(str(i)) or []):
            cat.append(dict(subj=str(row[0]).strip(), num=str(row[1]).strip(),
                            title=str(row[2]).strip(),
                            units=(row[3] if len(row) > 3 else None)))
    return progs, cat


# ── MAP: which credentials exist, and is this college on them ────────────────
def map_exhibits(_unused=None):
    """unified title -> exhibit ids, adopters, potential, cpl types, discipline."""
    sw = load_window_json("statewide_data.js")
    info = defaultdict(lambda: dict(ids=set(), adopt=set(), pot=set(), types=set(),
                                    disc=set(), statewide=False, recs=[]))
    for e in sw["exhibits"]:
        ut = e.get("unified_title") or e.get("title")
        i = info[ut]
        for x in (e.get("exhibit_ids") or [e.get("exhibit_id")]):
            if x:
                i["ids"].add(x)
        i["adopt"].update(e.get("adopter_names") or [])
        i["pot"].update(e.get("potential_names") or [])
        if e.get("cpl_type"):
            i["types"].add(e["cpl_type"])
        if e.get("discipline"):
            i["disc"].add(e["discipline"])
        if e.get("collaborative_type") == "CCC Collaborative":
            i["statewide"] = True
        # ⚠️ THE CER NAME AND ITS CREDIT RECOMMENDATIONS ARE DIFFERENT THINGS, and
        # several raw exhibits fold into one unified title, so the recs accumulate
        # across them. Deduped on (course, credit): the same recommendation reached
        # by two colleges' freehand titles is one recommendation, and listing it
        # twice under one CER reads as two.
        seen = {(r.get("course"), r.get("credit")) for r in i["recs"]}
        for r in (e.get("credit_recs") or []):
            k = (r.get("course"), r.get("credit"))
            if k not in seen and (k[0] or k[1]):
                seen.add(k)
                i["recs"].append({"course": r.get("course") or "",
                                  "credit": r.get("credit") or ""})
    return info


# ── the cross ────────────────────────────────────────────────────────────────
FIT_ORDER = {"confirmed": 0, "partial": 1, "none": 2}
EX_ORDER = {"on_it": 0, "exists": 1, "nowhere": 2}

PRIORITY = {
    ("confirmed", "exists"):   ("P1", "Adopt now — you teach it, the exhibit exists, you are not on it"),
    ("confirmed", "on_it"):    ("P0", "Already yours — you teach it and you are on the exhibit"),
    ("confirmed", "nowhere"):  ("P2", "Build first-in-state — you teach it, no exhibit exists anywhere"),
    ("partial", "exists"):     ("P3", "Check the fit — courses look close, the exhibit exists"),
    ("partial", "on_it"):      ("P3", "Check the fit — you are on the exhibit, programs are indirect"),
    ("partial", "nowhere"):    ("P4", "Build later — partial capability, nothing to adopt"),
    ("none", "exists"):        ("P5", "Not yours today — the exhibit exists, you do not teach it"),
    ("none", "on_it"):         ("P5", "On the exhibit without the programs — worth a look"),
    ("none", "nowhere"):       ("P6", "Out of scope — no capability, no exhibit"),
}


def load_occupations(occ_path, occ_region=None):
    """The statewide COE file carries all nine regions (4,869 rows). Matching the
    whole thing against one college is nine times the work for one region's answer,
    so a multi-region file MUST be filtered."""
    doc = jload(occ_path)
    occs = doc["occupations"] if isinstance(doc, dict) else doc
    codes = {o.get("region_code") for o in occs if o.get("region_code")}
    if len(codes) > 1:
        if not occ_region:
            raise SystemExit("%s carries %d regions (%s). Pass --occ-region."
                             % (occ_path, len(codes), ", ".join(sorted(codes))))
        occs = [o for o in occs if o.get("region_code") == occ_region]
        if not occs:
            raise SystemExit("No rows for --occ-region %r. Known: %s"
                             % (occ_region, ", ".join(sorted(codes))))
    return occs


def _day(stamp):
    """The day in a source's own stamp. One that carries a time is in UTC; the day is
    California's."""
    m = re.search(r"\d{4}-\d\d-\d\d(?:T\d\d:\d\d:\d\d)?", stamp or "")
    if not m or "T" not in m.group(0):
        return m and m.group(0)
    t = datetime.datetime.fromisoformat(m.group(0)).replace(tzinfo=datetime.timezone.utc)
    return t.astimezone(ZoneInfo("America/Los_Angeles")).date().isoformat()


def source_days():
    """The day each source left its own system. The page says "as of" the newest of
    these, never the day of the run: the same files matched again are not newer data."""
    return dict(
        programs=_day(load_window_json("coci_programs_data.js").get("_source")),
        courses=_day(load_window_json("tmc_college_courses.js")["_meta"].get("_generated_at")),
        exhibits=_day(load_window_json("statewide_data.js").get("generated_at")))


def build(colleges, occ_path, region_label, why=None, occ_region=None):
    """Cross a region's occupation list against EVERY selected college at once.
    The exhibit match is college-independent, so it is computed once and only the
    adoption check varies per college — 541 occupations x 2,617 exhibit titles is
    the expensive half and it should not run N times."""
    R, DM = make_resolver()
    canon_all = [R(c) or c for c in colleges]
    ex = map_exhibits(None)

    occs = load_occupations(occ_path, occ_region)

    ex_titles = list(ex.keys())
    mx = Matcher(ex_titles)
    occ_ex = {}
    for o in occs:
        t = o.get("title") or o.get("occupation") or ""
        hits = [(x, h) for x in ex_titles if (h := mx.hit(t, x))]
        # Four are kept, so equal matches go by how many colleges hold the credential.
        hits.sort(key=lambda z: (-z[1]["score"], -len(ex[z[0]]["adopt"]), z[1]["rest"], z[0]))
        occ_ex[t] = [x for x, _ in hits[:4]]

    per = {}
    for canon in canon_all:
        per[canon] = build_one(canon, occs, occ_ex, ex, R)

    agg = aggregate(occs, per, occ_ex, ex, canon_all)
    return dict(colleges=canon_all, why=why or {}, region=region_label,
                n_occupations=len(agg), per_college={c: v["summary"] for c, v in per.items()},
                rows=agg, detail=per)


def build_one(canon, occs, occ_ex, ex, R):
    progs, cat = college_capability(canon, R)
    mp = Matcher([p["title"] for p in progs])
    mc = Matcher([c["title"] for c in cat])
    rows = []
    for o in occs:
        title = o.get("title") or o.get("occupation") or ""
        if not title:
            continue

        pm = [(p, h) for p in progs if (h := mp.hit(title, p["title"]))]
        pm.sort(key=lambda x: (-x[1]["score"], x[1]["rest"]))
        cm = [(c, h) for c in cat if (h := mc.hit(title, c["title"]))]
        cm.sort(key=lambda x: (-x[1]["score"], x[1]["rest"]))
        fit = "confirmed" if pm else ("partial" if cm else "none")

        xt = occ_ex.get(title, [])
        on_it = [t for t in xt if canon in ex[t]["adopt"]]
        st = "on_it" if on_it else ("exists" if xt else "nowhere")

        pri, label = PRIORITY[(fit, st)]
        rows.append(dict(
            occupation=title, soc=o.get("soc", ""), education=o.get("education", ""),
            fit=fit, exhibit_status=st, priority=pri, priority_label=label,
            programs=[p["title"] for p, _ in pm[:4]],
            program_evidence="; ".join(sorted({w for _, h in pm[:4] for w in h["words"]})),
            courses=_dedupe([f"{c['subj']} {c['num']} — {c['title']}"
                             + (f" ({c['units']} units)" if c.get("units") else "")
                             for c, _ in cm[:8]])[:5],
            exhibits=xt[:4],
            # ⚠️ `exhibits` STAYS A LIST OF CER NAMES — the workbook, the screen page
            # and the handout all join it as strings. The structured form below is
            # ADDITIVE, for the COBI register, which shows each CER heading the
            # credit recommendations that hang off it rather than one flat list.
            exhibit_detail=[dict(
                cer=t,
                statewide=bool(ex[t]["statewide"]),
                adopted=(t in on_it),
                recs=ex[t]["recs"][:6],
            ) for t in xt[:4]],
            exhibit_ids=sorted({i for t in xt[:4] for i in ex[t]["ids"]})[:4],
            exhibits_adopted=on_it[:4],
            # The CIP SECTOR of the programs this occupation matched — the 2-digit
            # level. Empty when nothing matched, which after the register drops its
            # no-alignment rows is the build-first-in-state case.
            cip_sectors=sorted({(p.get("cip") or "")[:2] for p, _ in pm[:4]
                                if (p.get("cip") or "").strip()}),
            cpl_types=sorted({y for t in xt[:4] for y in ex[t]["types"]}),
            n_programs=len(pm), n_courses=len(cm), n_exhibits=len(xt)))

    rows.sort(key=lambda r: (r["priority"], -r["n_programs"], r["occupation"].lower()))
    grid = Counter((r["fit"], r["exhibit_status"]) for r in rows)
    return dict(rows=rows, summary=dict(
        college=canon, n_programs=len(progs), n_cte=sum(1 for p in progs if p["cte"]),
        n_courses=len(cat),
        adopt_now=grid.get(("confirmed", "exists"), 0),
        already=grid.get(("confirmed", "on_it"), 0),
        build=grid.get(("confirmed", "nowhere"), 0)))


def aggregate(occs, per, occ_ex, ex, colleges):
    """One row per OCCUPATION, naming which colleges could act and how. A regional
    meeting has several colleges in the room; the useful unit is the occupation,
    with the colleges listed against it — not N separate reports to cross-read."""
    byocc = {}
    for c in colleges:
        for r in per[c]["rows"]:
            byocc.setdefault(r["occupation"], {})[c] = r
    out = []
    for o in occs:
        t = o.get("title") or o.get("occupation") or ""
        if not t or t not in byocc:
            continue
        m = byocc[t]
        teaches = [c for c in colleges if m[c]["fit"] == "confirmed"]
        partial = [c for c in colleges if m[c]["fit"] == "partial"]
        xt = occ_ex.get(t, [])
        on_it = [c for c in colleges if m[c]["exhibit_status"] == "on_it"]
        adopt = [c for c in teaches if c not in on_it and xt]
        build = [c for c in teaches if not xt]
        if xt:
            head = "Adopt" if adopt else ("Already held" if on_it else "Exhibit exists")
        else:
            head = "Build first-in-state" if teaches else "No exhibit, no programs"
        out.append(dict(
            occupation=t, soc=o.get("soc", ""), education=o.get("education", ""),
            headline=head, exhibits=xt[:3],
            exhibit_ids=sorted({i for x in xt[:3] for i in ex[x]["ids"]})[:3],
            n_teaching=len(teaches), teaching=teaches,
            n_partial=len(partial), partial=partial,
            already_on_it=on_it, could_adopt=adopt, could_build=build,
            evidence={c: (m[c]["programs"][:2] or m[c]["courses"][:2]) for c in teaches},
            courses={c: m[c]["courses"][:4] for c in colleges if m[c]["courses"]}))
    rank = {"Adopt": 0, "Build first-in-state": 1, "Already held": 2,
            "Exhibit exists": 3, "No exhibit, no programs": 4}
    out.sort(key=lambda r: (rank[r["headline"]], -r["n_teaching"], r["occupation"].lower()))
    return out


# ── outputs ──────────────────────────────────────────────────────────────────
# ⚠️ openpyxl IS IMPORTED INSIDE write_workbook(), NOT HERE. At module scope it
# made this file unimportable anywhere the library is absent, and CI's python
# lint steps are stdlib-only by convention — so
# tests/occupation_matcher_stemming_test.py, which only wants stem/toks/Matcher,
# died on `ModuleNotFoundError: openpyxl` on the runner while passing locally
# (2026-09-17). A generator should be importable for its logic without dragging
# in the library that writes its spreadsheet.

NAVY, LIGHT, RULE = "002F6D", "EEF3FA", "C9D6E8"
COLS = [("What to do", 22), ("Occupation", 42), ("SOC", 10), ("Entry level", 26),
        ("Colleges that teach it", 15), ("Could adopt — the exhibit exists", 46),
        ("Could build — no exhibit anywhere", 46), ("Already on the exhibit", 34),
        ("MAP exhibit", 40), ("Exhibit ID", 22)]
KEYS = ["headline", "occupation", "soc", "education", "n_teaching", "could_adopt",
        "could_build", "already_on_it", "exhibits", "exhibit_ids"]


def write_workbook(path, res):
    from openpyxl import Workbook
    from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
    from openpyxl.utils import get_column_letter
    wb = Workbook(); ws = wb.active; ws.title = "CPL Opportunities"
    thin = Side(style="thin", color=RULE)
    for i, (h, w) in enumerate(COLS, 1):
        c = ws.cell(row=1, column=i, value=h)
        c.font = Font(bold=True, color="FFFFFF", size=11)
        c.fill = PatternFill("solid", fgColor=NAVY)
        c.alignment = Alignment(vertical="center", wrap_text=True)
        ws.column_dimensions[get_column_letter(i)].width = w
    ws.row_dimensions[1].height = 30; ws.freeze_panes = "A2"
    for ri, r in enumerate(res["rows"], start=2):
        for ci, k in enumerate(KEYS, 1):
            v = r[k]
            if isinstance(v, list): v = "; ".join(v)
            c = ws.cell(row=ri, column=ci, value=v)
            c.alignment = Alignment(vertical="top", wrap_text=k not in ("soc", "n_teaching"))
            c.border = Border(bottom=thin)
            if ri % 2 == 0: c.fill = PatternFill("solid", fgColor=LIGHT)
    ws.auto_filter.ref = f"A1:{get_column_letter(len(COLS))}{max(2, len(res['rows'])+1)}"

    w2 = wb.create_sheet("Colleges in this view")
    for i, (h, w) in enumerate([("College", 36), ("Why it is here", 34), ("Programs", 12),
                                ("CTE", 10), ("Courses", 12), ("Could adopt", 14),
                                ("Could build", 14), ("Already held", 14)], 1):
        c = w2.cell(row=1, column=i, value=h)
        c.font = Font(bold=True, color="FFFFFF"); c.fill = PatternFill("solid", fgColor=NAVY)
        w2.column_dimensions[get_column_letter(i)].width = w
    for ri, (col, sm) in enumerate(sorted(res["per_college"].items()), start=2):
        for ci, v in enumerate([col, res["why"].get(col, ""), sm["n_programs"], sm["n_cte"],
                                sm["n_courses"], sm["adopt_now"], sm["build"], sm["already"]], 1):
            w2.cell(row=ri, column=ci, value=v).alignment = Alignment(vertical="top")

    w3 = wb.create_sheet("How to read this")
    for i, (h, w) in enumerate([("Field", 28), ("Detail", 110)], 1):
        c = w3.cell(row=1, column=i, value=h)
        c.font = Font(bold=True, color="FFFFFF"); c.fill = PatternFill("solid", fgColor=NAVY)
        w3.column_dimensions[get_column_letter(i)].width = w
    notes = [
        ("What a row is", "One job the region has. The columns say which of the selected colleges "
                          "could act on it, and how."),
        ("Could adopt", "The college teaches it and a MAP exhibit already exists, but the college is "
                        "not on that exhibit. This is an articulation — paperwork, not new curriculum."),
        ("Could build", "The college teaches it and no exhibit exists anywhere in California. Whoever "
                        "does it is first in the state."),
        ("Two kinds of blank", "'An exhibit exists and we are not on it' and 'no exhibit exists' look "
                               "identical in a spreadsheet and are opposite next steps. They are kept "
                               "in separate columns on purpose."),
        ("EVERY MATCH IS A CANDIDATE", "Matches are made by comparing wording, not by a curriculum "
                                       "review. Some will be wrong. The programs and courses behind "
                                       "each one are in the receipt so a college can reject it on "
                                       "sight. Faculty decide, always."),
        (ACCURACY_HEAD, ACCURACY_BODY),
        ("Region occupation list", res["region"]),
        ("Colleges selected", "%d — see the 'Colleges in this view' sheet" % len(res["colleges"])),
        ("Built", datetime.date.today().isoformat()),
        ("Sources", "CCCCO COCI program export and per-college course catalog; MAP statewide exhibit "
                    "extract; the region's occupation list as supplied."),
        ("Questions", "MAP@rccd.edu"),
    ]
    for ri, (k, v) in enumerate(notes, start=2):
        a = w3.cell(row=ri, column=1, value=k); a.font = Font(bold=True)
        a.alignment = Alignment(vertical="top")
        w3.cell(row=ri, column=2, value=v).alignment = Alignment(vertical="top", wrap_text=True)
    wb.save(path)


PAGE_CSS = """
:root{--ink:#11223a;--muted:#55637a;--line:#c9d6e8;--bg:#f4f7fb;--card:#ffffff;
--navy:#002f6d;--cobalt:#0047ab;--soft:#eef3fa;--accent:#7da1d4;--measure:none}
@media (prefers-color-scheme:dark){:root:not([data-theme="light"]){--ink:#e7eef9;
--muted:#a6b4ca;--line:#2b3a52;--bg:#0e1522;--card:#151f2e;--navy:#7da1d4;
--cobalt:#7da1d4;--soft:#1a2637;--accent:#7da1d4}}
:root[data-theme="dark"]{--ink:#e7eef9;--muted:#a6b4ca;--line:#2b3a52;--bg:#0e1522;
--card:#151f2e;--navy:#7da1d4;--cobalt:#7da1d4;--soft:#1a2637;--accent:#7da1d4}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--ink);
font:16px/1.55 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif}
.skip{position:absolute;left:-9999px}
.skip:focus{left:12px;top:12px;position:fixed;z-index:9;background:var(--card);
color:var(--ink);padding:10px 14px;border:2px solid var(--cobalt);border-radius:8px}
.wrap{max-width:1200px;margin:0 auto;padding-block:30px;padding-left:16px;padding-right:16px}
h1{font-size:clamp(1.45rem,3.2vw,2.1rem);margin:0 0 .15em;color:var(--navy)}
h2{font-size:clamp(1.05rem,2vw,1.3rem);margin:2em 0 .2em;color:var(--navy)}
.sub{color:var(--muted);margin:0 0 .6em}
.filters{display:flex;flex-wrap:wrap;gap:7px;margin:0 0 22px}
.chip{display:inline-block;padding:3px 11px;border:1px solid var(--line);border-radius:999px;
font-size:.83rem;background:var(--card)}
.chip b{font-weight:600}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(215px,1fr));gap:13px;margin:6px 0 8px}
.card{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:16px 18px}
.card .n{font-size:2.1rem;font-weight:700;color:var(--cobalt);line-height:1.05}
.card .l{font-weight:600;margin:.3em 0 .15em}
.card .d{color:var(--muted);font-size:.89rem}
.note{background:var(--soft);border:1px solid var(--line);border-left:4px solid var(--accent);
border-radius:10px;padding:13px 16px;margin:22px 0;color:var(--ink)}
.scroll{overflow-x:auto;border:1px solid var(--line);border-radius:12px;background:var(--card);
margin-top:.7em}
table{border-collapse:collapse;width:100%;font-size:.91rem;table-layout:fixed}
th,td{text-align:left;padding:10px 12px;border-bottom:1px solid var(--line);vertical-align:top}
th{background:var(--soft);font-weight:600}
td.who{color:var(--muted);font-size:.87rem}
tbody tr:last-child td{border-bottom:none}
a{color:var(--cobalt)}
:focus-visible{outline:3px solid var(--cobalt);outline-offset:2px}
@media (prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}
@media (max-width:560px){.wrap{padding-block:20px}table{font-size:.85rem}
.card .n{font-size:1.8rem}}
"""


def write_page(path, res):
    E = html.escape
    rows = res["rows"]
    adopt = [r for r in rows if r["headline"] == "Adopt"]
    build = [r for r in rows if r["headline"] == "Build first-in-state"]
    held = [r for r in rows if r["headline"] == "Already held"]
    check = [r for r in rows if r["n_teaching"] == 0 and r["n_partial"] > 0]
    P = []
    P.append("<title>CPL opportunities — %s</title>" % E(res["region"]))
    P.append("<style>%s</style>" % PAGE_CSS)
    P.append('<a class="skip" href="#main">Skip to the opportunities</a>')
    P.append('<div class="wrap">')
    P.append("<h1>What CPL could these colleges create or adopt?</h1>")
    P.append('<p class="sub">Jobs in %s, crossed with what each college already teaches '
             "and what already exists in MAP.</p>" % E(res["region"]))

    # the filter that produced this view, stated plainly
    P.append('<div class="filters">')
    seen = []
    for c in res["colleges"]:
        w = res["why"].get(c, "college")
        lab = w if w.startswith("district") or w.startswith("region") else None
        if lab and lab not in seen:
            seen.append(lab)
            P.append('<span class="chip"><b>%s</b></span>' % E(lab))
    for c in res["colleges"]:
        if res["why"].get(c, "college") == "college":
            P.append('<span class="chip">%s</span>' % E(c))
    P.append('<span class="chip">%d colleges in view</span>' % len(res["colleges"]))
    P.append("</div>")

    cards = [(len(adopt), "Could adopt now",
              "A college teaches it and the credit already exists in MAP — it just is not signed up. "
              "Paperwork, not new curriculum."),
             (len(build), "Could build first in the state",
              "A college teaches it and no credit exists anywhere in California."),
             (len(held), "Already held",
              "Teaches it and is already on the exhibit."),
             (len(check), "Worth a look",
              "No matching program, but courses came close.")]
    P.append('<div class="grid">')
    for n, l, d in cards:
        P.append('<div class="card"><div class="n">%d</div><div class="l">%s</div>'
                 '<div class="d">%s</div></div>' % (n, E(l), E(d)))
    P.append("</div>")
    P.append('<div class="note"><strong>Read these as suggestions.</strong> '
             "The matcher compares wording. Faculty supply the curriculum review, so some rows "
             "will be wrong. Each row shows the program and the exhibit behind it so the "
             "college in the room can say yes or no on sight. Faculty decide.</div>")

    P.append('<div id="main">')
    def table(title, lede, items, third_head, third):
        if not items:
            return
        P.append("<h2>%s</h2>" % E(title))
        P.append('<p class="sub">%s</p>' % E(lede))
        P.append('<div class="scroll" role="region" aria-label="%s" tabindex="0"><table>' % E(title))
        P.append('<colgroup><col style="width:27%"><col style="width:9%">'
                 '<col style="width:32%"><col style="width:32%"></colgroup>')
        P.append("<thead><tr><th scope=\"col\">Job</th><th scope=\"col\">Entry level</th>"
                 "<th scope=\"col\">%s</th><th scope=\"col\">%s</th></tr></thead><tbody>"
                 % (E(third_head), "Credit that exists in MAP"))
        for r in items[:60]:
            who = "; ".join(third(r)) or "—"
            ex = "; ".join(r["exhibits"][:2]) or "Nothing in MAP yet"
            edu = (r["education"] or "").replace(" or equivalent", "")
            P.append("<tr><td>%s</td><td class=\"who\">%s</td><td class=\"who\">%s</td>"
                     "<td class=\"who\">%s</td></tr>"
                     % (E(r["occupation"]), E(edu), E(who), E(ex)))
        P.append("</tbody></table></div>")
        if len(items) > 60:
            P.append('<p class="sub">Showing the first 60 of %d — the spreadsheet has them all.</p>'
                     % len(items))

    table("Could adopt now", "The credit already exists. These colleges teach the subject and are "
          "not on the exhibit yet.", adopt, "Colleges that could adopt",
          lambda r: r["could_adopt"])
    table("Could build first in the state", "These colleges teach the subject and no credit for it "
          "exists anywhere in California.", build, "Colleges that teach it",
          lambda r: r["could_build"])
    table("Already held", "Teaching it and already on the exhibit.", held,
          "Colleges already on it", lambda r: r["already_on_it"])
    P.append("</div>")

    P.append("<h2>The colleges in this view</h2>")
    P.append('<div class="scroll" role="region" aria-label="Colleges in this view" tabindex="0"><table>')
    P.append('<colgroup><col style="width:32%"><col style="width:26%"><col style="width:14%">'
             '<col style="width:14%"><col style="width:14%"></colgroup>')
    P.append('<thead><tr><th scope="col">College</th><th scope="col">Why it is here</th>'
             '<th scope="col">Programs</th><th scope="col">Could adopt</th>'
             '<th scope="col">Could build</th></tr></thead><tbody>')
    for c, sm in sorted(res["per_college"].items()):
        P.append("<tr><td>%s</td><td class=\"who\">%s</td><td>%d</td><td>%d</td><td>%d</td></tr>"
                 % (E(c), E(res["why"].get(c, "college")), sm["n_programs"],
                    sm["adopt_now"], sm["build"]))
    P.append("</tbody></table></div>")
    P.append('<div class="note" style="margin-top:26px"><strong>%s</strong> %s</div>'
             % (E(ACCURACY_HEAD), E(ACCURACY_BODY)))
    P.append('<p class="sub" style="margin-top:14px">Built %s · CCCCO COCI programs and course '
             "catalog · MAP statewide exhibits · occupation list as supplied · MAP@rccd.edu</p>"
             % datetime.date.today().isoformat())
    P.append("</div>")
    with open(path, "w", encoding="utf-8") as fh:
        fh.write("".join(P))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--college", action="append", default=[],
                    help="repeatable; one or many")
    ap.add_argument("--district", action="append", default=[],
                    help="repeatable; expands to every college in the district")
    ap.add_argument("--region", default=None,
                    help="our internal ~9-way proximity macro-region, from the "
                         "fire/electrical domain map. For a Strong Workforce "
                         "consortium use --swp-region: the two disagree (Bay Area "
                         "is 23 here against the consortium's 28).")
    ap.add_argument("--swp-region", default=None,
                    help="a Strong Workforce consortium, by code (Bay, CVML, FN, GS, "
                         "IE/D, LA, OC, SCC, SD/I) or name. Expands to every member "
                         "college from kb/reference/swp_region_roster.json.")
    ap.add_argument("--occupations", required=True)
    ap.add_argument("--region-label", default="the region")
    ap.add_argument("--occ-region", default=None,
                    help="region code to filter a multi-region occupation file "
                         "(Bay, CVML, FN, GS, IE/D, LA, OC, SCC, SD/I)")
    ap.add_argument("--slug", required=True)
    a = ap.parse_args()

    R, _ = make_resolver()
    colleges, why = select_colleges(a.college, a.district, a.region, R, a.swp_region)
    if not colleges:
        raise SystemExit("Select at least one --college, --district, --region or --swp-region.")

    res = build(colleges, a.occupations, a.region_label, why, a.occ_region)
    date = datetime.date.today().isoformat()
    out = os.path.join(ROOT, "kb/regional_cpl_out", f"{date}-{a.slug}")
    os.makedirs(out, exist_ok=True)
    xlsx = os.path.join(out, f"{date.replace('-', '')}_{a.slug}_CPL_Opportunities.xlsx")
    # ⚠️ THE DEPENDENCY-FREE OUTPUTS GO FIRST, AND THE WORKBOOK LAST. The build
    # above is the expensive part (~10 s for 28 colleges); write_workbook is
    # the only step that needs a third-party library, and while it ran first a
    # machine without openpyxl threw the ENTIRE run away — page, handout and the
    # receipt included, none of which need it. Measured 2026-09-17.
    page = os.path.join(out, f"{a.slug}_cpl_opportunities.html")
    write_page(page, res)
    with open(os.path.join(out, "crosswalk.json"), "w", encoding="utf-8") as fh:
        json.dump(dict(_generated_at=datetime.datetime.now().isoformat(timespec="seconds"),
                       _generated_by="kb/_build_regional_cpl_opportunity.py",
                       _sources=source_days(), **res),
                  fh, indent=1, ensure_ascii=False)
    # ⚠️ THE HANDOUT READS THE WORKBOOK, so the workbook goes BEFORE it and AFTER
    # the two that need nothing. Ordering the workbook dead last broke the handout
    # outright (FileNotFoundError, measured 2026-09-17) — "dependency-free output
    # first" means ordering by what can fail, and the handout depends on the very
    # step that can. A missing openpyxl now costs the workbook and the handout's
    # download button, never the page or the receipt.
    try:
        write_workbook(xlsx, res)
    except ImportError as e:
        xlsx = None
        print("workbook skipped (%s). The page and receipt are written; the handout "
              "loses only its download button." % e)
    hand = os.path.join(out, f"{a.slug}_handout.html")
    write_handout(hand, res, xlsx)
    adopt = sum(1 for r in res["rows"] if r["headline"] == "Adopt")
    build_n = sum(1 for r in res["rows"] if r["headline"] == "Build first-in-state")
    print(f"{len(colleges)} colleges | {res['n_occupations']} occupations | "
          f"adopt {adopt} · build first-in-state {build_n}")
    if xlsx: print(xlsx)
    print(page); print(hand)
    return 0



# ── the handout ──────────────────────────────────────────────────────────────
# Ashley's format, taken from the Cal-JAC Credit Opportunities guide (7.2026):
# a college heading carrying its own counts, then rows grouped by the thing the
# credit attaches to. One self-contained file — print it, or attach it to mail.
HANDOUT_CSS = """
:root{--ink:#11223a;--muted:#55637a;--line:#c9d6e8;--bg:#f4f7fb;--card:#ffffff;
--navy:#002f6d;--cobalt:#0047ab;--soft:#eef3fa;--gold:#f5a800;--measure:none}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--ink);
font:15px/1.5 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif}
.sheet{max-width:1020px;margin:0 auto;background:var(--card);
padding-block:0;padding-left:0;padding-right:0}
.masthead{display:flex;align-items:center;justify-content:space-between;gap:20px;
flex-wrap:wrap;padding:22px 30px 18px;border-bottom:3px solid var(--navy)}
.masthead img.cpl{height:46px;width:auto;max-width:100%}
.masthead img.seal{height:62px;width:auto}
.partner{font-size:.68rem;letter-spacing:.16em;color:var(--muted);
text-transform:uppercase;margin:0 0 6px}
.inner{padding:24px 30px 34px}
h1{font-size:1.6rem;margin:0 0 .3em;color:var(--navy);line-height:1.2}
.lede{color:var(--ink);margin:0 0 18px;max-width:var(--measure,none)}
.toolbar{display:flex;gap:10px;flex-wrap:wrap;margin:0 0 22px}
.btn{font:inherit;font-weight:600;padding:9px 16px;border-radius:8px;
border:1px solid var(--navy);background:var(--navy);color:#fff;cursor:pointer;
text-decoration:none;display:inline-block}
.btn.alt{background:var(--card);color:var(--navy)}
.btn:hover{background:var(--cobalt);border-color:var(--cobalt);color:#fff}
.summary{display:flex;gap:26px;flex-wrap:wrap;padding:14px 18px;background:var(--soft);
border:1px solid var(--line);border-radius:10px;margin:0 0 24px}
.summary div{min-width:120px}
.summary .n{font-size:1.6rem;font-weight:700;color:var(--navy);line-height:1.1}
.summary .l{font-size:.82rem;color:var(--muted)}
.college{margin:26px 0 0;break-inside:avoid}
.college h2{display:flex;justify-content:space-between;align-items:baseline;gap:14px;
flex-wrap:wrap;font-size:1.02rem;letter-spacing:.06em;text-transform:uppercase;
color:var(--navy);margin:0 0 .35em;padding-bottom:7px;border-bottom:2px solid var(--gold)}
.college h2 .counts{font-size:.76rem;letter-spacing:.09em;color:var(--muted);
font-weight:600;white-space:nowrap}
.band{font-size:.72rem;letter-spacing:.13em;text-transform:uppercase;font-weight:700;
color:var(--navy);background:var(--soft);padding:6px 10px;margin:14px 0 0;
border-left:3px solid var(--cobalt)}
table{border-collapse:collapse;width:100%;font-size:.88rem;table-layout:fixed}
th,td{text-align:left;padding:7px 10px;border-bottom:1px solid var(--line);vertical-align:top}
th{font-size:.7rem;letter-spacing:.09em;text-transform:uppercase;color:var(--muted);
font-weight:700}
td.q{color:var(--muted)}
.note{border:1px solid var(--line);border-left:4px solid var(--gold);background:var(--soft);
border-radius:8px;padding:12px 15px;margin:22px 0 0}
.foot{margin:26px 0 0;padding-top:14px;border-top:1px solid var(--line);
color:var(--muted);font-size:.82rem}
a{color:var(--cobalt)}
:focus-visible{outline:3px solid var(--cobalt);outline-offset:2px}
@media (max-width:620px){.inner,.masthead{padding-left:16px;padding-right:16px}
h1{font-size:1.32rem}table{font-size:.82rem}}
@media print{
  @page{margin:0.45in}
  body{background:#fff;font-size:10.5pt}
  .sheet{max-width:none}
  .toolbar,.skip{display:none!important}
  .masthead{padding:0 0 10px}
  .inner{padding:12px 0 0}
  .college,tr,.band{break-inside:avoid}
  .college h2{break-after:avoid}
  thead{display:table-header-group}
  a{text-decoration:none;color:var(--ink)}
}
"""


def write_handout(path, res, xlsx_path):
    E = html.escape
    logos = jload("kb/reference/handout_logos.json")
    # The workbook is EMBEDDED as the handout's download button. Without it the
    # handout still stands on its own, so a missing one drops the button rather
    # than the page.
    xb64, xname = "", ""
    if xlsx_path and os.path.exists(xlsx_path):
        with open(xlsx_path, "rb") as fh:
            xb64 = base64.b64encode(fh.read()).decode()
        xname = os.path.basename(xlsx_path)

    adopt = [r for r in res["rows"] if r["headline"] == "Adopt"]
    build = [r for r in res["rows"] if r["headline"] == "Build first-in-state"]
    by_college = defaultdict(lambda: {"adopt": [], "build": []})
    for r in adopt:
        for c in r["could_adopt"]:
            by_college[c]["adopt"].append(r)
    for r in build:
        for c in r["could_build"]:
            by_college[c]["build"].append(r)

    P = ["<title>CPL Credit Opportunities — %s</title>" % E(res["region"]),
         "<style>%s</style>" % HANDOUT_CSS, '<div class="sheet">']
    P.append('<div class="masthead"><div>'
             '<p class="partner">In partnership with the</p>'
             '<img class="cpl" alt="California Community Colleges Credit for Prior Learning Initiative" '
             'src="data:image/png;base64,%s"></div>'
             '<img class="seal" alt="California Community Colleges Chancellor\'s Office seal" '
             'src="data:image/png;base64,%s"></div>' % (logos["cpl"], logos["seal"]))
    P.append('<div class="inner">')
    P.append("<h1>CPL Credit Opportunities — %s</h1>" % E(res["region"]))
    P.append('<p class="lede">This guide maps the occupations %s needs to the courses these '
             "colleges already teach, and shows where Credit for Prior Learning can be adopted "
             "from an existing MAP exhibit or built for the first time in California.</p>"
             % E(res["region"]))
    P.append('<div class="toolbar">'
             '<button class="btn" type="button" onclick="window.print()">Print or save as PDF</button>'
             + ('<a class="btn alt" download="%s" href="data:application/vnd.openxmlformats-officedocument'
                '.spreadsheetml.sheet;base64,%s">Download the spreadsheet</a>' % (E(xname), xb64)
                if xb64 else "")
             + '</div>')
    P.append('<div class="summary">'
             '<div><div class="n">%d</div><div class="l">Colleges</div></div>'
             '<div><div class="n">%d</div><div class="l">Ready to adopt</div></div>'
             '<div><div class="n">%d</div><div class="l">First in the state</div></div>'
             '<div><div class="n">%d</div><div class="l">Occupations reviewed</div></div></div>'
             % (len(res["colleges"]), len(adopt), len(build), res["n_occupations"]))

    for col in sorted(by_college):
        blk = by_college[col]
        P.append('<div class="college"><h2>%s<span class="counts">%d TO ADOPT &nbsp;·&nbsp; '
                 "%d TO BUILD</span></h2>" % (E(col), len(blk["adopt"]), len(blk["build"])))
        for key, label in (("adopt", "Adopt — the credit already exists in MAP"),
                           ("build", "Build — first in California")):
            items = blk[key]
            if not items:
                continue
            P.append('<p class="band">%s</p>' % E(label))
            head3 = "MAP exhibit to adopt" if key == "adopt" else "Your courses that carry it"
            P.append('<table><colgroup><col style="width:26%"><col style="width:30%">'
                     '<col style="width:44%"></colgroup><thead><tr>'
                     '<th scope="col">Occupation</th><th scope="col">' + E(head3) + '</th>'
                     '<th scope="col">Your courses and units</th></tr></thead><tbody>')
            for r in sorted(items, key=lambda z: z["occupation"].lower())[:25]:
                mid = ("; ".join(r["exhibits"][:2]) if key == "adopt"
                       else "No exhibit exists in California") or "—"
                crs = r.get("courses", {}).get(col) or r["evidence"].get(col) or []
                cell = "<br>".join(E(c) for c in crs[:4]) or "—"
                P.append('<tr><td>' + E(r["occupation"]) + '</td><td class="q">' + E(mid)
                         + '</td><td class="q">' + cell + "</td></tr>")
            P.append("</tbody></table>")
            if len(items) > 25:
                P.append('<p class="q" style="font-size:.82rem;margin:.5em 0 0">'
                         "and %d more in the spreadsheet</p>" % (len(items) - 25))
        P.append("</div>")

    P.append('<div class="note"><strong>%s</strong> The matches compare course and occupation '
             "wording. %s</div>" % (E(ACCURACY_HEAD), E(ACCURACY_BODY)))
    P.append('<p class="foot">Built %s · Sources: CCCCO COCI program and course catalogs, MAP '
             "statewide exhibits, and the regional occupation list · Questions: MAP@rccd.edu</p>"
             % datetime.date.today().isoformat())
    P.append("</div></div>")
    with open(path, "w", encoding="utf-8") as fh:
        fh.write("".join(P))

if __name__ == "__main__":
    sys.exit(main())
