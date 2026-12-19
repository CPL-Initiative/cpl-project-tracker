---
title: "Doctrine provenance — the incidents behind CLAUDE.md's rules"
created: 2026-09-27
updated: 2026-11-14
tags: [reference, doctrine]
kb-status: internal
obsidian-folder: cpl-project-tracker/reference
related:
  - "[[CLAUDE]]"
  - "[[decision_sheets]]"
---

# Doctrine provenance

`CLAUDE.md` states each rule with its reason. This file holds the incidents,
measurements and superseded wordings behind those rules, moved here verbatim by
the 2026-09-27 prompt audit (`kb/prompt_audit/20260927_claude_md_prompt_audit.md`).
Read it when a rule looks wrong, before you reword one, or when you want the
failure a rule prevents. Each entry names the rule and quotes the lines exactly
as `CLAUDE.md` carried them on 2026-09-27, with that version's line numbers.

When you move more text out of `CLAUDE.md`, add it here the same way: under the
rule's name, verbatim, dated. The rule itself stays in `CLAUDE.md`.

Sam's rulings themselves, one dated row each in his words with a link to the
rule each governs: [`sam_rulings`](sam_rulings.md) (`docs/reference/sam_rulings.md`).

## What belongs in this file

*`CLAUDE.md` lines 11–12, as of 2026-09-27:*

> That single test decides where anything goes, and it is the reason this file
> went from 151 KB to under budget on 2026-08-28 without losing a byte:

*`CLAUDE.md` lines 23–24, as of 2026-09-27:*

> [`docs/reference/lanes/`](docs/reference/lanes/). That was **62% of this
> file**.

## Rule 7 — resolve a stored id through kb/alias_chain.py

*`CLAUDE.md` lines 112–118, as of 2026-09-27:*

> alive. Measured 2026-09-05 — welding CR ids read 44% dead directly and **27%**
> through the chain; articulation identities 36% vs **22%**. `kb/alias_chain.py`
> holds the one `ALIAS_MAPS`, the one `resolve` (a map is a *simultaneous
> permutation*: one lookup per map, in order, never iterated within a map) and
> the one era guard; import them, never copy them. The chain was copy-pasted
> once and the copy drifted to 7 maps against 15 under a comment promising
> lockstep — `tests/alias_chain_single_source_test.py` fails that now.

## Rule 8 — read the memory table before you work

*`CLAUDE.md` lines 139–141, as of 2026-09-27:*

> 8. **READ the memory table BEFORE you work — Rule 8 had no query step until
> 2026-08-10.** The very first thing a session does on a workstream, before
> reading the handoff and before touching code:

*`CLAUDE.md` lines 150–156, as of 2026-09-27:*

> ⚠️ **This exists because a session re-derived THREE settled facts in one run
> (2026-08-10) while the answers sat in `cpl_memory` unread** — the `Student`
> grouping counter, the MAP-student-id privacy constraint, and that 537k rows had
> already been assessed. It wrote 8 rows that day and queried the table **zero**
> times. The playbook is literally named *auto-write-at-checkpoint*; nothing ever
> said read. Sam's own framing applies: Rule 8 is **ingest**, sessions are
> **query** — and the memory table only ever got the ingest half.

### The human-sourced row that a session superseded (moved here 2026-11-05)

*`CLAUDE.md` Rule 8, second paragraph, as it read from 2026-08-10 to 2026-11-05:*

> On 2026-08-08 Sam said *"Sierra only lives in COBY for now"*; a later session read
> the code (three callers, one shared function) and marked that row `superseded`.
> Both were true — his claim was about **where the widget is deployed**, the code
> finding about **what it calls** — but the fact left the default view, and he had
> to say it again on 2026-08-10.

The rule that stays in `CLAUDE.md`: supersede a human-sourced row only by saying so
explicitly, or file a new row and flag the conflict.

## Rule 9 — the checkpoint trigger

*`CLAUDE.md` lines 173–187, as of 2026-09-27:*

> ⚠️ **THE TRIGGER WAS UNREACHABLE WITHOUT A CHECKPOINT — Sam, 2026-09-09:
> *"you have not prompted me for a checkpoint per our rules… the rule has been
> demoted or is now buried."*** `checkpoint_overdue` is computed ONLY by the
> lint, and the only instruction to run the lint is step 0 of `/checkpoint`, so
> the signal that you are overdue fired only once you were already
> checkpointing. It is two git commands — run them at session start, after a
> long stretch, and before any sign-off, and **RUN `/checkpoint` above 6** —
> run it, never offer it (his later ruling, same day):
>
> H=$(ls docs/session_*_handoff.md | sort -V | tail -1)
> git rev-list --count $(git log -1 --format=%H -- "$H")..HEAD
>
> ⚠️ Rule 9's ORIGINAL trigger (*"roughly every ~100K tokens… use proxies"*)
> was unactionable and false (9a: it is on disk). **Twice the trigger has been
> the broken part, not the rule.**

## Rule 9 — run /checkpoint, do not improvise one

*`CLAUDE.md` lines 189–194, as of 2026-09-27:*

> ⚠️ **Run `/checkpoint`; do not improvise one from memory.** Asked to describe
> one under pressure on 2026-08-29 I named 2 of its 13 artifacts and hand-waved
> the rest, and it looked competent. **The artifact list is the checkpoint
> command, not this file** — all 13, none optional:
> [`.claude/commands/checkpoint.md`](.claude/commands/checkpoint.md) is the
> authority.

## Rule 10 — Supabase live-curation safety

*`CLAUDE.md` lines 268–274, as of 2026-09-27:*

> breaks the cron. Six definer functions that truncate live tables were
> internet-reachable this way (2026-08-19); `tests/supabase_function_grants_test.py`
> lints it now. (c) The sandbox cannot reach
> `*.supabase.co` — all Supabase access goes through the MCP tools.
> (Promoted 2026-07-10 from the rotating handoff "Safety patterns" blocks —
> these are standing production-safety orders, not session lore. Worked
> examples: `docs/kb-notes/playbook-trail-crew-method-magic-audit.md`.)

## American spelling

*`CLAUDE.md` lines 292–294, as of 2026-09-27:*

> span** — bare, the sweeper rewrites it (this list read `while (not while)`
> for weeks). **Rendered UI text
> first**, then docs, then comments. Enforced by `american_spelling` in `kb/_docs_audit.py`.

## Funding vocabulary — awaiting measurement

*`CLAUDE.md` lines 323–325, as of 2026-09-27:*

> metric reads **awaiting measurement** — ⚠️ this line said *"no data yet"* until
> 2026-09-13, when his positive-first ruling BANNED that exact phrase, so the
> doctrine file was instructing the words its own guard rejects. "Advancing the

## House voice — state it positively

*`CLAUDE.md` lines 362–365, as of 2026-09-27:*

> are not saying. Declare the thing. ⚠️ **This NARROWS the older rule that
> survives beside it** — a genuine misreading may still be closed off, once,
> where the reader would otherwise land on it; the ban is on the reflex, which
> had become the house tic. Scope matches the mannerly-language rule: outward

## Section headings

*`CLAUDE.md` line 403, as of 2026-09-27:*

> ## Working with the MAP team (added Session 120, 2026-08-05)

*`CLAUDE.md` line 470, as of 2026-09-27:*

> - **Call the effort level (added Session 128, 2026-08-08).** At the top of a

*`CLAUDE.md` line 662, as of 2026-09-27:*

> ## Engineering & UI practices (added Session 32, 2026-06-04)

*`CLAUDE.md` line 691, as of 2026-09-27:*

> ## Obsidian vault wiring (added Session 11, 2026-05-27)

## Decision sheets — always

*`CLAUDE.md` lines 453–455, as of 2026-09-27:*

> waiting on him, never held back for a quorum. ⚠️ **An "always" a session has
> to remember is not one**: the asks had scattered into eleven lane files'
> NEEDS-SAM blocks and only ONE reached §11, so

The same history is told at length in `CPLBrain/decision-sheets/decision_sheets.md`, *Why it audits itself*.

## Presentation rules — the guard

*`CLAUDE.md` lines 590–592, as of 2026-09-27:*

> ⚠️ **Recording a rule and having it fire are two events** — these kept scattering,
> and one was carried out of this file entirely by a relocation.
> `presentation_doctrine` in `kb/_docs_audit.py` fails if any of them leaves.

## Accessibility — verify with npm run a11y

*`CLAUDE.md` lines 614–616, as of 2026-09-27:*

> NOTHING here**: jsdom returns zeroes for every rectangle, so 299 green suites
> sat beside a masthead painting 240px of one cluster over another. Run it
> before you ship a view; add a view in `a11y.config.js`, not a new script.

The same incident is told in [`/a11y-pass`](../../.claude/commands/a11y-pass.md).

## Plain words, not glyphs — the removed marks and the 26 kept

*`CLAUDE.md` lines 649–658, as of 2026-09-27:*

> - ⚠️ **THE THREE APPROVED EXCEPTIONS ARE GONE — REMOVED, NOT RECOLORED** (Sam,
> 2026-09-09). 📋 To-Do · 🧭 guidance · ⚖️ Governance: all six rendered sites
> deleted, because *if any are crucial* is a CONDITION and none was — each
> already had its word beside it. **Do not restore a mark here.** Sweep:
> [`/a11y-pass`](.claude/commands/a11y-pass.md).
> - ✅ **THE SWEEP IS CLOSED AT 26 (Sam, 2026-09-09: *"Keep all 26 glyphs as is
> for now."*)** — Star designations, `✕`, `✎`, `⛔`, `⚠`, copy, and arrows that
> carry sequence. ⚠️ **RULED, not pending — do not sweep them**; none is an
> emoji. Clearing one repeats the `⇄` error: a mark Sam chose in July, removed
> on a plain-words reading, caught only by its own test.


## Moved from CLAUDE.md (S760, 2026-12-01)

Verbatim, as `CLAUDE.md` carried it until S760 trimmed it under its 60,000-byte budget. `CLAUDE.md` keeps the
short rule and a link here.

### Call the effort level, as CLAUDE.md carried it

- **Call the effort level.** At the top of a
  substantive piece of work, say in one line whether it warrants ultracode /
  multi-agent fan-out and why — don't make the user guess a dial they have no
  way to calibrate. **The governing test is whether a hit is cheap to verify**
  (Sam's refinement, 2026-08-08, from *"sometimes better to be lucky than smart"*):
  fan-out is **manufactured luck** — more draws raise the odds one lands — and luck
  only pays when you can recognize the hit. A bug reproduces; a suppressed cell
  either is or isn't recoverable by subtraction; **fan out there** (the usual
  shape of MISS-risk: many files, audits, unknown-size discovery). A definition or
  a naming call has nothing to score candidates against, so **stay single-threaded
  and think harder** (WRONG-risk). A majority among agents is not evidence — it
  regresses toward the most common intuition, which is what fails on a
  counter-intuitive problem (*too many cooks… chasing our tails endlessly*).
  Before either, **check whether this repo has already answered it**: the best
  catches of recent sessions came from re-reading a committed note. Human-facing version:
  `docs/working_with_claude_code.md` §9.

### The pointer rule and the cpl_memory budget, as CLAUDE.md carried them

**Doctrine must never be relocated into `cpl_memory`.** Its briefing budget
is 17,951 chars against ~85,500 of verified rows — **about 21% fits** — so a
rule placed there can be present and silently unread, which is strictly worse
than a large `CLAUDE.md` that at least loads completely.

**The pointer is the safety mechanism, not a courtesy.** A pulled store you
were never told exists is the same as no store — the failure Rule 8 was written
for, where a session re-derived three settled facts already written down. When
you move something out of this file, leave the line that says it is out there.

## Moved from CLAUDE.md (S778, 2026-12-07)

Critical Rule 2 (the CSS-injection idempotency guard), its last two sentences, verbatim:

> Before this guard existed, 34 copies (~6,500 lines) had piled up. See PR #4.

Critical Rule 1, the cron ladder it named: `17 6`/`17 9`/`17 12 * * *` = 06:17/09:17/12:17 UTC (also in `pipeline_reference`).

Critical Rule 6, its second sentence, verbatim:

> Two schedulers racing to push to `main` caused the messy commit chain on 2026-04-19.

The decision-sheet bullet's parenthetical, verbatim: Mechanics (the reply-chip injector, `capabilities: {db: {}}`, the `replies` collection, where the file lives, the worked example) are PULL, in the vault.

## Moved from CLAUDE.md (S840, 2026-12-19)

`CLAUDE.md` was 62,589 bytes against its 60,000 budget (`always_loaded` in `kb/_docs_audit.py`). These passages are
PULL: Sam's verbatim words behind rules that stay in `CLAUDE.md`, and mechanics a session reads only once it is already
building a sheet, writing a checkpoint or starting a night run. Each is verbatim, and `CLAUDE.md` keeps the rule or a
pointer here.

### Decide, carry out, record: Sam's 2026-11-10 words

> *"These decision should be made by you without needing my confirmation and
> just stored as decisions either of us or cobix can look up if needed. you
> could always confer with cobix on them, but we should not slow down with all
> these decision sheets which are generally pro-forma approved by me."* Make

### the sheet as the record: Sam's words

> open and revise (*"a record of your decisions that i can access when needed
> and revise if needed"*). **The ask test

### the ask test: Sam's words (2026-11-16, relayed by COBIx on #3358)

> *"it's better for sky
> with your collaboration to pick a side when ambiguity is the current state, run with it, and I will see how it
> looks when I can see it in action."* File

### Pick a lane: Sam's words (S652, 2026-11-14)

> *"stop being so cautious and pick a lane and go with it. I will see
> the results on the commons and if there is a problem, I can address it based on the reality I'm seeing rather
> than vague choices."* A choice

### An unanswered card holds only itself: Sam's words (2026-11-02)

> **An unanswered card holds only itself (Sam, 2026-11-02):** *"Let's keep building even when there is a
> decision sheet unanswered. Just build all that you can apart from the issue raised by the sheet. I don't
> want to hold up the bus for outliers."*

### the sheet builder's mechanics

> The builder in `CPLBrain/decision-sheets/` **refuses to build** when a lane
> carries a NEEDS-SAM marker that no item covers and no `NO_OPEN_ASK` reason
> dismisses. Add the ask to a lane and the sheet breaks until it is asked.
> Rebuild it at every checkpoint and hand over the link. A sheet whose cards
> changed is published under a fresh `SHEET_ID` and artifact, because its replies
> are keyed to card position (same doc).

### Rule 9's session-narrative budget

> **Session-narrative budget:** a session's §11
> subsection is ≤ ~10 lines, **at most 2** kept inline; move older ones verbatim
> to `docs/roadmap_archive.md`.

### Rule 9a's night-run and start-of-session reading lines

> - **Night runs:** if the newest handoff is over 50,000 bytes, write
> `docs/session_<N>n_<YYYY-MM-DD>.md` and put one pointer line in the handoff. Never
> append past 60,000 bytes.
> - **At start,** read the handoff's first 150 lines and the newest night section, not
> the whole file.

### Moved by S841 (2026-12-19), the same way

#### Don't lock in: Sam's words (2026-09-11)

> *"I really don't like how you can get
> locked in a long process (30-60 mins or more) without a way to interrupt and
> get you a note--escape doesn't work when you're locked in on something."*
> When

#### RUN the checkpoint: Sam's words (2026-09-09)

> *"you don't need
> permission to checkpoint. Just run it when needed and we can refresh it if we
> stay in the session for more work."* Fire

#### Hand over the whole paste: Sam's words (2026-09-20)

> *"I doubt I'll remember this habit"* — the session remembers.

#### Ask COBIx directly: Sam's words (2026-12-10)

> *"you always have my permission and expectation that
> you will ask directly without delay."* Need

#### Record a data source: Sam's words (2026-11-04)

> *"document them when they are discovered, see how
> they could be plugged in and how we might get the connections made."* Its

#### Capture unplanned substance: Sam's words (2026-08-30)

> *"just comes out of our interactions and I don't
> think to say specifically braindump."* When

#### Plain words, not glyphs: Sam's words (2026-08-29)

> *"I think they are mostly noise… I prefer to eliminate
> every visual that doesn't prove its worth."* **The

#### Confidence is one bar: Sam's words (2026-11-24)

> *"a simple bar from 0-100 is the most recognizable and quickly
> understood indicator--better that high, medium, low or others."* One

#### Tabs never remember a filter: Sam's words (2026-10-21)

> *"It would be best if tabs didn't remember the previously filtered objects."* A pick

#### The next step is a filled button: Sam's words (2026-12-13)

> *"I want to use typical buttons for the action items that need the
> real focus to take the next step"*: that

#### Sign off: Sam's words (2026-08-13)

> *"I just copy and paste the whole thing in the new session. If I
> need to change direction, I just add the new direction to the opening note"* —
> so the line

#### Let go in the same turn: Sam's words (2026-10-05)

> *"I need to stay out of the way of
> the automation"*

#### First Light, always: Sam's words (2026-08-19)

> *"Make sure it is based on our First Light design and make it always accessible
> and mobile friendly."* **Do not

#### npm run a11y: Sam's words (2026-09-04)

> *"the simplest approach
> that sets us up for continued long term use on all projects"*

#### A figure card opens what it counts: Sam's words (2026-11-05)

> *"this should be a rule for all visuals"*

#### Every sidebar resizes: Sam's words (2026-11-22)

> *"this is a rule to apply to all side
> bars"*

#### A sidebar opens beside the view: Sam's words (2026-11-23)

> *"this is a rule for all sidebars"*

#### Say what each PR does: Sam's words (2026-12-16)

> *"add just a bit on what the prs do so i know what's landing beyond
> the pr numbers"*: in a status
