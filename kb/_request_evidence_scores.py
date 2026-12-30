#!/usr/bin/env python3
"""Jev's score, 0 to 100, for each row of the evidence a credit request carries (library/adopt/evidence/).

Sam, 2026-12-28 (r-request-shows-skill-to-outcome-alignment-sam-2026-12-28): "the request would be strong if it came to
the college showing the skill and slo/objective alignment and confidence score". On 2026-12-30 Sam answered "both live" to
a question that named "about $3 to score" (r-adult-ed-credentials-and-request-evidence-live-sam-2026-12-30).

WHAT IS SCORED. CPL-AI compared certifications with the colleges' courses, skill area by skill area, and quoted both
sides (kb/cpl_ai/hosted/shards/). For each pair it rates Strong evidence, one call asks Jev one question a row: in this
skill area, how much of what the course asks for does the certification cover? The question carries the skill area and
the two quotes, and nothing else about the pair. Jev answers with a probability for each of five levels (LEVELS), and the
score is each level's points times its probability, added up. A row CPL-AI did not find in the certification is 0, with no
question. A pair written by hand in library/adopt/evidence/ratings.json is never asked about and never written here.

THE PILOT, AND WHAT COUNTS AS RIGHT. A person reads 60 pairs before the rest are asked. A score is right when it is
within 25 points of the reader's own mark: one level of the five, fixed here before any answer exists (RIGHT_WITHIN).
TypeSafe asks its users not to rely on an exact number between two levels, because Jev is weak at calibrating them
(docs.typesafe.ai/model-jaggedness), so the pilot tests the number itself. Most rows may sit near the top, where a scorer
that says one number every time looks right too, so the count also prints the best that one number could do.

THE BUDGET. Every run starts from the newest earlier run's answers and spend, so no pair is paid for twice, and it stops
before a call that could take all of them together past $3.50 (CAP_USD). What it has by then is kept.

A session cannot reach TypeSafe, so typesafe-smoke.yml asks on a GitHub runner. The rest runs offline, with no key:

    python3 kb/_request_evidence_scores.py --plan           pairs, rows, calls, characters, dollars; no call
    python3 kb/_request_evidence_scores.py --count SHEET    the reader's marks against the scores
    python3 kb/_request_evidence_scores.py --file           the answers into library/adopt/evidence/ratings/<shard>.json
    python3 kb/_request_evidence_scores.py --check          the rating files are whole

The pilot, and its reading sheet from the job's log (it is an artifact too, which a session cannot download):

    R=repos/cpl-initiative/cpl-project-tracker/actions
    gh api -X POST $R/workflows/typesafe-smoke.yml/dispatches -f ref=main -f 'inputs[evidence]=pilot'
    gh api $R/runs/RUN/jobs --jq '.jobs[] | select(.name == "request-evidence").id'
    gh api $R/jobs/JOB/logs | sed -n 's/^.*SHEET\\t//p' > sheet.tsv

Write a mark, 0 to 100, in its last column and count. Marks made without seeing the scores are worth more, and the same
marks then count a later pilot's scores too:

    awk -F'\\t' -v OFS='\\t' 'NR > 1 {$6 = ""} 1' sheet.tsv > mine.tsv
    python3 kb/_request_evidence_scores.py --count mine.tsv --scores sheet.tsv

The full run goes on the branch whose pull request will carry the scores: -f ref=BRANCH -f 'inputs[evidence]=full'. Its
second job commits the rating files there. From main it asks and keeps the answers, and files nothing.
"""
import argparse
import collections
import csv
import datetime as dt
import glob
import gzip
import hashlib
import http.client
import io
import json
import os
import re
import sys
import time

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)
from _spend_meter import Meter  # noqa: E402  (the one stop on paid calls: it refuses a call before it is sent)
from _typesafe_smoke import score, system_one  # noqa: E402  (the one place the wire format lives)

SHARDS = os.path.join(HERE, "cpl_ai", "hosted", "shards")
HAND = os.path.join(ROOT, "library", "adopt", "evidence", "ratings.json")
RATINGS = os.path.join(ROOT, "library", "adopt", "evidence", "ratings")
OUT = os.path.join(HERE, "jev_out", "request_evidence")
STATE = "state.json"
SHEET = "pilot_sheet.tsv"
STRONG = 1  # CPL-AI's tier 1, Strong evidence

# One model for the pilot and the full run: `jev-latest` moves when TypeSafe moves it, and then the pilot would vouch for
# scores another model gave. 1.16 is the release TypeSafe keeps until December 2028 (docs.typesafe.ai/models).
MODEL = "jev-1.16.0"
USD_PER_TOKEN = 0.042 / 1e6  # input; output is free. TypeSafe charges half of it through December 31, 2026 (UTC)
CAP_USD = 3.50
RIGHT_WITHIN = 25

# ── The question ──
SETTING = "A college course is compared with a professional certification, one skill area at a time. Each question quotes both."
QUESTION = "How much of what the course asks for in `skill_area` does the certification cover?"
JUDGE = ["`course_says` is quoted from the course outline. Where it lists other topics too, judge only the part about "
         "`skill_area`.",
         "`certification_says` is quoted from the certification. Where it goes deeper than the course, it covers the "
         "course in full."]
# Jev judges each level alone and sees neither its number nor its neighbors, so each one says the whole of what it means.
LEVELS = [
    (0, "The certification covers none of what the course asks for in this skill area."),
    (25, "The certification covers a small part of what the course asks for in this skill area, and most of it is missing."),
    (50, "The certification covers about half of what the course asks for in this skill area, and the other half is missing."),
    (75, "The certification covers most of what the course asks for in this skill area, and a small part of it is missing."),
    (100, "The certification covers all of what the course asks for in this skill area, at the same depth or deeper."),
]
ASKS = json.dumps([MODEL, SETTING, QUESTION, JUDGE, LEVELS])

# ── The pilot ──
PILOT = 60
WIDER = 10  # of the 60, at least this many hold a row whose two quotes plainly differ in scope (wider)
SEED = "request-evidence 2026-12-30"
BANDS = ((1, 4), (5, 7), (8, 10), (11, 99))  # rows a pair
COLUMNS = ["row", "pair", "skill area", "certification says", "course says", "score", "mine"]

ABOUT = ("How much of what the course asks for the certification covers, 0 to 100, one score for each skill area CPL-AI "
         "compared. Jev, TypeSafe's model, scored each row from its two quotes alone; a row CPL-AI did not find in the "
         "certification is 0. A pair written by hand in ratings.json wins over this file. by is the model and a "
         "fingerprint of what it was asked. kb/_request_evidence_scores.py writes this. Faculty decide.")


# ── Reading ──
def bare(q):
    """A quote as the page prints it (library/adopt/evidence.js): its own quotation marks off, its spaces single."""
    return re.sub(r"\s+", " ", re.sub(r"[”\"]\s*$", "", re.sub(r"^\s*[“\"]", "", str(q or "")))).strip()


def strong_pairs():
    """Every pair CPL-AI rates Strong evidence, its rows in the file's order and under the names the page draws."""
    for path in sorted(glob.glob(os.path.join(SHARDS, "*.json.gz"))):
        with gzip.open(path, "rt", encoding="utf-8") as f:
            shard = json.load(f)
        for p in shard["pairs"]:
            if p["tier"] != STRONG:
                continue
            course = shard["courses"][p["course"]]
            yield {"id": p["id"], "shard": os.path.basename(path)[:-len(".json.gz")],
                   "field": course["discipline"] or "No discipline", "certification": bare(shard["credential"]["title"]),
                   "course": bare("%s %s, %s" % (course["code"], course["title"], course["college"])),
                   "rows": [{"name": d["name"], "cert": [bare(q) for q in d["credentialEvidence"]],
                             "course": [bare(q) for q in d["courseEvidence"]],
                             "ask": bool(d["courseCovered"] and d["credentialCovered"])} for d in p["domains"]]}


def read_json(path, default):
    if not os.path.exists(path):
        return default
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def write(path, text):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path + ".tmp", "w", encoding="utf-8") as f:
        f.write(text)
    os.replace(path + ".tmp", path)


def by_hand():
    """The ids of the pairs scored by hand. They always win."""
    return set(read_json(HAND, {}).get("pairs", {}))


def rating_files():
    """{shard: {pair id: its record}} as the rating files stand."""
    return {os.path.basename(p)[:-len(".json")]: read_json(p, {})["pairs"] for p in sorted(glob.glob(os.path.join(RATINGS, "*.json")))}


# ── Asking ──
def by(pair):
    """Who scored a pair and on what: the model, then a fingerprint of the question and of the pair's own rows. A score with
    another fingerprint no longer stands, and its pair is asked about again."""
    return MODEL + " " + hashlib.sha256((ASKS + json.dumps(pair["rows"])).encode()).hexdigest()[:8]


def questions(pair):
    """{the row's place in the pair: its question}, for the rows CPL-AI found in the certification."""
    def one(quotes):
        return quotes[0] if len(quotes) == 1 else quotes
    return {str(i): score({"question": QUESTION, "skill_area": r["name"], "course_says": one(r["course"]),
                           "certification_says": one(r["cert"]), "how_to_judge": JUDGE}, [w for _, w in LEVELS])
            for i, r in enumerate(pair["rows"]) if r["ask"]}


def body(asks):
    return json.dumps({"state": SETTING, "questions": asks}, ensure_ascii=False)


def about_tokens(asks):
    """The tokens a call is likely to bill. TypeSafe's printed examples carry about 270 beyond the request's own text, and
    each further question about 20; the text itself runs near four characters a token."""
    return 270 + 20 * len(asks) + len(body(asks)) / 4


def most_usd(asks):
    """The most one try can bill: no token is shorter than a byte. The cap holds against this, so it is never passed."""
    return (2000 + len(body(asks).encode())) * USD_PER_TOKEN


def chances(answer):
    """Jev's probability for each level, in order, or None when the answer does not carry them."""
    try:
        got = [float(answer["probabilities"].get(str(i), 0)) for i in range(len(LEVELS))]
    except (AttributeError, KeyError, TypeError, ValueError):
        return None
    return got if min(got) >= 0 and 0.9 <= sum(got) <= 1.1 else None  # they may be rounded, so the sum may be 0.99


def expected(got):
    """The row's score: each level's points times its probability, added up."""
    return int(sum(points * p for (points, _), p in zip(LEVELS, got)) / sum(got) + 0.5)


AGAIN = {429, 500, 502, 503, 504, 529}  # busy, or failed on their side: worth another try
KEY = {401, 402, 403}                   # the key or the account: no later call can pass
WAITS = (1, 2, 4, 8, 16, None)          # seconds after each try; None is the last
IN_A_ROW = 5                            # so many pairs with no score one after another is one cause, not five


def send(asks, key):
    """(the reply or None, its HTTP status, tries TypeSafe may have billed without saying, what went wrong)."""
    unsaid = 0
    for wait in WAITS:
        try:
            return system_one(SETTING, asks, key, MODEL), 200, unsaid, ""
        except SystemExit as e:  # _typesafe_smoke.call's word for every HTTP error, and for a host it cannot reach
            said = str(e)
            status = int((re.search(r"HTTP (\d{3})", said) or (0, 0))[1])
            unsaid += status >= 500 and status != 529
        except (OSError, http.client.HTTPException, ValueError) as e:  # sent, and no whole answer came back
            said, status = "%s: %s" % (type(e).__name__, e), 0
            unsaid += 1
        if wait is None or (status and status not in AGAIN):
            return None, status, unsaid, said.splitlines()[0][:200]
        time.sleep(wait)


def bill(reply, asks, st):
    """What a reply cost, and its place in the state's counts. One that does not say its tokens counts as the most it
    could be."""
    name, used = str(reply.get("model") or "no name given"), (reply.get("usage") or {}).get("input_tokens")
    st["calls"] += 1
    st["models"][name] = st["models"].get(name, 0) + 1
    if not isinstance(used, int) or used <= 0:
        return most_usd(asks)
    st["tokens"] += used
    st["about_tokens"] += about_tokens(asks)
    return used * USD_PER_TOKEN


def resume(folder):
    """The answers and the spend of the runs before this one."""
    return {"usd": 0.0, "calls": 0, "tokens": 0, "about_tokens": 0.0, "models": {}, "runs": [], "answers": {},
            **read_json(os.path.join(folder, STATE), {})}


def answer(st, pair):
    """The pair's answer, when it was given to today's question about the rows as they stand."""
    got = st["answers"].get(pair["id"])
    return got if got and got["by"] == by(pair) else None


def ask(pairs, st, key, folder, mode):
    """One call a pair, for every pair with no answer that stands. Returns why it stopped early, or "". What it has is on
    disk every 200 pairs and at the end, however it ends."""
    day = dt.datetime.now(dt.timezone.utc).date().isoformat()
    todo = [p for p in pairs if not answer(st, p)]
    meter, before = Meter(CAP_USD), st["usd"]
    meter.spent = before
    calls = in_a_row = 0
    stopped = ""
    print("%d pairs to ask about, %d answered before; $%.4f of $%.2f spent before this run"
          % (len(todo), len(pairs) - len(todo), before, CAP_USD))
    try:
        for n, pair in enumerate(todo):
            if n and n % 200 == 0:
                write(os.path.join(folder, STATE), json.dumps(st))
                print("  %d of %d pairs, $%.4f" % (n, len(todo), st["usd"]))
            asks, got, status, wrong = questions(pair), {}, 200, ""
            if asks:
                ticket = meter.reserve(len(WAITS) * most_usd(asks))
                if ticket is None:
                    stopped = "the next call could pass $%.2f" % CAP_USD
                    break
                reply, status, unsaid, wrong = send(asks, key)
                meter.settle(ticket, (0 if reply is None else bill(reply, asks, st)) + unsaid * most_usd(asks))
                st["usd"] = meter.spent
                calls += reply is not None
                got = {pair["rows"][int(i)]["name"]: chances(((reply or {}).get("answers") or {}).get(i)) for i in asks}
            if None not in got.values():
                in_a_row = 0
                st["answers"][pair["id"]] = {"by": by(pair), "on": day, "p": got}
                continue
            in_a_row += 1  # a pair with one row unscored shows no overall figure on the page, so it waits whole
            wrong = wrong or "an answer came back without its probabilities"
            print("  %s: no score; %s" % (pair["id"], wrong))
            if status in KEY or in_a_row == IN_A_ROW:
                stopped = "%s (pairs in a row with no score: %d)" % (wrong, in_a_row)
                break
    finally:
        st["runs"].append({"run": os.environ.get("GITHUB_RUN_ID"), "mode": mode, "on": day, "calls": calls,
                           "usd": round(st["usd"] - before, 6), "stopped": stopped})
        write(os.path.join(folder, STATE), json.dumps(st))
    print("%d calls, $%.4f in this run and $%.4f in all; %d pairs still have no score. Answers so far by %s"
          % (calls, st["usd"] - before, st["usd"], sum(not answer(st, p) for p in pairs),
           ", ".join("%s (%d)" % x for x in sorted(st["models"].items())) or "no model"))
    if stopped:
        print("STOPPED EARLY: " + stopped)
    return stopped


# ── The pilot: the pairs, the sheet, the count ──
PLAIN = {w[:5] for w in "and the for with from into this that these those are will can use using used include includes "
         "including such other their its your course courses student students certification given scenario able ability "
         "demonstrate describe identify explain understand understanding apply perform discuss define basic introduction "
         "topics various through between within upon how what which when where they have has not".split()}


def words(quotes):
    return {w[:5] for w in re.findall(r"[a-z0-9]{3,}", " ".join(quotes).lower())} - PLAIN


def wider(row):
    """The two quotes plainly differ in scope: the course's names at least 12 things, twice the certification's, and they
    share at most a quarter of them."""
    says, cert = words(row["course"]), words(row["cert"])
    return row["ask"] and len(says) >= max(12, 2 * len(cert)) and 4 * len(says & cert) <= len(says)


def pilot(pairs, hand=()):
    """The 60: each field once and then by its size, the row counts in turn, a certification again only when its field has
    no other, and every sixth one holding a row whose quotes plainly differ in scope. Inside a field the seed decides."""
    fields = collections.defaultdict(list)
    for p in pairs:
        if p["id"] not in hand:
            fields[p["field"]].append(p)
    free, total = PILOT - len(fields), sum(map(len, fields.values()))
    share = {f: free * len(ps) / total for f, ps in fields.items()}
    seats = {f: 1 + int(s) for f, s in share.items()}
    for f in sorted(share, key=lambda f: (int(share[f]) - share[f], f))[:PILOT - sum(seats.values())]:
        seats[f] += 1
    picked, used = {}, collections.Counter()
    for n, f in enumerate(f for f in sorted(fields, key=lambda f: (-len(fields[f]), f)) for _ in range(seats[f])):
        low, high = BANDS[n % len(BANDS)]
        best = min((p for p in fields[f] if p["id"] not in picked), default=None, key=lambda p: (
            n % (PILOT // WIDER) == 0 and not any(map(wider, p["rows"])), not low <= len(p["rows"]) <= high,
            used[p["shard"]], hashlib.sha256((SEED + p["id"]).encode()).hexdigest()))
        if best:
            picked[best["id"]] = best
            used[best["shard"]] += 1
    return list(picked.values())


def sheet(pairs, st):
    """The reading sheet, tab-separated, one line for each row Jev scored. A row that is 0 with no question has nothing to
    read, so it is left out."""
    out = io.StringIO()
    line = csv.writer(out, delimiter="\t", lineterminator="\n").writerow
    line(COLUMNS)
    n = 0
    for p in pairs:
        got = (answer(st, p) or {"p": {}})["p"]
        for r in p["rows"]:
            if r["name"] in got:
                n += 1
                line([n, "%s %s | %s" % (p["id"], p["certification"], p["course"]), r["name"],
                      " / ".join(r["cert"]), " / ".join(r["course"]), expected(got[r["name"]]), ""])
    return out.getvalue()


def read_sheet(path):
    """{(pair id, skill area): its line}"""
    with open(path, encoding="utf-8-sig", newline="") as f:
        rows = list(csv.DictReader(f, delimiter="\t"))
    if not rows or not set(COLUMNS) <= set(rows[0]):
        raise SystemExit("%s is not a reading sheet: its first line must name %s" % (path, ", ".join(COLUMNS)))
    return {(r["pair"].split()[0], r["skill area"]): r for r in rows}


def number(text):
    """A mark or a score, 0 to 100, or None."""
    try:
        n = float(str(text or "").strip())
    except ValueError:
        return None
    return n if 0 <= n <= 100 else None


def count(marked, scores=None):
    """The reader's marks against the scores: right, wrong and by how much. Returns the figures it prints."""
    rows = read_sheet(marked)
    scored = read_sheet(scores) if scores else rows
    read, not_counted = [], []
    for at, r in rows.items():
        mine, given = number(r["mine"]), number(scored.get(at, {}).get("score"))
        if mine is not None and given is not None:
            read.append((given - mine, given, mine, r, at[0]))
        elif str(r["mine"] or "").strip():
            not_counted.append(r["row"])
    print("%d rows in the sheet, %d of them marked" % (len(rows), len(read) + len(not_counted)))
    if not_counted:
        print("  not counted, because the mark or the score is not a number from 0 to 100: row %s" % ", ".join(not_counted))
    if not read:
        return {"read": 0}

    def share(n, of):
        return "%d of %d (%.0f%%)" % (n, of, 100 * n / of)
    off = sorted(abs(x[0]) for x in read)
    wrong = sorted((x for x in read if abs(x[0]) > RIGHT_WITHIN), key=lambda x: -abs(x[0]))
    high = sum(x[0] > 0 for x in wrong)
    middle = sum(x[2] for x in read) / len(read)
    alone = max(range(101), key=lambda g: (sum(abs(g - x[2]) <= RIGHT_WITHIN for x in read), -abs(g - middle)))
    pairs = collections.defaultdict(list)
    for x in read:
        pairs[x[4]].append(x[0])
    apart = [abs(sum(d) / len(d)) for d in pairs.values()]
    out = {"read": len(read), "right": len(read) - len(wrong), "wrong": len(wrong), "too_high": high,
           "off": sum(off) / len(off), "alone": sum(abs(alone - x[2]) <= RIGHT_WITHIN for x in read),
           "pairs": len(pairs), "pairs_right": sum(a <= RIGHT_WITHIN for a in apart)}
    print("RIGHT, within %d points of the mark: %s" % (RIGHT_WITHIN, share(out["right"], len(read))))
    print("WRONG: %d, of which %d too high and %d too low" % (len(wrong), high, len(wrong) - high))
    print("Off by %.0f points on average, half the rows by %.0f or less, the furthest by %.0f" % (out["off"], off[(len(off) - 1) // 2], off[-1]))
    print("One number for every row: %d would be right on %s" % (alone, share(out["alone"], len(read))))
    print("The average of a pair's rows, pair by pair: right on %s, off by %.0f on average" % (share(out["pairs_right"], len(pairs)), sum(apart) / len(apart)))
    for low, top in ((0, 25), (25, 50), (50, 75), (75, 101)):
        part = [x for x in read if low <= x[1] < top]
        if part:
            print("  scored %d to %d: right on %s, %+.0f from the mark on average"
                  % (low, top - 1, share(sum(abs(x[0]) <= RIGHT_WITHIN for x in part), len(part)), sum(x[0] for x in part) / len(part)))
    for _, given, mine, r, pid in wrong:
        print("  row %s: scored %.0f, marked %.0f: %s, %s" % (r["row"], given, mine, r["skill area"], pid))
    return out


# ── The rating files the page reads ──
def dump(pairs):
    """A rating file's text: one line a pair, by id, so a change shows as the pairs it touches."""
    def text(x):
        return json.dumps(x, ensure_ascii=False, separators=(",", ":"))
    return '{\n"schema":"request-evidence-ratings/1",\n"_about":%s,\n"pairs":{\n%s\n}}\n' % (
        text(ABOUT), ",\n".join("%s:%s" % (text(pid), text(pairs[pid])) for pid in sorted(pairs)))


def file_scores(pairs, st, hand=()):
    """The answers into ratings/<shard>.json: every row the page draws, under its own name. A score already there stays
    while it stands, and a file that would not change is not written."""
    known = {p["id"]: p for p in pairs if p["id"] not in hand}
    files = collections.defaultdict(dict)
    for shard, held in rating_files().items():
        files[shard] = {pid: rec for pid, rec in held.items() if pid in known and rec["by"] == by(known[pid])}
    for p in known.values():
        got = answer(st, p)
        if got:
            files[p["shard"]][p["id"]] = {"by": got["by"], "rated_on": got["on"], "rows": {
                r["name"]: {"score": expected(got["p"][r["name"]]) if r["ask"] else 0} for r in p["rows"]}}
    wrote = []
    for shard, recs in sorted(files.items()):
        path, old = os.path.join(RATINGS, shard + ".json"), None
        if os.path.exists(path):
            with open(path, encoding="utf-8") as f:
                old = f.read()
        if dump(recs) != old:
            write(path, dump(recs))
            wrote.append(path)
    print("%d rating files written, %d left as they were" % (len(wrote), len(files) - len(wrote)))
    return wrote


def check(pairs, hand=()):
    """What is wrong with the rating files, one line each; an empty list when they are whole."""
    known = {p["id"]: p for p in pairs if p["id"] not in hand}
    wrong, n = [], 0
    for shard, held in rating_files().items():
        for pid, rec in held.items():
            p, n = known.get(pid), n + 1
            if not p or p["shard"] != shard:
                wrong.append("%s: %s is not a pair this file scores" % (shard, pid))
            elif rec["by"] != by(p) or list(rec["rows"]) != [r["name"] for r in p["rows"]]:
                wrong.append("%s: %s was scored on another question or other rows" % (shard, pid))
            elif any(type(rec["rows"][r["name"]]["score"]) is not int or not 0 <= rec["rows"][r["name"]]["score"] <= (100 if r["ask"] else 0)
                     for r in p["rows"]):
                wrong.append("%s: %s has a score outside 0 to 100, or above 0 on a row CPL-AI did not find" % (shard, pid))
    print("%d of %d strong pairs hold a score here, and %d were scored by hand; %d problems" % (n, len(pairs), len(pairs) - len(known), len(wrong)))
    for w in wrong[:20]:
        print("  " + w)
    return wrong


# ── The plan ──
def plan(pairs, hand, st):
    """What the pilot and the full run would ask and cost. No call."""
    rate = st["tokens"] / st["about_tokens"] if st["about_tokens"] else 1.0
    first = pilot(pairs, hand)
    ids, out = {p["id"] for p in first} | set(hand), {}
    for name, some in (("pilot", first), ("full run", [p for p in pairs if p["id"] not in ids])):
        asks = [questions(p) for p in some]
        x = out[name] = {"pairs": len(some), "rows": sum(len(p["rows"]) for p in some), "questions": sum(map(len, asks)),
                         "calls": sum(map(bool, asks)), "characters": sum(len(body(a)) for a in asks),
                         "usd": rate * sum(map(about_tokens, asks)) * USD_PER_TOKEN}
        print("{0}: {pairs:,} pairs, {rows:,} rows ({1:,} of them 0 with no question), {calls:,} calls, {questions:,} questions, "
              "{characters:,} characters, about ${usd:.3f}".format(name, x["rows"] - x["questions"], **x))
    print("Together about $%.2f at $%.3f a million tokens%s. The runs stop at $%.2f."
          % (sum(x["usd"] for x in out.values()), USD_PER_TOKEN * 1e6,
             ", counted as the runs so far counted them" if st["about_tokens"] else "", CAP_USD))
    print("%s strong pairs in the comparison files, %d of them scored by hand" % (format(len(pairs), ","), len(set(hand) & {p["id"] for p in pairs})))
    fields = collections.Counter(p["field"] for p in first)
    bands = [sum(low <= len(p["rows"]) <= high for p in first) for low, high in BANDS]
    out["fields"], out["bands"], out["wider"] = len(fields), bands, sum(any(map(wider, p["rows"])) for p in first)
    print("The pilot holds %d fields and %d certifications: %s"
          % (len(fields), len({p["shard"] for p in first}), ", ".join("%s %d" % x for x in fields.most_common())))
    print("Its pairs by rows: %s. %d hold a row whose two quotes plainly differ in scope."
          % (", ".join("%d with %s" % (b, "%d to %d" % x if x[1] < 99 else "%d or more" % x[0]) for b, x in zip(bands, BANDS)), out["wider"]))
    print("One question, as %s reads it: %s" % (MODEL, json.dumps(next(iter(questions(first[0]).values())), ensure_ascii=False)))
    return out


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    what = ap.add_mutually_exclusive_group(required=True)
    what.add_argument("--plan", action="store_true", help="what the pilot and the full run would ask and cost; no call")
    what.add_argument("--pilot", action="store_true", help="ask about the pilot's 60 pairs and write the reading sheet (a runner)")
    what.add_argument("--full", action="store_true", help="ask about every other strong pair, after a pilot (a runner)")
    what.add_argument("--file", action="store_true", help="write the answers into the rating files the page reads")
    what.add_argument("--check", action="store_true", help="the rating files are whole")
    what.add_argument("--count", metavar="SHEET", help="a marked reading sheet against its scores")
    ap.add_argument("--scores", metavar="SHEET", help="with --count, take the scores from this sheet")
    ap.add_argument("--out", default=OUT, help="the folder of the runs' answers, spend and sheet")
    a = ap.parse_args(argv)

    if a.count:
        return 0 if count(a.count, a.scores)["read"] else 1
    pairs, hand, st = list(strong_pairs()), by_hand(), resume(a.out)
    if a.plan:
        plan(pairs, hand, st)
        return 0
    if a.file:
        file_scores(pairs, st, hand)
    if a.file or a.check:
        return 1 if check(pairs, hand) else 0

    key = (os.environ.get("TYPESAFE_API_KEY") or "").strip()
    if not key:
        print("TYPESAFE_API_KEY is not set. Dispatch .github/workflows/typesafe-smoke.yml with its `evidence` input instead.")
        return 2
    if a.pilot:
        some = pilot(pairs, hand)
    elif any(answer(st, p) for p in pairs):
        now = {p["id"]: by(p) for p in pairs}
        done = hand | {pid for held in rating_files().values() for pid, rec in held.items() if rec["by"] == now.get(pid)}
        some = [p for p in pairs if p["id"] not in done]
    else:
        print("The full run follows a pilot that asked this same question, and %s holds no such answer. Nothing asked." % a.out)
        return 2
    stopped = ask(some, st, key, a.out, "pilot" if a.pilot else "full")
    if a.pilot:
        text = sheet(some, st)
        write(os.path.join(a.out, SHEET), text)
        plan(pairs, hand, st)
        for line in text.rstrip("\n").split("\n"):
            print("SHEET\t" + line)
    return 1 if stopped else 0


if __name__ == "__main__":
    sys.exit(main())
