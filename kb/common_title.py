#!/usr/bin/env python3
"""The title of a shared course (an M-ID): the title most of its courses use. One rule, imported, never copied.

Until 2026-12-28 kb/_auto_merge_worklist.py gave a merged card its LONGEST member title, so one college's wording named
the card for everyone (EMST M1058 read "Emergency Medical Technician (Santa Clara County EMS Approved)" while 53 of its
58 courses say "Emergency Medical Technician"). CLAUDE.md: "Fix a wrong rule at its source, not its mistakes one by one."

  * pick(titles)   the most common title once spelling is set aside (title_key), written in its best-cased form (tidy).
                   A tie goes to the shorter title. kb/_auto_merge_worklist.py names every future merge with it.
  * judge(...)     whether a card that exists today should take that title: `change`, `keep` or `hold` with a bare
                   reason and a confidence of 0 to 100. kb/_mid_titles.py runs it over the live cards. A title the card
                   already holds in the catalog wins a tie.

Titles only: nothing here merges, splits, re-mints or moves a course. A C-ID or a common course number keeps its official
title (is_m_id), and a title a person saved is never judged at all (the caller hands over the settled ids).

Numerals, never I, II, III (`r-common-titles-numerals-not-roman-sam-2026-12-04`), and the casing come from
kb/_normalize_common_titles.py, the one normalizer. It leaves an "I" inside a title alone ("Firefighter I Academy"); tidy()
reads that as the numeral it is.
"""
import importlib.util
import os
import re
import sys
import unicodedata
from collections import Counter, defaultdict, namedtuple
from math import comb

HERE = os.path.dirname(os.path.abspath(__file__))


def _load(name):
    """A sibling module, loaded without its --apply flag seeing this process's arguments."""
    spec = importlib.util.spec_from_file_location(name, os.path.join(HERE, name + ".py"))
    mod = importlib.util.module_from_spec(spec)
    argv, sys.argv = sys.argv, ["x"]
    try:
        spec.loader.exec_module(mod)
    finally:
        sys.argv = argv
    return mod


norm = _load("_normalize_common_titles")
guards = _load("_consolidation_guards")

M_ID = re.compile(r"^[A-Z]{2,4} M[0-9A-Z]{4}H?$")
HONORS = re.compile(r"\s*[-–—:,]+\s*(Honors)$", re.I)
SMALL = {"a", "an", "and", "as", "at", "by", "for", "from", "in", "into", "level", "of", "on", "or", "the", "to", "with"}
ROMAN = {"ii": "2", "iii": "3", "vi": "6", "vii": "7", "viii": "8", "ix": "9"}
MID_TITLE_I = re.compile(r"(?<=\S)(?<!\bCan)(?<!\bIf)(?<!\bWhat)(?<!\bHow)(?<!\bWho) I (?=\S)")   # never the pronoun
SAME_WORD = {"intro": "introduction", "introductory": "introduction", "adv": "advanced", "advance": "advanced",
             "beg": "beginning", "beginner": "beginning", "prin": "principle", "mgmt": "management",
             "admin": "administration", "laboratory": "lab", "theatre": "theater", "honor": "honors", "hon": "honors"}


def is_m_id(course_id):
    """An M-ID, or its Honors twin. A C-ID ("ACCT 110") and a common course number ("ENGL C1000") are not."""
    return bool(M_ID.match(str(course_id or "")))


def tidy(title):
    """The repo's own title form: mojibake, "(formerly ...)" and "(NC)" off, numerals, Title Case, "- Honors" folded."""
    t = norm.normalize(title) or ""
    t = HONORS.sub(" Honors", t)
    t = re.sub(r"\bHONORS\b", "Honors", t)
    t = re.sub(r"\b[A-Z](?:\.[A-Za-z])+\.", lambda m: m.group(0).upper(), t)      # "U.s." from an all-capitals title
    return re.sub(r"\s{2,}", " ", MID_TITLE_I.sub(" 1 ", t)).strip()


def title_key(title):
    """What makes two titles the same one: case, "&"/"and", punctuation, accents and roman numerals are set aside."""
    t = unicodedata.normalize("NFKD", tidy(title))
    t = "".join(c for c in t if not unicodedata.combining(c)).lower().replace("&", " and ")
    t = re.sub(r"['’‘`´]", "", t)
    words = re.sub(r"[^a-z0-9+#]+", " ", t).split()
    out = []
    for i, w in enumerate(words):
        after = words[i + 1] if i + 1 < len(words) else ""
        if w in ROMAN:
            w = ROMAN[w]
        elif w == "i" and i:
            w = "1"
        elif w == "iv" and i and not norm.CLINICAL_AFTER.match(after):
            w = "4"
        elif w == "v" and i and words[i - 1] != "title" and not after:
            w = "5"
        out.append(w)
    return " ".join(out)


def _singular(w):
    if len(w) > 4 and w.endswith("ies"):
        return w[:-3] + "y"
    if len(w) > 4 and w.endswith(("sses", "ches", "shes", "xes", "zes")):
        return w[:-2]
    if len(w) > 3 and w.endswith("s") and not w.endswith(("ss", "us", "is")):
        return w[:-1]
    return w


def words(title):
    """The words of a title that carry meaning, one form each (plural and short forms folded, small words out).

    "to" keeps its direction: ASL to English is not English to ASL, and a history to 1865 is not one from 1865. The
    initials of the title's own words add nothing: Gas Tungsten Arc Welding (GTAW) is Gas Tungsten Arc Welding."""
    key = re.sub(r"\b(?:u s(?: a)?|usa?)\b", "united states", title_key(title)).split()
    initials = {"".join(w[0] for w in key[a:b]) for a in range(len(key)) for b in range(a + 2, len(key) + 1)}
    key = [w for w in key if w not in initials] or key
    form = [SAME_WORD.get(w) or SAME_WORD.get(_singular(w), _singular(w)) for w in key]
    way = {"%s to %s" % (a, c) for a, b, c in zip(form, key[1:], form[2:]) if b == "to" and a != "introduction"}
    return frozenset(way | {f for w, f in zip(key, form) if w not in SMALL})


# ---- the pick --------------------------------------------------------------------------------------------------------
Pick = namedtuple("Pick", "title key n count runner_up runner_count")


def best_form(titles, on_file=""):
    """The best-cased form of titles that share a key: the form most of them print, a mixed-case printing before an
    all-capitals one (capitals lose the case of PLC and QuickBooks), then the form on file, then the shorter. "and" is
    written out."""
    forms, mixed = Counter(), Counter()
    for t in titles:
        f = tidy(t).replace(" & ", " and ")
        forms[f] += 1
        letters = [c for c in str(t) if c.isalpha()]
        if letters and not all(c.isupper() for c in letters) and not all(c.islower() for c in letters):
            mixed[f] += 1
    return min(forms, key=lambda f: (-mixed[f], -forms[f], f != on_file, len(f), f))


def pick(titles, on_file=""):
    """The most common title of a card's courses, once spelling is set aside. A tie goes to the shorter title.

    `titles` holds one entry per college course (never one per card, or a one-course card would weigh as much as a
    fifty-course one). `on_file` is a title the card already holds in its other store: when it ties for first it stays.
    None when no course has a title."""
    by_key = {}
    for t in titles:
        k = title_key(t)
        if k:
            by_key.setdefault(k, []).append(t)
    if not by_key:
        return None
    filed = title_key(on_file)
    order = sorted(by_key, key=lambda k: (-len(by_key[k]), k != filed, len(k), k))
    top, second = order[0], order[1] if len(order) > 1 else ""
    return Pick(best_form(by_key[top], on_file), top, sum(map(len, by_key.values())), len(by_key[top]), second,
                len(by_key[second]) if second else 0)


# ---- the judge -------------------------------------------------------------------------------------------------------
BAR = 70          # a change needs this confidence
LEAD = 2          # and a lead that outlives the loss of any one course
MANY = 1 / 3      # a word that this share of the courses use, or more, is never dropped
LEVELS = dict(guards.LEVEL_WORDS, honors="honors")
LEVEL_TEXT = {1: r"\b(?:beginning|beginners?|elementary)\b", 2: r"\bintermediate\b", 3: r"\badvanced\b",
              "honors": r"\bhonors?\b"}
WOMEN, MEN = {"w", "women"}, {"m", "men"}
AT_WORK = {"externship", "internship", "practicum", "practical", "clinical", "fieldwork", "experience"}
HIGH_SCHOOL = re.compile(r"\b(?:high school|hs)\b(?! (?:equivalen|diploma|completion|proficiency|exit))")


def level_of(word):
    """The level a title word names (beginning and 1 are the same level), or None."""
    if word in LEVELS:
        return LEVELS[word]
    return int(word) if word.isdigit() and len(word) == 1 else None


def said_by(word, sets):
    """How many of these titles say this word, or the same thing in another one ("W" and "Women", "externship" and
    "practical experience"). A title that names men and women both is for everyone, so it counts for neither.

    Read only to protect a word the present title holds, so it can hold a row and never makes one change."""
    same = next((f for f in (WOMEN, MEN, AT_WORK) if word in f), {word})
    return sum(bool(same & s) and not (same in (WOMEN, MEN) and WOMEN & s and MEN & s) for s in sets)


def chance_ahead(a, b):
    """The chance that a wording used `a` times is truly more common than one used `b` times, from a flat prior: 2 to 1
    is 69 percent, 3 to 1 is 81, 5 to 1 is 94, 12 to 6 is 92."""
    n = a + b + 1
    return sum(comb(n, k) for k in range(a + 1)) / 2 ** n


# "anything with adaptive needs to keep that term" (Sam, 2026-12-28).
ADAPTED = re.compile(r"\badapt(?:ed|ive)\b", re.I)


def judge(present, courses, texts=None, on_file=""):
    """Should a card that reads `present` take the most common title of its courses?

    courses: [(college, title), ...], one per college course. texts: [catalog description or "", ...] beside them, read
    only for a level or honors word. on_file: the card's title in the catalog where the page shows another one; the change
    would replace both, so its words are protected too. Returns {decision, reason, confidence, to, ...}:
      change  the most common title is clearly ahead, and the present one adds or lacks a word
      hold    the present title is not the most common one, and the case is unclear; `reason` says how. A level or honors
              word that a third of the courses support is one such case: the row then also gives the most common title
              that keeps the level, for a person to choose from
      keep    there is nothing to change; `reason` says why

    The confidence is how sure the lead is, times how far the courses agree.
      The lead is the average of two chances (chance_ahead): that the new wording is more common than every other one, and
      than every one that lacks one of its words ("Beach Volleyball 1" adds to "Beach Volleyball" and does not contradict it).
      Each is read by courses and by colleges and the lower reading counts, so one college with ten sections does not outvote
      nine others. Word order, plurals and short forms are the same wording.
      The agreement is (1 + the share of courses whose title holds every one of its words) / 2.
    """
    rows = [(c, t, x) for (c, t), x in zip(courses, texts or [""] * len(courses)) if title_key(t)]
    p = pick([t for _, t, _ in rows], on_file)
    if p is None:
        return {"decision": "keep", "reason": "no_course_titles", "confidence": 0, "to": None}
    n, sets = len(rows), [words(t) for _, t, _ in rows]
    new, old = words(p.key), words(present)
    by_course, by_college = Counter(sets), defaultdict(set)
    for (c, _, _), s in zip(rows, sets):
        by_college[s].add(c)

    def lead(rivals):
        a, b = by_course[new], max((by_course[s] for s in rivals), default=0)
        return min(chance_ahead(a, b), chance_ahead(len(by_college[new]), max((len(by_college[s]) for s in rivals), default=0)))

    others = [s for s in by_course if s != new]
    ahead_by = by_course[new] - max((by_course[s] for s in others), default=0)
    agree = (1 + sum(new <= s for s in sets) / n) / 2
    present_count = sum(title_key(t) == title_key(present) for _, t, _ in rows)
    out = {"to": p.title, "courses_with_title": p.count, "courses": n, "share": round(p.count / n, 2),
           "runner_up_count": p.runner_count, "colleges": len(by_college[new]),
           "confidence": round(100 * agree * (lead(others) + lead([s for s in others if not new <= s])) / 2)}

    def answer(decision, reason):
        return dict(out, decision=decision, reason=reason)

    if title_key(present) == p.key:
        return answer("keep", "already_the_most_common")
    if present_count >= p.count:
        return answer("keep", "as_common_as_any_other")
    if old == new or title_key(present).replace(" ", "") == p.key.replace(" ", ""):
        return answer("keep", "same_words")
    if ADAPTED.search(present + " " + on_file) and not ADAPTED.search(p.title):
        return answer("keep", "adaptive_stays")
    if ahead_by < LEAD:
        return answer("hold", "less_than_two_courses_ahead")
    if out["confidence"] < BAR:
        return answer("hold", "confidence_below_%d" % BAR)
    if 2 * p.count < n:
        return answer("hold", "fewer_than_half_use_it")
    levels = {level_of(w) for w in new}
    for w in sorted((old | words(on_file)) - new):
        said, level = said_by(w, sets), level_of(w)
        if level is not None:
            if level in levels:
                continue
            text = LEVEL_TEXT.get(level)
            said = sum(level in {level_of(y) for y in s} or bool(text and re.search(text, (x or "").lower()))
                       for s, (_, _, x) in zip(sets, rows))
        if said / n >= MANY and level is None:
            return answer("hold", "drops_a_word_many_use")
        if said / n >= MANY:
            kept = pick([t for _, t, _ in rows if level in {level_of(y) for y in words(t)}])
            return dict(answer("hold", "level_word_supported"),
                        title_with_that_level=kept and {"title": kept.title, "courses": kept.count})
    if HIGH_SCHOOL.search(p.key) and not HIGH_SCHOOL.search(title_key(present)):
        return answer("hold", "adds_high_school")
    return answer("change", "most_common_title")
