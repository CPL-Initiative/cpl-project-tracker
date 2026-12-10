#!/usr/bin/env python3
"""The CPL Queue run's overlap guard (COBIx relay, 2026-12-05): one queue run at a time.

The lock is the branch claude/queue-lock on origin. Its tip commit's message is "queue-lock held <ISO start> <name>" or
"queue-lock released <ISO time> <name>". The branch is moved, never deleted.

  python3 scripts/queue_lock.py acquire NAME   exit 0: lock taken (prints "took over a stale lock ..." when the old one
                                               was older than 90 minutes); exit 3: another run is active, end the run.
  python3 scripts/queue_lock.py release NAME   always exit 0; frees the lock only when NAME holds it ("not ours, left
                                               as is" otherwise). The last step of every run that took the lock; a run
                                               that got exit 3 never runs it. Acquire and release take the same NAME.
  Any other command, or a missing NAME: exit 2, prints the usage line and touches nothing (#4498).

Every write is --force-with-lease on the tip just read, so two runs starting in the same seconds cannot both take it.

A step that waits on an approval prompt is skipped, never waited on (scheduled_sessions.md, At the start, step 0).
"""
import datetime
import subprocess
import sys

REF = "claude/queue-lock"
STALE = datetime.timedelta(minutes=90)


def git(*a, check=True):
    return subprocess.run(["git", *a], check=check, capture_output=True, text=True).stdout.strip()


def tip(remote="origin"):
    """The lock branch's tip sha on the remote, or "" when the branch does not exist."""
    out = git("ls-remote", "--heads", remote, REF, check=False)
    return out.split()[0] if out else ""


def read(remote="origin"):
    """(state, started, name) of the lock's tip, or None when the branch does not exist."""
    if not tip(remote):
        return None
    git("fetch", "-q", remote, REF)
    parts = git("log", "-1", "--format=%s", "FETCH_HEAD").split()
    if len(parts) < 3 or parts[0] != "queue-lock":
        return None
    return parts[1], datetime.datetime.fromisoformat(parts[2]), " ".join(parts[3:])


def write(state, name, now, remote="origin", lease=None):
    """Move the lock to a new tip. lease is the tip read before deciding ("" = must not exist); a moved tip fails."""
    lease = tip(remote) if lease is None else lease
    tree = subprocess.run(["git", "mktree"], input="", check=True, capture_output=True, text=True).stdout.strip()
    sha = git("commit-tree", tree, "-m", "queue-lock %s %s %s" % (state, now.isoformat(timespec="seconds"), name))
    git("push", "-q", "--force-with-lease=refs/heads/%s:%s" % (REF, lease), remote, "%s:refs/heads/%s" % (sha, REF))


def decide(lock, now):
    """'take', 'stale' or 'busy' for a lock read at now."""
    if not lock or lock[0] != "held":
        return "take"
    return "stale" if now - lock[1] >= STALE else "busy"


def main(argv):
    cmd = argv[1] if len(argv) > 1 else ""
    name = " ".join(argv[2:])
    if cmd not in ("acquire", "release") or not name:
        # S789, 2026-12-10: "queue_lock.py --help" took the lock as "queue run", since every command but release
        # acquired and the name defaulted. An unknown command or a missing name now changes nothing.
        print("usage: queue_lock.py acquire|release NAME (nothing changed)")
        return 2
    now = datetime.datetime.now(datetime.timezone.utc)
    if cmd == "release":
        lease, lock = tip(), read()
        if not lock or lock[0] != "held" or lock[2] != name:
            print("queue lock not ours, left as is")
            return 0
        try:
            write("released", name, now, lease=lease)
            print("queue lock released")
        except subprocess.CalledProcessError as e:
            print("queue lock not released (%s); the next run takes it over after 90 minutes" % e.stderr.strip())
        return 0
    lease, lock = tip(), read()
    d = decide(lock, now)
    if d == "busy":
        print("another queue run is active (started %s, %s)" % (lock[1].isoformat(timespec="minutes"), lock[2]))
        return 3
    if d == "stale":
        print("took over a stale lock (started %s, %s)" % (lock[1].isoformat(timespec="minutes"), lock[2]))
    try:
        write("held", name, now, lease=lease)
    except subprocess.CalledProcessError:
        print("another queue run is active (it took the lock while this one read it)")
        return 3
    print("queue lock taken")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
