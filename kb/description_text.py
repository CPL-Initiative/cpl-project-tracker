#!/usr/bin/env python3
"""A course description as a reader should meet it: no raw codes, and it opens on the course.

A college's catalog text reaches a common course through spreadsheets and web editors. It arrives with two faults:

  1. CODES. Excel writes a line break as `_x000D_`; an editor leaves tags and entities, some of them encoded four times over; UTF-8 read as cp1252
     turns one quote into three characters. plain() undoes them and keeps the line breaks; clean_desc() also puts the text on one line.
  2. OPENING LINES THAT ARE NOT THE COURSE: its number and title; its prerequisite, corequisite, advisory and enrollment limit; its units, hours,
     grading, repeat and transfer lines. course_text() takes them off the start, one whole line at a time.

THE RULE FOR THE OPENING LINES: never cut inside the description. A line comes off only where the text shows its end (a full stop, a line break,
the next heading, or words that can only begin a course), and only while LEAST characters of course text remain. Anything else stays and is counted
with its reason. A prerequisite named later in the text is part of the description and stays.

WHERE IT RUNS. kb/official_descriptions.py choose() passes every college text of unified_courses_details.js through show(). The official C-ID and
common course number (CCN) texts and the drafts never come here, and a text a person saved or a note about the course stays word for word.
kb/_build_coci_lookup.py reads its descriptions with clean_desc(). The raw stores (kb/coci_minted_courses.json) keep what the college sent.

The run prints what it changed and what it left, by kind. The same count for a file already built:

  python3 kb/description_text.py [unified_courses_details.js]
"""
import atexit
import html
import json
import re
import sys
from collections import Counter

from _text_repair import fix_moji, fix_moji_runs

LEAST = 80   # characters of course text that must remain once the opening lines are off

# ---- 1. the codes ---------------------------------------------------------------------------------------------------------------------------

_XESC = re.compile(r"_x([0-9A-Fa-f]{4})_")
_ENTITY = re.compile(r"&(?:#\d+|#[xX][0-9A-Fa-f]+|[A-Za-z][A-Za-z0-9]*);")
# Known tags only, so "a GPA<=2.6" keeps its sign; one cut off at the end of the text counts. A tag that starts a line reads as a line break.
_ATTRIBUTES = r"(?:\s+[\w:-]+\s*=[^<>]*(?:>|$)|\s*/?>)"
_LINE_TAG = re.compile(r"</?(?:br|div|h[1-6]|li|ol|p|table|tbody|td|th|thead|tr|ul)%s" % _ATTRIBUTES, re.I)
_TAG = re.compile(r"</?(?:a|b|em|font|i|span|strong|sub|sup|u)%s|</?[a-z]+:\w+\b[^<>]*(?:>|$)" % _ATTRIBUTES, re.I)
_TORN_TAG = re.compile(r"(?:(?<=[\s>\"])|^)/?(?:b|i|p)>")                      # "p>b>Corequisite: /b>": tags that lost their "<"
_WORD_SETTINGS = re.compile(r"(?:(?<!\S)\d[\d.]*\s+)*Normal\s+0\s+(?:false\s+)+(?:EN-US|JA|X-NONE|\s)*")   # Word's settings, pasted with the text
_UNSEEN = re.compile("[\x00-\x08\x0e-\x1b\x7f\u200b-\u200f\u2060\ufeff]")


def plain(text, seen=None):
    """`text` with every code undone, its line breaks kept. `seen`, a set, takes the kinds of code found."""
    seen = set() if seen is None else seen

    def step(kind, now, was):
        if now != was:
            seen.add(kind)
        return now

    t = text or ""
    step("uneven spacing", flat(t), t)
    t = step("raw spreadsheet code", _XESC.sub(lambda m: chr(int(m.group(1), 16)), t), t)
    # fix_moji() mends a text misread whole, fix_moji_runs() one that mixes good and misread characters. What no codec reaches: a lone "Â" from a
    # no-break space (a French "Âme" stays), "â€TM" for a right quote, "pâte Ã " for "pâte à", "children¿s" for "children’s".
    said = re.sub(r"Â+(?![^\W\d_])", " ", fix_moji_runs(fix_moji(t))).replace("â€TM", "’").replace("Ã ", "à ")
    t = step("misread character (cp1252)", re.sub(r"(?<=[A-Za-z])¿", "’", said), t)
    said = t
    for _ in range(5):
        said = _ENTITY.sub(lambda m: html.unescape(m.group(0)), said)
    said = _TAG.sub("", _LINE_TAG.sub("\n", said))
    if re.search(r"(?<!<)/[bip]>", said):
        said = _TORN_TAG.sub("", said)
    if "Normal" in said and "false" in said:
        said = _WORD_SETTINGS.sub("", said)
    t = step("web tag or entity", said, t)
    # Excel's code for a hyphen at a line's end, and a soft hyphen ("post\xadharvest", "hands \xadon"), are hyphens.
    t = step("hidden character", _UNSEEN.sub("", re.sub(r"(?:(?<=\w)\s(?=\xad[a-z]))?-?\xad-?", "-", t.replace("\x02", "-"))), t)
    return "\n".join(filter(None, (flat(line) for line in t.splitlines())))


def flat(text):
    return " ".join(text.split())


def clean_desc(text):
    """A catalog description on one line, with every code undone."""
    return flat(plain(text))


# ---- 2. the opening lines that are not the course --------------------------------------------------------------------------------------------

RUNS_ON = "a requirement whose end the text does not show"

_NUMBER = r"(?:\d[\d.,]*|\.\d+)"
_CODE = (r"(?!(?:January|February|March|April|May|June|July|August|September|October|November|December|Part|Level|Section|Module|Units?|Phase|Weeks?|"
         r"Step|Chapter|Title|Class|Type|Group|Semester|Year|Term|Grades?|Minimum|Maximum|Total|Formerly)\b)"
         r"[A-Z](?:[A-Za-z&/_.]{1,9}|(?= [A-Z] ))(?: [A-Z](?![a-z]))*[\s-]{0,3}[A-Z]{0,2}\d{1,4}(?:\.\d+)?[A-Z]{0,4}(?!\w)(?: [A-Z](?![\w’']))?")
# A word that cannot end a line of its own: a break after one is a wrap.
_JOINS = re.compile(r"(?i)(?:\b(?:a|an|the|of|or|and|with|in|to|for|from|by|at|as|on|per|is|are|be|must|either|both|through|including|than|into|"
                    r"within|their|your|not|no|plus)|[,/&(-])$")
# Words that can only begin a description. "Introduction to" is not among them: it can be the title of the course a requirement names.
_OPENS = (r"(?:(?:This|In this|The (?:course|class|student|purpose|focus))\b|An? (?:[\w’'-]+ ){0,3}?(?:introduct\w+|study|survey|overview|course|class|"
          r"examination|exploration|analysis|continuation|review)\b|Students? (?:will|learn|are|study|explore|develop|examine|gain|apply|practice)\b|"
          r"(?:Provides|Introduces|Examines|Explores|Covers|Presents|Emphasizes|Focuses|Develops|Surveys|Prepares|Continues|Offers|Includes|Explains|"
          r"Teaches)\b|Designed (?:to|for)\b)")
_OPENS_AT = re.compile(r"(?<=\S)\s+(?=%s)" % _OPENS)

_REQUIRES = re.compile(r"""(?:Concurrent\ |Course\ |(?P<no>No\ ))?(?:
      (?P<prerequisite>(?:pre|per)[- ]?\s?r?e?qu?i?s\w{2,7})
    | (?P<corequisite>co[- ]?\s?(?:re)?requ?i?s\w{2,7})
    | (?P<requisite>requisites?)
    | (?P<advisory>advisor(?:y|ies)|recommended\ (?:preparation|for\ success)|(?:(?:strongly\ )?recommended|recommendations?)(?=\s*:))
    | (?P<limit>limitations?\ on\s*enrollment|enrollment\ limitations?)
    | (?P<other>other(?=\s*:)))\b(?:\(s\))?
    (?:\s*(?:/|\band\b|\bor\b|&)\s*(?:(?:pre|co)[- ]?)?(?:requisites?|advisory|recommended\ preparation)\b)*
    \s*(?:\([^()\n]{0,80}\)\s*)?(?P<mark>[:;.–—-]|\n|\b(?:is|are)\b)?\s*""", re.I | re.X)
_NONE = re.compile(r"(?:[Nn]one|NONE|[Nn]/[Aa]|Not applicable|No prerequisites?)\b(?: required)?[\s.;,]*(?=[^a-z\s.;,]|$)")
_UNMARKED = re.compile(r"%s|\d|(?:Completion|Concurrent|Enrollment|Acceptance|Admission|Must|Successful|Satisfactory|Placement|Audition|Consent|"
                       r"Students? must|One of)\b" % _CODE)
_LABEL = (r"(?:(?:No )?(?:Pre|Co)-?\s?[Rr]e\w*quisites?\b|Advisor(?:y|ies)\b\s*:|(?:Strongly )?Recommended(?: [Pp]reparation| for Success)?\s*:|"
          r"Limitations? on [Ee]nrollment|Enrollment [Ll]imitations?|(?:Course |Catalog )?Description\s*[:\n]|Course Credit Recommendation)")
_NEXT = re.compile(r"(?<![\w/(-])(?:%s|(?:Lec(?:ture)?|Lab(?:oratory)?) (?:Hrs|Hours|Units)\b|Out(?:side)?[ -]of[ -]Class H|"
                   r"Total (?:Student|Units|[Ll]ecture|[Ll]ab|of \d)|Term [Hh]ours|Hours:|(?:Total )?(?:Units?|UNITS?):|Grading Method|Grade (?:Mode|Option)|"
                   r"Pass/No Pass|Letter Grade|Transfer(?:s|able)?(?: [Cc]redit)?\s*:|Formerly\b|College:|TBA Option)" % _LABEL)
_STOP = re.compile(r"[.!?][.!?)\]\"”’']*(?=\s+[^a-z\s]|\s*$|\(|[A-Z](?:[a-z]{2}|\s))|(?<=[a-z)\"”])\.(?=\d)")
_ABBREVIATED = re.compile(r"(?:\b(?:e\.g|i\.e|U\.S|Dr|Mr|Mrs|Ms|St|No|Nos|vs|etc|approx|equiv|Ph\.D|Sec|Div|Dept|Prof|Inc|[A-Z]\.[A-Z])|(?:^|[.\n:])\s*\d{1,2})\.$")
_ENDS_IT = re.compile(r"(?i)(?:\d\w{0,3}|\b(?:better|equivalents?|required|recommended|instructor|dean|audition|standing|pass|none|approval|permission|consent|"
                      r"credit|process|placement|concurrently|program|academy)|[.;:)])[)\]\"”’']*$")
_WRAPS_AT = 70   # characters: a longer line that stops without a mark was wrapped, or was not; the text does not say
# "MUSC 100 Continuation of": a requirement that is complete, then a capital and a small word. It has run into the course text.
_RUNS_ON = re.compile(r"(?:\d[A-Z]{0,2}|\b(?:[Bb]etter|[Ee]quivalent|[Ii]nstructor|[Pp]rogram|[Aa]cademy))[)\"”]?\s+"
                      r"(?!Program|Policy|Certifica|Course|Level|Grade|License)[A-Z][a-z][\w’'-]*,? (?!or\b|and\b|with\b)[a-z]")
# A sentence that goes on with the requirement before it.
_GOES_ON = re.compile(r"(?:Completion of|Successful completion|Must (?:be|have|complete)|(?:To profit, s|S)tudents? (?:must|will only)|May have|Have an|Proof of|Possession of|"
                      r"Fingerprint clearance|Please see)\b|\d{1,2}\.\s(?=[A-Z])|%s(?:,? (?:and |or )?%s)*\." % (_CODE, _CODE))

_BREAK = re.compile(r"\n|\s*(?:units?)? ?\((?=\s*[\dA-Z.])|\s*(?:\d+(?:\.\d+)?|\.\d+)(?:\s*(?:-|to|or|,)\s*[\d.]+)*\s*(?:semester )?(?:units?|lec|lab|disc|hours)", re.I)
_FORMER = re.compile(r"[Ff]ormerly(?: (?:listed|offered|known|numbered|titled)(?: as)?)?\s*:?\s*(?:%s|[A-Z]\d{3}|C[Oo] [A-Za-z]{3,4} \d{3})(?:(?:\s*(?:,|&|/|\band\b|\bor\b)\s*)+(?:%s|\d{1,4}[A-Z]{0,4}\b))*"
                     % (_CODE, _CODE))
_FIELD = re.compile(r"(?:College\s*:(?:\s*[A-Z]{3}\b)?|TBA Option\s*:(?:\s*(?:Yes|No)\b)?|Course Credit Recommendation\s*:\s*[\w-]+(?: Credit)?\b(?:, [\w-]+ Credit\b)*|"
                    r"Open [Ee]ntry\s*/\s*[Oo]pen [Ee]xit\b|(?:Course|Catalog) Description\b\s*:?|(?:Description|DESCRIPTION)\s*(?::|(?=\n)))")
# A note in parentheses among the opening lines, and which kind of line it is.
_NOTES = (("transfer", re.compile(r"\(See general education")), ("repeat", re.compile(r"\((?:This course is included in the|Satisfies the requirement|No limit on)")),
          ("enrollment limit", re.compile(r"\((?:Not open to|Admission into|Students may enroll)")), ("former number", re.compile(r"\((?:Also listed|Same) as")),
          ("standards note", re.compile(r"\(This course meets")))

# The words a units, hours, grading, repeat or transfer line is made of. A line with any other word in it is not one.
_COUNTS = frozenset("""a an the this is are be to of or and for by in on as with per plus each total totals approximately minimum maximum min max up required
 only no not one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen eighteen twenty thirty forty fifty sixty
 ninety hundred half once twice hour hours hr hrs unit units credit credits week weeks wk weekly semester semesters quarter term lecture lectures lec lab
 labs laboratory activity activities discussion disc application problem solving seminar studio field trip pre clinical setting practicum independent study
 rehearsals recording recordings concerts private coaching lessons class course outside out off campus homework student students learning
 online arranged arrangement tba variable additional combined comprised depending attempted attempting faa pass np pnp p gr cr nc nog letter grade grades graded grading
 option optional method methods mode basis l x b c d may can repeated repeat repeatable repeatability times time taken limit limitation enrollment
 enrollments different topics transfer transfers transferable csu uc ucla igetc noncredit non degree""".split())
_COUNTED = (("units", re.compile(r"(?i)\bunit(?:s|\(s\))?\b|\bnon-?\s?credit\b")), ("hours", re.compile(r"(?i)(?<![a-z])(?:hour|hr)s?\b")),
            ("grading", re.compile(r"(?i)\bgrad(?:e|ing)|\bpass\b|\bGR\b")), ("repeat", re.compile(r"(?i)\brepeat|\btaken\b.*\b(?:times?|once|twice)\b")),
            ("transfer", re.compile(r"(?i)\btransfer|\bCSU\b|\bUC\b")))


# What a count line may end on when a capital follows with no stop between them: "3 Units", "2 Hours Lab", "(GR/PNP)". Any other of the words above
# can open the course text ("3 Units Field Studies in", "1 Unit Problem Solving").
_COUNT_ENDS = re.compile(r"(?i)(?:\b(?:units?|hours?|hrs?|weeks?|weekly|semester|term|quarter|times?|twice|pass|credit|letter grade)"
                         r"|(?:\d|\b(?:hours?|hrs?))\s+(?:lecture|lec|lab|laboratory|activity|discussion|disc|practicum)|[)\]])[.,]?$")
_TWO_WORDS = re.compile(r"Course\s+Description|Activity\s+[Cc]lass:")   # a heading of its own: a count line does not end inside it


def _counted(word):
    parts = re.split(r"[/:=–—-]|(?<=\d)(?=[a-z])|(?<=[a-z])(?=[\d.]*\d)", word.lower().replace("(s)", "s"))
    return all(not p or p in _COUNTS or re.fullmatch(_NUMBER, p) for p in (q.strip(".,;()[]\"“”*") for q in parts))


def _count_line(t, at):
    """(kinds, end) of a units, hours, grading, repeat or transfer line that starts at `at`, or None. It ends at a full stop or a line break; a capital
    ends it too ("3 Units, 3 Hours Lecture Study of"), unless it began as a sentence does ("This 40 hour P.O.S.T.-certified course")."""
    end = None
    a_sentence = re.match(r"(?:This|In|A|An|The|These|Each|All|Course|Students?|UC|CSU)\b", t[at:])
    for m in re.finditer(r"\S+?(?=\s|$|(?<=[a-z.,)\]])[A-Z][a-z])", t[at:at + 700]):
        word, stop = m.group(0), at + m.end()
        if not _counted(word):
            break
        after = t[stop:]
        follows, breaks = after.lstrip()[:1], after.lstrip(" ").startswith("\n")
        found = [k for k, r in _COUNTED if r.search(t, at, stop)]
        if follows.islower() or _TWO_WORDS.match(t, at + m.start()) or word.endswith(";") and not re.search(r"\d", t[at:stop]):
            continue
        if re.search(r"[.;][)\]\"”]*$", word) or not follows:
            return (found, stop) if found else None
        if not found or _JOINS.search(word.lower().rstrip(",")) or word.endswith(":") or re.fullmatch(r"\(?\d+[),]*|(?i:this|these|course|class|students?)", word):
            continue
        if breaks:
            return found, stop
        if not a_sentence and re.match(r"[A-Z(\[\"“]", follows) and _COUNT_ENDS.search(t, at, stop):
            end = (found, stop)
    return end


def _sentence(v, at=0):
    """The end of the sentence that holds `at`, or None. "St." and the "1." of a list do not end one."""
    return next((s.end() for s in _STOP.finditer(v, at) if not _ABBREVIATED.search(v[:s.end()])
                 and not re.search(r"\b[A-Z]{2,5}\.$", v[:s.end()] if re.match(r"\s*\d", v[s.end():]) else "")), None)


def _requirement(t, at, m):
    """The end of a requirement whose heading `m` matched at `at`; None when it cannot be told from the course text."""
    begin = m.end()
    v = t[begin:]
    none = _NONE.match(v)
    if none:
        return begin + none.end()
    if m.group("no"):
        return begin if re.match(r"[^a-z]|$", v) or _count_line(t, begin) else None
    ends = [e for e in [_sentence(v)] if e]
    for r in (_NEXT, _OPENS_AT):
        s = next((s for s in r.finditer(v, 1) if not _JOINS.search(v[:s.start()].rstrip())), None)
        if s:
            ends.append(s.start())
    for s in re.finditer(r"\n", v[:min(ends)] if ends else v):
        before, after = v[:s.start()], v[s.end():]
        if _JOINS.search(before) or after[:1].islower():
            continue
        if _piece(after + "\n", 0) or not after[:1].isdigit() and (
                _ENDS_IT.search(before) or len(t[at:begin + s.start()].split("\n")[-1]) < _WRAPS_AT):
            ends.append(s.start())
            break
        if not after[:1].isdigit():
            return None
    if not ends:
        return None
    end = min(ends)
    if _RUNS_ON.search(v[:end]):
        return None
    line = v.find("\n", end)
    if line > end and re.match(_LABEL, v[line + 1:]) and not re.search(r"(?:^|[.!?]\s*)%s" % _OPENS, v[end:line].strip()):
        end = line                                                             # the rest of the line, when the next one is another requirement's
    while _GOES_ON.match(v[end:].lstrip()):
        more = _sentence(v, end + 1)
        if not more:
            break
        end = more
    return begin + end


def _piece(t, at):
    """(kinds, end) of the opening line that starts at `at`; (reason, None) when its end cannot be told; None where the course text starts."""
    if t[at:at + 1] in ("(", "["):
        depth = 0
        for i in range(at, min(len(t), at + 900)):
            depth += (t[i] in "([") - (t[i] in ")]")
            if not depth:
                note = next((k for k, r in _NOTES if r.match(t, at)), None)
                inside = ([note], 1) if note else _piece(flat(t[at + 1:i]) + "\n", 0)
                return ((inside[0] if inside[1] else ["prerequisite"]), i + 1) if inside else None
        at += 1                                                                # never closed: read what it opens on
    m = _FIELD.match(t, at)
    if m:
        return ["catalog field"], m.end()
    m = _REQUIRES.match(t, at)
    if m and (m.group("mark") or m.group("no") or _UNMARKED.match(t, m.end())):
        kind = next(k for k in ("prerequisite", "corequisite", "requisite", "advisory", "limit", "other") if m.group(k))
        end = _requirement(t, at, m)
        return ([{"requisite": "prerequisite", "other": "prerequisite", "limit": "enrollment limit"}.get(kind, kind)], end) if end else (RUNS_ON, None)
    m = _FORMER.match(t, at)
    if m:
        plain_list = re.match(r"\s*(?:[.)\n]|$|%s)" % _OPENS, t[m.end():])
        end = m.end() if plain_list else _title_end(t, m.end(), (_BREAK, _NEXT)) or _sentence(t, m.end())
        return (["former number"], end) if end else None
    return _count_line(t, at)


def _title_end(t, at, signs):
    """Where a course title that starts at `at` ends: the first of `signs` that an opening line or the course text follows."""
    v = t[at:at + 260]
    for spot in sorted({s.start() for r in signs for s in r.finditer(v)}):
        after = t[at + spot:].lstrip()
        if re.match(_OPENS, after) or _piece(after + "\n", 0):
            return at + spot
    return None


def _heading(t):
    """The end of a course number and title that open the text, or None. Small words are a sentence ("BIOL 48 provides college credit"), not a title."""
    m = re.match(_CODE, t)
    end = _title_end(t, m.end(), (_BREAK, _NEXT, _OPENS_AT)) if m else None
    if not end:
        return None
    title = t[m.end():end]
    words = re.findall(r"[A-Za-z][A-Za-z’'-]*", title)
    small = [w for w in words if w[0].islower() and len(w) > 3 and w not in ("from", "with", "into", "through", "using")]
    return None if re.search(r"(?<!\b[A-Z])[.!?]\s+\S", title.strip()) or small and not re.match(r"\s*:", title) else end


_GAP = re.compile(r"(?:[\s.,;:*•·|=)\]–—-]|\"(?=\s))*")


def openers(t):
    """(where the course text starts in `t`, the kinds of line before it, why a line was left there or None)."""
    at = _heading(t) or 0
    kinds = ["course number and title"] if at else []
    while True:
        start = _GAP.match(t, at).end()
        found = _piece(t, start) if start < len(t) else None
        if not found or found[1] is None:
            return start if kinds else 0, kinds, found and found[0]
        kinds += [k for k in found[0] if k not in kinds]
        at = found[1]


def course_text(text):
    """(the text from where the course starts, the kinds of line taken off, why any line was left or None). `text` comes from plain()."""
    at, kinds, why = openers(text)
    rest = flat(text[at:])
    if kinds and len(rest) < LEAST:
        return flat(text), [], "under %d characters of course text would remain" % LEAST
    return rest, kinds, why


# ---- 3. the row a common course shows, and the count of what was done ------------------------------------------------------------------------

CODES, LINES, LEFT, EMPTY = Counter(), Counter(), Counter(), []
WORD_FOR_WORD = (("curated", "a person's text, word for word"), ("note:", "a note about the course, word for word"))


def show(course_id, row):
    """The row ({"d", "s"} or None) as the page shows it. A text that held nothing but codes shows nothing, and the run names it."""
    if not row:
        return row
    for source, reason in WORD_FOR_WORD:
        if row["s"].startswith(source):
            LEFT[reason] += 1
            return row
    seen = set()
    said, kinds, why = course_text(plain(row["d"], seen))
    CODES.update(seen)
    LINES.update(kinds + ["any"] * bool(kinds))
    if why:
        LEFT[why] += 1
    if not said:
        EMPTY.append(course_id)
        return None
    return row if said == row["d"] else {"d": said, "s": row["s"]}


def report(say=print):
    """Print every kind of change with its count, and every text left alone with its reason."""
    def counts(tally):
        return " · ".join("%s %d" % x for x in tally.most_common() if x[0] != "any") or "none"

    if CODES or LINES or LEFT or EMPTY:
        say("  Description text (kb/description_text.py), in texts")
        say("    codes undone: " + counts(CODES))
        say("    opening lines taken off %d texts: %s" % (LINES["any"], counts(LINES)))
        say("    left in place: " + counts(LEFT))
        if EMPTY:
            say("    nothing but codes, so no text shows: %d (%s)" % (len(EMPTY), ", ".join(EMPTY)))


atexit.register(report)


if __name__ == "__main__":
    with open(sys.argv[1] if len(sys.argv) > 1 else "unified_courses_details.js", encoding="utf-8") as f:
        body = f.read()
    rows = json.loads(body[body.index("=", body.index("window.CPL_UC_DETAILS")) + 1:].strip().rstrip(";"))
    for cid, one in rows.items():
        show(cid, one)
