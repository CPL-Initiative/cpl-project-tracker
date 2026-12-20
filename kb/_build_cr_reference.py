#!/usr/bin/env python3
"""Build the COMMON CR REFERENCE worklist — a curation queue, not a merge engine.

WHY THIS EXISTS
---------------
Sam, 2026-08-13:

    "we should have a Common CR Reference just as we have pretty well developed
     CER, CSR, and the beginnings of a CCR."

and the ruling that governs the matching:

    "CID is only one factor in determining common CR references. Similar to the
     CCR, we take into account matching factors like title, course name and
     number, course description, subject, etc."

`docs/common_cr_reference_scope.md` measured what automation can actually reach
against those factors, and the answer is the reason this file emits a WORKLIST
rather than a set of merges:

    rung 1  published statewide set        351 lines / 134 credentials
    rung 2  C-ID declared on the line      36 of those 351
    rung 3  CCR course identity (gated)    40 strings
    rung 4  twin merge (mechanical)        ~160
    rung 5  title/description similarity   0 — suggestions only, never merges

**Roughly 90% of the 2,344 distinct strings is curator judgement**, because
*Racial Issues and the Police*, *Community Relations* and *Community and the
Justice System* are one POST topic in three unrelated sets of words. No string
metric reaches that; a reference does. So the deliverable is the queue, ranked
by how much each decision is worth, with the automated rungs pre-applied and
labelled — and the curator supplies the other nine tenths.

SCOPE: GLOBAL, WITH A SPLIT AFFORDANCE (Sam, 2026-08-13)
-------------------------------------------------------
Asked whether the reference is global or per-credential, Sam chose **global**:
one canonical vocabulary, the credential shown as context, and a curator able to
split a string per-credential where the meaning genuinely differs.

The measurement behind the choice: 407 strings (17%) span more than one
credential but carry **45% of all articulation rows**, and in the cases that
matter the same wording genuinely IS the same recommendation —
`3-4 hours in Introduction to Flux Cored Arc Welding (FCAW)` appears under ten
different AWS/ASME credentials and means one thing in all ten.

⚠️ The handoff into this build said "the top strings span up to 61 credentials,
and that is where the value is." That is backwards, and it is worth recording
because it would have mis-ranked the queue: the 61-credential string is
`3 hours in Elective Course Credits` — 61 credentials, 61 rows, **one college**.
It is a placeholder, not a topic. Ranking by *credentials spanned* would have
put the least useful string in the corpus at the top of the worklist. Ranking by
COLLAPSE VALUE (wordings × colleges affected) sinks it to zero without needing a
special case, which is why that is the ranking rule below.

GROUPING IS BY KEY, NEVER BY SIMILARITY CHAINING
------------------------------------------------
Scope §3: merges must be pairwise and gated, **never transitive** — 164 rec
strings bridge ≥2 course identities, so connected components over "shares a
course identity" would chain `AJ 110` ↔ *Community Relations* ↔ `AJ 160` and
blob Intro to AJ, Community Relations and Physical Training into one reference.

Every automated rung here groups by an explicit KEY (a published line, a C-ID, a
course identity inside a single-course credential, an identical normalised topic
string). None of them chains through pairwise similarity. Rung 5 — the only
similarity signal — never groups at all; it is emitted as a suggestion hanging
off a group for a curator to accept or ignore.

THE CURATORS' DECISIONS ARE READ LIVE (Sam, 2026-12-18)
-------------------------------------------------------
Sam cleared the whole review queue in `public.cr_reference_decisions` (1,931
confirmed rows and one split). Each build reads that table live, Range-paginated
(Rule 10 b), and applies his final rules (cpl_memory
`r-common-cr-reference-final-rules-sam-2026-12-18`):

  1. One title form: "Community and the Justice System (C-ID AJ 160) (3 units)".
     An hour lead ("3 hours in") moves to the end as units, 1:1, the way
     unit_range_name() words it; a C-ID sits in parentheses after the title and
     before the units; a literal "NULL" C-ID is no C-ID.
  2. The same learning under several local departments is one CR with a
     primary and secondary (cross-listed) subjects, as each confirmed row's
     note records them. Different learning stays separate CRs. The split row
     names the confirmed rows that replace it (four HIST exams).
  3. A group whose local subject codes the confirmed decisions map 100% to one
     common subject takes that subject, over the phrase families.

No decision is baked into this file or the repo. A failed or empty read stops
the build with an error and writes nothing, so a daily run never publishes a
worklist that silently dropped the curators' work. For a local run, pass a
snapshot taken through the Supabase MCP tool (never committed):

    python3 kb/_build_cr_reference.py --decisions /path/to/snapshot.json

Run from repo root:  python3 kb/_build_cr_reference.py   (SUPABASE_SERVICE_KEY set)
Reads:  kb/peer_articulations_payload.json   (built by _build_peer_articulations.py)
        kb/credential_recs.json              (built by _build_credential_recs.py)
        public.cr_reference_decisions        (live, or --decisions SNAPSHOT)
Writes: kb/cr_reference_worklist.json
"""
import json
import os
import re
import sys
import time
import collections
import urllib.parse
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PEERS = os.path.join(ROOT, "kb", "peer_articulations_payload.json")
CREDS = os.path.join(ROOT, "kb", "credential_recs.json")
CIDS = os.path.join(ROOT, "kb", "reference", "cid_descriptors.json")
CCNS = os.path.join(ROOT, "kb", "reference", "ccn_courses.json")
OUT = os.path.join(ROOT, "kb", "cr_reference_worklist.json")
# The live decisions, as the Commons card reads them (kb/_build_commons_status.py CR_LIVE, #3447 item 2): written from
# the same live read as the worklist, with only the columns CR_LIVE_KEYS allows, never who saved a decision.
LIVE_OUT = os.path.join(ROOT, "kb", "status", "cr_decisions_live.json")
LIVE_KEYS = ("group_key", "decision", "members", "excluded", "updated_at")

# ── THE NAMING CASCADE (Sam, 2026-08-13) ───────────────────────────────────
#
#   "as is the procedure with CCR, when there is a C-ID or CCN title and number,
#    we go with that for the Common CR Reference (CCRR). Once we get M-IDs in
#    good shape, those will rule as well — third in the cascade."
#
# So the CCRR's NAME is not the most popular freehand wording when an official
# identity exists — it is that identity's official title and number. This is the
# CCR's own §10 precedence (CCN > C-ID > M-ID > Unified) transposed onto
# recommendations, which is exactly what "as is the procedure with CCR" asks for.
#
#   1. CCN   — AB1111 Common Course Number, the newest and most authoritative
#   2. C-ID  — ASCCC-approved descriptor
#   3. M-ID  — GATED OFF (see below)
#   4. the published statewide line
#   5. the wording the most colleges actually wrote
#
# ⚠️ M-ID IS WIRED BUT DISABLED. Sam's condition is "once we get M-IDs in good
# shape", and Rule 7 says the M-ID layer is AI-assisted STAGING, not yet
# faculty-published — re-mints are still permitted, so an M-ID chosen as a
# public canonical name today could be re-keyed tomorrow. Flip this to True in
# the same change that declares the M-ID layer faculty-published; the rung is
# already implemented and tested below.
MID_RULES = False

CID_TITLES, CCN_TITLES = {}, {}

# An official identity only names the group when the group resolves to exactly
# ONE of them. The course↔rec-line pairing is denormalised wherever it is
# multi-line (scope §3: of the (credential, course) pairs touching >1 line, ZERO
# have differing college sets), so a group spanning several identities cannot
# safely borrow any one of their names.
def load_official():
    cid, ccn = {}, {}
    if os.path.exists(CIDS):
        for d in load(CIDS, "C-ID descriptors").get("descriptors") or []:
            if d.get("descriptor") and d.get("title"):
                cid[d["descriptor"].strip().upper()] = d["title"].strip()
    if os.path.exists(CCNS):
        for c in load(CCNS, "CCN courses").get("courses") or []:
            if c.get("ccn") and c.get("title"):
                ccn[c["ccn"].strip().upper()] = c["title"].strip()
    return cid, ccn

# ── The shape: "<units-expr> <unit-word> in <topic>" ────────────────────────
# 2,323 of 2,344 distinct strings (99.1%) fit this strictly; the 21 misses are
# all RANGE units (3-4 hours, 3 or 4 hours, 3 to 4 hours), so with range parsing
# the shape holds at 100%. Both halves matter: the units expression is
# mechanical and the topic is the freehand part that needs curation.
_NUM = r"\d+(?:\.\d+)?"
_RANGE = rf"{_NUM}(?:\s*(?:-|–|—|to|or)\s*{_NUM})?"
SHAPE_RE = re.compile(
    rf"^\s*(?P<units>{_RANGE})\s*(?P<word>hours?|units?|credits?|semester\s+units?)\s+in\s+(?P<topic>.+?)\s*$",
    re.IGNORECASE,
)

# Abbreviation folds ONLY. Deliberately NOT level folds: `Introduction` must
# never fold into `Advanced` — that pair is a real distinction in this data
# (Introduction to FCAW vs Advanced FCAW are separate recommendations under the
# same welding credentials), and it is the CCR's `level` safety screen.
# The table lives in kb/title_abbreviations.json, which commons_assist.js reads too, so the build and the page
# fold titles the same way (Commons views retirement plan, P0.4).
def _load_abbrev_folds():
    with open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "title_abbreviations.json"), encoding="utf-8") as fh:
        return [(re.compile(f["pattern"], re.I), f["replace"]) for f in json.load(fh)["folds"]]


ABBREV_FOLDS = _load_abbrev_folds()

# CCR safety screens, carried over verbatim because they earned themselves
# there. A group whose members disagree on any of these is held as a
# SUGGESTION rather than an automatic merge, however well the key matches.
SCREENS = {
    "level": re.compile(r"\b(introduction|introductory|advanced|intermediate|beginning|elementary|basic)\b", re.I),
    "honors": re.compile(r"\b(honors?|honours?)\b", re.I),
    "lab": re.compile(r"\b(lab|laboratory)\b", re.I),
    "sport": re.compile(r"\b(baseball|basketball|football|soccer|softball|volleyball|swimming|track|tennis|golf|wrestling)\b", re.I),
    "gender": re.compile(r"\b(men'?s|women'?s|male|female)\b", re.I),
}


def parse_rec(s):
    """Split a credit_rec into (units_lo, units_hi, unit_word, topic).

    Returns units as floats so `3 hours` and `3.0 hours` compare equal — that
    pair is real and common (`3 hours in Community Relations` has 293 rows,
    `3.0 hours in Community Relations` has 122) and they are plainly the same
    recommendation. A string that does not fit the shape keeps its whole text
    as the topic rather than being dropped.
    """
    m = SHAPE_RE.match(s or "")
    if not m:
        return (None, None, None, (s or "").strip())
    raw = m.group("units")
    nums = [float(n) for n in re.findall(_NUM, raw)]
    lo = nums[0] if nums else None
    hi = nums[-1] if nums else None
    word = re.sub(r"\s+", " ", m.group("word").strip().lower())
    word = re.sub(r"s$", "", word)  # hours→hour, units→unit
    return (lo, hi, word, m.group("topic").strip())


def fold_abbrev(topic):
    """Expand abbreviations. Shared by the key AND the safety screens.

    ⚠️ These MUST share it. The screens originally ran on the raw topic, so
    `Intro to Administration of Justice` read as level-absent while
    `Introduction to Administration of Justice` read as level-present; they
    disagreed, and the level screen blocked the single highest-value merge in
    the corpus (5 wordings across 26 colleges) — the abbreviation fold was
    silently undone by the screen that ran before it. A normalisation and the
    screens that judge it have to see the same text.
    """
    t = (topic or "").lower()
    for rx, rep in ABBREV_FOLDS:
        t = rx.sub(rep, t)
    return t


def topic_key(topic):
    """Aggressive normalisation of the topic half — units already discarded.

    This is the rung-4 twin-merge key. Measured collapse on the full corpus:
    2,344 → 2,183 (6.9%). That number is the whole argument for this being a
    curation workbench: throwing units away entirely and folding the commonest
    abbreviations still collapses under 7%.
    """
    t = fold_abbrev(topic)
    t = re.sub(r"\(.*?\)", " ", t)          # trailing acronym parentheticals
    t = re.sub(r"[^a-z0-9]+", " ", t)       # punctuation → space
    t = re.sub(r"\b(the|a|an|of|for|to|in|and)\b", " ", t)  # structural words
    t = re.sub(r"\s+", " ", t).strip()
    return t


def _squash(text):
    """The topic key's distinct words, joined in the order they were written.

    Deterministic by construction: a set's iteration order changes with the
    hash seed from one run to the next, and a comparison built on one made the
    daily rebuild disagree with itself."""
    return "".join(dict.fromkeys(topic_key(text).split()))


def screen_profile(topic):
    """Which safety screens a topic trips, as a comparable signature.

    Runs on the ABBREVIATION-FOLDED topic so `Intro` and `Introduction` are
    judged as the same level — see fold_abbrev().
    """
    t = fold_abbrev(topic)
    return {name: bool(rx.search(t)) for name, rx in SCREENS.items()}


def screens_agree(profiles):
    """True when every member trips the same screens."""
    if not profiles:
        return True
    first = profiles[0]
    return all(p == first for p in profiles[1:])


# ── A group whose units vary is named by topic and range (Sam, 2026-09-29) ──
# Units never split an identity (Sam, 2026-09-27): a merge that joins wordings
# whose units differ keeps one identity and shows the range it joins, his form
# *Orienteering (1–3 units)*. A group named by a wording stated that wording's
# one figure — "3 or 4 hours in Engine Performance" over wordings at 2, 3 or 4,
# 4 and 5 units — so card 13 of his sheet of 2026-09-29 names it by topic and
# range instead: "Engine Performance (2–5 units)".
#
# The range reads units_lo/units_hi the way cr_reference.js unitRange() does,
# so the name and the line beside it agree; tests/cr_reference.test.js compares
# the two on every renamed group.
#   · A wording that states no figure neither widens nor narrows the range.
#   · Equal ends state one figure, "(3 units)", or "(1 unit)". Under
#     `units_differ` that cannot happen today, since two distinct unit pairs
#     always span two figures; the rule is written down for the day it can.
#   · The word is "units", Sam's form, whatever the wording said (every member
#     of a varying group in the 2026-09-29 corpus writes "hours").
#   · A figure of 0 reads as NONCREDIT (sheet 4, card 3, Sam, 2026-09-29: "Read 0
#     as noncredit"). It never opens a range: *Oral Radiology* joins a 0-hour and
#     a 2-hour wording and reads "(2 units or noncredit)", where it read "(0–2
#     units)" — a range starting at 0 read as a course that may carry no credit.
#     A group whose wordings state only 0 reads "(noncredit)". Ten wordings in
#     the 2026-09-29 corpus; each comes from one college.
def _figure(x):
    """A unit figure the way the tab prints it: 3.0 → "3", 1.5 → "1.5"."""
    x = float(x)
    return str(int(x)) if x.is_integer() else repr(x)


def _figures(members):
    """(the figures above 0 the members state, whether any states 0)."""
    vals = [v for m in members for v in (m.get("units_lo"), m.get("units_hi")) if v is not None]
    return [v for v in vals if v > 0], any(v == 0 for v in vals)


def states_only_zero(members):
    """True when the members state a figure and every figure is 0: the group
    reads "(noncredit)" (card 3)."""
    credit, zero = _figures(members)
    return zero and not credit


def unit_range_label(members):
    """The range as the tab words it, "2–5 units", from the members' own
    figures, low to high; None when no member states a figure. A figure of 0
    reads as noncredit and never opens the range (card 3): "2 units or
    noncredit", or "noncredit" alone. cr_reference.js unitRange() is the same
    rule."""
    credit, zero = _figures(members)
    if not credit:
        return "noncredit" if zero else None
    lo, hi = min(credit), max(credit)
    fig = _figure(lo) if lo == hi else _figure(lo) + "–" + _figure(hi)
    fig += " unit" if lo == hi == 1 else " units"
    return fig + " or noncredit" if zero else fig


def unit_range_name(wording, members):
    """Name a group by its topic and range: the wording's unit lead stripped by
    the shape parse_rec() reads, then the range its members join. A wording
    that does not fit the shape keeps its whole text as the topic."""
    label = unit_range_label(members)
    if not label:
        return wording
    return "%s (%s)" % (parse_rec(wording)[3], label)


def chosen_name(name, matched_title):
    """A group named by a matched common title (C-ID, CCN, M-ID) says "and" where that title prints "&" (Sam's
    Commons ruling D8, 2026-12-16, the 27 matched titles). A name taken from the colleges' own wording keeps its
    text, as do a member's wording and a curator's decision. A C-ID's X suffix stays (D7)."""
    if not (matched_title and name and "&" in name):
        return name
    return re.sub(r"\s*&\s*", " and ", name).strip()


# ── Sam's final rules (2026-12-18): the title form, a NULL C-ID ─────────────
# "Community and the Justice System (C-ID AJ 160) (3 units)": the title, any
# C-ID in parentheses after it, then the units in parentheses at the end. An
# hour lead moves to the end 1:1, the way unit_range_label() words a figure:
# "(1 unit)", "(3 units)", "(1.5 units)", "(noncredit)". A "NULL" C-ID, which
# the source data carries as a literal string, is no C-ID.
def no_null(x):
    """The id, or None for a blank or a literal "NULL"."""
    x = (x or "").strip()
    return None if not x or x.upper() == "NULL" else x


# An official id as this data writes it: "AJ 160", "FIRE 120 X", "BIOT 101 B X",
# "AG-AB 108", "ENGL C1000". Never "CSU GE E" (no number), which is a wording.
OFFICIAL_ID = r"[A-Z]{2,5}(?:-[A-Z]{2,3})? C?\d{2,4}[A-Z]{0,2}(?: [A-Z0-9]{1,4})*"
DASH_NAME_RE = re.compile(rf"^(?P<id>{OFFICIAL_ID}|NULL)\s+[—–-]\s+(?P<title>.+)$")
UNITS_TAIL_RE = re.compile(r"\((?:noncredit|\d+(?:\.\d+)?(?:\s*[–-]\s*\d+(?:\.\d+)?)? units?(?: or noncredit)?)\)\s*$")
CID_PAREN_RE = re.compile(r"\s*\((?:C-ID|CCN)\s+NULL\)", re.I)


def id_system(official_id):
    """"CCN" for an AB 1111 Common Course Number, else "C-ID"."""
    return "CCN" if (official_id or "").strip().upper() in CCN_TITLES else "C-ID"


def official_name(title, official_id, system=None):
    """"Title (C-ID AJ 160)": the title, then its id in parentheses."""
    oid = no_null(official_id)
    if not oid:
        return title
    return "%s (%s %s)" % (title.strip(), system or id_system(oid), oid)


def format_title(name, members=()):
    """One reference name in Sam's form (2026-12-18). `members` are the wordings
    the name covers ({units_lo, units_hi} each); their range supplies the units
    when the name states none of its own. Idempotent: a name already in the form
    comes back unchanged."""
    s = CID_PAREN_RE.sub("", (name or "").strip())
    if not s:
        return s
    lo, hi, _, topic = parse_rec(s)
    if lo is not None:
        # "3 hours in 2D Design": the wording's own figure, unless the members
        # join a wider range (units never split an identity).
        units = unit_range_label(members) if members else None
        units = units or unit_range_label([{"units_lo": lo, "units_hi": hi}])
        s = topic
    else:
        units = None
    m = DASH_NAME_RE.match(s)
    if m:
        s = official_name(m.group("title"), m.group("id"))
    if UNITS_TAIL_RE.search(s):
        return s
    units = units or (unit_range_label(members) if members else None)
    return "%s (%s)" % (s, units) if units else s


def wording_units(rec):
    """{units_lo, units_hi} of one wording, for format_title()'s members."""
    lo, hi, _, _ = parse_rec(rec)
    return {"units_lo": lo, "units_hi": hi}


# ── The decisions, live (Sam, 2026-12-18) ─────────────────────────────────
SUPABASE_URL = os.environ.get("SUPABASE_URL", "https://hvuwhnbuahrtptokpqfh.supabase.co").rstrip("/")
DECISIONS_TABLE = "cr_reference_decisions"
DECISION_COLUMNS = "group_key,decision,canonical,members,excluded,note,updated_at"
PAGE = 1000


class DecisionsReadFailed(RuntimeError):
    """The live read of cr_reference_decisions failed or came back empty. The
    build stops: a worklist without the curators' decisions is never written."""


def fetch_decisions_live(url=None, key=None, page=PAGE, opener=None):
    """Every row of cr_reference_decisions, Range-paginated (Rule 10 b), with
    two retries on a transient failure. Raises DecisionsReadFailed on a missing
    key, a failed page, a non-list answer or an empty table: the queue was
    cleared to 1,932 rows, so zero rows is a read RLS filtered, not a truth."""
    url = (url or SUPABASE_URL).rstrip("/")
    key = key if key is not None else os.environ.get("SUPABASE_SERVICE_KEY")
    opener = opener or urllib.request.urlopen
    if not key:
        raise DecisionsReadFailed("SUPABASE_SERVICE_KEY is not set, so cr_reference_decisions cannot be read "
                                  "(pass --decisions SNAPSHOT for a local run)")
    out, start = [], 0
    while True:
        qs = urllib.parse.urlencode({"select": DECISION_COLUMNS, "order": "group_key"})
        req = urllib.request.Request("%s/rest/v1/%s?%s" % (url, DECISIONS_TABLE, qs), headers={
            "apikey": key, "Authorization": "Bearer " + key, "Accept": "application/json",
            "Range-Unit": "items", "Range": "%d-%d" % (start, start + page - 1)})
        for attempt in range(3):
            try:
                with opener(req, timeout=30) as r:
                    rows = json.load(r)
                break
            except Exception as e:  # noqa: BLE001 — any failure is a failed read
                if attempt == 2:
                    raise DecisionsReadFailed("reading %s rows %d+ failed: %s" % (DECISIONS_TABLE, start, e)) from e
                time.sleep(2 * (attempt + 1))
        if not isinstance(rows, list):
            raise DecisionsReadFailed("%s answered %r, not a list of rows" % (DECISIONS_TABLE, str(rows)[:200]))
        out.extend(rows)
        if len(rows) < page:
            break
        start += page
    if not out:
        raise DecisionsReadFailed("%s read returned 0 rows; refusing to build a worklist without the decisions"
                                  % DECISIONS_TABLE)
    return out


def load_decisions(snapshot=None, **live):
    """The decision rows: from a local snapshot ({"rows": [...]} or a list),
    else live. Raises DecisionsReadFailed, never returns an empty list."""
    if snapshot:
        try:
            with open(snapshot, encoding="utf-8") as fh:
                d = json.load(fh)
        except (OSError, ValueError) as e:
            raise DecisionsReadFailed("cannot read the decisions snapshot %s: %s" % (snapshot, e)) from e
        rows = d.get("rows") if isinstance(d, dict) else d
        if not rows:
            raise DecisionsReadFailed("the decisions snapshot %s holds no rows" % snapshot)
        return rows
    return fetch_decisions_live(**live)


# ── Primary and secondary subjects, as each confirmed row's note records them
# The notes are written by people and COBIx across three months, so the forms
# vary; each is matched here and nowhere else. The latest " | " segment that
# names a subject wins, since a later ruling is appended after an earlier one.
# A labeled form ("Primary subject:", "Subject:", "subject confidence (",
# "secondary", "cross-listed") is taken as written, since a person named it
# (Human Services Seminar is HUMS). An unlabeled form, "(ARTH, 89%",
# "— BIOL" or "confirmed AUTO", counts only when the code is a common subject the repo knows
# (`known`), so a stray capitalized word never reads as a subject.
_S4 = r"([A-Z]{4})"
_LIST = r"([A-Z]{4}(?:\s*(?:,|/|&|\band\b)\s*[A-Z]{4})*)"
NOTE_PRIMARY = re.compile(r"(?i:primary)(?:\s+(?i:subject))?\s*:?\s*" + _S4
                          + r"(?:[^|]*?(?i:secondary)(?:\s+(?i:subjects?))?\s*:?\s*" + _LIST + ")?")
NOTE_CROSS = re.compile(r"(?i:cross-listed)\s+" + _LIST)
NOTE_SINGLE = [   # (pattern, labeled)
    (re.compile(r"\b(?i:subject):\s*" + _S4 + r"\b"), True),
    (re.compile(r"(?i:subject confidence)\s*\(" + _S4 + r"\b"), True),
    (re.compile(r"\(" + _S4 + r",?\s+\d+%"), False),
    (re.compile(r"— " + _S4 + r"\b"), False),
    (re.compile(r"\b(?i:confirmed)\s+" + _S4 + r"\b"), False),
]


def _codes(text):
    return re.findall(r"[A-Z]{4}", text or "")


def note_subjects(note, known=None):
    """{"primary": SUBJ4, "secondary": [SUBJ4, ...]} as the note records it, or
    None when it names no subject. `known` (a set) gates the unlabeled forms;
    None takes every four-letter code."""
    def ok(c, labeled):
        return labeled or known is None or c in known
    for seg in reversed(re.split(r"\s+\|\s+", note or "")):
        primary, secondary = None, []
        for m in NOTE_PRIMARY.finditer(seg):
            primary, secondary = m.group(1), _codes(m.group(2))
        if not primary:
            for rx, labeled in NOTE_SINGLE:
                hits = [m.group(1) for m in rx.finditer(seg) if ok(m.group(1), labeled)]
                if hits:
                    primary = hits[-1]
                    break
        if not primary:
            continue
        for m in NOTE_CROSS.finditer(seg):
            secondary += _codes(m.group(1))
        secondary = [c for c in dict.fromkeys(secondary) if c != primary]
        return {"primary": primary, "secondary": secondary}
    return None


def split_replacements(split_row, rows):
    """The confirmed rows that replace a split row: each one's note says "Split
    from" a wording the split row names (its members or its excluded). Sorted
    by key, so the build is deterministic."""
    named = [w for w in (split_row.get("members") or []) + (split_row.get("excluded") or []) if w]
    out = []
    for r in rows:
        note = r.get("note") or ""
        if r.get("decision") == "confirmed" and re.search(r"(?i)split from", note) \
                and any(w.lower() in note.lower() for w in named):
            out.append(r["group_key"])
    return sorted(out)


def confirmed_code_map(decided_primary, group_codes):
    """{local subject code: common subject} for every local code the confirmed
    decisions map 100% to one subject. `decided_primary` is {group key: primary
    subject}; `group_codes` is {group key: the group's local codes}."""
    seen = collections.defaultdict(set)
    for k, s in decided_primary.items():
        for c in group_codes.get(k) or ():
            seen[c].add(s)
    return {c: next(iter(v)) for c, v in seen.items() if len(v) == 1}


def codes_subject(codes, code_map):
    """The one common subject every one of a group's local codes is confirmed
    to, or None (no codes, an unmapped code, or codes mapped to two)."""
    codes = [c for c in codes if c]
    if not codes or any(c not in code_map for c in codes):
        return None
    subs = {code_map[c] for c in codes}
    return subs.pop() if len(subs) == 1 else None


# ── The recommended units (D5, Sam, 2026-12-16: "d5 yes") ──────────────────
# A group recommends its range when at least half of its articulations state a
# figure other than the modal one, and the modal figure alone otherwise. A
# member's figure is its (low, high) pair, weighted by its rows; a member that
# states no figure neither counts nor widens. This is the recommended figure
# only: the name keeps the range rule above (units never split an identity).
def _modal_figure(members):
    """(the modal (low, high) pair, the share of stating rows that differ from
    it); (None, None) when no member states a figure."""
    weight = collections.Counter()
    for m in members:
        if m.get("units_lo") is None:
            continue
        weight[(m["units_lo"], m["units_hi"])] += m.get("rows") or 0
    total = sum(weight.values())
    if not total:
        return None, None
    modal = min(weight, key=lambda f: (-weight[f], f))
    return modal, (total - weight[modal]) / total


def units_differ_share(members):
    """The share (0-1, 3 decimals) of the rows stating a figure whose figure
    differs from the modal one; None when no member states a figure."""
    share = _modal_figure(members)[1]
    return None if share is None else round(share, 3)


def recommended_units(members):
    """The range when the differing share is at least half, else the modal
    figure worded as unit_range_label() words one figure; "" when no member
    states a figure."""
    modal, share = _modal_figure(members)
    if modal is None:
        return ""
    if share >= 0.5:
        return unit_range_label(members) or ""
    return unit_range_label([{"units_lo": modal[0], "units_hi": modal[1]}]) or ""


# ── The recommended common subject (D6, Sam, 2026-12-16) ───────────────────
#   "d6 I think yes, but first aid is one that occurs in several subjects so
#    recommend"
# A group's common subject comes from the course identities it reaches: an
# M-ID's SUBJ4 prefix, or a C-ID's code through the authority attribution, then
# the subject map, to its MQ discipline and that discipline's canonical SUBJ4.
# A generic title matched in an odd subject is left blank, flagged "check" at
# 65, with the subjects its topic reaches as candidates. It is written to this
# field only; the local `subjects` list never changes.
SUBJ4_CANON = os.path.join(ROOT, "kb", "discipline_canonical_subj4.json")
AUTHORITY_CODES = os.path.join(ROOT, "kb", "reference", "authority_subject_codes.json")
SUBJECT_MAP = os.path.join(ROOT, "kb", "reference", "subject_discipline_map.json")
CHECK_CONFIDENCE = 65
ODD_MIN_ROWS, ODD_MIN_SHARE = 2, 0.10
MID_RE = re.compile(r"^([A-Z]{4}) M[0-9A-Z]+$")


def _read_json(path):
    if not os.path.exists(path):
        return {}
    with open(path, encoding="utf-8") as fh:
        return json.load(fh)


def load_subject_tables():
    """({C-ID code (uppercase alphanumeric) -> SUBJ4}, the canonical SUBJ4s)
    from the repo's tables."""
    from _alias_canon import alternate_to_canonical
    canon = {d: (v or {}).get("canonical_subj4") or ""
             for d, v in (_read_json(SUBJ4_CANON).get("disciplines") or {}).items()}
    alt = alternate_to_canonical()

    def subj4(disc):
        return canon.get(alt.get(disc, disc)) or None

    out = {}
    for code, disc in (_read_json(SUBJECT_MAP).get("map") or {}).items():
        s = subj4(disc)
        if s:
            out[re.sub(r"[^A-Z0-9]", "", code.upper())] = s
    # The authority attribution names the C-ID codes' own discipline, so it
    # outranks the local-subject map where both speak.
    for e in (_read_json(AUTHORITY_CODES).get("codes") or {}).values():
        if (e.get("system") or "").lower() != "c-id":
            continue
        att = sorted(e.get("attributed") or [],
                     key=lambda a: (not a.get("chip_primary"), -(a.get("rows") or 0), a.get("discipline") or ""))
        s = subj4(att[0]["discipline"]) if att else None
        if s:
            out[re.sub(r"[^A-Z0-9]", "", (e.get("code") or "").upper())] = s
    return out, {v for v in canon.values() if v}


def course_subject(course_id, cid_subjects, live_subj4=()):
    """A course identity's common subject, or None when it cannot be read.
    The payload's M-IDs are re-keyed by each re-mint apply, so the prefix is
    read as stored. A C-ID code that is itself a live SUBJ4 is its own common
    subject: SPAN 100 files under SPAN, where the M-IDs file Spanish, never
    under the Foreign Languages umbrella its discipline names."""
    cid = (course_id or "").strip().upper()
    m = MID_RE.match(cid)
    if m:
        return m.group(1)
    code = re.sub(r"[^A-Z0-9]", "", cid.split(" ")[0]) if cid else ""
    if code in live_subj4:
        return code
    return cid_subjects.get(code)


def subject_signals(course_rows, cid_subjects, live_subj4=()):
    """(Counter SUBJ4 -> rows, rows whose identity could not be read)."""
    sig, unresolved = collections.Counter(), 0
    for course, rows in course_rows.items():
        s = course_subject(course, cid_subjects, live_subj4)
        if s:
            sig[s] += rows
        else:
            unresolved += rows
    return sig, unresolved


def topic_words(key):
    return frozenset((key or "").split())


def topic_families(keys):
    """{key -> keys sharing its topic}. A topic is a group key of at least two
    words; a key belongs to every topic whose words it holds, its own
    included, and its family is every key holding the words of any of those
    topics. "community first aid safety" holds "first aid", so it reaches
    "first aid cpr aed" through it; it never reaches "cpr aed" groups that do
    not hold "first aid", so families do not chain."""
    words = {k: topic_words(k) for k in keys if k}
    by_word = collections.defaultdict(set)
    for k, w in words.items():
        for t in w:
            by_word[t].add(k)
    holders = {}

    def holding(w):
        if w not in holders:
            holders[w] = set.intersection(*(by_word[t] for t in w))
        return holders[w]

    fam = {}
    for k, w in words.items():
        near = {k}
        topics = [w] if len(w) >= 2 else []
        topics += [words[o] for o in set.union(*(by_word[t] for t in w))
                   if len(words[o]) >= 2 and words[o] < w]
        for tw in topics:
            near |= holding(tw)
        fam[k] = near
    return fam


def recommended_subject(signals, family_signals, unresolved=0, confirmed_subject=None):
    """The group's recommended common subject.

    `signals` are the group's own SUBJ4 rows, `family_signals` those of every
    group sharing its topic (its own included). One subject holding more than
    half, with the topic occurring under no other subject, is recommended at
    its share (100 only when every signal agrees, else at most 89). A topic
    occurring under two or more subjects, or no clear majority, reads blank,
    "check", 65, with the topic's subjects ranked by rows.

    A subject occurs under a topic at ODD_MIN_ROWS rows and ODD_MIN_SHARE of
    the topic's rows: one stray articulation (AVIA beside AUTO's 118 on Engine
    Performance) lowers the confidence and stays a candidate, but does not
    blank the subject.

    `confirmed_subject` (Sam, 2026-12-18, rule 3): when the confirmed decisions
    map every one of the group's local subject codes 100% to one common subject
    (AUT and AUTO to AUTO), that subject stands at 100 over the phrase family.
    "electrical systems" otherwise joins Auto Electrical Systems 1 to the AVIA
    and INDT rows that share the words, and drags it to "check" at 65."""
    def ranked(c):
        tot = sum(c.values()) or 1
        return [{"subject": s, "rows": n, "share": round(n / tot, 3)}
                for s, n in sorted(c.items(), key=lambda x: (-x[1], x[0]))]
    if confirmed_subject:
        own = ranked(signals) if signals else [{"subject": confirmed_subject, "rows": 0, "share": 1.0}]
        return {"subject": confirmed_subject, "confidence": 100, "flag": "", "candidates": own,
                "source": "local_codes_confirmed"}
    if not signals:
        return {"subject": "", "confidence": 0, "flag": "", "candidates": []}
    fam = collections.Counter(family_signals)
    for s, n in signals.items():
        fam[s] = max(fam[s], n)
    fam_total = sum(fam.values())
    total = sum(signals.values())
    top, n = min(signals.items(), key=lambda x: (-x[1], x[0]))
    share = n / total
    odd = [s for s, k in fam.items()
           if s != top and k >= ODD_MIN_ROWS and k / fam_total >= ODD_MIN_SHARE]
    if odd or share <= 0.5:
        return {"subject": "", "confidence": CHECK_CONFIDENCE, "flag": "check", "candidates": ranked(fam)}
    agree = len(fam) == 1 and not unresolved
    return {"subject": top, "confidence": 100 if agree else min(89, round(share * 100)),
            "flag": "", "candidates": ranked(signals)}


def load(path, label):
    if not os.path.exists(path):
        sys.exit(f"✗ missing {label}: {path}\n  build it first (see kb/README.md)")
    with open(path, encoding="utf-8") as fh:
        return json.load(fh)


def build(decisions=None):
    """(groups, stats). `decisions` are the cr_reference_decisions rows
    (load_decisions()); None builds the rule-only worklist, which main() never
    writes."""
    global CID_TITLES, CCN_TITLES
    CID_TITLES, CCN_TITLES = load_official()
    peers = load(PEERS, "peer articulations payload")["peer_articulations"]
    creds = load(CREDS, "credential recs")["rows"]

    stats = collections.Counter()
    # Present even at zero: tests/cr_reference.test.js reads it to know the
    # artifact was built under the unit-range naming (cards 13-14, 2026-09-29).
    stats["groups_named_by_range"] = 0
    stats["groups_held_by_a_screen"] = 0   # 0 since card 14: a zero, not a missing key
    stats["groups_named_noncredit"] = 0    # card 3 (sheet 4): wordings that state only 0
    for k in ("groups_units_range", "groups_units_one_figure", "groups_subject_check",
              "groups_subject_recommended", "groups_subject_no_signal", "subject_rows_unresolved"):
        stats[k] = 0
    cid_subjects, canon_subj4 = load_subject_tables()
    signals, local_codes, all_courses = {}, {}, {}   # all_courses: the uncapped set (a group's "courses" shows 12)

    # ── The published statewide lines: rung 1, the authority ───────────────
    # These are MAP's own curated recommendations, already public on the Fact
    # Sheet. A local wording that matches one of them is not a merge candidate;
    # it is a variant OF the published line, and the published line is canonical
    # by definition rather than by any measurement here.
    published = {}          # topic_key -> {credit, cid, credentials[]}
    published_exact = {}    # exact credit string -> topic_key
    for c in creds:
        if c.get("rec_kind") != "statewide_authoritative":
            continue
        for r in c.get("recs") or []:
            credit = (r.get("credit") or "").strip()
            if not credit:
                continue
            _, _, _, topic = parse_rec(credit)
            k = topic_key(topic)
            if not k:
                continue
            e = published.setdefault(k, {"credit": credit, "cid": no_null(r.get("cid")),
                                         "credentials": [], "lines": 0})
            e["lines"] += 1
            if no_null(r.get("cid")) and not e["cid"]:
                e["cid"] = no_null(r.get("cid"))
            if c["unified_title"] not in e["credentials"]:
                e["credentials"].append(c["unified_title"])
            published_exact[credit] = k
    stats["published_topics"] = len(published)
    stats["published_lines"] = sum(e["lines"] for e in published.values())

    # ── Credential → distinct course identities (the rung-3 gate) ──────────
    # Scope §3: the usable gate is the credential's COURSE COUNT, not the
    # line fraction. In a credential resolving to exactly ONE course identity,
    # N wordings are unambiguously N phrasings of one recommendation. The
    # cartesian/line-fraction gate was built, measured (43 pairs) and does NOT
    # fire on the case it was invented for — `AJ 110` pairs with 8 of POST's 43
    # lines, reads non-cartesian, and Physical Training still merges into Intro
    # to Administration of Justice. Do not reintroduce it.
    cred_courses = collections.defaultdict(set)
    # A literal "NULL" course id is no course (Sam, 2026-12-18): four groups
    # read "C-ID NULL" before it was dropped here.
    for r in peers:
        r["course_id"] = no_null(r.get("course_id"))
    for r in peers:
        if r.get("course_id"):
            cred_courses[r["unified_title"]].add(r["course_id"])
    single_course_creds = {k for k, v in cred_courses.items() if len(v) == 1}
    stats["single_course_credentials"] = len(single_course_creds)
    live_subj4 = canon_subj4 | {m.group(1) for r in peers
                                for m in [MID_RE.match((r.get("course_id") or "").strip().upper())] if m}

    # ── Aggregate every distinct credit_rec string ─────────────────────────
    agg = {}
    for r in peers:
        s = (r.get("credit_rec") or "").strip()
        if not s:
            continue
        e = agg.get(s)
        if e is None:
            lo, hi, word, topic = parse_rec(s)
            e = agg[s] = {
                "rec": s, "units_lo": lo, "units_hi": hi, "unit_word": word,
                "topic": topic, "key": topic_key(topic),
                "shape_ok": lo is not None,
                "rows": 0, "credentials": set(), "colleges": set(),
                "subjects": set(), "courses": set(), "cids": set(),
                "course_rows": collections.Counter(),
            }
        e["rows"] += 1
        e["credentials"].add(r["unified_title"])
        if r.get("college"):
            e["colleges"].add(r["college"])
        if r.get("subject"):
            e["subjects"].add(r["subject"])
        if r.get("course_id"):
            e["courses"].add(r["course_id"])
            e["course_rows"][r["course_id"]] += 1
            if (r.get("identity_system") or "").upper() == "C-ID":
                e["cids"].add(r["course_id"])
    stats["distinct_strings"] = len(agg)
    stats["total_rows"] = sum(e["rows"] for e in agg.values())
    stats["shape_fits"] = sum(1 for e in agg.values() if e["shape_ok"])

    # ── Group by key. KEY-grouping only — never similarity chaining ────────
    by_key = collections.defaultdict(list)
    for e in agg.values():
        by_key[e["key"] or ("\x00" + e["rec"])].append(e)

    groups = []
    for key, members in by_key.items():
        members.sort(key=lambda m: (-m["rows"], m["rec"]))
        creds_all, colls_all, courses_all, cids_all, subs_all = set(), set(), set(), set(), set()
        for m in members:
            creds_all |= m["credentials"]
            colls_all |= m["colleges"]
            courses_all |= m["courses"]
            cids_all |= m["cids"]
            subs_all |= m["subjects"]

        pub = published.get(key)

        # Rung assignment — strongest evidence first, exactly the CCR's contract.
        rung, rung_why, acts = 5, "", False
        if pub:
            rung = 1
            rung_why = "Published statewide recommendation — MAP's own curated line, already on the Fact Sheet"
            acts = True
        elif len(cids_all) == 1 and len(subs_all) >= 1 and len(members) > 1:
            rung = 2
            rung_why = "One C-ID declared across every wording, and subject agrees (two signals)"
            acts = True
        elif len(members) > 1 and len(courses_all) == 1 and \
                any(c in single_course_creds for c in creds_all):
            rung = 3
            rung_why = ("CCR course identity, inside a credential resolving to exactly one course — "
                        "so these are phrasings of one recommendation")
            acts = True
        elif len(members) > 1:
            rung = 4
            rung_why = "Twin merge — identical topic after normalisation"
            acts = True

        # Safety screens. A group whose members disagree on level / Honors /
        # lab / sport / gender is held as a SUGGESTION regardless of how well
        # the key matched. Level is the one that actually bites here:
        # Introduction to FCAW vs Advanced FCAW are separate recommendations.
        profiles = [screen_profile(m["topic"]) for m in members]
        screen_ok = screens_agree(profiles)
        objecting = []
        if not screen_ok:
            for name in SCREENS:
                if len({p[name] for p in profiles}) > 1:
                    objecting.append(name)

        # Units never split an identity (Sam, 2026-09-27), so no rung holds a
        # merge for them: SPAN 100 is written at 4, 4.5 and 5 units by
        # different colleges and is one recommendation (scope §3). Rung 4 held
        # its twins for a curator when their units differed until Sam retired
        # that screen on card 14 of his sheet of 2026-09-29; *Calculus I*, at
        # 4 and 5 units from 16 colleges, now merges as the stronger rungs do
        # and shows its range. `units_differ` stays: it names the range below
        # and drives the line the tab prints beside the name.
        unit_vals = {(m["units_lo"], m["units_hi"]) for m in members if m["units_lo"] is not None}
        units_differ = len(unit_vals) > 1
        if not screen_ok:
            acts = False

        # ── Canonical name: the cascade (Sam, 2026-08-13) ──────────────────
        # CCN > C-ID > M-ID (gated) > published statewide line > most-colleges
        # wording. An official identity NAMES the reference; it does not merely
        # corroborate it.
        #
        # Prefer the C-ID declared on the PUBLISHED line over one derived from
        # articulations: the published pairing is curated, the articulation
        # pairing is denormalised (scope §3).
        official_id = (pub or {}).get("cid") or (sorted(cids_all)[0] if len(cids_all) == 1 else None)
        mids = sorted(c for c in courses_all if c not in cids_all)
        official_title, official_system = None, None
        if official_id:
            key_up = official_id.strip().upper()
            if key_up in CCN_TITLES:
                official_title, official_system = CCN_TITLES[key_up], "CCN"
            elif key_up in CID_TITLES:
                official_title, official_system = CID_TITLES[key_up], "C-ID"
        if not official_title and MID_RULES and len(mids) == 1:
            official_id, official_system = mids[0], "M-ID"
            official_title = None          # M-ID titles come from the CCR, not a descriptor file

        # ⚠️ A DIVERGENT OFFICIAL TITLE IS FLAGGED, NEVER SILENTLY APPLIED.
        # `AJ 122 — Criminal Court Process` renames a group whose colleges all
        # wrote "Principles and Procedures of the Justice System"; that is the
        # cascade doing its job, but it is also the shape of a real error, because
        # POST carries `AJ 110` on two genuinely different lines and Sam ruled that
        # repeat must be FLAGGED and never auto-resolved. So when the official
        # title shares no content word with what colleges actually wrote, say so
        # and let a curator look — the same posture the alignment layer's
        # `cid_title_divergent` takes.
        title_divergent = False
        if official_title:
            off_toks = set(topic_key(official_title).split())
            mod_toks = set(topic_key(members[0]["topic"]).split())
            # Compare squashed forms too, so "Pre-Calculus Mathematics" is not
            # called divergent from "Precalculus" over a hyphen. The words are
            # squashed in the order they were written. An earlier cut joined the
            # token SETS, whose order is Python's per-run hash order, so this
            # very group read applied under 5 of 20 hash seeds and proposed
            # under 15, and the daily rebuild flipped its name (measured
            # 2026-09-29: the one group in the corpus whose result hung on it).
            off_w, mod_w = _squash(official_title), _squash(members[0]["topic"])
            off_sq = "".join(sorted(off_toks))
            squash_hit = (off_w in mod_w or mod_w in off_w
                          or (bool(off_sq) and off_sq in "".join(sorted(mod_toks))))
            title_divergent = bool(off_toks) and not (off_toks & mod_toks) and not squash_hit

        # ⚠️ A DIVERGENT OFFICIAL TITLE IS OFFERED, NOT APPLIED.
        # Flagging alone is not enough here. `AJ 110` reaches this group through
        # the denormalised (credential, course) pairing, and two of the groups it
        # would rename are "Physical Training and Health Education" and "CSU GE E
        # — Lifelong Understanding" — the exact cross-join the scope doc names.
        # Auto-applying the C-ID title there does not merely mislabel, it asserts
        # that Physical Training IS Introduction to Criminal Justice. So a
        # divergent title keeps the freehand canonical and rides along as a
        # PROPOSAL for a curator to accept. Sam's rule on the AJ 110 repeat —
        # flagged, never auto-resolved — is the same rule.
        if title_divergent:
            official_applied = False
        elif official_title:
            official_applied = True
            canonical = official_name(official_title, official_id, official_system)
            canonical_source = official_system
        elif official_system == "M-ID":
            official_applied = True
            canonical = official_id
            canonical_source = "M-ID"
        elif pub:
            official_applied = False
            canonical = pub["credit"]
            canonical_source = "published_statewide"
        else:
            official_applied = False
            canonical = members[0]["rec"]
            canonical_source = "most_colleges"
        if title_divergent:
            canonical = pub["credit"] if pub else members[0]["rec"]
            canonical_source = ("published_statewide" if pub else "most_colleges") + "_official_proposed"

        # A group named by a wording states the range its wordings join, never
        # the one figure that wording carries (card 13). Both wording sources
        # rename, the published statewide line included: Sam chose this over
        # keeping that line as written. So does a wording whose official title
        # is only proposed (ENGL 100 on Academic Reading and Writing today): its
        # name is still the wording, and the proposal rides beside it. An applied
        # official title keeps its name, and so does a group whose wordings all
        # award the same units, where the wording's figure is the group's.
        # canonical_source still says which wording the topic came from.
        if units_differ and not official_applied:
            canonical = unit_range_name(canonical, members)
            stats["groups_named_by_range"] += 1
        elif states_only_zero(members) and not official_applied:
            # "0 hours in Electric Vehicle Safety" reads "Electric Vehicle
            # Safety (noncredit)" (card 3): the wording's own figure is the
            # group's, and 0 is the one figure that names noncredit.
            canonical = unit_range_name(canonical, members)
            stats["groups_named_noncredit"] += 1
        # Every name in Sam's one form (2026-12-18): "3 hours in X" reads
        # "X (3 units)", and an official title states its units too,
        # "Community and the Justice System (C-ID AJ 160) (3 units)". That
        # supersedes card 13's "an applied official title keeps its name".
        canonical = format_title(canonical, members)

        # COLLAPSE VALUE — the ranking rule. (wordings − 1) × colleges touched.
        # The −1 is the real gain: collapsing N wordings removes N−1 of them.
        # Weighting by COLLEGES is what sinks `3 hours in Elective Course
        # Credits` (61 credentials, one college) to zero without a special case.
        collapse = (len(members) - 1) * max(len(colls_all), 1)

        groups.append({
            "key": key if not key.startswith("\x00") else "",
            "canonical": chosen_name(canonical, official_applied),
            "canonical_source": canonical_source,
            "official_id": official_id,
            "official_title": official_title,
            "official_system": official_system,
            "title_divergent": title_divergent,
            "official_applied": official_applied,
            # The freehand wording the most colleges actually wrote, kept even
            # when an official identity supplies the name — a curator has to be
            # able to see what the field says as well as what it resolves to.
            "modal_wording": members[0]["rec"],
            "cid": official_id,
            "rung": rung,
            "rung_why": rung_why,
            "acts_automatically": acts,
            "screens_objecting": sorted(set(objecting)),
            "units_differ": units_differ,
            "recommended_units": recommended_units(members),
            "units_differ_share": units_differ_share(members),
            "wordings": len(members),
            "rows": sum(m["rows"] for m in members),
            "credentials": len(creds_all),
            "colleges": len(colls_all),
            "courses": sorted(courses_all)[:12],
            "subjects": sorted(subs_all)[:12],
            "collapse_value": collapse,
            "members": [{
                "rec": m["rec"], "topic": m["topic"], "rows": m["rows"],
                # The screen profile is EMITTED rather than left to be re-derived.
                # A consumer that recomputes it needs its own copy of the
                # abbreviation folds, and a copy that drifts reproduces the exact
                # defect the screens exist to prevent: the first version of
                # tests/cr_reference.test.js re-implemented the folds, missed
                # `adv`→`advanced`, and reported two correctly-merged groups
                # ("Adv Acoustical Ceiling Layout" / "Advanced Acoustical Ceiling
                # Layout") as level-straddling failures. One derivation, one place.
                "screens": screen_profile(m["topic"]),
                "units_lo": m["units_lo"], "units_hi": m["units_hi"],
                "unit_word": m["unit_word"],
                "credentials": sorted(m["credentials"])[:8],
                "credentials_n": len(m["credentials"]),
                "colleges_n": len(m["colleges"]),
                "courses": sorted(m["courses"])[:6],
            } for m in members],
            "sample_credentials": sorted(creds_all)[:8],
        })
        local_codes[id(groups[-1])] = sorted(subs_all)
        all_courses[id(groups[-1])] = sorted(courses_all)
        signals[id(groups[-1])] = subject_signals(
            sum((m["course_rows"] for m in members), collections.Counter()), cid_subjects, live_subj4)

    # ── The curators' decisions (Sam, 2026-12-18) ──────────────────────────
    # A confirmed row names its group (in the one title form) and records its
    # primary and secondary subjects; a split row names the confirmed rows that
    # replace it. The group's own wordings and local `subjects` never change
    # here: the tab moves wordings between groups from the same live rows.
    known = canon_subj4 | live_subj4
    rows = [r for r in (decisions or []) if r.get("group_key")]
    dec = {r["group_key"]: r for r in sorted(rows, key=lambda r: str(r.get("updated_at") or ""))}
    stats["decision_rows"] = len(dec)
    stats["decisions_confirmed"] = sum(1 for r in dec.values() if r.get("decision") == "confirmed")
    stats["decisions_split"] = sum(1 for r in dec.values() if r.get("decision") == "split")
    for k in ("groups_decided", "groups_named_by_curator", "groups_decision_only", "groups_with_secondary_subjects",
              "groups_subject_by_decision", "groups_subject_by_confirmed_codes"):
        stats[k] = 0
    noted = {k: note_subjects(r.get("note"), known) for k, r in dec.items() if r.get("decision") == "confirmed"}
    noted = {k: v for k, v in noted.items() if v}
    by_key = {g["key"]: g for g in groups if g["key"]}

    def decided_members(r):
        ex = set(r.get("excluded") or [])
        return [w for w in (r.get("members") or []) if w and w not in ex]

    # A confirmed row whose key no MAP wording reaches yet (the four HIST
    # exams that replace the split GE line) is a reference of its own.
    replaced = {k: r for k, r in dec.items() if r.get("decision") == "split"}
    replaces = {rk: k for k, r in replaced.items() for rk in split_replacements(r, rows)}
    for k, r in sorted(dec.items()):
        if r.get("decision") != "confirmed" or k in by_key:
            continue
        recs = decided_members(r)
        mem = [{"rec": w, "topic": parse_rec(w)[3], "rows": 0, "screens": screen_profile(parse_rec(w)[3]),
                "units_lo": parse_rec(w)[0], "units_hi": parse_rec(w)[1], "unit_word": parse_rec(w)[2],
                "credentials": [], "credentials_n": 0, "colleges_n": 0, "courses": []} for w in recs]
        g = {"key": k, "canonical": r.get("canonical") or "", "canonical_source": "curator",
             "official_id": None, "official_title": None, "official_system": None, "title_divergent": False,
             "official_applied": False, "modal_wording": recs[0] if recs else "", "cid": None, "rung": 5,
             "rung_why": ("A curator's confirmed reference that no MAP wording reaches yet"
                          + (", one of the references that replace " + repr(replaces[k]) if k in replaces else "")),
             "acts_automatically": False, "screens_objecting": [],
             "units_differ": len({(m["units_lo"], m["units_hi"]) for m in mem if m["units_lo"] is not None}) > 1,
             "recommended_units": recommended_units(mem), "units_differ_share": units_differ_share(mem),
             "wordings": len(mem), "rows": 0, "credentials": 0, "colleges": 0, "courses": [], "subjects": [],
             "collapse_value": 0, "members": mem, "sample_credentials": []}
        groups.append(g)
        by_key[k] = g
        signals[id(g)] = (collections.Counter(), 0)
        local_codes[id(g)] = []
        stats["groups_decision_only"] += 1

    # Rule 3: a local code every confirmed decision maps to one subject.
    code_map = confirmed_code_map({k: v["primary"] for k, v in noted.items()},
                                  {g["key"]: local_codes[id(g)] for g in groups if g["key"]})
    stats["local_codes_confirmed"] = len(code_map)

    # The recommended common subject (D6) reads every group sharing a topic,
    # so it is set once all groups exist.
    families = topic_families([g["key"] for g in groups])
    sig_by_key = {g["key"]: signals[id(g)][0] for g in groups if g["key"]}
    for g in groups:
        sig, unresolved = signals[id(g)]
        fam = collections.Counter()
        for k in families.get(g["key"], ()):
            fam += sig_by_key[k]
        d = dec.get(g["key"]) if g["key"] else None
        ns = noted.get(g["key"]) if g["key"] else None
        g["decision"] = (d or {}).get("decision") or None
        g["primary_subject"] = ns["primary"] if ns else ""
        g["secondary_subjects"] = ns["secondary"] if ns else []
        # An M-ID filed under neither subject the curator named is a re-mint lead
        # (q-cr-reference-28-groups-mid-prefix-mismatch-s839): listed, never acted on here.
        named = {ns["primary"], *ns["secondary"]} - {""} if ns else set()
        g["mid_outside_subjects"] = sorted(c for c in all_courses.get(id(g), ())
                                           if named and MID_RE.match(c) and MID_RE.match(c).group(1) not in named)
        if g["mid_outside_subjects"]:
            stats["groups_mid_outside_subjects"] += 1
        if d:
            stats["groups_decided"] += 1
        if d and d.get("decision") == "confirmed":
            recs = decided_members(d)
            g["decision_canonical"] = d.get("canonical") or ""
            g["decision_members"] = recs
            if d.get("canonical") and g["canonical_source"] != "curator":
                g["builder_canonical"] = g["canonical"]
            if d.get("canonical"):
                g["canonical"] = format_title(d["canonical"], [wording_units(w) for w in recs] or g["members"])
                g["canonical_source"] = "curator"
                stats["groups_named_by_curator"] += 1
        if d and d.get("decision") == "split":
            g["split_into"] = sorted(rk for rk, sk in replaces.items() if sk == g["key"])
        if g["key"] in replaces:
            g["replaces"] = replaces[g["key"]]
        if ns:
            rs = recommended_subject(sig, fam, unresolved, confirmed_subject=ns["primary"])
            rs["source"] = "curator"
            stats["groups_subject_by_decision"] += 1
            if ns["secondary"]:
                stats["groups_with_secondary_subjects"] += 1
        else:
            by_codes = codes_subject(local_codes[id(g)], code_map)
            rs = recommended_subject(sig, fam, unresolved, confirmed_subject=by_codes)
            if by_codes:
                stats["groups_subject_by_confirmed_codes"] += 1
        g["recommended_subject"] = rs
        if rs["flag"] == "check":
            stats["groups_subject_check"] += 1
        elif rs["subject"]:
            stats["groups_subject_recommended"] += 1
        else:
            stats["groups_subject_no_signal"] += 1
        stats["subject_rows_unresolved"] += unresolved
        if g["recommended_units"]:
            stats["groups_units_range" if g["units_differ_share"] >= 0.5 else "groups_units_one_figure"] += 1

    # Rank: the decisions worth making, first.
    groups.sort(key=lambda g: (-g["collapse_value"], -g["rows"], g["canonical"]))

    for g in groups:
        stats[f"rung_{g['rung']}_groups"] += 1
        if g["wordings"] > 1:
            stats["groups_with_a_decision"] += 1
            stats["strings_collapsible"] += g["wordings"] - 1
        if g["acts_automatically"] and g["wordings"] > 1:
            stats["auto_groups"] += 1
            stats["auto_strings_collapsed"] += g["wordings"] - 1
        if g["screens_objecting"]:
            stats["groups_held_by_a_screen"] += 1

    # Head-heaviness — the reason this is tractable at all. Measured, not
    # assumed: the top 50 strings carry 49.4% of all articulation rows.
    ranked_rows = sorted((e["rows"] for e in agg.values()), reverse=True)
    tot = sum(ranked_rows) or 1
    for n in (50, 100, 250):
        stats[f"pct_rows_in_top_{n}_strings"] = round(100.0 * sum(ranked_rows[:n]) / tot, 1)

    return groups, dict(stats)


def live_rows_doc(decisions):
    """The decision rows as kb/status/cr_decisions_live.json holds them: the
    allowlisted columns only, in group_key order, and no clock of its own, so
    an unchanged table writes the same bytes."""
    rows = [{k: r.get(k) for k in LIVE_KEYS} for r in decisions if r.get("group_key")]
    rows.sort(key=lambda r: (r["group_key"], str(r.get("updated_at") or "")))
    return {"_generated_by": "kb/_build_cr_reference.py",
            "_what": "public.cr_reference_decisions as read live by the CR Reference build; the Commons card "
                     "reads it (kb/_build_commons_status.py). Who saved a decision is never copied.",
            "rows": rows}


def write_if_changed(path, doc):
    text = json.dumps(doc, ensure_ascii=False, indent=1, sort_keys=True) + "\n"
    if os.path.exists(path):
        with open(path, encoding="utf-8") as fh:
            if fh.read() == text:
                return False
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8") as fh:
        fh.write(text)
    return True


def main(argv=None):
    import argparse
    ap = argparse.ArgumentParser(description="Build kb/cr_reference_worklist.json")
    ap.add_argument("--decisions", default=os.environ.get("CR_DECISIONS_SNAPSHOT"),
                    help="a local snapshot of cr_reference_decisions ({rows: [...]}) in place of the live read")
    args = ap.parse_args(argv)
    try:
        decisions = load_decisions(args.decisions)
    except DecisionsReadFailed as e:
        # Loud, and nothing written: yesterday's worklist stays, never one
        # that silently lost the curators' decisions.
        print("::error title=Common CR Reference::%s" % e, file=sys.stderr)
        sys.exit("✗ cr_reference_decisions could not be read: %s\n  %s was not written" % (e, OUT))
    print("decisions: %d rows from %s" % (len(decisions), args.decisions or "the live table"))
    groups, stats = build(decisions)
    payload = {
        "_generated_by": "kb/_build_cr_reference.py",
        "_scope": "global",   # Sam, 2026-08-13 — global vocabulary + split affordance
        "_doc": "docs/common_cr_reference_scope.md",
        "_stats": stats,
        "groups": groups,
    }
    with open(OUT, "w", encoding="utf-8") as fh:
        json.dump(payload, fh, ensure_ascii=False)
    print(f"→ {OUT}")
    # Only a live read is synced: a snapshot run is a replay and must not stand in for the table.
    if not args.decisions:
        print("→ %s (%s)" % (LIVE_OUT, "written" if write_if_changed(LIVE_OUT, live_rows_doc(decisions)) else "unchanged"))
    for k in sorted(stats):
        v = stats[k]
        print(f"  {k:34} {v:,}" if isinstance(v, int) else f"  {k:34} {v}")

    # ── Acceptance probes. Each one is a case the scope doc named; if any
    # stops holding, a rule above has drifted and the queue is mis-ranked.
    print("\nACCEPTANCE")
    top = groups[0]
    print(f"  top of queue: {top['canonical'][:60]!r}")
    print(f"    {top['wordings']} wordings · {top['colleges']} colleges · collapse {top['collapse_value']}")

    # 1. The placeholder must NOT reach the head of the queue.
    elective = next((i for i, g in enumerate(groups)
                     if "elective course credit" in g["key"]), None)
    if elective is None:
        print("  ⚠ 'Elective Course Credits' not found — check the parser")
    else:
        g = groups[elective]
        print(f"  elective placeholder ranked #{elective + 1} of {len(groups)} "
              f"(collapse {g['collapse_value']}, {g['credentials']} credentials, {g['colleges']} colleges)")
        if elective < 50:
            sys.exit("✗ the placeholder reached the head of the queue — ranking rule broke")

    # 2. No group that MERGES may contain members disagreeing on a screen.
    #
    # ⚠️ The first version of this probe asked whether a group's KEY contained
    # both "introduction" and "advanced". It reported 2 failures, and both were
    # single-wording groups whose one string legitimately carries both words
    # ("3 hours in Advanced Composition & Introduction to Literature"). Nothing
    # was being merged, so the screen had nothing to act on. Testing a proxy for
    # the condition instead of the condition is the same mistake the cartesian
    # gate made — see docs/common_cr_reference_lessons.md.
    bad = []
    for g in groups:
        if not (g["acts_automatically"] and g["wordings"] > 1):
            continue
        profiles = [screen_profile(m["topic"]) for m in g["members"]]
        if not screens_agree(profiles):
            bad.append(g)
    print(f"  merging groups whose members disagree on a screen: {len(bad)} (must be 0)")
    if bad:
        for g in bad[:3]:
            print(f"      {g['key']!r}: {[m['rec'] for m in g['members']][:3]}")
        sys.exit("✗ safety screen failed — a merging group crossed a level/Honors/lab/sport/gender line")

    # 2b. What the screens hold. Measured 2026-09-29: 30 groups, all held for
    # units alone, until that screen retired; the level, Honors, lab, sport and
    # gender screens hold none in today's corpus. They guard wordings it does
    # not yet contain, and tests/cr_reference.test.js runs them on a fixture.
    held = [g for g in groups if g["screens_objecting"] and g["wordings"] > 1]
    print(f"  groups a screen actively held back from merging: {len(held)}")
    for g in held[:3]:
        print(f"      held by {'+'.join(g['screens_objecting'])}: {[m['rec'] for m in g['members']][:2]}")

    # 2c. Units never split an identity (Sam, 2026-09-27; cards 13-14 of his
    # sheet of 2026-09-29): no group is held for its units, and no group named
    # by a wording states one figure over wordings that differ.
    held_units = [g for g in groups if "units" in g["screens_objecting"]]
    one_figure = [g for g in groups if g["units_differ"] and not g["official_applied"]
                  and SHAPE_RE.match(g["canonical"])]
    print(f"  named by topic and range: {stats['groups_named_by_range']} · held for units: "
          f"{len(held_units)} (must be 0) · still stating one figure: {len(one_figure)} (must be 0)")
    calc = next((g for g in groups if g["key"] == "calculus i"), None)
    if calc:
        print(f"      {calc['canonical']!r}: rung {calc['rung']}, auto={calc['acts_automatically']}")
    if held_units or one_figure:
        sys.exit("✗ a group whose units differ is held for them or named by one figure")

    # 3. The Community Relations twin (3 hours / 3.0 hours) must be one group.
    cr = next((g for g in groups if g["key"] == "community relations"), None)
    if cr:
        print(f"  'Community Relations': {cr['wordings']} wordings, rung {cr['rung']}, "
              f"auto={cr['acts_automatically']}")
        for m in cr["members"][:4]:
            print(f"      {m['rows']:>4} rows  {m['rec']}")
    else:
        print("  ⚠ 'Community Relations' group not found")


if __name__ == "__main__":
    main()
