#!/usr/bin/env python3
"""The CPL Queue run's overlap guard (COBIx relay, 2026-12-05): one queue run at a time.

The lock is the branch claude/queue-lock on origin. Its tip commit's message is "queue-lock held <ISO start> <name>" or
"queue-lock released <ISO time> <name>". The branch is moved, never deleted.

  python3 scripts/queue_lock.py acquire NAME   exit 0: lock taken (prints "took over a stale lock ..." when the old one
                                               was older than 90 minutes); exit 3: another run is active, end the run.
  python3 scripts/queue_lock.py release NAME   always exit 0; run it as the last step of every run, early ends included.

A step that waits on an approval prompt is skipped, never waited on (scheduled_sessions.md, At the start, step 0).
"""
import datetime
import subprocess
import sys

REF = "claude/queue-lock"
STALE = datetime.timedelta(minutes=90)


def git(*a, check=True):
    return subprocess.run(["git", *a], check=check, capture_output=True, text=True).stdout.strip()


def read(remote="origin"):
    """(state, started, name) of the lock's tip, or None when the branch does not exist."""
    if not git("ls-remote", "--heads", remote, REF, check=False):
        return None
    git("fetch", "-q", remote, REF)
    parts = git("log", "-1", "--format=%s", "FETCH_HEAD").split()
    if len(parts) < 3 or parts[0] != "queue-lock":
        return None
    return parts[1], datetime.datetime.fromisoformat(parts[2]), " ".join(parts[3:])


def write(state, name, now, remote="origin"):
    tree = subprocess.run(["git", "mktree"], input="", check=True, capture_output=True, text=True).stdout.strip()
    sha = git("commit-tree", tree, "-m", "queue-lock %s %s %s" % (state, now.isoformat(timespec="seconds"), name))
    git("push", "-q", "-f", remote, "%s:refs/heads/%s" % (sha, REF))


def decide(lock, now):
    """'take', 'stale' or 'busy' for a lock read at now."""
    if not lock or lock[0] != "held":
        return "take"
    return "stale" if now - lock[1] >= STALE else "busy"


def main(argv):
    cmd, name = argv[1], " ".join(argv[2:]) or "queue run"
    now = datetime.datetime.now(datetime.timezone.utc)
    if cmd == "release":
        try:
            write("released", name, now)
            print("queue lock released")
        except subprocess.CalledProcessError as e:
            print("queue lock not released (%s); the next run takes it over after 90 minutes" % e.stderr.strip())
        return 0
    lock = read()
    d = decide(lock, now)
    if d == "busy":
        print("another queue run is active (started %s, %s)" % (lock[1].isoformat(timespec="minutes"), lock[2]))
        return 3
    if d == "stale":
        print("took over a stale lock (started %s, %s)" % (lock[1].isoformat(timespec="minutes"), lock[2]))
    write("held", name, now)
    print("queue lock taken")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
