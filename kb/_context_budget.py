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
        # Sam, 2026-12-18 (S839): ride through ONE compact, hand off before the
        # second. "c0" = before any compact, "c1" = after the first, and so on.
        "pass": "c%d" % autocompacts,
        # Sam, 2026-12-23 (S868): a session hands off once, at the warning line of a pass that follows an autocompact.
        "ending": autocompacts >= 1 and status in (WARN, EMERGENCY),
    }


def reply_line(m):
    """The line every reply to Sam opens with (Sam, 2026-12-23): he could not tell whether a session was ending. The
    meter prints it so that no session judges it."""
    if m["status"] == UNKNOWN:
        room = "not measured yet"
    else:
        room = "%d%%" % m["room_left_pct"]
    return "Autocompacts: %d. Room left: %s. **%s**" % (
        m.get("autocompacts", 0), room, "Ending now." if m.get("ending") else "Still working.")


BANNER = {
    WARN: "CONTEXT PRESSURE — checkpoint while you still can",
    EMERGENCY: "CONTEXT EMERGENCY — checkpoint NOW, nothing else",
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

WARN_TEXT = """Open the next reply with the "Ending now." line above, word for word.

Runway is down to about one heavy turn plus one checkpoint. Finish the thought
you are on, then run /checkpoint -- a full one, while it still fits. Tell Sam the
number rather than checkpointing silently; he may want to redirect the runway.

At one checkpoint of runway this escalates to EMERGENCY and the full list no
longer fits."""

EMERGENCY_TEXT = """Open the next reply with the "Ending now." line above, word for word.

EMERGENCY CHECKPOINT -- do this now, before the next substantive tool call.
There is room for roughly ONE checkpoint and nothing else, and a single heavy
turn has been measured at 50,425 tokens, so "one more thing first" can cost the
whole margin.

Write ONLY these four, then commit and push:
  1. docs/session_<N+1>_handoff.md  -- the artifact that makes this session
     recoverable at all. Say in it, explicitly, that this was an EMERGENCY
     checkpoint and list which of the 13 Rule 9 artifacts were NOT refreshed.
  2. docs/reference/lanes/<lane>.md -- only the lanes this run actually moved.
  3. cpl_memory rows for this run's durable, uncaptured learnings.
  4. git commit + push.

Everything else in the Rule 9 list (INDEX rebuild, To-Do feed, pipeline tab,
kb/README, root README, lessons doc, KB notes, vault note) is DEFERRED to the
next session -- which is why the handoff has to name them.

Tell Sam you are doing this and why. Do not ask permission first; a compaction
mid-question loses the answer."""


C0_TEXT = """STILL WORKING: no autocompact yet, so ride through this one (Sam, 2026-12-18, S839).
No checkpoint yet. Commit and push whatever is in flight so the compact cannot
strand it, then keep working. The checkpoint and handoff come at the warning
line after it, before a second autocompact. The session is not ending: keep the
"Still working." line on each reply."""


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

        # First pass (no compact yet): ride through it. Warn is silent; the
        # emergency line only says "push what is in flight". Keyed by pass so
        # the c1 warning still speaks after a c0 announcement, and a warning
        # in one pass never mutes the next.
        first_pass = m.get("autocompacts", 0) == 0
        if first_pass and m["status"] == WARN:
            return 0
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

        if first_pass:
            body = C0_TEXT
        else:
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
