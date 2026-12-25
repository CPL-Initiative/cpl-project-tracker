#!/usr/bin/env python3
"""
kb/_context_budget.py + scripts/context-pressure-hook.sh — the compact warning.

WHY THIS TEST EXISTS
--------------------
On 2026-08-29 this session auto-compacted at 786,077 tokens with a checkpoint
150K tokens stale. Nothing warned, because Rule 9's trigger said "Claude Code
doesn't expose an exact counter; use proxies" — a condition nothing can
observe, and the same defect that left `04-projects/` 41 days stale behind
"when the run worked inside a project folder".

The claim was false. Claude Code writes the exact counter to the transcript
every turn, and writes `compactMetadata.preTokens` at every compaction. The
meter reads it. This test pins the three ways that could quietly stop being
true:

  1. **A threshold that fires too late is the original bug.** The regression
     check replays the REAL context values from 2026-08-29 and asserts the
     warning arrives with at least two checkpoints of runway — not that it
     arrives at all. A warning at 780K would "pass" a naive test and still lose
     the session.

  2. **A threshold that fires too early gets tuned out**, which is its own kind
     of not-firing. So it must stay quiet at 633,409 — the point where Sam had
     just asked for a checkpoint and got one.

  3. **Announce-once must not become announce-never.** The state file that stops
     the hook shouting on every tool call is one typo away from suppressing the
     escalation to EMERGENCY too.

The hook is driven through its PYTHON entry point, not the .sh wrapper: that is
the implementation on every platform, and Sam's Windows machine never runs the
shell script at all.

Run: `python3 tests/context_budget_test.py` (also a CI step in
.github/workflows/js-tests.yml).
"""
import json
import os
import shutil
import subprocess
import sys
import tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
METER = os.path.join(ROOT, "kb", "_context_budget.py")

CHECKS = []


def check(name, ok, why=""):
    CHECKS.append((name, bool(ok), why))


def transcript(path, context, boundaries=()):
    """A minimal transcript: optional compact_boundary lines, then a usage row.
    Order matters — the meter must take the NEWEST usage row, so a boundary
    written before it must not be mistaken for the live size."""
    with open(path, "w") as fh:
        for pre, trigger in boundaries:
            fh.write(json.dumps({
                "type": "system", "subtype": "compact_boundary",
                "compactMetadata": {"trigger": trigger, "preTokens": pre},
            }) + "\n")
        fh.write(json.dumps({
            "type": "assistant",
            "message": {"usage": {
                "input_tokens": 2,
                "cache_read_input_tokens": context - 2,
                "cache_creation_input_tokens": 0,
                "output_tokens": 10,
            }},
        }) + "\n")
    return path


def meter(path):
    r = subprocess.run([sys.executable, METER, "--transcript", path, "--json"],
                       capture_output=True, text=True, cwd=ROOT)
    try:
        return r.returncode, json.loads(r.stdout)
    except ValueError:
        return r.returncode, {}


def run_hook(home, path, session):
    """Drive the hook the way Claude Code does: JSON on stdin, decisions from
    the exit code, message on stderr. Targets the PYTHON entry point, which is
    the implementation -- the .sh is a wrapper and Windows skips it entirely."""
    payload = json.dumps({"transcript_path": path, "session_id": session})
    env = dict(os.environ, HOME=home, USERPROFILE=home)
    r = subprocess.run([sys.executable, METER, "--hook"], input=payload,
                       capture_output=True, text=True, env=env, cwd=ROOT)
    return r.returncode, r.stderr


def _report():
    passed = 0
    for name, ok, why in CHECKS:
        print(("  ok  " if ok else "FAIL  ") + name
              + (("\n        > " + why) if (not ok and why) else ""))
        if ok:
            passed += 1
    print("\ncontext_budget_test.py: %d/%d checks passed" % (passed, len(CHECKS)))
    return 0 if passed == len(CHECKS) else 1


tmp = tempfile.mkdtemp()
try:
    # ---- (1) thresholds ---------------------------------------------------
    code_ok, m_ok = meter(transcript(os.path.join(tmp, "a.jsonl"), 400_000))
    code_w, m_w = meter(transcript(os.path.join(tmp, "b.jsonl"), 700_000))
    code_e, m_e = meter(transcript(os.path.join(tmp, "c.jsonl"), 760_000))
    check("(1a) comfortable context is 'ok' / exit 0",
          code_ok == 0 and m_ok.get("status") == "ok")
    check("(1b) a heavy-turn-plus-checkpoint of runway warns / exit 3",
          code_w == 3 and m_w.get("status") == "warn")
    check("(1c) one checkpoint of runway is an emergency / exit 4",
          code_e == 4 and m_e.get("status") == "emergency")

    # ---- (2) self-calibration --------------------------------------------
    _, m_cal = meter(transcript(os.path.join(tmp, "d.jsonl"), 300_000,
                                [(500_000, "auto")]))
    check("(2a) an observed auto-compaction overrides the fallback ceiling",
          m_cal.get("limit") == 500_000,
          "hard-coding 786,077 as truth breaks on a different model/config")
    _, m_two = meter(transcript(os.path.join(tmp, "e.jsonl"), 300_000,
                                [(600_000, "auto"), (500_000, "auto")]))
    check("(2b) multiple observations take the conservative minimum",
          m_two.get("limit") == 500_000)
    _, m_man = meter(transcript(os.path.join(tmp, "f.jsonl"), 300_000,
                                [(200_000, "manual")]))
    check("(2c) a MANUAL /compact is not evidence of the auto ceiling",
          m_man.get("limit") != 200_000,
          "a user compacting early would permanently mis-calibrate the meter")

    # ---- (3) post-compaction reads the newest row, not the peak ----------
    _, m_post = meter(transcript(os.path.join(tmp, "g.jsonl"), 8_000,
                                 [(786_077, "auto")]))
    check("(3) after a compaction the meter reports the SMALL live context",
          m_post.get("used") == 8_000 and m_post.get("status") == "ok",
          "reporting the pre-compaction peak would warn forever after")

    # A hook can run after the boundary is written and before the first turn that follows it (2026-12-22, S864: two
    # seconds apart). The only usage row on file is then the old size, a false emergency that also mutes the real one.
    def gap_transcript(name, turns):
        """turns: ints are usage rows, (pre, trigger) tuples are compact boundaries, in file order."""
        p = os.path.join(tmp, name)
        with open(p, "w") as fh:
            for t in turns:
                fh.write(json.dumps(
                    {"type": "system", "subtype": "compact_boundary",
                     "compactMetadata": {"preTokens": t[0], "trigger": t[1]}} if isinstance(t, tuple)
                    else {"type": "assistant", "message": {"usage": {"input_tokens": t}}}) + "\n")
        return p
    gap_t = gap_transcript("gap.jsonl", [366_840, (367_874, "auto")])
    code_gap, _ = meter(gap_t)
    check("(3b) between a compact and the next turn the size is unknown, not the old size", code_gap == 1)
    _, m_gap = meter(gap_transcript("gap2.jsonl", [366_840, (367_874, "auto"), 179_501]))
    check("(3c) the next turn gives the real size", m_gap.get("used") == 179_501 and m_gap.get("status") == "ok")

    # ---- (4) fail soft ----------------------------------------------------
    empty = os.path.join(tmp, "empty.jsonl")
    open(empty, "w").close()
    code_empty, _ = meter(empty)
    check("(4a) a transcript with no usage rows is unmeasurable, not a crash",
          code_empty == 1)
    # A usage field present and null (seen 2026-11-04): the meter read get()'s default only for a MISSING key and
    # crashed on None, so the hook went silent for the whole session.
    nulls = os.path.join(tmp, "nulls.jsonl")
    with open(nulls, "w") as fh:
        fh.write(json.dumps({"type": "assistant", "message": {"usage": {
            "input_tokens": 5, "cache_read_input_tokens": None, "cache_creation_input_tokens": 200_000,
            "output_tokens": 10}}}) + "\n")
    code_nulls, m_nulls = meter(nulls)
    check("(4c) a null usage field counts as zero, not a crash",
          code_nulls == 0 and m_nulls.get("used") == 200_005, str(m_nulls))
    code_missing, _ = meter(os.path.join(tmp, "nope.jsonl"))
    check("(4b) a missing transcript is unmeasurable, not a crash",
          code_missing == 1)

    # ---- (5) the hook: announce once, escalate once ----------------------
    home = os.path.join(tmp, "home")
    os.makedirs(os.path.join(home, ".claude"))
    # Pass c1 (one auto compact at the fallback ceiling): the hand-off pass.
    C1 = [(786_077, "auto")]
    warn_t = transcript(os.path.join(tmp, "w.jsonl"), 700_000, C1)
    emerg_t = transcript(os.path.join(tmp, "x.jsonl"), 760_000, C1)
    ok_t = transcript(os.path.join(tmp, "o.jsonl"), 400_000, C1)

    c1, e1 = run_hook(home, warn_t, "S")
    c2, _ = run_hook(home, warn_t, "S")
    c3, e3 = run_hook(home, emerg_t, "S")
    c4, _ = run_hook(home, emerg_t, "S")
    c5, _ = run_hook(home, warn_t, "S")
    c6, _ = run_hook(home, ok_t, "S")
    check("(5a) the first warn speaks, with exit 2 so Claude actually sees it",
          c1 == 2 and "CONTEXT PRESSURE" in e1,
          "exit 0 would print into the void")
    check("(5b) a repeated warn stays quiet", c2 == 0)
    check("(5c) warn ESCALATES to emergency", c3 == 2 and "EMERGENCY" in e3)
    check("(5d) the last line says push and keep working, never end",
          "push" in e3 and "not\nending" in e3 and "Ending now" not in e3, e3)
    check("(5e) a repeated emergency stays quiet", c4 == 0)
    check("(5f) falling back to warn does not re-announce", c5 == 0)
    check("(5g) comfortable context is silent", c6 == 0)

    c7, _ = run_hook(home, warn_t, "OTHER-SESSION")
    check("(5h) a different session gets its own warning",
          c7 == 2, "state keyed globally would mute every later session")

    r_garbage = subprocess.run([sys.executable, METER, "--hook"],
                               input="not json", capture_output=True, text=True,
                               env=dict(os.environ, HOME=home, USERPROFILE=home),
                               cwd=ROOT)
    check("(5i) garbage input fails soft", r_garbage.returncode == 0,
          "a broken meter must never block a session")

    # ---- (5c0) a compact never ends a session (Sam, 2026-12-24, S873) ---
    # Every pass is the same: short notes at the warning line, a push at the
    # last line, and the work goes on. It replaced S839's hand-off before the
    # second compact, which cut each second stretch about 110K short.
    w0 = transcript(os.path.join(tmp, "w0.jsonl"), 700_000)
    e0 = transcript(os.path.join(tmp, "e0.jsonl"), 760_000)
    d0, f0 = run_hook(home, w0, "P")
    d1, f1 = run_hook(home, e0, "P")
    d2, _ = run_hook(home, e0, "P")
    check("(5j) before any compact the warning asks for short notes",
          d0 == 2 and "Save short notes" in f0 and "**Still working.**" in f0, f0)
    check("(5k) and the last line says push", d1 == 2 and "push" in f1 and "**Still working.**" in f1, f1)
    check("(5l) the push note speaks once", d2 == 0)
    d3, f3 = run_hook(home, warn_t, "P")
    check("(5m) after a compact the warning speaks again and never ends the session",
          d3 == 2 and "Save short notes" in f3 and "not a hand-off" in f3 and "Ending now" not in f3, f3)
    _, m0 = meter(w0)
    _, m1 = meter(warn_t)
    check("(5n) the meter names the pass", m0.get("pass") == "c0" and m1.get("pass") == "c1")

    g1, _ = run_hook(home, gap_t, "G")
    check("(5o) the hook is silent between a compact and the next turn", g1 == 0)
    g2, h2 = run_hook(home, emerg_t, "G")
    check("(5p) and the real c1 emergency still speaks", g2 == 2 and "EMERGENCY" in h2)
    g3, _ = run_hook(home, transcript(os.path.join(tmp, "w2.jsonl"), 700_000, C1 + C1), "G")
    check("(5q) a c1 emergency does not mute the c2 warning", g3 == 2)

    # ---- (5r) the line that opens every reply (Sam, 2026-12-23, S868) -----
    # He could not tell which compact a session was on. The meter prints the count in words, and no size or count makes
    # it say the session is ending (Sam, 2026-12-24).
    def first_line(path):
        r = subprocess.run([sys.executable, METER, "--transcript", path], capture_output=True, text=True, cwd=ROOT)
        hits = [ln for ln in r.stdout.splitlines() if ln.endswith("**Still working.**")]
        return hits[0] if len(hits) == 1 else r.stdout
    SMALL = [(367_874, "auto")]
    for tag, want, args in (
        ("(5r) before any autocompact, at the last line", "Not compacted yet. **Still working.**", (760_000,)),
        ("(5s) after one, with room", "Compacted once. **Still working.**", (147_000, SMALL)),
        ("(5t) after one, at the warning line, it is still working", "Compacted once. **Still working.**", (258_000, SMALL)),
        ("(5t2) after two, at the last line, it is still working", "Compacted twice. **Still working.**", (360_000, SMALL * 2)),
        ("(5t3) after three", "Compacted 3 times. **Still working.**", (147_000, SMALL * 3)),
        ("(5u) a /compact a person ran is not an autocompact", "Not compacted yet. **Still working.**", (700_000, [(200_000, "manual")])),
    ):
        got = first_line(transcript(os.path.join(tmp, "line.jsonl"), *args))
        check(tag, got == want, got)
    got = first_line(gap_t)
    check("(5v) between an autocompact and the next turn the line still reads", got == "Compacted once. **Still working.**", got)

    # ---- (5w) the limit before a session has compacted (Sky 877 and 878, 2026-12-25) -----
    # Sessions compacted near 367,000 while the fallback said 786,077, so the first warning of a session never fired.
    _, m_first = meter(transcript(os.path.join(tmp, "f1.jsonl"), 260_000))
    check("(5w) a session nearing its first compact is warned", m_first.get("status") == "warn", str(m_first))
    _, m_edge = meter(transcript(os.path.join(tmp, "f2.jsonl"), 367_800))
    check("(5w2) a few thousand past the figure is still the last line, never below zero",
          m_edge.get("status") == "emergency" and m_edge.get("remaining") == 0, str(m_edge))
    _, m_big = meter(transcript(os.path.join(tmp, "f3.jsonl"), 420_000))
    check("(5w3) a session clearly past the small limit assumes the next one",
          m_big.get("limit") == 786_077 and m_big.get("status") == "ok", str(m_big))

    # ---- (5x) after each compact, the footing list, once ------------------
    calm = lambda n: transcript(os.path.join(tmp, "calm.jsonl"), 100_000, SMALL * n)
    x0, _ = run_hook(home, calm(0), "F")
    x1, y1 = run_hook(home, calm(1), "F")
    x2, _ = run_hook(home, calm(1), "F")
    x3, y3 = run_hook(home, calm(2), "F")
    check("(5x) no list before a compact", x0 == 0)
    check("(5x2) one after the first, naming the rules, the notes, COBIx and Sam",
          x1 == 2 and all(w in y1 for w in ("CLAUDE.md", "shared-memory.md", "handoff.md", "sam_rulings", "COBIx", "Tell Sam")), y1)
    check("(5x3) said once, then quiet", x2 == 0)
    check("(5x4) and again after the next compact", x3 == 2 and "just compacted" in y3)

    # ---- (6) REGRESSION: the failure we actually had ---------------------
    # Real context values from session 29f0b5fd, 2026-08-29, which auto-
    # compacted at 786,077 with the checkpoint 150K stale.
    _, at_ckpt = meter(transcript(os.path.join(tmp, "r1.jsonl"), 633_409))
    check("(6a) quiet at 633,409 — Sam had just asked for a checkpoint",
          at_ckpt.get("status") == "ok",
          "crying wolf right after a checkpoint is how a warning gets ignored")

    _, at_warn = meter(transcript(os.path.join(tmp, "r2.jsonl"), 686_967))
    check("(6b) warns at 686,967 — 8 human turns before the real compaction",
          at_warn.get("status") == "warn")
    # The guarantee is a property of the THRESHOLD, not of any sample point:
    # once warned, a session must be able to absorb its worst measured turn and
    # still afford a full checkpoint. 50,425 + 49,723 = 100,148.
    check("(6c) the warn threshold fits a heavy turn AND a full checkpoint",
          at_warn.get("warn_below", 0) >= 50_425 + 49_723,
          "a 100,000 threshold misses this by 336 tokens and still 'passes'")

    _, at_late = meter(transcript(os.path.join(tmp, "r3.jsonl"), 780_941))
    check("(6d) the last pre-compaction turn is a full emergency",
          at_late.get("status") == "emergency"
          and at_late.get("remaining", 1e9) < 49_723)
    # ── (7) the hook is INSTALLED where every session finds it ──
    # 2026-09-11: the meter was right to within 122 tokens of the ceiling and
    # warned nobody, because its only install was per machine and a remote
    # session is a fresh container every time. The repo's own settings carry it
    # now; this fails if it leaves. Recording a rule and having it fire are two
    # events, and an install step is a third.
    with open(os.path.join(ROOT, ".claude", "settings.json")) as fh:
        settings = json.load(fh)
    post = settings.get("hooks", {}).get("PostToolUse", [])
    cmds = [h.get("command", "") for entry in post for h in entry.get("hooks", [])]
    check("(7a) .claude/settings.json carries a PostToolUse hook", bool(post))
    check("(7b) it runs kb/_context_budget.py --hook via $CLAUDE_PROJECT_DIR",
          any("_context_budget.py" in c and "--hook" in c and "$CLAUDE_PROJECT_DIR" in c
              for c in cmds))
    check("(7c) the matcher covers every tool", any(e.get("matcher") == "*" for e in post))

finally:
    shutil.rmtree(tmp, ignore_errors=True)

sys.exit(_report())
