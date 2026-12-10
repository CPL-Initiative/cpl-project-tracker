#!/usr/bin/env python3
"""scripts/queue_lock.py against a temporary bare remote: take, busy, stale takeover, release, and the doc's step 0."""
import datetime
import os
import subprocess
import sys
import tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "scripts"))
import queue_lock as q  # noqa: E402

fails = []


def check(ok, label):
    print(("ok   " if ok else "FAIL ") + label)
    ok or fails.append(label)


now = datetime.datetime(2026, 12, 5, 9, 12, tzinfo=datetime.timezone.utc)
check(q.decide(None, now) == "take", "no lock: take it")
check(q.decide(("released", now, "x"), now) == "take", "a released lock: take it")
check(q.decide(("held", now - datetime.timedelta(minutes=60), "x"), now) == "busy", "a held lock 60 minutes old: busy")
check(q.decide(("held", now - datetime.timedelta(minutes=91), "x"), now) == "stale", "a held lock 91 minutes old: stale")

tmp = tempfile.mkdtemp()
bare, work = os.path.join(tmp, "r.git"), os.path.join(tmp, "w")
subprocess.run(["git", "init", "-q", "--bare", bare], check=True)
subprocess.run(["git", "init", "-q", work], check=True)
os.chdir(work)
subprocess.run(["git", "remote", "add", "origin", bare], check=True)
env = {"GIT_AUTHOR_NAME": "t", "GIT_AUTHOR_EMAIL": "t@t", "GIT_COMMITTER_NAME": "t", "GIT_COMMITTER_EMAIL": "t@t"}
os.environ.update(env)
check(q.main(["x", "acquire", "run A"]) == 0 and q.read()[0] == "held", "acquire takes a free lock")
check(q.main(["x", "acquire", "run B"]) == 3, "a second run within 90 minutes ends with exit 3")
q.main(["x", "release", "run B"])
check(q.read()[0] == "held" and q.read()[2] == "run A", "a run that lost the lock cannot release it: A still holds it")
stale_tip = q.tip()
q.write("held", "run A2", datetime.datetime.now(datetime.timezone.utc))
try:
    q.write("held", "run Z", datetime.datetime.now(datetime.timezone.utc), lease=stale_tip)
    raced = False
except subprocess.CalledProcessError:
    raced = True
check(raced and q.read()[2] == "run A2", "a take on a tip that moved since the read is rejected (force-with-lease)")
q.write("held", "run A", datetime.datetime.now(datetime.timezone.utc) - datetime.timedelta(hours=2))
check(q.main(["x", "acquire", "run C"]) == 0 and q.read()[2] == "run C", "a 2-hour-old lock is taken over")
q.main(["x", "release", "run A"])
check(q.read()[0] == "held" and q.read()[2] == "run C", "a stuck run whose stale lock was taken over cannot release the new holder's")
check(q.main(["x", "release", "run C"]) == 0 and q.read()[0] == "released", "release marks the lock released")
check(q.main(["x", "acquire", "run D"]) == 0, "after release the next run takes it")
q.write("held", "S683n 08:12", datetime.datetime.now(datetime.timezone.utc) - datetime.timedelta(hours=2))
check(q.main(["x", "acquire", "S683n 09:45"]) == 0, "a firing takes a stale lock left by the same session's earlier firing")
q.main(["x", "release", "S683n 08:12"])
check(q.read()[0] == "held" and q.read()[2] == "S683n 09:45",
      "the earlier firing's release leaves the later firing's lock held (one lock name per firing)")
before = q.read()
check(q.main(["x", "--help"]) == 2 and q.read() == before, "an unknown command changes nothing (S789: --help took the lock)")
check(q.main(["x", "acquire"]) == 2 and q.read() == before, "acquire with no name changes nothing")
doc = open(os.path.join(ROOT, "docs", "reference", "scheduled_sessions.md"), encoding="utf-8").read()
check("scripts/queue_lock.py acquire" in doc and "scripts/queue_lock.py release" in doc and "approval prompt" in doc
      and "exit 3 never runs release" in doc and "area_hunt_seeds.json" in doc and 'acquire "<lock name>"' in doc and 'release "<lock name>"' in doc,
      "scheduled_sessions.md carries step 0: acquire first, release last, never wait on an approval prompt")
print("queue_lock_test: %s" % ("%d failed" % len(fails) if fails else "all passed"))
sys.exit(1 if fails else 0)
