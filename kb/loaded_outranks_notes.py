#!/usr/bin/env python3
"""loaded_outranks_notes.py: loaded records outrank stale notes, for every Commons collection dataset.

Sam, 2026-12-01, 12:59 and 1:01 PM PT, relayed by COBIx (rule 1, "Load, don't hold"): a stale queue row, verdict or
curated note must never hide records we already hold; loaded counts always outrank queue rows and curated text. On
Dec 1 eight colleges looked stuck, and every one was held by an old note while its records were loaded (Antelope
Valley "held" by a Nov 18 note with 612 of its 620 courses on file). S761 builds the rule here once, for course
outcomes first (kb/_commons_data_live.py, scripts/next_slo_colleges.py, kb/_cor_still_needed.py,
kb/_build_commons_data_status.py; commons_data.js mirrors state() as outlineState). Programs, catalogs and
credentials take the same three parts when they need them:

  1. a misfiled row never counts as loaded (MISFILED_FLAGS: its control number disagrees with the course); a batch
     carries its own flag, and one filter removes it (course_outcomes_delete_by_flag refuses KEPT_FLAGS,
     kb/migrations/2026-12-01_s761_course_outcomes_flags.sql);
  2. state(): a note decides "stuck" only when nothing is loaded; anything loaded is progress, all of it done;
  3. note_words(): a curated note prints beside its live figures, and a note whose date has passed with no outcome
     says so, never a past date as a promise.
Guard: tests/loaded_outranks_notes_test.py.
"""
from __future__ import annotations

import datetime as dt
import re

MISFILED_FLAGS = ("control_number_conflict",)
# tenant_college_differs left the list above on Dec 31 (S881): since #6003 the reader files a row under another college
# only where the course there has the outline's code or title, so the row is that college's own outline and counts.
KEPT_FLAGS = ("tenant_college_differs",) + MISFILED_FLAGS   # a batch delete never removes a row with one of these
# Not the college's own print: the statewide outline's objectives, standing in for a common course (kb/_statewide_objectives.py).
STAND_IN_FLAGS = ("statewide_template",)
NOT_LOADED_FLAGS = MISFILED_FLAGS + STAND_IN_FLAGS
STUCK_NOTES = ("none", "held")


def counts_toward_loaded(flags) -> bool:
    """False for a row a misfiled or a stand-in flag marks; every other row counts, one from another college's read too."""
    return not (set(flags or ()) & set(NOT_LOADED_FLAGS))


def state(have, of, note_state=None, stuck=STUCK_NOTES) -> str:
    """done: have covers every unit of `of` (of > 0); progress: anything loaded, or no note holding it; stuck: nothing
    loaded and a note in `stuck` holds it. `have` may be one count or several (SLOs and objectives): done needs each
    to cover `of`, and anything loaded in any of them is progress."""
    counts = list(have) if isinstance(have, (list, tuple)) else [have]
    counts = [c or 0 for c in counts]
    if of and of > 0 and all(c >= of for c in counts):
        return "done"
    if any(c > 0 for c in counts):
        return "progress"
    return "stuck" if note_state in stuck else "progress"


def nothing_loaded(*counts) -> bool:
    return not any((c or 0) > 0 for c in counts)


MONTHS = {m: i for i, m in enumerate(("january", "february", "march", "april", "may", "june", "july", "august",
                                      "september", "october", "november", "december"), 1)}
_MONTH_DAY = re.compile(r"\b(%s|%s)\.?\s+(\d{1,2})\b" % ("|".join(MONTHS), "|".join(m[:3] for m in MONTHS)), re.I)
_ISO = re.compile(r"\b(20\d\d)-(\d\d)-(\d\d)\b")


PAST_WORDS = "That date has passed; outcome not recorded."


def dates_in(text: str, year: int) -> list:
    """The dates a note names: ISO dates, and "November 30" or "Nov 30" in the note's own year."""
    out = []
    for y, m, d in _ISO.findall(text or ""):
        try:
            out.append(dt.date(int(y), int(m), int(d)))
        except ValueError:
            pass
    for mon, d in _MONTH_DAY.findall(text or ""):
        m = MONTHS.get(mon.lower()) or next(v for k, v in MONTHS.items() if k[:3] == mon.lower()[:3])
        try:
            out.append(dt.date(year, m, int(d)))
        except ValueError:
            pass
    return out


def past_promise(entry: dict, today: dt.date) -> bool:
    """A note that names a date now past, with no outcome recorded on the entry."""
    if entry.get("outcome"):
        return False
    on = str(entry.get("on") or "")
    year = int(on[:4]) if re.match(r"^\d{4}-", on) else today.year
    return any(d < today for d in dates_in(entry.get("note") or "", year))


def note_words(entry: dict, today: dt.date) -> str:
    """The note as printed: its own words, then PAST_WORDS when its date has passed with no outcome on the entry."""
    text = (entry.get("note") or "").strip()
    if past_promise(entry, today):
        text = (text + " " if text else "") + PAST_WORDS
    return text
