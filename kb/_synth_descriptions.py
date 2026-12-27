#!/usr/bin/env python3
"""A common course's description, generated from what most of its colleges teach (Sam, 2026-09-10 and 2026-12-26).

WHY. A common course shows one college's own catalog text today. Sam ruled on September 10, 2026 that the description
is generated from what most colleges agree on, with a note of the few items some colleges also include, always labeled
as generated, never one college's words. An official C-ID or common course number keeps its official text.

THE STEPS
  pack    gathers each course's source texts: one college, one text, up to MOST_SOURCES of them, Active courses first.
          The writer's file carries the texts by number, with no college's name and no official text. The key file,
          kept apart from the writer, holds the colleges, the official text and the text shown today.
  check   reads what the writer returned and holds it to the sources by machine: a topic counts only where its own words
          stand in the source it cites; the main sentences carry only topics half the sources share; the rest go in the
          closing sentence; every other content word must stand in at least two sources; no college, brand, unit or hour.
          Where a source says a topic in other words, a second reader settles it, and --verdicts brings those answers in.
The writer returns, for each course: {"id", "topics": [{"topic", "in": [source numbers]}], "description", "some_also"}.

A test on courses that have an official text can be judged against it, which is the only use of that text here.

  python3 kb/_synth_descriptions.py pack --out DIR [--pick 20 | --ids "ACCT 110,ITIS 150"]
  python3 kb/_synth_descriptions.py check --out DIR --written FILE.json [--verdicts FILE.json]
"""
import argparse
import collections
import json
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)
import _card_descriptions as cards  # noqa: E402

CID = os.path.join(HERE, "reference", "cid_descriptors.json")
MOST_SOURCES, FEWEST_SOURCES, SHORTEST = 12, 5, 80
WORDS = (35, 130)
# What a catalog text carries that is not the course: its number, units, hours, limits, transfer and fee lines.
NOT_COURSE = re.compile(r"(?i)\b(prerequisites?|corequisites?|advisor(?:y|ies)|recommended preparation|units?|hours?|transfers?|transferable|c-?id|csu|uc|"
                        r"repeat(?:able|ed)?|fees?|letter grade|pass/no pass|formerly|same as|not open to|enrollment|limitation)\b")
BRAND = re.compile(r"\b[A-Z][a-z]+[A-Z]\w*\b|®|™")
STOP = set("""a an and are as at be been being by can each for from has have how in include including includes into is it its of on or other others such
that the their them these this those through to toward under upon use used uses using via was well when where which while who will with within without
course courses student students class introduction introductory study studies survey emphasis emphasize emphasizes topic topics cover covers covered
some also college colleges learn learns learning develop develops development explore explores examine examines provide provides overview basic
fundamental fundamentals concept concepts principle principles general various focus focuses both between about more most over across not only any all
along among together they studied studying developed developing explored exploring examined examining introduces introduced introducing making""".split())


def stem(w):
    w = w.lower()
    for end in ("ization", "izations", "ations", "ation", "ments", "ment", "ities", "ity", "ings", "ing", "ies", "ical", "ically", "ally", "ives", "ive", "ers", "er", "ors", "or",
                "ed", "es", "ly", "al", "ic", "s", "e", "y"):
        if w.endswith(end) and len(w) - len(end) >= 4:
            return w[:-len(end)]
    if len(w) == 4 and w[-1] == "s" and w[-2] not in "sui":   # "maps" is "map"; "class", "focus" and "axis" keep their s
        return w[:-1]
    return w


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


def gather():
    official = {d["descriptor"]: d for d in json.load(open(CID, encoding="utf-8"))["descriptors"] if len(d.get("description") or "") > 120}
    mjs, coci, active, local = cards.members_js(), cards.coci_descriptions(), cards.active_controls(), cards.local_rows()
    return official, {i: sources(m, coci, active, local) for i, m in mjs.items() if i in official}


def choose(texts, n):
    """n courses, one a subject prefix, evenly over the alphabet: in each, the course with the middle count of texts."""
    by = collections.defaultdict(list)
    for i, rows in texts.items():
        if len(rows) >= FEWEST_SOURCES:
            by[i.split()[0]].append(i)
    mid = [sorted(ids, key=lambda i: (len(texts[i]), i))[len(ids) // 2] for _, ids in sorted(by.items())]
    return spread(mid, n)


# ── The lean way (S880): code counts what the texts share, so the writer is handed the counts and writes only the sentences. ──
PART = re.compile(r"[,.;:()/]|\s(?:and|or|including|such as|as well as)\s", re.I)
# Words that carry the sentence and name no topic, so no count is asked of them.
FRAME = {stem(w) for w in """apply applies applied application applications practice practices practical skill skills knowledge work works working prepare prepares preparing preparation
gain gains build builds building area areas field fields key main real situation situations setting settings way ways method methods technique techniques process processes create creates
creating perform performs performing career careers understand understanding identify describe discuss related current common needed necessary professional ability activities
covering considers surveys survey surveying throughout many every relation linked""".split()}


SHARE = 2   # one text in SHARE names a topic of the main sentences: 2 is half of them, 3 is a third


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


def page(courses, most=5, share=None):
    """The writer's one page: for each course its title, the counted topics and its few most typical texts. No college is named."""
    lines = []
    for i, title, texts in courses:
        both, some = shared(texts, share)
        words = {w for _, t in both for w in content(t)}
        typical = sorted(texts, key=lambda t: (-len(words & content(t)), len(t)))[:most]
        lines += ["## %s | %s | %d texts" % (i, title, len(texts)), "SHARED: " + "; ".join("%s %d" % (w, c) for c, w in both),
                  "SOME: " + "; ".join("%s %d" % (w, c) for c, w in some)] + ["- " + " ".join(t.split()[:90]) for t in typical] + [""]
    return "\n".join(lines)


def judge_lean(one, texts, share=None):
    """What a lean draft breaks. Every word of its main sentences that names something must stand in half the texts (two at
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


def pack(out, ids=None, n=20):
    official, texts = gather()
    ids = ids or choose(texts, n)
    os.makedirs(out, exist_ok=True)
    titles = cards._loadjs(os.path.join(ROOT, "unified_courses_members.js")).get("titles") or {}
    todo, key = [], {}
    for i in ids:
        rows = spread(texts.get(i) or [], MOST_SOURCES)
        todo.append({"id": i, "sources": {str(k + 1): t for k, (_, _, t) in enumerate(rows)}})
        key[i] = {"title": official[i]["title"], "official": official[i]["description"], "colleges": {str(k + 1): [c, cn] for k, (c, cn, _) in enumerate(rows)},
                  "texts_in_all": len(texts.get(i) or []), "listed_title": titles.get(i)}
    for name, obj in (("sources.json", todo), ("key.json", key)):
        with open(os.path.join(out, name), "w", encoding="utf-8") as f:
            json.dump(obj, f, indent=1, ensure_ascii=False)
            f.write("\n")
    print("packed %d courses, %d texts, %d words; %d courses with a C-ID text have %d or more colleges' texts"
          % (len(todo), sum(len(t["sources"]) for t in todo), sum(len(s.split()) for t in todo for s in t["sources"].values()),
             sum(len(r) >= FEWEST_SOURCES for r in texts.values()), FEWEST_SOURCES))
    return todo, key


def judge(one, src, read=None):
    """What a written description breaks, each in a few words; an empty list passes. `read` is the second reader's word,
    {(topic, source): True or False}, on the citations a source's own words do not settle."""
    out, n, read = [], len(src), read or {}
    have = {k: content(t) for k, t in src.items()}
    main, also = one.get("description") or "", one.get("some_also") or ""
    count = collections.Counter(w for ws in have.values() for w in ws)
    topics, said, shared = one.get("topics") or [], content(main), set()
    for t in topics:
        want, real = content(t["topic"]), []
        for k in map(str, t.get("in") or []):
            if k in have and read.get((t["topic"], k), bool(want) and len(want & have[k]) * 2 >= len(want)):
                real.append(k)
        t["found"] = real
        if len(real) < len(t.get("in") or []):
            out.append("topic %r cites %d sources, its words stand in %d" % (t["topic"], len(t.get("in") or []), len(real)))
        if len(real) * 2 >= n:
            shared |= want
    for t in topics:   # "charts, and pivot tables" does not say "pivot charts": both words are there for topics most colleges share
        want, real = content(t["topic"]), t["found"]
        if len(real) * 2 < n and want and (in_order(t["topic"]) in in_order(main) or want <= said and want - shared):
            out.append("topic %r is in the main sentences with %d of %d sources" % (t["topic"], len(real), n))
    lone = sorted(w for w in content(main) if count[w] < 2)
    if lone:
        out.append("words that fewer than two sources use: " + ", ".join(lone))
    lone = sorted(w for w in content(also) if not count[w])
    if lone:
        out.append("closing sentence, words no source uses: " + ", ".join(lone))
    if not WORDS[0] <= len(main.split()) <= WORDS[1]:
        out.append("%d words, outside %d to %d" % (len(main.split()), *WORDS))
    for bad, say in ((NOT_COURSE, "a unit, hour, limit or transfer word"), (BRAND, "a brand name")):
        m = bad.search(main + " " + also)
        if m:
            out.append("%s: %s" % (say, m.group(0)))
    if also and not also.startswith("Some colleges also include"):
        out.append("the closing sentence opens another way")
    for k, t in src.items():   # eight words in a row are one college's own words
        ws, own = re.findall(r"\w+", main.lower()), " ".join(re.findall(r"\w+", t.lower()))
        run = next((" ".join(ws[j:j + 8]) for j in range(len(ws) - 7) if " ".join(ws[j:j + 8]) in own), None)
        if run:
            out.append("eight words in a row from source %s: %s" % (k, run))
            break
    return out


def check(out, written, verdicts=None):
    src = {t["id"]: t["sources"] for t in json.load(open(os.path.join(out, "sources.json"), encoding="utf-8"))}
    rows = json.load(open(written, encoding="utf-8"))
    read = collections.defaultdict(dict)
    for v in json.load(open(verdicts, encoding="utf-8")) if verdicts else []:
        read[v["id"]][(v["topic"], str(v["source"]))] = v["verdict"] == "yes"
    bad = {r["id"]: judge(r, src[r["id"]], read[r["id"]]) for r in rows}
    for i, why in bad.items():
        print("%-10s %s" % (i, "passes" if not why else "; ".join(why)))
    print("%d of %d pass" % (sum(not w for w in bad.values()), len(src)))
    return bad


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument("step", choices=("pack", "check"))
    ap.add_argument("--out", required=True)
    ap.add_argument("--pick", type=int, default=20)
    ap.add_argument("--ids")
    ap.add_argument("--written")
    ap.add_argument("--verdicts")
    a = ap.parse_args(argv)
    if a.step == "pack":
        pack(a.out, [x.strip() for x in a.ids.split(",")] if a.ids else None, a.pick)
        return 0
    return 1 if any(check(a.out, a.written, a.verdicts).values()) else 0


if __name__ == "__main__":
    sys.exit(main())
