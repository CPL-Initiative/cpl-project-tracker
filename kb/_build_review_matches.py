#!/usr/bin/env python3
"""The comparison a faculty member reads beside each credential in *Worth a faculty review* (the Credential Catalog).

Sam, 2026-12-31: "I'm thinking as a faculty member, how do I easily take action on reviewing these? ... it would be good
if we had collected the skills from the agency issuer and had them aligned with the outcomes and slos of the MID courses
that seem to match with a confidence bar."

WHAT. library/adopt/review_matches.json: for each credential on that list (`review` in library/adopt/adopt_data.json),
the issuer's skills as printed and up to three common courses. Each course carries six to ten outcomes, word for word:
whose words they are, how many member colleges ask for the same thing, how much of it the certification covers (0 to 100),
which skills cover it, and one sentence on what is covered and what is left out. A credential with no comparison yet is
named under `waiting` with the reason, so all of them are accounted for.

THE MEASURE is the evidence page's (library/adopt/evidence/ratings.json): how much of what the course asks for does the
certification cover? One that goes deeper than the course covers it in full.

WHERE EACH PART COMES FROM
  read by hand   kb/reference/review_matches/<short name>.json, one file a credential: the courses chosen, each outcome with
                 the colleges that ask for the same thing in their own words, its score, the skills behind it, the sentence.
                 COBI read them; no person has checked them yet. No score comes from a word count or a paid model.
  computed here  a course's match (the mean of its rows' scores), the number of colleges, the title, the units and the member
                 colleges (unified_courses_index.js and unified_courses_members.js, the daily build's files).

WHAT STOPS THE BUILD. An outcome that is not word for word in the read it names, a skill that is not among the issuer's, a
score under 100 with no sentence, a row with no skill that scores above 0, more than three courses. A common course the
daily build no longer lists, or a college that left one, is printed and left out; nothing drops silently.

    python3 kb/_build_review_matches.py            write the file
    python3 kb/_build_review_matches.py --check    exit 1 when what was read by hand is not what the file says. The titles,
                                                   units and member colleges follow the daily build: when only those moved,
                                                   it says so and exits 0, so a nightly change never fails an open branch
"""
import argparse
import glob
import json
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)
import _mid_outcomes_compare as compare  # noqa: E402  (members with the C-ID folds, the college names repaired)
import alias_chain  # noqa: E402

INPUTS = os.path.join("kb", "reference", "review_matches")
SKILLS = os.path.join("library", "adopt", "credential_skills.json")
CATALOG = os.path.join("library", "adopt", "adopt_data.json")
OUT = os.path.join("library", "adopt", "review_matches.json")
MOST_COURSES = 3
SCALE = {"0": "covers none of it", "50": "covers half of it", "100": "covers all of it"}
ABOUT = (
    "For each credential in the Credential Catalog's Worth a faculty review, the common courses that fit it best and how much of each course "
    "outcome the certification covers, 0 to 100. A certification that goes deeper than the outcome covers it in full, and a row under 100 says "
    "what is left out. COBI read the two texts of each row and wrote the score and the sentence; no person has checked them yet. "
    "skills: the issuer's words as printed, and the weight where the issuer prints one. courses, strongest first: id is the common course, cid its "
    "C-ID or common course number, u its lowest and highest units, match the mean of its rows' scores. rows: the outcome word for word, whose words, how "
    "many member colleges ask for the same thing in the outlines we hold, the score, the skills that cover it, what is covered and what is left out. on_file: "
    "how many member colleges have an outline on file, so a count of colleges reads against it. at: every member college, with its own course code, its own "
    "title where it differs, and its units (0 is a noncredit course). waiting: the credentials with no comparison yet, and why. "
    "kb/_build_review_matches.py builds this from kb/reference/review_matches/. Faculty decide."
)


class Stop(Exception):
    """The inputs say something the sources do not."""


def load(root, rel):
    with open(os.path.join(root, rel), encoding="utf-8") as f:
        return json.load(f)


def plain(text):
    """A text with its spaces single, the only change ever made to a quote."""
    return re.sub(r"\s+", " ", str(text or "")).strip()


def skills_key(issuer, title):
    """The page's own lookup into credential_skills.json (skillsKey in library/adopt/adopt.js)."""
    def fold(x):
        x = re.sub("[\u00ae\u2122\u00a9]", "", str(x or "").lower().replace("&", "and"))
        return re.sub(r"\s+", " ", re.sub(r"[^a-z0-9+#]+", " ", x)).strip()
    return fold(issuer) + "|" + fold(title)


def number(units):
    """4.0 as 4, 1.5 as it is."""
    return int(units) if units is not None and float(units).is_integer() else units


def same_title(a, b):
    def fold(x):
        return re.sub(r"[^a-z0-9]+", " ", str(x or "").lower().replace("&", " and ")).strip()
    return fold(a) == fold(b)


# ── The outline reads an input quotes ──
class Reads:
    """The committed reads under kb/course_outcomes/, each file opened once."""

    def __init__(self, root):
        self.root, self.files = root, {}

    def lines(self, ask):
        """The outcomes and objectives the named read holds for the course, as one string: a quote may cross the lines a page broke."""
        rel, code = ask["read"], ask.get("printed_code") or ask["code"]
        if rel not in self.files:
            held = {}
            for r in load(self.root, rel)["rows"]:
                parts = [r.get("outcomes"), r.get("objectives")] + [g.get("outcomes") for g in r.get("groups") or []]
                held.setdefault(r.get("code"), []).extend(plain(x) for p in parts for x in p or [])
            self.files[rel] = {k: " ".join(v) for k, v in held.items()}
        return self.files[rel].get(code, "")


# ── One credential ──
def check_row(row, said, where, reads):
    """Everything a row claims, against the texts it names. Raises Stop with the words that do not agree."""
    asks = row["asked_by"]
    for a in asks:
        if plain(a["says"]) not in reads.lines(a):
            raise Stop("%s: not word for word in %s for %s: %r" % (where, a["read"], a["code"], a["says"]))
    if plain(row["says"]) not in plain(asks[0]["says"]):
        raise Stop("%s: the quote is not in the words of %s %s: %r" % (where, asks[0]["college"], asks[0]["code"], row["says"]))
    lost = [s for s in row["skills"] if s not in said]
    if lost:
        raise Stop("%s: not among the issuer's skills: %r" % (where, lost))
    score = row["score"]
    if not isinstance(score, int) or not 0 <= score <= 100:
        raise Stop("%s: a score is a whole number from 0 to 100, not %r" % (where, score))
    if bool(row["skills"]) != bool(score):
        raise Stop("%s: a row scores above 0 when a skill covers it and only then: score %d, %d skills" % (where, score, len(row["skills"])))
    if score < 100 and not plain(row["why"]):
        raise Stop("%s: a score under 100 says what is left out" % where)


def mean(scores):
    return int(sum(scores) / len(scores) + 0.5)


def course_of(item, said, where, reads, daily, notes):
    """One course of the output, or None when the daily build no longer lists it."""
    members, index, moves = daily
    mid = alias_chain.resolve_id(item["id"], moves)
    if mid not in members:
        notes.append("%s: %s is not among the common courses today; left out" % (where, item["id"]))
        return None
    colleges = {m["college"] for m in members[mid]}
    rows = []
    for n, row in enumerate(item["rows"], 1):
        check_row(row, said, "%s, %s, row %d" % (where, item["id"], n), reads)
        asking = {a["college"] for a in row["asked_by"]}
        if asking - colleges:
            notes.append("%s, %s, row %d: no longer in the common course, not counted: %s" % (where, mid, n, ", ".join(sorted(asking - colleges))))
        first = row["asked_by"][0]
        rows.append([plain(row["says"]), "%s, %s" % (first["college"], first["code"]), len(asking & colleges), row["score"],
                     sorted({said.index(s) for s in row["skills"]}), plain(row["why"])])
    rows.sort(key=lambda r: (-r[3], -r[2]))      # what is covered first, then what is left out; the outcomes most colleges ask for lead
    title = index[mid]["title"]
    own = {(m["college"], m["code"], "" if same_title(m["title"], title) else plain(m["title"]), number(m["units"])) for m in members[mid]}
    units = [u for _, _, _, u in own if u] or [0]
    official = not re.search(r" M[0-9A-Z]+$", mid)
    return {"id": mid, "cid": mid if official else None, "t": title, "u": [min(units), max(units)], "match": mean([r[3] for r in rows]),
            "on_file": len(set(item["on_file"]) & colleges), "rows": rows, "at": [list(x) for x in sorted(own, key=lambda x: (x[0], x[1], x[2], x[3] or 0))]}


def build(root=ROOT):
    """(the document, the notes a run prints)."""
    review = load(root, CATALOG)["review"]
    on_file = load(root, SKILLS)["skills"]
    inputs = {}
    for path in sorted(glob.glob(os.path.join(root, INPUTS, "*.json"))):
        doc = load(root, os.path.relpath(path, root))
        if doc["k"] in inputs:
            raise Stop("%s: a second file for %s" % (os.path.basename(path), doc["credential"]))
        inputs[doc["k"]] = dict(doc, file=os.path.basename(path))
    members, index, reads, notes = alias_chain.catch_up(compare.load_members(root)[0]), alias_chain.catch_up(compare.load_index(root)), Reads(root), []
    matches, waiting = {}, {}
    for r in review:
        doc = inputs.pop(r["k"], None)
        filed = [[s[0], s[2]] for s in (on_file.get(skills_key(r["i"], r["t"])) or {}).get("s") or []]
        if not doc:
            waiting[r["k"]] = ("The issuer's skills are on file. The courses have not been read against them yet." if filed else
                               "The issuer's skills are not on file yet.")
            continue
        if not doc["courses"]:
            waiting[r["k"]] = doc["waits"]
            continue
        quoted = {s for c in doc["courses"] for row in c["rows"] for s in row["skills"]}
        skills = filed if quoted <= {s[0] for s in filed} else doc["skills"]
        if skills != filed:
            notes.append("%s: the skills are the input's own copy; %s" % (doc["file"], "the skills file words them otherwise" if filed else "the skills file does not hold them yet"))
        if len(doc["courses"]) > MOST_COURSES:
            raise Stop("%s: %d courses, and the page shows %d at most" % (doc["file"], len(doc["courses"]), MOST_COURSES))
        moves = alias_chain.load_maps(alias_chain.pending_maps(None, baseline_through=doc["ids_through"])[0])
        courses = [course_of(c, [s[0] for s in skills], doc["file"], reads, (members, index, moves), notes) for c in doc["courses"]]
        courses = sorted((c for c in courses if c), key=lambda c: (-c["match"], -len(c["at"]), c["id"]))
        if courses:
            matches[r["k"]] = {"skills": skills, "courses": courses}
        else:
            waiting[r["k"]] = "The common courses read for it are no longer on the list."
    for doc in inputs.values():
        notes.append("%s: %s has left Worth a faculty review; left out" % (doc["file"], doc["credential"]))
    names = sorted({a[0] for m in matches.values() for c in m["courses"] for a in c["at"]})
    for m in matches.values():
        for c in m["courses"]:
            c["at"] = [[names.index(a[0])] + a[1:] for a in c["at"]]
    return {"schema": 1, "_about": ABOUT, "scale": SCALE, "colleges": names, "matches": matches, "waiting": waiting}, notes


def by_hand(doc):
    """What the output says that a person or COBI read, apart from what follows the daily build: for each credential and
    course the quote, whose words, the score, the skills' own words, the sentence and the match."""
    return {k: sorted([c["match"], [[r[0], r[1], r[3], sorted(m["skills"][i][0] for i in r[4]), r[5]] for r in c["rows"]]] for c in m["courses"])
            for k, m in doc["matches"].items()}


def text(doc):
    """One credential's course a line, so a change reads as a line in a review."""
    def line(x):
        return json.dumps(x, ensure_ascii=False, separators=(",", ":"))
    out = ["{"] + ['"%s":%s,' % (k, line(doc[k])) for k in ("schema", "_about", "scale", "colleges")] + ['"matches":{']
    for n, (k, m) in enumerate(doc["matches"].items(), 1):
        out.append('"%s":{"skills":%s,"courses":[' % (k, line(m["skills"])))
        out.append(",\n".join(line(c) for c in m["courses"]))
        out.append("]}" + ("," if n < len(doc["matches"]) else ""))
    return "\n".join(out + ["},", '"waiting":%s' % line(doc["waiting"]), "}"]) + "\n"


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--check", action="store_true")
    a = ap.parse_args()
    try:
        doc, notes = build()
    except Stop as e:
        print("STOP: %s" % e)
        return 1
    for n in notes:
        print("note: " + n)
    counts = "%d credentials compared, %d waiting, %d courses, %d rows" % (
        len(doc["matches"]), len(doc["waiting"]), sum(len(m["courses"]) for m in doc["matches"].values()),
        sum(len(c["rows"]) for m in doc["matches"].values() for c in m["courses"]))
    if not a.check:
        with open(os.path.join(ROOT, OUT), "w", encoding="utf-8") as f:
            f.write(text(doc))
        print("%s: %s" % (OUT, counts))
        return 0
    with open(os.path.join(ROOT, OUT), encoding="utf-8") as f:
        said = f.read()
    if said == text(doc):
        print("current: %s" % counts)
        return 0
    held, now = by_hand(json.loads(said)), by_hand(doc)
    stale = sorted(k for k in set(held) & set(now) if held[k] != now[k]) + sorted(set(now) - set(held))
    if stale:
        print("STALE for %s: run python3 kb/_build_review_matches.py" % ", ".join(stale))
        return 1
    print("current as read; the daily build has moved titles, units or member colleges since. Run python3 kb/_build_review_matches.py to carry them: %s" % counts)
    return 0


if __name__ == "__main__":
    sys.exit(main())
