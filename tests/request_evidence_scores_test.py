#!/usr/bin/env python3
"""Jev's scores for a credit request's evidence (kb/_request_evidence_scores.py), guarded where a score could be wrong unseen.

  - A score lands on the row the page draws: every row of the pair, in its order, under CPL-AI's own name for it.
  - A row CPL-AI did not find in the certification is 0, and Jev is never asked about it.
  - A question carries the skill area and its two quotes, and nothing else about the pair.
  - The stop counts the runs before this one, refuses the call that could pass it, and keeps what is done.
  - A pair scored by hand is never asked about and never written, even when an answer for it exists.
  - A second run with nothing new asks nothing and writes nothing. A changed question or a changed quote asks again.
  - A score is the levels' points weighed by Jev's probabilities. An answer without them is no score, and its pair waits.
  - A busy or failing service is tried again, what it may have billed is counted, and a refused key stops the run.
  - The pilot, on the real comparison files: 60 pairs, the same every time, from every field and every size.
  - The count calls a score right 25 points from the reader's mark and wrong at 26.
  - In the workflow one step holds the key, its job can write nothing, and the job that writes holds no secret and never
    touches main.

Jev is a stand-in that records what it was asked: no network, no key.
Run from the repo root: python3 tests/request_evidence_scores_test.py
"""
import contextlib
import csv
import gzip
import io
import json
import os
import re
import subprocess
import sys
import tempfile

import yaml

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "kb"))
import _request_evidence_scores as R  # noqa: E402

done = []


def check(name, cond, why=""):
    done.append(bool(cond))
    print(("  ok   " if cond else "  FAIL ") + name + ("" if cond or not why else "\n         " + str(why)[:600]))


# ── A small world: two certifications, five pairs, and a Jev that writes down what it was asked ──
REAL_SHARDS = R.SHARDS
TMP = tempfile.TemporaryDirectory()
os.environ["TYPESAFE_API_KEY"] = "k"
asked, naps, replies = [], [], []
PRICE = {"tokens": 1000}
SAYS = {"Firewalls": [0, 0, 0, 0, 1], "Wireless": [0, .5, .5, 0, 0]}  # a row's probabilities; any other row: half


def jev(state, questions, key, model=None):
    asked.append({"state": state, "questions": questions, "model": model})
    if replies:
        then = replies.pop(0)
        if isinstance(then, BaseException):
            raise then
        if then is not None:
            return then
    return {"model": model, "usage": {"input_tokens": PRICE["tokens"]}, "answers": {
        i: {"type": "score", "probabilities": {str(n): p for n, p in enumerate(SAYS.get(q["instructions"]["skill_area"], [0, 0, 1, 0, 0]))}}
        for i, q in questions.items()}}


R.system_one = jev
R.time.sleep = naps.append


def row(name, cert, course="“Configure %s on a campus network.”"):
    return {"name": name, "courseCovered": True, "credentialCovered": bool(cert),
            "courseEvidence": [course % name if "%" in course else course], "credentialEvidence": ["“%s”" % cert] if cert else []}


def shard(code, title, college, field, pairs):
    return {"credential": {"code": code, "title": title}, "sources": [],
            "courses": {c: {"college": college, "code": "XYZ 10", "title": "Field Studies", "discipline": field} for c, _, _ in pairs},
            "pairs": [{"id": "%s_%s" % (code, c), "course": c, "tier": tier, "domains": rows} for c, tier, rows in pairs]}


NET = shard("acme1", "Acme Network Defender", "First College", "Computer Networking", [
    ("c1", 1, [row("Firewalls", "Configure  firewalls."), row("Forensics", ""), row("Wireless", "Secure a wireless network.")]),
    ("c2", 1, [row("Wireless", "Secure a wireless network.")]),
    ("c3", 2, [row("Firewalls", "Configure firewalls.")]),
    ("c4", 1, [row("Firewalls", "Configure firewalls."), row("Routing", "Route packets.")])])
COOK = shard("acme2", "Acme Cook", "Second College", "Culinary", [("c5", 1, [row("Knives", "Hold a knife."), row("Sauces", "Make a sauce.")])])


def world(*shards, hand=()):
    """A fresh folder of comparison files, hand-written ratings, rating files and runs. Returns it."""
    d = tempfile.mkdtemp(dir=TMP.name)
    R.SHARDS, R.HAND, R.RATINGS = os.path.join(d, "shards"), os.path.join(d, "ratings.json"), os.path.join(d, "ratings")
    os.makedirs(R.SHARDS)
    for s in shards:
        put(s)
    by_hand(*hand)
    asked.clear(), naps.clear(), replies.clear()
    PRICE["tokens"] = 1000
    return d


def put(s):
    with gzip.open(os.path.join(R.SHARDS, s["credential"]["code"] + ".json.gz"), "wt", encoding="utf-8") as f:
        json.dump(s, f)


def by_hand(*ids):
    with open(R.HAND, "w", encoding="utf-8") as f:
        json.dump({"pairs": {i: {"rows": {"Firewalls": {"score": 5}}} for i in ids}}, f)


def run(d, *args):
    """(exit code, what it printed, the calls it made)"""
    before, out = len(asked), io.StringIO()
    with contextlib.redirect_stdout(out):
        code = R.main([*args, "--out", os.path.join(d, "out")])
    return code, out.getvalue(), len(asked) - before


def state(d):
    with open(os.path.join(d, "out", R.STATE), encoding="utf-8") as f:
        return json.load(f)


def files():
    return {n: open(os.path.join(R.RATINGS, n), encoding="utf-8").read() for n in sorted(os.listdir(R.RATINGS))} if os.path.isdir(R.RATINGS) else {}


R.PILOT, R.WIDER, whole = 2, 1, (R.PILOT, R.WIDER)

# ── The pilot, the full run, the files ──
d = world(NET, COOK)
code, said, calls = run(d, "--full")
check("a full run waits for a pilot that asked the same question", (code, calls) == (2, 0), said)
code, said, calls = run(d, "--pilot")
check("the pilot asks one call a pair, one pair from each field here", (code, calls) == (0, 2) and len(state(d)["answers"]) == 2, said)
with open(os.path.join(d, "out", R.SHEET), encoding="utf-8") as f:
    printed = f.read()
with open(R.__file__, encoding="utf-8") as f:
    first_lines = f.read().split("import argparse")[0]


def told(command, text):
    """What a command written in the script's first lines makes of a text, copied from the file as it stands."""
    return subprocess.run(["bash", "-c", re.search(command, first_lines)[1]], input=text, capture_output=True, text=True).stdout


check("⭐ the command in the script's first lines takes the reading sheet out of the job's log",
      told(r"\| (sed -n .*) > sheet\.tsv", "".join("2026-12-30T22:10:11.1234567Z %s\n" % x for x in said.split("\n"))) == printed and printed.startswith("row\t"), said)
cells = [x.split("\t") for x in printed.rstrip("\n").split("\n")]
unseen = [x.split("\t") for x in told(r"(awk -F.*) sheet\.tsv > mine\.tsv", printed).rstrip("\n").split("\n")]
check("and the next one empties the scores and nothing else", len(cells) > 2 and unseen == [cells[0]] + [x[:5] + [""] + x[6:] for x in cells[1:]], str(unseen)[:300])
again = run(d, "--pilot")
check("a pilot run again pays for nothing", (again[0], again[2]) == (0, 0), again[1])
code, said, calls = run(d, "--full")
check("the full run asks about the other strong pairs only, and never about a weaker one",
      (code, calls) == (0, 2) and set(state(d)["answers"]) == {"acme1_c1", "acme1_c2", "acme1_c4", "acme2_c5"}, said)
check("every run's spend adds up", abs(state(d)["usd"] - 4 * 1000 * R.USD_PER_TOKEN) < 1e-12 and [r["calls"] for r in state(d)["runs"]] == [2, 0, 2],
      str(state(d)["runs"]))
code, said, _ = run(d, "--file")
held = {n: json.loads(t)["pairs"] for n, t in files().items()}
check("each certification has its own file", (code, sorted(held)) == (0, ["acme1.json", "acme2.json"]), said)
drawn = {p["id"]: [r["name"] for r in p["domains"]] for s in (NET, COOK) for p in s["pairs"] if p["tier"] == 1}
got = {pid: rec for h in held.values() for pid, rec in h.items()}
check("⭐ every row the page draws has a score, in its order and under its own name", {pid: list(rec["rows"]) for pid, rec in got.items()} == drawn, str(got)[:300])
check("a row holds its score and nothing else", all(list(r) == ["score"] and type(r["score"]) is int for rec in got.values() for r in rec["rows"].values()))
check("the scores are Jev's: sure of all of it is 100, torn between a small part and half is 38",
      (got["acme1_c1"]["rows"]["Firewalls"]["score"], got["acme1_c1"]["rows"]["Wireless"]["score"]) == (100, 38), str(got["acme1_c1"]))
areas = [q["instructions"]["skill_area"] for a in asked for q in a["questions"].values()]
check("⭐ a row CPL-AI did not find in the certification is 0, and Jev is never asked about it",
      got["acme1_c1"]["rows"]["Forensics"]["score"] == 0 and "Forensics" not in areas and len(areas) == 7, str(areas))
check("the rating files pass their own check", run(d, "--check")[0] == 0)

one = next(q for a in asked for q in a["questions"].values() if q["instructions"]["skill_area"] == "Firewalls")
check("the quotes go as the page prints them, without their quotation marks",
      (one["instructions"]["certification_says"], one["instructions"]["course_says"]) == ("Configure firewalls.", "Configure Firewalls on a campus network."), str(one))
sent = json.dumps(asked)
check("⭐ no title, course or college goes to Jev", not any(w in sent for w in ("Acme", "First College", "Second College", "XYZ 10", "Field Studies", "Computer Networking")))
check("one model by its number, never a name that moves", {a["model"] for a in asked} == {R.MODEL} and R.MODEL.rsplit("-", 1)[1].count(".") == 2)
check("five levels, 25 apart, each a sentence with no number in it",
      [m for m, _ in R.LEVELS] == [0, 25, 50, 75, 100] and one["criteria"] == [w for _, w in R.LEVELS] and not any(c.isdigit() for c in "".join(one["criteria"])))

# ── Nothing new, nothing written ──
stamp = {n: os.stat(os.path.join(R.RATINGS, n)).st_mtime_ns for n in files()}
code, said, calls = run(d, "--full")
run(d, "--file")
check("⭐ a second run with nothing new asks nothing and writes nothing",
      calls == 0 and stamp == {n: os.stat(os.path.join(R.RATINGS, n)).st_mtime_ns for n in files()}, said)
with open(os.path.join(d, "out", R.STATE), encoding="utf-8") as f:
    lost = json.load(f)
lost["answers"] = {k: v for k, v in lost["answers"].items() if k == "acme1_c1"}
R.write(os.path.join(d, "out", R.STATE), json.dumps(lost))
check("a pair the rating files already hold is not asked about again when the answers are lost", run(d, "--full")[2] == 0)

NET2 = json.loads(json.dumps(NET))
NET2["pairs"][1]["domains"][0]["courseEvidence"] = ["“Plan a wireless survey.”"]
put(NET2)
check("a changed quote is noticed", run(d, "--check")[0] == 1)
code, said, calls = run(d, "--full")
check("⭐ a changed quote asks again, for that pair only", calls == 1 and list(asked[-1]["questions"].values())[0]["instructions"]["course_says"] == "Plan a wireless survey.", said)
old = json.loads(files()["acme1.json"])["pairs"]["acme1_c2"]["by"]
run(d, "--file")
check("and its new score takes the old one's place", json.loads(files()["acme1.json"])["pairs"]["acme1_c2"]["by"] != old and run(d, "--check")[0] == 0)
asks, R.ASKS = R.ASKS, R.ASKS + "?"
code, said, calls = run(d, "--full")
spent = state(d)["usd"]
check("⭐ a changed question needs its own pilot first, and the spend so far still counts", (code, calls) == (2, 0) and spent > 0, said)
run(d, "--file")
check("and no score to the old question stays on the page", all(not json.loads(t)["pairs"] for t in files().values()))
R.ASKS = asks

# ── By hand ──
d = world(NET, COOK, hand=["acme1_c1"])
run(d, "--pilot"), run(d, "--full")
check("⭐ a pair scored by hand is never asked about", "acme1_c1" not in state(d)["answers"] and len(asked) == 3)
by_hand()
run(d, "--full"), run(d, "--file")
check("(without the hand's score it is asked and filed like any other)", "acme1_c1" in json.loads(files()["acme1.json"])["pairs"])
by_hand("acme1_c1")
check("a machine's score beside a hand's is a fault", run(d, "--check")[0] == 1)
run(d, "--file")
check("⭐ and a hand's score written later takes the machine's out", sorted(json.loads(files()["acme1.json"])["pairs"]) == ["acme1_c2", "acme1_c4"] and run(d, "--check")[0] == 0)

# ── The stop ──
MANY = shard("acme3", "Acme Many", "First College", "Culinary", [("m%d" % n, 1, [row("Knives", "Hold a knife.")]) for n in range(8)])
d = world(MANY)
most = R.most_usd(R.questions(next(R.strong_pairs())))
PRICE["tokens"] = round(most / R.USD_PER_TOKEN)  # every call bills the most it could
run(d, "--pilot")
cap, R.CAP_USD = R.CAP_USD, (2 + len(R.WAITS) + .5) * most  # room for the pilot's two calls, one more, and every try of the next
code, said, calls = run(d, "--full")
check("⭐ the stop counts the run before it, and refuses the call whose tries could pass it", (code, calls) == (1, 1) and state(d)["usd"] <= R.CAP_USD and "STOPPED EARLY" in said, said)
run(d, "--file")
check("⭐ what is done is kept, and can be filed", len(state(d)["answers"]) == len(json.loads(files()["acme3.json"])["pairs"]) == 3)
R.CAP_USD = cap
code, said, calls = run(d, "--full")
check("the next run takes up where it stopped", (code, calls, len(state(d)["answers"])) == (0, 5, 8), said)
check("the stop is $3.50", R.CAP_USD == 3.5)

# ── A service that is busy, broken, or says too little ──
def down(code):
    return SystemExit("❌ TypeSafe HTTP %d on POST /v1/systemone. {}" % code)


usual = 1000 * R.USD_PER_TOKEN
d = world(MANY)
replies[:] = [down(429), down(529), None]
code, said, calls = run(d, "--pilot")
check("a busy service is asked again after a wait, and costs nothing", (code, naps, len(state(d)["answers"])) == (0, [1, 2], 2) and abs(state(d)["usd"] - 2 * usual) < 1e-12, said)
replies[:] = [down(500), TimeoutError("read"), ValueError("half an answer"), None]
before = state(d)["usd"]
run(d, "--full")
check("a try that was sent and not answered counts as the most it could have cost", abs(state(d)["usd"] - before - 6 * usual - 3 * most) < 1e-9)
d = world(MANY)
replies[:] = [None, KeyboardInterrupt()]
with contextlib.suppress(KeyboardInterrupt):
    run(d, "--pilot")
check("⭐ a run told to stop in the middle keeps the answers it has, and what they cost", len(state(d)["answers"]) == 1 and abs(state(d)["usd"] - usual) < 1e-12)
d = world(MANY)
replies[:] = [down(401)] * 9
code, said, calls = run(d, "--pilot")
check("a refused key stops at the first call", (code, calls) == (1, 1), said)
R.PILOT = 8
d = world(MANY)
replies[:] = [down(422)] * 9
code, said, calls = run(d, "--pilot")
check("five pairs refused one after another stop the run", (code, calls) == (1, R.IN_A_ROW) and not state(d)["answers"], said)
bare_reply = {"model": R.MODEL, "answers": {"0": {"type": "score", "score": 2.0}}}
d = world(MANY)
replies[:] = [bare_reply]
code, said, calls = run(d, "--pilot")
check("⭐ an answer without its probabilities is no score, and its pair waits", (code, calls, len(state(d)["answers"])) == (0, 8, 7) and "no score" in said, said)
check("a reply that does not say its tokens counts as the most it could be", abs(state(d)["usd"] - 7 * usual - most) < 1e-9)
check("and the next run asks about that pair alone", run(d, "--pilot")[2] == 1)
R.PILOT = 2

# ── The score itself ──
check("⭐ the ends and the middle", [R.expected(p) for p in ([1, 0, 0, 0, 0], [0, 0, 1, 0, 0], [0, 0, 0, 0, 1])] == [0, 50, 100])
check("between them, each level counts by its probability", [R.expected(p) for p in ([.2] * 5, [.5, 0, 0, 0, .5], [0, 0, 0, .4, .6], [.1, .2, .3, .4, 0])] == [50, 50, 90, 50])
check("probabilities printed rounded still make a whole score", R.expected([0, 0, 0, .33, .66]) == 92 and R.expected([0, 0, 0, 0, .99]) == 100)
check("half an answer is none", [R.chances(a) for a in (None, {}, {"probabilities": None}, {"probabilities": {"0": .4}}, {"probabilities": {"0": "x"}}, {"probabilities": {"0": 1.5, "1": -.5}})] == [None] * 6)
check("a level left out of the answer is a level with no chance", R.chances({"probabilities": {"4": 1}}) == [0, 0, 0, 0, 1])

# ── The real comparison files, the plan and the pilot ──
R.PILOT, R.WIDER = whole
d = world()
R.SHARDS = REAL_SHARDS
pairs = list(R.strong_pairs())
with open(os.path.join(os.path.dirname(REAL_SHARDS), "index.json"), encoding="utf-8") as f:
    index = json.load(f)
rows = [r for p in pairs for r in p["rows"]]
check("⭐ every pair CPL-AI rates Strong evidence is read, once", len(pairs) == len({p["id"] for p in pairs}) == index["counts"]["by_tier"]["1"], str(len(pairs)))
check("⭐ no pair names two rows alike, so a score has one row to land on", all(len({r["name"] for r in p["rows"]}) == len(p["rows"]) for p in pairs))
check("a row found in the certification has both quotes, and one not found has none from it", all((all(r["cert"]) and all(r["course"]) and bool(r["cert"])) if r["ask"] else not r["cert"] for r in rows))
with contextlib.redirect_stdout(io.StringIO()) as out:
    plan = R.plan(pairs, set(), R.resume(d))
check("the plan covers every pair and every row, and asks nothing", not asked and plan["pilot"]["pairs"] + plan["full run"]["pairs"] == len(pairs) and
      plan["pilot"]["rows"] + plan["full run"]["rows"] == len(rows) and plan["pilot"]["questions"] + plan["full run"]["questions"] == sum(r["ask"] for r in rows))
check("⭐ both runs together are priced inside the $3 Sam said yes to", 0.3 < plan["pilot"]["usd"] + plan["full run"]["usd"] < 3, out.getvalue()[:400])
first = R.pilot(pairs)
check("⭐ the pilot is 60 pairs, the same ones every time", len({p["id"] for p in first}) == 60 and [p["id"] for p in first] == [p["id"] for p in R.pilot(pairs[::-1])])
check("from every field, and as many small pairs as large", {p["field"] for p in first} == {p["field"] for p in pairs} and min(plan["bands"]) >= 12, str(plan["bands"]))
check("at least 10 hold a row whose two quotes plainly differ in scope", plan["wider"] >= R.WIDER == 10)
check("the rule for that reads a long list beside a short line, and passes two lines alike",
      R.wider({"ask": True, "cert": ["Perform threat modeling."], "course": ["Network attacks, digital fingerprinting, port scanning, enumeration, forensics, cryptography, "
               "operating systems, vulnerabilities, hardening, passwords, wireless, routers"]}) and
      not R.wider({"ask": True, "cert": ["Configure a wireless network."], "course": ["Configure and secure a wireless network."]}))
check("a pair scored by hand stays out of the pilot", first[0]["id"] not in {p["id"] for p in R.pilot(pairs, {first[0]["id"]})})

# ── The reading sheet and the count ──
st = R.resume(d)
with contextlib.redirect_stdout(io.StringIO()):
    R.ask(first, st, "k", d, "pilot")
text = R.sheet(first, st)
lines = list(csv.reader(io.StringIO(text), delimiter="\t"))
want = [(p["id"], r["name"]) for p in first for r in p["rows"] if r["ask"]]
check("⭐ the sheet has one line a row Jev scored, with both quotes and an empty mark", lines[0] == R.COLUMNS and [(x[1].split()[0], x[2]) for x in lines[1:]] == want
      and all(x[3] and x[4] and R.number(x[5]) is not None and x[6] == "" for x in lines[1:]) and text.count("\n") == len(lines))


def marked(name, marks, score="50"):
    """The sheet with these marks in its first rows, and `score` in its score column."""
    p = os.path.join(d, name)
    with open(p, "w", encoding="utf-8", newline="") as f:
        csv.writer(f, delimiter="\t").writerows([lines[0]] + [x[:5] + [score, m] for x, m in zip(lines[1:], marks + [""] * len(lines))])
    return p


def count(*a):
    with contextlib.redirect_stdout(io.StringIO()) as out:
        return R.count(*a), out.getvalue()


got, said = count(marked("a.tsv", ["75", "25", "76", "24", "0", "high", "", "101"]))
check("⭐ 25 points off is right and 26 is wrong, on both sides", R.RIGHT_WITHIN == 25 and (got["read"], got["right"], got["wrong"], got["too_high"]) == (5, 2, 3, 2), str(got))
check("by how much: the average and the furthest", got["off"] == (25 + 25 + 26 + 26 + 50) / 5 and "furthest by 50" in said, said)
check("a mark that is no number is named and not counted, and an empty one is just unread", "row 6, 8" in said and "7 of them marked" in said, said)
check("the best one number for every row stands beside the result", got["alone"] == 3 and "One number for every row" in said, str(got))
blind = marked("b.tsv", ["75", "25", "76"], score="")
check("marks made without seeing the scores count against the sheet that has them", count(blind, marked("c.tsv", []))[0]["right"] == 2 and count(blind)[0]["read"] == 0)

# ── The workflow ──
with open(os.path.join(ROOT, ".github", "workflows", "typesafe-smoke.yml"), encoding="utf-8") as f:
    wf = yaml.safe_load(f)
job, filing = wf["jobs"]["request-evidence"], wf["jobs"]["file-request-evidence"]
keyed = [s for s in job["steps"] if "secrets." in json.dumps(s)]
check("⭐ one step of the scoring job holds the key, and the job can write nothing", len(keyed) == 1 and "_request_evidence_scores.py" in keyed[0]["run"] and
      job["permissions"] == {"contents": "read", "actions": "read"} and wf["permissions"] == {"contents": "read"})
check("⭐ the job that writes holds no secret, and only a full run on a branch reaches it", "secrets." not in json.dumps(filing) and filing["permissions"] == {"contents": "write"} and
      "github.ref != 'refs/heads/main'" in filing["if"] and "inputs.evidence == 'full'" in filing["if"])
check("it commits the rating files and nothing else", [x.strip() for x in json.dumps(filing["steps"]).split("\\n") if "git add" in x] == ["git add library/adopt/evidence/ratings/"]
      and os.path.relpath(R.__dict__["OUT"], ROOT) + "/" == job["steps"][-1]["with"]["path"])
check("the inputs are the script's own two runs", wf[True]["workflow_dispatch"]["inputs"]["evidence"]["options"] == ["", "pilot", "full"] and '"--$EVIDENCE"' in keyed[0]["run"])
check("⭐ a stopped run still hands on its answers and its spend", job["steps"][-1].get("if") == "always()" and job["steps"][-1]["with"]["name"] == "request-evidence" and
      any(s.get("with", {}).get("name") == "request-evidence" and "run-id" in s["with"] for s in job["steps"][:-1]))
check("a slow run is stopped with time left to keep its answers, and Python hears it", keyed[0].get("timeout-minutes", 999) < job["timeout-minutes"] and
      keyed[0]["run"].startswith("exec python3 "))
check("two runs never go at once, so the spend is always the whole of it", wf["concurrency"]["group"] == "typesafe-smoke" and wf["concurrency"]["cancel-in-progress"] is False)

print("\nrequest_evidence_scores: %d/%d checks passed" % (sum(done), len(done)))
sys.exit(0 if all(done) else 1)
