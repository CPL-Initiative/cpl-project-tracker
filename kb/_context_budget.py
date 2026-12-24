#!/usr/bin/env python3
"""Context-pressure meter — how close is this session to an auto-compact?

WHY THIS EXISTS (Session 206, 2026-08-29)
-----------------------------------------
Rule 9's original checkpoint trigger read "roughly every ~100K tokens… Claude
Code doesn't expose an exact counter; use proxies." That claim is FALSE, and it
cost us a session: on 2026-08-29 the conversation auto-compacted at 786,077
tokens with a checkpoint 150K tokens stale, and the only warning Sam got was the
compaction itself.

Claude Code writes an EXACT counter to disk, every turn, in the session
transcript (`~/.claude/projects/<slug>/<session-id>.jsonl`):

  * every assistant line carries `message.usage` with `input_tokens`,
    `cache_read_input_tokens`, `cache_creation_input_tokens`. Their sum IS the
    live context size for that turn.
  * every compaction writes a `subtype: compact_boundary` line whose
    `compactMetadata.preTokens` is the exact size at which it fired.

So the trigger does not need a proxy. It needs a file read.

THRESHOLDS ARE DERIVED, NOT PICKED
----------------------------------
The unit of runway is ONE CHECKPOINT, because a checkpoint is the thing the
warning exists to make room for. Measured on this repo's own transcript, a full
Rule 9 checkpoint (13 artifacts) cost 49,723 tokens.

  EMERGENCY  remaining <= 50,000    room for a checkpoint and nothing else
  WARN       remaining <= 110,000   room for the WORST measured turn (50,425)
                                    AND a full checkpoint (49,723), plus slack

WARN is a SUM, not a multiple, and the first draft got this wrong: 2x the
checkpoint cost is 100,000, but one heavy turn plus one checkpoint is 100,148 --
so the "two checkpoints of runway" threshold did not actually fit the two things
it existed to make room for. The test caught it by 336 tokens. Thresholds
derived from a round multiple look principled and are not; these two are the
measured cost of the work the warning is buying time for.

SELF-CALIBRATING
----------------
The compaction point is model- and configuration-dependent, so this does not
hard-code it as truth. It reads every `compact_boundary` in the transcript and
uses the SMALLEST observed auto-compaction (the most conservative real
evidence). `OBSERVED_COMPACT_AT` below is only the fallback for a session that
has not compacted yet, and it is an observation with a date, not a constant.

USAGE
    python3 kb/_context_budget.py                  # line 1 opens every reply to Sam; line 2 is the detail
    python3 kb/_context_budget.py --json           # machine-readable
    python3 kb/_context_budget.py --transcript P   # explicit transcript
    <hook-json-on-stdin> python3 kb/_context_budget.py --hook

WHY --hook DOES THE WHOLE JOB HERE AND NOT IN THE SHELL WRAPPER
    The first version put the announce-once state and the warning text in
    scripts/context-pressure-hook.sh, which needs bash AND jq. Sam runs Windows.
    jq is not there, bash is Git-Bash-only, and a hook that silently fails to
    parse its input is indistinguishable from a quiet session -- the exact
    failure this tool exists to prevent, reintroduced by its own installer.
    Python is already a hard dependency of this repo and is cross-platform, so
    all of it lives here and the shell script is a two-line wrapper.

EXIT CODES
    0  ok        3  warn threshold crossed        4  emergency threshold crossed
    1  could not measure (no transcript / no usage rows) -- FAIL SOFT, never
       block a session because the meter itself broke.
"""

import argparse
import glob
import json
import os
import sys

# Observed on 2026-08-29, session 29f0b5fd, claude-opus-5 via the remote
# entrypoint: compactMetadata {trigger: "auto", preTokens: 786077,
# postTokens: 7678, cumulativeDroppedTokens: 778399}. Fallback ONLY -- a
# transcript that has actually compacted overrides this with its own evidence.
OBSERVED_COMPACT_AT = 786_077

# Measured cost of one full Rule 9 checkpoint (13 artifacts), same session:
# context went 634,111 -> 683,834 across the /checkpoint run.
CHECKPOINT_COST = 50_000

# Largest single-turn context growth measured over the same session's last ten
# turns (median 9,715, mean 14,803, max 50,425). One turn really can cost an
# entire checkpoint, so WARN must leave room for a heavy turn AND the checkpoint
# that follows it -- otherwise the warning fires and the runway is already gone.
HEAVY_TURN = 51_000

EMERGENCY_BELOW = CHECKPOINT_COST                       #  50,000
WARN_BELOW = CHECKPOINT_COST + HEAVY_TURN + 9_000       # 110,000

OK, WARN, EMERGENCY, UNKNOWN = "ok", "warn", "emergency", "unknown"


def discover_transcript():
    """Newest .jsonl under ~/.claude/projects/. The live session writes
    continuously, so mtime is a reliable selector."""
    pats = os.path.join(
        os.path.expanduser("~"), ".claude", "projects", "*", "*.jsonl"
    )
    found = glob.glob(pats)
    if not found:
        return None
    return max(found, key=lambda p: os.path.getmtime(p))


def read_transcript(path):
    """Single pass. JSON-parse only the lines that can possibly matter -- a
    substring gate keeps this cheap enough to run from a PostToolUse hook on a
    multi-megabyte transcript."""
    live = None
    boundaries = []
    try:
        with open(path, "r", errors="replace") as fh:
            for line in fh:
                has_usage = '"usage"' in line
                has_bound = "compact_boundary" in line
                if not (has_usage or has_bound):
                    continue
                try:
                    rec = json.loads(line)
                except (ValueError, TypeError):
                    continue
                if has_bound and rec.get("subtype") == "compact_boundary":
                    # Every reading before a compact is spent. Until the first turn after it is written, the size is
                    # unknown: on 2026-12-22 (S864) a hook ran two seconds after the boundary, read the old 366,840
                    # as live and called an emergency with 188,373 tokens left.
                    live = None
                    meta = rec.get("compactMetadata") or {}
                    pre = meta.get("preTokens")
                    if isinstance(pre, int) and pre > 0:
                        boundaries.append(
                            {"pre": pre, "trigger": meta.get("trigger", "?")}
                        )
                usage = (rec.get("message") or {}).get("usage")
                if isinstance(usage, dict):
                    # A field can be present and null (seen 2026-11-04, SkyJujube): `or 0`, not get's default.
                    total = (
                        (usage.get("input_tokens") or 0)
                        + (usage.get("cache_read_input_tokens") or 0)
                        + (usage.get("cache_creation_input_tokens") or 0)
                    )
                    if total > 0:
                        live = total
    except OSError:
        return None, []
    return live, boundaries


def measure(path=None):
    path = path or discover_transcript()
    if not path or not os.path.exists(path):
        return {"status": UNKNOWN, "reason": "no transcript found"}

    used, boundaries = read_transcript(path)
    # A /compact a person ran is not an autocompact, so it does not end the first pass.
    autocompacts = sum(1 for b in boundaries if b["trigger"] != "manual")
    if used is None:
        return {"status": UNKNOWN, "reason": "no usage rows in transcript",
                "transcript": path, "autocompacts": autocompacts}

    # Calibrate from real evidence when the session has actually compacted.
    auto = [b["pre"] for b in boundaries if b["trigger"] == "auto"]
    if auto:
        limit, source = min(auto), "observed in this transcript"
    else:
        limit, source = OBSERVED_COMPACT_AT, "fallback (2026-08-29 observation)"

    remaining = limit - used
    warn_at, emerg_at = WARN_BELOW, EMERGENCY_BELOW

    if remaining <= emerg_at:
        status = EMERGENCY
    elif remaining <= warn_at:
        status = WARN
    else:
        status = OK

    return {
        "status": status,
        "transcript": path,
        "used": used,
        "limit": limit,
        "limit_source": source,
        "remaining": remaining,
        "pct": round(100.0 * used / limit, 1) if limit else 0.0,
        "checkpoint_cost": CHECKPOINT_COST,
        "checkpoints_of_runway": round(remaining / CHECKPOINT_COST, 2),
        "warn_below": warn_at,
        "emergency_below": emerg_at,
        "compactions_seen": len(boundaries),
        "autocompacts": autocompacts,
        "room_left_pct": max(0, int(100 * remaining / limit)) if limit else 0,
        # "c0" = before any autocompact, "c1" = after the first, and so on. The pass is a count, never an ending: a
        # compact never ends a session (Sam, 2026-12-24, S873, replacing the S839 hand-off before the second).
        "pass": "c%d" % autocompacts,
    }


def reply_line(m):
    """The line every reply to Sam opens with (Sam, 2026-12-23; reworded 2026-12-24). The meter knows how often the
    session compacted. It never says a session is ending: only Sam, or finished work, ends one."""
    n = m.get("autocompacts", 0)
    said = {0: "Not compacted yet", 1: "Compacted once", 2: "Compacted twice"}.get(n, "Compacted %d times" % n)
    return said + ". **Still working.**"


BANNER = {
    WARN: "CONTEXT PRESSURE — save short notes, then keep working",
    EMERGENCY: "CONTEXT EMERGENCY — push what is in flight, then keep working",
}


def human(m):
    if m["status"] == UNKNOWN:
        return "%s\ncontext budget: unmeasurable (%s)" % (reply_line(m), m.get("reason", "?"))
    head = reply_line(m) + "\ncontext: {used:,} / {limit:,} ({pct}%) — {remaining:,} left, " \
           "{checkpoints_of_runway} checkpoint(s) of runway".format(**m)
    if m["status"] == OK:
        return head
    return "%s\n%s" % (BANNER[m["status"]], head)


EXIT = {OK: 0, WARN: 3, EMERGENCY: 4, UNKNOWN: 1}

WARN_TEXT = """A compact is coming. It does not end the session (Sam, 2026-12-24).

Save short notes now, commit and push them, then keep working:
  1. docs/session_<N+1>_handoff.md -- a few lines: what is open, what is next,
     and Sam's words this stretch. Update the same file each time.
  2. The lane files this stretch actually moved.
  3. cpl_memory rows for his rulings and any durable learning.

This is not a /checkpoint and not a hand-off. Do not tell Sam to open a new
session. Run the full /checkpoint on Rule 9's commit count, or when Sam ends the
session or the work is finished."""

EMERGENCY_TEXT = """The compact is close. Commit and push whatever is in flight, with the short notes
if they are not saved yet, then keep working through it. The session is not
ending. After the compact, read the notes and carry on."""


def state_path(session):
    """Announce-once state, keyed by session so a later session is not muted by
    an earlier one's warning."""
    safe = "".join(c for c in str(session) if c.isalnum() or c in "-_")[:80]
    return os.path.join(os.path.expanduser("~"), ".claude",
                        ".context-pressure.%s" % (safe or "unknown"))


def run_hook(payload):
    """Full hook behavior. Returns the process exit code: 2 when there is
    something to say (which is how Claude Code surfaces stderr to the session),
    0 otherwise. EVERY failure path returns 0 -- a broken meter must never
    block a session."""
    try:
        m = measure(payload.get("transcript_path") or None)
        if m["status"] not in (WARN, EMERGENCY):
            return 0

        # Every pass is the same: notes at the warning line, a push at the last
        # line. Keyed by pass, so a warning in one never mutes the next.
        stretch = "c%d" % m.get("compactions_seen", 0)
        key = "%s-%s" % (stretch, m["status"])

        sp = state_path(payload.get("session_id"))
        try:
            prev = open(sp).read().strip()
        except OSError:
            prev = ""
        # Escalation speaks; a repeat, or a fall back to warn, stays quiet.
        if prev in (key, "%s-%s" % (stretch, EMERGENCY)):
            return 0
        try:
            os.makedirs(os.path.dirname(sp), exist_ok=True)
            with open(sp, "w") as fh:
                fh.write(key)
        except OSError:
            pass  # unwritable state only costs us a repeat, never silence

        body = EMERGENCY_TEXT if m["status"] == EMERGENCY else WARN_TEXT
        sys.stderr.write("%s\n\n%s\n" % (human(m), body))
        return 2
    except Exception:
        return 0


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--transcript", help="path to the session .jsonl")
    ap.add_argument("--json", action="store_true", dest="as_json")
    ap.add_argument("--hook", action="store_true",
                    help="read Claude Code hook JSON from stdin for the path")
    args = ap.parse_args()

    if args.hook:
        try:
            payload = json.loads(sys.stdin.read() or "{}")
            if not isinstance(payload, dict):
                payload = {}
        except (ValueError, TypeError):
            payload = {}
        if args.transcript:
            payload["transcript_path"] = args.transcript
        return run_hook(payload)

    m = measure(args.transcript)
    print(json.dumps(m, indent=2) if args.as_json else human(m))
    return EXIT[m["status"]]


if __name__ == "__main__":
    sys.exit(main())
