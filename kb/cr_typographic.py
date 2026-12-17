#!/usr/bin/env python3
"""The typographic rule for credit recommendation wordings (S678, issue #3464, COBIx item 5).

    from kb.cr_typographic import clean_rec, typo_key

COBIx's cause ranking (#3464 comment 6962134078) found that 859 unsettled Common CR rows differ from another
wording only in type: capitals, spacing, unit grammar (`1 hours`), a trailing `.0`, `3 - 4`, `&`, `Intro to`.
The rule a script applies: two wordings are the same recommendation when they are identical after `clean_rec`
and a case-insensitive whitespace squash. Wordings that still differ after that are never folded here; they may
be different recommendations, or a different cause such as truncation (AR-0102-0007).

THE SOURCE TEXT IS NEVER CHANGED. `clean_rec` returns a comparison form and `typo_key` its folded key. Neither
is written over MAP's `credit_rec` or ACE's `CreditRecommendation`; the loader stores ACE's text as the catalog
sent it (trimmed, the loader's one convention) and the key beside it.

ONE RULE IN TWO LANGUAGES. `cr_reference.js` carries the same rule (`crTypoKey`) so the #cr-reference panel can
say that two wordings differ only in type. tests/fixtures/cr_typographic_cases.json holds the cases both must
agree on; tests/map_ace_catalog_cr_test.py runs it here and tests/cr_ace_side_by_side.test.js runs it there.
Change both, and the fixture, together.

COBIx's `clean_rec` lives in its own workspace (build_inventory.py), not in this repo; this is a port of the
fixes its ranking lists, checked against the three cases it tested (AR-0702-0030, MAPCBEN-BDL-1-001,
MOS-21E-001).
"""
from __future__ import annotations

import re

# Words a title-cased topic keeps lowercase unless they open it (COBIx case 3: "... Granted on the Basis of ...").
SMALL = frozenset("a an and as at but by for in into of on or the to with".split())

_NUM = r"\d+(?:\.\d+)?"
# The head of a recommendation: a number or a range, an optional term word, a unit word, then "in" or "of".
_HEAD = re.compile(
    r"^(?P<lo>" + _NUM + r")(?:\s*(?P<sep>-|–|to|or)\s*(?P<hi>" + _NUM + r"))?\s+"
    r"(?P<term>(?:semester|quarter)\s+)?(?P<unit>hours?|units?|credits?)\s+(?P<prep>in|of)\s+(?P<topic>.*)$",
    re.I)


def _squash(s: str) -> str:
    return re.sub(r"\s+", " ", s or "").strip()


def _num(s: str) -> str:
    """A trailing `.0` on a whole number goes (`3.0` -> `3`); any other decimal stays as written."""
    if re.fullmatch(r"\d+\.0+", s):
        return s.split(".")[0]
    return s


def _title(topic: str) -> str:
    """Capitalize each all-lowercase word, the small words excepted unless first. A word that already carries a
    capital (an acronym, `FCAW`, `McGraw`) stays as written, so the cleaned form never lowers a capital."""
    out = []
    for i, w in enumerate(topic.split(" ")):
        if w and w == w.lower() and w[:1].isalpha() and not (i and w in SMALL):
            w = w[:1].upper() + w[1:]
        out.append(w)
    return " ".join(out)


def _pre(s: str) -> str:
    s = re.sub(r"\s*&\s*", " and ", s)
    s = re.sub(r"\bintro\.?\s+to\b", "Introduction to", s, flags=re.I)
    s = re.sub(r"\bassembler\s+language\b", "Assembly Language", s, flags=re.I)
    return _squash(s)


def clean_rec(text: str) -> str:
    """The cleaned comparison form of one wording. Never written over the source text."""
    s = _squash(text)
    if not s:
        return ""
    s = _pre(s)
    m = _HEAD.match(s)
    if not m:
        return s
    lo, hi, sep = _num(m.group("lo")), m.group("hi"), (m.group("sep") or "")
    unit = m.group("unit").lower().rstrip("s")
    if hi is not None:
        hi = _num(hi)
        sep_l = sep.lower()
        amount = f"{lo}-{hi}" if sep_l in ("-", "–") else f"{lo} {sep_l} {hi}"
        plural = True
    else:
        amount = lo
        plural = float(lo) != 1.0
    term = (m.group("term") or "").strip().lower()
    head = " ".join(x for x in (amount, term, unit + ("s" if plural else "")) if x)
    return f"{head} {m.group('prep').lower()} {_title(m.group('topic'))}"


# ── The Recommended wording (Sam's Commons rulings D4, D7, D8, 2026-12-16) ──
# What a person sees in the CR List's Recommended column, beside the source text it never replaces. D4: ACE's own
# text stays untouched and a lowercase military-style line is title-cased. D7: a C-ID number keeps its X suffix
# (a CTE C-ID, which needs no intersegmental agreement). D8: "and", never "&". cr_reference.js carries the same rule
# (`crRecommended`); tests/fixtures/cr_recommended_cases.json holds the cases both must agree on
# (tests/cr_recommended_test.py here, tests/cr_recommended.test.js there). Change both, and the fixture, together.

# Lowercase acronyms the Recommended wording restores to capitals; a word not listed is only capitalized.
REC_ACRONYMS = frozenset("ac dc emt osha csu ccna cpr hvac".split())
_ROMAN = re.compile(r"^(?:ii|iii|iv|vi|vii|viii|ix|xi|xii)$")
# A C-ID number with its X suffix: the subject and the X come back in capitals, the spacing as written.
_CID_X = re.compile(r"\b([A-Za-z]{2,5})(\s?)(\d{3}[A-Za-z]?)(\s+)[xX]\b")
# ACE's frame ("In the lower-division baccalaureate/associate degree category, ") and a unit lead
# ("3 semester hours in "): both kept exactly as written; only the topic after a lead is title-cased.
_FRAME = re.compile(r"(\bin the [^,;]*?\bcategory\b,?\s*)", re.I)
_LEAD = re.compile(
    r"(\b" + _NUM + r"(?:\s*(?:-|–|to|or)\s*" + _NUM + r")?\s+(?:(?:semester|quarter)\s+)?"
    r"(?:hours?|units?|credits?)\s+(?:in|of)\s+)", re.I)


# Any other lead the workbook reads ("credit in", "1 hour for", "0-6 hours may be granted in"): kept as written, and
# the topic after its "in" or "for" title-cased (PRE_RE in ace_cr_rules.py).
_REC_PRE = re.compile(
    r"^(?P<pre>(?:additional\s+)?(?:credit|hours?)\b.*?"
    r"|(?:\d+(?:\.\d+)?|\.\d+)(?:\s*(?:-|\u2013|\u2014|to|or)\s*(?:\d+(?:\.\d+)?|\.\d+))?\s+(?:hours?|units?|semesters?|credits?)\b.*?)"
    r"\s(?P<kw>in|for)\s+(?P<rest>\S.*)$", re.I)


def _rec_word(w: str, first: bool) -> str:
    """Each part of a hyphenated or slashed word is capitalized, a small word too ("Black-And-White"); a part after
    a number stays as written ("24-week"); a word that already carries a capital stays as written."""
    pre, core, post = re.match(r"^([^A-Za-z0-9]*)(.*?)([^A-Za-z0-9]*)$", w).groups()
    parts = re.split(r"([-/\u2013])", core)
    for k in range(0, len(parts), 2):
        p = parts[k]
        if not p or p != p.lower() or any(ch.isdigit() for ch in p):
            continue
        if k and any(ch.isdigit() for ch in parts[0]):
            continue
        if p in REC_ACRONYMS or _ROMAN.match(p):
            parts[k] = p.upper()
        elif p[:1].isalpha() and (first and k == 0 or len(parts) > 1 or p not in SMALL):
            parts[k] = p[:1].upper() + p[1:]
    return pre + "".join(parts) + post


# Where a qualifier starts ("for completion of ...", "if served as ..."): it stays as written and only the subject
# before it is title-cased, as in the Review workbook's `Case & spacing` sheet (TAIL_RE in COBIx's ace_cr_rules.py).
_REC_TAIL = re.compile(
    r"\s(?:on the basis of\b|additional credit\b|[Ii]f\b|[Ww]hen\b|to include\b|as follows\b|may be\b|A combined total\b"
    r"|\d+(?:\.\d+)? semester hours\b"
    r"|[Ff]or (?:those|completion|students|all|new|managers?|Army|Navy|Air|Marine|professional|dental|hospital|health|an?"
    r"|persons|personnel)\b)")


def _rec_title(topic: str) -> str:
    m = _REC_TAIL.search(topic)
    subject, tail = (topic[:m.start()], topic[m.start():]) if m else (topic, "")
    return " ".join(_rec_word(w, i == 0) for i, w in enumerate(subject.split(" "))) + tail


def _rec_topics(text: str, opens_with_topic: bool) -> str:
    """Title-case the topic after each lead. A line that opens with its topic title-cases only that subject; a
    further lead inside it ("..., 2 semester hours in ...") and its topic stay as written, as in the workbook."""
    if opens_with_topic:
        return _rec_title(text)
    parts = _LEAD.split(text)
    return "".join(p if i % 2 or (i == 0 and not opens_with_topic) else _rec_title(p)
                   for i, p in enumerate(parts))


def recommended_wording(text: str) -> str:
    """The wording a person should see in a Recommended column. Never written over the source text."""
    s = _squash(text)
    if not s:
        return ""
    s = _CID_X.sub(lambda m: m.group(1).upper() + m.group(2) + m.group(3).upper() + m.group(4) + "X", s)
    parts = _FRAME.split(s)
    if len(parts) > 1 and parts[0] == "":
        s = _squash(re.sub(r"\s*&\s*", " and ", s))
        parts = _FRAME.split(s)
        return "".join(p if i % 2 else _rec_topics(p, False) for i, p in enumerate(parts))
    p = _pre(s)
    m = _HEAD.match(p)
    if not m:
        w = _REC_PRE.match(p)
        return f"{w.group('pre')} {w.group('kw')} {_rec_topics(w.group('rest'), True)}" if w else p
    c = clean_rec(p)
    return c[:_HEAD.match(c).start("topic")] + _rec_topics(m.group("topic"), True)


def typo_key(text: str) -> str:
    """The folded key: the cleaned form, lowercased, whitespace squashed, spaces around a hyphen closed."""
    k = clean_rec(text).lower()
    k = re.sub(r"\s*-\s*", "-", k)
    return _squash(k)


def same_typographically(a: str, b: str) -> bool:
    return bool(typo_key(a)) and typo_key(a) == typo_key(b)


def side_by_side(map_pairs, ace_pairs) -> dict:
    """Classify each distinct MAP (exhibit_id, wording) pair against ACE's catalog lines for the same exhibit.

    Every MAP pair with an exhibit id lands in exactly one bucket, so the buckets add up to `map_pairs`:
      exact        an ACE line on the exhibit reads the same, character for character
      typographic  no exact line, but an ACE line has the same typo_key
      differs      the exhibit has ACE lines and none matches either way
      ace_missing  the catalog holds no line for the exhibit
    A pair with a blank exhibit id cannot be joined and is counted apart as `no_exhibit`.

    `map_typo_settled` is the typographic rule on the MAP side: MAP pairs whose wording shares an exhibit and a
    typo_key with another, different MAP wording (AR-0702-0030's `3 hours in Supervision` and `3 hours in
    supervision`). Those count both members, and overlap the four buckets, which describe the ACE comparison.
    """
    ace_by: dict[str, dict] = {}
    for ex, cr in ace_pairs:
        d = ace_by.setdefault(ex, {"text": set(), "keys": set()})
        d["text"].add(cr)
        d["keys"].add(typo_key(cr))
    seen = set()
    out = {"map_pairs": 0, "exact": 0, "typographic": 0, "differs": 0, "ace_missing": 0, "no_exhibit": 0,
           "map_typo_settled": 0, "ace_pairs": sum(len(d["text"]) for d in ace_by.values()),
           "ace_exhibits": len(ace_by)}
    by_key: dict[tuple, set] = {}
    for ex, cr in map_pairs:
        ex, cr = (ex or "").strip(), (cr or "").strip()
        if not cr or (ex, cr) in seen:
            continue
        seen.add((ex, cr))
        if not ex:
            out["no_exhibit"] += 1
            continue
        out["map_pairs"] += 1
        by_key.setdefault((ex, typo_key(cr)), set()).add(cr)
        a = ace_by.get(ex)
        if a is None:
            out["ace_missing"] += 1
        elif cr in a["text"]:
            out["exact"] += 1
        elif typo_key(cr) in a["keys"]:
            out["typographic"] += 1
        else:
            out["differs"] += 1
    out["map_typo_settled"] = sum(len(v) for v in by_key.values() if len(v) > 1)
    return out


def curator_refs(decisions) -> tuple[dict, int]:
    """Wording -> the reference a curator confirmed it under, from cr_reference_decisions rows.

    Only `confirmed` rows count, and only a person's: a row whose updated_by is a bot cohort (`...@bot`) is a
    machine's fold and is left out, so the self-recall below compares the rule with people, never with itself.
    A wording in `excluded` was split out of the group and takes no reference from it. Returns the map and the
    number of bot rows left out.
    """
    refs: dict[str, str] = {}
    bots = 0
    for d in decisions or []:
        if (d.get("decision") or "") != "confirmed":
            continue
        if str(d.get("updated_by") or "").strip().lower().endswith("@bot"):
            bots += 1
            continue
        canon = _squash(d.get("canonical") or "")
        if not canon:
            continue
        out = {_squash(x) for x in (d.get("excluded") or [])}
        for w in d.get("members") or []:
            w = _squash(w)
            if w and w not in out:
                refs[w] = canon
    return refs, bots


def self_recall(map_pairs, ace_pairs, refs) -> dict:
    """The typographic rule measured against curators' own placements (S678, the second reader on #3468).

    The 859 rows the rule settles live only in Supabase, so no fixture can say whether it folds what people would.
    This counts, from one pull, every pair the rule calls the same where a curator independently placed BOTH
    wordings in cr_reference_decisions: `agree` when both went to one reference, `contradict` when they went to two.
      ace  — a MAP wording and an ACE line on one exhibit that are typographic-only (no exact line). ACE's text is
             looked up as a wording too, since colleges often typed it verbatim.
      map  — two different MAP wordings on one exhibit with the same typo_key.
    `unplaced` counts pairs where a curator placed at most one side; they say nothing either way.
    """
    ace_by: dict[str, dict] = {}
    for ex, cr in ace_pairs:
        d = ace_by.setdefault(ex, {"text": set(), "by_key": {}})
        d["text"].add(cr)
        d["by_key"].setdefault(typo_key(cr), set()).add(cr)
    out = {k: {"pairs": 0, "agree": 0, "contradict": 0, "unplaced": 0} for k in ("ace", "map")}

    def judge(bucket, a, b):
        out[bucket]["pairs"] += 1
        ra, rb = refs.get(_squash(a)), refs.get(_squash(b))
        if ra is None or rb is None:
            out[bucket]["unplaced"] += 1
        elif ra == rb:
            out[bucket]["agree"] += 1
        else:
            out[bucket]["contradict"] += 1

    groups: dict[tuple, set] = {}
    seen = set()
    for ex, cr in map_pairs:
        ex, cr = (ex or "").strip(), (cr or "").strip()
        if not ex or not cr or (ex, cr) in seen:
            continue
        seen.add((ex, cr))
        k = typo_key(cr)
        groups.setdefault((ex, k), set()).add(cr)
        a = ace_by.get(ex)
        if a is not None and cr not in a["text"]:
            for line in sorted(a["by_key"].get(k, ())):
                judge("ace", cr, line)
    for (_ex, _k), ws in groups.items():
        ws = sorted(ws)
        for i in range(len(ws)):
            for j in range(i + 1, len(ws)):
                judge("map", ws[i], ws[j])
    return out
