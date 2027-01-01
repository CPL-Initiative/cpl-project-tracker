#!/usr/bin/env python3
"""Recommend a local title and a common subject code for the Subjects rows that have none (S700, #3655).

WHY. A local subject title comes only from the catalog's subject heading (Sam's rule on #3655). Where the catalog
gives a code no heading, a person settles the title, and Sam asked for a recommendation beside each such row with
a confidence that was measured before it is shown. This script reads what the repo already holds and files
kb/status/local_subject_recommendations.json. It writes no title and no common code anywhere else: the Subjects
builder and the subject map do not read it.

THE SOURCES, each measured with the answer left out of its own vote:
  district        the same code, titled at another college of the same district (the Los Angeles district
                  shares its codes).
  other_colleges  the same code, titled at the other filed colleges: all agree (two or more), one college, mixed.
  sibling         a titled code at the same college whose letters are the same (A&P and AP) or that is this
                  code plus or minus its last letter (POL and POLS).
  course_joins    the code's courses in the state list that share an M-ID, a C-ID or a CCN with a course under
                  a titled code at another filed college; each course gives one vote.
  program_titles  a program at the same college whose required courses sit mostly under this code (Sam,
                  2026-11-21: program titles inform the recommendation and never set it; never 90 or more).
  web_search      a search a session ran and filed in kb/reference/subject_web_searches.json (Sam, 2026-11-21:
                  for every Not in catalog row). It lifts or lowers the score; by itself it scores WEB_SCORE. A department
                  or program label the search found is read the same way, as weaker evidence (Sam, 2026-11-21:
                  "Dept labels can be helpful for our edge case recommendations").

THE MEASURE. Every titled code is taken out and each source is asked for its title. A source's answer is right
when it equals the catalog's heading after folding case, "&" and punctuation, or when one names the other whole
(Welding and Welding Technology). Each source is split into the conditions it can be in (all agree, mixed, ...)
and each condition scores its measured share as a whole number from 0 to 100, the one bar Sam asked for (Sam,
2026-11-24: "a simple bar from 0-100 is the most recognizable and quickly understood indicator--better that high,
medium, low or others"; 2026-11-25: "confidence bars 0-100 rather than low, med, high throughout all commons
procedures", r-confidence-0-100-in-all-commons-procedures-sam-2026-11-25). The file writes no Low, Medium or High.
The numeric rules, each keeping the intent of the step rule it replaces, each number sourced from the measured table:
  THIN_CAP 59      a condition measured on fewer than FLOOR_N (20) codes scores 59 at most. Under 20 codes a share
                   cannot be told from the weakest measured conditions (course joins few or mixed, 48; program
                   titles one or mixed, 56), so it stays below 60, the line those conditions sit under. The one thin
                   cell today is sibling same letters, 2 of 2, which would otherwise score 100.
  PROGRAM_CAP 89   program titles score 89 at most (Sam, 2026-11-21: they inform and never set), so they never reach
                   90 alone. Their best measured condition, several agree, scores 64, so no score moves today.
  agreement        sources that name the same title join at 100 x (1 - the product of (1 - each score / 100)), the
                   chance that at least one is right when each errs apart from the others, capped at JOIN_CAP 99:
                   no join of measured sources is certain. District all agree (99) with other colleges all agree (95)
                   joins at 99; other colleges mixed (87) with course joins most agree (88) joins at 98.
  DISAGREE_CAP 89  where another candidate names a different title, every candidate scores 89 at most: the best
                   measured mixed condition, district mixed, scores 88, and a disagreement is the evidence of a mixed
                   vote, so it never reaches 90.
Among differing titles one the code's letters run through (COOP ED through Cooperative Education) is put first.
Totals count the recommendations by band of the score: 90_plus, 60_to_89, under_60.

SAM'S RULE FAMILIES (2026-11-30; kb/reference/subject_rule_families.json, kb/subject_rule_families.py). A family answers
first, at 90 (band 90_plus, source family_rule), on a row no guard holds back (a save, Sam's curation,
_deliberately_unmapped): the art family and film studies by the title, a clear-cut noncredit code by its one COCI
category, and a course vote a film-studies title carries to FTVE under a BRDC M-ID. rule_families in the file measures
each family on the titles file (already, fill, replace, guarded), lists the cpr-nc-voce course-level moves, and lists a
Courses flag for every course whose M-ID card's discipline a family would change (the card's M-ID from
kb/status/statewide_code_courses/); no card is reminted.

THE COMMON CODE. For a row with no common code the script recommends one from, in order: the title (the local
or recommended title, or a part of it set off by a slash or a comma, names an MQ discipline in
kb/discipline_canonical_subj4.json), the M-IDs its own courses
hold (the majority Common SUBJ, folded to the discipline's canonical code), and the M-IDs the same code holds at
other colleges. It is scored on Sam's 30 Cerritos decisions (kb/reference/subject_code_decisions_cerritos_
2026-11-21.json), which no source reads, and on the rows the subject map already settles. Where a recommendation
diverges from Sam's decision, his decision stands and the divergence is listed. A part a person saved (the titles
file's title_state person, common_source person or statewide_filing; kb/subject_decisions.py) takes no
recommendation, and a row whose common code a person gave is never an answer for the subject map's score. A noncredit
decision (nc:<category>, #3655) reaches a noncredit-only row through the same columns: the titles builder sets the
row's title from it and its common code from the dominant category's decision, so neither is recommended again.

BANDS. Credit and noncredit are read apart (Sam, 2026-11-21: the MQs separate them); a row with both takes its
recommendation from its credit courses. The noncredit hold (r-noncredit-hold-sam-2026-11-21) lifted on Sam's go of
2026-11-22 (r-noncredit-title-list-go-sam-2026-11-22), so a row whose courses are all noncredit is lined up with the
standing noncredit subject title list (kb/status/noncredit_subject_titles.json) by its own dominant COCI noncredit
category: a list title under that category whose program prints the same code, else the one title under it the code's letters run through. Two more conditions are measured and not used, because
each was right less than half the time (shared course titles; letters that run through several titles). Nothing else is read, and a
category name alone gives no title. The noncredit_list source is measured the same way, on the noncredit-only codes
that hold a catalog heading, each left out of the list; a heading the list folds into one of its titles (ESL Classes
into English as a Second Language) counts as that title. Its common code is the category's noncredit MQ
discipline's code, measured on the noncredit-only rows the subject map settles; a category with no code yet says so
and recommends none.

Usage: python3 kb/_build_local_subject_recommendations.py            (write the file)
       python3 kb/_build_local_subject_recommendations.py --check    (fail if the committed file is stale)
"""
import glob
import json
import os
import re
import sys
from collections import Counter, defaultdict

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)
from subject_title_case import title_case  # noqa: E402
import course_list  # noqa: E402
from _build_noncredit_subject_titles import group_title  # noqa: E402
import subject_rule_families as SRF  # noqa: E402
import subject_decisions as SD  # noqa: E402

TITLES = os.path.join("kb", "status", "local_subject_titles.json")
STATE = "coci_lookup_data.js"
CANONICAL = os.path.join("kb", "discipline_canonical_subj4.json")
DECISIONS = os.path.join("kb", "reference", "subject_code_decisions_cerritos_2026-11-21.json")
SEARCHES = os.path.join("kb", "reference", "subject_web_searches.json")
PROGRAMS = os.path.join("kb", "program_requirements_college")
OUT = os.path.join("kb", "status", "local_subject_recommendations.json")
NCLIST = os.path.join("kb", "status", "noncredit_subject_titles.json")
NO_CATEGORY = "(no category in the export)"

FLOOR_N = 20
THIN_CAP, PROGRAM_CAP, DISAGREE_CAP, JOIN_CAP = 59, 89, 89, 99
BANDS = ((90, "90_plus"), (60, "60_to_89"), (0, "under_60"))
# A noncredit list condition right less often than wrong is a guess, and the brief rules guesses out (S701 review): it
# stays measured in the file, marked unused, and feeds no recommendation.
USE_FLOOR = 0.50
AWARD_WORDS = re.compile(
    r"\b(a\.?a\.?-?t?|a\.?s\.?-?t?|associate (in|of) (arts|science)( for transfer)?|degree|certificate( of "
    r"(achievement|proficiency|competency|completion|accomplishment))?|for transfer|adt|noncredit|skills?)\b", re.I)


def pct(share):
    """A measured share (0 to 1) as the bar's whole number from 0 to 100."""
    return int(round(100 * share + 1e-9))


def score_of(share, asked, src=None):
    """The 0-100 score a measured cell earns: its share, capped where it was measured thin or is a program title."""
    n = pct(share)
    if asked < FLOOR_N:
        n = min(n, THIN_CAP)
    if src == "program_titles":
        n = min(n, PROGRAM_CAP)
    return n


def band(n):
    """The totals band a 0-100 score falls in."""
    return next(name for floor, name in BANDS if n >= floor)


def norm(t):
    t = (t or "").lower().replace("&", " and ")
    t = re.sub(r"\(.*?\)", " ", t)
    return re.sub(r"[^a-z0-9]+", " ", t).strip()


def same(a, b):
    """Right: equal after folding, or one names the other whole."""
    a, b = norm(a), norm(b)
    if not a or not b:
        return False
    if a == b:
        return True
    ta, tb = set(a.split()) - {"and", "of", "the"}, set(b.split()) - {"and", "of", "the"}
    return bool(ta) and bool(tb) and (ta <= tb or tb <= ta)


def fits(code, title):
    """The code's letters run in order through the title (COOP ED through Cooperative Education)."""
    it = iter(re.sub(r"[^a-z]", "", (title or "").lower()))
    letters = re.sub(r"[^a-z]", "", code.lower())
    return bool(letters) and all(ch in it for ch in letters)


def college_key(s):
    return re.sub(r"[^a-z0-9]+", " ", (s or "").lower()).strip()


def district(slug):
    return "los_angeles" if "los_angeles" in slug else slug


def alnum(code):
    return re.sub(r"[^A-Z0-9]", "", code.upper())


def read_state(root):
    src = open(os.path.join(root, STATE), encoding="utf-8").read()
    return json.loads(src[src.index("{"):src.rindex("}") + 1])


def top(counter):
    """(answer, votes, all votes) with ties broken by the answer's own text, so a rebuild gives the same file."""
    if not counter:
        return None, 0, 0
    best = sorted(counter.items(), key=lambda kv: (-kv[1], kv[0]))[0]
    return best[0], best[1], sum(counter.values())


class Data:
    def __init__(self, root):
        doc = json.load(open(os.path.join(root, TITLES), encoding="utf-8"))
        col = {c: i for i, c in enumerate(doc["columns"])}
        self.rows = []          # dicts, one per college-and-code pair
        self.titled = defaultdict(list)   # code -> [(slug, title)]
        self.by_college = defaultdict(dict)
        names = {}
        for c in doc["colleges"]:
            names[college_key(c["college"])] = c["slug"]
            for r in c["rows"]:
                row = {k: r[i] for k, i in col.items()}
                row["slug"], row["college"] = c["slug"], c["college"]
                self.rows.append(row)
                self.by_college[c["slug"]][row["code"]] = row
                if row["printed_name"]:
                    self.titled[row["code"]].append((c["slug"], row["printed_name"]))
        self.slug_by_name = names
        state = read_state(root)
        idx = {i: names.get(college_key(n)) for i, n in enumerate(state["colleges"])}
        # joins: a key (M-ID, C-ID or CCN) -> [(slug, code)] at the filed colleges; and per pair its courses
        self.join = defaultdict(set)
        self.courses = defaultdict(list)      # (slug, code) -> [(band, keys, subj4)]
        self.mid_all = defaultdict(Counter)   # (code, band) -> Counter(subj4) at every college in the state list
        self.mid_own = defaultdict(Counter)   # (slug, code, band) -> Counter(subj4)
        self.course_names = defaultdict(set)  # (slug, code) -> {folded title} of its noncredit courses
        # Sam's rule families (kb/subject_rule_families.py, 2026-11-30). A film-studies course title votes FTVE even
        # where its M-ID's prefix is BRDC ("Film studies titles are FTVE, even in programs whose minted cards lean
        # BRDC"); film_own and film_all count those votes, so a vote they carry is the family's (family_rule, 90).
        self.families = SRF.load(root)
        self.film_own = Counter()             # (slug, code, band) -> film-studies votes moved from BRDC to FTVE
        self.film_all = Counter()             # (code, band) -> the same at every college
        # The minted M-ID, never the state list's own column: that one names the common course the site shows, which may be
        # a C-ID, and a C-ID's prefix (AJ 110) is no common subject code.
        minted = course_list.minted_ids(root)
        for r in state["rows"]:
            code, band = r[2].strip().upper(), r[6]
            mid = course_list.minted_of(minted, state["colleges"][r[0]], r[1], r[2] + r[3])
            subj4 = mid.split(" ")[0] if mid else None
            film = bool(subj4 == "BRDC" and self.families.film_course_hit(r[4]))
            if film:
                subj4 = self.families.film_target
                self.film_all[(code, band)] += 1
            if subj4:
                self.mid_all[(code, band)][subj4] += 1
            slug = idx.get(r[0])
            if not slug:
                continue
            if film:
                self.film_own[(slug, code, band)] += 1
            keys = [k for k in ("M:" + mid if mid else None, "C:" + r[8] if r[8] else None,
                                "N:" + r[9] if r[9] else None) if k]
            self.courses[(slug, code)].append((band, keys))
            if band != "C" and norm(r[4]):
                self.course_names[(slug, code)].add(norm(r[4]))
            for k in keys:
                self.join[k].add((slug, code))
            if subj4:
                self.mid_own[(slug, code, band)][subj4] += 1
        canon = json.load(open(os.path.join(root, CANONICAL), encoding="utf-8"))["disciplines"]
        self.disc_by_name = {}
        self.code_title = {}
        fold = defaultdict(Counter)
        for name, v in canon.items():
            c4 = v.get("canonical_subj4")
            if not c4:
                continue
            self.code_title[c4] = name
            self.disc_by_name[norm(name)] = c4
            for part in re.split(r"[/:]", name):
                if len(norm(part)) > 3:
                    self.disc_by_name.setdefault(norm(part), c4)
            fold[c4][c4] += 10 ** 9
            for var, n in (v.get("variants_observed") or {}).items():
                fold[var][c4] += n
            if v.get("data_modal_is_4letter") and v.get("data_modal"):
                fold[v["data_modal"]][c4] += v.get("total_mids") or 1
        self.fold = {var: top(c)[0] for var, c in fold.items()}
        self.programs = self._programs(root)
        p = os.path.join(root, NCLIST)
        nl = json.load(open(p, encoding="utf-8")) if os.path.exists(p) else {}
        self.nc_titles, self.nc_mq = nl.get("titles") or [], nl.get("mq") or {}
        p = os.path.join(root, SEARCHES)
        self.searches = {}
        if os.path.exists(p):
            for s in json.load(open(p, encoding="utf-8")).get("searches", []):
                self.searches[(s["college"], s["local_code"])] = s

    def _programs(self, root):
        """(slug, code) -> [program title] where the program's required courses sit mostly under the code."""
        out = defaultdict(list)
        for slug in sorted(self.by_college):
            for f in sorted(glob.glob(os.path.join(root, PROGRAMS, slug, "records", "*.json"))):
                try:
                    d = json.load(open(f, encoding="utf-8"))
                except ValueError:
                    continue
                rec = d.get("record") or {}
                codes = Counter()
                for b in rec.get("blocks") or []:
                    if b.get("rule") != "all":
                        continue
                    for c in b.get("courses") or []:
                        m = re.match(r"^(.*?)\s+[0-9]", (c.get("code") or "").strip().upper())
                        if m:
                            codes[m.group(1).strip()] += 1
                code, n, total = top(codes)
                if total >= 3 and n / total >= 0.6:
                    t = AWARD_WORDS.sub(" ", re.sub(r"\(.*?\)", " ", d.get("title") or ""))
                    t = re.sub(r"\s+", " ", t).strip(" ,-:")
                    if t:
                        out[(slug, code)].append(t)
        return out


def vote(titles):
    """Fold spellings of one title together; the answer is printed as its most common spelling."""
    groups = defaultdict(Counter)
    for t in titles:
        groups[norm(t)][t] += 1
    count = Counter({k: sum(v.values()) for k, v in groups.items()})
    k, n, total = top(count)
    return (top(groups[k])[0] if k else None), n, total


def sources(data, slug, code, band_filter=None):
    """Each source's answer for one pair, its own title never read: {source: (title, condition, evidence)}."""
    out = {}
    others = [(s, t) for s, t in data.titled.get(code, []) if s != slug]
    here = [t for s, t in others if district(s) == district(slug)]
    if here:
        t, n, total = vote(here)
        cond = "all agree" if n == total and total >= 2 else ("one college" if total == 1 else "mixed")
        out["district"] = (t, cond, "%d of %d colleges in the district" % (n, total))
    away = [t for s, t in others if district(s) != district(slug)]
    if away:
        t, n, total = vote(away)
        cond = "all agree" if n == total and total >= 2 else ("one college" if total == 1 else "mixed")
        out["other_colleges"] = (t, cond, "%d of %d other colleges" % (n, total))
    sib = []
    for c2, row in data.by_college[slug].items():
        if c2 == code or not row["printed_name"]:
            continue
        a, b = alnum(code), alnum(c2)
        if a == b or (len(a) >= 3 and len(b) >= 3 and (a[:-1] == b or b[:-1] == a)):
            sib.append((c2, row["printed_name"]))
    if sib:
        sib.sort()
        out["sibling"] = (sib[0][1], "same letters" if alnum(sib[0][0]) == alnum(code) else "one letter apart",
                          "code %s at the same college" % sib[0][0])
    votes = []
    for band, keys in data.courses.get((slug, code), []):
        if band_filter and band != band_filter:
            continue
        per = []
        for k in keys:
            for s2, c2 in sorted(data.join[k]):
                r2 = data.by_college[s2].get(c2) if s2 != slug else None
                if r2 and r2["printed_name"]:
                    per.append(r2["printed_name"])
        if per:
            votes.append(vote(per)[0])
    if votes:
        t, n, total = vote(votes)
        cond = "most courses agree" if total >= 3 and n / total >= 0.6 else "few or mixed"
        out["course_joins"] = (t, cond, "%d of %d joined courses" % (n, total))
    progs = data.programs.get((slug, code))
    if progs:
        t, n, total = vote(progs)
        cond = "several agree" if n >= 2 else "one or mixed"
        out["program_titles"] = (t, cond, "%d of %d programs" % (n, total))
    return out


def measure(data):
    """Leave each titled pair out; count right and asked per source and condition."""
    tally = defaultdict(lambda: [0, 0])
    for row in data.rows:
        if not row["printed_name"]:
            continue
        for src, (t, cond, _) in sources(data, row["slug"], row["code"]).items():
            cell = tally[(src, cond)]
            cell[1] += 1
            cell[0] += 1 if same(t, row["printed_name"]) else 0
    table = {}
    for (src, cond), (right, asked) in sorted(tally.items()):
        share = right / asked
        table.setdefault(src, {})[cond] = {"right": right, "asked": asked, "share": round(share, 3),
                                           "score": score_of(share, asked, src)}
    return table


# A web search's weight (S722; Sam, 2026-11-24: "If you did a web search and found a match, as you did for MECH and
# Mechatronics (which is the correct title), your confidence bar should get higher"). The searches ran only for codes
# with no title, so no titled code can measure them: these are set, not measured, and the file says so. A title a page
# of the college's own site or catalog gives for the code's courses (d-program-label-lists-the-codes-courses-s719)
# scores 80, the line at which the Subjects panel lets a derived title stand (Sam, 2026-11-24: "flag for possible action
# those that are below 80"), so a found title stands and a search alone never reaches 90; a department or program label
# scores 55, below the 60 line where the measured weak conditions sit (program titles one or mixed, 56).
WEB_SCORE = {"title": 80, "label": 55}


def recommend_title(data, table, row):
    """Every candidate title with its own confidence, most confident first; the first is the recommendation.

    Each source's confidence (0-100) is its measured cell's score (a web search's is WEB_SCORE). Sources that name the
    same title join at 100 x (1 - the product of (1 - score / 100)), capped at JOIN_CAP, so a second source that agrees
    lifts it. Ties go to a title the code's letters run through (MECH through Mechatronics). Where another candidate
    differs, every candidate scores DISAGREE_CAP at most: disagreeing sources never settle a title on their own."""
    band = "C" if row["credit_courses"] else None
    got = sources(data, row["slug"], row["code"], band)
    entries = []   # (share, src, title, why)
    for src, (t, cond, ev) in got.items():
        m = table.get(src, {}).get(cond) or {"score": 0, "share": 0.0, "asked": 0}
        entries.append((m["score"], src, t, "%s: %s (%s, right %d%% of the time)" % (src.replace("_", " "), ev, cond, round(m["share"] * 100))))
    search = data.searches.get((row["slug"], row["code"]))
    # What the search found: the subject title a page of the college gives, else a department or program label
    # (Sam, 2026-11-21: "Dept labels can be helpful for our edge case recommendations").
    found = (search or {}).get("title") or (search or {}).get("label")
    is_label = bool(search) and not search.get("title") and bool(search.get("label"))
    brief = None
    if search:
        brief = {k: search.get(k) for k in ("query", "searched_on", "result_title", "result_url", "where")}
    if found and search.get("where") in ("college site", "catalog"):
        w = WEB_SCORE["label" if is_label else "title"]
        entries.append((w, "web_search", found, "web search: the college's own %s gives %s %s (set at %d of 100, not measured)" % (
            "catalog" if search.get("where") == "catalog" else "site", "a department or program label" if is_label else "this title", "", w)))
    if not entries:
        return None
    groups = []
    for e in sorted(entries, key=lambda x: -x[0]):
        for g in groups:
            if any(same(x[2], e[2]) for x in g["parts"]):
                g["parts"].append(e)
                break
        else:
            groups.append({"title": e[2], "parts": [e]})
    cands = []
    for g in groups:
        miss = 1.0
        for e in g["parts"]:
            miss *= 1 - e[0] / 100
        conf = min(JOIN_CAP, pct(1 - miss))
        # The group reads as its most specific title (Computer Applications and Office Technologies over Technologies).
        shown = max(g["parts"], key=lambda x: (len(norm(x[2]).split()), x[0]))[2]
        cands.append({"title": title_case(shown), "confidence": conf,
                      "from": [e[1] for e in g["parts"]], "why": "; ".join(e[3].replace("  ", " ").rstrip() for e in g["parts"]) + "."})
    cands.sort(key=lambda c: (-c["confidence"], not fits(row["code"], c["title"]), c["title"]))
    if len(cands) > 1:
        for c in cands:
            c["confidence"] = min(c["confidence"], DISAGREE_CAP)
    top = cands[0]
    why = top["why"]
    if len(cands) > 1:
        why += " Another source reads differently."
    elif len(top["from"]) > 1:
        why += " The sources agree."
    out = {"title": top["title"], "confidence": top["confidence"], "from": top["from"][0], "why": why,
           "also": [{"title": c["title"], "from": c["from"][0]} for c in cands[1:]], "candidates": cands}
    if brief:
        out["search"] = brief
    return out


def noncredit_only(row):
    return bool(row.get("noncredit_courses")) and not row.get("credit_courses")


def dominant(row):
    """(category, its noncredit courses, all noncredit courses with a category) for the row, most courses first."""
    parts = sorted([(n, k) for n, k in (row.get("categories") or []) if n != NO_CATEGORY], key=lambda p: (-p[1], p[0]))
    return (parts[0][0], parts[0][1], sum(k for _, k in parts)) if parts else (None, 0, 0)


def category_words(cat, n, total):
    return "its dominant COCI noncredit category, %s (%d of %d noncredit courses, %d%%)" % (cat, n, total, round(100 * n / total))


def noncredit_list(data, row):
    """(title, condition, category, n, total) from the standing noncredit title list, or None. The row's own place
    in the list is left out, so a heading never votes for itself."""
    cat, n, total = dominant(row)
    if not cat:
        return None
    me = (row["slug"], row["code"])
    cands = []
    for t in data.nc_titles:
        if t.get("category") != cat:
            continue
        members = [(m["college"], m["code"]) for m in t.get("members") or [] if (m["college"], m["code"]) != me]
        if members:
            cands.append((t, members))
    if not cands:
        return None
    order = lambda t: (-t.get("programs", 0), t["title"])  # noqa: E731
    same_code = sorted([t for t, ms in cands if any(c == row["code"] for _, c in ms)], key=order)
    if same_code:
        return same_code[0]["title"], "same code", cat, n, total
    mine = data.course_names.get(me) or set()
    best = []
    for t, ms in cands:
        theirs = set()
        for m in ms:
            theirs |= data.course_names.get(m, set())
        hit = len(mine & theirs)
        if hit:
            best.append((hit, t))
    if best:
        best.sort(key=lambda x: (-x[0],) + order(x[1]))
        hit, t = best[0]
        if hit >= 2 or hit / len(mine) >= 0.5:
            return t["title"], "courses match", cat, n, total
    fit = sorted([t for t, _ in cands if fits(row["code"], t["title"])], key=order)
    if fit:
        return fit[0]["title"], "letters, one title" if len(fit) == 1 else "letters, several titles", cat, n, total
    return None


def scored(right, asked):
    """(0-100 score, share) for a measured cell."""
    share = right / asked if asked else 0.0
    return score_of(share, asked), share


def map_settled(row):
    """True where the subject map gave the row its common code. A person's save or statewide filing
    (common_source person, statewide_filing) is no answer for the map's score; a file without the column reads as
    the map's."""
    return bool(row["common"]) and row.get("common_source", "subject_map") == "subject_map"


def measure_noncredit(data):
    """The noncredit_list source and the category's common code, each asked on the noncredit-only rows that already
    hold the answer (a catalog heading; a common code from the subject map), the row left out of its own vote."""
    titles, common = defaultdict(lambda: [0, 0]), [0, 0]
    for row in data.rows:
        if not noncredit_only(row):
            continue
        h = row["printed_name"]
        if h:
            got = noncredit_list(data, row)
            if got:
                cell = titles[got[1]]
                cell[1] += 1
                cell[0] += 1 if (same(got[0], h) or same(got[0], group_title(h)[1])) else 0
        if map_settled(row):
            cat = dominant(row)[0]
            code = (data.nc_mq.get(cat) or {}).get("common_code") if cat else None
            if code:
                common[1] += 1
                common[0] += 1 if code == row["common"] else 0
    table = {}
    for cond, (right, asked) in sorted(titles.items()):
        n, share = scored(right, asked)
        table[cond] = {"right": right, "wrong": asked - right, "asked": asked, "share": round(share, 3), "score": n,
                       "used": share >= USE_FLOOR}
    n, share = scored(*common)
    return table, {"right": common[0], "wrong": common[1] - common[0], "asked": common[1], "share": round(share, 3), "score": n}


def recommend_common(data, slug, code, title, band="C", use_families=True):
    """(code, source, evidence) or None. The subject map is not read. Sam's rule families answer first (source
    family_rule, scored 90): the art family and film studies by the title; a course vote that a film-studies title
    carries to FTVE under a BRDC M-ID is the family's too. use_families False (a guarded row) reads the ordinary
    sources only."""
    if not use_families:
        return _recommend_common(data, slug, code, title, band)
    fam = data.families
    hit = fam.art_hit(title) if title else None
    if hit:
        return hit, "family_rule", "the art family (Sam, 2026-11-30): the title reads as %s" % hit
    hit = fam.film_hit(title) if title else None
    if hit:
        return hit, "family_rule", "film studies titles are FTVE (Sam, 2026-11-30)"
    got = _recommend_common(data, slug, code, title, band)
    if got and got[0] == fam.film_target and got[1] in ("own_courses", "same_code_statewide"):
        film = data.film_own[(slug, code, band)] if got[1] == "own_courses" else (
            data.film_all[(code, band)] - data.film_own[(slug, code, band)])
        if film:
            return got[0], "family_rule", got[2] + ", %d of them film-studies titles under a BRDC M-ID (film studies titles are FTVE, Sam, 2026-11-30)" % film
    return got


def _recommend_common(data, slug, code, title, band="C"):
    for part in ([title] + re.split(r"[/,]", title) if title else []):
        c4 = data.disc_by_name.get(norm(part))
        if c4:
            return c4, "title", "the title names the discipline %s" % data.code_title[c4]
    own = Counter()
    for s4, n in data.mid_own.get((slug, code, band), {}).items():
        f = data.fold.get(s4)
        if f:
            own[f] += n
    c4, n, total = top(own)
    if c4 and total >= 2 and n / total >= 0.6:
        return c4, "own_courses", "%d of %d of its courses with an M-ID sit under %s" % (n, total, c4)
    away = Counter()
    for s4, n in data.mid_all.get((code, band), {}).items():
        f = data.fold.get(s4)
        if f:
            away[f] += n - data.mid_own.get((slug, code, band), {}).get(s4, 0)
    away = Counter({k: v for k, v in away.items() if v > 0})
    c4, n, total = top(away)
    if c4 and total >= 3 and n / total >= 0.6:
        return c4, "same_code_statewide", "%d of %d courses under this code statewide sit under %s" % (n, total, c4)
    return None


FAMILY_ROW_COLUMNS = ["slug", "code", "family", "target", "base", "state", "base_source", "guard", "printed_name",
                      "credit_courses", "noncredit_courses", "category"]
FLAG_COLUMNS = ["slug", "code", "number", "title", "band", "mid", "mid_discipline", "family", "target", "level"]
MOVE_COLUMNS = ["key", "slug", "code", "number", "title", "band", "mid", "target", "state", "guard", "parent"]


def course_order(c):
    """(number, title, band, mid) in a stable order; a missing field sorts first."""
    return tuple(str(x or "") for x in c)


CARDS = os.path.join("kb", "status", "statewide_code_courses")


def card_courses(root, slug_by_name, by_college):
    """(slug, code) -> [(number, title, band, mid)] at the filed colleges, sorted, from the state course list as
    kb/_statewide_subject_codes.py files it (kb/status/statewide_code_courses/): its mid is the M-ID card the course is
    a member of (unified_courses_members.js), the card a family must not remint. The file keys a code in the subject
    map's form (VOCED); a course lands on the Subjects row whose code folds to it (Los Angeles Trade-Technical's VOC ED,
    the two Workplace Safety CPR courses Sam's note asked to find)."""
    rows_of = {slug: {SD.map_key(c): c for c in sorted(codes, reverse=True)} for slug, codes in by_college.items()}
    out = defaultdict(list)
    for path in sorted(glob.glob(os.path.join(root, CARDS, "*.json"))):
        with open(path, encoding="utf-8") as f:
            doc = json.load(f)
        for code, v in sorted((doc.get("codes") or {}).items()):
            slugs = [slug_by_name.get(college_key(n)) for n in v.get("colleges") or []]
            for r in v.get("rows") or []:
                slug = slugs[r[0]] if r[0] < len(slugs) else None
                if not slug:
                    continue
                own = code_key(r[1]) if r[1] else None
                here = own if own in by_college[slug] else rows_of[slug].get(SD.map_key(own or code), own or code_key(code))
                out[(slug, here)].append((str(r[2] or "").strip().upper(), r[3], r[4], r[6] or None))
    return {k: sorted(v, key=course_order) for k, v in out.items()}


def code_key(s):
    return str(s or "").strip().upper()


def row_band(row):
    """kb/_build_local_subject_titles.py's band for a row: credit, noncredit or whole."""
    cr, nc = row.get("credit_courses") or 0, row.get("noncredit_courses") or 0
    return "credit" if cr > 0 else ("noncredit" if nc > 0 else ("credit" if row.get("state_courses") else "whole"))


def rule_families(data, sd, root=ROOT):
    """Sam's rule families (kb/reference/subject_rule_families.json, 2026-11-30), measured on the titles file: per
    family the rows it matches, how many already hold its code, how many a guard holds back, how many it fills or
    replaces; the course-level CPR moves; and the Courses flags, one per course whose M-ID's discipline the family
    would change. A family never remints: a flag is for the Courses bot, and the M-ID card is left alone."""
    fam = data.families

    def base_of(row):
        """The common code and source the row holds without a family rule (the titles file's family.was)."""
        if row.get("common_source") != "family_rule":
            return row["common"], row.get("common_source")
        f = row.get("family") or {}
        return f.get("was"), f.get("was_source")

    def mid_disc(mid):
        s4 = mid.split(" ")[0] if mid else None
        return data.fold.get(s4, s4) if s4 else None

    cards = card_courses(root, data.slug_by_name, data.by_college)
    rows, flags, counts = [], [], defaultdict(Counter)
    for slug in sorted(data.by_college):
        for code in sorted(data.by_college[slug]):
            row = data.by_college[slug][code]
            b = row_band(row)
            rec, guard = sd.family_for(slug, code, b, row)
            if not rec:
                continue
            name, target = rec["family"], rec["common_code"]
            base, base_src = base_of(row)
            # A save that already gives the family's code reads as already, as Sam's count does; a guard that
            # differs holds the row back.
            state = "already" if base == target else ("guarded" if guard else ("fill" if not base else "replace"))
            cat = None
            if name == "nc-clear-cut-mq":
                cat = [n for n, k in row.get("categories") or [] if k][0]
            counts[name]["matched"] += 1
            counts[name][state] += 1
            counts[name + ":" + target][state] += 1
            rows.append([slug, code, name, target, base, state, base_src, guard, row["printed_name"],
                         row["credit_courses"], row["noncredit_courses"], cat])
            # Flag Courses where the family would change a card's discipline: every art fill or replacement (the
            # Nov 24 ARTS filings are the usual case); a noncredit clear-cut replacement (Sam's note: "Flag Courses on
            # replacements"). The card is never reminted.
            if state == "replace" or (state == "fill" and name != "nc-clear-cut-mq"):
                side = ("N", "E") if b == "noncredit" else ("C",)
                for num, title, cb, mid in cards.get((slug, code), []):
                    d = mid_disc(mid)
                    if cb in side and mid and d != target:
                        flags.append([slug, code, num, title, cb, mid, d, name, target, "subject"])
    moves = []
    for (slug, code), courses in sorted(cards.items()):
        parent = data.by_college[slug].get(code)
        credit = (parent or {}).get("credit_courses") or 0
        for num, title, cb, mid in courses:
            if cb == "C" and fam.film_course_hit(title) and mid and mid.split(" ")[0] == "BRDC":
                flags.append([slug, code, num, title, cb, mid, "BRDC", "film-studies-ftve", fam.film_target, "course"])
            t = fam.cpr_course(slug, code, title, cb, credit)
            if not t:
                continue
            # A course-level rule answers to the course's own curation: a person's move of the course, and Sam's
            # noncredit decision for the parent code. A code the map leaves unmapped (Southwestern NC, "generic
            # noncredit bucket") does not hold a course-level rule back: the bucket is why the course needs one.
            guard = None
            if sd.for_course_move(slug, code, num):
                guard = "course_move"
            elif any(r.get("common_code") for r in sd.noncredit_for(slug, code).values()):
                guard = "noncredit_decision"
            d = mid_disc(mid)
            state = "guarded" if guard else ("already" if d == t else "apply")
            kind = "mixed" if credit else "course_level_only"
            counts["cpr-nc-voce"]["matched"] += 1
            counts["cpr-nc-voce"][state] += 1
            counts["cpr-nc-voce"][state + "_" + kind] += 1
            moves.append(["CRS:%s|%s|%s" % (slug, code, num), slug, code, num, title, cb, mid, t, state, guard, kind])
            if state == "apply" and mid:
                flags.append([slug, code, num, title, cb, mid, d, "cpr-nc-voce", t, "course"])
    for f in flags:
        counts[f[7]]["courses_flags"] += 1
    return {
        "_what": ("Sam's rule families (kb/reference/subject_rule_families.json, 2026-11-30), each applied at confidence "
                  "%d (band %s, source %s) by kb/subject_decisions.py resolve, below a college save, Sam's curation and "
                  "_deliberately_unmapped, above a COBI pick, a statewide filing and the subject map. rows: every row a "
                  "family matches, with the code it held without the family (base) and its state: already, fill, "
                  "replace, or guarded (guard names what held it back). course_moves: the cpr-nc-voce course-level "
                  "moves (a recommendation keyed as a course move would be; never a re-mint). courses_flags: one per "
                  "course whose M-ID's discipline a family would change, for the Courses bot; no card is reminted."
                  % (fam.score, SRF.BAND, fam.source)),
        "score": fam.score, "band": SRF.BAND, "source": fam.source,
        "counts": {k: dict(sorted(v.items())) for k, v in sorted(counts.items())},
        "rows": {"columns": FAMILY_ROW_COLUMNS, "rows": rows},
        "course_moves": {"columns": MOVE_COLUMNS, "rows": moves},
        "courses_flags": {"columns": FLAG_COLUMNS, "rows": flags},
    }


def build(root=ROOT):
    data = Data(root)
    table = measure(data)
    nc_table, nc_common = measure_noncredit(data)
    dec = json.load(open(os.path.join(root, DECISIONS), encoding="utf-8"))
    # the common code, scored
    score = {"sams_30": defaultdict(lambda: [0, 0]), "subject_map_rows": defaultdict(lambda: [0, 0])}
    diverges, agrees, silent = [], 0, []
    for x in dec["decisions"]:
        rec = recommend_common(data, x["college"], x["local_code"], x.get("local_title"))
        if not rec:
            silent.append(x["local_code"])
            continue
        cell = score["sams_30"][rec[1]]
        cell[1] += 1
        if rec[0] == x["common_code"]:
            cell[0] += 1
            agrees += 1
        else:
            diverges.append({"local_code": x["local_code"], "local_title": x.get("local_title"),
                             "sam": x["common_code"], "recommended": rec[0], "from": rec[1], "why": rec[2]})
    for row in data.rows:
        if not map_settled(row) or not row["credit_courses"]:
            continue
        rec = recommend_common(data, row["slug"], row["code"], row["printed_name"])
        if rec:
            cell = score["subject_map_rows"][rec[1]]
            cell[1] += 1
            cell[0] += 1 if rec[0] == row["common"] else 0
    common_score = {}
    for src in ("title", "own_courses", "same_code_statewide"):
        r = [score[k][src][0] for k in score]
        a = [score[k][src][1] for k in score]
        common_score[src] = scored(sum(r), sum(a))[0]
    # Sam's rule families score what he set, not a measured share (Sky note of 2026-11-30: "score 90, band 90_plus").
    common_score["family_rule"] = data.families.score
    sd = SD.load(root)
    families = rule_families(data, sd, root)
    guarded = {(x[0], x[1]) for x in families["rows"]["rows"] if x[5] == "guarded"}
    colleges, totals = [], Counter()
    for slug in sorted(data.by_college):
        out_rows = []
        for code in sorted(data.by_college[slug]):
            row = data.by_college[slug][code]
            entry = {"code": code}
            if noncredit_only(row):
                cat, n, total = dominant(row)
                if not row["printed_name"]:
                    totals["no_title"] += 1
                    totals["noncredit_no_title"] += 1
                    got = noncredit_list(data, row)
                    if got and not (nc_table.get(got[1]) or {}).get("used"):
                        totals["noncredit_title_unused_condition"] += 1
                        got = None
                    if got:
                        conf = (nc_table.get(got[1]) or {"score": 0})["score"]
                        entry["title"] = {"title": got[0], "confidence": conf, "from": "noncredit_list",
                                          "why": "noncredit list: the title under %s (%s)." % (category_words(cat, n, total), got[1]),
                                          "also": []}
                        totals["title_" + band(conf)] += 1
                        totals["noncredit_title"] += 1
                    else:
                        totals["title_none"] += 1
                if not row["common"]:
                    totals["no_common"] += 1
                    totals["noncredit_no_common"] += 1
                    m = data.nc_mq.get(cat) or {} if cat else {}
                    cc = None if (slug, code) in guarded else data.families.clear_cut(
                        slug, code, row["credit_courses"], row["noncredit_courses"], row.get("categories"))
                    if cc:
                        # Sam's nc-clear-cut-mq family (2026-11-30): one named category, one noncredit MQ, score 90.
                        entry["common"] = {"code": cc[0], "discipline": m.get("mq_discipline"), "confidence": common_score["family_rule"],
                                           "from": "family_rule", "family": "nc-clear-cut-mq", "category": cat,
                                           "why": "Clear-cut noncredit (Sam, 2026-11-30): its one COCI category, %s, maps to one noncredit MQ." % cc[1]}
                        totals["common_" + band(common_score["family_rule"])] += 1
                        totals["noncredit_common"] += 1
                    elif cat and m.get("common_code"):
                        entry["common"] = {"code": m["common_code"], "discipline": m.get("mq_discipline"), "confidence": nc_common["score"],
                                           "from": "noncredit_category", "category": cat,
                                           "why": "The noncredit MQ discipline of %s." % category_words(cat, n, total)}
                        totals["common_" + band(nc_common["score"])] += 1
                        totals["noncredit_common"] += 1
                    elif cat:
                        entry["common"] = {"code": None, "discipline": m.get("mq_discipline"), "confidence": None,
                                           "from": "noncredit_category", "category": cat,
                                           "why": "The category has no common subject code yet: %s." % category_words(cat, n, total)}
                        totals["common_no_code_yet"] += 1
                    else:
                        totals["common_none"] += 1
                if len(entry) > 1:
                    out_rows.append(entry)
                continue
            title = row["printed_name"]
            if not title:
                rec = recommend_title(data, table, row)
                totals["no_title"] += 1
                if rec:
                    entry["title"] = rec
                    title = rec["title"]
                    totals["title_" + band(rec["confidence"])] += 1
                else:
                    totals["title_none"] += 1
            if not row["common"] and row["credit_courses"]:
                totals["no_common"] += 1
                # A row a guard holds back from a family (a save, Sam's curation, _deliberately_unmapped) takes the
                # ordinary sources only.
                rc = recommend_common(data, slug, code, title, use_families=(slug, code) not in guarded)
                if rc:
                    # The bar's number (S722, Sam: "a simple bar from 0-100"): the source's measured score, and
                    # where the code comes from a recommended title, no more than that title's own confidence.
                    conf = common_score[rc[1]]
                    from_title = rc[1] == "title" or (rc[1] == "family_rule" and "under a BRDC M-ID" not in rc[2])
                    if not row["printed_name"] and from_title:
                        conf = min(conf, entry["title"]["confidence"])
                    entry["common"] = {"code": rc[0], "discipline": data.code_title[rc[0]], "confidence": conf,
                                       "from": rc[1], "why": rc[2][0].upper() + rc[2][1:] + "."}
                    totals["common_" + band(conf)] += 1
                else:
                    totals["common_none"] += 1
            if len(entry) > 1:
                out_rows.append(entry)
        if out_rows:
            colleges.append({"slug": slug, "rows": out_rows})

    def cells(d):
        return {k: {"right": v[0], "asked": v[1]} for k, v in sorted(d.items())}

    return {
        "_what": ("A recommended local title for every Subjects row with no catalog heading, and a recommended "
                  "common subject code for every credit row with none, each with the 0-100 confidence its source measured "
                  "(Sam on #3655, 2026-11-21). A recommendation is for a person to accept or change; nothing "
                  "reads it as a title or a mapping. A row whose courses are all noncredit is lined up with the "
                  "standing noncredit subject title list by its dominant COCI noncredit category. "
                  "Built by kb/_build_local_subject_recommendations.py; no clock is read."),
        "_confidence": ("A whole number from 0 to 100 (Sam, 2026-11-25: confidence bars 0-100 rather than low, med, "
                        "high): the share of the titled codes, each left out of its own vote, for which the source's "
                        "condition gave the catalog's own heading. A condition asked fewer than %d codes scores %d at "
                        "most; program titles %d at most. Sources that agree join at 100 x (1 - the product of (1 - "
                        "score / 100)), %d at most; where another source differs, it is listed under also and every "
                        "candidate scores %d at most. Totals count recommendations by band: 90_plus, 60_to_89, "
                        "under_60." % (FLOOR_N, THIN_CAP, PROGRAM_CAP, JOIN_CAP, DISAGREE_CAP)),
        "measured_on_titled_codes": table,
        "noncredit": {"title_from_the_list": nc_table, "common_code_from_the_category": nc_common,
                      "note": ("Measured on the noncredit-only codes that hold a catalog heading (titles) or a common "
                               "code from the subject map (codes), each left out of its own vote. A title condition "
                               "right less than half the time is a guess: it stays measured here, used false, and "
                               "gives no recommendation. The common code's answer key is the subject map, which reads "
                               "a code without its credit or noncredit band (f-subject-map-ignores-credit-band-s698), "
                               "so its share is a floor.")},
        "common_code": {
            "scores": common_score,
            "sams_30": {"decisions": len(dec["decisions"]), "agree": agrees, "diverge": len(diverges),
                        "no_recommendation": sorted(silent), "by_source": cells(score["sams_30"]),
                        "divergences": diverges,
                        "note": "Where a recommendation diverges, Sam's decision stands."},
            "rows_the_subject_map_settles": cells(score["subject_map_rows"]),
        },
        "rule_families": families,
        "web_searches_filed": len(data.searches),
        "totals": dict(sorted(totals.items())),
        "colleges": colleges,
    }


def dump(doc):
    return json.dumps(doc, indent=1, ensure_ascii=False, sort_keys=False) + "\n"


def main(argv):
    text = dump(build())
    path = os.path.join(ROOT, OUT)
    if "--check" in argv:
        if not os.path.exists(path) or open(path, encoding="utf-8").read() != text:
            print("STALE: %s. Run python3 kb/_build_local_subject_recommendations.py" % OUT)
            return 1
        print("ok: %s is current" % OUT)
        return 0
    with open(path, "w", encoding="utf-8") as f:
        f.write(text)
    d = json.loads(text)
    print("wrote %s: %s" % (OUT, d["totals"]))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
