"""A catalog reader's note beside the record it belongs to.

The reader that files a program's record writes notes in its own words, and one of the commonest says that the page it
read prints no learning outcomes. Many of those records hold outcomes now: a later round added them from the college's
curriculum view or its outcomes page (kb/_program_outcomes_add.py). CPL Pathways then listed 11 outcomes for American
River's Carpenter Apprenticeship and said below them that none are printed (seen live, S881, 2026-12-31).

``beside_outcomes(note)`` gives the note without the clauses that say the page prints no outcomes, for a record that
holds outcomes. The record keeps its note as the reader wrote it; only what a page shows changes, in one place:
kb/_build_roep_display.py ``gaps_for``.

A list completed later (kb/_program_outcomes_add.py --partial) answers more: a clause that says the list is cut off, or that
one entry holds it whole. Those clauses come in too many wordings for a pattern, so a reading names each one, and the
record's plo_handover block carries them as ``notes_answered``: the clause, and what stays of it (nothing, or its other half).

A clause leaves only when it says that the program's outcomes are absent. A clause about one outcome's wording, about
a course's outcomes, about a careers list or about a link stays. Where the clause lists other absences too (a general
education pattern, a degree total), outcomes leaves the list and the rest stays. tests/reader_notes_test.py holds
clauses from filed records, each judged by reading it.
"""
from __future__ import annotations

import re

_WORD = (r"(?:programs?|students?|learning|specific|separate|expected|official|award|certificate|degree|individual|"
         r"printed|listed|named|stated|explicit|formal|performance|level)")
_OUTCOMES = (r"(?:%s(?:'s|-level|-specific)?[ /,]+)*(?:outcomes?|PLOs?|PSLOs?|SLOs?)"
             r"(?: (?:statements?|text|section|list|content|heading))?(?: \((?:PLOs?|SLOs?|PSLOs?)\))?" % _WORD)
_CAREERS = (r"(?:%s(?:'s|-level)? )*(?:careers?|career (?:lists?|information|info|options|opportunities|titles?|names?|"
            r"text|content|paths?|statements?)|job titles?|jobs?|occupations?)" % _WORD)
_JOIN = r"(?:,? ?(?:or|and|nor|/) |, )"
_THINGS = r"(?:%s%s)?%s(?:%s(?:%s|%s))*" % (_CAREERS, _JOIN, _OUTCOMES, _JOIN, _CAREERS, _OUTCOMES)
_VERB = (r"(?:prints?|shows?|lists?|gives?|names?|contains?|includes?|has|have|carr(?:y|ies)|provides?|states?|holds?|"
         r"displays?|offers?|and|but|so)")
_ABSENT = [
    # "No program learning outcomes or careers are printed in the text."
    re.compile(r"^(?:also,? |likewise,? |similarly,? |there (?:are|is) )?no (?:\w+ )?%s\b(?!['’])(?! \d)" % _THINGS, re.I),
    # "The text prints no program learning outcomes and names no careers."
    re.compile(r"\b%s no (?:\w+ )?%s\b(?!['’])(?! \d)" % (_VERB, _THINGS), re.I),
    # "so outcomes and careers are left empty"
    re.compile(r"\b%s (?:(?:is|are|was|were|has|have|been|be|stays?|remains?|both|therefore|thus|also) )*(?:left )?"
               r"(?:empty|blank)\b" % _THINGS, re.I),
    # "program learning outcomes are not printed in this section"
    re.compile(r"\b%s (?:is|are|was|were|do|does|did) not (?:printed|shown|included|listed|given|present|visible|captured|"
               r"provided|appear|part of|in)\b" % _THINGS, re.I),
]
_STAYS = re.compile(r"\b(?:first|second|third|fourth|fifth|sixth|seventh|eighth|last|final|closing|trailing) "
                    r"(?:\w+ ){0,3}outcome|\boutcomes? \d|\bis a link\b|\b(?:further|more|other) outcomes\b|\bunder it\b|"
                    r"\bcourse(?:-level| learning| student learning)? outcomes?\b|\bcareer outcomes?\b", re.I)
_CLAUSE = re.compile(r"(?<=[.;!?])\s+")
# Outcomes among other absences: in the middle of the list, or at its end.
_MIDDLE = re.compile(r"(\bno [^.;]*?), %s,? (or|and|nor) " % _OUTCOMES, re.I)
_END = re.compile(r"(\bno [^.;,]*(?:, [^.;,]+)*), ([^.;,]+?),? (or|and|nor) %s\b" % _OUTCOMES, re.I)


def says_none(clause: str) -> bool:
    """Whether a clause says that the program's outcomes are not on the page."""
    return not _STAYS.search(clause) and any(p.search(clause) for p in _ABSENT)


def beside_outcomes(note: str, answered: dict[str, str] | None = None) -> str:
    """The note as a page shows it beside the outcomes; empty where it said nothing else. answered: the clauses a completed
    list answers, each with what stays of it."""
    parts = _CLAUSE.split(note.strip())
    kept = []
    for clause in parts:
        if answered and clause in answered:
            if answered[clause]:
                kept.append(answered[clause])
            continue
        if says_none(clause):
            continue
        if not _STAYS.search(clause):
            clause = _END.sub(r"\1 \3 \2", _MIDDLE.sub(r"\1 \2 ", clause))
        kept.append(clause)
    if kept == parts:
        return note
    said = " ".join(kept).strip()
    if said.endswith(";"):
        said = said[:-1] + "."
    return said[:1].upper() + said[1:]
