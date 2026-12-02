#!/usr/bin/env python3
"""Noncredit mirror pairs: each college's credit course paired with its noncredit twin (S765, the Courses PR).

A mirror pair is a credit course and a noncredit course at the same college that teach the same course two
ways; the noncredit twin is the credit-by-exam on-ramp (Sam's Q-CREDITNC ruling, 2026-07-12). This builder
reads the COCI course list (the MAP export of 2026-05-21), finds every candidate pair, scores it 0-100 and
flags it. Sam's collection rule holds: every pair loads with its score and flags; none is dropped. A reader
(the CPL chip in kb/_build_roep_display.py, Exhibits' PR) picks its own threshold; `public` marks 70+ with
no units or placeholder flag.

Spec: the Courses bot's review of 2026-12-02 (schema, tiers, score, caps, flags), with COBIx's note.

Inputs (read only; nothing college- or person-entered is written):
  kb/reference/coci_course_list.xlsx        the course list: college, CCN, code, title, units, type, TOP, description
  kb/reference/cb_course_basic_fall2025.csv  the state's Fall 2025 course report: credit status N, and "still listed"
  kb/coci_minted_memberships.json           each course's M-ID (shown, never scored)
  kb/crnc_mirrors.json                      the Q-CREDITNC mirror classification: a confirming source (+8), and its
                                            pairs with no title match carry over as crnc_only

Match tiers (match_basis), strongest first; a pair takes the strongest tier it meets:
  map_evidence      reserved: MAP's evidence field, score 100, overrides inferred pairs (no data yet)
  sam_curated       reserved: carried at Sam's value (none recorded today)
  title_exact       same normalized title (lowercase, & read as and, punctuation dropped, spaces collapsed)
  title_normalized  equal once noncredit marker words, Roman numerals, a few abbreviations and slashes fold
  title_stopwords   equal once small words drop
  description_exact titles differ, catalog descriptions identical
  title_fuzzy       titles at least FUZZY_MIN alike
  crnc_only         the pair exists only in kb/crnc_mirrors.json
A number pattern is a +10 bonus, never a match rule: a pair with only a number pattern does not load.
TOP is a corroborator beside another signal, never a gate (CLAUDE.md Rule 7).

No clock is read: the same inputs give a byte-identical file, and `inputs_sha256` names them.

  python3 kb/_build_noncredit_mirror_pairs.py           build kb/noncredit_mirror_pairs.json
  python3 kb/_build_noncredit_mirror_pairs.py --check   exit 1 when the committed file's inputs moved
"""
import csv
import hashlib
import json
import os
import re
import sys
from collections import Counter, defaultdict
from difflib import SequenceMatcher

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "kb"))
import alias_chain  # noqa: E402  (the one alias chain; imported, never copied)

XLSX = "kb/reference/coci_course_list.xlsx"
CB = "kb/reference/cb_course_basic_fall2025.csv"
MEMBERSHIPS = "kb/coci_minted_memberships.json"
CRNC = "kb/crnc_mirrors.json"
OVERRIDES = "kb/noncredit_mirror_overrides.json"  # reserved: map_evidence / sam_curated rows; absent today
OUT = "kb/noncredit_mirror_pairs.json"
COCI_SNAPSHOT = "2026-05-21"
VERSION = 1

NC_TYPES = {"Other Noncredit Enhanced Funding", "Non-Enhanced Funding", "Workforce Preparation Enhanced Funding"}
FUZZY_MIN = 0.88      # character similarity of the stopword-free titles
FUZZY_JACCARD = 0.67  # and at least two thirds of their words shared: "Intermediate Painting" is not "Intermediate Writing"
DESC_MIN_LEN = 40  # a description shorter than this is too thin to pair on by itself

TIERS = ["map_evidence", "sam_curated", "title_exact", "title_normalized", "title_stopwords",
         "description_exact", "title_fuzzy", "crnc_only"]
# Cardinality is judged among pairs at least as strong: the title family is one level.
LEVEL = {"map_evidence": 0, "sam_curated": 0, "title_exact": 1, "title_normalized": 1, "title_stopwords": 1,
         "description_exact": 2, "title_fuzzy": 3, "crnc_only": 4}
TITLE_POINTS = {"title_exact": 50, "title_normalized": 44, "title_stopwords": 38, "title_fuzzy": 28,
                "crnc_only": 30}

STOPWORDS = {"a", "an", "the", "and", "of", "in", "for", "to", "with", "on", "at", "or", "by"}
ROMAN = {"i": "1", "ii": "2", "iii": "3", "iv": "4", "v": "5", "vi": "6", "vii": "7", "viii": "8", "ix": "9",
         "x": "10"}
ABBREV = {"intro": "introduction", "adv": "advanced", "beg": "beginning", "intermed": "intermediate",
          "mgmt": "management", "mgt": "management", "w": "with", "lang": "language", "prog": "programming"}
GENERIC = ("work experience", "internship", "special topics", "special topic", "independent study",
           "directed study", "experimental course", "experimental courses", "selected topics")
NC_SUBJ_MARKERS = ("NC", "N", "V", "VOC")


# ---------------------------------------------------------------- normalizers

def norm_title(t):
    """Sara's rule: lowercase, & read as and, punctuation dropped, spaces collapsed."""
    t = str(t or "").lower().replace("&", " and ")
    return " ".join(re.sub(r"[^a-z0-9]+", " ", t).split())


def _nc_markers_out(tokens):
    out, i = [], 0
    while i < len(tokens):
        w = tokens[i]
        if w in ("noncredit", "nc"):
            i += 1
            continue
        if w == "non" and i + 1 < len(tokens) and tokens[i + 1] == "credit":
            i += 2
            continue
        out.append(w)
        i += 1
    return out


def norm_title2(t):
    """title_normalized: noncredit marker words out, Roman numerals to digits, abbreviations spelled, / as and."""
    t = str(t or "").lower().replace("/", " and ").replace("&", " and ")
    toks = re.sub(r"[^a-z0-9]+", " ", t).split()
    toks = _nc_markers_out(toks)
    toks = [ROMAN.get(w, ABBREV.get(w, w)) for w in toks]
    return " ".join(toks)


def norm_title3(t):
    """title_stopwords: norm_title2 with the small words dropped."""
    return " ".join(w for w in norm_title2(t).split() if w not in STOPWORDS)


def norm_desc(d):
    return " ".join(re.sub(r"[^a-z0-9]+", " ", str(d or "").lower()).split())


def jaccard(a, b):
    A, B = set(a.split()), set(b.split())
    return len(A & B) / len(A | B) if A | B else 0.0


LEVEL_WORDS = {"low", "high", "beginning", "beginner", "intermediate", "advanced", "basic", "level", "lower",
               "upper", "elementary", "introductory", "pre"}


def ratio(a, b):
    if not a or not b:
        return 0.0
    return SequenceMatcher(None, a, b, autojunk=False).ratio()


PLACEHOLDER = re.compile(r"^[A-Z][A-Z&/\- ]{0,10} ?\d{1,4}[A-Z]{0,2}$")


def is_placeholder(raw_title):
    """The title field holds a course code ("HU SER 379"), not a title."""
    return bool(PLACEHOLDER.match(" ".join(str(raw_title or "").split())))


def content_words(t):
    return [w for w in norm_title2(t).split() if w not in STOPWORDS and not w.isdigit()]


def is_generic(raw_title):
    """Work Experience, Internship, Special Topics, ... with two or fewer other content words. A specific topic
    after the generic words ("Special Topics in ESL: Verb Tense Review") is not generic."""
    n = " ".join(content_words(raw_title))
    hit = [g for g in GENERIC if re.search(r"\b%s\b" % re.escape(g), n)]
    if not hit:
        return False
    rest = n
    for g in sorted(hit, key=len, reverse=True):
        rest = re.sub(r"\b%s\b" % re.escape(g), " ", rest)
    extra = [w for w in rest.split() if w not in ("education", "occupational", "cooperative", "general")]
    return len(extra) <= 2


def parse_num(num):
    """'151A' -> ('', 151, 'A'); 'EMT90' -> ('EMT', 90, ''); '90-A' -> ('', 90, 'A'); None when no digits."""
    s = re.sub(r"[^A-Z0-9]", "", str(num or "").upper())
    m = re.match(r"^([A-Z]*)(\d+)([A-Z0-9]*)$", s)
    if not m:
        return None
    return m.group(1), int(m.group(2)), m.group(3)


def _strip_nc_suffix(suf):
    for mk in ("NC", "N"):
        if suf.endswith(mk) and len(suf) > len(mk) - 1:
            return suf[: -len(mk)]
    return suf


def number_signal(cnum, nnum):
    """(points, kind). Offset of 100-900, 7000-series or prefix digits, or a leading-digit swap: 10; the same
    number: 6; the same digits with a different letter suffix: 3. A bonus only; it never makes a pair."""
    c, n = parse_num(cnum), parse_num(nnum)
    if not c or not n:
        return 0, None
    cd, cs, nd, ns = c[1], c[2], n[1], _strip_nc_suffix(n[2])
    if cd == nd:
        return (6, "same_number") if cs == ns else (3, "suffix_differs")
    if cs != ns:
        return 0, None
    diff = abs(nd - cd)
    sc, sn = str(cd), str(nd)
    if diff % 100 == 0 and 100 <= diff <= 900:
        return 10, "offset_%d" % (nd - cd)
    if nd == 7000 + cd or (len(sn) > len(sc) and sn.endswith(sc)) or (len(sc) > len(sn) and sc.endswith(sn)):
        return 10, "prefix_digits"
    if len(sc) == len(sn) and sc[1:] == sn[1:]:
        return 10, "leading_digit_swap"
    return 0, None


def subject_signal(cs, ns, nnum=""):
    """Same subject 15; a noncredit variant of it (N, NC, V, VOC prefix or suffix; or a VOC/NC subject whose
    number carries the credit subject, as Mt. SAC's VOC EMT90) 12; else 0. A different subject is no penalty."""
    cs, ns = cs.upper(), ns.upper()
    if cs == ns:
        return 15, "same"
    for mk in NC_SUBJ_MARKERS:
        if ns in (mk + cs, cs + mk) or cs in (mk + ns, ns + mk):
            return 12, "variant"
    if ns in ("VOC", "NC", "NONC") and str(nnum or "").upper().replace(" ", "").startswith(cs):
        return 12, "variant"
    return 0, "differs"


def top4(tc):
    m = re.match(r"^\s*(\d{4})", str(tc or ""))
    return m.group(1) if m else None


def level_or_lab_differs(ct, nt, cnum, nnum):
    """A level letter or numeral differs ("Lab D" vs "Lab A", "Piano 1" vs "Piano 2"), or one side is the lab of
    the other (Cabrillo CS 1 / CS 1L)."""
    a, b = norm_title2(ct).split(), norm_title2(nt).split()
    if a and b and a[:-1] == b[:-1] and a[-1] != b[-1] and len(a[-1]) <= 2 and len(b[-1]) <= 2:
        return "level_differs"
    diff = set(a) ^ set(b)
    if diff and all(w in LEVEL_WORDS or w.isdigit() or len(w) == 1 for w in diff):
        return "level_differs"
    la = any(w in ("lab", "laboratory") for w in a)
    lb = any(w in ("lab", "laboratory") for w in b)
    if la != lb:
        return "lab_vs_lecture"
    pc, pn = parse_num(cnum), parse_num(nnum)
    if pc and pn and pc[1] == pn[1] and pc[2] != pn[2] and "L" in (pc[2], _strip_nc_suffix(pn[2])):
        return "lab_vs_lecture"
    return None


# ---------------------------------------------------------------- inputs

def sha256(rel):
    h = hashlib.sha256()
    with open(os.path.join(ROOT, rel), "rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def input_shas():
    return {p: sha256(p) for p in (XLSX, CB, MEMBERSHIPS, CRNC)}


def read_cb():
    out = {}
    with open(os.path.join(ROOT, CB), encoding="utf-8-sig", newline="") as f:
        for r in csv.DictReader(f):
            out.setdefault(r["CB_CONTROL_NUMBER"].strip().upper(), set()).add(r["CB_CREDIT_STATUS"].strip())
    return out


def read_mids():
    """(college, CCN) -> M-ID. The memberships file's keys are at the alias chain's head: the builder checks
    that no id the newest apply moved away is still a key (the era guard), so no map is pending."""
    doc = json.load(open(os.path.join(ROOT, MEMBERSHIPS), encoding="utf-8"))
    mem = doc["memberships"]
    head = alias_chain.load_alias(alias_chain.ALIAS_MAPS[-1])
    moved = {k for k, v in head.items() if alias_chain.step(v) not in (None, k)}
    landed = {alias_chain.step(v) for v in head.values()}
    stale = sorted(k for k in (moved - landed) if k in mem)
    if stale:
        raise SystemExit("ERA FAIL: %s still carries ids the newest re-mint moved (%s); re-key it first"
                         % (MEMBERSHIPS, ", ".join(stale[:5])))
    out = {}
    for mid in sorted(mem):
        for m in mem[mid]:
            out.setdefault((m.get("college"), str(m.get("control_number") or "").upper()), mid)
    return out


def read_coci():
    import openpyxl
    wb = openpyxl.load_workbook(os.path.join(ROOT, XLSX), read_only=True)
    ws = wb[wb.sheetnames[0]]
    it = ws.iter_rows(values_only=True)
    hdr = [str(h or "").strip() for h in next(it)]
    ix = {h: i for i, h in enumerate(hdr)}
    need = ("College", "CourseControlNumber", "Subject", "Course_Number", "CourseTitle", "UnitValue",
            "CreditType", "TopCode", "CatalogDescription")
    missing = [n for n in need if n not in ix]
    if missing:
        raise SystemExit("%s has no column %s" % (XLSX, ", ".join(missing)))
    for r in it:
        yield {n: r[ix[n]] for n in need}


def classify(rec, cb):
    """(side, nc_label_basis). Noncredit: a COCI noncredit funding type (labelled); else status N in the state
    report (state_report); else 0 units, no type and no state-report row (inferred_zero_unit)."""
    ccn = str(rec["CourseControlNumber"] or "").strip().upper()
    ct = rec["CreditType"]
    units = float(rec["UnitValue"] or 0)
    if ct in NC_TYPES:
        return "nc", "labelled"
    if ct != "Credit Course" and "N" in cb.get(ccn, ()):
        return "nc", "state_report"
    if ct is None and ccn not in cb and units == 0:
        return "nc", "inferred_zero_unit"
    return "credit", None


def courses(rows, cb, mids):
    out = []
    for r in rows:
        college = " ".join(str(r["College"] or "").split())
        subj = str(r["Subject"] or "").strip().upper()
        num = str(r["Course_Number"] if r["Course_Number"] is not None else "").strip().upper()
        if not college or not subj:
            continue
        ccn = str(r["CourseControlNumber"] or "").strip().upper()
        side, basis = classify(r, cb)
        out.append({
            "college": college, "ccn": ccn, "subj": subj, "num": num, "code": ("%s %s" % (subj, num)).strip(),
            "title": " ".join(str(r["CourseTitle"] or "").split()), "units": float(r["UnitValue"] or 0),
            "side": side, "basis": basis, "top": top4(r["TopCode"]), "desc": norm_desc(r["CatalogDescription"]),
            "in_cb": ccn in cb, "mid": mids.get((college, ccn)),
        })
    return out


def compact_code(college, code):
    return college, re.sub(r"[^A-Z0-9]", "", str(code).upper())


def read_crnc():
    doc = json.load(open(os.path.join(ROOT, CRNC), encoding="utf-8"))
    pairs = set()
    for mid, v in doc["mirrors"].items():
        if v.get("class") in ("mirror", "partial_mirror"):
            for college, ccode, ncode in v.get("pairs") or []:
                college = " ".join(str(college).split())
                pairs.add((college, compact_code(college, ccode)[1], compact_code(college, ncode)[1]))
    return pairs


def read_overrides():
    p = os.path.join(ROOT, OVERRIDES)
    if not os.path.exists(p):
        return []
    return json.load(open(p, encoding="utf-8")).get("pairs", [])


# ---------------------------------------------------------------- matching

def candidates(recs, crnc_pairs):
    """Every (credit, noncredit, match_basis) at one college, strongest tier per pair."""
    by_college = defaultdict(lambda: {"credit": [], "nc": []})
    for r in recs:
        by_college[r["college"]][r["side"]].append(r)
    found = {}
    for college in sorted(by_college):
        C, N = by_college[college]["credit"], by_college[college]["nc"]
        if not C or not N:
            continue

        def add(c, n, basis):
            k = (college, c["ccn"], n["ccn"], c["code"], n["code"])
            if k not in found or TIERS.index(basis) < TIERS.index(found[k][2]):
                found[k] = (c, n, basis)

        for fn, basis in ((norm_title, "title_exact"), (norm_title2, "title_normalized"),
                          (norm_title3, "title_stopwords")):
            idx = defaultdict(list)
            for n in N:
                key = fn(n["title"])
                if key:
                    idx[key].append(n)
            for c in C:
                key = fn(c["title"])
                for n in idx.get(key, ()) if key else ():
                    add(c, n, basis)
        didx = defaultdict(list)
        for n in N:
            if len(n["desc"]) >= DESC_MIN_LEN:
                didx[n["desc"]].append(n)
        for c in C:
            if len(c["desc"]) >= DESC_MIN_LEN:
                for n in didx.get(c["desc"], ()):
                    add(c, n, "description_exact")
        tidx = defaultdict(set)
        for i, n in enumerate(N):
            for w in set(norm_title3(n["title"]).split()):
                if not w.isdigit():
                    tidx[w].add(i)
        for c in C:
            a = norm_title3(c["title"])
            if not a:
                continue
            seen = set()
            for w in set(a.split()):
                seen |= tidx.get(w, set())
            for i in sorted(seen):
                n = N[i]
                k = (college, c["ccn"], n["ccn"], c["code"], n["code"])
                if k in found:
                    continue
                b = norm_title3(n["title"])
                sm = SequenceMatcher(None, a, b, autojunk=False)
                if sm.real_quick_ratio() < FUZZY_MIN or sm.quick_ratio() < FUZZY_MIN:
                    continue
                if sm.ratio() >= FUZZY_MIN and jaccard(a, b) >= FUZZY_JACCARD:
                    add(c, n, "title_fuzzy")
        cby = defaultdict(list)
        nby = defaultdict(list)
        for c in C:
            cby[compact_code(college, c["code"])[1]].append(c)
        for n in N:
            nby[compact_code(college, n["code"])[1]].append(n)
        for (pc, cc, nc) in sorted(p for p in crnc_pairs if p[0] == college):
            for c in cby.get(cc, ()):
                for n in nby.get(nc, ()):
                    add(c, n, "crnc_only")
    return list(found.values())


def college_offsets(pairs):
    """Each college's usual number offset: the most common one among its one-to-one, same-subject title pairs
    (at least three of them), so a many-to-many pair on that offset can be told from its neighbors."""
    seen = defaultdict(Counter)
    for c, n, basis, card in pairs:
        if LEVEL[basis] != 1 or card != (1, 1) or c["subj"] != n["subj"]:
            continue
        pc, pn = parse_num(c["num"]), parse_num(n["num"])
        if pc and pn and pc[2] == _strip_nc_suffix(pn[2]) and pn[1] != pc[1]:
            seen[c["college"]][pn[1] - pc[1]] += 1
    out = {}
    for college, cnt in seen.items():
        off, k = sorted(cnt.items(), key=lambda kv: (-kv[1], kv[0]))[0]
        if k >= 3:
            out[college] = off
    return out


def cardinality(cands):
    """(credit's distinct noncredit codes, noncredit's distinct credit codes) among pairs at least as strong."""
    cside, nside = defaultdict(lambda: defaultdict(set)), defaultdict(lambda: defaultdict(set))
    for c, n, basis in cands:
        lv = LEVEL[basis]
        cside[(c["college"], c["code"])][lv].add(n["code"])
        nside[(n["college"], n["code"])][lv].add(c["code"])

    def upto(d, lv):
        s = set()
        for k, v in d.items():
            if k <= lv:
                s |= v
        return len(s)

    return [(c, n, basis, (upto(cside[(c["college"], c["code"])], LEVEL[basis]),
                           upto(nside[(n["college"], n["code"])], LEVEL[basis]))) for c, n, basis in cands]


def score_pair(c, n, basis, card, in_crnc, offsets):
    """(raw score, caps [(cap, flag)], signals, flags)."""
    sig, flags, caps = {}, [], []
    tr = ratio(norm_title2(c["title"]), norm_title2(n["title"]))
    if basis == "description_exact":
        sig["title"] = 38 if tr >= 0.85 else 26
    else:
        sig["title"] = TITLE_POINTS.get(basis, 0)
    sig["subject"], subj_kind = subject_signal(c["subj"], n["subj"], n["num"])
    sig["number"], num_kind = number_signal(c["num"], n["num"])
    sig["units"] = 10 if c["units"] > 0 and n["units"] == 0 else 0
    if c["top"] and n["top"] and c["top"] == n["top"]:
        sig["top"] = 10
    elif c["top"] and n["top"] and c["top"][:2] == n["top"][:2]:
        sig["top"] = 5
    else:
        sig["top"] = 0
    if c["desc"] and n["desc"]:
        dr = desc_similarity(c["desc"], n["desc"])
        sig["description"] = 10 if dr >= 0.95 else 6 if dr >= 0.80 else -3 if dr < 0.35 else 0
        if dr < 0.35:
            flags.append("description_dissimilar")
    else:
        dr = None
        sig["description"] = 0
        if not c["desc"] and not n["desc"]:
            caps.append((85, "descriptions_blank"))
        else:
            flags.append("description_missing")
    sig["state_report"] = 2 if c["in_cb"] and n["in_cb"] else 0
    sig["one_to_one"] = 5 if card == (1, 1) else 0
    sig["crnc"] = 8 if in_crnc else 0
    raw = sum(sig.values())

    if is_placeholder(c["title"]) or is_placeholder(n["title"]):
        caps.append((40, "placeholder_title"))
    if c["units"] == 0:
        caps.append((50, "credit_side_zero_units"))
    if n["units"] > 0:
        caps.append((50, "nc_side_has_units"))
    if card[0] > 1 and card[1] > 1:
        off = offsets.get(c["college"])
        pc, pn = parse_num(c["num"]), parse_num(n["num"])
        on_offset = (off is not None and c["subj"] == n["subj"] and pc and pn
                     and pn[1] - pc[1] == off and pc[2] == _strip_nc_suffix(pn[2]))
        caps.append((75 if on_offset else 55, "many_to_many"))
    if is_generic(c["title"]) or is_generic(n["title"]):
        caps.append((75 if subj_kind == "same" and dr is not None and dr >= 0.90 else 60, "generic_title"))
    if basis == "title_fuzzy":
        agree = subj_kind in ("same", "variant") and sig["number"] >= 6 and dr is not None and dr >= 0.80
        caps.append((74 if agree else 65, "fuzzy_title"))
    if basis in ("title_normalized", "title_stopwords", "description_exact", "title_fuzzy", "crnc_only"):
        lv = level_or_lab_differs(c["title"], n["title"], c["num"], n["num"])
        if lv:
            caps.append((40, lv))
    if basis == "description_exact" and tr < 0.5:
        caps.append((45, "description_only_unrelated_titles"))
    if basis == "crnc_only":
        caps.append((70, "crnc_pair_title_differs"))
    if num_kind == "same_number":
        flags.append("same_number")
    if n["basis"] == "inferred_zero_unit":
        flags.append("noncredit_inferred_not_labelled")
    if subj_kind == "differs":
        flags.append("subject_differs")
    return raw, caps, sig, flags


def pair_id(c, n):
    """Stable id from the two CCNs and the college: COCI repeats a CCN across colleges (1,840 CCNs at 64 colleges
    in the 2026-05-21 list), and now and then across two codes at one college."""
    slug = re.sub(r"[^a-z0-9]+", "-", c["college"].lower()).strip("-")
    return "%s~%s@%s" % (c["ccn"], n["ccn"], slug)


def desc_similarity(a, b):
    """0-1. One description contained whole in the other counts as identical: a noncredit description often
    repeats the credit text and adds a line on high school credit or credit by exam (Santa Ana BIOL 190 and
    VHLTH 704)."""
    if a == b:
        return 1.0
    short, long_ = sorted((a, b), key=len)
    if len(short) >= DESC_MIN_LEN and short in long_:
        return 1.0
    return ratio(a, b)


def band(s):
    return "90-100" if s >= 90 else "70-89" if s >= 70 else "50-69" if s >= 50 else "below_50"


def build_rows(recs, crnc_pairs, overrides=()):
    cands = cardinality(candidates(recs, crnc_pairs))
    offsets = college_offsets(cands)
    scored = []
    for c, n, basis, card in cands:
        in_crnc = (c["college"], compact_code(c["college"], c["code"])[1],
                   compact_code(c["college"], n["code"])[1]) in crnc_pairs
        raw, caps, sig, flags = score_pair(c, n, basis, card, in_crnc, offsets)
        scored.append([c, n, basis, card, in_crnc, raw, caps, sig, flags])
    # One credit to many noncredit, or the reverse: 80 for the hub's one best pair, 55 for the others.
    hub = defaultdict(list)
    for i, (c, n, basis, card, *_rest) in enumerate(scored):
        if card[0] > 1 and card[1] == 1:
            hub[("c", c["college"], c["code"], LEVEL[basis])].append(i)
        elif card[1] > 1 and card[0] == 1:
            hub[("n", n["college"], n["code"], LEVEL[basis])].append(i)
    for key, idxs in hub.items():
        pre = {i: min([scored[i][5]] + [cap for cap, _ in scored[i][6]]) for i in idxs}
        top = max(pre.values())
        best = [i for i in idxs if pre[i] == top]
        flag = "one_credit_to_many_nc" if key[0] == "c" else "many_credit_to_one_nc"
        for i in idxs:
            scored[i][6].append((80, flag) if (len(best) == 1 and i == best[0]) else (55, flag + "_not_best"))
    rows = []
    for c, n, basis, card, in_crnc, raw, caps, sig, flags in scored:
        score = max(0, min([100, raw] + [cap for cap, _ in caps]))
        allflags = sorted(set(flags + [f for _, f in caps]))
        evidence = "crnc" if (in_crnc or basis == "crnc_only") else "rule"
        rows.append({
            "pair_id": pair_id(c, n), "college": c["college"],
            "credit_ccn": c["ccn"], "credit_code": c["code"], "credit_title": c["title"], "credit_units": c["units"],
            "credit_mid": c["mid"],
            "nc_ccn": n["ccn"], "nc_code": n["code"], "nc_title": n["title"], "nc_units": n["units"],
            "nc_mid": n["mid"], "nc_label_basis": n["basis"],
            "match_basis": basis, "score": score, "band": band(score), "flags": allflags,
            "signals": sig, "cardinality": list(card), "in_crnc_mirrors": in_crnc,
            "same_mid": bool(c["mid"] and c["mid"] == n["mid"]), "evidence": evidence,
            "public": score >= 70 and not ({"credit_side_zero_units", "nc_side_has_units", "placeholder_title"}
                                           & set(allflags)),
            "coci_snapshot": COCI_SNAPSHOT, "version": VERSION,
        })
    seen = Counter(r["pair_id"] for r in rows)
    for r in rows:  # one CCN under two codes at one college: the codes keep the id unique
        if seen[r["pair_id"]] > 1:
            r["pair_id"] += "#%s~%s" % (re.sub(r"\s+", "", r["credit_code"]), re.sub(r"\s+", "", r["nc_code"]))
    rows = apply_overrides(rows, overrides)
    rows.sort(key=lambda r: (r["college"], r["credit_code"], r["nc_code"], r["credit_ccn"], r["nc_ccn"]))
    return rows


def apply_overrides(rows, overrides):
    """map_evidence: score 100, and the credit course's inferred pairs carry `superseded_by_map_evidence` (kept,
    never dropped). sam_curated: carried at Sam's score. Reserved: no override exists today."""
    unplaced = []
    for o in overrides:
        src = o.get("source")
        if src not in ("map_evidence", "sam_curated"):
            unplaced.append((o, "unknown source"))
            continue
        hits = [r for r in rows if r["credit_ccn"] == str(o["credit_ccn"]).upper()
                and r["nc_ccn"] == str(o["nc_ccn"]).upper() and o.get("college") in (None, r["college"])]
        if len(hits) != 1:
            unplaced.append((o, "matches %d rows" % len(hits)))  # never invented, never guessed
            continue
        r = hits[0]
        r["match_basis"], r["evidence"] = src, src
        r["score"] = 100 if src == "map_evidence" else int(o.get("score", r["score"]))
        r["band"] = band(r["score"])
        r["public"] = r["score"] >= 70
        if src == "map_evidence":
            for other in rows:
                if other is not r and other["credit_ccn"] == r["credit_ccn"] and other["evidence"] in ("rule", "crnc"):
                    other["flags"] = sorted(set(other["flags"]) | {"superseded_by_map_evidence"})
    for o, why in unplaced:
        print("override not applied (%s): %s" % (why, json.dumps(o, sort_keys=True)), file=sys.stderr)
    return rows


def summarize(rows):
    bands = Counter(r["band"] for r in rows)
    best = {}
    for r in rows:
        k = (r["college"], r["credit_ccn"])
        best[k] = max(best.get(k, 0), r["score"])
    return {
        "rows": len(rows),
        "credit_courses": len({(r["college"], r["credit_ccn"]) for r in rows}),
        "noncredit_courses": len({(r["college"], r["nc_ccn"]) for r in rows}),
        "colleges": len({r["college"] for r in rows}),
        "bands": {b: bands.get(b, 0) for b in ("90-100", "70-89", "50-69", "below_50")},
        "bands_by_credit_best": dict(sorted(Counter(band(s) for s in best.values()).items())),
        "match_basis": dict(sorted(Counter(r["match_basis"] for r in rows).items())),
        "flags": dict(sorted(Counter(f for r in rows for f in r["flags"]).items())),
        "public": sum(1 for r in rows if r["public"]),
        "in_crnc_mirrors": sum(1 for r in rows if r["in_crnc_mirrors"]),
        "same_mid": sum(1 for r in rows if r["same_mid"]),
    }


def build():
    cb = read_cb()
    recs = courses(read_coci(), cb, read_mids())
    rows = build_rows(recs, read_crnc(), read_overrides())
    sides = Counter((r["side"], r["basis"]) for r in recs)
    return {
        "_what": ("Credit/noncredit mirror pairs per college: a credit course and the noncredit course that teaches "
                  "the same thing, scored 0-100 with flags. Every candidate loads; none is dropped. Built by "
                  "kb/_build_noncredit_mirror_pairs.py (S765, the Courses PR); readers pick their own threshold."),
        "_spec": "Courses bot review 2026-12-02 (noncredit mirror pairs), with COBIx's note relayed by Sam 2026-12-02",
        "coci_snapshot": COCI_SNAPSHOT,
        "coci_snapshot_note": "COCI carries no active-status field; both courses in the Fall 2025 state report is +2.",
        "version": VERSION,
        "inputs_sha256": input_shas(),
        "courses_read": {"credit": sides[("credit", None)],
                         "noncredit_labelled": sides[("nc", "labelled")],
                         "noncredit_state_report": sides[("nc", "state_report")],
                         "noncredit_inferred_zero_unit": sides[("nc", "inferred_zero_unit")]},
        "summary": summarize(rows),
        "rows": rows,
    }


def dump(doc):
    head = {k: v for k, v in doc.items() if k != "rows"}
    s = json.dumps(head, indent=1, ensure_ascii=False, sort_keys=False)[:-2]
    lines = [json.dumps(r, ensure_ascii=False, separators=(",", ":")) for r in doc["rows"]]
    return s + ',\n "rows": [\n' + ",\n".join(lines) + "\n ]\n}\n"


def main(argv):
    path = os.path.join(ROOT, OUT)
    if "--check" in argv:
        cur = json.load(open(path, encoding="utf-8"))
        if cur.get("inputs_sha256") != input_shas():
            print("STALE: %s inputs moved; run python3 kb/_build_noncredit_mirror_pairs.py" % OUT)
            return 1
        print("OK: %s matches its inputs" % OUT)
        return 0
    doc = build()
    with open(path, "w", encoding="utf-8") as f:
        f.write(dump(doc))
    print(json.dumps(doc["summary"], indent=1))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
