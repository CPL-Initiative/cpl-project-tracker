---
title: Context-pressure hook — install and mechanics
date: 2026-08-29
tags: [reference, tooling, checkpoint, context]
artifacts:
  - kb/_context_budget.py
  - scripts/context-pressure-hook.sh
  - scripts/install-context-hook.ps1
  - scripts/install_prompt_guards.py
  - scripts/check_hooks_live.py
  - tests/context_budget_test.py
  - tests/install_prompt_guards_test.py
related:
  - docs/kb-notes/methodology-context-pressure-is-measurable.md
---

# Context-pressure hook — install and mechanics

PULL-side detail for **`CLAUDE.md` Rule 9a**. The rule carries what a session
cannot know to ask for (that the meter exists, the two thresholds, the emergency
list). This carries what you look up when you actually install it.

## Install

The route depends on where the session is rooted.

**A session rooted at this repo** loads the repo's own `.claude/settings.json`,
which carries the hook as a `PostToolUse` entry beside the two `SessionStart`
hooks:

```json
"PostToolUse": [ { "matcher": "*", "hooks": [
  { "type": "command", "command": "python3 \"$CLAUDE_PROJECT_DIR/kb/_context_budget.py\" --hook" }
] } ]
```

`tests/context_budget_test.py` fails if the entry leaves the file.

**A three-repo cloud session** roots at the parent of the clones and loads
nothing from that file (`scripts/check_hooks_live.py` records the measurement).
There `scripts/install_prompt_guards.py` writes the same hook into the session
root's settings, with an absolute path, beside the approval-prompt guards. The
environment's setup script runs it when the snapshot is built, and
`check_hooks_live.py --fix` adds the meter alone (`--meter-only`) to a root that
lacks it. Since 2026-09-28 it runs on demand, no longer in the opening line, so
a snapshot built before #1712 carries no meter until the setup script's date
line changes and the snapshot rebuilds. The meter grants no permission,
so that repair leaves the guards and the allow list as it found them;
`tests/install_prompt_guards_test.py` pins both. The checker's LIVE line reads
`context meter: yes` once the hook is in place.

⚠️ **Why both.** On 2026-09-11 a 15-hour remote session (385 tool calls, about
1,200 tokens a turn, no single large read) compacted at 785,955 tokens with the
meter never having run once: nothing computed "tokens left" until it was run by
hand afterwards, and Rule 9's commit-count proxy read zero because the handoff
had just been touched inside a PR. The fallback ceiling was right to within 122
tokens; installed, the meter would have warned about ten turns early. Sam:
*"make it so."* The fix that day put the hook in the repo's settings, which
reach a session rooted at the repo and not the three-repo cloud session that
failed. The CLAUDE.md prompt audit found the gap (2026-09-27, finding F1), and
Sam's verdict on its sheet, card 1, added the root install.

**Per machine.** The routes below register the hook at user level on a local
machine. They are harmless beside the others: announce-once is keyed by
session, so two installs do not double-warn.

**Windows** (Sam's machine — Windows PowerShell **5.1**, not 7):

```powershell
cd $env:USERPROFILE\Documents\GitHub\cpl-project-tracker
git checkout main
git pull
powershell -ExecutionPolicy Bypass -File scripts\install-context-hook.ps1
```

Add `-RepoPath C:\path\to\cpl-project-tracker` if the clone is elsewhere. The
script is idempotent: it backs up `settings.json` with a timestamp, **merges**
into any existing `hooks` block, and verifies by running the meter.

**macOS/Linux:**

```bash
cp scripts/context-pressure-hook.sh ~/.claude/context-pressure-hook.sh
chmod +x ~/.claude/context-pressure-hook.sh
```

then add the following to **the CONTENTS of `~/.claude/settings.json`** —
⚠️ **a file to edit, NOT a command to paste into a shell.** Pasted into
PowerShell it errors with *"Unexpected token ':'"*, which is how Sam met it on
2026-08-29:

```json
{ "hooks": { "PostToolUse": [ { "matcher": "*", "hooks": [
    { "type": "command", "command": "~/.claude/context-pressure-hook.sh" }
] } ] } }
```

**Verify either route** with `python3 kb/_context_budget.py`. It should report
YOUR live context. An implausible number means the calibration is wrong, and a
wrong warning is worse than none.

## Why the logic is in Python, not the shell script

The first version did the work in bash with `jq`. Windows has neither, and Git
Bash only sometimes. Worse, **a hook that cannot parse its input fails silently**,
which is indistinguishable from a quiet session — the exact failure the tool
exists to prevent, reintroduced by its own installer.

So `kb/_context_budget.py --hook` holds the measurement, the announce-once state,
the warning text and the fail-soft guarantee. `scripts/context-pressure-hook.sh`
is a two-line wrapper that finds the repo and pipes stdin through; Windows skips
it entirely.

## PowerShell 5.1 traps the installer works around

⚠️ **PowerShell cannot be executed in the agent sandbox**, so the script is
reviewed, not run. Three bugs found by reading it, all 5.1-only:

| Trap | Consequence |
|---|---|
| `ConvertFrom-Json -AsHashtable` is PowerShell **6+** | parameter-binding error on 5.1 |
| `ConvertTo-Json` defaults to `-Depth 2` | silently flattens the nested hooks block to the literal string `System.Object[]` — a corrupted file that still parses as JSON |
| `Set-Content -Encoding UTF8` | emits a BOM, which can break a strict JSON reader |

Also: the pre-flight check must accept exit codes **0, 1, 3 and 4**. The meter
exits 3 at WARN and 4 at EMERGENCY, so rejecting anything `> 1` would refuse to
install for exactly the user who needs it most.

## Behavior

- **PostToolUse**, not UserPromptSubmit: the failure mode is a long agentic run
  with no human turn, which a per-prompt hook sleeps straight through.
- **Announce-once per threshold**, keyed by session id, escalating WARN →
  EMERGENCY. A hook that shouts on every tool call gets tuned out.
- **After each compact the hook prints the footing list, once (2026-12-25, S878).** What to read, COBIx, one line to Sam, then
  Rule 9a's grounding test. A session cannot be relied on to remember a rule it has just lost.
- **Three days of rulings, not seven (S878, with COBIx, #5471).** On 2026-12-25 the last 7 days of `sam_rulings.md` were 72 KB,
  about a tenth of a stretch's working room at each compact; 3 days were 22 KB, and the search covers older ones.
- **A compact never ends a session by itself (Sam, 2026-12-24, S873: *"Change the rule"*; 2026-12-25, S878).** At WARN the hook asks for short notes,
  at EMERGENCY for a push, on every stretch alike, and the work goes on. It replaced S839's hand-off before the second
  compact, which ended a second stretch at about 270K of 378K while a new session starts at about 98K.
- **The first line opens every reply to Sam (2026-12-23, S868; reworded 2026-12-24):** *Not compacted yet*, *Compacted
  once*, *Compacted twice*, then *Compacted 3 times*, each followed by ***Still working.*** A `/compact` a person runs
  does not count. The meter never says a session is ending: Sam ends it, or the work is finished, and the session says so.
- **Fail soft, always** — missing transcript, garbage stdin, meter not found:
  every path exits 0. Exit **2** is what surfaces the message to the session.
- **Self-calibrating**: the ceiling comes from any `compact_boundary` the
  transcript has actually seen (`auto` triggers only — a manual `/compact` is not
  evidence of the automatic ceiling). Before the first one, `KNOWN_COMPACT_AT` supplies the smallest size a real session
  compacted at, then the next once the session is clearly past it.

## What to expect, by effort level

Measured 2026-12-25 from the session records of Sky 867, 873, 876, 877 and 878. **The limit is the same at every effort
level.** Effort sets how soon a session reaches it, and what an hour costs.

| Session | Effort | Length | Cost | Cost an hour |
|---|---|---|---|---|
| Sky 867 | high | 1 h 24 min | $12 | about $9 |
| Sky 873 | medium | 3 h 31 min | $36 | about $10 |
| Sky 876 | high | 1 h 9 min | $27 | about $23 |
| Sky 877 | max | 2 h 53 min | $69 | about $24 |

- **At max effort a compact came every 15 to 36 minutes:** Sky 877's eight fell at 01:52, 02:07, 02:24, 02:39, 02:59, 03:11,
  03:38 and 04:14Z. Three hours at max is about eight compacts, and that is normal.
- **Each compact came between 365,834 and 367,920 tokens,** and the next stretch opened near 180,000, because the rules, the
  notes and the tool lists load again. So a stretch holds about 185,000 tokens of work: keep long output out of it.
- **The session record's own `autocompact_state` is no guide.** Sky 878's read 901,600 while it compacted at 365,851.
- **A different model may have a different limit.** The meter learns it at the first compact; add that figure to
  `KNOWN_COMPACT_AT` with its date.

**What Sky 877 did after its eight compacts** (its transcript, read in full by script): it opened its memory notes every
time, a lane file four times, its own short notes twice, and nothing else on the list twice. It never opened
`sam_rulings.md`. `CLAUDE.md` comes back by itself after a compact (seen in Sky 878). Sam asked *"Ready for checkpoint?"* at
03:35Z and *"Handoff?"* at 04:00Z, typed `/checkpoint` twice, and at 04:23Z asked *"What do I need to do to stop you?"*
The work held up, with three small faults since fixed (#5441, #5463). The footing list and the closing rule answer those two
gaps; a cap on compacts would have answered neither.

## Moved from CLAUDE.md (S778, 2026-12-07)

Rule 9a carried this sentence until COBIx's issue #4310 added the practice bullets; the rule keeps the meter and its three run points.

> It fires as a PostToolUse hook from the repo's settings in a session rooted here, and from the session root where the environment's setup script installed it (`python3 scripts/check_hooks_live.py` reports `context meter: yes` or `NO`). Run the meter yourself at session start, after a long stretch, and before any sign-off.

Rule 9a's opening also carried, verbatim:

> Claude Code writes the exact live context size to the session transcript every turn, and `compactMetadata.preTokens` at every compaction.
