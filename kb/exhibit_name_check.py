#!/usr/bin/env python3
"""Exhibit names checked again on evidence: the titles named in May 2026 that nobody has looked at since.

Sam, 2026-12-26, on the names College Collections still lists as Not curated: "keep looking. And hopefully
that number will shrink, shrink, shrink down to very small."

A name passes at 95 when both halves hold for every MAP title under it.

  1. Exact evidence that does not come from the May pass, any one of:
       words    the MAP title says the same words once the college's course code and the CPL type are off it
       course   a college course, or a credit recommendation a college gives for it, carries the same name
       module   the MAP title names a numbered apprenticeship module, and the college that runs the
                apprenticeship lists a course of that name under the trade's own code (MODULES)
       same-tests  a combined ASE title names exactly the tests the MAP title names
       agency   the MAP title's words, less the name of the agency that gives or teaches it, are the name's words
                ("Cal Fire Trench Rescue"). An agency only the name carries is a guess, so it is never taken out
       spelled-out  the same words once the short forms in SPELLED are written out ("IW- Post Tensioning II")
       official  the name is the one its issuer uses (the industry catalog, less the rows only MAP vouches for; for ASE,
                "ASE <code>: <test>"), and the MAP title names that same credential: its test code, or its whole name in
                one piece. Never for AP, CLEP or IB: "AP Calculus BC/AB Subscore" holds "AP Calculus BC" and is another score
       batch    a batch a person accepted gave the MAP title this very name (Sam, 2026-12-19: a batch he accepted is
                curated). Today that is the pair re-point of 2026-12-15, applied on his digest, which named the
                certification side of a title "... (Industry Certification)". No naming rule is held against it.
  2. Nothing in the house naming rules would change it. The rules are not written again here: they are
     kb/_sweep_exhibit_titles.py (a course code or a CPL type in the title, Roman numerals, world languages,
     ASE names, a twin already in the reference) and kb/_preseed_null_issuers.py
     (the level word last). A name that only a CPL type in parentheses holds back is counted apart.
     Three guards stand beside them, because the words agree and the sense may not (COBIx on #5583):
       reordered  the level word led the first of two things a slash joins, and the name puts it behind both
                  ("Beginning Nursing Skills/Clinical Simulation Laboratory"). The rule's plain case passes:
                  "Advanced Floral Design" is "Floral Design Advanced" (Rule 5g, Sam, 2026-07-08)
       colon-and  the MAP title's colon became "and": "Proofreading: Text-Editing Skills" is one thing, not two
       generic    also a bare program name of one or two words, known only because a school's name came off the title
                  ("Medical Core - Canyon High School")

Exact evidence alone is not enough: of the May names it holds for that people have since looked at, most were
changed, for the naming rules. `recall()` runs that test on every build: each May name a person or an approved
batch changed must be stopped, and the share of the names they settled on that pass is printed beside it.

A pass is a file change by pull request: kb/exhibit_ai_checked.py stamps it (ruling D13: COBI's own check,
partial credit, a person's word always wins, one undo). Nothing here writes to the database.

Run from the repository root:
  python3 kb/exhibit_name_check.py            # print the counts and the test
  python3 kb/exhibit_name_check.py --write    # and write kb/reference/exhibit_name_checks.json
"""
import argparse
import collections
import glob
import json
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)

import _preseed_null_issuers as style      # noqa: E402  the level word last (Rule 5g)
import _sweep_exhibit_titles as rules      # noqa: E402  every other naming rule
import exhibit_ai_checked as stamp         # noqa: E402  the stamp this feeds

OUT = os.path.join("kb", "reference", "exhibit_name_checks.json")
PASS = 95
MAY = "2026-05"

# A CPL type written as the end of a title. The chip beside the title says it (Rules 1 and 2).
TYPE = r"(?:industry\s+cert(?:ification|ificate|s)?|credit\s+by\s+exam(?:ination)?|portfolio(?:\s+review)?|cx|" \
       r"military|standardized(?:\s+assessment)?|certificate\s+of\s+completion|ic)"
TYPE_TAIL = re.compile(r"\s*[-–—,:]?\s*\(?\b" + TYPE + r"\b\)?\s*$", re.I)
TYPE_PAREN = re.compile(r"\s*\((?:industry\s+certification|credit\s+by\s+exam|portfolio(?:\s+review)?)\)\s*$", re.I)
CODE_LEAD = re.compile(r"^\s*[A-Z][A-Za-z&]{1,7}[\s\-]*[A-Z]?\d{1,4}(?:\.\d+)?[A-Z]{0,3}\b\s*(?:\(change to [^)]*\))?[\s:–-]*", re.I)
CODE_TAIL = re.compile(r"\s+[A-Z]{2,7}[\s\-]*[A-Z]?\d{1,4}[A-Z]{0,3}\s*$")
CODE_ONLY = re.compile(r"^[A-Za-z&./]{2,8}[\s\-]*[A-Z]?\d{2,4}[A-Z]{0,3}$")
# Words that alone name no course and no credential.
GENERIC = {"work", "experience", "safety", "certification", "training", "learning", "based", "apprenticeship", "internship",
           "orientation", "and"}
# A certification takes the name its issuer gives it, so the college's words are not evidence of that name.
CERT = re.compile(r"\b(?:certifications?|certificates?|certified|licen[sc]e|osha|giac|832)\b", re.I)
ASE_FAMILY = re.compile(r"^ASE Certificate Bundles: ")
SHORT = re.compile(r"\b(?:Mach|Tech|Mgmt|Equip|Maint|Elect|Adv|Beg|Intermed|Prin|Fund)\b")
SCHOOL = re.compile(r"\b(?:high|adult|continuation|secondary) school\b|\bschool district\b|\bregional occupational\b")
LEVEL_FIRST = re.compile(r"^(Beginning|Intermediate|Advanced)\s+[^\s/]+\s+[^/]*[^\s/]\s*/\s*\S", re.I)
AND = re.compile(r"\s(?:and|&)\s", re.I)
HOURS = re.compile(r"^[\d.\-–or ]+(?:semester |quarter )?(?:hours?|units?)\s+in\s+", re.I)

# A numbered apprenticeship module, the college that runs the apprenticeship, and the trade's own codes there.
MODULES = [
    (re.compile(r"\bCTCNC\s+CARP\b", re.I), "American River College", re.compile(r"^(?:CARPT|DRLTH|MILL|PILE)$")),
]
# An automotive name that shares one of these with an ASE test belongs under the test's own name, unless it says so.
ASE_SUBJECTS = {rules.stem(w) for w in ("brake", "steering", "suspension", "transmission", "transaxle", "axle", "engine", "electrical",
                                        "electronic", "heating", "conditioning", "conditioner", "diesel", "performance", "maintenance")}
ASE_TEST = re.compile(r"\b(?:[ABCEFGHLMPST]\d{1,2}|xEV)\b")


def load(root, rel, default=None):
    try:
        with open(os.path.join(root, rel), encoding="utf-8") as f:
            return json.load(f)
    except FileNotFoundError:
        return default


# Short forms that MAP titles use, written out for a comparison only. IW is the ironworkers' apprenticeship.
SPELLED = {"iw": "ironworker apprenticeship", "gen": "general", "intro": "introduction", "interp": "interpretation", "mgmt": "management",
           "adv": "advanced", "prin": "principles", "admin": "administration", "rop": "regional occupational program"}
ACE_NUMBER = re.compile(r"\b[A-Z]{2,4}-\d{4}\b")
ASE_NAME = re.compile(r"^ASE ([A-Z]{1,3}\d{1,2}): (.+)$")
ASE_LISTED = re.compile(r"(?: - |\()([A-Z]{1,3}\d{1,2})\)?:? (.+)$")
LETTERS = re.compile(r"\s*\([A-Za-z&/-]{2,10}\)")


def spelled(t):
    """A title's words written out: short forms, digits for numerals, no "and", no closing "program" or "course"."""
    ws = " ".join(SPELLED.get(w, w) for w in words(style.restyle_title(rules.to_arabic(ACE_NUMBER.sub(" ", t))))).split()
    ws = [w for w in ws if w != "and"]
    while len(ws) > 1 and ws[-1] in ("program", "course"):
        ws.pop()
    return ws


def without(ws, phrases):
    """The words left once each phrase is taken out wherever it stands whole."""
    for p in phrases:
        i = 0
        while p and i + len(p) <= len(ws):
            if ws[i:i + len(p)] == p:
                ws = ws[:i] + ws[i + len(p):]
            else:
                i += 1
    return ws


def seams(t, mark):
    """The word on each side of every such mark in a title: a colon in "Proofreading: Text-Editing" joins proofreading to text."""
    bits = [words(b) for b in re.split(mark, t)]
    return {(a[-1], b[0]) for a, b in zip(bits, bits[1:]) if a and b}


def explained(name):
    """The letters a name writes out itself: "Center for Financial Training (CFT)"."""
    out = set()
    for m in re.finditer(r"\(([A-Z]{2,6})\)", name):
        firsts = iter(w[0].upper() for w in re.findall(r"[A-Za-z]+", name[:m.start()]))
        if all(x in firsts for x in m.group(1)):
            out.add(m.group(1))
    return out


def issuer_names(root):
    """(the words of every credential name an issuer uses, ASE's test code -> the words of its test)."""
    names, ase = set(), collections.defaultdict(set)
    for c in (load(root, "kb/it_ai_credential_catalog.json", {}) or {}).get("credentials") or []:
        if not set(c.get("sources") or []) - {"MAP"}:
            continue   # our own exhibit names stand in the catalog too, and a name is no evidence of itself
        names.add(" ".join(words(LETTERS.sub("", c.get("name") or ""))))
        m = ASE_LISTED.search(c.get("name") or "") if "Automotive Service Excellence" in (c.get("issuer") or "") else None
        if m:
            ase[m.group(1)].add(" ".join(words(m.group(2))))
    return names, ase


def twin(name):
    """Two names with one key are one credential written twice: "Emergency Medical Responder" and "... (EMR)"."""
    return rules.twin_key(LETTERS.sub("", TYPE_PAREN.sub("", name)))


def words(t):
    t = re.sub(r"[’']", "", (t or "")).replace("&", " and ")
    return re.findall(r"[a-z0-9]+", t.lower())


def bare(t):
    """A title with the college's course code and the CPL type off it."""
    t = re.sub(r"\s+", " ", t or "").strip()
    for _ in range(3):
        t = TYPE_TAIL.sub("", t).strip()
    t = CODE_TAIL.sub("", CODE_LEAD.sub("", t))
    for _ in range(2):
        t = TYPE_TAIL.sub("", t).strip()
    return t


def college_courses(root):
    """(college, words of a course title) -> the subject codes that college lists it under; and
    (college, code and number) -> the C-ID and the common course number of that course. A college whose list names
    the modules is read in house style too: its "Introduction to Apprenticeship I" is our "... 1"."""
    out, ids = collections.defaultdict(set), {}
    named = {college for _, college, _ in MODULES}
    for path in sorted(glob.glob(os.path.join(root, "kb", "status", "subject_courses", "*.json"))):
        d = load(root, os.path.relpath(path, root), {}) or {}
        for code, rows in (d.get("codes") or {}).items():
            for r in rows or []:
                r = dict(zip(d.get("columns") or [], r)) if isinstance(r, list) else r
                if r.get("title"):
                    said = [r["title"]] + ([style.restyle_title(rules.to_arabic(r["title"]))] if d.get("college") in named else [])
                    for title in said:
                        out[(d.get("college"), " ".join(words(title)))].add(re.sub(r"[^A-Z]", "", code.upper()))
                if r.get("cid") or r.get("ccn"):
                    ids[(d.get("college"), rules.norm_code(code, str(r.get("number") or "")))] = (r.get("ccn"), r.get("cid"))
    return out, ids


def official_titles(root):
    """A C-ID or a common course number -> its own title."""
    out = {}
    for rel, key in (("kb/reference/cid_descriptors.json", "descriptor"), ("kb/reference/ccn_courses.json", "ccn")):
        d = load(root, rel, {}) or {}
        for rows in d.values():
            for r in rows if isinstance(rows, list) else rows.values() if isinstance(rows, dict) else ():
                if isinstance(r, dict) and r.get("title") and r.get(key):
                    out[r[key]] = r["title"]
    return out


def adoption(root):
    """common title -> [(college course title or "", credit line)] of the credit colleges give for it."""
    A = load(root, "kb/exhibits_adoption.json", {}) or {}
    out = collections.defaultdict(list)
    for title, r in (A.get("credentials") or {}).items():
        for _, x in (r.get("a") or {}).items():
            out[title] += [("", line) for _, line in x[1]]
        for _, x in (r.get("c") or {}).items():
            out[title] += [("", y[1]) for y in x if len(y) > 1]
    return out


class Check:
    def __init__(self, root=ROOT):
        self.root = root
        self.ut = load(root, "kb/unified_titles.json", {}) or {}
        self.courses, self.ids = college_courses(root)
        self.official = official_titles(root)
        self.creds = load(root, "kb/credentials.json", {}) or {}
        self.issued, self.ase = issuer_names(root)
        self.batch = {}
        for path in sorted(glob.glob(os.path.join(root, "kb", "cred_rename_out", "*-pairs*", "pair_undo.json"))):
            for raw, x in ((load(root, os.path.relpath(path, root), {}) or {}).get("unified_titles") or {}).items():
                self.batch[raw] = (x.get("after") or {}).get("unified_title")
        self.used = collections.defaultdict(set)
        for college, t in self.courses:
            for w in t.split():
                self.used[w].add(college)
        self.credit = adoption(root)
        self.ev = rules.evidence(self.ut, load(root, "kb/coci_articulations.json", {}),
                                 rules.load_js(os.path.join(root, "statewide_data.js")))
        self.names = collections.defaultdict(list)
        for raw, e in self.ut.items():
            if not raw.startswith("_") and isinstance(e, dict) and e.get("unified_title"):
                self.names[e["unified_title"]].append(raw)
        self.settled = {e["unified_title"] for e in self.ut.values() if isinstance(e, dict) and e.get("unified_title")
                        and e.get("reviewed_at") and not stamp.is_ai_checked(e)}
        self.known = {w for n in self.settled for w in words(n)}
        self.twins = collections.defaultdict(set)
        for name in self.names:
            self.twins[twin(name)].add(name)

    def common_course(self, raw):
        """The title of the C-ID or common course number of the one course this MAP title was articulated to (Rule 5c)."""
        one = self.ev.get(raw.strip()) or {}
        if len({rules.norm_code(s, n) for s, n, _ in one.get("courses") or []}) != 1:
            return ""
        s, n, _ = one["courses"][0]
        got = {self.official.get(ccn) or self.official.get(cid) or "" for ccn, cid in
               (self.ids[k] for k in ((c, rules.norm_code(s, n)) for c in one.get("colleges") or []) if k in self.ids)}
        return got.pop() if len(got) == 1 else ""

    def agencies(self, name):
        """Who gives or teaches this credential: for each agency, its full name and the letters in parentheses, longest first."""
        out = []
        for r in self.creds.get(name) or []:
            for a in (r.get("issuing_agency"), r.get("training_agency")):
                if a:
                    own = [spelled(LETTERS.sub("", a))] + [words(x) for x in re.findall(r"\(([^)]*)\)", a)]
                    out.append(sorted((p for p in own if p), key=len, reverse=True))
        return out

    def agency_off(self, raw, name):
        """(the agencies whose names came off the MAP title, the words left), when what is left is the name; else ([], [])."""
        want = spelled(TYPE_PAREN.sub("", name))
        for t in (spelled(TYPE_TAIL.sub("", raw.strip())), spelled(bare(raw))):
            here = [p for own in self.agencies(name) if without(t, own) != t for p in own]
            left = without(t, here)
            if here and left and left == without(want, here):
                return here, left
        return [], []

    def named_by_issuer(self, raw, name):
        """The name is the issuer's own, and this MAP title names that same credential."""
        m = ASE_NAME.match(name)
        if m:
            return " ".join(words(m.group(2))) in self.ase.get(m.group(1), ()) and set(ASE_TEST.findall(raw)) == {m.group(1)}
        full = " ".join(words(LETTERS.sub("", name)))
        return " " in full and full in self.issued and not rules.EXAM_BRAND.search(name) and " %s " % full in " %s " % " ".join(words(raw))

    def evidence(self, raw, name):
        """The kinds of exact evidence that this MAP title is this name."""
        want, out = words(TYPE_PAREN.sub("", name)), []
        if not want:
            return out
        if self.batch.get(raw) == name:
            out.append("batch")
        # "Pottery 1" reads as a course code to the strip, so the title is compared before it and after it.
        if any(words(t) == want or words(style.restyle_title(t)) == want for t in (TYPE_TAIL.sub("", raw.strip()), bare(raw))):
            out.append("words")
        one = self.ev.get(raw.strip()) or {}
        said = [t for _, _, t in one.get("courses") or []] + [HOURS.sub("", x) for x in one.get("credit") or []]
        # The credit pooled under a name speaks for a MAP title only when it is the one title there.
        if len(self.names.get(name) or [raw]) == 1:
            said += [HOURS.sub("", line) for _, line in self.credit.get(name) or []]
        if any(words(t) == want or words(style.restyle_title(rules.to_arabic(t))) == want for t in said if t):
            out.append("course")
        for pat, college, codes in MODULES:
            if pat.search(raw) and any(codes.match(c) for c in self.courses.get((college, " ".join(want))) or ()):
                out.append("module")
        if re.search(r"\bASE\b|Automotive Service Excellence", raw) and ASE_FAMILY.match(name):
            if set(ASE_TEST.findall(raw)) and set(ASE_TEST.findall(raw)) == set(ASE_TEST.findall(name)):
                out.append("same-tests")
        said = [spelled(t) for t in (TYPE_TAIL.sub("", raw.strip()), bare(raw))]
        if spelled(TYPE_PAREN.sub("", name)) in said and "words" not in out:
            out.append("spelled-out")
        if self.agency_off(raw, name)[0]:
            out.append("agency")
        if self.named_by_issuer(raw, name):
            out.append("official")
        return out

    def held(self, raw, name):
        """What the naming rules would change, in the rules' own ids. Empty when the name stands."""
        out = []
        if self.batch.get(raw) == name:
            return out
        if TYPE_PAREN.search(name):
            out.append("cpl-type")
        plain = TYPE_PAREN.sub("", name)
        one = self.ev.get(raw.strip())
        new, why = rules.propose(raw, plain, one)
        out += [rid for rid, _ in why]
        if style.restyle_title(plain) != " ".join(plain.split()):
            out.append("level-word")
        if len(self.twins[twin(name)] - {name}) and "cpl-type" not in out:
            out.append("twin")
        sure = name in self.settled or self.named_by_issuer(raw, name)
        # An exam takes the name its board gives it: a name already settled for another MAP title is that name.
        if rules.EXAM_BRAND.search(name) and not sure:
            out.append("exam-name")
        if rules.LANG_RE.fullmatch(plain):
            out.append("language")
        off, left = self.agency_off(raw, name)
        if not set(words(plain)) - GENERIC or (len(left) <= 2 and any(SCHOOL.search(" ".join(p)) for p in off)
                                               and self.evidence(raw, name) == ["agency"]):
            out.append("generic")
        level = LEVEL_FIRST.match(bare(raw))
        if level and words(plain)[-1:] == words(level.group(1)):
            out.append("reordered")
        if seams(bare(raw), ":") & seams(plain, AND):
            out.append("colon-and")
        if CERT.search(plain) and not sure and not ASE_FAMILY.match(name):
            out.append("cert-name")
        if SHORT.search(plain) or (not ASE_FAMILY.match(name) and not self.named_by_issuer(raw, name) and any(
                w.lower() not in self.known and len(self.used.get(w.lower(), ())) < 3
                for w in set(re.findall(r"\b[A-Z]{2,5}\b", plain)) - explained(plain))):
            out.append("abbreviation")
        official = self.common_course(raw)
        if official and not self.named_by_issuer(raw, name) and words(plain) not in (words(official), words(style.restyle_title(rules.to_arabic(official)))):
            out.append("common-course")
        # A name that is only a course code says nothing to a student. One digit is a level (Pottery 1).
        if CODE_ONLY.match(plain):
            out.append("course-code")
        if " — " in plain or re.search(r"\s-\s", plain):
            out.append("dash")
        if rules._is_auto(raw, one, plain) and not re.search(r"\bASE\b", plain) and rules.content(plain) & ASE_SUBJECTS:
            out.append("ase")
        return out

    def judge(self, name, raws):
        """(confidence or None, the evidence per MAP title, what holds it)."""
        ev = {raw: self.evidence(raw, name) for raw in raws}
        held = sorted({h for raw in raws for h in self.held(raw, name)})
        return (PASS if all(ev.values()) and not held else None), ev, held

    def open_names(self):
        """name -> its MAP titles with no review stamp, for names with at least one."""
        out = {}
        for name, raws in self.names.items():
            o = [r for r in raws if not self.ut[r].get("reviewed_at")]
            if o:
                out[name] = sorted(o)
        return out


def recall(check, may):
    """The test: each May name people changed since must be stopped; the names they settled on are the recall."""
    bad, stopped, right, passed = [], 0, 0, 0
    for raw, m in may.items():
        e = check.ut.get(raw)
        if raw.startswith("_") or not isinstance(m, dict) or not isinstance(e, dict) or not e.get("reviewed_at"):
            continue
        if stamp.is_ai_checked(e) or not m.get("unified_title"):
            continue
        was, now = m["unified_title"], e["unified_title"]
        if was != now:
            got, _, _ = check.judge(was, [raw])
            stopped += got is None
            if got is not None:
                bad.append((raw, was, now))
        right += 1
        passed += check.judge(now, [raw])[0] is not None
    return {"changed_and_stopped": stopped, "changed_and_passed": bad, "settled": right, "settled_and_passed": passed}


def by_kind(rows):
    """The passing names under the evidence each rests on, each with its MAP titles: what a reviewer reads."""
    kinds = collections.defaultdict(list)
    for r in rows:
        kinds[" + ".join(sorted({k for v in r["titles"].values() for k in v}))].append(r)
    out = []
    for kind, got in sorted(kinds.items(), key=lambda x: (-len(x[1]), x[0])):
        out.append("passing on %s: %d" % (kind, len(got)))
        out += ["  %s  <-  %s" % (r["name"], " | ".join(" ".join(t.split()) for t in sorted(r["titles"]))) for r in got]
    return out


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument("--write", action="store_true")
    ap.add_argument("--may", help="kb/unified_titles.json as the May pass left it, for the self-recall test")
    a = ap.parse_args(argv)
    c = Check()
    if a.may:
        with open(a.may, encoding="utf-8") as f:
            r = recall(c, json.load(f))
        print("names people changed: %d stopped, %d passed" % (r["changed_and_stopped"], len(r["changed_and_passed"])))
        for x in r["changed_and_passed"]:
            print("  PASSED", x)
        print("names people settled on: %d, of which the check passes %d" % (r["settled"], r["settled_and_passed"]))
    tally, rows = collections.Counter(), []
    for name, raws in sorted(c.open_names().items()):
        conf, ev, held = c.judge(name, raws)
        kinds = sorted({k for v in ev.values() for k in v})
        tally["pass" if conf else "only the CPL type" if held == ["cpl-type"] and all(ev.values()) else
              "no evidence" if not all(ev.values()) else "a naming rule"] += 1
        if conf:
            rows.append({"name": name, "confidence": conf, "titles": {r: ev[r] for r in raws}})
        for h in held:
            tally["held: " + h] += 1
        for k in kinds:
            tally["evidence: " + k] += 1
    print("%d names with a MAP title nobody has looked at" % len(c.open_names()))
    for k, n in sorted(tally.items(), key=lambda x: -x[1]):
        print("  %5d  %s" % (n, k))
    for line in by_kind(rows):
        print(line)
    if a.write:
        with open(os.path.join(ROOT, OUT), "w", encoding="utf-8") as f:
            json.dump({"schema": 1, "_about": __doc__.split("\n\n")[0], "pass": PASS, "names": rows}, f, indent=1, ensure_ascii=False)
            f.write("\n")
    return rows


if __name__ == "__main__":
    main()
