"""The lines of a course outline's lists that are no outcome and no objective (S880): a line that is only a section
heading, and the page's own words (its button, another section's lines, the mark of an empty field, its approvals); and
the end of a sentence its page broke off, which joins the line above. The label an outline prints before an outcome
("ACCT 120 SLO1 -", "CSLO 2:") leaves its line, and the outcome's own words stay. Letters a page broke are made whole.
A line break that a page prints as a backslash and an n is read first, as the break it stands for (S881).
The outline form's own words leave too (S881): its help text, its headings, the number of a part of the form ("PART 2:"),
and the lead-in ("Upon completion of the course, students will be able to:"), which becomes the list's lead where it has
none.
So does an objective list that is a topic of the course content under a heading like the objectives' own (S881).
settle_lists runs the rules. One copy, used by
the reader (kb/_course_outcomes_read.py settle_row and its reparses), the LA and Ventura districts' readers
(kb/_laccd_elumen_read.py, kb/_vcccd_course_search_read.py) and the loader (kb/_course_outcomes_load.py, for the reads
filed before the rules).
Its own module so the loader, which the daily build runs, never imports the reader: the reader walks its read folders,
and no file the build runs may walk a tree (tests/apply_concurrency_test.py). It runs on the parsed row, after the base
parse and never inside it, so no host's parser fingerprint moves.

Where the headings came from (the live table, 2026-12-29):
- Golden West College prints "Course Outcomes" as the first item of its SLO list. The reader takes "Course outcomes:"
  there as the lead (CCCD_SUBHEAD, S665), but only with the colon, so 484 rows filed the heading as outcome 1.
- College of the Siskiyous' course pages print "SLO:" and the outcomes after the objectives, and the text parse of the
  objectives ran on through both. Los Angeles Southwest College's objective field holds both lists the same way.
- College of the Redwoods and Contra Costa College print a prerequisite course's objectives and "Outcomes" inside the
  objectives; the course's own SLO row holds other statements.
- El Camino College prints the label in a side column over two lines, "Student Learning" and "Outcomes:", and an
  outside read of its PDFs filed half of the label as the one outcome of 13 courses.

Where the page's own words came from (the same table):
- An eLumen course page opens each section with a hidden button, "Toggle", which the page's text keeps as a line. 849
  lists of Mission College, College of the Siskiyous, College of the Redwoods and Contra Costa College ran on to it, and
  17 of the Redwoods' ran on through the next section, "General Education Status".
- The Coast district's pages print "Method(s) of Instruction" after the objectives. 46 of Orange Coast College's lists
  and 9 of Coastline College's ran on through it, 35 of them to the page's foot: its copyright line and "Back to top".
- A field left empty holds a mark. The Santa Ana and Santiago Canyon outlines print "Diversity:" and "N/A" under it;
  College of Marin's objective field holds "NULL", and Fresno City College's syllabi say "No SLO available".
- Foothill College prints "Description" and the course's description between the outcomes and the objectives. All 1,297
  of its SLO lists ran on through both, and 94 held nothing else, for their pages print no outcome.
- Madera College's outline closes with its SLO heading, and the college's form follows. Where no outcome is printed, 20
  lists ran on through the form, from "Course Development Options" to the page's foot.
- Lake Tahoe Community College's course page prints its approvals in the box of the outcomes and before them: each
  general education area or C-ID descriptor, and "Approved" or "Pending". 232 of its 435 SLO lists are those alone. The
  outcomes stand further down the page, and the reader takes them now (list_after_heading in the reader).
- Two objective lists of Moorpark College close with "DELETE" twice, an editor's note on two lines that were to go.
- Four objective lists hold "outcome." or "outcomes." alone, the end of the sentence above (FTV 67 at Riverside City,
  Moreno Valley and Norco: "... to achieve a desired" / "outcome."; Cerro Coso's NURS C154).

Where the form's own words came from (the committed reads and the same table, 2026-12-30):
- Shasta College's form prints its help text in the SLO field. All 867 of its SLO lists opened with it, and the lists of
  three chemistry courses end with a scoring rubric.
- Crafton Hills College prints its lead-in inside the list: 541 SLO lists and 550 objective lists opened with it.
  Reedley College's objective lists do the same (691), and 32 more colleges print one in some lists; 97 wordings.
- The outline of a common course has two parts, the template's and the college's own. The part's number stood as a line
  in 61 SLO lists, 59 of them at Santa Ana and Santiago Canyon colleges, and in 175 objective lists of 15 colleges.
- Crafton Hills College's honors courses open with their base course's lines, under "Base Course: Course Objectives" (40
  lists of 27 courses).
- Ventura College prints "Effective Fall 2018" between its earlier outcomes and the later ones (14 lists); both stay.
- Madera College's form goes on with "Specifications" after 6 SLO lists, and College of the Canyons parts 3 short SLO
  lists with "Lecture" and "Lab".
- The Rancho Santiago district's form names its core competencies, and the outlines of seven high school courses at Santa Ana
  and Santiago Canyon colleges print each name on a line of its own ("1. Communication Skills:", "A. Reading and
  Writing"), with the outcomes under it: 14 lists, where a third to four fifths of the lines were names. In other outlines
  there a name opens an outcome ("Critical Thinking - Students will ..."), and that line stays.
- The Los Angeles district's library, as read on December 31, 2026, holds 15 more lead-ins, in 13 objective lists, typed
  another way: after the item's own number or with a slip of the pen (Southwest's FRENCH 001 and FRENCH 002), with the form's
  word to the writer behind it ("(use action verbs from Bloom's Taxonomy ...)", 3 lists), in the journalism courses' words
  ("... will have had 'hands-on' experience in the following:", 5 lists), or broken by the page over two lines (Southwest's
  MATH 235, MATH 236 and ENGLISH 234). The district's form also begins every SLO with "At the end of the course, a successful
  student will be able to"; West Los Angeles' ADM JUS 014 holds that and a second beginning, and no outcome. None of the
  173,321 lists on file that day for other colleges holds such a line.

Where "Lecture" and "Lab" in an objective list came from (the committed reads, 2027-01-01):
- Compton College's form asks of each objective whether the lecture or the lab teaches it, and its outline prints the
  answer on a line before the objective: 3,877 labels in 402 of the 526 lists of read 53173824932. 382 lists are half
  labels; in 20 an objective runs over lines or stands without a label. These labels leave.
- 749 lists of nine other folders hold one to four such lines over the parts of a list (College of the Canyons' 555
  among them), and they stay: a reader needs them to tell a lab's objectives from a lecture's.

Where the labels came from (the committed reads and the same table):
- Santa Barbara City, Allan Hancock and Lemoore colleges print the course's code and the outcome's number before each
  outcome, Cosumnes River and Los Medanos colleges the number alone, and 22 more colleges do it on a few outlines:
  about 11,000 lines of 3,250 outlines. An objective's label ("Objective 1a:", "LAB OBJECTIVE 2 -") tells it from the
  outcomes beside it, or a lab from a lecture, and stays.

Where the broken letters came from (the same table):
- 16 colleges' pages and PDFs print text that one of their own systems read with the wrong character set, so an
  apostrophe arrives as three letters ("the Resident\u00e2\u20ac\u2122s Rights", 81 lists on seven kinds of source).

Where the written-out line breaks came from (the committed reads, 2027-01-01):
- 14 colleges' outlines hold a line break that their own system wrote as letters: a backslash, or two, and an n. They stand
  in 876 lines of 431 lists, most at Ventura, Moorpark, Oxnard and Citrus colleges. 543 of the lines only end with one. In
  the others a break cuts a sentence, stands between two outcomes, or follows the form's own word ("Part 2:\\\\nIdentify
  many of ...").
- Oxnard's FT R170 prints a whole fire academy so: ten items, each a heading and up to 286 numbered objectives.

Where the objectives filed twice came from (Palomar's reads 44695267546 and 50750366432, 2027-01-01):
- 105 of Palomar's outlines, most of them apprenticeship classes, print "Specific Course Objectives" and no SLO. Each was
  filed with its objectives as its SLOs too. No other host's read on file holds such a list; where a page prints the same
  statements under both headings (593 filed rows, 151 of them Porterville's), both lists stay.
"""
from __future__ import annotations

import hashlib
import importlib.util
import json
import os
import re
import unicodedata
import urllib.parse


def _beside(name: str, file: str):
    """A module of this folder by its file, for each reader loads this one by path."""
    spec = importlib.util.spec_from_file_location(name, os.path.join(os.path.dirname(os.path.abspath(__file__)), file))
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


# The words each report prints over its objectives, and right after them: kb/_objectives_by_system.py holds them, never a
# copy here.
_RECORD = _beside("objectives_by_system", "_objectives_by_system.py")
own_heading, end_heading, content_line = _RECORD.own_heading, _RECORD.end_heading, _RECORD.content_line

# The whole line, and nothing beside it: "Course Outcomes", "Student Learning Objectives (SLO's):", "Course Objectives
# Continued". A heading that groups the lines under it ("LAB OBJECTIVES", "Part 2: Local Course Objectives",
# "For SLO-1:") says something about them and stays. "Couse" is Golden West's own spelling on MUS G111.
HEADING = re.compile(r"(?P<course>(?:course|couse)(?: level)? )?(?:(?:student )?learning )?(?:outcomes?|objectives?)"
                     r"(?:\(s\))?(?: ?\(c?slo['\u2019]?s?\))?(?: ?\(?continued\)?)?:?", re.I)
# A word that opens small. "Learning objectives" can be a topic of a teaching course and "Learning Outcomes" is a title,
# so a line that neither says "course" nor closes with a colon is a heading only when each of its words is capitalized.
SMALL_WORD = re.compile(r"(?<![\w'\u2019(])[a-z]")
# The short names, a field label eLumen prints beside an SLO (Los Angeles Pierce's HUMAN 185 filed it alone), and El
# Camino's label cut at the end of its first line. As printed, capitals and all: "student learning" can end a sentence.
SHORT_NAME = re.compile(r"(?:C?SLO|ILO)['\u2019]?[sS]?:?|Expected SLO Performance:?|Student Learning:?")
NAMES_OUTCOMES = re.compile(r"outcome|\bc?slo", re.I)
# A heading in an objective list whose lines are the course's own SLOs. A plain "Outcomes" says no such thing: at the
# Redwoods and Contra Costa it opens the prerequisite's.
NAMES_SLOS = re.compile(r"\bc?slo['\u2019]?s?\b|\bstudent learning (?:outcomes?|objectives?)\b", re.I)
# The button an eLumen course page prints between one section and the next, which the page's text keeps as a line. On
# another host's page "Toggle" can be a kind of switch, and it stays.
PAGE_BUTTON = "Toggle"
ELUMEN_PAGE = re.compile(r"\.elumenapp\.com/catalog/", re.I)
# The first line of another section on the Coast district's pages, and the two lines at a page's foot. As printed: a
# teaching course can list "Methods of instruction" as a topic, and an art course "Copyright".
NEXT_SECTION = re.compile(r"Method\(s\) of Instruction|\u00a9 ?\d{4}\b.*|Back to top")
# The first line of the section after a host's outcomes, for its SLO lists alone: "Description" can be an art course's
# objective, and on another host's page an item of its own.
NEXT_SECTION_BY_HOST = {"catalog.foothill.edu": re.compile(r"Description"),
                        "madera.curriqunet.com": re.compile(r"Course Development Options|Specifications")}
# An eLumen course page's approvals: an area of general education, or any name right above a status. Only a list that
# holds nothing else is one.
APPROVAL_STATUS = re.compile(r"Approved|Pending")
APPROVAL_AREA = re.compile(r"Area (?:[A-Z]\d?|\d[A-Za-z]?)[.:] \S.*")
# An editor's note in place of a line, by host: a database course names DELETE.
EDITOR_NOTE_BY_HOST = {"catalog.vcccd.edu": re.compile(r"DELETE")}
# The mark of an empty field, the whole line. Each word opens with a capital, for a small "none" can end a wrapped
# sentence; in brackets it is the mark in any case (College of the Redwoods' MA 152). "NA" is no mark (Narcotics
# Anonymous). "NaN" is the word a computer writes for a number it lacks, and eLumen gives it in place of an outcome
# (College of the Siskiyous' EMS 2949 and WELD2949); only those capitals are the mark. Two more are marks only where
# nothing else stays: "NULL", which a database course names, and a pointer to an appendix the outline does not carry
# (Cerro Coso's ADMJ C145).
EMPTY_FIELD = re.compile(r"[Nn]/[Aa]|N(?i:ot applicable|one|o (?:SLO|objective)s? available)|T(?i:o be determined)"
                         r"|\[(?i:none)\]|NaN")
EMPTY_LIST = re.compile(r"NULL|\"NULL\"|(?i:see appendix(?: [a-z0-9]{1,4})?\.?)")
ITEM_NUMBER = re.compile(r"\(?(\d{1,2})(?:[.):]\s*|\s+(?=[A-Z]))(?=\S)")
CLOSED = re.compile(r"[.;:?!][\"'\u201d\u2019)\]]?$")
# The end of a sentence its page broke over two lines, alone on its own. "outcome." is never an outcome, so a list that
# holds it shows the break. A list that holds only other words stays as filed: 178 one-word ends stand in 101 lists of
# 15 hosts (2026-12-29), and a repair of those is its own work.
ONE_WORD_END = re.compile(r"[a-z]+\.")
OUTCOME_END = re.compile(r"outcomes?\.")
ASSESSMENT = re.compile(r"assessment\b", re.I)
# The outline form's own words, each the whole line. Its help text, as Shasta College's form prints it.
HELP_TEXT = ("Broader than Objectives, SLOs are often comprised of what the student can do as a result of combining "
             "several course objectives.")
# The number of a part of the form, which says nothing about the lines under it: "PART 2:", "Part # 1:", "I Part 1:". The
# note after it is the common course template's. A part with a name ("Part 2: Local Course Objectives") says something.
_NOTE = r" ?\(identical and required\)"
_PART = r"(?:I )?part ?(?:# ?)?(?:\d|[ivx]{1,3}|one|two|three|four)\b(?:" + _NOTE + r")?"
PART_NUMBER = re.compile(_PART + r" ?[:.]?", re.I)
# A lead-in and nothing else: when, who, and "will" or "be able to". Any other word stands for something: an outcome
# ("... students will be able to develop an understanding of the ..."), a part of the course ("In addition to the
# objectives above, the 2-unit student will be able to:") or its rank ("Additional Course Objectives: At the ..."), and
# the line stays. `lead` is the lead-in's own words, without the part's number or the section's name before them.
_COURSE = r"(?:this|the) (?:course|class|semester)"
_WHEN = (r"(?:(?:up)?on|after|as a result of)(?: the)?(?: successful(?:ly)?| satisfactory)? (?:completion of|completing) "
         + _COURSE + r"|(?:at|by) the (?:completion|conclusion|end) of " + _COURSE + r"|as a result of this (?:course|learning"
         r" experience)|in the process of completing " + _COURSE
         + r"|in an applied setting, given instructions? and/or demonstrations")
LEAD_IN = re.compile(r"(?:I )?(?:" + _PART + r" ?[:.-]? ?)?(?:(?:course )?(?:student learning )?(?:outcomes|objectives):? )?"
                     r"(?P<lead>(?:(?:" + _WHEN + r") ?,? ?)?(?:(?:a|the|successful) ){0,2}students? (?:will|should|shall|can)"
                     r"(?: be able to)?(?: ?:)?)(?:" + _NOTE + r"|[ :\u2013\u2026-]|\.{3,})*", re.I)
# The same lead-in as it was typed: after the item's own number, without its "to" or with a slip in "will", with the form's
# word to the writer behind it, or as the journalism courses say it. A second beginning after the first is the form's too:
# what follows is the outcome, and here nothing does. "Upon successful completion of this laboratory, ..." parts a list as
# "LAB OBJECTIVES" does, and stays.
LEAD_IN_AS_TYPED = re.compile(
    r"(?:\d{1,2}[.)] ?)?(?P<lead>(?:" + _WHEN.replace(_COURSE, r"(?:this|the) (?:advanced )?(?:course|class|semester)")
    + r") ?,? ?(?:(?:a|the|successful) ){0,2}students? (?:will?|should|shall|can) (?:be able(?: to)?"
    r"|have had ['\u2018\u2019]hands-on['\u2018\u2019] experience in the following)(?: ?:)?)"
    r"(?: students? will be able to)?(?:[ .\u2026]*\(use action verbs\b.*\)\.?)?[ :.\u2013\u2026-]*", re.I)
# The form's mark, in an honors course, over the lines that its base course has too (Crafton Hills College).
BASE_COURSE = re.compile(r"Base Course: Course (?:Student Learning Outcomes|Objectives):?")
# The term from which the outcomes under it stand (Ventura College).
TERM_OF_EFFECT = re.compile(r"Effective (?:Fall|Winter|Spring|Summer) \d{4}:?")
# "Lecture", "Lab" or "Laboratory" alone, in an SLO list. In an objective list they leave only where one stands before each
# item (item_labels): a long list is parted by them, and there they stay.
LECTURE_LAB = re.compile(r"(?:Lecture|Lab(?:oratory)?):?", re.I)
# A heading of the form, by host: the name of a core competency alone on its line, with its number or letter and, where
# the field is empty, "N/A" (Santa Ana and Santiago Canyon colleges). On another host's page one of these can be an item.
FORM_HEADING_BY_HOST = {"sac.curriqunet.com": re.compile(
    r"(?:(?:\d|[a-z]) ?[.:] ?)?(?:Communication Skills|Listening and Speaking|Reading and Writing|Thinking and Reasoning"
    r"|Critical Thinking|Information Management|(?:Information|Technology) Competency|Diversity|Civic Responsibility"
    r"|Life Skills|Careers) ?:?(?: N/A)?", re.I)}
# A scoring rubric: its name alone, right above a line of points or of what the student does, and each such line under it
# (Shasta College's chemistry courses). With no such line the word can be a teaching course's topic, and it stays.
RUBRIC_NAME = "Rubric"
RUBRIC_LINE = re.compile(r"Student Action: .+|\d points? - .+|Scoring \d+ points .+")

# What happened to the lines after an outcomes heading in an objective list, and the words the counts print.
SAME, MOVED, LEFT = "same", "moved", "left"
AFTER_WORDS = {SAME: "the lines after it left too, for the course's SLO row holds the same statements",
               MOVED: "the lines after it became the SLO row the course lacked",
               LEFT: "the heading left alone, for the lines after it are not shown to be the course's SLOs"}
# Why a page's own word left a list, and the words the counts print.
BUTTON, SECTION, EMPTY, LABEL = "button", "section", "empty", "label"
APPROVALS, EDITOR = "approvals", "editor"
HELP, LEAD, PART, BASE, TERM, HALF, RUBRIC = "help", "lead_in", "part", "base_course", "term", "lecture_lab", "rubric"
NAMED = "form_heading"
TOPIC = "content_topic"
SHORT = "cut_short"
TWICE = "objectives_list"
FIELDS = "other_fields"
PAGE_WORDS_WHY = {BUTTON: "the page's button", SECTION: "the lines of the page's next section",
                  EMPTY: "the mark of an empty field", LABEL: "the label of an empty field",
                  APPROVALS: "the course's approvals (general education areas, C-ID descriptors and their status)",
                  EDITOR: "an editor's note to delete the line",
                  HELP: "the form's help text", LEAD: "a lead-in, kept as the list's lead where it had none",
                  PART: "the number of a part of the form", BASE: "the form's mark of a base course",
                  TERM: "the term the outcomes under it took effect", HALF: "\"Lecture\" or \"Lab\" alone on a line",
                  RUBRIC: "a scoring rubric", NAMED: "a heading of the form: a core competency's name alone",
                  TOPIC: "a topic of the course content, under a heading like the objectives' own",
                  SHORT: "a list that stops before the outline's next section, so a part of it is missing",
                  TWICE: "the course's objectives, filed as SLOs from an outline that prints no SLO",
                  FIELDS: "the page's next fields, under a line of text that was read as the SLO heading"}
# The longest line that can be a heading. Of the lists on file that a load takes, six stand under a longer one, 167 to 726
# characters, all at San Diego College of Continuing Education, whose outlines print no SLO heading (S881).
HEADING_MOST = 150
# The keys a settled row keeps its record under; a row parsed again drops them first.
RECORD_KEYS = ("heading_rule", "page_words", "ends_joined", "labels_off", "other_course_labels", "letters_mended", "line_breaks")
# The label before an outcome: the course's code or a cross-listed pair of codes, when printed, the name, and the number.
LABEL_NAME = r"(?:C?SLO|(?:course |student |learning )*outcomes?)\s*[#(]?\s*"
OUTCOME_LABEL = re.compile(
    r"[\s.*\u2022(-]{0,3}(?P<code>(?!" + LABEL_NAME + r"[0-9])(?:[A-Z][A-Z&/.-]{0,11}[ -]{0,2}){1,3}[0-9][0-9A-Z./-]{0,9}"
    r"(?:/[A-Z ]{1,8}[0-9][0-9A-Z.]{0,6})?|(?!" + LABEL_NAME + r"[0-9])[A-Z]{2,8}(?=\s+C?SLO))?\s*[-\u2013\u2014:,]?\s*" + LABEL_NAME +
    r"[0-9]{1,2}(?:\.[0-9]{1,2})?[A-Z]?\)?(?P<sep>(?:\s*[-\u2013\u2014:.;)]\s*)+|\s+|$|(?-i:(?=[A-Z][a-z])))", re.I)
# A word may follow the number with no space: "SLO #1The students should ..." (Compton's MUSI 112, and 13 more lines).
# A second number after the label: "Outcome 1 - 3: ..." speaks of three outcomes.
MORE_NUMBERS = re.compile(r"[0-9]+\s*[-\u2013:.)]")
AGAIN = re.compile(r"(?P<n>[0-9]{1,2})[.)]\s+(?=[A-Z])")
# The flag and the confidence cap of a row whose labels carry another course's number (Allan Hancock's ACCT 105 prints
# "ACCT110 SLO1"): the course was renumbered, or the list is another course's. Its lines stay as printed.
# Text in UTF-8 that a system read as Windows-1252: each letter beyond ASCII arrives as two or three. The first of them
# is A with a circumflex or a tilde, or a with a circumflex and the euro sign, a pair no language prints.
_BYTE = {**{chr(b): b for b in range(0x80, 0x100)},
         **{bytes([b]).decode("cp1252"): b for b in range(0x80, 0xA0) if b not in (0x81, 0x8D, 0x8F, 0x90, 0x9D)}}
_TAIL = "[" + "".join(sorted(c for c, b in _BYTE.items() if b < 0xC0)) + "]"
# The closing quotation mark's third part has no letter and is lost on the way, a trademark sign is written out as TM, and
# a space broken twice arrives as A with a tilde and a low quotation mark. A broken space whose second part became a plain
# space leaves an A with a circumflex that belongs to no word ("sauce \u00c2 -Compare").
BROKEN_LETTER = re.compile("\u00e2\u20acTM|\u00c3\u201a[ \u00a0]|\u00e2\u20ac" + _TAIL + "|[\u00c2\u00c3]" + _TAIL
                           + "|\u00e2\u20ac|(?:(?<= )|^)\u00c2 |(?<![^\\W\\d_ ])\u00c2(?= |$)")
WHOLE_LETTER = {"\u00e2\u20acTM": "\u2019", "\u00e2\u20ac": "\u201d", "\u00c3\u201a ": " ", "\u00c3\u201a\u00a0": " ",
                "\u00c2\u00a0": " ", "\u00c2 ": "", "\u00c2": "", "\u00e2\u20ac\u2039": ""}   # the last is a mark of no width

# A line break written out, one or several in a row. A line that has a backslash before another letter uses it as a slash
# ("motivations\behaviors\norms", Los Angeles Harbor's SOC 021), and there only the doubled one is a break.
WRITTEN_BREAK, DOUBLED_BREAK = re.compile(r"(?:\s*\\{1,2}n)+\s*"), re.compile(r"(?:\s*\\\\n)+\s*")
SLASH = re.compile(r"(?<!\\)\\[A-Za-mo-z]")
# What opens an outcome: a verb, bare or after an adverb ("Safely operate"), or the student ("A student, given PPE, will be
# able to ..."). The verbs are the ones that open the most lines of the committed reads; a word that names a topic as often
# ("design", "research", "project") is not among them.
OUTCOME_VERBS = frozenset("""
    acquire adapt adhere administer advocate analyze annotate anticipate apply appraise approach arrange articulate ascertain
    assemble assess assist assume attain avoid build calculate carry categorize characterize choose cite clarify classify clean
    clear close collaborate collect combine communicate compare compile complete compose comprehend compute conceptualize
    conduct configure connect construct contrast contribute convert cooperate coordinate create critique customize cut debug
    deconstruct deduce define deliver demonstrate deploy derive describe detect determine develop devise diagnose differentiate
    disassemble discern discover discuss display distinguish document doff don draw edit employ engage ensure establish estimate
    evaluate examine execute explain explore expose express extinguish fabricate facilitate follow formulate gather generate go
    identify illustrate implement improvise incorporate infer initiate inspect install integrate interact interpret investigate
    isolate justify know learn lift list listen locate maintain make manage manipulate memorize modify monitor mount move
    navigate observe obtain open operate organize outline paraphrase participate perform place practice predict prepare prevent
    prioritize produce promote provide raise read recall recognize recommend reconstruct relate remove repair replace report
    rescue respond retrieve return revise roll secure select separate set sharpen show simplify simulate sketch solve stop
    summarize synthesize transcribe translate transport troubleshoot understand use utilize validate verify visualize work
    write""".split())
OPENS_AN_OUTCOME = re.compile(r"be able to\b|(?:topic [\d-]+:? )?(?:a|the) students?\b.*\bwill be able to\b", re.I)
# What a list prints before an item: its number, its letter, its label, or a bullet.
ITEM_MARK = re.compile(r"\(?(?P<number>\d{1,3})[.)]+\s*|\(?(?P<letter>[A-Za-z])(?:\.\)?|\))\s*|C?SLO[ -]?(?P<label>\d{1,2})[:.]?\s+"
                       r"|(?P<bullet>[-\u2013\u2014\u2022*\u25aa\u25cf])\s*|(?P<circle>o)\s+")
# Where the break cut a word at its hyphen ("compiling a post-" / "closing trial balance") or a sentence before its period.
CUT_WORD, CLOSING_MARK = re.compile(r"[A-Za-z]-$"), re.compile(r"[.,;:!?)\]]")

OTHER_COURSE_FLAG = "label_names_another_course"
OTHER_COURSE_CONFIDENCE = 75
# The flag and the confidence cap of an SLO row that came out of an objective list (the collection rule "Load, don't
# hold"): the words are the outline's own under its own SLO heading, and the one doubt is where the list ends.
SLOS_FROM_LIST_FLAG = "slos_from_objectives_list"
SLOS_FROM_LIST_CONFIDENCE = 90


def slos_from_list_marks(confidence: int | None, flags: list[str] | None) -> tuple[int, list[str]]:
    """The confidence and flags of an SLO row that came out of an objective list, from its course's own."""
    cap = SLOS_FROM_LIST_CONFIDENCE
    return (cap if confidence is None else min(confidence, cap),
            [f for f in flags or [] if f != "missing_slos"] + [SLOS_FROM_LIST_FLAG])


def heading_only(text: str | None) -> bool:
    """True when the line is a section heading and nothing else. It opens with a capital and closes with no period, so
    the tail of a wrapped sentence ("... to achieve a desired" / "outcome.") is never one."""
    line = " ".join((text or "").split())
    if not line[:1].isupper():
        return False
    m = HEADING.fullmatch(line)
    if m:
        return bool(m.group("course") or line.endswith(":") or not SMALL_WORD.search(line))
    return bool(SHORT_NAME.fullmatch(line))


def _fingerprint(lines: list[str]) -> str:
    """The reader's and the loader's fingerprint."""
    return hashlib.md5(json.dumps(lines, ensure_ascii=False).encode()).hexdigest()


def _shape(lines: list[str]) -> str:
    return "list" if len(lines) > 1 else ("paragraph" if lines else "none")


def statements(lines: list[str]) -> list[str]:
    """The statements a list makes, to compare two lists by: a numbered list's wrapped lines joined to their number,
    then each without its number, case, punctuation or place in the list."""
    numbered, whole = bool(lines and ITEM_NUMBER.match(lines[0])), []
    for line in lines:
        if numbered and whole and not ITEM_NUMBER.match(line):
            whole[-1] += " " + line
        else:
            whole.append(line)
    out = []
    for text in whole:
        while ITEM_NUMBER.match(text):
            text = text[ITEM_NUMBER.match(text).end():]
        out.append(" ".join(re.findall(r"[a-z0-9]+", unicodedata.normalize("NFKC", text).lower())))
    return sorted(out)


def outcomes_after(lines: list[str], at: int) -> tuple[str | None, list[str], int]:
    """(lead-in, outcomes, the place after them) for the list the heading at place `at` opens. It runs to the page's
    button where one prints. A numbered list runs to the end of the last statement that goes on counting: one that
    starts again at 1, or goes on with unnumbered lines after a finished statement, is another list (Los Angeles
    Southwest's lab objectives). Any other list runs to the end."""
    first, lead = at + 1, None
    if first + 1 < len(lines) and lines[first].rstrip().endswith(":") and not ITEM_NUMBER.match(lines[first]):
        lead, first = lines[first], first + 1
    button = next((i for i in range(first, len(lines)) if lines[i].strip() == PAGE_BUTTON), None)
    if button is not None:
        return lead, lines[first:button], button + 1
    if not ITEM_NUMBER.match(lines[first]):
        return lead, lines[first:], len(lines)
    count, end = 0, first
    for i in range(first, len(lines)):
        number = ITEM_NUMBER.match(lines[i])
        if number and int(number.group(1)) <= count:
            break
        if number:
            count, end = int(number.group(1)), i + 1
    while end < len(lines) and not ITEM_NUMBER.match(lines[end]) and (
            not CLOSED.search(lines[end - 1].rstrip()) or ASSESSMENT.match(lines[end])):
        end += 1
    return lead, lines[first:end], end


def split_objectives(lines: list[str], outcomes: list[str],
                     slos_read: bool = True) -> tuple[list[str], str | None, dict | None]:
    """(the objectives left, what happened after the heading, the SLO block that came out of them) for an objective
    list: every heading leaves. Where the last one names the course's SLOs and stands between objectives and more
    lines, those lines are its outcomes: they leave with it when the row's outcomes are the same statements, and become
    the row's outcomes when it has none. Otherwise the heading alone leaves. slos_read False (a read that collects
    objectives alone, its SLOs in another read) never moves a line."""
    heads = [i for i, x in enumerate(lines) if heading_only(x)]
    kept = [x for x in lines if not heading_only(x)]
    words = [i for i in range(len(lines)) if i not in heads]
    middle = [i for i in heads if NAMES_OUTCOMES.search(lines[i]) and words and words[0] < i < words[-1]]
    if not middle:
        return kept, None, None
    at = heads[-1]
    if at != middle[-1] or not NAMES_SLOS.search(lines[at]) or not slos_read:
        return kept, LEFT, None
    lead, own, end = outcomes_after(lines, at)
    if not own or (outcomes and statements(own) != statements(outcomes)):
        return kept, LEFT, None
    rest = [x for i, x in enumerate(lines) if not heading_only(x) and not at < i < end]
    if outcomes:
        return rest, SAME, None
    return rest, MOVED, {"heading": " ".join(lines[at].split()).rstrip(":").rstrip(), "lead": lead, "outcomes": own,
                         "maps_to": None, "shape": _shape(own), "fingerprint": _fingerprint(own)}


def _with_outcomes(block: dict, own: list[str]) -> dict:
    """The outcomes block with these lines, its shape and fingerprint taken again."""
    new = {**block, "outcomes": own, "fingerprint": _fingerprint(own) if own else None}
    if block.get("shape") in ("list", "paragraph"):
        new["shape"] = _shape(own)
    if not own:
        new.update({k: None for k in ("heading", "lead") if k in block})
    return new


def _without(block: dict, places) -> dict:
    """The outcomes block without the lines at these places. No word of the lines that stay changes."""
    lines, maps = block.get("outcomes") or [], block.get("maps_to")
    keep = [i for i in range(len(lines)) if i not in places]
    new = _with_outcomes(block, [lines[i] for i in keep])
    if isinstance(maps, list) and len(maps) == len(lines):
        # What each outcome maps to stands at the outcome's own place.
        maps = [maps[i] for i in keep]
        new["maps_to"] = maps if any(maps) else None
    return new


def _with_objectives(row: dict, lines: list[str]) -> dict:
    """The row with these objectives, and no heading or lead over an empty list."""
    new = {**row, "objectives": lines, "objectives_fingerprint": _fingerprint(lines) if lines else None}
    if not lines:
        new.update(objectives_heading=None, objectives_lead=None)
    return new


def _without_headings(block: dict) -> dict:
    """The outcomes block without its heading lines, which `heading_rule` keeps; the block itself when it holds none."""
    out = {i: x for i, x in enumerate(block.get("outcomes") or []) if heading_only(x)}
    return {**_without(block, out), "heading_rule": {"slo": list(out.values())}} if out else block


def settle_headings(row: dict, slos_read: bool = True) -> dict:
    """The read row with every heading-only line out of its outcomes, its groups and its objectives, shapes and
    fingerprints taken again; the row itself when it holds none. `heading_rule` keeps each line that left ("slo",
    "objective"), what became of the lines after a middle heading ("after") and how many of them left the objectives
    ("lines"), so nothing drops without a record; a group keeps its own."""
    new, groups = _without_headings(row), [_without_headings(g) for g in row.get("groups") or []]
    if any(g.get("heading_rule") for g in groups):
        new = {**new, "groups": groups}
    objectives = row.get("objectives") or []
    out = [x for x in objectives if heading_only(x)]
    if not out:
        return new
    # A row read as groups (a district report) has its SLOs there, each group's for its own college.
    kept, after, block = split_objectives(objectives, new.get("outcomes") or [], slos_read and not groups)
    rule = {**(new.get("heading_rule") or {}), "objective": out}
    if after:
        rule.update(after=after, lines=len(objectives) - len(out) - len(kept))
    new = {**_with_objectives(new, kept), "heading_rule": rule}
    if block:
        new = {**{k: v for k, v in new.items() if k != "no_slos_why"}, **block}
        if "missing_slos" in (new.get("flags") or []):
            new["flags"] = [f for f in new["flags"] if f != "missing_slos"]
    return new


def _said(lines: list[str]) -> list[str]:
    return [" ".join((x or "").split()) for x in lines]


def _elumen(url: str | None) -> bool:
    return bool(ELUMEN_PAGE.search(url or ""))


def approvals_only(said: list[str]) -> bool:
    """True when every line of a list is an approval status, the name right above one, or a general education area."""
    return all(APPROVAL_STATUS.fullmatch(line) or APPROVAL_AREA.fullmatch(line) or APPROVAL_STATUS.fullmatch(below)
               for line, below in zip(said, said[1:] + [""]))


def foreign_lines(lines: list[str], url: str | None, kind: str) -> dict[int, str]:
    """{place: why} for the lines a list took from outside itself, by the page it was read from. The whole of a list
    that is an eLumen page's approvals. Another section's: each line after the page's button or from another section's
    first line on, up to the next heading of outcomes or objectives, whose lines are a list again. An editor's note. An
    empty field's: its mark, and the label it answers, which is the line right above when that is a heading or closes
    with a colon (nothing else tells a label from an outcome). The button is not among them: the heading rule ends an
    SLO block by it."""
    said, out, elumen = _said(lines), {}, _elumen(url)
    if elumen and approvals_only(said):
        return dict.fromkeys(range(len(said)), APPROVALS)
    host = urllib.parse.urlparse(url or "").netloc.lower()
    next_section = NEXT_SECTION_BY_HOST.get(host) if kind == "slo" else None
    note = EDITOR_NOTE_BY_HOST.get(host)
    begun = inside = False
    for i, line in enumerate(said):
        if elumen and line == PAGE_BUTTON:
            inside = begun   # a button before the list's first line ends the section before it
            continue
        begun = True
        if heading_only(line):
            inside = False
        elif inside or NEXT_SECTION.fullmatch(line) or (next_section and next_section.fullmatch(line)):
            inside, out[i] = True, SECTION
        elif note and note.fullmatch(line):
            out[i] = EDITOR
        elif EMPTY_FIELD.fullmatch(line):
            out[i] = EMPTY
            if i and i - 1 not in out and (said[i - 1].endswith(":") or heading_only(said[i - 1])):
                out[i - 1] = LABEL
    rest = [i for i, x in enumerate(said) if i not in out and not heading_only(x) and not (elumen and x == PAGE_BUTTON)]
    if all(EMPTY_LIST.fullmatch(said[i]) for i in rest):
        out.update(dict.fromkeys(rest, EMPTY))
    return out


def buttons(lines: list[str], url: str | None, kind: str) -> dict[int, str]:
    """{place: why} for the page's button."""
    return {i: BUTTON for i, line in enumerate(_said(lines)) if line == PAGE_BUTTON} if _elumen(url) else {}


def page_places(lines: list[str], url: str | None, kind: str) -> dict[int, str]:
    """{place: why} for every line of a list that is the page's own word, for a list that holds no heading."""
    return {**foreign_lines(lines, url, kind), **buttons(lines, url, kind)}


def _words_out(row: dict, find) -> dict:
    """The row without the lines that find(lines, url, kind) names in its outcomes, its groups and its objectives; the
    row itself when it names none. `page_words` keeps each line that left, under its kind and why."""
    url = row.get("report")

    def noted(block, kind, lines, out):
        words = {k: {why: list(x) for why, x in v.items()} for k, v in (block.get("page_words") or {}).items()}
        for i in sorted(out):
            words.setdefault(kind, {}).setdefault(out[i], []).append(lines[i])
        return words

    def without(block):
        lines = block.get("outcomes") or []
        out = find(lines, url, "slo")
        return {**_without(block, out), "page_words": noted(block, "slo", lines, out)} if out else block
    new, groups = without(row), [without(g) for g in row.get("groups") or []]
    if any(g is not old for g, old in zip(groups, row.get("groups") or [])):
        new = {**new, "groups": groups}
    lines = row.get("objectives") or []
    out = find(lines, url, "objective")
    if out:
        kept = [x for i, x in enumerate(lines) if i not in out]
        new = {**_with_objectives(new, kept), "page_words": noted(new, "objective", lines, out)}
    return new


def lead_in(line: str | None) -> str | None:
    """The lead-in that a line is, in its own words, and None for every other line. It opens with a capital or with its
    item's number: a small "student will be able to:" is the end of a line its page broke (broken_lead_in)."""
    said = " ".join((line or "").split())
    m = (LEAD_IN.fullmatch(said) or LEAD_IN_AS_TYPED.fullmatch(said)) if re.match(r"[A-Z\d]", said) else None
    return m["lead"] if m else None


def broken_lead_in(line: str | None, below: str | None) -> str | None:
    """The lead-in that a line and the one under it make, where the page broke it: "Upon completion of this course, the"
    and "student will be able to:". The second opens small. None where either line says more."""
    below = " ".join((below or "").split())
    return lead_in("%s %s" % (line, below)) if below[:1].islower() and not lead_in(line) else None


def item_labels(said: list[str]) -> list[int]:
    """The places of "Lecture" and "Lab" in an objective list whose form prints one before each item, and none where the
    labels part the list. Either they stand on every other line, half of the list, or one label is printed again for the
    next item, which a heading over a part is not. Two labels in a row tell nothing, and one at the end names an item
    that the form left empty."""
    at = [i for i, line in enumerate(said) if LECTURE_LAB.fullmatch(line)]
    if not at or any(b == a + 1 for a, b in zip(at, at[1:])):
        return []
    names = [said[i].rstrip(":").lower() for i in at if i + 1 < len(said)]
    every_other = len(said) % 2 == 0 and at == list(range(0, len(said), 2))
    return at if every_other or any(a == b for a, b in zip(names, names[1:])) else []


def _items_whole(row: dict) -> dict:
    """The row whose form prints a label before each objective (item_labels), with each objective its page broke over
    lines whole again: a line that opens small, under one that no mark closes, is the rest of it, for the next item's
    label has not come. `ends_joined` keeps each line that joined; the row itself when none did."""
    lines = row.get("objectives") or []
    said = _said(lines)
    labels = item_labels(said)
    rest = [i for i in range(1, len(said)) if labels and said[i][:1].islower() and i - 1 not in labels
            and not CLOSED.search(said[i - 1])]
    if not rest:
        return row
    return {**_with_objectives(row, join_ends(lines, rest)),
            "ends_joined": {**(row.get("ends_joined") or {}), "objective": [lines[i] for i in rest]}}


def form_lines(lines: list[str], url: str | None, kind: str) -> dict[int, str]:
    """{place: why} for the lines of a list that are the outline form's own words."""
    out: dict[int, str] = {}
    heading = FORM_HEADING_BY_HOST.get(urllib.parse.urlparse(url or "").netloc.lower())
    whole = ((PART_NUMBER, PART), (BASE_COURSE, BASE), (TERM_OF_EFFECT, TERM)) + (
        ((LECTURE_LAB, HALF),) if kind == "slo" else ()) + (((heading, NAMED),) if heading else ())
    said = _said(lines)
    if kind == "objective":
        out.update(dict.fromkeys(item_labels(said), HALF))
    for i, (line, below) in enumerate(zip(said, said[1:] + [""])):
        if i in out:   # the second half of a broken lead-in, or an item's label
            continue
        if line == HELP_TEXT:
            out[i] = HELP
        elif lead_in(line):
            out[i] = LEAD
        elif broken_lead_in(line, below):
            out[i] = out[i + 1] = LEAD
        elif RUBRIC_LINE.fullmatch(below if line == RUBRIC_NAME else line) and (line == RUBRIC_NAME or out.get(i - 1) == RUBRIC):
            out[i] = RUBRIC
        else:
            out.update({i: why for pattern, why in whole if pattern.fullmatch(line)})
    return out


def _form_out(row: dict) -> dict:
    """The row without the form's own words (form_lines); the row itself when it holds none. A list with no lead takes
    its first lead-in as its own, wherever in the list it stood; a lead the row carries stays."""
    new = _words_out(row, form_lines)

    def led(block: dict, kind: str, key: str, items: str) -> dict:
        words = ((block.get("page_words") or {}).get(kind) or {}).get(LEAD)
        return {**block, key: lead_in(words[0]) or broken_lead_in(*words[:2])} if (
            words and block.get(items) and not block.get(key)) else block
    if new is row:
        return row
    new = led(led(new, "slo", "lead", "outcomes"), "objective", "objectives_lead", "objectives")
    if new.get("groups"):
        new = {**new, "groups": [led(g, "slo", "lead", "outcomes") for g in new["groups"]]}
    return new


def sentence_ends(lines: list[str]) -> list[int]:
    """The places of the one-word lines that end the sentence above them, in a list where one reads "outcome." or
    "outcomes.". A line that closes with a mark is a whole sentence, and nothing joins it."""
    said = _said(lines)
    ends = [i for i in range(1, len(said)) if ONE_WORD_END.fullmatch(said[i]) and not CLOSED.search(said[i - 1])]
    return ends if any(OUTCOME_END.fullmatch(said[i]) for i in ends) else []


def join_ends(lines: list[str], ends: list[int]) -> list[str]:
    """The lines with each of these joined to the line above it by one space."""
    out: list[str] = []
    for i, line in enumerate(lines):
        if i in ends:
            out[-1] += " " + line
        else:
            out.append(line)
    return out


def _ends_joined(row: dict) -> dict:
    """The row with the ends of broken sentences joined (sentence_ends) in its outcomes, its groups and its objectives;
    the row itself when none is broken off. `ends_joined` keeps each end, under its kind. Outcomes that say what each
    maps to stay as they are, for a map stands at its line's own place."""
    def whole(block):
        lines = block.get("outcomes") or []
        ends = [] if block.get("maps_to") else sentence_ends(lines)
        return {**_with_outcomes(block, join_ends(lines, ends)),
                "ends_joined": {"slo": [lines[i] for i in ends]}} if ends else block
    new, groups = whole(row), [whole(g) for g in row.get("groups") or []]
    if any(g is not old for g, old in zip(groups, row.get("groups") or [])):
        new = {**new, "groups": groups}
    lines = row.get("objectives") or []
    ends = sentence_ends(lines)
    if ends:
        new = {**_with_objectives(new, join_ends(lines, ends)),
               "ends_joined": {**(new.get("ends_joined") or {}), "objective": [lines[i] for i in ends]}}
    return new


def _numbers(code: str | None) -> str:
    return re.sub(r"(?<![0-9])0+(?=[0-9])", "", "".join(re.findall(r"[0-9]+", code or "")))


def _own_code(said: str, code: str | None) -> bool:
    """Whether a label's code is the course's own: any part of it has the course's number, or it is the subject alone."""
    if said.strip().upper() == "NC":
        return True   # a noncredit course's own mark: "NC SLO1:"
    if not _numbers(said):
        return said.strip().upper() == re.sub(r"[^A-Z].*", "", (code or "").upper())
    return any(_numbers(p) and _numbers(p) == _numbers(code) for p in said.split("/"))


def label_end(line: str, code: str | None) -> tuple[int, bool]:
    """(how many characters at the head of the line are its label, whether a label there names another course). A code is
    the course's own when any part of it has the course's number: an earlier or a cross-listed subject keeps the number
    ("VOCE 7310" on ECSN 7310, "ENG181/CIS181" on CIS 181). After a space alone the outcome must open with a capital, so
    "SLO 1 and 2 are met" is a sentence."""
    at = 0
    # A no-break space and a low line stand for a space, one for one, so each place in `line` stays the page's own.
    line = line.replace("\xa0", " ").replace("_", " ")
    while True:
        m = OUTCOME_LABEL.match(line, at)
        if not m:
            return at, False
        if m["code"] and not _own_code(m["code"], code):
            return at, True
        rest = line[m.end():]
        again = AGAIN.match(rest)   # "SLO2 - 2. Integrate": the list's own numeral, printed once more
        if again and again["n"] == re.findall(r"[0-9]+", m.group(0))[-1]:
            return m.end() + again.end(), False
        if rest and ((not m["sep"].strip() and not rest[0].isupper()) or MORE_NUMBERS.match(rest)):
            return at, False
        at = m.end()


def _labels_off(row: dict) -> dict:
    """The row with the label off each of its outcomes and its groups' outcomes; the row itself when none carries one. A
    line that was a label alone leaves, with its map. `labels_off` keeps each label, in the lines' order. A line whose
    label names another course stays as printed under `other_course_labels`, and the load flags the SLO row alone
    (other_course_marks), for its objectives carry no such label."""
    code, other = row.get("code") or row.get("course_code"), []

    def bare(block):
        lines = block.get("outcomes") or []
        ends = [label_end(x, code) for x in lines]
        other.extend(x for x, (_, named) in zip(lines, ends) if named)
        if not any(n for n, _ in ends):
            return block
        cut = {**block, "outcomes": [x[n:] for x, (n, _) in zip(lines, ends)]}
        gone = [i for i, x in enumerate(cut["outcomes"]) if not x.strip()]
        cut = _without(cut, gone) if gone else _with_outcomes(cut, cut["outcomes"])
        return {**cut, "labels_off": {"slo": [x[:n] for x, (n, _) in zip(lines, ends) if n]}}
    new, groups = bare(row), [bare(g) for g in row.get("groups") or []]
    if any(g is not old for g, old in zip(groups, row.get("groups") or [])):
        new = {**new, "groups": groups}
    return {**new, "other_course_labels": other} if other else new


def other_course_marks(confidence: int | None, flags: list[str] | None) -> tuple[int, list[str]]:
    """The confidence and flags of an SLO row whose labels name another course, from its course's own."""
    cap = OTHER_COURSE_CONFIDENCE
    return (cap if confidence is None else min(confidence, cap),
            [f for f in flags or [] if f != OTHER_COURSE_FLAG] + [OTHER_COURSE_FLAG])


def whole_letter(broken: str) -> str:
    """The letter that BROKEN_LETTER's match stands for: its parts are the bytes of one letter in UTF-8."""
    return WHOLE_LETTER[broken] if broken in WHOLE_LETTER else bytes(_BYTE[c] for c in broken).decode("utf-8")


def letters_mended(text: str) -> str:
    """The text with its broken letters whole again, and the text itself when it holds none. No other letter changes."""
    return BROKEN_LETTER.sub(lambda m: whole_letter(m.group(0)), text)


def _letters_mended(row: dict) -> dict:
    """The row with its lists' broken letters whole, the row itself when it holds none. `letters_mended` counts the lines
    of each kind, and the title. The words are the page's own, and only their letters change."""
    count = {}

    def told(block: dict, kind: str) -> dict:
        lines = block.get("objectives" if kind == "objective" else "outcomes") or []
        whole = [letters_mended(x) for x in lines]
        n = sum(a != b for a, b in zip(whole, lines))
        if not n:
            return block
        count[kind] = count.get(kind, 0) + n
        return _with_objectives(block, whole) if kind == "objective" else _with_outcomes(block, whole)
    new = told(told(row, "slo"), "objective")
    if BROKEN_LETTER.search(row.get("title") or ""):
        new, count["title"] = {**new, "title": letters_mended(row["title"])}, 1
    groups = [told(g, "slo") for g in row.get("groups") or []]
    if any(g is not old for g, old in zip(groups, row.get("groups") or [])):
        new = {**new, "groups": groups}
    return {**new, "letters_mended": count} if count else new


def topic_out(row: dict) -> dict:
    """The row without its objective list, which the reader took from the course content. `page_words` keeps the heading
    and every line, and the list that a later step files is the report's own."""
    words = {k: {why: list(x) for why, x in v.items()} for k, v in (row.get("page_words") or {}).items()}
    words.setdefault("objective", {})[TOPIC] = [row.get("objectives_heading") or ""] + list(row["objectives"])
    return {**_with_objectives(row, []), "page_words": words}


def _topics_out(row: dict) -> dict:
    """The row without an objective list that stands under other words than its report prints over its objectives
    (OWN_OBJECTIVES_HEADING) or that holds a line its report prints in the content alone (CONTENT_LINE), and the row
    itself for every other list and every other report."""
    own, printed, lines = own_heading(row.get("report")), row.get("objectives_heading"), row.get("objectives")
    topic = bool(own and printed and printed != own) or content_line(row.get("report")) in _said(lines or [])
    return topic_out(row) if lines and topic else row


def _objectives_once(row: dict) -> dict:
    """The row without an SLO list that is its objective list under a lead-in, and the row itself for every other list.
    Where a page prints no SLO heading, the base parse reads a lead-in as one unless an objectives heading stands right
    above it, and on Palomar's outlines a column head ("Objective") stands between the two."""
    heading, slos = (row.get("heading") or "").strip(), _said(row.get("outcomes") or [])
    if not slos or NAMES_OUTCOMES.search(heading) or not lead_in(heading) or slos != _said(row.get("objectives") or []):
        return row
    once = _words_out(row, lambda said, url, kind: dict.fromkeys(range(len(said)), TWICE) if kind == "slo" else {})
    return {**once, "heading": None, "lead": None}


def _under_text(row: dict) -> dict:
    """The row without an SLO list that stands under a line of text, and the row itself for every other list. A line longer
    than HEADING_MOST that opens as a heading does ("Student Learning Outcomes 1. To provide instruction in ...") is what
    a field of the page holds, and the lines under it name its next fields ("Disciplines", "Minimum Qualification")."""
    if not row.get("outcomes") or len(row.get("heading") or "") <= HEADING_MOST:
        return row
    out = _words_out(row, lambda said, url, kind: dict.fromkeys(range(len(said)), FIELDS) if kind == "slo" else {})
    return {**out, "heading": None, "lead": None}


def _ended(row: dict) -> dict:
    """The row whose objective list ends where its report's next section begins (OBJECTIVES_END_HEADING): that heading
    and the lines after it leave. A list that never reaches the heading was not read whole and leaves whole. The row
    itself for every other report, and for a list that was ended before."""
    end, lines = end_heading(row.get("report")), _said(row.get("objectives") or [])
    ended = ((row.get("page_words") or {}).get("objective") or {}).get(SECTION) or []
    if not end or not lines or end in _said(ended):
        return row
    at, why = (lines.index(end), SECTION) if end in lines else (0, SHORT)
    return _words_out(row, lambda said, url, kind: dict.fromkeys(range(at, len(said)), why) if kind == "objective" else {})


def _item(part: str) -> tuple[str | None, bool | None, bool]:
    """(what a list printed before the part, whether that is the first of its kind: None where a bullet does not say,
    whether an outcome opens it)."""
    m = ITEM_MARK.match(part)
    kind = m.lastgroup if m else None
    first = {"number": "1", "label": "1", "letter": "a"}.get(kind) == m[kind].lstrip("0").lower() if kind in (
        "number", "label", "letter") else None
    said = part[m.end():] if m else part
    words = [w.lower() for w in re.findall(r"[A-Za-z]+", " ".join(said.split()[:2]))] + ["", ""]
    return kind, first, bool(OPENS_AN_OUTCOME.match(said) or words[0] in OUTCOME_VERBS or (
        words[0].endswith("ly") and words[1] in OUTCOME_VERBS))


def lines_of(line: str) -> list[str]:
    """The lines that a line with written-out breaks stands for. A break is a new line where it follows the form's own
    word, and where it stands between two outcomes: an item that opens with a verb, after one that is whole. Everywhere
    else it only breaks a sentence or a line of text, and is one space (none where it cut a word). So a heading stays with
    the first item under it, and a list stays with the unfinished outcome that introduces it ("Demonstrate therapeutic
    skills including:", and its a. to d.). Where most of five or more numbers open with a verb, each number opens an item.
    A break at either end leaves, and a line that was nothing else is no line."""
    parts = [x for x in (p.strip() for p in (DOUBLED_BREAK if SLASH.search(line) else WRITTEN_BREAK).split(line)) if x]
    items = [_item(p) for p in parts]
    numbers = [opens for kind, _, opens in items if kind == "number"]
    counted = len(numbers) >= 5 and sum(numbers) * 2 > len(numbers)
    out, held = parts[:1], set()
    for i, part in enumerate(parts[1:], 1):
        (kind, first, opens), above, whole = items[i], parts[i - 1], items[i - 1][2]
        opens = opens or (counted and kind == "number")
        if first is None:
            first = all(k != kind for k, _, _ in items[:i])
        if heading_only(out[-1]) or form_lines([out[-1]], None, "objective"):
            new = True
        elif kind is None:
            new = whole and opens and part[:1].isupper()
        elif kind in held:
            new = False
        elif first and (above.endswith(":") or not CLOSED.search(above)):
            new = False
            held.update({kind} if whole else ())
        else:
            new = opens
        if new:
            out.append(part)
        else:
            cut = CLOSING_MARK.match(part) or (CUT_WORD.search(above) and part[:1].islower())
            out[-1] += ("" if cut else " ") + part
    return out


def _breaks_read(row: dict) -> dict:
    """The row with each written-out line break read as what it stands for (lines_of) in its outcomes, its groups and its
    objectives, and the row itself when it holds none. `line_breaks` counts the lines that held one and the lines they
    became, by kind. Each line that an outcome became keeps what the outcome maps to."""
    count: dict[str, list[int]] = {}

    def told(block: dict, kind: str) -> dict:
        lines, maps = block.get("objectives" if kind == "objective" else "outcomes") or [], block.get("maps_to")
        new = [lines_of(x) if WRITTEN_BREAK.search(x or "") else [x] for x in lines]
        held = [(a, b) for a, b in zip(lines, new) if b != [a]]
        if not held:
            return block
        was, now = count.get(kind, (0, 0))
        count[kind] = [was + len(held), now + sum(len(b) for _, b in held)]
        whole = [x for b in new for x in b]
        if kind == "objective":
            return _with_objectives(block, whole)
        block = _with_outcomes(block, whole)
        if isinstance(maps, list) and len(maps) == len(lines):
            block["maps_to"] = [m for m, b in zip(maps, new) for _ in b] or None
        return block
    new, groups = told(told(row, "slo"), "objective"), [told(g, "slo") for g in row.get("groups") or []]
    if any(g is not old for g, old in zip(groups, row.get("groups") or [])):
        new = {**new, "groups": groups}
    return {**new, "line_breaks": count} if count else new


def settle_lists(row: dict, slos_read: bool = True) -> dict:
    """The read row as its lists are filed, and the row itself when every line stays. A line break that the page prints as
    letters is read first (_breaks_read), so each rule after it sees whole lines. An SLO list under a line of text leaves
    whole (_under_text), and so does one that is the objective list again (_objectives_once). A topic of the course content
    that was read as the objectives leaves whole too (_topics_out), and a list ends at its report's next section (_ended).
    The lines from outside each list leave next (foreign_lines), then every heading (settle_headings, which looks for the
    button), then the button; the objectives that a form labels one by one are made whole (_items_whole) before the form's
    words leave, their labels among them; the ends of broken sentences are joined when nothing stands between a line and its end, the
    labels leave, and the letters a page broke are made whole last."""
    row = _breaks_read(row)
    return _letters_mended(_labels_off(_ends_joined(_form_out(_items_whole(
        _words_out(settle_headings(_words_out(_ended(_topics_out(_objectives_once(_under_text(row)))), foreign_lines), slos_read), buttons))))))
