#!/usr/bin/env python3
"""Keep the better record after a paid re-read, before step=reread posts it (S683, d-reread-keep-the-better-s683).

WHY. The reader's page checks (rules A to D, #3514) hand a new page to programs whose filed record places none of its
courses, and at Mendocino and City College of San Francisco the capture also handed other programs a window naming a
larger share of their closed list. A paid read of such a program can come back worse than the record on file
(p-capture-can-lose-passing-page-s671), and step=reread replaces the live row with what an extraction run filed. The
extraction's own guard (kept_passing) keeps a filed record that passes where the read passes less or covers less; it
never compares two records that fail, nor a placed record against one that places none, nor asks whose page it read.

WHAT. After extract=1 has filed a college, this script compares each record whose extracted_run is the filing's run
with the same file at origin/main and keeps the better one.

  The re-read must hold its own program: its section_heading shares a word (the pilot's title_tokens) with the
  program's title, and the scorer's heading_award_check passes. A blank heading names no program. A CourseLeaf
  program page heads its list REQUIREMENTS, Course List, Major Requirements or Requirements, words the scorer's
  heading_content_words reads as naming no program; such a generic heading passes the first test only where the
  committed files show the page is the program's own (page_is_own): the last segment of the record's source_url,
  less its term and award words, holds exactly the title's words, 2.0 counted, and an award ending it carries is
  one the reader's slug_awards reads as the program's award (COBIx on #3553); or the capture's sources.json entry
  for that page (heading_named, the page title, the h1) names every title word, while its title and h1 name no
  other award. S684 set aside Ventura's 4 and Evergreen Valley's 13 good re-reads on the word test alone. A
  generic heading also passes where it prints the program's own Academic Plan code and no other, and the re-read
  places its own state list (plan_code_own, S742): East Los Angeles prints, beside each award, "Academic Plan", a
  letter, a zero and the state's control number ("(Academic Plan E002456C)" is 02456's own section), and a reader
  that kept the code and dropped the title filed a heading the word test reads as naming no program. S741 restored
  four such re-reads at East Los Angeles and held two that were already live. The code alone is not enough: East
  Los Angeles heads Sports Medicine 45986's section with 45717's code (Criminal Investigations), so a re-read of
  45717 that landed there would carry its own code over another program's courses; coverage tells the two apart
  (S742's reader). Its reach is East Los Angeles: Los Angeles Trade-Technical's coded headings print no "Academic
  Plan" before the code and Harbor's print a colon after it, and neither is read here. A heading carrying another
  program's words still fails, whatever the address or the code. A re-read that fails is set aside
  whatever its score: the filed record is restored, or, with no filed record, the new record moves to
  <folder>/held_for_person/ (out of records/, so no load or reread posts it) and is listed there.

  The order of "better", first difference decides:
    1. score.pass true;
    2. passes_live (coverage and invented pass, arithmetic equal: the live row's test);
    3. score.coverage.pass true;
    4. score.coverage.none_placed false (places_none() where the key is missing);
    5. the higher score.coverage.share (a share either record lacks is no evidence, and the step is skipped);
    6. the arithmetic: equal, unstated that passes, unequal, unstated that does not pass, incomplete, anything
       else. One pair is ranked apart (S741): a record that reads incomplete with its major equal to the printed
       major total stands above a record that reads unequal with a major that does not equal. The first has the
       major right and its degree total is not complete (most often no general education units were read, the
       named gap ge_units_not_read; for a few, electives fill the degree total); the second adds its major to a
       figure the catalog does not print. Norco 32830, 37311 and 44961, re-read with the group ends marked: each
       major now equals its printed total (the filed records read 15 of 18, 40 of 41 and 29-30 of 32-33), and the
       plain order restored the filed records. An unequal record whose own major equals holds the general
       education units an incomplete re-read lost, so it stays above the incomplete one, as before (the second
       reader's finding: 79 filed records at 27 colleges read unequal at the degree with the major equal).
  A record with no score (an extraction error) loses every step. A tie keeps the re-read, the current catalog text,
  unless the filed record carries later work the scores do not show (later_work, S865): a named gap in score.gaps,
  score.course_renumbers, or a run later than the college's first read at the base (a plan's or a targeted pass's
  record). Clovis's six ties of 2026-12-07 (hunt-programs-keep-better-tie-drops-later-work) were each such a record
  and were restored by hand. A program with no filed record keeps its new record.

  A filed record a test pins is restored whatever the order says (pin_tests, S865): a test file under tests/ that
  names the college (its name or its folder) and the control number as a quoted string holds the record to what is
  filed, so replacing it turns the merge red (COBIx's blockers on #4363, #4367 and #4368, 2026-12-08:
  hunt-programs-keep-better-replaces-pinned-record). The why names the tests, and the account and the last line list
  every test that names one of this run's programs, to run before the PR.

  The order of the holds and tests, first that applies decides (COBIx on #3544 and #3547, S684 and S685):
    1. a program whose live row a person checked is never replaced. With a filed record it is restored; with no
       filed record at the base the new record moves to <folder>/held_for_person/ (outcome held), and no dispatch
       names it. The check is read first, whatever the base files.
    2. own program, both tests above. Where the live row already holds this run, a failing re-read is a wrong
       record live: it is held for a person (main's file restored, if any) and the why names the live run.
    3. when the conductor's live read supplies live_runs, a live row holding this run is already posted (a second
       pass after the reread posted): the record stays on the branch, the outcome is posted, and no dispatch adds
       the run again for it. Before S685 such a pass held the row and wrote main's file back, so the branch
       disagreed with the live row.
    4. a live row holding a run other than the filed record's (or any run at all where the base files none) is
       held for a person: the re-read moves to held_for_person/, the filed record (if any) is restored, and the
       why names both runs. A wave loads from its branch before it merges, so the live row can come from a run main
       lacks, and "better" judged against main would judge the wrong record.
    5. no filed record keeps the new one; otherwise the order of "better" below.
  A control number live_runs omits has no live row to protect, so a supplied live_runs must hold every live row of
  the college: its count must equal the database's (read_live_runs), or the run stops. Without live_runs the script runs as before and the
  account says live_runs: "not supplied". A control number in either list is a string of five ASCII digits and a
  run is ASCII digits; anything else stops the run.

THE SCORES COMPARED. compare() reads each file's stored score: the re-read's was written by this run's scorer, the
filed record's at its own extraction, possibly under an older scorer (the units rules, the printed floor). A fresh
score of the filed side needs the program's closed course list (coci_program_courses, read live at capture) and the
page text the record was read from (sources.json keeps only text_chars). Neither is committed, so this script cannot
re-score the filed record offline and compares the stored scores as filed (COBIx on #3544, finding 3, measured S684).
The rescore passes (_program_requirements_rescore.py, _program_requirements_floor_rescore.py) bring a filed record's
arithmetic up to a later rule where they can. A decision that turns on the arithmetic or the share between records
scored under different rules is the one this limit can misjudge; the account's `why` names the step that decided.

A worse re-read is replaced by main's file byte for byte, so its extracted_run is main's. step=reread posts one
extraction run's records; with no run named it takes the highest run in the folder, which is main's once every
record of the new run is restored. So the account names the dispatch with the run pinned (input `force`, which the
workflow passes as EXTRACTED_RUN), one per run whose kept or new records no reread receipt has posted, or "no
dispatch". With live_runs supplied the live read decides in place of the receipts: a run is named whenever one of its
kept or new records is live at an earlier run (a second pass, after a receipt), and stays out when all are live at
that run or a later one (S685; COBIx on #3558). A kept or new record with no live row is listed as needs_load on one
step=load dispatch, which inserts it; the reread function replaces rows and inserts none. A second extraction on the same branch is carried: the account keeps every earlier run's decisions,
and that run's kept records still in the folder keep their own dispatch.

THE HOLD. No hold stops a paid read on the ground that a re-read came back worse: the reconcile file's `hold` keys
guard reconcile steps only, and the reader's held() lists (held_no_gain, held_worse_window, held_opens_on_list)
hold a passing filed record only where the new window names no larger share than the one it was read from. The
account marks each restored program with what held() says at the next read of this capture (`next_read_held`), and
lists the rest as `next_read_pays`.

--checked is required: the conductor's live read of checked rows, {"by_college": {"<college>": ["<control number>",
...]}, "live_runs": {"<college>": {"<control number>": "<extracted_run>"}}, "count": {"<college>": <live rows>}}; a
college absent from by_college has no checked rows. live_runs is optional; supplied, it needs count. It writes <folder>/reread_keep_better.json, prints one line a
program, writes nothing to Supabase and calls no model.

Run from the repo root, after extract=1 filed the college on its branch:
  python3 kb/_program_reread_keep_better.py kb/program_requirements_college/<slug> --checked <file>
      [--base origin/main] [--run <extraction run>] [--dry-run]
"""
import argparse
import glob
import json
import os
import re
import subprocess
import sys
import time

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

ACCOUNT = "reread_keep_better.json"
TIE = "equal on every step: the re-read is the current catalog text"
HELD_DIR = "held_for_person"
WORKFLOW = "program-requirements-college.yml"
RUN_INPUT = "force"   # the workflow's input that pins step=reread to one extraction run (EXTRACTED_RUN)
ARITH_ORDER = ("equal", "unstated_pass", "incomplete_major_equal", "unequal", "unstated_fail", "incomplete")


def none_placed(score: dict | None) -> bool | None:
    cov = (score or {}).get("coverage") or {}
    if "none_placed" in cov:
        return bool(cov["none_placed"])
    if not score:
        return None
    from _program_requirements_score import places_none
    return places_none(score)


def passes_live(score: dict | None) -> bool:
    from _program_requirements_score import passes_live as pl
    return bool(score) and pl(score)


def major_equal(score: dict | None) -> bool:
    """The record's major adds to the major total the page prints (the scorer's arithmetic.major)."""
    return ((((score or {}).get("arithmetic") or {}).get("major") or {}).get("status")) == "equal"


def arith_key(score: dict | None, other: dict | None = None) -> str | None:
    """The record's arithmetic as step 6 ranks it. Beside `other`, an incomplete record whose major equals reads
    "incomplete_major_equal" only where other reads unequal with a major that does not equal: there the incomplete
    record has the major right and the other has not. Against an unequal record whose own major equals (it holds
    the general education units the incomplete one lost) it is a plain incomplete, below unequal as before
    (S741 review: 79 filed records at 27 colleges read unequal at the degree with the major equal)."""
    a = (score or {}).get("arithmetic") or {}
    status = a.get("status")
    if status == "unstated":
        return "unstated_pass" if a.get("pass") is True else "unstated_fail"
    if status == "incomplete" and major_equal(score) and other is not None \
            and ((other.get("arithmetic") or {}).get("status")) == "unequal" and not major_equal(other):
        return "incomplete_major_equal"
    return status


def arith_rank(score: dict | None, other: dict | None = None) -> int:
    k = arith_key(score, other)
    return ARITH_ORDER.index(k) if k in ARITH_ORDER else len(ARITH_ORDER)


def share(score: dict | None):
    v = ((score or {}).get("coverage") or {}).get("share")
    return v if isinstance(v, (int, float)) and not isinstance(v, bool) else None


STEPS = (
    ("score.pass", lambda s: (s or {}).get("pass") is True),
    ("passes_live", passes_live),
    ("score.coverage.pass", lambda s: ((s or {}).get("coverage") or {}).get("pass") is True),
    ("coverage.none_placed false", lambda s: none_placed(s) is False),
)


def compare(filed: dict | None, reread: dict | None) -> tuple[str, str]:
    """("filed" or "reread", why) for two scores, by the order in the module's docstring; a tie takes the re-read."""
    f, r = filed or None, reread or None
    for name, good in STEPS:
        a, b = good(f), good(r)
        if a != b:
            return ("filed", "the filed record holds %s and the re-read does not" % name) if a else \
                   ("reread", "the re-read holds %s and the filed record does not" % name)
    a, b = share(f), share(r)
    if a is not None and b is not None and a != b:
        return ("filed", "the filed record covers more (share %s against %s)" % (a, b)) if a > b else \
               ("reread", "the re-read covers more (share %s against %s)" % (b, a))
    a, b = arith_rank(f, r), arith_rank(r, f)
    if a != b:
        fs, rs = arith_key(f, r), arith_key(r, f)
        return ("filed", "the filed arithmetic reads %s, the re-read's %s" % (fs, rs)) if a < b else \
               ("reread", "the re-read's arithmetic reads %s, the filed record's %s" % (rs, fs))
    return "reread", TIE


def _page(url: str | None) -> str:
    """An address as one page: no fragment (a PDF's #page=), no trailing slash, scheme and host in lower case. The
    query stays: p.php?id=9 and p.php?id=12 are two programs' pages."""
    import urllib.parse
    p = urllib.parse.urlsplit((url or "").strip())
    return urllib.parse.urlunsplit((p.scheme.lower(), p.netloc.lower(), p.path.rstrip("/"), p.query, ""))


def page_is_own(rec: dict, source: dict | None = None, note: dict | None = None,
                siblings: list | None = None) -> str | None:
    """What the committed files show of the page the re-read was read from being the program's own, or None.
    A text shows it when it names every word of the program's title (the pilot's title_tokens) and the scorer's
    heading_award_check, read over that text, finds no other award. The texts, in order:
      * the last segment of the record's source_url, where the reader's slug_awards names the program's award, or
        names none on an address with no award ending (a CourseLeaf program address:
        .../criminal-justice/administration-justice-ast/);
      * the capture's entry for the control number in sources.json, when its source.url is the record's page: the
        reader's heading_named (a PDF window whose heading names the program), its page title less the site's name,
        then its h1.
    A directory never counts: .../administration-justice/community-service-officer-certificate-achievement/ names
    Administration of Justice in its directory and is another program's page.
    The address must name the title and nothing else (S685 second reader, round 1): its last segment, less a term or
    year suffix (-fall-2026, -2026fa, -2026v2) and the trailing run of award words (-ast, -aa-t-degree,
    -associate-in-arts-for-transfer, -certificate-of-achievement, -coa), holds exactly the title's words, so Public
    Health never passes on public-health-science-ast nor Photography on analog-photography-coa. "2.0" is a word of
    its own: a TMC's 2.0 version is a COCI program apart from the first (Communication Studies against Communication
    Studies 2.0), so a page and a title agree on it or nothing shows the page is the program's. A page title or h1
    must name every title word and agree on 2.0. And the capture's title or h1 must not name another award: a PDF
    window whose first line reads "Students completing the Associate in Arts for Transfer in Psychology" is the
    AA-T's, whatever heading_named says (Santa Rosa Junior 16986, A.A.).
    An address whose award ending was stripped must have that ending read as the program's award (COBIx on #3553,
    finding 1): AWARD_TAIL strips endings slug_awards cannot name (-ca, -cert, -degree, -adt, -aa-t-degree,
    -associate-arts-transfer), and #3553's address test passed such an ending as naming no award, so the
    Welding Technology A.S. (College of the Redwoods 01821) passed on welding-technology-ca-fall-2025, the
    certificate's page. Where an ending was stripped and slug_awards names nothing, or not the program's kind, the
    address shows nothing; an address with no award ending is read as before. note, when given, gets the stripped
    ending as note["award_tail"] ("" when none), which keep_better writes on the decision row.
    An address with no award ending shows nothing where another program at the college (siblings: the capture's
    sources.json entries, {control_number, title, award}) has the same title words and another award kind (COBIx on
    #3557, 7011458372): two awards share the title, so the bare address cannot say whose page it is (College of the
    Redwoods' Welding Technology certificate passed on welding-technology-fall-2025, the A.S.'s page). The row then
    falls back to the capture's page title or h1; note["shared_title"] names the other programs.
    A word and its plural are one word (S741, PLURAL_FOLD_ON): the state's file titles Cuyamaca 18637 "University
    Studies: Social and Behavioral Science" and its own page's address and title print "Sciences", so the re-read
    that placed 92 of its 92 listed courses under the generic heading "Requirements" was set aside (S727). The fold
    is a second reading, taken only where the exact one shows nothing: an address counts only while the capture's
    own entry names that page for the program (a sister college's page on a shared host prints the same last
    segment), and never where another program at the college has a title that holds every word of this one's only
    once a plural is folded (plural_longer, which takes in plural_twins: "Art" beside "Studio Arts", "Art History"
    beside "History" never, but "Athletics" beside "Athletic Trainer Aide"; the fold could not say whose page it
    is). A page title or h1 is folded with its award phrase set aside (AWARD_PHRASE), so "Art" is never read in
    "Associate in Arts" nor "Sciences" in "Associate of Science", and it names the program only where it prints
    nothing beside the title's words but an award's words or a program code (fold_names): "Social Science" is not
    named by "Liberal Arts: Social and Behavioral Sciences Emphasis" (S742, the second reader's finding: handed
    every sibling's page, the first fold admitted 386 programs on a page that was another's). The exact reading
    above it is as it was. The statewide self-recall, own pages and siblings' pages both:
    tests/program_keep_better_plural_s741_test.py."""
    import urllib.parse
    import _program_requirements_college as C
    from _program_requirements_pilot import award_kind
    from _program_requirements_score import heading_award_check
    title = rec.get("title") or ""
    want = page_words(title)
    if not want:
        return None

    def award_ok(text: str) -> bool:
        chk = heading_award_check({"program": {"section_heading": text}}, rec.get("award"),
                                  rec.get("control_number"), title)
        return bool(chk.get("pass"))

    url = rec.get("source_url") or ""
    parts = urllib.parse.urlsplit(url)
    slug = urllib.parse.unquote(parts.path).rstrip("/").rsplit("/", 1)[-1].lower()
    bare = TERM_TAIL.sub("", slug)
    named = AWARD_TAIL.sub("", bare)
    if note is not None:
        note["award_tail"] = bare[len(named):]
    awards = C.slug_awards(urllib.parse.urlunsplit(parts._replace(path="/" + bare)))
    # An award ending stripped from the address must be one slug_awards reads as the program's kind; with no
    # ending stripped, an address that names no award still passes (COBIx on #3553, finding 1).
    award_named = award_kind(rec.get("award")) in awards if bare != named else \
        (not awards or award_kind(rec.get("award")) in awards)
    kind = award_kind(rec.get("award"))
    shared = sorted(str(x.get("control_number")) for x in siblings or []
                    if str(x.get("control_number")) != str(rec.get("control_number"))
                    and page_words(x.get("title")) == want and award_kind(x.get("award")) != kind)
    shared_kinds = {award_kind(x.get("award")) for x in siblings or [] if str(x.get("control_number")) in shared}
    if shared and note is not None:
        note["shared_title"] = shared
    if award_named and bare == named and not awards and shared:
        award_named = False
    if named and page_words(named) == want and award_ok(re.sub(r"[-_]+", " ", bare)) and award_named:
        return "the address's last segment %r names the program" % slug[:80]
    src = (source or {}).get("source") if isinstance((source or {}).get("source"), dict) else {}
    if not src or not url or _page(src.get("url")) != _page(url):
        return None
    # The plural fold (S741), a second reading: only on the page the capture itself names for the program (checked
    # just above), and never where a sibling's title holds this one's words only once a plural is folded (S742).
    fold = PLURAL_FOLD_ON and not plural_longer(rec, siblings)
    if fold and named and singular(page_words(named)) == singular(want) and award_ok(re.sub(r"[-_]+", " ", bare)) \
            and award_named:
        return "the address's last segment %r names the program, a plural aside" % slug[:80]
    texts = [(key, C.TITLE_SPLIT.split((src.get(key) or "").strip())[0]) for key in ("title", "h1")]
    if any(text and not award_ok(text) for _, text in texts):
        return None
    if src.get("heading_named") is True:
        return "the capture's window heading names the program (sources.json heading_named)"
    for key, text in texts:
        words = page_words(text)
        # Two awards share the title: a page title or h1 that prints only the title words cannot say whose page it
        # is either (Redwoods' "Welding Technology" over the A.S.'s page), so it must print the program's award
        # (award_kinds_in; S689 review, round 1).
        if shared and not prints_award(text, kind, shared_kinds):
            continue
        if text and want <= words and ("2.0" in want) == ("2.0" in words):
            return "the capture's %s %r names the program" % ("page title" if key == "title" else key, text[:80])
        if fold and text and fold_names(want, text) and ("2.0" in want) == ("2.0" in words):
            return "the capture's %s %r names the program, a plural aside" % (
                "page title" if key == "title" else key, text[:80])
    return None


# S741: a word and its plural read as one word, as a second reading inside page_is_own. PLURAL_FOLD_ON lets a test
# measure the reading with the fold off.
PLURAL_FOLD_ON = True


def singular(words: set[str]) -> set[str]:
    """Each word less one closing s: "sciences" and "science", "arts" and "art". A word of three letters or fewer,
    or one ending in ss ("business"), is left as it is."""
    return {w[:-1] if len(w) > 3 and w.endswith("s") and not w.endswith("ss") else w for w in words}


def plural_twins(rec: dict, siblings: list | None) -> list[str]:
    """The college's other programs whose title differs from this one's by a plural alone, whatever their award:
    with one, a folded page or address could be either's."""
    want = page_words(rec.get("title"))
    return sorted(str(x.get("control_number")) for x in siblings or []
                  if str(x.get("control_number")) != str(rec.get("control_number"))
                  and page_words(x.get("title")) != want and singular(page_words(x.get("title"))) == singular(want))


# S742: the award a page title or h1 prints beside the program's name. The fold reads a title's words in what is
# left, so the award's own "Arts" and "Science" never stand in for a title word.
AWARD_PHRASE = re.compile(r"associates?\s+(?:in|of)\s+(?:arts?|sciences?)|\b(?:a\.?a\.?|a\.?s\.?)\b", re.I)


# The words a page title or h1 may print beside a folded title: an award's own words (the pilot's STOP words, which
# page_words drops, already take in certificate, degree, achievement and program).
FOLD_BESIDE = frozenset({"transfer", "completion", "competency", "proficiency", "accomplishment", "associate",
                         "major", "noncredit"})


def fold_names(want: set[str], text: str) -> bool:
    """Whether a page title or h1 names the title's words (want, from page_words) a plural aside: with its award
    phrase set aside, the text prints every title word, and beside them only an award's words (FOLD_BESIDE) or a
    program code (a token carrying a digit: "CE1027", "N0470", "5691"). The exact reading asks only that the text
    hold the title's words; the fold, which loosens each word, asks that it hold nothing else."""
    words = singular(page_words(AWARD_PHRASE.sub(" ", text or "")))
    need = singular(want)
    return need <= words and all(w in FOLD_BESIDE or any(c.isdigit() for c in w) for w in words - need)


def plural_longer(rec: dict, siblings: list | None) -> list[str]:
    """The college's other programs whose title holds every word of this one's once a plural is folded and not as
    written, whatever their award: "Studio Arts" beside "Art", "Athletic Trainer Aide I" beside "Athletics", and
    every plural twin (plural_twins). With one, a folded page title, h1 or address could be the longer title's. A
    title that holds this one's words as written ("Art History" beside "Art") is the exact reading's question,
    which the fold leaves as it was."""
    want = page_words(rec.get("title"))
    out = []
    for x in siblings or []:
        theirs = page_words(x.get("title"))
        if str(x.get("control_number")) != str(rec.get("control_number")) and theirs != want \
                and singular(want) <= singular(theirs) and not want <= theirs:
            out.append(str(x.get("control_number")))
    return sorted(out)


# A catalog term or year after the program's words: -2026, -fall-2026, -2026fa, -2026v2, -2026-27, -intersession.
TERM_TAIL = re.compile(r"(?:-(?:fall|spring|summer|winter|intersession))?-(?:19|20)\d\d(?:fa|sp|su|wi|v\d+)?"
                       r"(?:-(?:19|20)?\d\d)?$|-intersession$")
# The trailing run of award words on a program address, as the committed addresses print them.
AWARD_TAIL = re.compile(
    r"(?:-(?:associates?(?:-(?:in|of))?-(?:arts|science)|(?:for-)?(?:uc-)?transfer|degrees?|a-?[as](?:-?t)?|adt|aas"
    r"|b-?[as]|bachelors?(?:-of-(?:arts|science))?|certificates?|cert|of|in|achievement|achieve|accomplishment"
    r"|completion|competency|proficiency|specialization|noncredit|non-credit|coa|coc|cocn|ca|nc))+$")


# A page title's award words the reader's award_kinds_in does not read (S689 second reader on #3597): a bare
# "Certificate" or "Cert" ("Real Estate Salesperson Cert", Antelope Valley 13260; "NUTRITION AND FOODS (CERTIFICATE)")
# names the certificate class, and "A.S," is A.S. with a comma for its period.
CLASS_WORDS = (("certificate", re.compile(r"\bcert(?:ificate)?s?\b", re.I)), ("degree", re.compile(r"\bdegrees?\b", re.I)))
AWARD_COMMA = re.compile(r"\b(A)\.\s?([AS]),")


def prints_award(text: str | None, kind: str, other_kinds: set) -> bool:
    """Whether a page title or h1 prints the program's award where other programs with its title words hold
    other_kinds. The text is folded first (the scorer's ligature table: "Certiﬁcate"), "A.S," reads as "A.S.", and
    the reader's award_kinds_in decides when it names an award. A text that names none but a class word (a bare
    "Certificate", "Cert", "Degree") prints the program's award only when the class holds the program's kind and
    none of other_kinds, since only then does the word tell the programs apart; an award the pilot's award_kind
    reads as "other" (no COCI award) takes no class word."""
    import _program_requirements_college as C
    from _program_requirements_score import _LIGATURES
    t = "".join(_LIGATURES.get(c, c) for c in text or "")
    t = AWARD_COMMA.sub(r"\1.\2.", t)
    kinds = C.award_kinds_in(t)
    if kinds:
        return kind in kinds
    for cls, pat in CLASS_WORDS:
        if kind != "other" and pat.search(t):
            held = C.NCL_CLASS[cls]
            return kind in held and not (set(other_kinds) & held)
    return False


def page_words(text: str | None) -> set[str]:
    """A name's words for comparing a page with a title: the pilot's STOP words out, a single letter out, and a
    version number kept, 2 and 2.0 alike ("communication-2-studies", "Communication Studies 2.0")."""
    from _program_requirements_pilot import STOP
    out = set()
    for w in re.findall(r"[a-z0-9]+(?:\.[0-9]+)?", (text or "").lower()):
        if w in ("2", "2.0"):
            out.add("2.0")
        elif w not in STOP and len(w) > 1:
            out.add(w)
    return out


# S742: an Academic Plan code, as East Los Angeles prints it beside each award: "Academic Plan", a letter for the
# college, a zero, the state's five-digit control number and a letter for the award (E002456C). PLAN_TOKEN reads
# every such code in a heading, with or without the phrase before it ("Academic Plan E002456C / E045717D").
PLAN_CODE = re.compile(r"Academic\s+Plan\s+[A-Z]0?(\d{5})[A-Z]?(?![A-Za-z0-9])")
PLAN_TOKEN = re.compile(r"(?<![A-Za-z0-9])[A-Z]0?(\d{5})[A-Z]?(?![A-Za-z0-9])")


def plan_code_own(rec: dict, heading: str | None = None) -> str | None:
    """What a heading's Academic Plan code shows of the section being the program's own, or None. Three things, all
    of them: the heading prints "Academic Plan" and a code; every code-shaped token in the heading, behind the
    phrase or not, carries the record's own control number (another program's code beside it shows nothing); and
    the record places its own state list (score.coverage.pass). The last is the reader's finding (S742): the
    catalog can print one program's code over another's section (East Los Angeles 45986, Sports Medicine, is
    headed with 45717's code), so a re-read that carries its own code and another program's courses is not shown
    its own. The code is evidence where it matches, never a rule that every heading holds its own
    (plan_code_recall)."""
    if heading is None:
        record = rec.get("record") if isinstance(rec.get("record"), dict) else None
        heading = ((record or {}).get("program") or {}).get("section_heading")
    heading = str(heading or "")
    cn = str(rec.get("control_number") or "")
    if not cn or not PLAN_CODE.search(heading) or any(c != cn for c in PLAN_TOKEN.findall(heading)):
        return None
    if (((rec.get("score") or {}).get("coverage") or {}).get("pass")) is not True:
        return None
    return ("the heading prints the program's own Academic Plan code (%s), and the record places its own state list"
            % PLAN_CODE.search(heading).group(0))


def plan_code_recall(college_dir: str | None = None) -> dict:
    """plan_code_own's self-recall, over every committed record whose heading prints an Academic Plan code. The held
    answer is the word test's, which reads the heading's own words and never the code: a heading that shares a word
    with the program's title names the program. Counted: named_own (the heading carries a title word and its code is
    the record's own: code and words agree) and named_other (a title word beside another program's code: the code
    shows nothing for such a record, and it is listed); generic_own (no title word, no word that could name a
    program, the record's own code and its own list placed: the rows plan_code_own lets through), generic_unplaced
    (the same heading on a record whose coverage fails: refused) and generic_other; and wrong, a heading whose words
    name ANOTHER program while its code is the record's own, the one way the code could pass a re-read of another
    program's section. other_words lists a heading that names another program beside another code. named_other is
    the case the coverage test answers: 45986's section carries 45717's code, so a code can sit over another
    program's courses."""
    from _program_requirements_pilot import title_tokens
    from _program_requirements_score import heading_content_words
    college_dir = college_dir or os.path.join(HERE, "program_requirements_college")
    out = {"read": 0, "colleges": set(), "named_own": 0, "named_other": [], "generic_own": [], "generic_unplaced": [],
           "generic_other": [], "other_words": [], "wrong": []}
    for path in sorted(glob.glob(os.path.join(college_dir, "*", "records", "*.json"))):
        try:
            with open(path, encoding="utf-8") as fh:
                f = json.load(fh)
        except (OSError, ValueError):
            continue
        record = f.get("record") if isinstance(f.get("record"), dict) else {}
        heading = str((record.get("program") or {}).get("section_heading") or "")
        if not PLAN_CODE.search(heading):
            continue
        out["read"] += 1
        out["colleges"].add(f.get("college"))
        key = [f.get("college"), str(f.get("control_number")), PLAN_CODE.search(heading).group(0)]
        cn = str(f.get("control_number") or "")
        own = bool(cn) and all(c == cn for c in PLAN_TOKEN.findall(heading))    # the code alone, coverage aside
        want = set(title_tokens(f.get("title") or ""))
        if want and want & set(title_tokens(heading)):
            if own:
                out["named_own"] += 1
            else:
                out["named_other"].append(key)
        elif heading_content_words(heading):
            (out["wrong"] if own else out["other_words"]).append(key)
        elif own:
            (out["generic_own"] if plan_code_own(f, heading) else out["generic_unplaced"]).append(key)
        else:
            out["generic_other"].append(key)
    out["colleges"] = sorted(out["colleges"])
    return out


def own_program_why(rec: dict, source: dict | None = None, note: dict | None = None,
                    siblings: list | None = None) -> tuple[str | None, str | None]:
    """(why the re-read does not hold its own program or None, the page evidence that let a generic heading pass or
    None). The heading must share a word with the title (the pilot's title_tokens). A heading that shares none and
    carries no word that could name a program (the scorer's heading_content_words: "REQUIREMENTS", "Course List",
    "Major Requirements") is generic: it passes only where it prints the program's own Academic Plan code
    (plan_code_own, S742) or page_is_own shows the page is the program's own (S685).
    A heading that carries another program's words still fails, whatever the address. Then the scorer's
    heading_award_check. A blank heading names no program and fails. source: the capture's sources.json entry.
    note: handed to page_is_own, which writes the address's stripped award ending there when it is consulted."""
    from _program_requirements_pilot import title_tokens
    from _program_requirements_score import heading_award_check, heading_content_words
    record = rec.get("record") if isinstance(rec.get("record"), dict) else None
    heading = (((record or {}).get("program") or {}).get("section_heading") or "").strip()
    if not heading:
        return "the re-read prints no heading, so nothing shows it read its own program", None
    want = set(title_tokens(rec.get("title") or ""))
    evidence = None
    if want and not want & set(title_tokens(heading)):
        if heading_content_words(heading):
            return ("the re-read's heading %r shares no word with the title %r" % (heading[:80], rec.get("title")),
                    None)
        evidence = plan_code_own(rec, heading) or page_is_own(rec, source, note, siblings)
        if not evidence:
            return ("the re-read's heading %r is generic (it names no program), and nothing in the committed files "
                    "shows its page %s is the program's own" % (heading[:80], (rec.get("source_url") or "")[:120]),
                    None)
    chk = heading_award_check(record, rec.get("award"), rec.get("control_number"), rec.get("title"))
    if not chk.get("pass"):
        return "heading_award_check: %s" % "; ".join(chk.get("why") or [chk.get("status") or "fails"]), None
    return None, evidence


def own_program(rec: dict, source: dict | None = None) -> str | None:
    """Why the re-read does not hold its own program, or None when it does (own_program_why)."""
    return own_program_why(rec, source)[0]


def brief(score: dict | None) -> dict:
    s = score or {}
    cov = s.get("coverage") or {}
    return {"pass": s.get("pass"), "passes_live": passes_live(score), "coverage_pass": cov.get("pass"),
            "none_placed": none_placed(score), "share": share(score), "placed": cov.get("placed"),
            "listed": cov.get("listed"), "arithmetic": arith_key(score)}


def git(cwd: str, *args: str) -> subprocess.CompletedProcess:
    return subprocess.run(["git", *args], cwd=cwd, capture_output=True)


def base_bytes(root: str, base: str, rel: str) -> bytes | None:
    got = git(root, "show", "%s:%s" % (base, rel))
    return got.stdout if got.returncode == 0 else None


# Every committed record's control number is five ASCII digits (18,980 on main, S684). A number, or a string that
# lost its leading zero, would compare equal to nothing and skip the guard, so either stops the run.
CONTROL_NUMBER = re.compile(r"[0-9]{5}")
RUN = re.compile(r"[0-9]+")   # ASCII only: str.isdigit passes other scripts' digits


def control_number(x, where: str) -> str:
    if not (isinstance(x, str) and CONTROL_NUMBER.fullmatch(x)):
        raise SystemExit("%s: %r is not a control number: a control number is a string of five digits and keeps its "
                         "leading zeros (\"05839\", never 5839 or \"5839\")" % (where, x))
    return x


def is_run(v) -> bool:
    return isinstance(v, (str, int)) and not isinstance(v, bool) and bool(RUN.fullmatch(str(v)))


def read_checked(path: str | None, college: str | None) -> set[str]:
    """The control numbers of `college` whose live row a person checked, from the conductor's live read:
    {"by_college": {"<college>": ["<control number>", ...]}}. A college the file does not name has none.
    Anything else stops the run: a checked list read wrong lets a re-read replace a person's reading."""
    if not path:
        raise SystemExit("--checked is required: the live read of checked rows (by_college). Never run without it.")
    with open(path) as fh:
        got = json.load(fh)
    by = got.get("by_college") if isinstance(got, dict) else None
    if not isinstance(by, dict):
        raise SystemExit("%s has no by_college object: refusing to guess the checked rows" % path)
    if not college:
        raise SystemExit("the folder's records name no college, so its checked rows cannot be read")
    rows = by.get(college, [])
    if not isinstance(rows, list):
        raise SystemExit("by_college[%r] is not a list of control numbers" % college)
    return {control_number(x, "by_college[%r]" % college) for x in rows}


def read_live_runs(path: str | None, college: str | None) -> dict | None:
    """The live row's extracted_run for each control number of `college`, from the conductor's live read's optional
    "live_runs" key: {"live_runs": {"<college>": {"<control number>": "<run>"}}}. None when the key is absent (the
    script then compares as before). Malformed stops the run.

    A supplied live_runs must cover the college: the file's "count" names how many live rows the database holds there
    ({"count": {"<college>": <rows>}}, which kb/_live_read_expand.py writes), and it must equal the rows handed in. A
    control number live_runs omits is read as having no live row, so a read of one night's rereads alone named a load
    for 21 kept Cuyamaca records and 1 at Los Angeles Trade-Technical that were live all along (2026-12-08, found
    2026-12-22). A college with no live rows says so with a count of 0."""
    if not path:
        return None
    with open(path) as fh:
        got = json.load(fh)
    if not isinstance(got, dict) or "live_runs" not in got:
        return None
    lr = got["live_runs"]
    if not isinstance(lr, dict):
        raise SystemExit("%s: live_runs is not an object of colleges" % path)
    if not college:
        raise SystemExit("the folder's records name no college, so its live runs cannot be read")
    rows = lr.get(college, {})
    if not isinstance(rows, dict):
        raise SystemExit("live_runs[%r] is not an object of control number to extraction run" % college)
    for k, v in rows.items():
        control_number(k, "live_runs[%r]" % college)
        if not is_run(v):
            raise SystemExit("live_runs[%r][%r]: %r is not an extraction run (ASCII digits)" % (college, k, v))
    counts = got.get("count")
    n = counts.get(college) if isinstance(counts, dict) else None
    if not isinstance(n, int) or isinstance(n, bool):
        raise SystemExit("%s: live_runs is supplied and count[%r] is not a row count. Read every live row of the "
                         "college and give the database's count beside them (the compact form, "
                         "kb/_live_read_expand.py, carries it)" % (path, college))
    if n != len(rows):
        raise SystemExit("%s: live_runs[%r] holds %d rows and the database counted %d: a partial live read would "
                         "name loads for records already live" % (path, college, len(rows), n))
    return {k: str(v) for k, v in rows.items()}


def read_live_read_at(path: str | None) -> str | None:
    """When the conductor took the live read: the --checked file's optional "read_at" (a UTC time,
    YYYY-MM-DDTHH:MM:SSZ), so a dry run prints it beside receipt_on_branch and a person can spot a read older than
    the receipt (COBIx on #3558). None when absent; malformed stops the run."""
    if not path:
        return None
    with open(path) as fh:
        got = json.load(fh)
    at = got.get("read_at") if isinstance(got, dict) else None
    if at is None:
        return None
    if not isinstance(at, str) or not re.fullmatch(r"20\d\d-\d\d-\d\dT\d\d:\d\d:\d\dZ", at):
        raise SystemExit("%s: read_at %r is not a UTC time YYYY-MM-DDTHH:MM:SSZ" % (path, at))
    return at


def read_sources(folder: str) -> dict:
    """The capture's sources.json entries by control number ({} when the folder has none or it does not parse:
    a generic heading then has only its address to show the page is the program's own)."""
    try:
        with open(os.path.join(folder, "sources.json")) as fh:
            got = json.load(fh)
    except (OSError, ValueError):
        return {}
    return {str(x["control_number"]): x for x in got if isinstance(x, dict) and x.get("control_number")} \
        if isinstance(got, list) else {}


def next_read_held(folder: str, cn: str) -> dict | None:
    """What the reader's held() says of the restored record at the next read of this capture (sources.json's entry)."""
    import _program_requirements_college as C
    try:
        with open(os.path.join(folder, "sources.json")) as fh:
            entry = {x["control_number"]: x for x in json.load(fh)}.get(cn)
    except (OSError, ValueError):
        entry = None
    if not entry:
        return None
    return C.held(os.path.join(folder, "records", cn + ".json"), entry, entry)


def posted_runs(root: str, college: str, slug: str) -> set[str]:
    """The extraction runs a reread receipt on this branch posted for the college without an error."""
    out = set()
    for path in glob.glob(os.path.join(root, "kb", "receipts", "program_requirement_records_college_reread_%s_*.json"
                                       % slug)):
        try:
            with open(path) as fh:
                r = json.load(fh)
        except (OSError, ValueError):
            continue
        if r.get("college") == college and r.get("extracted_run") and not r.get("error"):
            out.add(str(r["extracted_run"]))
    return out


def folder_college(folder: str) -> str | None:
    for path in sorted(glob.glob(os.path.join(folder, "records", "*.json"))):
        with open(path) as fh:
            c = json.load(fh).get("college")
        if c:
            return c
    return None


def first_read(root: str, base: str, rel_records: str) -> str | None:
    """The earliest extracted_run among the college's records at the base: the college's first read (None if none)."""
    listed = git(root, "ls-tree", "--name-only", "%s:%s" % (base, rel_records))
    runs = []
    for name in (listed.stdout.decode().split() if listed.returncode == 0 else []):
        if not name.endswith(".json"):
            continue
        got = base_bytes(root, base, "%s/%s" % (rel_records, name))
        try:
            r = str(json.loads(got).get("extracted_run") or "") if got else ""
        except ValueError:
            r = ""
        if RUN.fullmatch(r):
            runs.append(int(r))
    return str(min(runs)) if runs else None


def later_work(filed: dict | None, first: str | None) -> list[str]:
    """What a filed record carries that its stored score does not rank (S865): named gaps, course renumbers, a run
    later than the college's first read. A tie restores a filed record that carries any of them."""
    if not filed:
        return []
    sc, out = filed.get("score") or {}, []
    gaps = [g.get("gap") if isinstance(g, dict) else str(g) for g in (sc.get("gaps") or [])]
    if gaps:
        out.append("a named gap (%s)" % ", ".join(str(g) for g in gaps))
    if sc.get("course_renumbers"):
        out.append("course renumbers")
    run = str(filed.get("extracted_run") or "")
    if first and RUN.fullmatch(run) and int(run) > int(first):
        out.append("run %s, later than the college's first read %s" % (run, first))
    return out


def name_forms(college: str | None) -> list[str]:
    """The college's name as a test may write it: lower case, punctuation folded to spaces ("Trade-Technical" and
    "Trade Technical" alike), and without a trailing "College" or "Community College" where two words or more remain
    ("los angeles trade technical", "clovis community"; "Fullerton College" keeps its word, "fullerton" alone being
    one word)."""
    if not college:
        return []
    words = re.findall(r"[a-z0-9]+", college.lower())
    forms = [" ".join(words)]
    for tail in (["community", "college"], ["college"]):
        if words[-len(tail):] == tail and len(words) - len(tail) >= 2:
            forms.append(" ".join(words[:-len(tail)]))
    return forms


def pin_tests(root: str, college: str | None, slug: str) -> dict[str, list[str]]:
    """{control number: [test files]} for the tests under <root>/tests that name this college (its name or its
    folder) and a control number as a quoted string (S865). Such a test holds the filed record; a file that names
    neither the college nor its folder pins nothing here."""
    tdir = os.path.join(root, "tests")
    pins: dict[str, list[str]] = {}
    names = name_forms(college)
    if not os.path.isdir(tdir):
        return pins
    for path in sorted(glob.glob(os.path.join(tdir, "*.py")) + glob.glob(os.path.join(tdir, "*.js"))):
        try:
            with open(path, encoding="utf-8") as fh:
                text = fh.read()
        except (OSError, UnicodeDecodeError):
            continue
        flat = " " + " ".join(re.findall(r"[a-z0-9]+", text.lower())) + " "
        if not any((" %s " % n) in flat for n in names) and ("program_requirements_college/%s/" % slug) not in text:
            continue
        rel = os.path.relpath(path, root)
        for cn in set(re.findall(r"""["']([0-9]{5})["']""", text)):
            pins.setdefault(cn, []).append(rel)
    return pins


def keep_better(folder: str, base: str = "origin/main", run: str | None = None, checked: set[str] | None = None,
                dry_run: bool = False, out=print, live_runs: dict | None = None,
                live_read_at: str | None = None) -> dict:
    """live_runs: the folder's college's {control number: live extracted_run} (read_live_runs), or None.
    live_read_at: when the conductor took that live read (read_live_read_at), printed beside receipt_on_branch."""
    if checked is None:
        raise SystemExit("the checked rows are required (--checked): never run without them")
    folder = os.path.abspath(folder)
    top = git(folder, "rev-parse", "--show-toplevel")
    if top.returncode != 0:
        raise SystemExit("%s is not inside a git checkout" % folder)
    root = top.stdout.decode().strip()
    base_sha = git(root, "rev-parse", base).stdout.decode().strip() or None
    if not base_sha:
        raise SystemExit("base %s does not resolve; fetch it by name first (git fetch --depth 30 origin main)" % base)
    if run is None:
        with open(os.path.join(folder, "capture.json")) as fh:
            run = str(json.load(fh).get("run") or "")
    run = str(run)
    if not RUN.fullmatch(run):
        raise SystemExit("no extraction run: capture.json names none and --run was not given (%r is not ASCII digits)"
                         % run)
    acct_path = os.path.join(folder, ACCOUNT)
    runs: dict = {}
    if os.path.isfile(acct_path):
        with open(acct_path) as fh:
            runs = json.load(fh).get("runs") or {}
    earlier = {e["control_number"]: e for e in (runs.get(run) or {}).get("programs") or []}
    sources = read_sources(folder)
    # Later work a tie must not drop, and the tests that pin a filed record (S865).
    rel_records = os.path.relpath(os.path.join(folder, "records"), root)
    first = first_read(root, base, rel_records)
    pins: dict[str, list[str]] | None = None
    # The college's programs, for a no-ending address two awards share (page_is_own; COBIx on #3557).
    siblings = list(sources.values())
    rows, college = [], None
    for path in sorted(glob.glob(os.path.join(folder, "records", "*.json"))):
        with open(path, "rb") as fh:
            raw = fh.read()
        rec = json.loads(raw)
        college = college or rec.get("college")
        if pins is None:
            pins = pin_tests(root, college, os.path.basename(folder))
        cn = rec.get("control_number") or os.path.basename(path)[:-5]
        if str(rec.get("extracted_run")) != run:
            if cn in earlier:   # restored by an earlier pass over this run: it stays listed as it was decided
                rows.append(earlier.pop(cn))
            continue
        # Decided again now: an earlier entry (a program held for a person whose record is back in records/, S685's
        # second pass) is not listed beside the new decision.
        earlier.pop(cn, None)
        rel = os.path.relpath(path, root)
        filed_raw = base_bytes(root, base, rel)
        filed = json.loads(filed_raw) if filed_raw is not None else None
        new_score, filed_score = rec.get("score"), (filed or {}).get("score")
        row = {"control_number": cn, "title": rec.get("title"), "award": rec.get("award"),
               "source_url": rec.get("source_url"), "filed_source_url": (filed or {}).get("source_url"),
               "filed_run": (filed or {}).get("extracted_run"), "reread": brief(new_score)}
        note: dict = {}
        not_own, own_page = own_program_why(rec, sources.get(str(cn)), note, siblings)
        if own_page:
            row["own_page"] = own_page
        # A generic heading consulted the address: its stripped award ending ("" for none), so a later reader can
        # list every row kept on address evidence whose address carried one (COBIx on #3553, finding 2).
        if "award_tail" in note:
            row["award_tail"] = note["award_tail"]
        if note.get("shared_title"):
            row["shared_title"] = note["shared_title"]
        live = None if live_runs is None else live_runs.get(str(cn))
        live = None if live is None else str(live)
        if live_runs is not None:
            row["live_run"] = live
        if filed is not None:
            row["filed"] = brief(filed_score)
            row["plain_reread_loses_pass"] = passes_live(filed_score) and not passes_live(new_score)
        # The order (COBIx on #3547): the checked list, own program, a live run equal to this run, a live run other
        # than the filed record's, then "better". A person's check first, whatever the base files (#3544, finding 1).
        if cn in checked:
            if filed is not None:
                row.update(outcome="restored", why="a person checked the live row: the filed record stands")
            else:
                row.update(outcome="held", held_checked=True,
                           why="a person checked the live row, and %s files no record to restore" % base)
        # A live row holding this run while the re-read is not its own program's: a wrong record is already live.
        elif not_own and live == run:
            row.update(outcome="held", held_live_run=True, not_own_program=True,
                       why="the live row already holds run %s, and %s: a wrong record is live, and a person decides"
                           % (live, not_own))
        elif not_own:
            if filed is None:
                row.update(outcome="held", not_own_program=True, why="no filed record, and " + not_own)
            else:
                row.update(outcome="restored", why=not_own, not_own_program=True)
        # This run is live already (a reread posted it): its record stays on the branch, and no dispatch names it.
        elif live == run:
            row.update(outcome="posted", why="the live row already holds run %s: a reread posted it" % run)
        # A live row from a run the base does not hold: "better" against the base judges the wrong record (finding 2).
        elif live is not None and (filed is None or live != str(row["filed_run"])):
            row.update(outcome="held", held_live_run=True,
                       why=("the live row holds run %s and %s files run %s: a person compares them"
                            % (live, base, row["filed_run"])) if filed is not None else
                           ("the live row holds run %s and %s files no record: a person compares them" % (live, base)))
        elif filed is None:
            row.update(outcome="new", why="no filed record on %s" % base)
        # A test pins the filed record: replacing it turns the merge red (S865; COBIx on #4363, #4367, #4368).
        elif pins.get(str(cn)):
            row.update(outcome="restored", pinned_by=pins[str(cn)],
                       why="a test pins the filed record (%s): update the pin before keeping a re-read"
                           % ", ".join(pins[str(cn)]))
        else:
            side, why = compare(filed_score, new_score)
            work = later_work(filed, first) if why == TIE else []
            if work:
                row.update(outcome="restored", later_work=work,
                           why="equal on every step, and the filed record carries later work: " + "; ".join(work))
            else:
                row.update(outcome="restored" if side == "filed" else "kept", why=why)
        if not dry_run and row["outcome"] == "held":
            os.makedirs(os.path.join(folder, HELD_DIR), exist_ok=True)
            with open(os.path.join(folder, HELD_DIR, cn + ".json"), "wb") as fh:
                fh.write(raw)
            if filed is None:
                os.remove(path)
        if not dry_run and row["outcome"] in ("restored", "held") and filed is not None:
            with open(path, "wb") as fh:
                fh.write(filed_raw)
        rows.append(row)
    # A program held for a person earlier in this run's account stays listed (its file is in held_for_person/).
    rows.extend(e for e in earlier.values() if e.get("outcome") == "held")
    college = college or folder_college(folder)
    labels = {"kept": "kept re-read", "restored": "restored filed", "new": "new record", "held": "for a person",
              "posted": "already live"}
    for row in rows:
        if row["outcome"] == "restored" and "next_read_held" not in row:
            h = None if dry_run else next_read_held(folder, row["control_number"])
            row["next_read_held"] = (h or {}).get("reason")
        out("%-6s %-15s %s" % (row["control_number"], labels[row["outcome"]], row["why"]))
    after = []
    for path in sorted(glob.glob(os.path.join(folder, "records", "*.json"))):
        with open(path) as fh:
            after.append(json.load(fh))
    kept_passing = {}
    try:
        with open(os.path.join(folder, "kept_passing.json")) as fh:
            kp = json.load(fh)
        if str(kp.get("run")) == run:
            # An entry an only= filing carried over from an earlier run names that run (S697); it is not this one's.
            # This run's own entries carry no run key; a carried one always does, and one whose run the earlier
            # file did not record carries None, which is never this run (S703 follow-up, f-followup-four-left-s697).
            kept_passing = {e["control_number"]: e.get("reason") for e in kp.get("programs") or []
                            if "run" not in e or str(e["run"]) == run}
    except (OSError, ValueError):
        pass
    # Records main files that this filing dropped (the capture found no page for a failing one): reread never
    # deletes a live row, so each stays live as main holds it; named here so nobody counts them as re-read.
    have = {os.path.basename(p) for p in glob.glob(os.path.join(folder, "records", "*.json"))}
    listed = git(root, "ls-tree", "--name-only", "%s:%s" % (base, rel_records))
    dropped = []
    for name in (listed.stdout.decode().split() if listed.returncode == 0 else []):
        if name.endswith(".json") and name not in have:
            got = base_bytes(root, base, "%s/%s" % (rel_records, name))
            dropped.append({"control_number": name[:-5],
                            "filed_passes_live": passes_live(json.loads(got).get("score")) if got else None})
    restored = [r for r in rows if r["outcome"] == "restored"]
    counts = {
        "reread": len(rows), "kept": sum(r["outcome"] == "kept" for r in rows), "restored": len(restored),
        "restored_filed_pass": sum(bool((r.get("filed") or {}).get("passes_live")) for r in restored),
        "restored_not_own_program": sum(bool(r.get("not_own_program")) for r in restored),
        "restored_pinned": sum(bool(r.get("pinned_by")) for r in restored),
        "restored_later_work": sum(bool(r.get("later_work")) for r in restored),
        "held_for_person": sum(r["outcome"] == "held" for r in rows),
        "held_checked": sum(bool(r.get("held_checked")) for r in rows),
        "held_live_run": sum(bool(r.get("held_live_run")) for r in rows),
        "new": sum(r["outcome"] == "new" for r in rows),
        "already_live": sum(r["outcome"] == "posted" for r in rows),
        "kept_on_own_page": sum(bool(r.get("own_page")) and r["outcome"] in ("kept", "new", "posted") for r in rows),
        "plain_reread_would_lose_pass": sum(bool(r.get("plain_reread_loses_pass")) for r in rows),
        "kept_by_extraction_guard": len(kept_passing),
        "run_places_none_after": sum(1 for r in rows if r["outcome"] in ("kept", "new", "restored", "posted") and
                                     (r["filed"] if r["outcome"] == "restored" else r["reread"]).get("none_placed")),
        "folder_places_none_after": sum(1 for rec in after if none_placed(rec.get("score"))),
        "records_after": len(after),
        "dropped_by_filing": len(dropped),
        "dropped_filed_passes": sum(bool(d["filed_passes_live"]) for d in dropped),
    }
    runs[run] = {"base": base, "base_sha": base_sha, "decided": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
                 "counts": counts, "kept_by_extraction_guard": kept_passing,
                 "next_read_pays": sorted(r["control_number"] for r in restored if not r.get("next_read_held")),
                 "dropped_by_filing": dropped, "programs": rows}
    # The dispatches: each run whose kept or new records are still in the folder at that run, pinned by the run so
    # reread never falls back to main's run. Without live_runs, a run a reread receipt on this branch has posted is
    # never named again. With live_runs, the live read decides instead (S685's second pass, after a receipt): a run
    # is named whenever one of its kept or new records is not live at that run, and a run whose kept and new records
    # are all live at it stays out (COBIx: never post a run twice for nothing).
    posted = posted_runs(root, college or "", os.path.basename(folder))
    at_run: dict[str, int] = {}
    for rec in after:
        at_run[str(rec.get("extracted_run"))] = at_run.get(str(rec.get("extracted_run")), 0) + 1
    dispatch, carried, needs_load = [], {}, []
    branch = git(root, "rev-parse", "--abbrev-ref", "HEAD").stdout.decode().strip() or None
    for r_id in sorted(runs, key=int):
        decided = {e["control_number"] for e in runs[r_id].get("programs") or [] if e.get("outcome") in ("kept", "new")}
        still = sorted(rec["control_number"] for rec in after
                       if str(rec.get("extracted_run")) == r_id and rec.get("control_number") in decided)
        if r_id != run:
            carried[r_id] = still
        # A record already live at its run (outcome posted) never makes a dispatch; one that rides along with a run
        # dispatched for its other records is named, since step=reread writes every record of the run again.
        live_at = sorted(rec["control_number"] for rec in after if str(rec.get("extracted_run")) == r_id
                         and rec.get("control_number") in {e["control_number"] for e in runs[r_id].get("programs")
                                                           or [] if e.get("outcome") == "posted"})
        # With live_runs, three ways (COBIx on #3558, 7011565769): a record live at an earlier run names the reread
        # (not_live_at_run); a record with no live row needs step=load, since the reread function replaces rows and
        # inserts none (needs_load), and alone it names no reread; a record live at this run or a later one is out
        # (the function keeps a later row, so the runs are compared as numbers, never tested for inequality).
        if live_runs is None:
            not_live, name = None, bool(still) and r_id not in posted
        else:
            not_live = [cn for cn in still if live_runs.get(str(cn)) is not None
                        and int(live_runs[str(cn)]) < int(r_id)]
            needs_load += [cn for cn in still if live_runs.get(str(cn)) is None and cn not in needs_load]
            name = bool(not_live)
        if name:
            dispatch.append({"workflow": WORKFLOW, "ref": branch,
                             "inputs": {"college": college, "step": "reread", RUN_INPUT: r_id},
                             "posts": len(still), "control_numbers": still,
                             **({"not_live_at_run": not_live} if not_live is not None else {}),
                             **({"receipt_on_branch": True, "live_read_at": live_read_at or "not stated"}
                                if r_id in posted else {}),
                             **({"already_live": live_at} if live_at else {})})
    load_skips = []
    if needs_load:
        # step=load inserts the branch's committed records unchecked and never touches a row already there, so one
        # load covers every run's records that have no live row. It posts what the reader's load_rows posts, so a
        # record load_rows skips (one that places none of its courses, an extraction error) is listed with its
        # reason and never named, or every later pass would name the same load for nothing (S689 review, round 1).
        import _program_requirements_college as C
        posts, skips = C.load_rows(college, folder)
        posted_cns = {str(r["control_number"]) for r in posts}
        why = {str(x["control_number"]): x["why"] for x in skips}
        load_skips = [{"control_number": cn, "why": why.get(str(cn), "not among the rows load_rows posts")}
                      for cn in sorted(needs_load) if str(cn) not in posted_cns]
        needs_load = sorted(cn for cn in needs_load if str(cn) in posted_cns)
    if needs_load:
        dispatch.append({"workflow": WORKFLOW, "ref": branch, "inputs": {"college": college, "step": "load"},
                         "posts": len(needs_load), "control_numbers": needs_load, "needs_load": needs_load,
                         **({"load_skips": load_skips} if load_skips else {})})
    tests_to_run = sorted({t for r in rows for t in (pins or {}).get(str(r["control_number"]), [])})
    acct = {
        "college": college, "run": run, "written": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "rule": "a checked live row restores, or is held where the base files none; then own program (a heading "
                "sharing a title word, or a generic heading on a page the address or the capture shows is the "
                "program's own; then heading_award_check), where a failing re-read is restored, or held where the "
                "base files none or the live row already holds this run; then a live row holding this run keeps "
                "its record and names no dispatch; then a supplied live run other than the filed record's is held "
                "for a person; then first difference decides: score.pass, passes_live, coverage.pass, none_placed "
                "false, higher share, arithmetic equal / unstated passing / unequal / unstated failing / incomplete; "
                "a tie keeps the re-read unless the filed record carries later work (named gaps, course renumbers, a run "
                "later than the college's first read); a filed record a test pins is restored; no filed record keeps "
                "the new one (d-reread-keep-the-better-s683; COBIx on #3544 and #3547; S865)",
        "checked": sorted(checked),
        # Every test that names one of this run's programs: run them before the PR (S865).
        "tests_to_run": tests_to_run,
        "live_runs": "not supplied" if live_runs is None else {str(k): str(v) for k, v in sorted(live_runs.items())},
        **({"live_read_at": live_read_at} if live_read_at else {}),
        # Records with no live row that a load would not insert, with load_rows' reason: for a person, never a dispatch.
        **({"load_skips": load_skips} if load_skips else {}),
        "dispatch": dispatch or "no dispatch: no run holds a kept or new record that a reread has not posted",
        "carried_runs": carried,
        "counts": counts,
        "runs": runs,
    }
    if not dry_run:
        with open(acct_path, "w") as fh:
            json.dump(acct, fh, indent=1, ensure_ascii=False)
            fh.write("\n")
    out("%s run %s: re-read %d, kept %d, restored %d (%d filed passes, %d not its own program), for a person %d, "
        "new %d, already live %d; a plain reread would lose %d filed passes; the extraction's guard kept %d; dropped "
        "by the filing %d (%d filed passes); places none after: %d of this run, %d of %d in the folder%s"
        % (college, run, counts["reread"], counts["kept"], counts["restored"], counts["restored_filed_pass"],
           counts["restored_not_own_program"], counts["held_for_person"], counts["new"], counts["already_live"],
           counts["plain_reread_would_lose_pass"], counts["kept_by_extraction_guard"], counts["dropped_by_filing"],
           counts["dropped_filed_passes"], counts["run_places_none_after"], counts["folder_places_none_after"],
           counts["records_after"], " (dry run: nothing written)" if dry_run else ""))
    out("tests to run before the PR: " + (", ".join(tests_to_run) if tests_to_run else "none name these programs"))
    for d in dispatch:
        out("dispatch: %s on %s, %s" % (d["workflow"], d["ref"], ", ".join("%s=%s" % kv for kv in d["inputs"].items())))
    if not dispatch:
        out("no dispatch")
    return acct


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("folder", help="kb/program_requirements_college/<slug>, after extract=1 filed it")
    ap.add_argument("--checked", required=True,
                    help="the conductor's live read: {\"by_college\": {college: [control numbers]}, optional "
                         "\"live_runs\": {college: {control number: extracted_run}} with \"count\": {college: "
                         "the database's live rows}, optional \"read_at\": "
                         "the read's UTC time}")
    ap.add_argument("--base", default="origin/main", help="the ref holding the filed records (default origin/main)")
    ap.add_argument("--run", default=None, help="the extraction run (default: capture.json's run)")
    ap.add_argument("--dry-run", action="store_true", help="print the decisions; write nothing")
    a = ap.parse_args(argv)
    college = folder_college(os.path.abspath(a.folder))
    keep_better(a.folder, a.base, a.run, read_checked(a.checked, college), a.dry_run,
                live_runs=read_live_runs(a.checked, college), live_read_at=read_live_read_at(a.checked))
    return 0


if __name__ == "__main__":
    sys.exit(main())
