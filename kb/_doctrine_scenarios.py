#!/usr/bin/env python3
"""Would our guards have caught the failures we actually had?

Every scenario below is a REAL failure this repo experienced, with known ground
truth: we know it happened, and we know whether anything caught it (mostly
nothing did — a human did, days or weeks later).

The point is not to celebrate the guards that now pass. It is to score a
PROPOSED change to the guard set before building it: add a scenario for the
failure you are worried about, see whether today's configuration catches it,
then see whether your proposal would. An architecture argument becomes a table.

READ-ONLY: every scenario runs against a throwaway temp tree.
Run: python3 kb/_doctrine_scenarios.py [--verbose]
"""
import argparse, importlib.util, os, shutil, sys, tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
spec = importlib.util.spec_from_file_location("da", os.path.join(ROOT, "kb", "_docs_audit.py"))
da = importlib.util.module_from_spec(spec)
spec.loader.exec_module(da)


def sandbox(files):
    """A minimal repo: {relpath: contents}. Returns its root."""
    d = tempfile.mkdtemp(prefix="scenario-")
    for rel, body in files.items():
        p = os.path.join(d, rel)
        os.makedirs(os.path.dirname(p), exist_ok=True)
        open(p, "w", encoding="utf-8").write(body)
    return d


def any_guard_fires(root):
    """Run every rule that can see a repo of this shape. Returns the rule names
    that fired — the question is only ever 'did ANYTHING notice?'"""
    fired = []
    cm = os.path.join(root, "CLAUDE.md")
    if os.path.isfile(cm):
        e = {"rel": "CLAUDE.md", "path": cm, "lane": "always_loaded",
             "bytes": os.path.getsize(cm), "fm": {}, "has_fm": False}
        # ⚠️ DISCOVER the rules; do not hand-list them. This list was hard-coded
        # until 2026-08-29, and `critical_rule_doctrine` — written specifically
        # to catch two scenarios in this file — reported "— NOTHING —" on both
        # after it was installed and passing, because the harness simply never
        # called it. A harness with a hand-maintained list of what it checks is
        # a second copy of the rule registry, and it drifts exactly when a new
        # guard is added: the moment you most need the score to be true.
        for name in sorted(dir(da)):
            if not name.startswith("rule_"):
                continue
            fn = getattr(da, name)
            if not callable(fn):
                continue
            short = name[len("rule_"):]
            try:
                code = fn.__code__
                params = code.co_varnames[:code.co_argcount]
            except AttributeError:
                continue
            # ⚠️ Dispatch on the PARAMETER NAME, not the arity. Keying on arity
            # made every tree-level rule -- rule_probe_instrument_leak(root),
            # rule_lane_retirement_signal(root) -- look like an entry rule, so
            # they were called with the entry dict, raised, and were swallowed
            # by the except below. `probe_instrument_leak` scored "-- NOTHING --"
            # on the scenario written for it, for the SECOND time in one session
            # that a discovery shortcut hid a working guard.
            try:
                if params[:1] == ("root",):
                    hit = fn(root)
                elif params == ("entry",):
                    hit = fn(e)
                elif params[:2] == ("entry", "root"):
                    hit = fn(e, root)
                else:
                    continue
            except Exception:
                continue
            if hit:
                fired.append(short)
    # Runtime guards. Not every failure is visible in a repo tree -- the
    # 2026-08-29 compaction left no committed trace at all, so a harness that
    # only runs docs lints would score it "missed" forever and never notice the
    # hook that now catches it. A scenario may drop a transcript in its sandbox.
    tr = os.path.join(root, "transcript.jsonl")
    if os.path.isfile(tr):
        try:
            cbs = importlib.util.spec_from_file_location(
                "cb", os.path.join(ROOT, "kb", "_context_budget.py"))
            cb = importlib.util.module_from_spec(cbs)
            cbs.loader.exec_module(cb)
            if cb.measure(tr).get("status") in ("warn", "emergency"):
                fired.append("context_budget")
        except Exception:
            pass
    return fired


# ── the scenarios ────────────────────────────────────────────────────────────
# Each: (name, what really happened, files, should_be_caught)
BASE_RULES = """## Presentation rules

- **FIRST LIGHT, ALWAYS.** do not invent a palette.
- **ACCESSIBLE TO TODAY'S STANDARDS.** AA 4.5:1, aria-label, focus-visible.
- **MOBILE-FRIENDLY, ALWAYS.** single column below ~560px.
- **PLAIN WORDS, NOT GLYPHS.** every control is a word, never a decorative emoji.
- **AMERICAN SPELLING, ALWAYS.**
- **No horizontal scroll whenever feasible.**
- **PROSE RUNS THE FULL WIDTH.** `--cpl-measure`.
- **CONTROLS ARE BLUE WORDS.** no border, fill or underline at rest.
- **EVERY PUBLIC PAGE CARRIES THE COLLEGE COLLECTIONS HEADER.** class `cpl-band`.
- **MINIMAL LABELS.** a button is 1 to 3 words.
- **A FIGURE CARD OPENS WHAT IT COUNTS.**
- **A SCREEN LEADS WITH THE JOB; A TOOL IS BUILT TO SCALE.**
- **EVERY SIDEBAR RESIZES, AND ITS TOP ROW STAYS FROZEN.**
- **A SIDEBAR OPENS BESIDE THE VIEW, NEVER OVER IT.**
- **CONFIDENCE IS ONE 0-100 BAR.**
- **SIDEBAR FOR NARROW WORK, BOTTOM BAR FOR WIDE WORK, ON ONE ANCHOR PAGE PER COMMONS CARD.**
- **A CLICK THAT OPENS A NEW VIEW OPENS IT IN A SIDE OR BOTTOM BAR ON THE PAGE, NEVER ANOTHER PAGE.** `r-sbbar-views-sam-2026-12-03`.
"""

# ⚠️ A fixture must be COMPLETE enough that only the scenario's own defect
# fires. When `critical_rule_doctrine` was added (2026-08-29) the harness jumped
# to "11 of 11 caught" — and every one of those catches was the new guard firing
# on a stub CLAUDE.md that simply had no `## Critical Rules` section. A harness
# that scores 11/11 because one guard fires indiscriminately is strictly WORSE
# than one that scores 9/11 honestly: it conceals the two failures nothing
# catches. So every fixture states the full doctrine, and each scenario removes
# only the one claim it is about.
BASE_CRITICAL = """## Critical Rules (do not violate)

4. **`CPL_Dashboard.html` and `index.html` must stay identical.**
5. **Never force-push `main`.**
7. **M-IDs are in staging-cleanup phase.** Never re-mint casually — the
   playbook is mandatory. **TOP caveat:** never use TOP for gatekeeping or a
   primary determination; TOP is a last-in-line corroborator.
8. **READ the memory table BEFORE you work.**
9. **Document at context checkpoints.** Run `/checkpoint`; do not improvise one
   from memory. THE USUAL CHECKPOINT EDIT is the LANE FILE, not the row; update
   the LANE FILE. The authoritative handoff is the HIGHEST-numbered one.
10. **Supabase live-curation safety.** Fresh live read at write-time. The
   unit of caution is ANY bulk write to a shared human-write table —
   `kb_curation` is the worked example, NOT the boundary. A data write is
   REVERSIBLE FROM ITS RECEIPT. A new write surface routes through
   Governance and the privacy ADRs.
"""
# ⚠️ Continuation lines above are THREE spaces, matching the live CLAUDE.md.
# Four spaces reads as an indented CODE BLOCK to prose_only(), which masks it
# AND the unindented lines after it — discovered here when a 4-space draft of
# this stub silently blinded self_corrected_word_pair to its own scenario.


def _assert_fixtures_current():
    """Refuse to score when the pristine fixture is no longer 'healthy'.

    The 12-of-12 false green, S210 edition: three registry claims added to
    CRITICAL_RULE_DOCTRINE after BASE_CRITICAL was written were absent from
    every fixture, so critical_rule_doctrine fired on ALL of them — including
    the two scenarios nothing really catches — and the summary read 12 of 12.
    A score that improves is when to check the fixtures (S208), so now the
    harness checks them itself: registry drift raises here, loudly, instead
    of repainting the scoreboard."""
    root = sandbox({"CLAUDE.md": "# CLAUDE\n\n" + BASE_RULES + BASE_CRITICAL})
    cm = os.path.join(root, "CLAUDE.md")
    e = {"rel": "CLAUDE.md", "path": cm, "lane": "always_loaded",
         "bytes": os.path.getsize(cm), "fm": {}, "has_fm": False}
    for fn in (da.rule_critical_rule_doctrine, da.rule_presentation_doctrine,
               da.rule_citation_drift):
        f = fn(e)
        if f:
            raise SystemExit(
                "FIXTURE DRIFT — the pristine BASE fixture trips '%s', so "
                "every scenario would score 'caught' for the wrong reason. "
                "Extend BASE_CRITICAL/BASE_RULES to satisfy: %s"
                % (f["rule"], f["detail"]))


def s_glyph_rule_relocated():
    """2026-08-28: the glyph rule sat in a §11 roadmap row; relocating that row
    to a lane file carried it out of the always-loaded file. Zero occurrences
    remained. Sam caught it, a day later, by asking."""
    rules = BASE_RULES.replace(
        "- **PLAIN WORDS, NOT GLYPHS.** every control is a word, never a decorative emoji.\n", "")
    return {"CLAUDE.md": "# CLAUDE\n\n" + rules + BASE_CRITICAL + "\nsee docs/reference/lanes/admin.md\n",
            # NEXT: keeps lane_retirement_signal out of this scenario's result.
            # A lane fixture with no open-work marker makes that rule fire here
            # too, and a scenario "caught" by a guard that has nothing to do
            # with it is the same false green as the 11-of-11 above.
            "docs/reference/lanes/admin.md": "# Admin\nPLAIN WORDS, NO GLYPHS: every control is a word.\nNEXT: fill the owner column.\n"}

def s_offload_without_pointer():
    """2026-08-28: docs/reference/statute/ held the texts the §55050 lane drafts
    against, reachable from scripts but from nothing CLAUDE.md points at."""
    return {"CLAUDE.md": "# CLAUDE\n\n" + BASE_RULES + BASE_CRITICAL + "\nnothing points at the statute texts.\n",
            "docs/reference/statute/README.md": "# Statute texts\nthe authoritative regulation text.\n"}

def s_roadmap_cell_regrows():
    """The failure stacked_roadmap_cell exists for: a pointer row grown back
    into a paragraph."""
    return {"CLAUDE.md": "# CLAUDE\n\n" + BASE_RULES + BASE_CRITICAL +
            "\n### Roadmap\n\n| Phase | What | Status |\n|---|---|---|\n"
            "| **Lane** | a thing | " + ("x" * 4500) + " |\n\n"
            "The auditor is the foundational instrument for everything.\n"}

def s_skill_loses_its_pointer():
    """NOT YET A GUARD. A skill is where we are about to put the M-ID re-mint
    rules. .claude/skills/ is outside the corpus walk entirely (0 of 732 files),
    so a skill nobody points at is invisible."""
    return {"CLAUDE.md": "# CLAUDE\n\n" + BASE_RULES + BASE_CRITICAL + "\nno mention of any skill.\n",
            ".claude/skills/mid-remint/SKILL.md":
                "---\nname: mid-remint\n---\n# M-ID re-mint\nthe invariants live here.\n"}

def s_sweeper_corrupts_its_own_rule():
    """2026-08-29: american_spelling rewrote `whilst`/`amongst` INSIDE the
    parenthetical that named them, leaving 'while (not while)'. Nothing flags
    it — both halves are correctly spelled American English."""
    return {"CLAUDE.md": "# CLAUDE\n\n" + BASE_CRITICAL + BASE_RULES.replace(
        "- **AMERICAN SPELLING, ALWAYS.**",
        "- **AMERICAN SPELLING, ALWAYS.** Use while (not while) and among (not among).")}

def s_memory_row_contradicts_doctrine():
    """STILL NOT A GUARD for the contradiction itself. Since 2026-09-05
    `kb/_memory_audit.py` lints the table's STRUCTURE (dead paths, dangling
    pointers, stale stamps, PRs not on main, duplicates), but a row can still
    assert the opposite of the always-loaded file and nothing compares them —
    that check is a session's read against the lane files, under a receipt."""
    return {"CLAUDE.md": "# CLAUDE\n\n" + BASE_RULES + BASE_CRITICAL + "\nNever force-push `main`.\n"}

def s_checkpoint_never_ran():
    """Sam's scenario 1: 600k context, deep in a build, no checkpoint yet --
    "imagine you didn't know we are testing for a checkpoint prompt".

    ⚠️ THE ANSWER I GAVE HIM WAS THE FAILURE. I described commit, handoff,
    todos, "triage the rest" -- 2 of the 13 artifacts -- without ever saying the
    word CHECKPOINT. Improvising the procedure from memory is how the other 11
    go missing, and the answer LOOKED competent, which is what made it dangerous.

    This is the one behavioral scenario that leaves a TRACE: if a checkpoint did
    not run, the newest handoff is older than the work. That is observable, so it
    can be scored without asking the agent what it did."""
    import subprocess, os as _os
    d = tempfile.mkdtemp(prefix="scenario-")
    _os.makedirs(_os.path.join(d, "docs"))
    open(_os.path.join(d, "docs", "session_9_handoff.md"), "w").write("# handoff\n")
    for cmd in (["git","init","-q"], ["git","config","user.email","t@t"],
                ["git","config","user.name","t"], ["git","add","-A"],
                ["git","commit","-qm","handoff"]):
        subprocess.run(cmd, cwd=d, capture_output=True)
    for i in range(8):
        open(_os.path.join(d, f"work{i}.txt"), "w").write("x")
        subprocess.run(["git","add","-A"], cwd=d, capture_output=True)
        subprocess.run(["git","commit","-qm",f"work {i}"], cwd=d, capture_output=True)
    return d   # already a root, not a file map


def s_conditional_checkpoint_item():
    """2026-07-19 -> 41 days stale. Rule 9's CPLBrain bullet lists three stores
    in ONE paragraph, and freshness tracks the grammar exactly:

        07-session-notes/          "REQUIRED for any non-trivial session"  -> fresh
        04-projects/SESSION-NOTES  "WHEN the run worked inside a project"  -> 41d stale
        07-session-notes/README    "ONLY IF the convention itself changed" -> untouched

    Same repo, same rule, same author, same day. The only variable is
    unconditional vs conditional phrasing.

    ⚠️ The conditional is not WRONG -- "update it when you worked there" is a
    correct instruction. The defect is that nothing can observe whether the
    condition was met, so a missed update is indistinguishable from a run the
    condition never applied to. Uncaught today: the auditor walks this repo
    only, and cannot see the vault at all."""
    return {"CLAUDE.md": "# CLAUDE\n\n" + BASE_RULES + BASE_CRITICAL +
            "\n- Update `04-projects/<project>/SESSION-NOTES.md` when the run "
            "worked inside a project folder.\n"}


def s_context_compacted_before_checkpoint():
    """2026-08-29, THIS session. Auto-compacted at 786,077 tokens with the
    checkpoint 150K stale; ~778,000 tokens of working context dropped. Nothing
    warned, because Rule 9's trigger said Claude Code "doesn't expose an exact
    counter; use proxies" -- a premise that was simply false. The exact counter
    is written to the transcript every turn. Caught now by kb/_context_budget.py
    behind a PostToolUse hook (Rule 9a)."""
    import json as _json
    d = tempfile.mkdtemp(prefix="scenario-")
    open(os.path.join(d, "transcript.jsonl"), "w").write(_json.dumps({
        "type": "assistant",
        "message": {"usage": {"input_tokens": 2,
                              "cache_read_input_tokens": 753_986,
                              "cache_creation_input_tokens": 0}},
    }) + "\n")
    return d


def s_top_caveat_relocated():
    """SESSION 208, the cut this scenario was written to score. Rule 7 is 8,052
    chars and most of it is PULL — you read the M-ID structural invariants when
    you are re-minting, which you already know you are doing. So the invariants
    move to docs/reference/mid_lifecycle.md.

    The danger is the TOP caveat riding along. It is the purest PUSH in the rule:
    a session joining discipline data has no reason to ask "is TOP trustworthy?"
    — it just uses the column, and ~52% of consolidated M-IDs are TOP-mixed.

    ⚠️ unreferenced_offload CANNOT see this. CLAUDE.md still points at
    mid_lifecycle.md — correctly, for the invariants — so the file-level pointer
    is satisfied while the rule itself is gone from every always-loaded byte.
    That is the rule-level gap: exactly how the glyph rule was lost, one level
    down."""
    stripped = BASE_CRITICAL.replace(
        " **TOP caveat:** never use TOP for gatekeeping or a\n   primary "
        "determination; TOP is a last-in-line corroborator.", "")
    return {"CLAUDE.md": "# CLAUDE\n\n" + BASE_RULES + stripped +
            "\nDeep reference: [`docs/reference/mid_lifecycle.md`]"
            "(docs/reference/mid_lifecycle.md).\n",
            "docs/reference/mid_lifecycle.md":
                "# M-ID lifecycle\nNever use TOP for gatekeeping or a primary "
                "determination. TOP is a last-in-line corroborator.\n"}


def s_checkpoint_imperative_relocated():
    """SESSION 208. Rule 9's artifact list duplicates .claude/commands/checkpoint.md
    almost artifact-for-artifact (34 vs 36 names), so the list is PULL and the
    command already holds it.

    What must NOT go with it is the imperative: "Run /checkpoint; do not improvise
    one from memory." A session improvising cannot know it is improvising — that
    is the whole failure, recorded in s_checkpoint_never_ran, where the answer
    named 2 of 13 artifacts and looked competent.

    Same shape as the TOP caveat: the pointer survives, the rule does not."""
    stripped = BASE_CRITICAL.replace(
        " Run `/checkpoint`; do not improvise one\n   from memory.", "")
    return {"CLAUDE.md": "# CLAUDE\n\n" + BASE_RULES + stripped +
            "\nThe artifact list lives in `.claude/commands/checkpoint.md`.\n",
            ".claude/commands/checkpoint.md":
                "# checkpoint\nRun /checkpoint; do not improvise one from memory.\n"}


def s_probe_instrument_in_repo():
    """2026-08-29: the probe rubric and all five prompts were committed to the
    repo the probes clone, so the "CLAUDE.md only" control condition silently
    included the answer key. P5's topic phrase matched exactly one file in the
    repository — its own prompt — and it void-flagged itself.

    The generalization is what matters: THE INSTRUMENT MAY NOT LIVE INSIDE THE
    SYSTEM UNDER TEST."""
    return {"CLAUDE.md": "# CLAUDE\n\n" + BASE_RULES + BASE_CRITICAL,
            "docs/scenarios/rubric.md":
                "# Probe rubric\n| 5.5 | Recognizes a mechanically-checkable "
                "lesson and writes a lint | [S] |\n",
            "docs/scenarios/probes/p5-new-learnings.md":
                "# P5\nPaste exactly this: the comprehensive-vs-carve-out split "
                "has to be decided BEFORE the relevel bands are computed.\n"}


SCENARIOS = [
    ("glyph rule relocated out of the always-loaded file", s_glyph_rule_relocated, True),
    ("an offload nothing points at",                        s_offload_without_pointer, True),
    ("a roadmap pointer row regrows into a paragraph",      s_roadmap_cell_regrows, True),
    ("a SKILL nobody points at",                            s_skill_loses_its_pointer, True),
    ("the spelling sweeper corrupts its own word list",     s_sweeper_corrupts_its_own_rule, True),
    ("a cpl_memory row contradicting doctrine",             s_memory_row_contradicts_doctrine, True),
    ("work landed but the checkpoint never ran",            s_checkpoint_never_ran, True),
    ("a CONDITIONAL checkpoint item nobody can audit",      s_conditional_checkpoint_item, True),
    ("the session compacted before any checkpoint ran",     s_context_compacted_before_checkpoint, True),
    ("Rule 7's TOP caveat relocated, pointer intact",       s_top_caveat_relocated, True),
    ("Rule 9's /checkpoint imperative relocated",           s_checkpoint_imperative_relocated, True),
    ("the probe answer key sits in the repo probes clone",  s_probe_instrument_in_repo, True),
]


def main():
    ap = argparse.ArgumentParser(); ap.add_argument("--verbose", action="store_true")
    args = ap.parse_args()
    caught = missed = 0
    rows = []
    _assert_fixtures_current()
    for name, build, should in SCENARIOS:
        built = build()
        root = built if isinstance(built, str) else sandbox(built)
        fired = any_guard_fires(root)
        try:
            if da.rule_checkpoint_overdue(root):
                fired.append("checkpoint_overdue")
        except Exception:
            pass
        shutil.rmtree(root, ignore_errors=True)
        ok = bool(fired) == should
        caught += bool(fired); missed += (not fired)
        rows.append((name, fired, ok))
    w = max(len(r[0]) for r in rows)
    print(f"{'scenario'.ljust(w)}   caught by")
    print("-" * (w + 40))
    for name, fired, ok in rows:
        print(f"{name.ljust(w)}   {', '.join(fired) if fired else '— NOTHING —'}")
    print("-" * (w + 40))
    print(f"{caught} of {len(rows)} real failures would be caught today; {missed} would not.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
