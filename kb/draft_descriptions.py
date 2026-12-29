#!/usr/bin/env python3
"""Drafted descriptions for the M-IDs whose courses have catalog texts from five or more colleges.

Sam, 2026-12-27, on the course descriptions: "any time there is a CID or CCN, we just go with the official text. We only need to draft
descriptions for MIDs and standalones." Then, on eleven drafts beside the text shown that day: "Write the 2,514 drafts".

A draft says what the colleges' own catalog texts share. It is always labeled a draft with the number of texts behind it, and it never quotes one
college (the ruling of 2026-09-10), so the faculty can revise it together. A topic stands in the main sentences when a third of the texts name it
(half covered less of the official wording on the 20 test courses that have one: 51% against 69%); the closing sentence says what a few add.

  python3 kb/draft_descriptions.py pages DIR      the writer's pages, 25 courses each, every page opening with the brief
  python3 kb/draft_descriptions.py check DIR N    what the drafts of page N break, for the writer to mend (out_N.json, then fix_N_1 and _2)
  python3 kb/draft_descriptions.py store DIR      kb/drafted_descriptions.json: every draft that breaks nothing; the rest held, by reason
  python3 kb/draft_descriptions.py verify         the store against its own rules, no source text read

After courses move or cards merge, and the next daily build has run (S880, 2026-12-29):
  python3 kb/draft_descriptions.py stale            the drafts today's courses no longer bear out, and the cards that have none yet
  python3 kb/draft_descriptions.py pages DIR stale  the writer's pages for those alone; `check` them the same way
  python3 kb/draft_descriptions.py store DIR stale  the new drafts laid over the store, less the cards that are gone or have too few texts

kb/official_descriptions.py shows a draft after the official text and after a description a person saved, before the college text shown until now.
"""
import collections
import json
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)
import _card_descriptions as cards  # noqa: E402
import alias_chain  # noqa: E402
import official_descriptions as official  # noqa: E402

STORE = os.path.join(HERE, "drafted_descriptions.json")
SHARE = 3        # one text in SHARE names a topic of the main sentences
A_PAGE = 25      # courses on a writer's page: it fits one read
FIXES = (1, 2)   # a writer mends its page twice at most

BRIEF = """You write short, plain descriptions of community college courses. Each course on the pages is taught by several colleges.

For each course the page gives:
- SHARED: topics that at least a third of the colleges' texts name, each with the number of texts that name it.
- SOME: topics that only a few name.
- Up to four of the colleges' texts, to show how the topics fit together.

Write two things for each course.

1. "description": two or three sentences, 35 to 80 words.
   - Say what students study, from the foundations to the uses. Open with a verb or a noun phrase, such as "Covers", "Examines" or "Principles of". Never open with "This course", How, What or Where.
   - Use only the SHARED topics, in the colleges' own terms. Put overlapping ones together (analysis, cost analysis: say cost analysis once). Leave out a SHARED word that is only a general word, such as business or operations, when it says nothing by itself.
   - Every word that names a topic must be on the SHARED line. A topic from SOME, or from one text, never goes here.
   - Use every SHARED topic that names something a student studies, the most named first. Aim for 40 words or more when the topics allow it. A course with few SHARED topics gets a short description. Never pad it.
   - The small words between topics stay plain (covers, includes, with, and, used in). Never add a verb or a noun of your own that makes a claim, such as role, choices or approach.
   - When the title and the topics disagree, follow the topics.
2. "some_also": one sentence that opens "Some colleges also include" and names up to seven real topics from SOME. Leave it an empty string when SOME holds only general words.

Two slips to avoid from the first draft on:
- No sentence lists more than eight items. When SHARED is long, keep the twelve most named and put them in two or three sentences, like with like.
- Words such as role, issues, perspectives, views, forces, concerns, change, awareness, comparison, society, world, period and projects are topics too. Use one only when it stands on the SHARED line. The closing sentence takes its topics from SOME word for word.

Read each sentence back before you keep it. Every item must be something a student studies or does: "patient care" is, "clients", "lecture", "subjects", "groups" and "the auditor" alone are not, so join them to what they belong to in the texts (counseling clients, auditing) or leave them out. Say an idea once. The main sentences read as one plain catalog description, not as a list of index terms.

Never write a college's name, a brand or product name (even one on the SHARED line: say spreadsheet software), a course number, units, hours, a prerequisite, or who may enroll. Never copy eight words in a row from a text. American spelling.

Write one JSON array, in page order, with one object a course: {"id": "...", "description": "...", "some_also": "..."}. The id is the first item of the course's heading line."""

MOST_SOURCES, FEWEST_SOURCES, SHORTEST = 12, 5, 80
NOT_COURSE = re.compile(r"(?i)\b(prerequisites?|corequisites?|advisor(?:y|ies)|recommended preparation|units?|hours?|transfers?|transferable|c-?id|csu|uc|"
                        r"repeat(?:able|ed)?|fees?|letter grade|pass/no pass|formerly|same as|not open to|enrollment|limitation)\b")
STOP = set("""a an and are as at be been being by can each for from has have how in include including includes into is it its of on or other others such
that the their them these this those through to toward under upon use used uses using via was well when where which while who will with within without
course courses student students class introduction introductory study studies survey emphasis emphasize emphasizes topic topics cover covers covered
some also college colleges learn learns learning develop develops development explore explores examine examines provide provides overview basic
fundamental fundamentals concept concepts principle principles general various focus focuses both between about more most over across not only any all
along among together they studied studying developed developing explored exploring examined examining introduces introduced introducing making""".split())
BRAND = re.compile(r"\b[A-Z][a-z]+[A-Z]\w*\b|®|™")
PART = re.compile(r"[,.;:()/]|\s(?:and|or|including|such as|as well as)\s", re.I)


def stem(w):
    w = w.lower()
    for end in ("ization", "izations", "ations", "ation", "ments", "ment", "ities", "ity", "ings", "ing", "ies", "ical", "ically", "ally", "ives", "ive", "ers", "er", "ors", "or",
                "ed", "es", "ly", "al", "ic", "s", "e", "y"):
        if w.endswith(end) and len(w) - len(end) >= 4:
            return w[:-len(end)]
    if len(w) == 4 and w[-1] == "s" and w[-2] not in "sui":   # "maps" is "map"; "class", "focus" and "axis" keep their s
        return w[:-1]
    return w


# Words that carry the sentence and name no topic, so no count is asked of them.
FRAME = {stem(w) for w in """apply applies applied application applications practice practices practical skill skills knowledge work works working prepare prepares preparing preparation
gain gains build builds building area areas field fields key main real situation situations setting settings way ways method methods technique techniques process processes create creates
creating perform performs performing career careers understand understanding identify describe discuss related current common needed necessary professional ability activities
covering considers surveys survey surveying throughout many every relation linked
aspects elements examples involving around applying special times""".split()}


def tokens(text):
    """Every word of a text, a possessive cut and a hyphened word whole."""
    return re.findall(r"[A-Za-z][A-Za-z'-]+", re.sub(r"['’]s\b", "", text or ""))


def content(text):
    """The content words of a text, by stem. A hyphened word counts whole, joined and by its parts, so "non-fiction" in one
    text and "nonfiction" in the next are one word."""
    out = set()
    for w in tokens(text):
        out.update(stem(x) for x in [w, w.replace("-", "")] + w.split("-") if x.lower() not in STOP and len(x) > 2)
    return out


def in_order(text):
    """Every word of a text by stem, in order, so a topic's own phrase can be found in it."""
    return " %s " % " ".join(stem(w) for w in re.findall(r"[A-Za-z]+", text or ""))


def course_sentences(text):
    """A catalog text without the sentences that speak of units, hours, limits or transfer."""
    keep = [s for s in re.split(r"(?<=[.;!?])\s+", cards.clean(text)) if s and not NOT_COURSE.search(s)]
    keep = [re.sub(r"^[A-Z]{2,8} ?\d+[A-Z]{0,2}(?: is)?[,:]? +(?=\S)", "", s) for s in keep]   # "BUS 001B is the study of" opens at "the study of"
    return " ".join(keep)


def sources(members, coci, active, local):
    """[(college, control number, text)]: one text a college, an Active course before any other, then the fullest."""
    best = {}
    for college, cn in members:
        row = local.get((college, cn)) or {}
        text = course_sentences(coci.get(cn) or (row.get("description") if row.get("public", True) else "") or "")
        if len(text) >= SHORTEST:
            key = (cn in active, len(text))
            if college.strip() not in best or key > best[college.strip()][0]:
                best[college.strip()] = (key, cn, text)
    seen, out = set(), []
    for college, (key, cn, text) in sorted(best.items(), key=lambda x: (not x[1][0][0], x[0])):
        same = " ".join(sorted(content(text)))
        if same not in seen:   # two colleges with one text say it once
            seen.add(same)
            out.append((college, cn, text))
    return out


def spread(rows, n):
    """n of the rows, evenly spaced, so no end of the alphabet speaks for the rest."""
    return rows if len(rows) <= n else [rows[int(i * len(rows) / n)] for i in range(n)]


def need(n, share=None):
    """Of n texts, how many a topic of the main sentences needs: one in SHARE of them, and never fewer than two."""
    return max(2, -(-n // (share or SHARE)))


def phrases(texts):
    """{(stems): (how many texts say it, the way they most often write it)} for every phrase of one to four content words."""
    seen, say = collections.defaultdict(set), collections.defaultdict(collections.Counter)
    for k, t in enumerate(texts):
        for part in PART.split(t):
            ws = [(stem(w), w.lower()) for w in re.findall(r"[A-Za-z][A-Za-z'-]+", part)]
            for i, (_, first) in enumerate(ws):
                for j in range(i, min(i + 6, len(ws))):
                    key = tuple(s for s, w in ws[i:j + 1] if w not in STOP and len(w) > 2)
                    if first in STOP or ws[j][1] in STOP or not key or len(key) > 4:
                        continue
                    seen[key].add(k)
                    say[key][" ".join(w for _, w in ws[i:j + 1])] += 1
    return {k: (len(v), say[k].most_common(1)[0][0]) for k, v in seen.items()}


def shared(texts, share=None):
    """(topics most texts share, topics some texts add), each [(how many, words)], the fullest phrase standing for its parts."""
    got, floor, out = phrases(texts), need(len(texts), share), ([], [])
    for side, keep in ((0, lambda c: c >= floor), (1, lambda c: 2 <= c < floor)):
        held = []
        for key, (c, words) in sorted(got.items(), key=lambda x: (-len(x[0]), -x[1][0], x[1][1])):
            if keep(c) and not set(key) <= FRAME and not any(set(key) <= set(h) and c <= n + 1 for h, n in held):
                held.append((key, c))
                out[side].append((c, words))
    return sorted(out[0], key=lambda x: (-x[0], x[1])), sorted(out[1], key=lambda x: (-x[0], x[1]))[:10]


def page(courses, most=4, share=None):
    """The writer's one page: for each course its title, the counted topics and its few most typical texts. No college is named."""
    lines = []
    for i, title, texts in courses:
        both, some = shared(texts, share)
        words = {w for _, t in both for w in content(t)}
        typical = sorted(texts, key=lambda t: (-len(words & content(t)), len(t)))[:most]
        lines += ["## %s | %s | %d texts" % (i, title, len(texts)), "SHARED: " + "; ".join("%s %d" % (w, c) for c, w in both),
                  "SOME: " + "; ".join("%s %d" % (w, c) for c, w in some)] + ["- " + " ".join(t.split()[:75]) for t in typical] + [""]
    return "\n".join(lines)


def judge(one, texts, share=None):
    """What a draft breaks. Every word of its main sentences that names something must stand in a third of the texts (two at
    the least), so no second reader is asked; the closing sentence needs two texts."""
    out, have = [], [content(t) for t in texts]
    count = collections.Counter(w for ws in have for w in ws)
    main, also = one.get("description") or "", one.get("some_also") or ""
    for where, text, floor in (("main", main, need(len(texts), share)), ("closing", also, 2)):
        few = lambda w: w.lower() not in STOP and len(w) > 2 and stem(w) not in FRAME and count[stem(w)] < floor
        thin = sorted({"%s %d" % (w.lower(), count[stem(w)]) for w in tokens(text)
                       if few(w) and few(w.replace("-", "")) and any(few(x) for x in w.split("-"))})
        if thin:
            out.append("%s sentence, words in fewer than %d of %d texts: %s" % (where, floor, len(texts), ", ".join(thin)))
    if not 14 <= len(main.split()) <= 110:   # few shared topics make a short description, never a padded one
        out.append("%d words, outside 14 to 110" % len(main.split()))
    for bad, say in ((NOT_COURSE, "a unit, hour, limit or transfer word"), (BRAND, "a brand name")):
        m = next((m for m in bad.finditer(main + " " + also) if m.group(0) != "HiSET"), None)   # an exam, not a product
        if m:
            out.append("%s: %s" % (say, m.group(0)))
    if also and not also.startswith("Some colleges also include"):
        out.append("the closing sentence opens another way")
    # Eight words in a row that a third of the texts share is the colleges' common wording; fewer, and it is a copy.
    ws, own = re.findall(r"\w+", main.lower()), [" ".join(re.findall(r"\w+", t.lower())) for t in texts]
    for j in range(len(ws) - 7):
        run = " ".join(ws[j:j + 8])
        if 0 < sum(run in t for t in own) < need(len(texts), share):
            out.append("eight words in a row that only %d of %d texts use: %s" % (sum(run in t for t in own), len(texts), run))
            break
    return out

def courses():
    """[(M-ID, title, [text], [control number])] for every M-ID with texts from FEWEST_SOURCES colleges and no official number."""
    table, members = official.load(), cards.members_js()
    coci, active, local = cards.coci_descriptions(), cards.active_controls(), cards.local_rows()
    with open(os.path.join(ROOT, "unified_courses_data.js"), encoding="utf-8") as f:
        text = f.read()
    read, rows = json.JSONDecoder(), {}
    for m in re.finditer(r'\{"kind": "[^"]*", "id": "([^"]+)"', text):
        rows[m.group(1)] = read.raw_decode(text, m.start())[0]
    out = []
    for i, own in sorted(members.items()):
        row = rows.get(i) or {}
        if official.official(i, table) or row.get("id_system") != "M-ID" or not row.get("title"):
            continue
        said = sources(own, coci, active, local)
        if len(said) >= FEWEST_SOURCES:
            said = spread(said, MOST_SOURCES)
            out.append((i, row["title"], [t for _, _, t in said], [cn for _, cn, _ in said]))
    return out


def stale(all_=None, members=None, doc=None):
    """The store beside today's cards: {"gone": the card is no more, "few": it has texts from fewer than FEWEST_SOURCES colleges now, "again": a word of
    the draft no longer stands in enough of its texts, or a third of its courses have left, "new": no draft yet}, each an {id: reason}."""
    if doc is None:
        with open(STORE, encoding="utf-8") as f:
            doc = json.load(f)
    all_, members = courses() if all_ is None else all_, cards.members_js() if members is None else members
    now, out = {c[0]: c for c in all_}, {"gone": {}, "few": {}, "again": {}, "new": {}}
    for i, one in doc["drafts"].items():
        if i not in members:
            out["gone"][i] = "no such card"
        elif i not in now:
            out["few"][i] = "texts from fewer than %d colleges" % FEWEST_SOURCES
        else:
            _, title, texts, _ = now[i]
            broken = judge({"description": one["d"], "some_also": one["also"]}, texts, share=SHARE)
            left = sum(n not in {cn for _, cn in members[i]} for n in one["from"])
            if broken or against(title, one["d"]) or not official.stands(one["from"], {cn for _, cn in members[i]}):
                out["again"][i] = "%d of %d courses left; %s" % (left, len(one["from"]), (broken or ["its title says the opposite"])[0][:150])
    out["new"] = {i: title for i, title, _, _ in all_ if i not in doc["drafts"] and i not in doc["held"]}
    return out


def write_pages(folder, only=None):
    os.makedirs(folder, exist_ok=True)
    all_ = courses()
    if only is not None:
        old = only(all_)
        all_ = [c for c in all_ if c[0] in old["again"] or c[0] in old["new"]]
        with open(os.path.join(folder, "stale.json"), "w", encoding="utf-8") as f:
            json.dump(old, f, ensure_ascii=False, indent=1)
    with open(os.path.join(folder, "courses.json"), "w", encoding="utf-8") as f:
        json.dump(all_, f, ensure_ascii=False)
    for n in range(0, len(all_), A_PAGE):
        with open(os.path.join(folder, "page_%03d.txt" % (n // A_PAGE + 1)), "w", encoding="utf-8") as f:
            f.write(BRIEF + "\n\n=== THE COURSES ===\n\n" + page([c[:3] for c in all_[n:n + A_PAGE]], share=SHARE))
    print("%d M-IDs on %d pages" % (len(all_), -(-len(all_) // A_PAGE)))


def written(folder, n):
    """{id: draft} for page n, a mended draft laid over the first."""
    out = {}
    for name in ["out_%03d.json" % n] + ["fix_%03d_%d.json" % (n, k) for k in FIXES]:
        path = os.path.join(folder, name)
        if os.path.exists(path):
            with open(path, encoding="utf-8") as f:
                out.update({d["id"]: d for d in json.load(f)})
    return out


BEGINNERS = {"introduction", "introductory", "beginning", "elementary", "fundamentals", "basics"}
OPPOSITE = [("eastern", "western"), ("advanced", "introductory"), ("advanced", "beginning"), ("men", "women"), ("analog", "digital")]


def against(title, draft):
    """The word of the title a draft says the opposite of. PHIL M1056 is titled Great Religions of the Eastern World and its courses teach Western
    religions: a grouping or a title to settle, so its draft waits. A draft that opens Intermediate or Advanced under a title for beginners waits
    the same way (FTVE M1060, Introduction to Digital Filmmaking and Video Production, taught at the intermediate level)."""
    t, d = (set(re.findall(r"[a-z]+", x.lower())) for x in (title, draft))
    if t & BEGINNERS and not t & {"intermediate", "advanced"} and re.match(r"(Intermediate|Advanced)\b", draft):
        return sorted(t & BEGINNERS)[0]
    return next((a for x, y in OPPOSITE for a, b in ((x, y), (y, x)) if a in t and b in d and a not in d and b not in t), None)


def store(folder, over=False):
    with open(os.path.join(folder, "courses.json"), encoding="utf-8") as f:
        all_ = json.load(f)
    drafts, held = {}, {}
    if over:   # a stale run: every other draft stays as it was written
        with open(STORE, encoding="utf-8") as f:
            was = json.load(f)
        with open(os.path.join(folder, "stale.json"), encoding="utf-8") as f:
            old = json.load(f)
        again = {c[0] for c in all_} | set(old["gone"]) | set(old["few"])
        drafts, held = ({i: x for i, x in was[k].items() if i not in again} for k in ("drafts", "held"))
    for n in range(0, len(all_), A_PAGE):
        got = written(folder, n // A_PAGE + 1)
        for i, title, texts, numbers in all_[n:n + A_PAGE]:
            one = got.get(i)
            broken = ["not written"] if not one else judge(one, texts, share=SHARE)
            if one and not broken and against(title, one["description"]):
                broken = ["the title says %s and the courses teach the opposite" % against(title, one["description"])]
            if broken:
                held[i] = broken
            else:
                drafts[i] = {"d": " ".join(one["description"].split()), "also": " ".join((one.get("some_also") or "").split()), "from": numbers}
    doc = {"_what": "Drafted descriptions of M-IDs, written from the catalog texts of five or more colleges (kb/draft_descriptions.py). "
                    "d: the main sentences. also: what a few colleges add. from: the control numbers of the texts used.",
           "ids_through": list(alias_chain.ALIAS_MAPS)[-1], "drafts": dict(sorted(drafts.items())), "held": dict(sorted(held.items()))}
    with open(STORE, "w", encoding="utf-8") as f:
        f.write(json.dumps(doc, ensure_ascii=False, indent=0) + "\n")
    why = collections.Counter(re.sub(r"\d+|:.*", "", b[0]).strip() for b in held.values())
    print("%d drafts kept, %d held: %s" % (len(drafts), len(held), dict(why)))
    return 0


def verify(doc=None, table=None):
    """What the store itself breaks, read without a source text: (number of drafts, [problem])."""
    if doc is None:
        with open(STORE, encoding="utf-8") as f:
            doc = json.load(f)
    table, bad = official.load() if table is None else table, []
    for i, one in doc["drafts"].items():
        text = one["d"]
        if official.official(i, table):
            bad.append("%s has an official text and takes no draft" % i)
        if len(one["from"]) < FEWEST_SOURCES:
            bad.append("%s stands on %d texts" % (i, len(one["from"])))
        if not 14 <= len(text.split()) <= 110 or re.match(r"(?i)(this course|how|what|where|when|why|who|which)\b", text):
            bad.append("%s opens or measures wrong: %s" % (i, text[:60]))
        if one["also"] and not one["also"].startswith("Some colleges also include"):
            bad.append("%s closes another way: %s" % (i, one["also"][:60]))
        if re.search(r"_x[0-9A-Fa-f]{4}_|<[a-z/]|&[a-z]+;", text + one["also"]):
            bad.append("%s carries a raw code" % i)
    return len(doc["drafts"]), bad


def main(argv):
    if len(argv) >= 2 and argv[0] == "pages":
        return write_pages(argv[1], only=stale if argv[2:3] == ["stale"] else None)
    if argv[:1] == ["stale"]:
        for name, rows in stale().items():
            print("%s: %d" % (name, len(rows)), *("%s | %s" % x for x in rows.items()), sep="\n  ")
        return 0
    if len(argv) >= 3 and argv[0] == "check":
        n, folder = int(argv[2]), argv[1]
        with open(os.path.join(folder, "courses.json"), encoding="utf-8") as f:
            want = json.load(f)[(n - 1) * A_PAGE:n * A_PAGE]
        got, bad = written(folder, n), 0
        for i, title, texts, _ in want:
            broken = ["not written"] if i not in got else judge(got[i], texts, share=SHARE)
            if broken:
                bad += 1
                print(i, "|", "; ".join(broken)[:330])
        print("page %d: %d of %d to mend" % (n, bad, len(want)))
        return 0
    if len(argv) >= 2 and argv[0] == "store":
        return store(argv[1], over=argv[2:3] == ["stale"])
    if argv[:1] == ["verify"]:
        n, bad = verify()
        print("%d drafts, %d problems" % (n, len(bad)), *bad[:20], sep="\n  ")
        return 1 if bad else 0
    print(__doc__)
    return 2


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
