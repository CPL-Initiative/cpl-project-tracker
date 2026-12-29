# The rule for kb/_course_outcomes_headings.py, drafted 16:00Z Dec 29 (not in the repository yet). See notes block 475.
import re
LABEL = re.compile(r"[\s.*\u2022(-]{0,3}(?P<code>(?!(?:C?SLO|(?:course |student |learning )*outcomes?)\s*[#(]?\s*[0-9])(?:[A-Z][A-Z&/.-]{0,11}[ -]{0,2}){1,3}[0-9][0-9A-Z./-]{0,9}"
                   r"(?:/[A-Z ]{1,8}[0-9][0-9A-Z.]{0,6})?)?\s*[-\u2013\u2014:]?\s*"
                   r"(?:C?SLO|(?:course )?(?:student )?(?:learning )?outcomes?)\s*[#(]?\s*"
                   r"(?P<n>[0-9]{1,2}(?:\.[0-9]{1,2})?[A-Za-z]?)\)?(?P<sep>(?:\s*[-\u2013\u2014:.;)]\s*)+|\s+|$)", re.I)
ANOTHER_COURSE_FLAG, ANOTHER_COURSE_CONFIDENCE = "label_names_another_course", 75


def _digits(code):
    return re.sub(r"(?<![0-9])0+(?=[0-9])", "", "".join(re.findall(r"[0-9]+", code)))


def own_code(said, own):
    """A label's code is the course's own when any part of it (a cross-listed pair splits at the slash) has the course's
    number: an earlier or a cross-listed subject keeps the number (VOCE 7310 on ECSN 7310, ENG181/CIS181 on CIS 181)."""
    return any(_digits(p) and _digits(p) == _digits(own or "") for p in said.split("/"))


def label_end(line, code):
    """(how many characters at the start of the line are its label, whether a label names another course's number)."""
    at = 0
    while True:
        m = LABEL.match(line, at)
        if not m:
            return at, False
        if m["code"] and not own_code(m["code"], code):
            return at, True
        rest = line[m.end():]
        if rest and ((not m["sep"].strip() and not rest[0].isupper()) or re.match(r"[0-9]+\s*[-\u2013:.)]", rest)):
            return at, False      # "SLO 1 and 2 are ...", "Outcome 1 - 3: ..."
        at = m.end()


if __name__ == "__main__":
    for line, code, want in [("ACCT 120 SLO1 -Define basic", "ACCT 120", "Define basic"), ("SLO #01: ANALYZE", "X 1", "ANALYZE"),
            ("CSLO 2: CSLO 1: Comprehend", "ESLN 075W", "Comprehend"), ("CSLO 1 Define Cross Training (PSLO 2, 3)", "K 1", "Define Cross Training (PSLO 2, 3)"),
            ("SLO 1 and 2 are met", "K 1", "SLO 1 and 2 are met"), ("Outcome 1 - 3: Weld", "K 1", "Outcome 1 - 3: Weld"), ("ECON121 SLO2 -", "ECON 121", ""),
            (".BIOL120 SLO1 - Identify", "BIOL 120", "Identify"), ("ACCT110 SLO1 \u2013 Describe", "ACCT 105", "ACCT110 SLO1 \u2013 Describe"),
            ("ENG181/CIS181 SLO1 - Define", "CIS 181", "Define"), ("MKT/CIS220 SLO1 - Use", "CIS 220", "Use"), ("(SLO 3) Paint", "A 1", "Paint"),
            ("Outcomes are listed in unit 1", "A 1", "Outcomes are listed in unit 1"), ("Objective 1a: Analyze", "A 1", "Objective 1a: Analyze"),
            ("AG 100 SLO1 - Identify", "AGBUS 100", "Identify"), ("COMP 233 Outcome #1 2017-18 Given", "COMP 233", "COMP 233 Outcome #1 2017-18 Given"),
            ("BUS240/FP240 SLO1 \u2013 Implement", "BUS 240", "Implement"), ("ADC121 SLO1- Counseling - Facilitate", "ADC 121", "Counseling - Facilitate"),
            ("ART002B CSLO1: Students", "ART 002B", "Students"), ("Slow dancing 2 - Move", "D 1", "Slow dancing 2 - Move")]:
        n, other = label_end(line, code); got = line[n:]
        print("ok  " if got == want else "BAD ", repr(line), "->", repr(got), "" if got == want else "wanted " + repr(want), "another" if other else "")
