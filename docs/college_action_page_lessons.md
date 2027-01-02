---
title: College action page & MAP-team queue — lessons
created: 2026-08-09
updated: 2027-01-02
tags: [lessons, college-action-page, map-team-queue, governance, contacts, measurement]
artifacts:
  - map_team_queue.js
  - kb/map_team_tracked.json
  - kb/supabase_sierra_feedback_ci_status.sql
  - tests/map_team_queue.test.js
  - tests/sierra_feedback_ci_rows.test.js
  - college_briefing.js
  - tests/college_briefing_auth.test.js
  - tests/cpl_pathways_mine.test.js
  - tests/sierra_box_reads.test.js
  - cpl_chat.js
  - cpl_pathways_mine.js
related:
  - "[[docs/kb-notes/methodology-a-written-backlog-decays-silently]]"
  - "[[docs/kb-notes/methodology-a-sweep-scoped-by-a-proxy-leaves-a-shadow]]"
  - "[[docs/session_132_handoff]]"
---

# College action page & MAP-team queue — lessons

The workstream Sam framed as **one engine, two audiences**: colleges need *what
should I do next* (a briefing, leads with opportunity); the MAP team needs
*what's waiting on me* (an inbox, leads with age). This doc is the scratchpad
for both halves. Append a dated section every checkpoint.

---

## 2026-08-09 — SkyTime / SkyDesk (Session 131): the inbox half, and why it measures

### What shipped

- **#1072** — CI smoke rows no longer enter the Sierra feedback queue. Fixed at
  the **write path** (`sierra_feedback_upsert` stamps `status='ci'` when
  `page='smoke'`), not at display time. 43 existing rows backfilled. Queue went
  from a 66-row headline to **23 real open · 4 addressed · 43 CI**.
- **#1073** — the **📥 MAP Team Queue** tab. `buildQueue()` is a pure engine
  (sources + `now` in, ranked items out) intended for reuse by the college half.

### ⭐ The finding that set the design

The session-130 handoff carried the MAP team's backlog as prose. Measuring all
six items first — about fifteen minutes of SQL — found **two already wrong
within two days**, and a third wrong in a way that mattered more:

| Handoff | Measured 2026-08-09 |
|---|---|
| "every governance owner unset" | **17 of 17 assigned.** Team filled them Aug 5 + 7 |
| "6 open Sierra feedback rows" | **23** real (9 thumbs-down) |
| "56 proposed contact fills" | **14.** 42 of the 56 are colleges MAP already covers |
| "15 unroutable colleges" | **11**, only **4** looked-up-and-empty |

The governance row is the sharpest: that register's own **OQ-01** asks *"who owns
each row above?"* and it had been **answered by people, in the system**, while
the document still listed it as the outstanding work. Distilled into
`methodology-a-written-backlog-decays-silently`.

**So the tab's one rule is: measure at load, never carry a list.** Items with no
live source live in `kb/map_team_tracked.json`, rendered separately **with their
staleness**, so an unconfirmed item looks unreliable rather than authoritative.

### ⭐ The seven colleges nobody had looked up

The contact sweep scoped to *"colleges without a CPL Assistant"* — a **proxy**
for the actual need, which is *"colleges where `primary_contact_email` is
blank"*. The two come apart on **7 of 25 rows (28%)**:

```
no primary_contact_email                25
  ├─ swept, contact found               14   → proposal waiting on the MAP team
  ├─ swept, nothing usable              4    → needs a human
  └─ NEVER SWEPT                        7    ← Citrus · College of the Canyons
                                              · Palomar · Saddleback · Yuba
                                              · Futuro Health · Launch Apprenticeship
```

Having a CPL Assistant does not mean MAP can route a student — different fields,
different people, different times. These are the **cheapest** items on the whole
backlog (one lookup each) and they were invisible because the sweep's artefact
counted its own batch, not the population. Distilled into
`methodology-a-sweep-scoped-by-a-proxy-leaves-a-shadow`.

### Two properties the tab turns on

- **A failed read is not an empty queue.** A source that doesn't load renders
  `unknown` and sorts to the **top** — never `0`. Collapsing those is how a
  queue quietly reports itself clear from data it could not fetch.
- **A cleared item stays visible, marked clear**, so "nothing waiting" and
  "nothing measured" never look the same.

Both are the same family as the `STUDENT GRAIN LEAKED` false positive SkyMind
shipped at a PostgREST timeout, and both have positive controls in the test.

### What I got wrong

Two assertions in `tests/sierra_feedback_ci_rows.test.js` failed on first run,
and **both were my assertions, not the code**. The instructive one: the SQL
check `/on conflict[\s\S]*?set[\s\S]*?status\s*=/` ran past the function body and
matched step 3's legitimate backfill — the *proxy-instead-of-property* mistake
`methodology-a-guard-that-fails-on-truth-gets-muted` describes, committed while
that note was open in the same session. Fixed by scoping the match to the
`ON CONFLICT` clause and adding a positive control that the clause still updates
`rating`/`note`/`audience`, so a regex matching nothing cannot pass.

Also: I wrote `CPL_TABS.show()` from memory. The real API is `navigate()`. It
would have failed **silently** into the hash fallback, which half-works — caught
only by grepping `tabs.js` before committing.

### Current state

The queue reads, against live data:

```
23  39d  Sierra reports untriaged        person waiting
14   4d  proposals for the MAP team      person waiting
 7   4d  colleges never looked up        person waiting
 4   4d  nothing usable found            person waiting
 1   2d  cadence decided, never run
 3   2d  hand-tracked (Malone's view name + 2)
 0   2d  governance owners — CLEAR
 1   1d  data age — clear
```

### Next concrete step

**The college-facing briefing**, on the same `buildQueue()` engine with
college-scoped sources and an opportunity-first renderer. Design calls already
made and not to be re-derived: open with a **rendered briefing, not a blank chat
box**; role is a dropdown that **tailors but never gates**; the **action library
is the hard part** — seed it from the IFM P1/P2/P3 strategies rather than
inventing to-dos; the $35M priorities are **read at runtime** from
`cpl_funding_data.js` ⊕ `cpl_funding_config`, never pasted.

⚠️ Its top slot — **inbound CPL requests** — needs the nightly feed, which is
blocked on Malone's view name. That blocker is now item 6 on the queue, aging in
public where somebody will see it.

## 2026-08-09 — Session 132 (SkyHigh): the action library was already written

### The premise this session checked

The handoff named the action library as the hard part — *"we know each college's
STATE; we do not have the playbook that moves it"* — and recommended seeding it
from the IFM P1/P2/P3 strategies by hand. Before inventing anything, I looked for
those strategies in the repo, per the standing rule that the best recent catches
came from re-reading a committed artefact rather than generating a new one.

**They exist, fully written, and the team typed them.** Supabase
`cpl_funding_config`, Scenario 1, Year 1: **10 P1 strategies, 7 P2, 6 P3.**
Concrete and college-facing —

> *"Act on all JST credit recommendations in MAP"* · *"Configure College CPL
> Landing site, including adding a CPL Request Email"* · *"Batch upload to MAP
> all transcribed CPL from 2023-24 to date"* · *"Ensure a CPL Coordinator and/or
> Counselor is listed and responsive"* · *"Find top 15 ACE credit
> recommendations and route to faculty for articulations"*

### ⚠️ And the documented source is the wrong one

CLAUDE.md and the handoff both say the overlay is *"currently EMPTY so defaults
stand."* It is not, and the active scenario disagrees with the baked defaults on
nearly everything a briefing would print:

| | Baked `cpl_funding_data.js` | Live Scenario 1 |
|---|---|---|
| Shares | P1 30% · P2 42% · P3 28% | P1 **50%** · P2 **30%** · P3 **20%** |
| P1 description | completion through CPL awards | consistent statewide **access** |
| P1 metric | Headcount eligible | **Applied CPL Units as FTES** |
| Strategies | none | **23** |

A briefing built off the documented source would have shown wrong priorities,
wrong weights and wrong measures — while being able to point at a file and claim
it was sourced. Distilled into
[`methodology-verify-the-last-hop-of-a-resolution-chain`](kb-notes/methodology-verify-the-last-hop-of-a-resolution-chain.md).

### Why this makes the briefing tractable

Each strategy maps onto state already measured, so every to-do can be a
**fraction rather than a checkmark** (SkyPlan's rule — the Veteran Star taught
colleges that uploading is the finish line):

| Strategy | Measured today |
|---|---|
| Configure CPL Landing site | which colleges have a live landing page |
| CPL Coordinator listed *and responsive* | `primary_contact_email` blanks, incl. the 7 from #1078 |
| Act on all JST credit recommendations | 1,051,870 units at Needs Action |
| Complete the Transcribe step | applied 111,779 → transcribed 60,246 (**54%**) |

### Two decisions still open (Sam's, asked and not yet answered)

1. **Scenario 1 or Scenario 2?** They carry different shares *and* different
   strategies. Scenario 1 is the code default (`activeScenario`).
2. **Year 1 or Year 2?** Scenario 1's **Year 2 has no strategies at all** — so a
   briefing aimed at the year ahead has an empty action library today.

### Also flagged, deliberately not fixed

Typos in the team's typed strategies: `"reuqests"` (×2), `"Support A&R and VRC
staff **is** CPL efforts"`, and one empty-string strategy in P2 Year 1. Curator
content — flag, don't silently edit.

### Next concrete step

Build the briefing shell against **Scenario 1 / Year 1**, reusing
`buildQueue(sources, now)` rather than forking the ranking rules, and resolving
priorities through the **full** chain including the overlay. The top slot
(inbound CPL requests) stays blocked on Malone's view name.

### Addendum, same day — two corrections found while building

**1. The config path in the section above is wrong.** Real location:
`config.projects."cpl-implementation".scenarios."Scenario 1".yearPriorities."1"`
— camelCase, three levels deeper than `config.year_priorities`. `config`'s only
top-level key is `projects`, so the documented path returns `null`, which is
**indistinguishable from the empty overlay the docs also claimed**. Two wrong
statements that corroborate each other. Corrected in CLAUDE.md and in the KB note.

**2. ⭐ `CPLStatusPlan` is in hand and always was — Sam's probe, 2026-08-09.**
`map_college_cr_unit`, **204,714 rows, zero nulls**: Needs Action 182,941
(1,053,332.50 potential units) · Not Applicable 15,272 · Applied to CPL Plan
4,572 (111,778.65 applied → 60,246.45 transcribed) · In Process 1,929. It arrived
via **Sam's Access import**, not the API. The standing line *"`CPLStatusPlan` is
in NONE of the nine views"* is true **only of the API views**, and **two sessions
read it as "we don't have the disposition data"** — so the briefing's disposition
content was never blocked. Only **freshness** is. Sam: *"I've been wondering why
you were waiting so hard on Malone's side of the deal."* Fair. Keep *do we have
it* and *is it fresh* apart, in that order.

**Reconciliation done before any of it reaches a college's screen.**
`map_college_cr_unit` (raw) and `map_college_credit_summary` (suppression applied
at write time) differ by **1,462.50 units** — and it resolves exactly: the 98
unsuppressed colleges match to **0.00**, and the whole difference is the 13
suppressed colleges the summary zeroes. Disclosure control working.

⚠️ **But one published number does not reproduce.** Of the four in the standing
NUMBER POLICY, three are exact — dormant published 1,051,870 ✓, articulated
published 63,991 ✓, articulated unsuppressed 64,074 ✓ — and **dormant
unsuppressed is 1,053,332.50, not the documented 1,052,531**. The policy says to
publish both totals, so that figure is on a path to a public surface with no
query behind it. **Decide the number before the chip ships.** (k≥3 holds
comfortably: 13 suppressed colleges, 41 students among them.)

**Build consequence:** the briefing reads `map_college_credit_summary`, the same
suppression-applied table the 🎓 tab and Sierra use, so it cannot drift from them.

### Live config writes, 2026-08-09 (SkyHigh) — audit trail

Two writes to the shared Supabase `cpl_funding_config`, both on Sam's explicit
instruction the same day. Recorded here because that row is read by the funding
tab AND the new College Briefing, and a config change leaves no PR trail.

1. **Year 2 strategies filled** (Sam: *"Same strategies for year 2 as year 1"*;
   then *"I didn't set year 2 strategies because it was a lot of copy paste"* —
   which is exactly why it stayed empty). Copied Year 1 → Year 2: **10 / 6 / 6**.
   P2 is 6 not 7 because the empty-string entry was dropped rather than
   propagated as a blank bullet.
2. **Year 2 metrics mirrored to Year 1** (Sam: *"Year 2 metrics and strategies
   should mirror year 1. I changed them 2 days ago"*).

3. **Full mirror completed** after Sam escalated the instruction twice —
   *"Yah mirror them. I'll get in and correct it"*, then **"Year 1 is the
   authoritative set"**, under the framing *"a 2-year project with unchanging
   priorities, metrics, strategies"*. End state verified: the two year objects
   are **byte-identical** (`yearPriorities.1 = yearPriorities.2` → true),
   **22 strategies each**.

   Three further edits, all named because two of them changed Year 1:
   - **Y1 P2's blank strategy removed** — 7 entries → 6 real ones.
   - **`target_rate` 0.03 copied Y1 → Y2.** ⚠️ This one feeds **funding math**,
     not display: `per_student = (share × perYear) ÷ (totalHeads × target_rate)`.
     Y2 P3 previously had none. Scenario 2 Y1 also carries 0.03.
   - ⚠️ **Y2 P3's description was copied UP into Y1** — done under *"mirror
     them"*, BEFORE *"Year 1 is authoritative"* arrived. Under the final rule the
     strictly correct move was to delete it from Y2 instead. The end state is
     self-consistent (both years carry it; it matches the P3 title) but **Year 1
     gained prose Sam did not put there**, so it is flagged rather than left to
     be discovered.

**Sequencing lesson.** Three instructions arrived in three messages, each
widening the last, and acting on each as it landed produced one edit in the
wrong direction. Nothing was lost — but with a curator actively typing, the
cheap move is to let an instruction settle for one exchange before writing to a
shared table, or to make the reversible edit first (add, don't delete) so a
later refinement costs nothing. Adding rather than deleting is what saved this
one.

⚠️ **Side effect worth knowing:** the metric mirror dropped Year 2's
*"(1 Unit = .0334 FTES)"* conversion text, since Year 1's wording omits it.

⚠️ **Still typos, still not silently edited:** `"reuqests"` and *"Support A&R and
VRC staff **is** CPL efforts"* — and the mirror has now **duplicated both into
Year 2**, so fixing them is four edits rather than two. Offered to Sam; curator
text, so his call.

**Method note.** Both writes were surgical `jsonb_set` on specific paths, never a
whole-object overwrite — the config is Chancellor/team-editable and a blind
rewrite would clobber concurrent curator edits. The first was additionally
guarded (`where … strategies is null`) so re-running it could not overwrite real
content. `updated_by` records the instruction verbatim.

### The number policy figure, corrected

Sam: *"OK to go."* Dormant-unsuppressed is **1,053,332.50**, not the documented
1,052,531 — which reproduces from no query. The other three figures in the policy
verify exactly. CLAUDE.md now carries the derivation and says to **re-derive both
totals rather than quote them**, since they move with every refresh.


### ⚠️ Correction to the correction — the number was right all along (2026-08-09, same session)

**I merged a wrong "fix" in #1087 and reverted it within the hour.** Recording it
because the failure is instructive and I had the disproving fact in hand.

The standing figure was **dormant unsuppressed = 1,052,531**. I measured
1,053,332.50, could not reproduce 1,052,531, and called it unreproducible. It
reproduces **exactly** — scoped to `entity_kind = 'college'`:

| `entity_kind` | Entities | Dormant | Articulated |
|---|---:|---:|---:|
| **college** | **106** | **1,052,531.00** | **64,074.00** |
| continuing_education | 2 | 325.00 | 0 |
| *(absent from `map_colleges`)* | 2 | 432.50 | 0 |
| partner | 1 | 44.00 | 0 |

**The disproving fact was in the memory row I was correcting.** It said
*"across 106 colleges"*; I measured 111 and treated the mismatch as evidence the
NUMBER was wrong rather than as evidence the SCOPES differed. A count that
disagrees alongside a total that disagrees is not two errors — it is one scope.

**And the fix was worse than the defect.** Articulated (64,074) is college-scoped
too, so publishing an all-entities dormant beside a college-scoped articulated
made the pair internally inconsistent — worse than either basis applied
consistently. **Never change one half of a pair alone.**

**Root cause, and the actual repair:** the figure was published *without its
scope*. That is what made a correct number look unreproducible and invited a
"correction". The revert therefore restores 1,052,531 **and attaches the
derivation**, which is what should have been there originally — the same
prescription as
[`methodology-verify-the-last-hop-of-a-resolution-chain`](kb-notes/methodology-verify-the-last-hop-of-a-resolution-chain.md):
document how to CHECK a figure, never just the figure. I applied that lesson to
someone else's number and not to my own conclusion.

⭐ **Sam identified the excluded set on sight** — *"106 may be due to the NC
campuses and agency landing pages for Futuro and LAUNCH"* — which is confirmed:
SD CCE (119) + North Orange CE (121) as `continuing_education`, and Launch (132)
/ Futuro (133) as `partner`. Domain knowledge beat my measurement to the
explanation.

**Two findings fall out of it:**
1. **Ids 122 and 131 are absent from `map_colleges`** (128 rows, max id 133), and
   hold **432.50 dormant units** between them. This is the roadmap's open "name
   colleges 122/131" item — now with a measured cost attached.
2. `map_colleges` carries **8 `entity_kind='test'` rows**. None have credit data,
   but a query filtering `!= 'college'` instead of `= 'college'` sweeps them in.

⚠️ **122/131 are NOT Futuro and Launch.** Sam's guess, and a reasonable one given
the id neighbourhood — but refuted: **Launch is 132** (12 rows, 44.00 dormant)
and **Futuro is 133** (named, and carries *no* credit data). So `map_colleges`
(128 rows, max id 133) is **incomplete relative to the credit data**, which has
111 distinct ids. Resolving these two needs **MAP's current college list**, not
more inference from id adjacency — the sync either missed them or they postdate
it. Worth doing: **122 holds 417.00 dormant units across only 3 exhibits**, an
unusually heavy per-exhibit load that is interesting independent of the naming.

Note this is the mirror image of the mistake three paragraphs up: there I
distrusted a correct figure, here a plausible identification is wrong. Both are
resolved the same way — measure the scope, don't reason from the neighbourhood.


### ⚠️ Unidentified entity 122 is INSIDE the published total (2026-08-09)

Raised by Sam — *"One possibility is our sandbox location CA MAP Initiative, but
that should be suppressed in reporting...sometimes slips through"* — and the
check says the risk is real for exactly one entity.

Of the five non-college entities in `map_college_credit_summary`:

| id | Name | Suppressed | Students | Dormant |
|---|---|---|---:|---:|
| **122** | **(absent from `map_colleges`)** | **NO** | **117** | **417.00** |
| 119 | San Diego CCE | yes | 4 | — |
| 121 | North Orange CE | yes | 1 | — |
| 131 | (absent) | yes | 3 | — |
| 132 | Launch Apprenticeship | yes | 2 | — |

**Four are suppressed by k=10 and contribute nothing. 122 is not, so its 417.00
units are inside the published 1,051,870.** k-anonymity suppressed the small
partners as a side effect of them being small — it is not an entity-type filter,
and nothing else is filtering by type on that path.

**Not the sandbox, probably:** `CA MAP INITIATIVE COLLEGE` is id **120**,
classified `test`, and has **no credit data at all**. 117 students is also a lot
for a sandbox. But "probably" is doing real work in that sentence, and the entity
is unnamed.

**Do not silently drop it.** 417 of 1,051,870 is 0.04% — immaterial to the
headline, and removing it unilaterally would change a published number to fix a
suspicion. The decision is Sam's, and the options are: (a) name 122 and classify
it, which resolves the question outright; (b) filter the published aggregate to
`entity_kind = 'college'`, which is what the *unsuppressed* figure already does
and would make the two bases consistent; (c) accept it and note it.

⭐ **The transferable point: k-anonymity is not a type filter.** Small non-college
entities got excluded here by luck — they happened to be tiny. A large partner or
a seeded sandbox would sail straight into a published college total. If the
number means *colleges*, filter on **entity kind**, and let suppression do only
the job it is for.

---

## 2026-08-11 (SkyBridge, Session 140) — the funding box, and why a plausible dollar figure is the dangerous kind

The four threads #1115 deferred. Three built (funding box · district picker ·
Ask Sierra); the fourth — student CPL request uploads — is still blocked on a
portal feed that does not exist in Supabase, so it stays unbuilt rather than
faked.

### ⭐ The handoff handed me a number, and the number was wrong

Handoff 139 modelled Bakersfield at **≈$426K**, derived as 1.83% of the $23.24M
pool from 46,171 headcount, and flagged the **$150K floor waterfall** as the
thing to resolve before shipping. That warning was correct and it was
understated. Resolved against the live model:

| College | Flat proportional | Model | |
|---|---:|---:|---|
| Palo Verde | $59,742 | **$150,000** | pinned at the floor |
| Lassen | $34,985 | **$150,000** | pinned at the floor |
| LA Southwest | $113,262 | **$150,000** | pinned at the floor |
| Bakersfield | $426,196 | **$414,856** | **not floored — still wrong by $11,340** |
| Mt. San Antonio | $772,869 | **$522,239** | not floored |

**50 of 115 colleges are pinned at the floor** — the flat figure is wrong for
43% of the state outright. The part worth keeping is the last two rows: the
flat figure is *also* wrong for colleges the floor never touches, because the
floor's **$1,999,687** cost is funded out of the same pool, so every unfloored
college's proportional share is reduced. **A derivation can be wrong for
colleges its special case does not apply to.** I would not have predicted that
from reading the rule; it fell out of running the model.

The failure mode this avoids is specific: $426K is *plausible*. Nobody at
Bakersfield would have queried it, and it disagrees with the Implementation
Funding tab by an amount too small to notice and too large to be rounding —
the same shape as the Sierra CompTIA answer that was accidentally correct.

**So nothing on this page derives a dollar.** `cpl_funding.js` gained a small
read-only API (`onModelChange` / `ensureLoaded` / `_ess` / `_grant` /
`_isRural` / `_district`) and the briefing renders what it returns.
`ensureLoaded()` reuses the module's own `boot()`, so the briefing reads the
**same** figures the funding tab shows, ledger overrides included; the sidecars
land async, hence the subscription. Independent cross-check: Mt. San Antonio
returns **$522,239**, matching the figure the Sep-BOG workbook reconciliation
settled on by a completely different route.

### ⭐ The join was the real risk, and measuring it found a defect in the resolver

The funding roster keys colleges by short name (`Bakersfield`), the briefing by
MAP's full name (`Bakersfield College`). An unchecked join does one of two
things, and the second is much worse than the first: it drops a college
silently, or it attaches **one college's money to another**.

Both sides now resolve through `cplCollegeShort()` — the curator-owned
crosswalk — rather than a private guess. Measured against the real rosters:
**115 of 116 MAP colleges reach a distinct funding row, 0 collisions on either
side, 0 funding rows orphaned.** The residue is Calbright, a noncredit feeder
genuinely off the 115-college credit roster; it renders as its own state.

Running that measurement is what exposed the defect. The **first** attempt
resolved only the MAP side and matched against raw roster strings — 110 of 116,
with 5 misses that were spelling drift *inside the roster* (`Reedley College`
vs `Reedley`, `LA Swest` vs `LA Southwest`, `MiraCosta` vs `Mira Costa`).
Running **both sides through the resolver** took it to 114, and the last one
exposed the actual bug: the JS resolver indexes `canonical` + `aliases`, while
its Python twin (`funding/_build_funding_performance.py`) also indexes `short`
and `short_caps`. So **the resolver could not round-trip its own output** —
`cplCollegeShort("LA Swest")` fell through to the safe fallback, returned the
input, and any caller joining two datasets through it lost Los Angeles
Southwest College entirely. Fixed in `kb/_seed_college_short_names.py` and
regenerated; verified collision-free (146 normalized keys, 0 conflicts).

⚠️ **A "safe fallback" is only safe for the caller it was written for.**
Returning the input unmatched is right for a chip (never render blank) and
quietly wrong for a money join (the row vanishes). The fallback did not change;
the second caller arrived. That is why `fundingFor()` distinguishes
model-not-loaded from off-roster from a real figure — three states that a
single `null` would have collapsed.

### The ESS outcomes are fractions

The $50k row's build rule, earned from the Veteran Star: **every step a
fraction, not a check.** Outcome 2 now reads *"2 articulated of the 84
statewide credit recommendations in MAP · 3 more available to adopt"* — where
you are and what is left, from data the page already held. A bare ✓ is what
taught colleges that uploading is the finish line.

### Current state

Live on `#college-briefing` behind the team gate: the $50K seed grant (with
`declined` as a real state, not $0), the implementation allocation labeled a
**cap, not a cheque**, with floor / rural-allowance / participation-gate all
named; a 72-district picker that narrows the college list and lists a
district's colleges **alphabetically, never ranked**; and four Ask-Sierra
deep-links that reuse `cpl_chat.js`'s existing `cplSierraTestQ.v1` prefill —
**one chat instance, one set of audience rules, and the question is not sent**
so it can be edited first. `tests/college_briefing.test.js` **49 → 87**, with
the join assertions running against the real shipped rosters so drift fails in
CI, not on the page.

### Next concrete step

The student-request box needs a portal feed before it can be built — that is a
MAP-side ask, not a build. Otherwise: **EACR's `statewide_prescriptive.js` →
Supabase** (carryover 2), which would turn "adopt CompTIA A+" into "adopt it
against CIS-25, which you already run" on both this tab and Sierra.

---

## 2026-08-11, later (SkyBridge) — the session where Sam drove the design live

A long working session with Sam reacting in real time. Eleven steers, each one
correcting or sharpening the last. What survived is worth more than the code.

### ⭐ The corrections that mattered most

**"Transcribed" in MAP is a MARK, not a posting.** A college checks the
Transcribe step when it judges the CPL on a plan ready, then **forwards the plan
to Admissions & Records, who enter the credit in the college SIS by hand**.
There is **no SIS integration with MAP**, and closing that gap is hard because
SIS setups and the coding of transcribed CPL differ markedly college to college.
The tab had said *"Written onto the transcript"* and *"have not reached the
transcript yet"* — asserting what MAP cannot know, and worse, telling a
coordinator A&R's step was already handled. Fixed in #1118, guarded by four
checks.

The *why* now sits on the page, because without it marking a box reads as
duplicate data entry: **MAP is the only real-time view of the CPL lifecycle.**
The alternative is CO MIS reporting, which lags a semester to a year and is
widely under-reported and mis-coded — hence the long-term goal of reconciling
MAP to MIS.

**"Without making it sound like gaming."** Priority 3 pays on students arriving
through the Student Portal or a college landing page. Colleges can move it fast
by routing students they already work with through those pages. Sam's first
steer was *state that plainly*; his second was *don't frame it as a shortcut* —
and the second was the better instinct, because **routing existing students
through the public pages is not working the system, it is adopting the process
the system is standardizing around.** Accepted deliberately: it defeats the
primary purpose (community visibility) but standardizes procedures and
technology, which is the long-run win.

**Not "$35M" — the tab names.** *"That's just the term I use with you."* The
pools are **2025–2026 $50K Seed Funding** and **2026–2028 College
Implementation Funding**, lifted from the sub-tab buttons.

**Sierra AI, not Sierra.** *"Just didn't want it to be confused with Sierra
College."*

**Show the contacts, don't withhold them.** The `ctx=external` suppression is
for vendor embeds; a college's own view should show who MAP has on file so they
can keep it current.

### ⭐ Measurements that changed a design decision

**The allocation is a floor waterfall, and a flat figure is wrong for colleges
the floor never touches.** 50 of 115 colleges are pinned at the $150K minimum,
and the floor's $1,999,687 cost comes out of the same pool — so Bakersfield, not
floored, is still off by $11,340. Never re-derive; call `_alloc()`.

**A rate-based percentile hands a top-5% badge to a college with 21 students.**
Compton is 96th percentile on disposition rate with 21 students; Chaffey is 97th
with 1,495. 26 of 111 colleges have fewer than 30 students. And the bottom half
is degenerate — median 4.5%, p25 0.3%, 16 tied at exactly zero. **Recognition at
the top is meaningful; a band anywhere else is noise wearing a rank.**

**The existing tier system already exists and 77% of colleges are in one
bucket** — Leading 14 / Advancing 89 / Inactive 12, from ≥3 of 5 criteria
computed off the CCCCO Dashboard API. Three of the five are size; two are
transcribed, colliding with this project's own "never rank on transcribed" rule.
The fix is not a new scheme: show *"Advancing — 2 of 5"* with the missing three
named, which turns a meaningless bucket into a to-do list.

**For most colleges MAP undercounts, not MIS.** 87 of 111 have marked zero
transcribed. So a MAP↔MIS side-by-side will mostly show MIS *above* MAP — which
is a **stronger** argument against "double work," not a weaker one: the college
is already doing the work and MAP cannot see it.

**The waiting pile is almost all elective and PE.** Bakersfield's 4,306
"articulated and waiting" units are three recommendations — GE Elective (3,073),
PE (876), GE Elective again (357). Statewide the top 12 buckets are ~69% of the
pile and nearly all GE/health/PE/lifelong-learning. The lead box calls this "the
cheapest credit you will ever give" and should probably say what kind it is.

### On the student-list question

Sam asked whether we could list the students who could be awarded credit now.
**No, for three reasons and the third is the one that would bite us:** the data
carries only a surrogate `student_key` (no names, by design); it is 545 students
at Bakersfield, not a short list; and **the tab is gated by a shared team
phrase, so anyone signed in can pick any college.** What shipped instead is the
grouping a coordinator acts on — approve the recommendation, and every student
behind it moves.

### Current state

Live: Sierra AI embedded at the top of My College (`mountInto` on
`cpl_chat.js` — one assistant, two mounts), pickers inside it, suggested
questions computed per college, and "Who MAP has on file" with de-duplication.
Mock carries three more sections not yet ported.

### Next concrete step

Port the funding-pool breakdown, the waiting-credit list and the resources
section from the mock. Then the access shape: a per-college URL with **no
picker**, `noindex`, team members keep the picker.

---

## 2026-08-11 — SkyLink (Session 141): the lead figure was one decision, not three hundred

### What we learned

**1. Nobody had asked what the headline number is made of.** `articulated_waiting`
has been the page's lead figure for three sessions, described as *the cheapest
credit you will ever give a student*. One `group by course_type` over
`map_college_cr_unit` — filtered exactly as `kb/supabase_map_college_credit_summary.sql`
filters — showed **98.8% of all 64,074 units is Credit for Basic Military
Service**: 87.7% to a GE/graduation area, 10.5% to elective, 0.6% to a named
course. **65 of the 73** colleges with any are at **100%**; the average is 96.2%.
The whole backlog is **592 rows**.

That is not a detail, it is the framing. "63,991 units already articulated,
waiting" invites a coordinator to picture a varied pile of CTE certifications and
several hundred judgment calls, so they defer it. It is close to **one decision
applied repeatedly**, against an exhibit they already articulated, for students
who already have a DD-214 or JST on file — which ties back to the incentive note:
basic-training credit *auto-applies* once the JST lands, so the platform computed
this credit itself and left it for a human. Full numbers:
`docs/kb-notes/reference-the-waiting-credit-backlog-is-basic-military-service.md`.

**2. Thirty-three of 106 colleges have nothing waiting** — Moreno Valley (2,404
CPL students), CCSF, De Anza, Coastline, Riverside City among them. A zero there
is a *finished queue*. The section renders it as one, and distinguishes it from a
failed read, which stays `null` and renders nothing at all.

**3. `map_college_cr_unit` has no k-anonymity of its own.** Only
`map_college_credit_summary` applies the k = 10 rule. So the breakdown had to
carry its own suppression check: a college whose headline figures are withheld
gets **no** per-recommendation list, because publishing the parts of a withheld
whole hands back exactly what withholding removed.

**4. The funding module's per-priority caps are keyed off the *other tab's*
viewed year.** `collegeAlloc()` writes `out[p.key]` using `priorities(state.viewSlot)`,
and under front-loaded disbursement every slot after Year 1 has a zero cap. A
briefing that inherited a Year-2 view would have rendered **$0 against all three
priorities** — plausible, unqueryable, and read as a finding about the college.
The new `_prios(name, slot)` takes the year explicitly and defaults to Year 1,
and the test asserts the *behavior* (the function body never mentions
`state.viewSlot`) rather than the comment that says so.

**5. ⭐ A percentage must never round UP into a claim it cannot support.** With
4,988 of 5,000 units military, the summary line printed *"100% of it is credit for
basic military service"* while a row reading *"Elective credit · 12 units · 0.2%"*
sat three lines above it. True share: 99.76%. **Every assertion passed.** It was
caught by rendering the page and reading the output.

The same PR already contained a guard against the *inbound* form of the identical
bug — `live_metrics.json` publishes a transcription rate rounded to one decimal
while the worker's tier criterion tests the unrounded ratio, so a true 24.96%
publishes as `25.0`. Having written that guard, the session shipped the outbound
form in the same file. One lesson, two ends:
`docs/kb-notes/methodology-a-percentage-must-not-round-up-into-a-claim.md`.

**6. The access shape (carryover #4) is not a UI change.** The handoff described
`?college=` + no picker + `noindex` as designed-and-ready. The design does not
touch the half that actually blocks it: four of the tab's reads are gated at the
**database** — `map_college_credit_summary`, `map_college_cr_unit`,
`map_college_goal2`, `map_college_contacts` all require
`is_allowed_reviewer() OR team_pass_ok()`. An unauthenticated college hitting the
URL would not get a picker-free page; it would get nothing, because the reads
fail. Serving colleges their own view is an **RLS policy decision** about
publishing student-derived aggregates and staff contact details — outward-facing,
hard to reverse once URLs are out, and not a session's call.

**7. One read has no policy beneath it at all.** Auditing that gate found
`map_credential_student_rollup` is a **materialized view** — `relkind = 'm'`, RLS
disabled, zero policies — and `anon` holds the SELECT grant. Postgres does not
implement RLS for matviews; `security_invoker` does not apply. Nothing is
currently exposed: 543 rows, 123 published, **0 below k = 10**, minimum published
exactly 10, and all 420 suppressed rows null out *every* measure including the
unit columns, so nothing leaks by magnitude either. The finding is structural —
its suppression is enforced solely by the build script, with no second line, and
it is the only read on this tab in that position.
`docs/kb-notes/methodology-a-materialized-view-cannot-carry-rls.md`.

### Current state

**My College is 8 sections + the tier block.** Shipped this run (#1121): the
waiting-credit breakdown, the funding-pool split (real tab names, each priority's
cap and the college's own target, a *Do this next* per pool), a 15-entry Resources
section, and the tier block — *"Advancing — 2 of 5"* with the missing criteria
named and the college's own value beside each threshold, validated against
`live_metrics.json` for all **115 colleges: 0 mismatches**, tiers 14/89/12.

`tests/college_briefing.test.js` **104 → 170**. Full suite green, 196 files.

The Resources list also **fixes** the public fact sheet's retired *"MAP Initiative
Website"* title rather than copying it forward — and `fact-sheet/index.html` still
carries the old one, which a test now asserts, so the guard cannot pass on a stale
assumption.

### Strategic roadmap

**Blocked on people, not code:** the MAP deep links (Sam is checking with **Malone
and Pedro** for the right URL shapes — adopt an exhibit / work student records /
update contacts; the three host sections are built and waiting) and the access
shape, which needs the RLS decision above.

**Unblocked and next by value:** the student-request feed still needs a MAP-side
portal source; EACR's `statewide_prescriptive.js` → Supabase is four sessions old
and is what turns "adopt A+" into "adopt it against your CIS-25"; 25 Sierra
feedback rows remain untriaged.

**Recommended for the tier block's next pass:** it currently names the missing
criteria but does not say *how far* — "you are at 3.6 of the 5 units-per-student
threshold" is one line away and is the difference between a checklist and a
target.

### Next concrete step

Wire the three MAP deep links the moment Malone and Pedro settle the URL shapes —
each has a section already waiting for it. If that stalls, put the RLS decision in
front of Sam as a written option set (revoke `anon` on the matview · assert the
suppression invariant in CI · declare it public by design, as `chatbox_credentials`
already is), because it gates the access shape *and* closes the one structural
gap found this run.

### 2026-08-11 (later) — SkyLink part 2: Sam read the live tab

Two changes he asked for after using it, both shipped in **#1123**.

**8. A suggested question that only fills the box is two steps, and the second
one loses people.** Sam: *"so they don't have to take 2 steps and get lost."*
The questions sit directly above an assistant that is **already mounted on the
same tab**, so the obvious fix was to make `prefill()` send.

That would have broken the **Sierra Training** tab silently. Its "Test in
Sierra" hand-off depends on `prefill()` *not* sending, so a reviewer can edit a
logged question before replaying it — a constraint recorded only in a code
comment. `cpl_chat.js` gained a sibling **`ask()`** (fill + submit, matching the
assistant's own starter chips); `askSierra()` prefers it and keeps `prefill()`
as the fallback. Both halves are now asserted, because the failure mode of
getting this wrong is silent in the other tab.

**When two callers need different behavior from one helper, add the sibling —
do not retune the shared one.** The existing caller's requirement was invisible
from the call site that wanted the change.

**9. A classification label must ship with its scheme.** Sam asked for the tier
block to read as prose and to *"add a very brief note in the title that shows
the 3 tiers and brief criteria so users are grounded."* He was identifying a
real gap, not asking for decoration: **"Advancing" alone is a verdict from a
scheme the reader has never been shown.** The header now states it — Leading
meets three or more, Advancing one or two, Inactive has essentially no CPL
recorded — before the label lands.

**10. In prose, the ORDER is the advice.** Rows are equal-weight by
construction; a paragraph is not. The unmet criteria are now sorted by
`actual ÷ threshold`, nearest first, so a college at 20.6% against a 25% bar
reads that first instead of finding it fourth in a list. This is the "say how
far" idea from the previous checkpoint, delivered by ordering rather than by
adding a number. `met` remains the sole authority on whether a criterion is
satisfied; `ratio` is display ordering only, and computes from the **unrounded**
transcribed ratio for the same reason `met` does.

**11. Inactive is not a score of zero.** The Cloudflare worker assigns that tier
by *absence of recorded activity* (fewer than ten students AND zero units), not
by counting the five criteria. Rendering it as "0 of 5" would blame a college
for a scheme it never entered, so it gets its own sentence: what it reflects is
that CPL is not reaching MAP, and that is the thing to fix first. Sam confirmed
both this and the nearest-first ordering.

**12. ⭐ A source-text assertion is unsound in BOTH directions.** Four tier
checks grepped `briefingSrc` for exact phrases. Rewording broke them — and so
did *reflowing*, because the copy is built from concatenated literals, so
`/batch-upload already-posted credit/` never matches a source where the string
is split across a `+`. Four tests went red on a correct page.

That is the same root cause as the previous checkpoint's shipped "100%" bug seen
from the other side: **the false green** (163 assertions passing on a page that
contradicted itself) and **the false red** (four failures on a page that was
fine), in one file, within an hour. Assertions about copy now run against
`root.textContent`; source-greps are reserved for genuine source invariants like
"this function body must never reference `state.viewSlot`". New note:
`docs/kb-notes/methodology-assert-what-the-reader-sees.md`.

**13. Reading the render found a defect no assertion would have named.** With
all four tier states printed side by side, the zero-met case read *"you meet 0
of the 5 criteria"* — arithmetic, not a sentence. Now *"you do not yet meet any
of the five."* Thirty seconds of looking; nothing was ever going to grep for it.

### Current state (part 2)

`tests/college_briefing.test.js` **170 → 183**. My College is feature-complete
apart from the three MAP links. Both remaining blockers are unchanged and both
need a person: the URL shapes (Sam ← Malone and Pedro) and the RLS decision.

⚠️ A concurrent session landed **#1124** (CIP tab) on `main` during this run.
Sam frequently runs several at once — fetch before assuming your branch base is
current, and expect `CLAUDE.md` to have moved.

### Next concrete step (part 2)

Unchanged: wire the three MAP links when the URL shapes arrive. If that stalls,
put the RLS option set in front of Sam — it gates the access shape *and* closes
the matview gap, and both are the same conversation.

---

## 2026-08-12 — SkyPro (Session 143): the tab folds down, and two things it was quietly saying wrong

Sam redirected mid-session. MAP deep links, the RLS decision and the MIS
side-by-side are all **held** at his instruction; the work is the tab itself.
His brief, after the MAP team used it:

> The team … were very impressed by how useful Sierra AI was and how accurate
> and appropriate her responses were. That leads me to want to reinforce her as
> the main focus of the page and make all the content below in collapsible
> sections (default collapsed).
>
> Also for the Strategies section, that just looks like a long list of
> intimidating to-dos that any staff or college admin would prefer to
> avoid — what with all their other squeaky wheels chirping and unscheduled
> fires burning … basically, I want a minimal initial view on this tab with
> nested expandable details for the inquisitive :)

Shipped as **#1128**. Tests **183 → 228**.

### 14. Collapsing is not the same as hiding

The literal request — wrap each section in `<details>` — produces nine identical
rows and a page you must click nine times to read. So every closed header
carries that college's own figure (*"My CPL Funding · $50,000 seed · $414,856
cap"*, *"Statewide CPL Benchmarks · Leading — 3 of 5 criteria"*). Shut, the tab
is an eight-line standing report; open, it is everything it was.

Two implementation details that are not optional: **every branch needs a
summary** (a blank right-hand side reads as broken, and "not loaded" ≠
"nothing"), and **open state lives in `state.open`, not the DOM** — `render()`
rewrites `innerHTML`, so a `<details open>` in markup alone slams shut whenever
anything re-renders. Note:
[`methodology-a-collapsed-section-must-still-inform`](kb-notes/methodology-a-collapsed-section-must-still-inform.md).

### 15. The 22 strategies were not too many; they were in the wrong place

Sam's diagnosis was precise. As a flat list at the bottom of the page they had
no consequence attached, and **19 of the 22 carried an identical "not measured
here" flag** — which was honest, and was the single thing making advice read as
an audit you are already failing. They now nest inside the funding priority they
earn against: 10 under Access, 6 under Success, 6 under Capacity, each behind a
closed *"N steps the team suggests"*. The flag is dropped in that view; measured
steps keep their figure.

**The join is by position and that is sound by construction** —
`cpl_funding.js`'s `priorities(slot)` walks the ordered priority list and
overlays Supabase *by the same index* (`prioField(slot, i, …)`), while
`collectPrograms()` here sorts that config's own numeric keys. Both are `i` over
one set. So `prioritiesAlign()` gates on **count equality**, deliberately *not*
metric equality: the funding module loads its overlay asynchronously, so a
metric gate drops the steps out of the box during that window and puts them back
after — a flap caused by the check rather than by a fault. Real drift is caught
in the tests instead.

Guarantee (c) survives the move: only `cpl-implementation` folds into the funding
box, so any program the team adds later still gets its own section with no code
change.

### 16. ⭐ Five colleges were being told they have no implementation funding

Found by rendering every branch and reading it. `fundingFor()` normalized MAP's
college name through `cplCollegeShort()` and handed the result to
`cpl_funding.js`, whose `baseCollege()` compares it against the roster's **raw**
string. Only one side of the join went through the resolver.

It worked for ~110 colleges whose two spellings already agreed and failed for the
five where they do not — **Mt. San Antonio** (roster: `Mt San Antonio`, no
period), **Norco**, **Reedley**, **MiraCosta**, **Los Angeles Southwest**. Each
rendered *"is not on the 115-college funding roster."* Mt. SAC is the largest CPL
program in the system; its real allocation is **$522,239**, and the roster row
was there the whole time.

**The existing join test asserted `S(roster)` against `S(roster)`** — distinctness
of one side — and reported "0 collisions, 0 orphans" while five colleges were
orphaned in production. A join test has to exercise *the direction the code joins
in*. The new one asserts against the real shipped roster and the real funding
module, and checks the bug directly in both directions. Verified against a figure
derived outside this repo: `$522,239` matches the Sep-BOG reconciliation. Note:
[`methodology-normalize-both-sides-of-a-join`](kb-notes/methodology-normalize-both-sides-of-a-join.md).

### 17. ⭐ A college with no data was being congratulated

Imperial Valley College — three CPL students, no rows in the credit summary —
was told *"Nothing is waiting. Every credit recommendation with an articulated
exhibit behind it has been acted on. That is a finished queue, not a missing
measurement."*

That is the "not in this dataset read as zero" failure pointing the other way: an
absence rendering as an **accomplishment**. `waitingBreakdown()` now returns a
distinct `unmeasured` state when there is no summary row. **Congratulatory copy
needs a stricter guard than neutral copy** — "0 units" is merely wrong when the
truth is unknown; "you have finished" is wrong *and* tells someone to stop
working. Folded into
[`methodology-omit-dont-zero-an-absent-measure`](kb-notes/methodology-omit-dont-zero-an-absent-measure.md).

Adding the state also broke the branch above it (`if (wb && !wb.suppressed &&
!wb.empty)` let `unmeasured` fall through into code expecting grouped rows, and
threw). **Adding a state means auditing every `if` that tested for its absence** —
caught by rendering, not by any assertion.

### 18. A test pinned to a daily-refreshed number is a scheduled false alarm

An assertion read `(you: 2,250)`; the cron moved CCSF to **2,251** and it went red
on a correct page. Pre-existing, unrelated to this run, fixed here: it now looks
the figure up in `live_metrics.json` — plus a presence check, because deriving the
expectation from the render's own source can pass vacuously when both sides
become `undefined`. **If a committed value changes without anyone editing the
repo, it is data, not an expectation.**

### 19. The two student counts — asked, measured, and parked by Sam

The tab shows two "CPL students" figures from two feeds. Measured: **36 of 104
colleges match exactly**, 16 differ by ≥5% and ≥10 students, 3 by more than half
(CCSF 2,251 vs 1,248; Chaffey 3,652 vs 1,495; **LA Pierce reversed**, 336 vs 767).

Three theories were tested and eliminated — the dashboard sub-population split,
batch-uploaded AP/IB/CLEP volume, and an `indExcludeSA` scrape parameter that I
offered and **Sam correctly rejected** (it is set to `0`, meaning *exclude =
false*). What survived is worth keeping: **our aggregation is faithful** —
`map_college_credit_summary.students` equals `count(distinct student_key)` in the
raw extract exactly, for every college sampled. The divergence is entirely
between MAP's dashboard API and MAP's own extract.

**Sam supplied the cause**, which no amount of querying from this side would have
produced:

> the MAP team has been pulling some records off MAP to correct Exhibit
> references and get them reloaded. I think this is the divergence … our uploaded
> data is a bit stale now but will reconcile better as the data is corrected and
> reloaded in MAP. Once we get the MAP Custom Report fetch enabled, this should
> resolve. Let's park the problem for now assuming that's the discrepancy.

⚠ **This changed the design answer.** I had recommended shipping a sentence
naming the gap on the divergent colleges. If the divergence is transient reload
state, that sentence would permanently narrate a temporary condition. When this
is picked back up, prefer labelling each figure with its source — or leaving it
until the Custom Report fetch closes the question. The measured before-picture is
in `cpl_memory` so reconciliation has something to be checked against.

### Sam's calls this run

- **Contacts and staff are not PII.** I had used synthetic placeholders in a
  scratch fixture; over-cautious, corrected. MAP college staff contacts are
  directory information for a public program.
- **Hold** MAP deep links, the RLS decision, and MIS.
- **`My CPL Funding`**, moved up directly under *Start here* — money is the second
  thing a coordinator wants, and it was sitting seventh behind four measurement
  sections.
- **`Current MAP Users and Contacts`** replaces "Who MAP has on file for you".
- **`Statewide CPL Benchmarks`** for the tier section. He rejected "How this
  college compares statewide" on the same grounds he rejected "tier": both imply
  a ranking, and this section is explicitly not one. All five criteria measure
  activity against *fixed thresholds* — that is a benchmark. The section's own
  closing line was reworded from "compares you against" so the heading and the
  body agree.

### Current state

My College is feature-complete apart from the three MAP links, and all three
of the previously-named blockers are held by Sam. The tab now opens as Sierra AI
plus nine closed rows.

### Next concrete step

Nothing on this workstream is unblocked. The largest genuinely-open engineering
item elsewhere is **EACR's `statewide_prescriptive.js` → Supabase** (carryover,
five sessions). On this tab, two unanswered design questions: whether the closed-row
summaries earn their place, and whether *Start here* should be the one section
open by default.

---

## 2026-08-17 (Session 167, Sky167) — the key was a ghost, then the tab was rebuilt around the choice

Three merges: **#1232** (the auth fix + Sierra alignment), **#1233** (the
scope-first redesign), **#1234** (the docx briefing).

### The defect Sam reported, and why it looked like missing data

Sam, against *"What that waiting credit actually is"* showing `no figures held`:
**"I think all the colleges are coming up blank on this."**

`waitingBreakdown()` was correct throughout. The credential never reached the
server.

`getSession()` in `college_briefing.js` read `localStorage.cpl_team_session`.
**That string occurred exactly once in the entire repo — as that read.** No
module, no sign-in flow and no test has ever written it, so it returned `null`
for every visitor since the tab was written. Two consequences:

1. **The reviewer session was invisible.** The canonical key is `cpl_sb`, which
   `cpl_session.js` (the keeper, #1205) holds continuously fresh for the other
   25 modules. This tab never read it, so the keeper could not help it and a
   magic-link reviewer was, to this file, a logged-out guest.
2. **The team phrase never left the browser.** `signedIn()` checked
   `cpl_team_pass` *separately* — so a phrase holder rendered the whole tab —
   but `authHeaders()` built its headers from the always-null session and
   attached no `x-team-pass`, which is the header `team_pass_ok()` reads.

Both halves of `is_allowed_reviewer() OR team_pass_ok()` were therefore false on
every gated read.

**Why it presented as a data gap.** An RLS-filtered `SELECT` is not an error:
PostgREST answers **200 with `[]`**. So `map_college_credit_summary`,
`map_college_cr_unit`, `map_college_goal2` and `map_college_contacts` all
returned empty arrays that are indistinguishable from *"this college has
nothing"* — while `map_colleges`, `chatbox_credentials` and `cpl_funding_config`
(all public-read) kept working and made the page look healthy. **109 of the 120
non-test colleges have a credit-summary row.** Nothing was missing.

**The fix delegates** to `window.CPL_SESSION` and
`CPL_TEAM_PHRASE.decorateHeaders` rather than writing a fourteenth copy of the
auth dance — the keeper's own reasoning. A phrase session keeps the **anon key**
as its bearer (`Bearer <phrase>` is the classic version of this mistake), and
the stored phrase rides along even for a JWT session, which un-shadows it for a
signed-in **non-reviewer** whose JWT alone fails `is_allowed_reviewer()`.

⚠️ **The test suite was complicit.** `college_briefing.test.js` signs in with
`cpl_team_pass` — the broken path — and stubs `fetch`. It exercised the defect
on every one of its 232 passing checks and asserted nothing about it. The new
`college_briefing_auth.test.js` asserts **headers, not pixels**, because there
is no rendered state that distinguishes this bug from the truth.

### Then Sam's seven asks

Open on the **choice**, not a title; curate the second list from the first
answer; welcome the reader only once there is something to welcome; Sierra
collapsible but expanded; expand/collapse all; a briefing button; no emoji.

Design calls worth recording:

- **Collapse all closes Sierra too** — Sam's ruling, the literal reading. A
  control that silently exempts one section teaches people it is broken.
- **The `<summary>` carries the single heading.** `hoistAssistantIntro()` now
  splits the widget's intro: its `h2` into the summary (so a collapsed section
  names itself), the description into the body. Putting the title in both is
  how #1231's duplicate would return one level up.
- **`askSierra()` opens the section first.** Prefilling a widget inside a closed
  `<details>` types into a box nobody can see — the #1166 invisible-input bug,
  which was fixed for the Sierra Training hand-off that drives *this* widget.
  Making Sierra collapsible re-armed it.
- **"Choose another college" returns to step 2, not step 1.** Switching college
  is the common journey; re-answering "who are you" is a tax.
- **The scope is remembered but always escapable**, and a remembered scope that
  is not `ready` is ignored rather than stranding someone on a blank screen.

### The pushback, and the trap underneath it

Two of the five scopes Sam named have **no data anywhere in this repo**:
`map_colleges` carries only `college_id / college_name / variants / is_test /
entity_kind`, and the funding roster's only geography key is `district`.

⚠️ **And the region data we DO hold is a third scheme.** `college_geo.region`
(120 colleges, 10 regions) is hand-authored for Sierra's *"which colleges NEAR
me"* ranking — `chatbox/_seed_college_geo.py` says exactly that in its
docstring. The **Strong Workforce program has eight** regional consortia with
different boundaries (our *San Joaquin Valley* + *Greater Sacramento* split is
not *Central Valley/Mother Lode*; *Central Coast* is not *South Central Coast*),
and the **ASCCC has four** areas, A–D. Pointing either label at `college_geo`
would silently mis-group a college's peers in a view people act on.

So both render **disabled with their reason on hover**, and a test pins that
they stay unwired — because the tempting fix for a disabled button is the
nearest available column. Sam confirms the real groupings are on the MAP
Dashboard, so this is *not located in an export yet*, not *does not exist*.

### The disclosure rule the roll-ups needed

District and statewide sum **only the unsuppressed rows**. `k=10` withholds 13
colleges; a total that included them would mean `total − visible = the withheld
figure`, and a two-college district hands it over in one subtraction. Summing
only what is already on screen makes that arithmetic return zero by
construction. The withheld are **counted** in the note so the total is never
mistaken for the whole group, and an **absent** college stays distinct from a
**withheld** one — folding the two turns *"never measured"* into *"does none"*.

### The briefing

Sam's first ask was "a Report button that creates a briefing"; four hours later,
**"Briefing should be docx"**. Both versions read the **rendered DOM** rather
than re-deriving the figures — the EACR `matrixCell()` reasoning, since a report
that computes separately is a second implementation and the document is the copy
that leaves the building. It also inherits the disclosure control for free: a
withheld college reads "withheld" on screen, so it reads "withheld" in the file.
The suppression note travels **inside** the document, because on screen a reader
has the surrounding page to explain a dash and in an emailed file they do not.

⚠️ Its first cut walked `details.cb-sec` only — and a **district or statewide
view has no sections at all**, so the briefing was empty for two of the three
scopes and the "nothing to put in a briefing yet" guard would have reported that
as though the college had no data. Now a document-order pass over a whitelist.

### Two bugs the tests found, both introduced by this work

- **`finish()` hoisted the first `.cb-bar` in document order** into the Sierra
  box. That was correct only because the picker bar happened to be authored
  first; once the pickers moved to step 2, the first `.cb-bar` in the briefing
  view is one of the waiting breakdown's **progress bars**, which would have
  been torn out of its table and dropped into the assistant. *A positional
  selector is a bound on the order things are written in.*
- **The rendered checks passed over an EMPTY list.** jsdom defers
  `DOMContentLoaded`, so the standalone Sierra page never booted and
  `.some()`/`.every()` were vacuously true on nothing. Each such check now
  requires the five chips in its own condition.

### Current state

The tab is live on `main` and **nobody has seen the redesign in a browser** —
copy and density are Sam's call. The auth fix is the one that matters
operationally: every MAP figure on the tab was blank for every user, and is not
any more.

### Next concrete step

1. Sam opens the tab and reacts to the shape.
2. The two region lists, when he locates them in a MAP export → flip `ready`.
3. `college_report_generator.js` dates its filename at the END where the new
   briefing uses the mandated `YYYYMMDD` prefix — one convention, Sam's call.

---

## 2026-08-21 — SkyAsk (Session 177): a page that answered before it asked, and two lists that should have been one

**Merged #1274.** Sam's six-point pass on the tab, plus the Sierra Training Fact
he asked for. All of it shipped in one PR except the guidance row, which lives in
Supabase.

### (a) What was learned

**⭐ The tab opened on Cabrillo College because the remembered choice was restored
into `state`, not offered.** `restoreScope()` seeded `state.scope` and
`state.college` directly, so `render()` skipped both picker steps. The original
comment defended it well — "Sam's flow is a daily one; re-answering *who are you*
every morning is a tax" — and that reasoning is sound for one person on one
laptop. It stops being sound the moment a second person opens the tab, or the
first person opens it wanting a different college: you cannot leave a page you
have not noticed you are on.

The fix keeps the convenience and moves the agency: the scope question carries
**"Open Cabrillo College again"**, named. A remembered scope with **no entity** is
not offered at all, because a shortcut that lands on a second question is not a
shortcut.

**⭐ The "narrow paragraphs beside full-width content" was never the measure
caps.** Both mirrored HTMLs ship `#college-briefing-root` with an **inline**
`text-align:center` for its "Loading College Briefing…" placeholder. Inline
out-ranks the `#college-briefing-root{text-align:left}` the module injects, so
every capped paragraph rendered its text *centerd inside a left-anchored box* —
which reads as a ragged narrow column floating in a wide tab, and points the
reader straight at the cap. Removing the cap would have produced full-width
centerd prose (worse), and the next session would have put the cap back. Full
note: [`methodology-an-inline-placeholder-style-outranks-the-css-you-inject`](kb-notes/methodology-an-inline-placeholder-style-outranks-the-css-you-inject.md).

**⭐ There were TWO clusters of suggested questions with the role picker between
them.** The tab printed its college-specific list *above* the mounted widget; the
widget printed its generic starters *below* its "I'm a…" chips. Clicking one of
the upper set with no role chosen called the widget's `needAudience()`, whose
message reads *"First, tap who you are above"* — and the chips were **below** it.
The sentence was literally wrong, and the reader had two question lists to
reconcile. That is exactly what Sam reported as "select a pre-seeded question and
are not prompted for their role — confusing".

⚠️ **And the generic list names another college.** *"Does Riverside City College
offer firefighter CPL?"* is a fine starter on the CPL Assistant tab and is
nonsense on Cabrillo's own page. Consolidating had to *replace* that list, not
merge with it.

⚠️ **Two pre-existing two-pane traps, both the `inputEl` trap wearing a new hat.**
`submit()` cleared the starter chips with `document.getElementById('cplchat-suggest')`,
which returns whichever pane is **earlier in the document** — My College — so
asking a question on the CPL Assistant tab cleared *the other tab's* chips and left
its own. And a host-supplied list had to be cleared in `mount()`, or a college's
questions would follow the reader onto a pane that never named that college. The
file already documents this trap for `inputEl`; **a documented trap is not a fixed
trap, and the next variable is not covered by the last one's comment.**

**⭐ Sierra's statewide column cannot be repaired, only removed.** Her snapshot
table put a raw statewide total beside each college figure (`5,683 units` vs
`1.19M statewide`), which is not a benchmark. She holds only totals and a college
count, so the only comparator she could compute is an **average** — and the
average runs **2–3x the median** on every measure:

| measure | avg/college | median | ratio |
|---|---:|---:|---:|
| articulated, waiting | 751 | 305 | 2.5x |
| applied | 2,402 | 694 | 3.5x |
| recommended, not acted on | 12,224 | 6,166 | 2.0x |

Cabrillo is the case in point: **above** the median on waiting units, **below**
the average. A comparator she cannot compute correctly is worse than none.

⚠️ **And she must not compute a disposition rate either**, tempting as it is. The
team's own measure counts Not Applicable as work done and reaches 34% for
Cabrillo; from what Sierra holds, `applied / (dormant + waiting + applied)` gives
18%. **Sierra publishing a different number from the team's own is the same
credibility failure as her disagreeing with the Fact Sheet** (SkyPeak, #1146).

⚠️ **`sierra_guidance` is a zero-sum budget at 10 rows, and the visible meter
measures the wrong dimension.** Full note:
[`methodology-a-capped-instruction-list-is-a-zero-sum-budget`](kb-notes/methodology-a-capped-instruction-list-is-a-zero-sum-budget.md).
Two things worth repeating here: the draft was written **`active = false`** so
production was untouched until Sam chose; and its first wording said *"never rank
colleges"*, which would have contradicted **Sam's own 2026-08-18 instruction** that
naming high performers is fine. Reading the nine neighbours before writing the
tenth is not optional — two instructions can each be reasonable and jointly
incoherent, and the model resolves that silently.

### (b) Current state

- **#1274 merged, Pages deployed green** (`8349bd1`). CI ran the new suite
  independently: JS tests run 2080, success.
- **`tests/my_college_sierra_box.test.js`** — 19 checks, **11 red against the
  pre-fix source** (verified by stashing the two modules and re-running).
- `sierra_guidance` is at **9 active rows** with one slot of headroom. The new
  snapshot rule is rank 1; the naming rule is rank 9, safely inside.
- The two retired rules (`23a5cd2a`, `346612d9`) are **deactivated, not deleted**
  — one click back if retrieval turns out not to cover them.

### (c) Strategic roadmap

The tab is now shaped the way Sam asked for and the remaining moves are his
judgment, not engineering:

1. Does the three-row snapshot read as the pulse he wanted, or does active
   exhibits earn a fourth row? (It is a capability measure, not a pulse — which is
   why it was cut.)
2. Do the two **public** Sierra surfaces (`sierra/`, `fact-sheet/factsheet_sierra.js`)
   take the new intro wording? Different audience; deliberately not changed.
3. Is the centerd 760px scope card right for a landing screen, or did "use the
   full width" include it?

### (d) Next concrete step

1. **Sam opens the tab in a browser** and asks Sierra *"How is Cabrillo College
   doing on CPL, and what quick steps do you recommend?"* — the guidance row is
   live, so the next answer is the test of it.
2. If the snapshot lands, the same three-row discipline is worth applying to the
   district and statewide roll-ups, which still lead with totals.
3. The two region lists (SWP, ASCCC) remain the one blocked item, unchanged since
   Sky167 — they exist on the MAP Dashboard and in no export we hold.

---

## 2026-08-21 (2) — SkyVouch: a remembered role, and questions that knew whose page this was

**PR #1276.** Sam, on a screenshot of the LACCD view: *"we need to prompt users
to confirm select their role before or if they click a pre-seeded question"* and
*"the pre-seeded questions are not adjusted to the selected org."*

### The role was #1274's ruling one level down

SkyAsk stopped restoring a remembered **college** into state that same week,
because a restored choice silently answers a question the reader was never asked.
The **role** had the identical defect and nobody had looked: `audience` persists
in localStorage under a key **shared with the public Sierra page and the Fact
Sheet drawer**, so a role picked once, anywhere, on any earlier visit steered
every answer here for ever. In Sam's screenshot a chip he had never touched on
that page was lit.

localStorage still *remembers* — the chip comes back marked and one tap keeps it.
But a role is only *confirmed* in the browser-tab session someone tapped it in.
One tap per session, not per question.

Three things that made it correct rather than merely gated:

- **⚠️ The held question is resumed, never dropped.** `submit()` returns before
  `busy`, before `addUserMsg()` and before the input clears, so the text stays in
  the box and the tap sends it. A confirm prompt that makes you hunt for the chip
  you just clicked is worse than the silent default it replaces.
- **⚠️ The hold is pinned to its PANE, not a boolean.** Two panes can be mounted
  and `inputEl` points at whichever built last — a boolean would fire `submit()`
  against the other pane's box.
- **⚠️ `loadAudience()` assigns the flag, never only raises it.** The pick can
  change underneath a standing confirmation, because the key is shared.

Scope is deliberate: the two COBI surfaces. The public standalone page and the
Fact Sheet drawer keep the silent restore — a one-visit member of the public
should not be interrogated about a role they picked ninety seconds ago.

### The questions: a fallback belonging to the wrong surface

#1274 passed `null` for a group scope, which returns the widget to its **public**
starters — one of which names Riverside City College. Correct on the CPL
Assistant tab, nonsense under "Welcome, Los Angeles Community College District".

The fix is structural: **a host that knows whose page this is owns the questions
in every scope**, so the generic list is unreachable from this tab and can stay
concrete for the audience it was written for. One `scopeQuestions()` feeds both
the widget cluster and the no-widget fallback — the fallback previously required
a college, so a district reader whose chat module failed to load saw *no*
questions while a college reader saw four.

**⭐ Sierra has no district dimension at all.** Verified two ways: zero columns
named district in the entire public schema, and `districtIndex()` builds the
grouping client-side from the funding roster. The district exists in the browser
and nowhere she can read. So a district is named only in an **advisory** question,
where a name cannot become a false figure — and **no member college is singled
out**, because ordering a reader's own peers by a figure is exactly what
`rollup()` sorts alphabetically to avoid.

### Also fixed

`role="radiogroup"` → `role="group"` on the audience row. Its children are
`aria-pressed` toggle buttons, and a radiogroup promises `role="radio"` children.
Sky175 fixed this on the public page a week earlier; COBI kept the old markup
because nothing compared the two — which is that test file's whole job. It
asserts it now.

### Next

Sam re-asks the LACCD question and reads the actual prose. If she starts
asserting district facts we don't hold, that is a `sierra_guidance` matter — and
that list is at 9 of 10, so it would cost the last slot.

---

## 2026-08-22 — the district was right and the answer was about somewhere else

Sam, with **Los Angeles Community College District** selected: *"she configured
her response based on RCCD."* Three Riverside colleges named, Norco's exhibits
quoted, Moreno Valley's figures cited, under a heading reading *Welcome, Los
Angeles Community College District*.

The previous section's "Next" was *Sam re-asks the LACCD question and reads the
actual prose*, and guessed the risk was Sierra asserting district facts we don't
hold. It was not that. **The district machinery was entirely sound** and the
answer was about a different district anyway.

### What was ruled OUT first, and how

Worth recording because three of the four were the obvious suspects:

| Suspect | Verdict | How |
|---|---|---|
| `resolveDistrict()` not deployed | **deployed** | read the LIVE function source through the Supabase MCP — the repo is not the deployment |
| LACCD colleges missing profiles | **9 of 9 present** | one join, measured |
| the district chip's question mis-resolving | **resolves correctly** | its topic search returns 3 rows (all Santa Ana), so no LACCD college has a topic hit, the narrowing block does not fire, the roster survives |
| the roster collapsing downstream | **latent, not the cause** | fixed anyway — see below |

### The two causes, and neither is in the district code

**① The thread outlived its subject.** `convo` is module-level in `cpl_chat.js`
deliberately, so a conversation follows the reader between the CPL Assistant tab
and the My College box. `finish()` does `root.innerHTML = h` on every scope
change, so the mount node dies, `mountInto()` rebuilds and **the visible log
starts empty**. Together: the reader sees a clean conversation and the next
question still ships eight turns about the previous district. ⚠️ And the stale
turns do not merely tint the answer — `cpl-chat` folds prior user turns into the
**retrieval text** when the new question has <2 topic words of its own, and that
folded string is what `detectAndFetchCollegeProfile()` gets. `riverside` is in
`COLLEGE_ALIASES`. **A stale thread SOURCES the answer.**

**② Nothing ever told Sierra which institution was selected.** `window.CPL_CHAT`
exposed `mountInto`/`prefill`/`ask`/`setSuggestions` and no way to say whose page
this is; the request carried `query`, `session_id`, `history`, `audience`, `ctx`.
Meanwhile the ACTIVE `sierra_guidance` row `15ec666b` says *"confine your answers
to the selected institution"* — **a rule whose subject the request does not
carry, which is an instruction to guess.** The guess landed on the only other
institution in evidence: the stale thread's.

Both had to be fixed. Clearing the thread alone leaves an assistant that still
cannot know whose page it is on.

### The fix

- **`setScope(kind, label)`** on `window.CPL_CHAT`; `college_briefing.js` hands it
  over from `finish()` on every render, **unconditionally** — not chained onto
  `mountAssistant() || …`, because a failed mount would then silently keep the
  previous subject's thread alive.
- **The invariant is a comparison, not a clearing rule:** *what is SENT is never
  more than what is SHOWN.* It decides the two cases a naive rule gets wrong — a
  pane with no subject clears the **anchor** and keeps the **thread** (the
  transcript is still visible there), and returning to the same subject keeps it
  too. That is why the code tracks *the last named subject the thread was formed
  under*, not the previous anchor: the latter reads a tab round-trip as two
  changes of subject and deletes a live conversation.
- **`scope` on the request** + `normalizeHostScope()`/`hostScopeBlock()` in the
  function. **A strong default, never a filter** — the guidance row's own worked
  example is a Cabrillo question asked from another college's page, so the scope
  fills the subject only when the question named none, resolved through the SAME
  `detectAndFetchCollegeProfile()` path a typed question uses.
- **The roster is now excluded from the ambiguity narrowing.** That block was
  written for the West-LA case (one token ilike-matches five colleges); a
  district's profiles are also an array, and collapsing them would answer a
  nine-college question with one college and drop the roster header — #1277
  returning through a different door. Discriminated by the `_district` stamp,
  never by length.

### What the work cost, and what caught it

⚠️ **My first clear was `logEl.innerHTML = ''` and it deleted the widget.** The
suggested-questions row lives INSIDE the log, so that detached `chipsEl` and the
assistant lost every starter question. `my_college_sierra_box.test.js` caught it
(*EXACTLY ONE cluster → found 0*) — the new test did not. **Committed tests from
three sessions ago are the ones that catch you.**

⚠️ **Three of my own checks could not fail, and a fail-first probe found each.**
The fixture's fake stream reader had no `releaseLock()`, so the loop threw AFTER
rendering and BEFORE `convo.push` — every thread assertion was vacuous. The
first-turn question said *"this district"* rather than naming Riverside, so
"Riverside reaches the function nowhere in the payload" **passed against the
broken build**. And (3b) asked a question before checking the chips survived —
but `submit()` REMOVES the starter chips once a conversation begins, so it
measured an empty row either way. Same shape as Sky175's finding that Sierra's
log was reachable only *because* of the chips it deletes.

⚠️ **`await C.ask(...)` awaits a boolean.** `ask()` returns `true` and `submit()`
runs its SSE loop on its own; the fixture has to poll the seam, not guess a tick
count.

### Next

1. **Deploy `cpl-chat`** (playbook: `playbook-deploy-shared-supabase-edge-function`).
   The client half is inert without it — it sends a field nothing reads yet, which
   is safe but does nothing.
2. **Sam re-asks the LACCD question in a browser.** No session can — the sandbox
   is egress-blocked from `*.supabase.co`. The specific thing to check is that
   the answer names Los Angeles colleges and does not silently substitute
   another district.
3. Then the harder question this exposed: `sierra_guidance` should be **audited
   for rules whose subject the request does not carry**. This one was live for
   weeks. It is unlikely to be the only one.

### Addendum — what CI caught after the fix was written (same day)

The scope fix was green on 20 targeted suites and still broke one of 251.

⚠️ **`sierra_rules_overlay.test.js` failed by naming the wrong thing.** Its check
matched the literal call-site text `rulesOverlay, ruleReport\)` — anchored on the
CLOSING PAREN — so appending `hostScope` turned it red with the message *"the
overlay is read per turn and passed into the prompt builder"*, while the overlay
was fine. **A red that names the wrong thing costs more than no test**, because
the cost lands on whoever is least equipped to discount it.

⚠️ **And the new test written in the same PR had the identical defect** — it
pinned `rulesOverlay, ruleReport, hostScope\)`. Reading a failure is not the same
as generalizing it; the generalization has to be applied to your own diff in the
same sitting or you ship a fresh instance of the bug you just fixed.
`sierra_credential_volume.test.js` already had the right shape **with the lesson
in a comment** — one more rule that existed in one file and reached no sibling.
Durable: [`assert-that-an-argument-arrives-not-that-it-is-last`](kb-notes/methodology-assert-that-an-argument-arrives-not-that-it-is-last.md).

⚠️ **The smoke red was NOT this PR's**, and the reasoning is worth keeping: smoke
hits the **live deployed** function, which the PR did not change, and the diff
touches neither `chatbox/smoke_test.sh` nor its workflow. One assertion failed —
mode 7's third, a **prose grep** for LA-basin college names — with mode 8, which
tests the same capability structurally, passing. `cpl_memory`
`smoke-mode-7-red-is-emphasis-not-capability` recorded the same single failure on
run 113 earlier the same day. ⭐ **But the assertion is not junk**: the smoke
script's own comment says part 3 *"is the one that regressed and the one that
matters most to a seeker… Do NOT green this by deleting an assertion."* The fix
is to stop grepping PROSE — assert on the retrieved CONTEXT (did a nearby
teaching college reach the model?) and leave the naming to mode 8. Not done;
separate concern.

### The guidance audit (Sam's go, same day)

7 active rules, **1** referencing a fact the request does not carry — `15ec666b`,
the one that caused this bug. Budget is **not** binding: 4,095 of 9,000 chars,
7 of 20 rows, 0 active `display` rules. ⭐ **The sharper finding is that all 7
rules ship to all 6 surfaces**, so `15ec666b`'s opening condition (*"when using
Sierra from the My College COBI tab"*) is **unevaluable everywhere** — including
the public page, where the same "confine to the selected institution" pressure
applies with no selection to confine to. Recommendation recorded in §11: a
`surface` field, explicitly **not** a forked Sierra and **not** a `mode` enum.

### Next

1. **Deploy `cpl-chat`.** The fix is inert until then.
2. Sam re-asks the LACCD question in a browser.
3. Sam's go on the `surface` field.

---

## 2026-08-25 — Sky190: a stale copy said a busy college was empty

Sam, with a screenshot from the My College tab: *"The data are wrong, particularly
for Moreno Valley College, which has many students and is very active in MAP and
has many transcribed units. What might be the problem? It was working well
yesterday."* Then, on the blast radius: *"Sierra is called from the public page,
the My College tab and the CPL Fact sheet."*

### The answer, and the three wrong answers on the way to it

| Suspect | Verdict | How |
|---|---|---|
| the memory changes (Sam's first guess, and mine to rule out) | **not it** | `cpl-chat` was v57, unchanged since 2026-08-23 01:18; #1320/#1321 never deployed |
| Sierra fabricated the table | **no** | all twelve figures matched `chatbox_college_profiles.credit_distribution` **verbatim** |
| the nightly promotion broke | **no** | `map_college_credit_summary` had MVC correct: 2,887 / 14,029 / 12,861 |
| a stale source nobody refreshes | **YES** | that column's `updated_at` is **2026-06-25 21:59:58** |

⭐ **THE COLUMN HAS NO WRITER.** Four things write `chatbox_college_profiles` — the
landing-page sync, the identity crosswalk, the scraper, the MAP users sync — and
**not one touches `credit_distribution`**. It was seeded once from
`View_CreditDistributionByCollege_APIDataset` and left. Meanwhile
`map_college_credit_summary` rebuilds nightly in the 13:40 promotion. Two months
of drift, measured across the 103 colleges that join: transcribed understated
**61%** (31,775 vs 80,568), students **40%** (28,451 vs 47,234), a false zero for
transcribed at **17** colleges and for students at **6**.

### ⭐ Why it only bites a DISTRICT question — and why "it was working yesterday" is true

`singleProfile` is null whenever the profile lookup returns an **array**, which is
exactly what a district question returns. So `shapeCreditStatus` was called with
`collegeName = null`, produced no per-college figures at all, and the stale profile
line became the only per-college source in the entire context. **A single-college
question sets `singleProfile` and had been getting live figures the whole time.**

So nothing regressed. I looked hard for a change and there is none: the profiles
table has not been written since June, the migration list shows no DB change on the
23rd or 24th, and `resolveDistrict`, `TABLE_COLUMN_RULE` and the stale line were all
in the deployed v57 from 2026-08-23. The fault is **question-shape-specific**, which
is exactly what "fine until I asked about a district" looks like from the outside.

⚠️ **AND THE PROMPT ASKED FOR THE TABLE.** `TABLE_COLUMN_RULE` named six columns and
asserted *"Always include the Transcribed Units column — it is given for every college
below."* For a district that was **false**. Naming columns while the values are stale
is what put `Moreno Valley College | 26 | 0 | 0 | 0` on screen. **A prompt must not
promise a number it cannot show.**

### The fix is one source, not a refresh

Refreshing the June column would work until the next time one of two writers stops,
and the failure is silent **because a stale number looks exactly like a fresh one**.
So the profile block now emits no credit figures at all, and `buildCreditContext`
serves both the single-college and the multi-college shape from the same live table.

⚠️ **Neither "absent" nor "suppressed" may render as `0`.** A college with no row is
named as absent; a suppressed row keeps NULL measures and says why. Both asserted,
and the table rule forbids `0` for either — **a false zero reads as an inactive
college**, and it is the one answer nobody files feedback about.

### ⚠️ Three method failures, all mine, all caught by something already in the repo

**① The repo is not the deployment.** I established what v57 does by reading
`git show 208a4d1:index.ts` — the repo at the commit I *assumed* was live. The
section above this one rules out a suspect by reading the **live source through the
Supabase MCP**, and Sam had to point me at it. It matched (`4796b51376780b07`), but
a match reached by assumption is luck, not method.

**② I shipped the bug I had just read about — four times.** The addendum above says
a check anchored on a call's closing paren goes red naming something that is not
wrong, and that *the new test written in the same PR had the identical defect*. Mine
had it in `shapeCreditStatus(…, rosterNames)`, `fetchTeamGuidance(sb, hostSurface)`,
`queryCapFor(hostSurface)` — and `sierra_credit_disposition.test.js` **actually went
red**, naming *"the per-college pick uses the resolved single profile"* while the
per-college pick was fine. ⭐ **The fix was already in that file, six lines below the
failing line**, applied to two sibling assertions and never back-ported to this one.
All four now assert the value ARRIVES, with **both** probes the note requires —
remove it (must fail) and append an argument (must stay green), the second being the
one it says people skip. **34 assertions of that shape survive repo-wide**; the ones
on our own functions are `_prios`, `srcIdx` and `earnedSubHtml` ×2, left for their
own workstreams.

**③ `exit=0` was my trailing `grep`, not `npm test`.** A red suite nearly passed for
green because I read the shell's exit code instead of the log. The CI event then
named a **superseded** head, which would have sent me diagnosing an already-fixed
failure. Both times the honest answer came from reading the actual output.

### Where this leaves the tab

`cpl-chat` **v58 deployed and byte-verified** 2026-08-25 (`02c130977e69e8f9`,
221,310 chars, `verify_jwt:false`), carrying this fix, the memory per-surface caps
and the drafting block together.

**Next:** Sam re-asks the RCCD question in a browser and confirms Moreno Valley now
reads ~2,887 students. No session can — the sandbox is egress-blocked from
`*.supabase.co`.

## 2026-09-17 — My College opens to the public without un-gating anything

Sam set the tab's menu audience to Everyone and it still demanded the team
phrase. The Admin control governs the MENU — its own help text says so — while
two other things governed the PAGE: `if (!signedIn())` in `render()`, and the
same check in `activate()`.

⚠️ **Three of the tab's four gated tables cannot be un-gated.** Measured before
designing anything: `map_college_cr_unit` holds 210,171 rows, 202,618 below
k=10, and **145,554 describing exactly one student** at a named college, course
and credit recommendation with that student's exact credit total;
`map_college_credit_summary` publishes exact sub-threshold headcounts (three
colleges at `students = 1`); `map_college_contacts` is a statewide CCC executive
directory with emails.

So the ratified ADR's shape applied instead of an RLS switch — **two objects,
not one**. Four `_pub` mirrors carry only what may be public; every base keeps
its gate and is never written; rollback is `drop table`. Suppression moved from
render time (which the ADR calls decoration) into
`kb/_publish_college_briefing.py`, the one implementation, with its properties
tested without a database.

**Two ways the client could have failed silently, both now guarded:**

- A **remainder row** fed through the existing grouping lands as "Not
  categorized" / "(no recommendation named in MAP)" — this data's own words for
  MAP being blank. A deliberate withholding would have rendered as somebody's
  oversight. It is now its own row inside the list, with its units still in the
  total so the breakdown reconciles to the headline.
- **A role this reader may not see is not an empty role.** `contactRoster`
  classified by falsiness, so every executive role absent from the public read
  would have read as "Not filled in" — telling a college its VP is missing when
  we simply did not ask.

⚠️ **Mutation-testing found a hole in the TEST, not the code:** deleting the
complementary-suppression loop left the planner SAFE while publishing less, so
every privacy assertion still passed. A privacy test cannot see a utility
regression.

⚠️ **Ordering corollary learned the hard way.** `cobi_admin_surface.js` is
DERIVED from `kb/dependency_map.json`, so the order is stage → rebuild the map →
rebuild the admin surface → run the suite. A local run that passed before the
final map rebuild hid a real regression: `sources()` puts the table name behind a
variable, `REST_CONCAT_RE` needs it to follow `REST + "`, and college-briefing's
read set lost four tables and gained none. Fixed with a SEED pinned to
`function sources\(\)`.

## 2026-10-12 — SkyHolly S370: the UI pass reached a college's page, and the public had been told every college had no contact

**The sweep had never seen the page.** The cobi target opens My College on its scope question, so
the checks passed on a screen with five buttons. `my-college-page` and `-dark` (#2030) stand in each
Supabase read with the table's own columns and invented figures (the tracker is public, so no real
contact or count), pick the college through the page's own controls and open every section.

**The public contact measure read a column the public row does not have.** A signed-out reader
reads `map_college_contacts_pub` (coordinator, counselor, landing page). The contact strategy read
`primary_contact_email`, absent there, so every college read "No contact listed in MAP ... has
nowhere to land" in high emphasis, beside a contacts table on the same page listing its coordinator
("2 of 2 roles filled"). Since the page opened to the public on 2026-09-17. A public reader now
measures the coordinator, else the counselor, the roles the strategy names; signed in, MAP's
primary contact as before. Guard `tests/my_college_public_contact.test.js` (3 of 8 fail on the old
file). The finding came from reading the seeded page's text, not from the a11y checks: a sweep
measures paint, and a contradiction between two sections paints cleanly.

**Two harness lessons, now in `/a11y-pass` step 7.** A seed that clicks with the mouse turns off
`:focus-visible` for the focus the sweep moves later, so all 65 controls read as ringless; seed with
`element.click()` and a `change` event. And a fallback hex is only as safe as the token in front of
it: `--link` and `--warn` exist in neither `:root`, so `var(--link,#0b5cad)` painted raw blue on the
dark ground at 2.47:1.

**The rest of the pass:** 29px of sideways scroll at 320px (a 300px grid floor; every floor is now
`min(Npx,100%)`), section titles as h3 so the items' h4 no longer skip a level, and the controls
converted to underlined words (Sam, 2026-10-09). Clean light and dark at 320, 390 and 1440.

## S386 SkyElm (2026-10-14): My College reads the college's items from the view (#2097)

- **The drafts section read every record's display to keep a few gaps.** At Cerritos that was about 4 MB for 577
  items. It now reads `program_record_college_items` (the view #2093 built for the MAP team queue), one row an item,
  grouped by control number in the view's order (`order=control_number,n`). The page's text is unchanged.
- **A paged read is the guard, not the row count.** Cerritos is under PostgREST's 1,000-row cap today; `jgetAll`
  pages anyway, and a failed page is a failed read (the section stays off), never a short list.
- **The a11y seed stands in for each read the page makes by URL.** Pointing My College at the view left the seed's
  `program_requirement_records` stand-in unmatched, so the sweep would have measured a page without the drafts
  section and passed. The seed now waits for `ul.cb-dr li`: a stand-in that stops matching fails the seed.
- **Prove a test guards the change:** the new drafts test against main's `college_briefing.js` dies on a TypeError,
  and the a11y seed pointed back at the table times out.

## S442 SkyManzanita (2026-10-21): folding My College into CPL Pathways, step 1, and funding moved out

- **Sam's ask and go.** "Thinking we should find a way to consolidate the My College tab with in CPL Pthways. Give it
  a good think and advise." S442 advised three steps (one shared college choice and links; My College's sections in
  CPL Pathways' college view; the nav entry retired) and moving funding out, since CPL Pathways is the page the team
  shows audiences. His go: "go on step 1, move funding to Implementation Funding." The combined tab's name is Open
  Asks Sheet 110 card 1.
- **One choice, held in memory.** `window.CPL_COLLEGE_CHOICE` carries the college between the tabs for as long as the
  page is open and never touches storage, so My College still asks first on a new visit (Sam, 2026-08-21). A choice
  carries its writer (`by`), so a tab never applies its own choice back to itself, and a cleared choice moves nothing.
- **Two spellings of one college.** MAP says "Mt San Antonio College", the catalog "Mt. San Antonio College", "College
  Of The Canyons" against "College of the Canyons". The tabs match names through `cplCollegeShort`, never by spelling.
- **The onActivate boot fires once.** A module that must react on every return to its tab listens to
  `cpl-tab-activated` itself; `CPL_TABS.onActivate` calls its callback on the first visit only.
- **CPL Pathways dropped a picked college when its record list landed** (the index read re-renders the tab and the
  selector started on All colleges). The pick now lives in `pickedCollege`, kept across the re-render.
- **Loading another tab's module credits its tables to you.** CPL Pathways loaded `program_requirements.js` to call its
  `goTo`, and the admin surface (built from the code's loadScript names) then listed reviewer verdicts and addenda
  among CPL Pathways' reads, so the Admin tab could no longer call its data public (admin_tab.test.js, suite 2 on
  #2312). The fix hands the tab a request (`window.CPL_PROGRAM_REQUIREMENTS_GOTO`), which its activate() takes once.
  KB note: `methodology-hand-another-tab-a-request`.
- **My CPL Funding left the page; its renderer did not move.** The funding page already drew the same block for one
  institution through `fundingPanel`, so My College's fold now links there (`?college=<roster key>&view=one` opens the
  My Institution view on a public rendering). The implementation strategies that nested in the block show in Advice.
  The checks that guarded the block read it where it is drawn now, and Do this next is pinned to a strategy the team's
  config holds: the old pattern passed on Start here's text elsewhere on the page.
- **The expenditure reports moved to Implementation Funding** as `reportsPanel`, at the top of the 2026-28 Funding
  view: asked from My College it shows in every state with the sign-in returning to that tab; unasked, only to a person
  MAP lists as a college's contact, so a curator's view gains nothing.

## S443 SkyToyon (2026-10-21): funding moved out, and no tab remembers a choice

- **Step 1 and the funding move landed.** #2313 (one college choice), #2316 (My CPL Funding is a link to the
  funding page's My Institution view) and #2320 (the expenditure reports on Implementation Funding). PR A's last
  failing check (`cpl_funding_how_to_meet_it` 5n) now reads the funding page's block, where Confirm now is the
  in-page button rather than a link. Merging main into PR B kept #2313's `wireSharedChoice`/`applySharedChoice`
  beside the move; the conflict was the reports section #2313 still drew.
- **A link that picks for the reader must not remember the pick.** CPL Pathways' college line (#2312) opened
  Program Requirements with its college added to the stored picks, so every later Program records showed only
  Bakersfield. Sam, asked about it: *"It would be best if tabs didn't remember the previously filtered objects.
  I've noticed it on other tabs as well (e.g., My College)."* #2325: Program Requirements' picks and filters and
  My College's choice last the visit; a hand-off between tabs is marked `handoff`, read once and cleared; stored
  values from earlier builds are cleared once. The rule is in CLAUDE.md beside the UI practices.
- **Sheet 111 (answered 21:58Z):** the combined tab is CPL Pathways; the public funding page forgets its chosen
  institution too, reversing call 9 (Sam picked *forget* over the recommended *keep*; #2327).

## S448 SkyDeergrass (2026-10-22): the fold done, steps 2 and 3

- **Sam's go, twice.** *"go on step 2"*, then *"go on step 3."* Step 2 is #2355, step 3 is #2356.
- **One renderer, a second host.** `CPL_COLLEGE_BRIEFING.mountInto(host, college)` draws My College into a host
  another tab owns, marked `data-cb-embed`. `render(root)` asks the root, never a flag in `state`: `state` is shared
  with the tab, and the async loads (roster, live metrics, the funding model) render into whichever root they were
  handed, so a module-level "embedded" switch would paint the embedded layout into the tab or the reverse.
- **The host's picker chooses the college.** The embedded view drops the scope question, the picker, *Welcome*,
  *Choose another college*, *Change view* and its second copy of the CPL Visual, the extract and *Open CPL Pathways*.
  The catalog's spelling finds MAP's name through `choiceKey`; a college My College does not hold says so.
- **Load on open.** CPL Pathways' section is a `<details>` that loads `college_briefing.js` on its first open, so
  the tab's own load is unchanged. Its open state survives the re-render the table's list causes (`mineOpen`).
- **The admin surface tells the truth about a fold.** Loading My College's module credits CPL Pathways with its
  reads (and `cpl_funding.js`'s writes, whose editor runs only on Implementation Funding). S442's pitfall was a
  module loaded for one call; here the tab really draws the data, so the credit stands, and `tab:cpl-pathways` maps
  to My College's own DR-09/CA-06. `admin_tab.test.js`'s all-public example now makes every table the tab reads public.
- **Off the menu is a `cobi_nav` flag.** `hidden` takes a tab off the menu and leaves it routable, the switch the
  Admin tab offers. Applied through `supabase-migrate.yml` like S417's unified-courses (receipt
  `kb/receipts/cobi_nav_my_college_hidden_2026-10-22_s448.sql`), then `.apply` restored to main's.
- **The hand-offs that pointed at the tab.** CPL Pathways' *Open My College* is gone. The statewide map's *Create
  Handout* now hands the college over in memory with `open: "my-college"`, and CPL Pathways opens the section; the
  old stored-key hand-off and its two lockstep checks retired (check floor 16 to 14). Sierra Training's *Try it in:
  My College* still opens the tab by address: cpl_chat.js delivers it only into a dock inside `#tab-college-briefing`.

## S493 SkyThimbleberry (2026-10-26/27): the MAP link with each exhibit's builder, on every adoption surface

- **Measure the premise before building on it.** The side session's note said the joined IDs in a Could Adopt row
  looked like each college's own exhibit. MAP's API (`college`, its owner field) says otherwise for 44 of the 73
  multi-ID rows: one college built two or more of the joined IDs (DLPT Spanish: six IDs, one builder). And MAP's own
  table lists the *articulating* colleges, row by row, which is where "under Chabot" came from: Saddleback built
  `MAPICI-DREB1-1-001`. In a sample of 40 joined IDs, MAP's table opens on another college for 9. Sam ruled the chip
  names the builder (Sheet 134 card 1).
- **A visually hidden span needs a positioned ancestor.** EACR's table scrolled the page sideways by 666px at 390px:
  the chip's screen-reader span was absolutely positioned with no positioned ancestor, so it anchored to the page
  from inside the table's own scroller. `position:relative` on the chip fixed it; main passed the same target, which
  is how the cause was isolated.
- **A title index beats a per-surface join.** CPL Pathways, My College and CER name a credential by its common title;
  one `by_title` index in the verify file (2,620 titles; CER joins 2,189 of 2,453) serves all three through one
  module, `map_links.js`, instead of three copies of the chip.
- **Cap a line a reader scans.** A card can fold 55 IDs from 48 builders; the could-adopt line shows one chip per
  builder, at most six, and the full list stays in the card.
- **Cross-repo order.** The vault's sheet coverage reads the tracker's main, so a tracker PR that adds or drops a
  NEEDS SAM marker merges before the vault PR that adds or drops its card.

## S494 SkyWhortleberry (2026-10-27): Sierra's MAP links

- **A surface that holds titles reads the same index.** Sierra's could-adopt context comes from
  `college_adoption_opportunities` by common title, so cpl-chat reads `by_title` and `found` from the verify file and
  prints one link per building college under each credential (#2491). The test runs Sierra's lifted block and
  `map_links.js` over all 2,620 titles and requires the same IDs in the same order, so the two surfaces cannot drift.
- **A rule prints only beside its links.** The MAP LINKS rule appears only when a line does; with no index or no listed
  title the context is byte-identical to before. That is what made the post-deploy smoke failures traceable: 7x names
  no college and 9 died in the vector search before the new code runs, so neither could reach it.
- **A lifted region is a contract.** Two Sierra tests lift a long span of `index.ts` and evaluate it as JS; a fetcher
  with an object type and a `Deno.env` read inside that span broke both. The fetcher sits beside
  `fetchStatewideCatalog` now, outside every lifted span.

## S881 (2027-01-02): the tab is gone, and its sections stand on the college's page ([#6200](https://github.com/CPL-Initiative/cpl-project-tracker/pull/6200), [#6220](https://github.com/CPL-Initiative/cpl-project-tracker/pull/6220))

- **A tab retires once every section has a named place.** [#6220](https://github.com/CPL-Initiative/cpl-project-tracker/pull/6220) lists each section of My College beside where it stands
  now, and names the three pieces that got no place: one region's totals, the count of students under each CPL type (MAP names a
  credential on about 4% of student records, so the counts read far too low) and the fold on a partner's view.
- **A module outlives its tab.** `college_briefing.js` lost 3,800 lines and keeps the *My CPL Funding* block, since the public
  funding page draws it. That block was compared for 119 institutions in all four scenarios, before and after, letter for
  letter.
- **The old addresses are part of the page.** Bookmarks, *Create Handout*, *Try it in: My College*, a program record and the
  MAP team's queue all led to the tab. Each opens the college's page now (`tests/old_addresses_land.test.js` holds the addresses).
- **What an absence says was tested on a college that has the program.** That finding, *Not matched*, is in
  [the note on dropped rows](kb-notes/methodology-a-dropped-row-still-needs-its-own-name.md).
