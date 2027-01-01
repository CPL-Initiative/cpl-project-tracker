"""Whether each outline system's public page prints a Course Objectives section: the one source.

From the filed trials (S649), so an empty objectives column is a fact about the host and never a reader that passed
them over. Read by kb/_course_outcomes_read.py (the SLO reader) and kb/_build_commons_data_status.py (the College Data
Collection builder, its no-objectives list); neither keeps a copy (S650, COBIx on #3286). Held to its trials by
tests/course_outcomes_objectives_standing_test.py; the colleges still to read again: objectives_reread_plan.json.
"""

OBJECTIVES_BY_SYSTEM = {
    "curriqunet": {"printed": True,
                   "evidence": "every page of trials 38317539422 (RCCD), 38350787486 (SDCCD All Fields), 41436124244 "
                               "(Santa Ana), 41595084107 (Las Positas), 42573515439 (Cuesta) and 43157883293 (Shasta)"},
    "courseleaf": {"printed": True,
                   "evidence": "the Coast district's outline: 9 of the 9 trial pages with SLOs (trial 38508460207, "
                               "Coastline); 1,519 of 1,584 pages in Orange Coast's read 42585338847"},
    "elumen": {"printed": "template",
               "evidence": "each college's catalog template decides. None printed on the trial pages of Modesto Junior, "
                           "Cabrillo, Mission or Lake Tahoe (SLOs on 11 or 12 of 12 each). Columbia (12 of 12) and Contra "
                           "Costa (11 of 12) carry Course Objectives inside an HTML comment, not printed, so not read: "
                           "reading a comment is a decision, not a reread; 11 of Contra Costa's 520 pages print an "
                           "Objectives heading in their text (read 42434894498). West Hills Lemoore's and College of "
                           "Marin's trial pages printed neither SLOs nor objectives. De Anza: one trial page answered "
                           "and it printed both (trial 43168229927)."},
}

# A report whose template prints no Course Objectives section, though other reports of its system do. Keyed by the
# report's host and reportId (report_key) and read by the SLO reader, which files no objectives from such a report: a
# line inside another field that reads "Course Objectives" is that field's content, never the section (S689). This table is
# part of every host's parser fingerprint, so a new entry stales every recall gate (S788n).
REPORTS_WITHOUT_OBJECTIVES = {
    "frc.curriqunet.com/485": "Feather River's All Fields report prints five sections (Cover, Grading Method, Course "
                              "Content/Topics, Student Learning Outcomes, Methods of Evaluation) on 12 of 12 pages of "
                              "trial 44534888428, and no objectives. Read 44535960153's one objectives hit, ENVR 041, "
                              "was 167 lines of its Lecture Topic Outline under a line reading Course Objectives.",
    "ccsf.curricunet.com/28": "City College of San Francisco's All Fields report prints STUDENT LEARNING OUTCOMES "
                              "then CONTENTS, and no objectives heading, on 12 of 12 pages of trial 44739067555 "
                              "(S690).",
}

# A report that prints its objectives on some outlines only, so an outline with outcomes and no objectives is no failed
# read (S881).
OBJECTIVES_ON_SOME_OUTLINES = {
    "sjcc.curriqunet.com/352": "San Jose City College's Course Outline of Record prints Course Objectives on 75 of the "
                               "603 outlines of read 48526216401, between Student Learning Outcomes and Course Lecture "
                               "Content, and on none of the five outlines of trials 48524033829 and 48525417151.",
    "evc.curriqunet.com/41": "Evergreen Valley College's outline heads a section Objectives between Learning Outcomes and "
                             "Course Lecture Content, and leaves it empty on 20 of the 24 outlines of read 53150303196 and "
                             "on 253 of the 425 that an outside reader filed on December 5, 2026.",
}


# The words a report prints over its own objectives, for each report where a line of the course content has carried an
# objectives heading too (S881). A practicum teaches "Learning Objectives" and a police course opens on "Course
# objectives"; the outline prints the topic as a line of its content, and the reader took the lines after it, topics
# and assignments, as the course's objectives. A report's headings come from its template, the same letters on every
# page, so a list under any other words is a topic, capitals included. The counts are lists filed by December 31, 2026:
# the ones under these words, and the ones under others, each of which was read whole and holds no objective of its
# course. Every other report with 100 or more filed lists prints one heading over all of them.
OWN_OBJECTIVES_HEADING = {
    "saddleback.curriqunet.com/201": "Course Content - Learning Objectives",   # 1,290, and 11 (AUTO 180WE)
    "hancockcollege.curriqunet.com/296": "Course Objectives",                  # 903, and 6 (EMS 319)
    "shasta.curriqunet.com/1": "Objectives",                                   # 864, and 2 (FTWO 125)
    "victorvalley.curriqunet.com/270": "Instructional Objectives",             # 841, and 5 (ENGL C1001)
    "riohondo.curriqunet.com/358": "Course Objectives",                        # 875, and 1 (THTR 231)
    "delta.curricunet.com/248": "Course Objectives",                           # 971, and 2 (ECE 32B, AJ 30)
    "sjcc.curriqunet.com/352": "Course Objectives",                            # 75, and 2 (AIRC 141, MACH 153A)
    "compton.curriqunet.com/144": "Course Objectives",                         # 526, and 3 (WELD 105), and MUSI 145 below
}

# A line that a report prints in its course content and never among its objectives, for a topic that reads the same as the
# objectives' own heading (S881). Compton's outline closes each topic of its content with its hours; MUSI 145 teaches
# "Course Objectives" in its first week, and the reader filed the topics after it. A list that holds the line is content.
CONTENT_LINE = {"compton.curriqunet.com/144": "Approximate Time In Hours"}

# The heading a report prints right after its objectives, where the lines of the next section were read as objectives
# too (S881). San Jose City's outline prints them between Student Learning Outcomes and Course Lecture Content, and read
# 48526216401 filed the content after them (BUS 068: 10 objectives, then 29 more lines). A list ends at that heading.
# One that never reaches it was not read whole: ARTH C1200's holds one word.
OBJECTIVES_END_HEADING = {"sjcc.curriqunet.com/352": "Course Lecture Content:"}


def report_key(url):
    """A report's host and reportId (frc.curriqunet.com/485), or None when the address names no reportId."""
    import re
    import urllib.parse
    u = urllib.parse.urlparse(url or "")
    m = re.search(r"(?:^|&)reportId=(\d+)", u.query)
    return "%s/%s" % (u.netloc.lower(), m.group(1)) if m else None


def prints_objectives(url) -> bool:
    """False for a report REPORTS_WITHOUT_OBJECTIVES names; True otherwise, and the system's own record decides."""
    return report_key(url) not in REPORTS_WITHOUT_OBJECTIVES


def prints_on_each(url) -> bool:
    """False too for a report that prints its objectives on some outlines only (OBJECTIVES_ON_SOME_OUTLINES)."""
    return prints_objectives(url) and report_key(url) not in OBJECTIVES_ON_SOME_OUTLINES


def own_heading(url):
    """The words this report prints over its objectives (OWN_OBJECTIVES_HEADING), or None where none are recorded."""
    return OWN_OBJECTIVES_HEADING.get(report_key(url))


def content_line(url):
    """The line this report prints in its course content and never among its objectives (CONTENT_LINE), or None."""
    return CONTENT_LINE.get(report_key(url))


def end_heading(url):
    """The heading this report prints right after its objectives (OBJECTIVES_END_HEADING), or None."""
    return OBJECTIVES_END_HEADING.get(report_key(url))
