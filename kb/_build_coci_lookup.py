#!/usr/bin/env python3
"""Build the College Courses list: every local course in COCI, its common course and its catalog description.

The daily build runs this right after the pipeline (scripts/daily_build.sh), so the list follows its sources by itself:
a Move, a merge, a re-mint, a mended title or a new addition reaches it the next morning. The files are main's job, and a
pull request leaves them out. Until January 2027 a person ran this by hand.

  python3 kb/_build_coci_lookup.py             build, and write each file whose rows changed
  python3 kb/_build_coci_lookup.py --dry-run   build and say what would change

ONLY WHAT CHANGED IS WRITTEN. A new day's stamp is no change: on the same rows no file is touched. A move to another
common course changes one row of coci_lookup_data.js and no description file.

A GUARD STANDS BEFORE THE WRITE (refusals() below). A run prints how many courses came, left and changed, and names
every college that loses one. Where too many courses or descriptions leave at once, or the site's file of common courses
came back short, it writes none of the files below and exits 3. kb/status/college_courses_list.json then holds the night and
the guard's sentences, and a hunt row shows them until a run writes the list or finds nothing to write (kb/courses_list_night.py).

Reads
  kb/course_list.py                          COCI's export, then the courses programs name that it lacks
  kb/reference/coci_false_college_rows.json  the College of the Desert courses the export files under Citrus College too;
                                             the pipeline's own rule drops them (excel_to_dashboard.py)
  unified_courses_members.js                 the common course each course stands on, as every page shows it
  kb/coci_minted_memberships.json, kb/coci_minted_singletons.json
                                             the minted M-ID, for a course that file does not list

Writes (repo root)
  coci_lookup_data.js       window.CPL_COCI_LOOKUP
      { _built_at, _as_of, colleges: [..],
        rows: [[collegeIdx, ctrl, subj, num, title, units, credit, top,
                cid, ccn, mid], ...] }
      _built_at is the day the rows last changed, _as_of the day of COCI's export.
      credit is 1 char per the CreditType rule (§9): C=Credit,
      E=Noncredit Enhanced, N=Noncredit, ''=blank/unknown.
      ctrl/cid/ccn/mid are '' when absent (NULL, N/A and CCN's 'Not
      Applicable' are folded to '').
      mid is the common course the SITE shows, which the daily build decides:
      an M-ID, a C-ID or a common course number. A script whose own answer
      feeds that build reads the minted id instead (course_list.minted_ids).
  coci_lookup_desc_<K>.js   window.CPL_COCI_DESC[K] = { key: description }
      one file for each first character of a SUBJECT (A-Z, else '0'; 25
      today), so the tab fetches one small file per expanded row instead of
      56 MB. The key is the control number, or the course's own key where its
      number does not single out its text (course_list.own_key).
  cpl_coci_course_keys.js   window.CPL_COCI_COURSE_KEYS
      { colleges: [..], keys: { "<collegeIdx>": ["SUBJ NNN.NN", ..] } }
      The compact current-course-catalog key set the CPL Pathways directory
      tab uses to drop retired/renumbered course numbers (which the MAP
      platform still carries as articulations) from a baccalaureate's ✓ count.
"""
import argparse
import json
import os
import re
import sys
from collections import Counter, defaultdict
from datetime import date

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "kb"))
import alias_chain  # noqa: E402  (CLAUDE.md Rule 7: imported, never copied)
import course_list  # noqa: E402  (the export's rows, then the courses programs name that it lacks)
import courses_list_night  # noqa: E402  (a night that writes no list, on file for the hunt rows)
from coci_campus_letter import fold as fold_campus_letter  # noqa: E402
from coci_subject_folds import fold as fold_subject  # noqa: E402
from description_text import clean_desc  # noqa: E402  (Excel's escapes, cp1252 misreads and web tags undone)
from _normalize_common_titles import fix_mojibake  # noqa: E402  (the same misreads undone in a title, as on the M-ID rows)

SHEET = "kb/reference/coci_course_list.xlsx"
ADDITIONS = "kb/reference/course_list_additions.csv"
MEMBERS = "unified_courses_members.js"
CURATION = "kb/coci_curation.json"
LIST, KEYS, TEXTS = "coci_lookup_data.js", "cpl_coci_course_keys.js", "coci_lookup_desc_%s.js"

COLLEGE, CTRL, SUBJ, NUM, TITLE, UNITS, CREDIT, TOP, CID, CCN, MID = range(11)
COLUMNS = ("college", "control number", "local subject", "number", "title", "units", "credit", "TOP", "C-ID", "CCN", "common course")
CID_SENTINELS = {"", "NULL", "N/A", "NA", "NONE", "NOT APPLICABLE"}
DESC_MAX = 900  # catalog descriptions avg ~420 chars; hard-cap the tail

# THE GUARD'S TWO LIMITS, from the 11 builds before January 2027. The most any lost was 30 courses, 29 of them one
# college's (November 28, 2026). Half a percent is 710 courses: no ordinary night loses them, and a source that came back
# short does. A tenth of one college's catches a college whose name or rows broke while the whole list barely moves; the
# first run lets 110 of Citrus College's 1,527 go on purpose (7.2%) and passes.
LOSS_OF_ALL, LOSS_OF_ONE = 0.005, 0.10
# A new export that lets go of more on purpose is named here by its date, with the reason, in the pull request that
# brings it: {"2027-06-01": "the spring inactivations"}. It counts only until the list holds that export.
LOSS_OK = {}


def credit_char(credit_type, units):
    ct = (credit_type or "").strip().lower()
    if ct == "credit course":
        return "C"
    if ct in ("other noncredit enhanced funding",
              "workforce preparation enhanced funding"):
        return "E"
    if ct == "non-enhanced funding":
        return "N"
    # blank/unrecognized: derive by UnitValue per the §9 rule
    try:
        return "C" if float(units or 0) > 0 else "N"
    except (TypeError, ValueError):
        return ""


def shard_key(subject):
    c = (subject or "0")[:1].upper()
    return c if "A" <= c <= "Z" else "0"


def norm_num(num):
    """Normalize a course number the SAME way cpl_pathways.js `normNum` does:
    a pure numeric string (matching /^[\\d.]+$/) → float with 2 decimals
    ("118" → "118.00", "40.5" → "40.50"); anything else → upper-cased trim
    ("116A" → "116A", "3313E" → "3313E"). Both sides must agree or the
    directory retired-course filter's key lookups miss (fail-open, never a
    wrong drop). Real course numbers carry at most one dot, so `float()`
    always parses when the regex matches."""
    s = str("" if num is None else num).strip()
    if re.fullmatch(r"[\d.]+", s):
        try:
            return "%.2f" % float(s)
        except ValueError:
            pass
    return s.upper()


def read_js(path):
    """The value a generated file assigns, or None where there is no file."""
    if not os.path.exists(path):
        return None
    with open(path, encoding="utf-8") as f:
        src = f.read()
    return json.loads(src[src.index("=", src.index("window.")) + 1:].strip().rstrip(";"))


# ── The courses ───────────────────────────────────────────────────────────────────────────────────────────────────────
def read_courses(sheet, additions, count):
    """(colleges, rows, texts): each course once, in the export's order, its code folded, its title mended, its common
    course still blank. texts[i] is the description of rows[i]."""
    idx = {h: i for i, h in enumerate(course_list.COLUMNS)}
    colleges, rows, texts, seen = {}, [], [], {}
    for row, added in course_list.rows(sheet, additions):
        ci = colleges.setdefault(str(row[idx["College"]] or "").strip(), len(colleges))
        college = str(row[idx["College"]] or "").strip()
        ctrl = course_list.numbered(row[idx["CourseControlNumber"]])
        subj = str(row[idx["Subject"]] or "").strip()
        num = str(row[idx["Course_Number"]] or "").strip()
        title = fix_mojibake(str(row[idx["CourseTitle"]] or "").strip())   # "Learnerâ€™s Permit" (S881); COCI's own text is queued in kb/coci_title_corrections.json
        fs, fn = fold_campus_letter(college, subj, num)
        fs, fn = fold_subject(college, fs, fn, title)
        was_folded = (fs, fn) != (subj, num)
        if was_folded:
            count["folded"] += 1
            subj, num = fs, fn
        # A folded row that lands on its lettered twin (same control number) is one course listed twice; keep
        # one. Duplicates the fold did not make (De Anza's, Cerritos') are not this script's to drop.
        key = (ci, ctrl, subj, num.upper())
        if key in seen and (was_folded or seen[key]):
            count["twins"] += 1
            continue
        seen[key] = seen.get(key, False) or was_folded
        units = row[idx["UnitValue"]]
        if isinstance(units, str):
            try:
                units = float(units)
            except ValueError:
                units = None
        if isinstance(units, float) and units.is_integer():
            units = int(units)
        cid = str(row[idx["CIDNumber"]] or "").strip()
        ccn = str(row[idx["CommonCourseNumber"]] or "").strip()
        desc = clean_desc(str(row[idx["CatalogDescription"]] or "").strip())
        count["added"] += bool(added)
        rows.append([ci, ctrl, subj, num, title, units, credit_char(row[idx["CreditType"]], units),
                     str(row[idx["TopCode"]] or "").strip(), "" if cid.upper() in CID_SENTINELS else cid,
                     "" if ccn.upper() in CID_SENTINELS else ccn, ""])
        texts.append(desc if len(desc) <= DESC_MAX else desc[:DESC_MAX - 1] + "…")
    return list(colleges), rows, texts


def drop_false_rows(colleges, rows, texts, root, count):
    """The courses without the College of the Desert's that the export files under Citrus College too. The pipeline's own
    rule decides, so the list and every other page drop the same rows: only a number pinned in
    kb/reference/coci_false_college_rows.json, and the Desert row takes the title live COCI shows."""
    if ROOT not in sys.path:
        sys.path.append(ROOT)
    import excel_to_dashboard as daily   # here, not above: the pipeline imports credit_char from this file
    at = {c: {r[CTRL] for r in rows if r[COLLEGE] == i} for i, c in enumerate(colleges)
          if c in (daily.FALSE_CN_DROP_COLLEGE, daily.FALSE_CN_KEEP_COLLEGE)}
    both = (set.intersection(*at.values()) if len(at) == 2 else set()) - {""}
    entries, by_number = [], defaultdict(list)
    for i, r in enumerate(rows):
        if r[CTRL] in both:
            entries.append({"c": r[COLLEGE], "n": "%s %s" % (r[SUBJ], r[NUM]), "t": r[TITLE], "row": i})
            by_number[r[CTRL]].append(entries[-1])
    got = daily.drop_false_college_rows(by_number, {}, {}, colleges, daily.load_false_college_list(root))
    for e in entries:
        rows[e["row"]][TITLE] = e["t"]
    gone = {e["row"] for e in entries} - {e["row"] for v in by_number.values() for e in v}
    count["false rows"], count["titles from them"] = len(gone), len(got["retitled"])
    count["unlisted pairs"] = len(got["unlisted_pairs"])
    return [r for i, r in enumerate(rows) if i not in gone], [t for i, t in enumerate(texts) if i not in gone]


# ── The common course ─────────────────────────────────────────────────────────────────────────────────────────────────
def caught_up(ids):
    """{an id as its file holds it: today's id}. kb/alias_chain.py lagging() names the re-mints a file was built before."""
    now = {mid: mid for mid in ids}
    for hop in alias_chain.lagging(now):
        now = {mid: hop.get(at, at) for mid, at in now.items()}
    return now


class Stands:
    """The common course each local course stands on, as the site's pages show it.

    unified_courses_members.js answers for every course it lists: the daily build has applied each merge, each person's
    Move and each official number there. A course joins it by college and control number. Where one number covers several
    courses (San Jose City College files seven under CCC000591769), a course takes the common course that lists its own
    code, as the pipeline does. A course with no number joins by college and code alone; the number is never a key.

    A course that file does not list takes its minted M-ID, on the row that shows it today (_closest_mid.Folds).

    ERA. Every id here first passes caught_up(), which applies only the re-mints a file was built before: none on an
    ordinary night. The ids are today's already. Taken through the whole chain again, 38,461 of the list's
    71,541 would land on another course's id (measured January 1, 2027)."""

    def __init__(self, root):
        self.root, self.folds = root, None
        doc = read_js(os.path.join(root, MEMBERS)) or {}
        names = [course_list.college_name(c) for c in doc.get("colleges") or []]
        self.size, self.by_number, self.by_code = Counter(), defaultdict(list), defaultdict(list)
        listed = doc.get("members") or {}
        now = caught_up(listed)
        for was, members in listed.items():
            mid = now[was]
            self.size[mid] += len(members or [])
            for m in members or []:
                college, number, code = names[m["c"]], course_list.numbered(m.get("cn")), course_list.compact(m.get("n"))
                if number:
                    self.by_number[(college, number)].append((mid, code))
                else:
                    self.by_code[(college, code)].append((mid, code))
        self.minted = course_list.minted_ids(root)
        self.now = caught_up({mid for ids in self.minted for mid in ids.values()})

    def of(self, college, number, code, shared):
        """(the common course, "site", "minted" or "none"). The largest where it stands on several, then the first A to
        Z: the order the page bands by."""
        found = self.by_number.get((college, number)) if number else self.by_code.get((college, code))
        if found:
            own = [mid for mid, c in found if c == code] if shared else []
            return min(own or [mid for mid, _ in found], key=lambda m: (-self.size[m], m)), "site"
        mid = course_list.minted_of(self.minted, college, number, code)
        return (self.shown(self.now.get(mid, mid)), "minted") if mid else ("", "none")

    def shown(self, mid):
        """Where a minted id shows today: itself, or the common course it was merged into or stands under."""
        import _closest_mid as CM
        if self.folds is None:
            rows = []
            for rel, var in CM.FOLD_VARS.items():
                if os.path.exists(os.path.join(self.root, rel)):
                    rows += (CM.load_js(os.path.join(self.root, rel), var) or {}).get("rows") or []
            path, curation = os.path.join(self.root, CURATION), {}
            if os.path.exists(path):
                with open(path, encoding="utf-8") as f:
                    curation = json.load(f).get("curations") or {}
            self.folds = CM.Folds(self.size, rows, curation)
        return self.folds.land(mid)[0] or mid


# ── The three files ───────────────────────────────────────────────────────────────────────────────────────────────────
def file_texts(colleges, rows, texts, count):
    """{letter: {key: description}}. A number that singles out its text is the key. Where courses share a number and their
    texts differ, or a course has no number, each text stands under its own course's key and the number alone finds none."""
    said = defaultdict(set)
    for r, text in zip(rows, texts):
        said[r[CTRL]].add(text)
    out = {}
    for r, text in zip(rows, texts):
        own = not r[CTRL] or len(said[r[CTRL]]) > 1
        count["text under its own key" if text and own else "text under the number" if text else "no text"] += 1
        if text:
            key = course_list.own_key(colleges[r[COLLEGE]], r[CTRL], r[SUBJ] + r[NUM]) if own else r[CTRL]
            out.setdefault(shard_key(r[SUBJ]), {})[key] = text
    return out


def course_keys(colleges, rows):
    """Sidecar: the compact current-course-catalog key set for the CPL Pathways directory ✓ filter. The MAP platform
    retains historical/renumbered articulations (e.g. Santa Ana's retired `AT`-series alongside the current `AUTO`
    numbers) which inflate the per-baccalaureate course counts. This export ("Course List from MAP") is effectively the
    ACTIVE catalog (retired numbers are absent; only 0.04% of course codes carry a second control number), so a CER
    articulation whose (college, SUBJ, num) is absent here is treated as retired and dropped from the ✓ count.
    cpl_pathways.js consults this by college NAME → SUBJ+normalized-number; keys are grouped by the same college index as
    `colleges` above. Fail-open in the consumer: a college not present here is never filtered, so an active course can
    never be dropped."""
    keys = defaultdict(set)
    for r in rows:
        if r[SUBJ]:
            keys[r[COLLEGE]].add(r[SUBJ].upper() + " " + norm_num(r[NUM]))
    return {str(ci): sorted(v) for ci, v in sorted(keys.items())}


def build(root=ROOT):
    """(the list, the course keys, {letter: {key: description}}, the counts): what the files should hold today."""
    count = Counter()
    sheet = os.path.join(root, SHEET)
    colleges, rows, texts = read_courses(sheet, os.path.join(root, ADDITIONS), count)
    rows, texts = drop_false_rows(colleges, rows, texts, root, count)
    stands, named = Stands(root), Counter(r[CTRL] for r in rows)
    names = [course_list.college_name(c) for c in colleges]
    for r in rows:
        r[MID], how = stands.of(names[r[COLLEGE]], r[CTRL], course_list.compact(r[SUBJ] + r[NUM]), named[r[CTRL]] > 1)
        count["common course: " + how] += 1
    shards = file_texts(colleges, rows, texts, count)
    rows.sort(key=lambda r: (r[COLLEGE], r[SUBJ], r[NUM]))
    stamp = {"_built_at": date.today().isoformat(), "_built_by": "kb/_build_coci_lookup.py", "_source": SHEET}
    listed = dict(stamp, _as_of=course_list.export_date(sheet), colleges=colleges, rows=rows)
    keys = dict(stamp, _note="Current MAP/COCI course list — retired numbers absent. CPL Pathways ✓ retired-course filter. "
                             "Keys: SUBJ + number (numeric → 2-dp); grouped by college index.",
                colleges=colleges, keys=course_keys(colleges, rows))
    return listed, keys, shards, count


# ── What moved, and the guard ─────────────────────────────────────────────────────────────────────────────────────────
def differences(old, new):
    """{"came", "left", "changed", "columns", "lost": {college: [left, of]}} between two builds. A course is its college
    and its control number (its code, where it has none), so a recoded or a retitled course changed; it did not leave."""
    def courses(doc):
        names, out = [course_list.college_name(c) for c in doc.get("colleges") or []], defaultdict(list)
        for r in doc.get("rows") or []:
            number = course_list.numbered(r[CTRL])
            out[(names[r[COLLEGE]], number or course_list.compact(r[SUBJ] + r[NUM]))].append([names[r[COLLEGE]]] + r[1:])
        return out
    was, now = courses(old or {}), courses(new)
    d = {"came": 0, "left": 0, "changed": 0, "columns": Counter(), "lost": {}}
    had = Counter()
    for key in was.keys() | now.keys():
        a, b = was.get(key, []), now.get(key, [])
        had[key[0]] += len(a)
        if a == b:
            continue
        a, b = [x for x in a if x not in b], [x for x in b if x not in a]
        for x, y in zip(a, b):
            d["changed"] += 1
            d["columns"].update(COLUMNS[i] for i in range(1, len(COLUMNS)) if x[i] != y[i])
        d["came"] += max(0, len(b) - len(a))
        if len(a) > len(b):
            d["left"] += len(a) - len(b)
            d["lost"].setdefault(key[0], [0, 0])[0] += len(a) - len(b)
    for college, pair in d["lost"].items():
        pair[1] = had[college]
    return d


def refusals(d, had, was_export, export, courses, minted, had_texts, texts):
    """Why this build may not replace the list, one line each; empty where it may. Three sources can come back short: the
    export's courses, its descriptions, and the site's file of common courses. Without the last, each course would fall
    back on its minted M-ID and no course would leave, so those fallbacks are counted (41 of 142,084 in January 2027)."""
    out = []
    if minted > LOSS_OF_ALL * courses:
        out.append("%s of %s courses are missing from %s, more than %.1f%%"
                   % (format(minted, ","), format(courses, ","), MEMBERS, 100 * LOSS_OF_ALL))
    if not had or (export != was_export and export in LOSS_OK):
        return out
    if had_texts - texts > LOSS_OF_ALL * had_texts:
        out.append("%s of %s descriptions would leave at once, more than %.1f%%"
                   % (format(had_texts - texts, ","), format(had_texts, ","), 100 * LOSS_OF_ALL))
    if d["left"] > LOSS_OF_ALL * had:
        out.append("%s of %s courses would leave at once, more than %.1f%%" % (format(d["left"], ","), format(had, ","), 100 * LOSS_OF_ALL))
    out += ["%s would lose %s of its %s courses, more than %.0f%%" % (c, format(n, ","), format(of, ","), 100 * LOSS_OF_ONE)
            for c, (n, of) in sorted(d["lost"].items()) if n > LOSS_OF_ONE * of]
    return out


def write_js(path, line, value):
    """Write one file whole, in place of the old one."""
    part = "%s.%d.part" % (path, os.getpid())
    with open(part, "w", encoding="utf-8") as f:
        f.write(line)
        json.dump(value, f, ensure_ascii=False, separators=(",", ":"))
        f.write(";\n")
    os.replace(part, path)


def unstamped(doc):
    """A file's value without the day it was built, which alone is no change."""
    return {k: v for k, v in (doc or {}).items() if k != "_built_at"}


def write(root, listed, keys, shards, old, dry=False):
    """The names of the files that changed, each written unless `dry`."""
    changed = []
    for name in (TEXTS % c for c in sorted(shards)):
        if not os.path.exists(os.path.join(root, name)):
            print("::warning title=A new description file::%s is new. Name it in .github/pages_allowlist.txt and in stage() of "
                  "daily-dashboard.yml, or the site does not serve it." % name)

    def put(name, line, value):
        changed.append(name)
        if not dry:
            write_js(os.path.join(root, name), line, value)
    if unstamped(listed) != unstamped(old):
        put(LIST, "window.CPL_COCI_LOOKUP = ", listed)
    if unstamped(keys) != unstamped(read_js(os.path.join(root, KEYS))):
        put(KEYS, "window.CPL_COCI_COURSE_KEYS = ", keys)
    # A letter that lost its last description is written empty, so no old text stays behind.
    letters = {c for c in "0ABCDEFGHIJKLMNOPQRSTUVWXYZ" if os.path.exists(os.path.join(root, TEXTS % c))}
    for c in sorted(letters | set(shards)):
        if c not in letters or course_list.texts_in(os.path.join(root, TEXTS % c)) != shards.get(c, {}):
            put(TEXTS % c, "window.CPL_COCI_DESC = window.CPL_COCI_DESC || {};\nwindow.CPL_COCI_DESC[%s] = " % json.dumps(c), shards.get(c, {}))
    return changed


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("--root", default=ROOT, help=argparse.SUPPRESS)   # a test's fixture tree
    ap.add_argument("--dry-run", action="store_true", help="say what would change and write nothing")
    a = ap.parse_args(argv)
    listed, keys, shards, count = build(a.root)
    old = read_js(os.path.join(a.root, LIST))
    d, n = differences(old, listed), lambda x: format(x, ",")
    print("College Courses list: %s courses at %d colleges, from COCI's export of %s and %s courses it lacks that programs name"
          % (n(len(listed["rows"])), len(listed["colleges"]), listed["_as_of"] or "no stated day", n(count["added"])))
    print("  came %s, left %s, changed %s%s" % (n(d["came"]), n(d["left"]), n(d["changed"]), "".join(
        "%s%s %s" % (" (" if i == 0 else ", ", k, n(v)) for i, (k, v) in enumerate(d["columns"].most_common())) + (")" if d["columns"] else "")))
    for college, (left, of) in sorted(d["lost"].items()):
        print("  %s loses %s of its %s courses (%.1f%%)" % (college, n(left), n(of), 100 * left / of))
    print("  common course: %s as the site shows it, %s by the minted M-ID, %s none"
          % tuple(n(count["common course: " + k]) for k in ("site", "minted", "none")))
    print("  descriptions: %s under the control number, %s under the course's own key, %s courses with none"
          % tuple(n(count[k]) for k in ("text under the number", "text under its own key", "no text")))
    print("  left out of the list: %s College of the Desert courses filed under Citrus College (%s titles taken from them), %s folded twins"
          % tuple(n(count[k]) for k in ("false rows", "titles from them", "twins")))
    if count["unlisted pairs"]:
        print("  %s more numbers are filed under both colleges and not pinned, so both rows stay" % n(count["unlisted pairs"]))
    why = refusals(d, len((old or {}).get("rows") or []), (old or {}).get("_as_of"), listed["_as_of"], len(listed["rows"]),
                   count["common course: minted"], len(course_list.texts(a.root)), sum(map(len, shards.values())))
    if why:
        if not a.dry_run:
            courses_list_night.missed(a.root, "refused", why)
        print("REFUSED, nothing written: " + "; ".join(why) + ". Where the loss is meant, name the export in LOSS_OK "
              "(kb/_build_coci_lookup.py).", file=sys.stderr)
        return courses_list_night.GUARD
    changed = write(a.root, listed, keys, shards, old, a.dry_run)
    if not a.dry_run:
        courses_list_night.written(a.root)
    print("  %s %s" % ("would write" if a.dry_run else "wrote", ", ".join(changed)) if changed
          else "  nothing changed: every file is as it was")
    return 0


if __name__ == "__main__":
    sys.exit(main())
