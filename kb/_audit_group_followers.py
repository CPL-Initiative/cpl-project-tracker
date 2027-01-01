#!/usr/bin/env python3
"""List the groups of same-titled courses that sit under a C-ID they do not match (Sky 877, 2026-12-25).

WHY. When one college enters a C-ID for a course, kb/promotions.json carries every course of the same title there (Sam's
single-college rule, docs/official_id_fold_scope.md). That rule stays. It is right for most titles and wrong for some:
*Guitar I* sat under MUS 160 Applied Music, which is private instruction, on Ventura's entry alone, so 19 other
colleges' Guitar I courses sat under private lessons while the state's credit-by-exam record for Guitar I named a
common course with nothing in it.

A FOLLOWER is a course with no C-ID or CCN of its own in COCI and no ASCCC approval under the C-ID it sits in. A group
is listed for a person or a session to read when one of three signals says so. No signal moves anything:
  content     its titles and catalog descriptions sit closer to three or more other C-IDs, or farther from this one than
              98% of the courses the state approved for it. Each C-ID is the average of its approved courses, the title
              counted three times. Checked with --validate on approved courses, their own college left out: the right
              C-ID comes first for 85% and in the first three for 98%.
  own course  two or more of its colleges, and at least 60% of them, already hold another approved course under that
              C-ID, where fewer than 30% of colleges usually do (20 of 25 for Watercolor Painting under ARTS 210).
  no course   the state has approved no course under that C-ID, so there is nothing to compare.

THE CONTENT DECIDES (Sam, 2026-11-07). A group read is recorded in kb/reference/cid_group_followers_read.json, set aside
or left, with its reason, and is not listed again. Setting one aside moves its target in kb/promotions.json to the
record's `set_aside`, and the group is its own common course at the next build.

    python3 kb/_audit_group_followers.py              # the groups nobody has read, the largest first
    python3 kb/_audit_group_followers.py --all        # every group a signal flags, with its decision
    python3 kb/_audit_group_followers.py --validate   # how often the content signal ranks an approved course right

Read-only. Run it after a re-mint, or after kb/promotions.json gains targets.
"""
from __future__ import annotations

import json
import math
import os
import re
import sys
from collections import Counter, defaultdict

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "kb"))
import course_list  # noqa: E402
from _audit_cid_claims import load_js, member_text, words  # noqa: E402

READ = os.path.join(ROOT, "kb", "reference", "cid_group_followers_read.json")
OURS = re.compile(r"^[A-Z]{1,5} [MNZ][0-9A-Z]{3,}$")   # an M-ID; every other member key is a C-ID or a CCN
STOP = set("the a an and of to in for with on by or from as at is are be will this that these those it its their students "
           "student course courses topics include includes including emphasis emphasizes designed use using used study "
           "introduction introductory may not no also such other into through can which formerly hours units lecture "
           "laboratory lab prerequisite advisory transfer csu uc credit provides provide focus focuses ii iii iv".split())
RANK, PCT, OWN_MIN, OWN_SHARE, OWN_USUAL = 3, 2.0, 2, 0.6, 0.3


def tokens(title, description):
    def stems(s):
        return [re.sub(r"(ies|es|s|ing|al)$", "", w) for w in re.findall(r"[a-z]{3,}", str(s or "").lower()) if w not in STOP]
    return Counter(stems(title) * 3 + stems(description))


def bare(title):
    """A title without its level, so Oil Painting I and II read as one subject."""
    t = re.sub(r"\(.*?\)", " ", str(title).lower())
    return " ".join(sorted(words(re.sub(r"\b(honors|hons|i|ii|iii|iv|1|2|3|4|a|b|c)\b", " ", t))))


class Content:
    """Each C-ID as the average of the courses approved for it. `approved` is [(cid, college, tokens)]."""

    def __init__(self, approved):
        df = Counter(w for _, _, t in approved for w in t)
        self.idf = {w: math.log((len(approved) + 1) / (n + 1)) + 1 for w, n in df.items() if n >= 2}
        self.sums, self.size, self.by_college = defaultdict(Counter), Counter(), defaultdict(list)
        for cid, college, t in approved:
            v = self.vector(t)
            self.sums[cid].update(v)
            self.size[cid] += 1
            self.by_college[(cid, college)].append(v)
        self.norm = {c: math.sqrt(sum(x * x for x in s.values())) or 1.0 for c, s in self.sums.items()}
        self.posting = defaultdict(list)
        for c, s in self.sums.items():
            for w, x in s.items():
                self.posting[w].append((c, x / self.norm[c]))

    def vector(self, t):
        v = {w: (1 + math.log(n)) * self.idf[w] for w, n in t.items() if w in self.idf}
        n = math.sqrt(sum(x * x for x in v.values()))
        return {w: x / n for w, x in v.items()} if n else {}

    def scores(self, v):
        out = Counter({c: 0.0 for c in self.sums})
        for w, x in v.items():
            for c, y in self.posting.get(w, ()):
                out[c] += x * y
        return out

    def left_out(self, cid, college):
        """How close each of one college's approved courses is to its C-ID without that college."""
        mine = Counter()
        for v in self.by_college[(cid, college)]:
            mine.update(v)
        s = self.sums[cid]
        size = math.sqrt(max(self.norm[cid] ** 2 - 2 * sum(s[w] * x for w, x in mine.items())
                             + sum(x * x for x in mine.values()), 0)) or 1.0
        return [(v, sum((s[w] - mine[w]) * x for w, x in v.items()) / size) for v in self.by_college[(cid, college)]]

    def usual(self, cid):
        """The closeness of every approved course to its own C-ID, its college left out; [] when under three remain."""
        out = []
        for c, college in [k for k in self.by_college if k[0] == cid]:
            if self.size[cid] - len(self.by_college[(c, college)]) >= 3:
                out += [x for _, x in self.left_out(c, college)]
        return sorted(out)


def follower_groups(members, claims, approved):
    """{(M-ID, C-ID): [member]} for the courses that hold neither a claim nor an approval of their own there."""
    out = defaultdict(list)
    for key, rows in members.items():
        if OURS.match(key):
            continue
        for x in rows:
            own_cid, own_ccn, mid = claims.get(x.get("cn")) or ("?", "?", "")
            if not own_cid and not own_ccn and mid and mid != key and (x["cn"], key) not in approved:
                out[(mid, key)].append(x)
    return out


def own_courses(colleges, title, titles_of):
    """How many of a group's colleges hold another approved course under the C-ID, and the usual share that do."""
    t = bare(title)
    have = sum(1 for c in colleges if any(z != t for z in titles_of.get(c, ())))
    return have, sum(1 for z in titles_of.values() if len(z) > 1) / len(titles_of) if titles_of else 0.0


def signals(row):
    out = []
    if row["rank_by_content"] is None:
        out.append("no course")
    elif row["rank_by_content"] > RANK or (row["closer_than_pct_of_approved"] is not None and row["closer_than_pct_of_approved"] < PCT):
        out.append("content")
    have, n = row["colleges_with_their_own_approved_course"], row["colleges"]
    if have >= OWN_MIN and have / n >= OWN_SHARE and row["usual_share_with_their_own"] < OWN_USUAL:
        out.append("own course")
    return out


def score(groups, model, desc, titles, names, published):
    rows = []
    for (mid, cid), xs in groups.items():
        if cid not in published:
            continue
        vs = [model.vector(tokens(x["t"], member_text(desc, names, x))) for x in xs]
        s = model.scores(model.vector({}) if not vs else _mean(vs))
        rank = pct = None
        if cid in model.sums:
            rank = 1 + sum(1 for v in s.values() if v > s[cid])
            usual, mine = model.usual(cid), sum(model.scores(v)[cid] for v in vs) / len(vs)
            pct = round(100 * sum(1 for u in usual if u < mine) / len(usual), 1) if len(usual) >= 5 else None
        cols = {names[x["c"]] for x in xs}
        title = Counter(x["t"] for x in xs).most_common(1)[0][0]
        have, usual_share = own_courses(cols, title, titles.get(cid, {}))
        row = {"mid": mid, "title": title, "cid": cid, "cid_title": published[cid], "followers": len(xs),
               "rank_by_content": rank, "closer_than_pct_of_approved": pct, "nearest": [c for c, _ in s.most_common(3)],
               "colleges": len(cols), "colleges_with_their_own_approved_course": have,
               "usual_share_with_their_own": round(usual_share, 2)}
        row["signals"] = signals(row)
        rows.append(row)
    return sorted(rows, key=lambda r: (-r["followers"], r["mid"]))


def _mean(vs):
    out = Counter()
    for v in vs:
        out.update(v)
    n = math.sqrt(sum(x * x for x in out.values())) or 1.0
    return {w: x / n for w, x in out.items()}


def validate(model):
    tested = first = three = 0
    for (cid, college), vs in model.by_college.items():
        if model.size[cid] - len(vs) < 3:
            continue
        for v, own in model.left_out(cid, college):
            s = model.scores(v)
            r = sum(1 for c, x in s.items() if c != cid and x > own)
            tested, first, three = tested + 1, first + (r == 0), three + (r < 3)
    return tested, 100 * first / tested, 100 * three / tested


def main(argv):
    mem = load_js("unified_courses_members.js")
    look = load_js("coci_lookup_data.js")
    with open(os.path.join(ROOT, "kb", "cid_articulation_joins.json"), encoding="utf-8") as f:
        joins = json.load(f)["joins"]
    with open(os.path.join(ROOT, "kb", "reference", "cid_descriptors.json"), encoding="utf-8") as f:
        doc = json.load(f)
    descriptors = doc if isinstance(doc, list) else next(v for v in doc.values() if isinstance(v, list))
    published = {r["descriptor"]: re.sub(r"\(archived.*", "", r["title"], flags=re.I).strip() for r in descriptors}
    desc = course_list.texts(ROOT)
    read_as = [(j, course_list.text_of(desc, j["college"], j["control_number"], "%s%s" % (j.get("subject") or "", j.get("number") or "")))
               for j in joins if j.get("disposition") != "coci_conflict"]
    model = Content([(j["cid"], j["college"], tokens(j["local_title"], text)) for j, text in read_as if text])
    if "--validate" in argv:
        print("approved courses tested %d, the right C-ID first %.1f%%, in the first three %.1f%%" % validate(model))
        return 0
    titles = defaultdict(lambda: defaultdict(set))
    for j in joins:
        titles[j["cid"]][j["college"]].add(bare(j["local_title"]))
    # the minted M-ID, not the List's own column: that one names the common course the group already stands on
    minted = course_list.minted_ids(ROOT)
    claims = {r[1]: (r[8], r[9], course_list.minted_of(minted, look["colleges"][r[0]], r[1], "%s%s" % (r[2], r[3])))
              for r in look["rows"] if course_list.numbered(r[1])}
    groups = follower_groups(mem["members"], claims, {(j["control_number"], j["cid"]) for j in joins})
    rows = score(groups, model, desc, titles, mem["colleges"], published)
    with open(READ, encoding="utf-8") as f:
        read = {(r["mid"], r["cid"]): r for r in json.load(f)["rows"]}
    flagged = [r for r in rows if r["signals"]]
    unread = [r for r in flagged if (r["mid"], r["cid"]) not in read]
    print("%d group(s), %d course(s) follow another college's entry; %d group(s) flagged, %d not read"
          % (len(rows), sum(r["followers"] for r in rows), len(flagged), len(unread)))
    for r in (flagged if "--all" in argv else unread):
        done = read.get((r["mid"], r["cid"]))
        print("%-11s %3d %-40s in %-11s %-34s %s; own %d of %d; nearest %s%s" % (
            r["mid"], r["followers"], r["title"][:40], r["cid"], r["cid_title"][:34], " + ".join(r["signals"]),
            r["colleges_with_their_own_approved_course"], r["colleges"], ", ".join(r["nearest"]),
            "; " + done["decision"] if done else ""))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
