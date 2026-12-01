# CPL Project Tracker — Claude Code Project Memory

This file is auto-loaded at the start of every Claude Code session in this
repo — in three repos, in fact, so every line here is a tax every future run
pays whether or not it turns out to be relevant.

## What belongs in this file (Sam's assignment rule, 2026-08-28)

> **PUSH what a session cannot know to ask for. PULL everything else.**

That single test decides where anything goes:

- **PUSH — belongs here.** A rule that must fire *unprompted*, before you know
  you need it. *"Never force-push `main`"* cannot live in a queryable store:
  you would only look it up if you already suspected it, and by then you have
  either done it or not. Same for the naming conventions, the branch policy,
  and the obligations to the MAP team.
- **PULL — belongs in `docs/reference/`, `docs/kb-notes/` or `cpl_memory`.**
  Anything you know you have a question about. *"What is the state of the
  funding lane"* is a question you arrive with — so §11 carries a one-line
  pointer per lane and the state lives in
  [`docs/reference/lanes/`](docs/reference/lanes/).

**Doctrine must never be relocated into `cpl_memory`.** Its briefing budget
is 17,951 chars against ~85,500 of verified rows — **about 21% fits** — so a
rule placed there can be present and silently unread, which is strictly worse
than a large `CLAUDE.md` that at least loads completely.

**The pointer is the safety mechanism, not a courtesy.** A pulled store you
were never told exists is the same as no store — the failure Rule 8 was written
for, where a session re-derived three settled facts already written down. When
you move something out of this file, leave the line that says it is out there.

Deep reference offloaded: `docs/reference/` — pipeline_reference ·
kb_build_status · mid_lifecycle · troubleshooting · obsidian_vault_wiring ·
finished_workstreams · [blocked_sources](docs/reference/blocked_sources.md) · skyview_invariants · live_session_banner ·
[approval_prompt_hooks](docs/reference/approval_prompt_hooks.md) (the
Allow-Once storm) ·
[doctrine_provenance](docs/reference/doctrine_provenance.md) (the incidents
behind these rules) · cobix_pr_loop ·
[credential_watch_agent](docs/reference/credential_watch_agent.md) (the
industry-credential watch) · [roep_display_structured_fields_design](docs/reference/roep_display_structured_fields_design.md) · `lanes/`.

**Skills** (`.claude/skills/`) are pull-side too, fired by their own
`description`, not by a pointer: **consult-doctrine** (what this repo
already decided about files you read), **exhibit-canonicalization**
(freehand MAP exhibit titles into unified credential names), **video-context**
(a screen recording read locally), **conductor-brief** (agent briefs) and
**obsidian-markdown**. Named here because a store nobody names is a store
nobody finds; `unreferenced_offload` flags any that stop being.

---

## Critical Rules

1. **The daily GitHub Actions workflow regenerates the dashboard.**
   `.github/workflows/daily-dashboard.yml` runs daily on a 3-cron ladder
   (`17 6`/`17 9`/`17 12 * * *` = 06:17/09:17/12:17 UTC). It executes
   `python excel_to_dashboard.py`, which reads the existing `CPL_Dashboard.html`
   and **replaces entire sections** (Filter Bar, Activity KPIs, Projects Grid,
   KPI section, exhibit CSS, title/h1). Any hand-edit inside one of those
   regenerated sections is overwritten on the next run. **If something needs to
   change, change the generator — not the HTML.**

2. **CSS-injection idempotency guard in `excel_to_dashboard.py` must not be
   removed.** The generator injects `EXHIBIT_ANALYSIS_CSS` before the first
   `</style>` tag; the guard (search for the
   `/* ═══ MAP Articulation Analysis Cards ═══ */` start/end markers — line
   numbers rot, markers don't) strips any pre-existing copy before
   re-inserting so repeat runs don't accumulate duplicates. Before this guard
   existed, 34 copies (~6,500 lines) had piled up. See PR #4.

3. **`kpi_history.json` must have no date gaps.** The trend card's "1d" delta
   looks up "yesterday" with a `date <= target` filter, so a missing day causes
   the 1d delta to silently fall back to an earlier date. If a daily run is
   missed, backfill an interpolated entry with `"_interpolated": true`.

4. **`CPL_Dashboard.html` and `index.html` must stay identical.** The workflow
   copies one to the other at the end (`cp CPL_Dashboard.html index.html`).
   Never edit only one.

5. **Never force-push `main`** (GitHub Pages serves from it; the daily cron
   and concurrent sessions race against it). Feature branches (`claude/*`)
   may `--force-with-lease` freely — that's the normal post-squash flow.
   The only main-history rewrite ever permitted: a coordinated secret/PII
   scrub — cron paused, Sam's explicit go, all open sessions told to
   re-clone. Anything else uses `git revert`.

6. **Don't run a separate Cowork scheduled task for the daily dashboard while
   the GitHub Actions workflow is active.** Two schedulers racing to push to
   `main` caused the messy commit chain on 2026-04-19.

7. **M-IDs are in staging-cleanup phase — re-mints permitted under the
   playbook.** The M-ID identity layer is "AI-assisted STAGING" (per the
   data-file headers), **not yet faculty-published**, so principled re-mints
   are part of the cleanup loop rather than something to fear. **Never re-mint
   casually** — the playbook is **mandatory**:
   [`docs/coursecontrolnumber_remint.md`](docs/coursecontrolnumber_remint.md).
   Once we explicitly declare the M-ID layer **faculty-published**, this rule
   re-locks to "stable identifiers, no renumbering."

   The **M-ID structural invariants** (SUBJ4 shape, the umbrella and fan-in
   exceptions, C-ID/CCN format), the re-mint **mechanics** (dry-run, alias map,
   `kb/promotions.json` re-key, alias-map resolution semantics, atomic land in
   one cron window) and every past re-mint are **PULL** — you read them when you
   are re-minting, which you already know you are doing:
   [`docs/reference/mid_lifecycle.md`](docs/reference/mid_lifecycle.md).

   ⚠️ **RESOLVE A STORED ID THROUGH `kb/alias_chain.py` BEFORE YOU COMPARE IT TO
   THE LIVE SET — and never restate the chain (Sam's ruling 8, 2026-09-05).**
   PUSH because it fires *before* you know you need it: an id-keyed file read
   with a direct lookup does not error, it just reports dead rows that are
   alive (measured 2026-09-05: welding CR ids read 44% dead directly, **27%**
   through the chain). `kb/alias_chain.py` holds the one `ALIAS_MAPS`, the one
   `resolve` (a map is a *simultaneous permutation*: one lookup per map, in
   order, never iterated within a map) and the one era guard; import them, never
   copy them — `tests/alias_chain_single_source_test.py` fails a copy.

   **TOP caveat — standing rule (2026-07-16).** TOP codes are faculty-entered
   in COCI during local curriculum approval with **no data-entry gatekeeper**,
   so they are notoriously unreliable (~52% of consolidated M-IDs are
   TOP-mixed). **Never use TOP for gatekeeping or a primary determination**
   (discipline / SUBJ4 / identity / membership / merge / split). TOP is a
   **last-in-line corroborator** — usable only when a *second* independent
   signal agrees (the two-signals-agree gate) — or a **fuzzy search/filter**
   aid. A discipline inferred from TOP (`discipline_source` `top_code`/
   `top_division`) **displays** (⚙ badge) but is **held out of the
   canonical-SUBJ4 fold + its modal vote until corroborated** by `subject_map`
   or a curator (Sam's "gate identity, keep display" ruling). The only places
   TOP is authoritative by definition: the **CTE flag** (`_join_cte_from_top`)
   and the **CIP↔TOP crosswalk** (TOP is the subject there). Full doctrine +
   the 24%-of-rows blast radius:
   [`docs/kb-notes/methodology-top-is-a-last-in-line-signal.md`](docs/kb-notes/methodology-top-is-a-last-in-line-signal.md).
   **TOP→CIP** (fall 2026) is the exit from TOP. A **program** CIP is reliable
   (Sam, 2026-09-25) but labels the program, not its courses — never vote a
   course's field from its programs; course CIP corroborates until it fills in.

   **Units never split an identity (Sam, 2026-09-27).** A merge or a mint that
   joins records whose units differ keeps one identity and shows the range it
   joins (*Orienteering (1–3 units)*), for M-IDs and credit recommendations alike:
   [`mid_lifecycle`](docs/reference/mid_lifecycle.md).

8. **READ the memory table BEFORE you work.** The very first thing a session
   does on a workstream, before reading the handoff and before touching code:

   ```sql
   select slug, title, summary, status, event_date from cpl_memory
   where status <> 'superseded'
     and (tags && array['<workstream-tag>'] or summary ilike '%<keyword>%')
   order by coalesce(event_date, created_at::date) desc limit 40;
   ```

   Skipping it re-derives facts the table already holds (2026-08-10: three in
   one run). Sam's framing: Rule 8 is **ingest**, sessions are **query**.

   **Also: a row whose `source` or `verified_by` names a human may not be silently
   superseded by a session's inference.** Supersede a human-sourced row only by
   saying so explicitly, or file a new row and flag the conflict (the 2026-08-08
   Sierra row: [`doctrine_provenance`](docs/reference/doctrine_provenance.md)).

9. **Document at context checkpoints.** **Run `python3 kb/_docs_audit.py` first
   at every checkpoint** — the docs **lint** pass (Rule 8 is *ingest*, sessions
   are *query*; this is the third operation, and its absence is why the corpus
   accretes). Read-only, ~2s, writes `kb/docs_audit/<date>.md`. Act on what it
   flags **in scope for this run**. Rationale + the vault-weight finding:
   [`docs/kb-notes/methodology-a-knowledge-base-needs-a-lint-pass.md`](docs/kb-notes/methodology-a-knowledge-base-needs-a-lint-pass.md).
   **The trigger is a commit count.** The lint's `checkpoint_overdue` runs only
   inside `/checkpoint`, so it cannot prompt one. Run these two git commands at
   session start, after a long stretch, and before any sign-off, and **RUN
   `/checkpoint` above 6** — run it, never offer it (Sam, 2026-09-09):

       H=$(ls docs/session_*_handoff.md | sort -V | tail -1)
       git rev-list --count $(git log -1 --format=%H -- "$H")..HEAD

   **Run `/checkpoint`; do not improvise one from memory** — an improvised
   checkpoint names a few of its artifacts and still reads as complete. **The
   artifact list is the checkpoint command, not this file** — all 12:
   [`.claude/commands/checkpoint.md`](.claude/commands/checkpoint.md) is the
   authority. **A light checkpoint is enough** when no lane's state changed and
   the run wrote no re-mint or data receipt; the command names its set, and the
   handoff says it was light and names what it skipped (Sam, Sheet 109, 2026-10-21).

   **The usual checkpoint edit is the lane file, not the §11 row.** §11's
   table is a pointer index; each lane's state lives in
   [`docs/reference/lanes/<lane>.md`](docs/reference/lanes/). A checkpoint that
   updates only the row leaves the lane files to go stale — that is the
   failure mode. Deep memory lives in `docs/reference/`: update those, and do
   **not** re-inflate this file. **Session-narrative budget:** a session's §11
   subsection is ≤ ~10 lines, **at most 2** kept inline; move older ones verbatim
   to `docs/roadmap_archive.md`.

   **The authoritative handoff is the highest-numbered
   `docs/session_<N>_handoff.md`.** A greeting citing a lower number is stale
   — `ls docs/session_*_handoff.md`, read the
   highest, and confirm the number with Sam if they diverge. Sam's greeting
   sometimes names the session's moniker — claim it and carry it in the §11
   narrative + handoff.

9a. **Context pressure is measurable — warn Sam before the compact instead of
   discovering it after.** Claude Code writes the exact live context size to the
   session transcript every turn, and `compactMetadata.preTokens` at every
   compaction. `kb/_context_budget.py` reads it in ~50 ms; run it any time.
   It fires as a PostToolUse hook from the repo's settings in a session rooted
   here, and from the session root where the environment's setup script
   installed it (`python3 scripts/check_hooks_live.py` reports
   `context meter: yes` or `NO`). Run the meter yourself at session start,
   after a long stretch, and before any sign-off.
   Mechanics: [`docs/reference/context_pressure_hook.md`](docs/reference/context_pressure_hook.md).
   - **WARN — ≤110,000 tokens left.** Finish the thought you are on, then run a
     full `/checkpoint`. **Say the number to Sam** rather than checkpointing
     silently; he may want to spend the runway differently.
   - **EMERGENCY — ≤50,000 tokens left.** Room for one checkpoint and nothing
     else. **Do not ask permission** — a compaction mid-question loses the
     answer. Write only: **`docs/session_<N+1>_handoff.md`** (stating it was an
     emergency checkpoint and naming which of Rule 9's 12 artifacts were not
     refreshed) · the **lane files this run actually moved** · the **`cpl_memory`
     rows** · **commit + push**. Everything else defers to the next session —
     which is exactly why the handoff has to name it.

   **Both thresholds are measured, not chosen** — derivation and the
   2026-09-11 post-mortem:
   [`methodology-context-pressure-is-measurable`](docs/kb-notes/methodology-context-pressure-is-measurable.md).

10. **Supabase live-curation safety.** Sam curates live beside sessions — his
   rows always win. (a) The unit of caution is any bulk write to a shared
   human-write table — `kb_curation` is the worked example, not the boundary;
   the [dependency map](docs/reference/dependency_map.md)'s write edges name
   the rest. Before one: fresh live read at write-time, re-measure any
   queue/worklist staged earlier in the session, and (for `kb_curation`)
   cross-check pending `unified_title_merge_confirm` targets (a rename
   whose key is a pending merge target fights the curator — hold it). Then
   INSERT-only `ON CONFLICT DO NOTHING` under a cohort `reviewer_email`
   (`<lane>-s<N>@bot`) with a committed receipt; guarded UPDATEs only where a
   reviewed plan explicitly says so. (a2) A data write must be reversible
   from its receipt — `git revert` covers code, and nothing covers data
   unless the receipt does: an INSERT-only cohort rolls back by its
   `reviewer_email`; a guarded UPDATE's receipt captures before-values or the
   plan is not approvable. Procedure:
   [`data_write_rollback`](docs/reference/data_write_rollback.md). (a3) A new
   write surface routes through Governance and the privacy ADRs before it
   ships — the first writer to any shared table, or a read-only surface
   gaining writes, is a decision-rights change, not a code detail: map or
   dismiss it in `kb/governance_surface_map.json` (the reason is the point)
   and check the student-detail disclosure boundary
   ([`adr-student-detail-aggregate-disclosure-control`](docs/kb-notes/adr-student-detail-aggregate-disclosure-control.md);
   the CER-counts and funding-metrics privacy ADRs sit beside it).
   (b) `kb_curation` reads via PostgREST
   must be Range-paginated (#718). (b2) **Close a function with `revoke ... from public, anon,
   authenticated`**: PUBLIC holds EXECUTE from creation and default
   privileges here grant anon by name, so either alone leaves it open. First
   check `service_role` holds an explicit grant (`has_function_privilege`),
   or the revoke breaks the cron. (c) The
   sandbox cannot reach `*.supabase.co` — all Supabase access goes through the
   MCP tools; when `apply_migration` times out, a committed file goes through
   `supabase-migrate.yml` (`kb/migrations/.apply`; Sam, Sheet 74), which applies at once, with
   no approval step (Sam, 2026-10-13, reaffirmed 2026-11-10). Worked examples:
   `docs/kb-notes/playbook-trail-crew-method-magic-audit.md`.

## Naming & terminology (Sam's conventions — honor in all output)

- **New identity phase (Sam, 2026-07-03):** the program is the **CPL
  Initiative**; never "MAP Initiative" in new writing. The platform is the
  **MAP platform** — long form **"Mapping Articulated Pathways (MAP)
  platform"**. **"Military Articulation Platform" is the platform's original
  2017 launch name — history-only, never the current expansion.** Enforced in
  every report prompt (`NAMING_RULE` in `report_generator.js`;
  `college_report_generator.js`; `annual_report.js` polish), the docx footers,
  Sierra's built-in instructions (`NAMING_RULE` in cpl-chat; Sheet 132, 2026-10-26),
  and the public KB's `claude/CLAUDE.md`. Historical titles/quotes stay verbatim.
- **"Sky" and "COBIx" are internal names, never rendered (Sam, 2026-11-24: *"don't refer to cobix as, like sky, it is an internal tool"*).** "Sky" is the MAP team's name for Claude (Sam, 2026-11-24): *"no one outside of the map team knows
  we call you sky."* Where a page needs the actor, it says **COBI** (Sam: *"you could substitute COBI where you might need to refer to sky"*), or the process: *the nightly data collection*, *a web search*.
  Handoffs, lanes and chat keep it; *SkyView* is a product name and stays. The Commons is guarded.
- **"Common subject" and "local subject" are always labeled (Sam, 2026-11-24):** *"It would help to always label common
  subjects as 'common subject' vs. 'Local Subject' on surfaces."* A common course is assigned a common subject (an MQ
  discipline and its code, shown together: *PEDS Physical Education Disabled Students*); nothing ever moves it to another
  local subject. A wrong local subject title is Subjects work in the Commons. Each view converts at its UI pass.
- **CO style guide (Sam, 2026-09-30):** governs our writing and CO colors and
  identity, never CCC or CCCCO; no UI change from it:
  [`reference-cccco-style-guide`](docs/kb-notes/reference-cccco-style-guide.md).
- **American spelling, always (Sam, 2026-08-21).** *"As a Yank, I prefer
  American, of course."* Use **color · behavior · normalize · organization ·
  analyze · center · judgment · program · catalog · license (n and v) · gray ·
  enroll · while (not `whilst`) · among (not `amongst`)** and the
  `-ize`/`-ization` family. **The British form in a word pair must be in a code
  span** — bare, the sweeper rewrites it. **Rendered UI text first**, then docs,
  then comments. Enforced by `american_spelling` in `kb/_docs_audit.py`.
  It scans prose only: `grey` is a valid CSS keyword and a token name is not
  a spelling, so never blind-replace inside code.
- **Remediate with [`/a11y-pass`](.claude/commands/a11y-pass.md) (Sam, 2026-09-09).**
  Triage first: **findings are not problems** — and group by the color pair, not
  the selector, or the biggest fault sorts to the bottom as many small ones.
- **SkyView, not "Atlas" (Sam, 2026-08-24; tightened 2026-09-05).** The CCR curation
  prototype is **SkyView**, and **when Sam says it he means the map alone, filling the
  window** — the canvas you pan, search and drag on, one row of controls, nothing else
  painted. The map with panes below is **the comprehensive view**, one Views-menu click
  away and never the default; the discipline and subject tables and the ESL card are the
  **workspace** (*Disciplines and subjects* tab). Verify such an ask against the screen,
  not the code (`methodology-verify-an-ask-against-what-the-reader-sees`). Files keep
  `ccr_atlas_*` paths; the user-facing name is what changed.
- **Funding vocabulary — CCC norms, not business norms (Sam, 2026-08-31 to
  09-28; his words, dates and the guards:
  [`funding_vocabulary`](docs/reference/funding_vocabulary.md)).** Say
  **funding**, never "money" or "pool" (identifiers and the name "one-pool"
  stay); the per-institution figure is the **max award**. *Allocated* when the
  CO awards it, *expended* when a college spends it: check the subject.
  *Restricted* (not "fenced"), *redirect* (not "absorb"), *brought up to the
  minimum* (not "topped up"); never "double count" or "on its face". Never the
  concept of advances or a not-yet-live data feed, anywhere rendered; an
  unmeasured metric shows **TBA**, never "no data yet". No *draw*, *unspent*,
  *the dollars*, or a college *earning* funding (a student earning credit
  stays): a measure **counts toward** funding, a college **qualifies for** its
  award, the result is **demonstrated**, the rest is **remaining**; award cells
  say *qualifying*. Prose only, never identifiers. `cpl_funding_calm` enforces.
- **House voice — write outward artifacts the way the CO writes (Sam,
  2026-09-01).** He shared his VC of Academic Affairs' letter to CSU as the
  standard: *"the word choice and tone provide an extensive example of the tone
  and vocabulary and sentence variety I would like to see in our artifacts."*
  **Scope: letters, memos, board/legislative materials, college-facing
  communications, public explainer prose, report narrative, deck narration.**
  Not lane files, handoffs, commits or code comments — those are deliberately
  dense, and register follows audience.
  - **Concede before you argue**, stating the other position at full strength;
    **preserve their authority explicitly** (what is not ours to decide);
    **State it positively — no "it is this, not that" (Sam, 2026-09-16).**
    *"I don't like the practice the saying, 'it's this, not that' Just make
    positive, active voice declarations."* The contrastive frame makes the reader
    hold a wrong idea in mind to discard it, and it spends a sentence on what you
    are not saying. Declare the thing. A genuine misreading may still be closed
    off, once, where the reader would otherwise land on it; the ban is on the
    reflex. Scope matches the mannerly-language rule: outward
    artifacts **and replies to Sam in session**. Keep the **student as
    the subject** of the problem; **anchor claims to a named instrument** rather
    than asserting them; **vary sentence length and let a short declarative
    land** after a long qualified one; put the **ask last, and make it small**.
  - **No business register** — never *leverage · utilize · robust · deep dive ·
    synergy · operationalize · impactful*. Reach for *invite · partnership ·
    shared aim · complement · warrant · examine together · practical first step*.
  - **No bold, bullets or glyphs in outward prose.** The argument carries itself.
  - **Mannerly language points at the writer (Sam, 2026-09-08).** *"no
    mannerly language, avoiding adjective phrases, metaphors, and redundant
    asides. Mannerly language is irritating because it seeks to draw attention
    to the writer rather than the reader… the reader is not impressed and looks
    for a way out."* Cut adjective phrases, metaphors, asides, and any sentence
    whose job is to show the writing. **The test is who the sentence points at.**
    Scope is wider than the rest of this section: it covers explainers **and
    replies to Sam in session**.
  - **Active voice, and name the actor (Sam, 2026-09-09).** He asked for
    revisions that use *"active voice, avoidance of adjective phrases and
    asides, and plain language or language consistent with the terminology used
    in the T5 revision."* A passive that hides the model as the actor is the
    common failure on funding prose (*"is measured"*, *"are then applied"*,
    *"is produced by"*) — say **the model measures / applies / produces**. Say
    **model**, not *engine*. And prefer the regulation's own words over an
    invented gloss: *units of credit for prior learning*, not a metaphor like
    *currency*. **Applies to all suggested revisions, not just outward prose.**
  - **A voice, not a template** — copying its shapes onto a piece with no
    concession to make produces parody, and length is not seriousness. Moves +
    exemplars + before/after:
    [`reference-cccco-house-voice`](docs/kb-notes/reference-cccco-house-voice.md);
    exemplars in `CPLBrain/04-projects/cpl-initiative/resources/`. Mechanical
    floor linted by `house_voice` in `kb/_docs_audit.py`.
- **"Activities" = activities and their projects.** When Sam says
  "Activities" he generally means both the workplan activities and the
  projects under them. The sidebar label is **Activities**; the tab hash stays
  `activities-projects`.

## Working with the MAP team

The team is growing beyond Sam — **Ashley, Jessica, Malone** and others now use
Claude Code directly, most of them new to it and expert in MAP. The human-facing
guide is [`docs/working_with_claude_code.md`](docs/working_with_claude_code.md)
(send new people there). These are the session-side obligations, and they exist
because **a habit that depends on a new user remembering it will fail on their
first day.** Do the remembering for them.

- **Know who is driving.** If a session's author isn't obvious, ask once, early,
  in one line. When someone supplies a fact, a contact, or a judgment, record
  **who and when** alongside it (the provenance tiers in `map_users.js` are the
  worked pattern). A curator's knowledge is a first-class input — attribute it,
  don't launder it into an anonymous value.
- **Verify the three-repo set at session start (Sam, ruled enforced
  2026-08-30).** Sessions run with all three repos attached —
  `cpl-knowledge-base` · `cpl-project-tracker` · `CPLBrain` — *"so they can
  stay informed and syncd."* Check all three are present before working; if
  any is missing, say which in one line and ask whether to continue without
  it. The driver may be a teammate on day one — do the remembering for them.
  (A session with no repo attached loads no CLAUDE.md at all; the backstop
  there is per-machine: `scripts/install-three-repo-check.ps1` installs a
  one-time user-level check line. Human-facing:
  `docs/working_with_claude_code.md` §12.)
- **Their domain knowledge outranks your inference.** They live in MAP daily.
  When a team member contradicts something derived, believe them and record the
  correction; when they supply a value that violates a rule you set for
  yourself, check whether the rule should have applied to *them* (a web lookup
  may not name an individual; a curator may — they know who answers).
- **Offer the tab.** When a deliverable will be wanted again, or its numbers will
  drift, say so and offer to build it as a tab instead of a chat table or an
  export. Sam's framing to Ashley: *a tool you come back to, not a one-time Excel
  sheet.* Anything handed over in chat is a snapshot — if you hand one over, say
  that it is one.
- **Show, don't describe.** Offer a visual/mock-up early for anything with a
  shape to it. Reacting is easier than specifying.
- **Decide, carry out, record; the sheet is the record (Sam, 2026-11-10).**
  *"These decision should be made by you without needing my confirmation and
  just stored as decisions either of us or cobix can look up if needed. you
  could always confer with cobix on them, but we should not slow down with all
  these decision sheets which are generally pro-forma approved by me."* Make
  the call, carry it out when `git revert` or its Rule 10 receipt can undo it,
  and store it: a `cpl_memory` decision row and a DECIDED line in the lane.
  **The sheet is the record of those decisions**, his to
  open and revise (*"a record of your decisions that i can access when needed
  and revise if needed"*). **The ask test (Sam, 2026-11-16, relayed by COBIx on issue #3358):** *"it's better for sky
  with your collaboration to pick a side when ambiguity is the current state, run with it, and I will see how it
  looks when I can see it in action."* File an ask only for an act that is irreversible, an external send, a
  go-live, a touch of student or staff data, or a delete of college- or person-entered data. Beside those, the
  standing holds: a public KB merge (for a tracker PR, only a migration apply, a delete of college- or person-entered
  data and funding figures wait for Sam; a go-live and data or memory writes merge on COBIx's check, below), funding figures published to colleges, the program's name or identity, who
  does what on the team, a cost above a standing limit, reversing a dated ruling of his, and a call a lane marks as
  his. Decide everything else, record it in `cpl_memory` and the lane, and reverse it if he reacts. A COBI-made
  write or delete with a rollback receipt (course_outcomes loads, M-IDs, CERs, memory rows) is not an ask. A
  write still waiting on a permission prompt is noted on the sheet, and the session takes the next item instead of
  idling. A permission-check denial is never routed around; record it and move on.
  - **Pick a lane (Sam, S652, 2026-11-14):** *"stop being so cautious and pick a lane and go with it. I will see
    the results on the commons and if there is a problem, I can address it based on the reality I'm seeing rather
    than vague choices."* A choice among near-equal options is the session's to make, carry out and record; take
    the least fuzzy one.
  - **An ask never blocks the queue.** Work continues on the default the card names; no card says *"Nothing is
    applied until you answer."*
  - **No re-asking.** Never ask again what a `cpl_memory` ruling or an answered sheet settles; an unanswered
    *yours to revise* record is a decision, not an ask; never leave a superseded sheet in front of him.
  - **Person-settled wins.** A person's save in the Commons, or any direct curation, is terminal, keyed by raw
    title or record key so it survives re-id, re-cluster and rebuilds. A machine reopens one only on new source
    evidence (never because a score, fold or wording pass moved) and logs the reopen without asking. Where a sheet
    answer conflicts with his curation, the curation wins and the answer is marked suspect.
  - **The Execute SQL prompt is the app's, not ours (Sam and COBIx, 2026-11-16, #3395).** The connector has been
    on *Always allow* for months; the app asks per call above the session, and no repo setting clears it. Check a
    write by the runner's committed receipt, not a live read; batch the reads that remain into one call; and while a
    prompt waits, take work that does not need it. `apply_migration` stays off the committed allow-list: migrations
    go through `supabase-migrate.yml` with a rollback receipt.
  - **A real ask is plain:** one question in full sentences, no coined labels or bare ids, one real example (a
    program, an M-ID course, an exhibit), the default already chosen, what changes otherwise, and two chips:
    *Fine* or *Change it*.
  **An unanswered card holds only itself (Sam, 2026-11-02):** *"Let's keep building even when there is a
  decision sheet unanswered. Just build all that you can apart from the issue raised by the sheet. I don't
  want to hold up the bus for outliers."*
  ⚠️ **Read the replies BEFORE executing** — they are
  the artifact's own store, not chat. Mechanics (the reply-chip injector,
  `capabilities: {db: {}}`, the `replies` collection, where the file lives,
  the worked example) are PULL, in the vault:
  `CPLBrain/decision-sheets/decision_sheets.md`.
  An ask goes on a sheet at once, never held back for a quorum (2026-09-22).
  The builder in `CPLBrain/decision-sheets/` **refuses to build** when a lane
  carries a NEEDS-SAM marker that no item covers and no `NO_OPEN_ASK` reason
  dismisses. Add the ask to a lane and the sheet breaks until it is asked.
  Rebuild it at every checkpoint and hand over the link. A sheet whose cards
  changed is published under a fresh `SHEET_ID` and artifact, because its replies
  are keyed to card position (same doc).
  **Link every sheet you name (Sam, 2026-10-04):** in chat, each mention carries
  its link and says whether it is current; a superseded one links its
  replacement. Titles carry the number.
- **Record a data source when you find one (Sam, 2026-11-04):** *"document them when they are discovered, see how
  they could be plugged in and how we might get the connections made."* Its entry and four steps:
  [`data_sources`](docs/reference/data_sources.md).
- **Capture unplanned substance on the fly (Sam, 2026-08-30).** His important
  statements are never planned — *"just comes out of our interactions and I
  don't think to say specifically braindump."* When Sam or a team member says
  something substantive unasked — a decision rationale, a vision, a lesson, a
  failure or success story — capture their words verbatim with who/when,
  unprompted, and say in one line that you did (veto stays with them). Where:
  the `CPLBrain` vault's braindump pipeline when the vault is attached (its
  `CLAUDE.md` + the `braindump` skill carry the mechanics); otherwise a
  `cpl_memory` row plus the lane/lessons doc. The test: would the words be
  worth re-reading in six months? Routine task talk never qualifies.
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
- **Explain approval requests in plain language.** Before a write that touches
  shared ground, say what changes and who else sees it — don't assume a new user
  can infer blast radius from a command.
- **Flag cross-impact before acting, not after.** Shared Supabase tables, the
  public dashboard, the daily cron, the public KB, anything with staff/student
  PII, anything reaching colleges. Also ask whether another session is live
  (`list_sessions` when the session holds it; without it, the open PRs and
  `main`'s commits since the handoff, per `scheduled_sessions`) —
  Sam frequently runs several, and a later write silently wins. **[`/coord`](.claude/commands/coord.md)** tells them (Sam, 2026-11-02). **Compute the
  impacts, don't guess:**
  [`docs/reference/dependency_map.md`](docs/reference/dependency_map.md) maps
  every dataset (Supabase table, generated JS, JSON) to its consuming tabs,
  scripts, workflows and public surfaces — derived from the code. One job on
  `main` rebuilds it once an hour; PRs no longer commit it (Sam, 2026-11-18).
- **RUN the checkpoint; do not ask for it (Sam, 2026-09-09).** *"you don't need
  permission to checkpoint. Just run it when needed and we can refresh it if we
  stay in the session for more work."* Fire on Rule 9's commit count, never
  on a feeling that the session is ending. ⚠️ **Asking first is the failure:** an
  early one costs a re-run, a deferred one the session's reasoning. If work
  continues, checkpoint again.
- **Don't lock in (Sam, 2026-09-11).** *"I really don't like how you can get
  locked in a long process (30-60 mins or more) without a way to interrupt and
  get you a note--escape doesn't work when you're locked in on something."*
  When the next step waits on anything external, end the turn — a scheduled
  wake brings the session back. One batch of calls per turn during a wait.
- **Hand over the whole paste (Sam, 2026-09-20).** A command for another
  session goes to Sam as the full message he pastes there: the command, then
  *paste the output, no investigation*, then what a good result looks like.
  *"I doubt I'll remember this habit"* — the session remembers.
- **Short replies (Sam, 2026-10-20).** Status in a few lines; detail only when asked.
  Fewer screenshots, tail long logs: tool output fills the context too.
- **Say what you can't do, early.** No Teams/email sending (drafts only, a human
  presses send), no MAP writes (read-only system of record), no unattached
  repos. Other sessions are visible when the session holds `list_sessions`
  (`list_events`, `send_message`); without it, read the open PRs and `main`'s
  commits since the handoff ([`scheduled_sessions`](docs/reference/scheduled_sessions.md)).
  Say which one you had. Agree one writer per file.
- **Sign off with the exact opening line Sam pastes into the next session (Sam,
  2026-08-13; the template is his, ruled 2026-09-03).** At the end of a session —
  or anything that looks like the end (a checkpoint, a "thanks, that's it", a long
  quiet) — close with this line, filled in, on its own:
  > *Greetings, you are Sky**Next** (Session N+1), see Sky**You**'s handoff —
  > `docs/session_<N+1>_handoff.md` (link) — let's keep rolling with our queue.*
  You **assign** the next moniker (one name, not a
  menu) and it must be the one the handoff names. *"I just copy and paste the whole thing in the new session. If I
  need to change direction, I just add the new direction to the opening note"* —
  so the line must stand alone, and nothing may follow it but the sign-off. Writing
  the path means looking at the file, which catches Rule 9's stale number.
  **Let go in the same turn (Sam, 2026-10-05: *"I need to stay out of the way of
  the automation"*):** drop every PR subscription, check-in and artifact watch,
  naming each in the handoff. **At start,** `list_sessions` (without it, the open
  PRs and `main`'s commits since the handoff); agree one writer with
  an older session still working or holding wakes. Same for Sam's routine:
  [`scheduled_sessions`](docs/reference/scheduled_sessions.md).

## Branch policy

The operative rules are all here; the wording Sam used, the PRs each was written
against, and the toggle history are in
[`docs/reference/branch_policy.md`](docs/reference/branch_policy.md).

- Work on feature branches (`claude/<short-description>`); open a PR to `main`.
  **Sibling branches are authorized** — a session may open additional
  `claude/*` branches off `main` for independent PRs rather than stacking
  unrelated changes. One concern per branch.
- **Never open a PR on a branch that holds another open PR's commits;** wait for that PR to merge, then branch from
  `main` ([stacked-PR empty squash](docs/kb-notes/methodology-stacked-pr-empty-squash.md); S718 lost a CI round to it).
- **Artifact policy: prefer code-only PRs.** Ship generator/consumer changes
  without the regenerated `unified_courses_*.js` / `credential_reference_data.js`
  artifacts; merge, then dispatch `daily-dashboard.yml` and let the runner
  publish. Generated-file conflicts are never resolvable by picking sides.
  Manual artifact commits only when the workflow itself is broken.
- **Always watch PRs.** Subscribe to activity and follow through — fixing
  small/clear issues, asking when ambiguous — until merged or closed.
- **Auto-merge authorization (Sam, trust-expanded 2026-05-30).** Claude sessions
  merge **every** PR they open, as soon as the gates below are met. **Sam's
  review is not a gate** — do not wait for him to review, and do not wait for an
  explicit "merge" go-ahead. There is no carve-out for architecturally
  significant PRs: the real safety mechanisms live inside the workstream
  (dry-runs, in-script apply gates, `workflow_dispatch`), not at the merge button.
  - **Every tracker PR (Sam, 2026-11-30, 1:55 PM PT, relayed by COBIx on #4011 and #4014; confirmed in session).**
    Any PR in this repo may merge once `test` has succeeded on the current head and a `cobi-cto` comment containing
    `<!-- cobix -->` says "No blockers" and names the current head SHA. An older SHA, a comment listing blockers, or
    another login is not the check; never merge on silence. A data load still commits its receipt with a one-line
    undo, and the morning brief lists every merge. Only three acts still wait for Sam (his words, "COBIx's three"):
    a migration apply (a committed `kb/migrations/.apply`), a delete of college- or person-entered data, and funding
    figures published to colleges. Everything else merges on the green `test` and COBIx's check: data loads, live
    `kb_curation` and `cpl_memory` writes, and a public page's first go-live. Tracker PRs only;
    the public KB repo is outside it. It supersedes
    the signed-in Commons rule (8:12 AM PT) in scope for the merge. Full rule:
    [`branch_policy`](docs/reference/branch_policy.md#every-tracker-pr-sam-2026-11-30).
  - **COR collection wave PRs (Sam, 2026-11-30, wave merge rule set 12:02 PM PT).** Once the intake check, `test` and
    the size guard are green and a `cobi-cto` comment with `<!-- cobix -->`, "No blockers" and the current head SHA is
    on the PR: load on the PR branch, commit the receipt with its one-line undo, merge, and give each wave one line in
    the morning brief. The COR-wave rule now governs only how a wave loads; the merge follows the every-tracker-PR rule.
    No wave loads or merges until this rule's PR is on `main`. Full rule:
    [`branch_policy`](docs/reference/branch_policy.md#cor-collection-wave-prs-sam-2026-11-30).
  - **Fast set on a PR, full set on main; COBIx carries over a main-only merge; a red main is a stop (in session,
    2026-12-01).** A PR's `test` runs the fast set (the tests that touch its changed files plus the data checks,
    `scripts/ci_fast_select.py`); the full 13 jobs run on `main` after the merge. COBIx's "No blockers" carries to a
    head that only merged `main` (`scripts/pr_change_same.py`), and such a head reruns nothing, so never merge `main`
    into a PR just to keep it current. `cobix-merge.yml` merges on the green `test` and the check once `MERGE_BOT_TOKEN`
    is set. While `main`'s JS tests are red, fix `main` first (label the fix `fixes-main`), before any new load PR.
    No merge queue yet: it would block the bot pushes to `main` ([`branch_policy`](docs/reference/branch_policy.md#fast-set-full-set-and-the-cobix-merge-in-session-2026-12-01)).
  - **The `test` check must have succeeded on the current head before you
    merge (Sam's E ruling, amended to doctrine-level 2026-08-30).** GitHub
    cannot make it a required check without rejecting the cron's direct
    pushes (measured; `branch_policy`), so the requirement is doctrine: poll
    `get_check_runs` on the head until `test` (from `js-tests.yml`) reports
    success — a docs-only diff finishes in ~2.5 min, a code diff ~11 — and
    never merge past a pending or failing `test`. A failing `test` on your
    PR is yours to fix. Waiting for it is the one sanctioned merge wait.
  - **Beyond `test`, merge on `clean` or `unstable`.** `unstable` from any
    other non-required check still merges — do not wait for it to flip to
    `clean`. Only `blocked`, `dirty` (conflict) or `behind` gate beyond that.
  - **Poll CI via the MCP `github` tools, not `curl`** (the sandbox cannot reach
    `api.github.com`), and **a `check_suite.completed` wake is not a green
    light** — it routinely names a superseded `head_sha`, so always re-read
    `get_check_runs` on the current head. When to hold, and why never to park
    in draft: [`branch_policy`](docs/reference/branch_policy.md).
  - **Method: squash and merge** (`mcp__github__merge_pull_request`,
    `merge_method: "squash"`).
  - **Branches auto-delete on merge.** Never run `git push origin --delete` from
    a session — the token 403s; GitHub handles it.
  - **Never force-push `main`** (Rule 5 — Pages serves from it).
  - The session-end handoff still notes any architecturally-significant PR that
    landed, even though no pre-merge pause happened.

## Presentation rules — every view we ship

These govern **anything a human looks at** — a COBI tab, a public page, a
prototype, a Claude artifact, a docx — and they are PUSH because nobody stops to
ask "may I use an emoji here" before typing one. Spec detail:
[`engineering_ui_practices`](docs/reference/engineering_ui_practices.md) ·
[`reference-ui-design-system`](docs/kb-notes/reference-ui-design-system.md).

`presentation_doctrine` in `kb/_docs_audit.py` fails if any of them leaves this
file.

- **First Light, always, including artifacts and prototypes (Sam, 2026-08-19).**
  *"Make sure it is based on our First Light design and make it always accessible
  and mobile friendly."* **Do not invent a palette.** Spec:
  [`reference-ui-design-system`](docs/kb-notes/reference-ui-design-system.md) +
  `prototype/first_light_theme_v1.html` v1.6; `var(--token)`, never a raw hex.
  A **light** identity by default. Since 2026-09-08 one opt-in dark palette
  exists (Sam's ask) — a token swap owned by `cpl_theme.js`, which owns the
  contract themed components key on. **Dark is not license to invent a color**:
  add the role to the dark `:root` in both HTMLs (Rule 4), never a component
  rule there. [lane](docs/reference/lanes/cobi-dark-mode.md)
  **One departure (Sam, 2026-10-24):** the public `library/` page, Sierra and the adoption page take Malone's
  CPL/AI look ([lane](docs/reference/lanes/library.md)); inside COBI every **CPL Commons** view, the Library
  and CPL Pathways take it too (2026-11-04, -05, -06; [lane](docs/reference/lanes/commons.md)).
- **Accessible to today's standards — and verified, not claimed.** Compute every
  fg-on-bg pair actually used (zebra rows and glass composites included) against
  **AA 4.5:1 / 3:1** — `prototype/check_contrast.py` holds the math. **Color is
  never the only signal.** `th scope` on every header cell, an `aria-label`led
  region around any scrolling table, a skip link, `:focus-visible`, and
  `prefers-reduced-motion`.
  **Verify with `npm run a11y`** (Sam, 2026-09-04: *"the simplest approach
  that sets us up for continued long term use on all projects"*). One command,
  ~100s, every view we ship — every COBI tab, discovered from its own nav, plus
  Sierra, the Fact Sheet, the veteran map, SkyView. **`npm test` passing proves
  nothing here**: jsdom returns zeroes for every rectangle. Run it before you
  ship a view; add a view in `a11y.config.js`, not a new script.
- **Mobile-friendly, always.** Single column below ~560px, `clamp()` type, no
  fixed widths, and wide tables scroll **inside their own container** so the body
  never scrolls sideways.
- **Prose runs the full width of whatever sits beside it (Sam, 2026-08-22).**
  The lever is `--cpl-measure: none` on `:root` in both HTMLs (Rule 4); every
  prose cap is `max-width:var(--cpl-measure,none)` — **the `,none` fallback is
  load-bearing.** A cap below ~55ch is layout, not a measure, and must not be
  swept (`tests/cobi_prose_measure.test.js` pins a sample so a blanket sweep
  fails). Grep **px too**.
  [`methodology-a-text-measure-must-agree-with-what-sits-beside-it`](docs/kb-notes/methodology-a-text-measure-must-agree-with-what-sits-beside-it.md)
- **No horizontal scroll whenever feasible (Sam, 2026-06-11).** Tables/grids fit
  the viewport at desktop widths. `overflow-x: auto` is the narrow-screen safety
  net, never the default desktop experience. Use `table-layout:fixed` + an
  explicit colgroup — auto layout silently parks columns past the wrap's edge.
- **Plain words, not glyphs — and the glyph rule is strict (Sam, 2026-08-29,
  tightening #1212).** *"I think they are mostly noise… I prefer to eliminate
  every visual that doesn't prove its worth."* **The default is no glyph.** The
  burden of proof is on the mark, never on removing it: if you cannot say what a
  reader would misunderstand without it, delete it. Every control is a **word** —
  *Rename · Hide · Remove · Seen by: … · All sites* — never an emoji or an icon
  standing in for a label.
  - **A glyph that earns its place is ghosted, not decorated:** muted **CO blue
    on white** (`--cobalt-on-dark` #7DA1D4, or `--seal-blue` #002F6D where it
    must carry weight). It should read as the quietest thing in the row.
  - **Green and red are for a state the user must act on**, nothing else
    (`--green-progress`, `--red-alert`). **Muted by default even then** —
    full saturation is reserved for pulling focus deliberately, and a page where
    everything shouts has no way left to shout.
  - **This does not conflict with "color is never the only signal" above.**
    That rule says a state already worth showing must not be shown by color
    alone; this one says most states are not worth showing. Satisfy the first
    with a **word** wherever you can, and a mark only when the word will not fit.
  - **No exceptions for 🧭 guidance or ⚖️ Governance** (Sam, 2026-09-09):
    each has its word beside it. **Do not restore a mark there.**
    Sweep: [`/a11y-pass`](.claude/commands/a11y-pass.md).
  - ✅ **THE SWEEP IS CLOSED AT 26 (Sam, 2026-09-09: *"Keep all 26 glyphs as is
    for now."*)** — Star designations, `✕`, `✎`, `⛔`, `⚠`, copy, and arrows that
    carry sequence. ⚠️ **RULED, not pending — do not sweep them**; none is an
    emoji, and a plain-words reading does not override his ruling.
- **A figure card opens what it counts (Sam, 2026-11-05: *"this should be a rule for all visuals"*).** The figure is
  the link, to the one place on the page or site that holds those items; a figure summed from many places stays plain
  rather than pointing somewhere arbitrary. First built on ELL IET Version 5's top cards.
- **Every sidebar resizes, and its top row stays frozen (Sam, 2026-11-22: *"this is a rule to apply to all side
  bars"*).** A side panel resizes from its inner edge (drag, or the arrow keys on the grip), and its top row, Close
  included, stays at the top while the body scrolls inside one scroller. First built on the Subjects panel
  (`commons_subjects.js`); each other panel converts at its UI pass (`r-sidebars-resize-and-frozen-top-sam-2026-11-22`).
- **A sidebar opens beside the view, never over it (Sam, 2026-11-23: *"this is a rule for all sidebars"*).** The view
  gives up the panel's width and takes it back on Close, and a resize stops where 360px of the view is left (Sam,
  2026-11-24: *"should not cover the lower main window when resized"*); below 900px the panel covers the view. First built on the
  Subjects panel (`beside()` in `commons_subjects.js`); each other panel converts at its UI pass.
- **Sidebar for narrow work, bottom bar for wide work, on one anchor page per Commons card (Sam, 2026-11-24):** *"sidebar
  for narrow work and bottom bar for wide work"*, a sidebar where the row must stay in sight; a bottom bar spans the
  page, as tall as its content, and stacks below another; its tabs act as well as inform. Nothing opens a separate
  tab. Words: `r-sidebar-narrow-bottom-bar-wide-sam-2026-11-24`, `r-bottom-bar-tabs-act-and-inform-sam-2026-11-24`.
- **Confidence is one 0–100 bar (Sam, 2026-11-24):** *"a simple bar from 0-100 is the most recognizable and quickly
  understood indicator--better that high, medium, low or others."* One component, `CPL_COMMONS.confBar` (`commons.js`),
  its number beside it; each view converts at its UI pass. First built on Subject codes with no title.
- **Controls are underlined words (Sam, 2026-10-09).** No border and no fill,
  underlined at rest, 24px tall, a `<button>` where it acts; each view converts
  at its UI pass. Spec: [`reference-ui-design-system`](docs/kb-notes/reference-ui-design-system.md).
- **A screen leads with the job; a tool is built to scale (Sam and Malone, 2026-11-11).** Rules and ship
  checks: [`design-principles`](docs/reference/design-principles.md).
- **American spelling, always** — rendered UI text first. Word list and the
  code-safety caveat are in **Naming & terminology** below.

## Engineering & UI practices

Standing practices — honor them in normal work. Each rule below is the whole
rule; the **evidence** behind it (measurements, the worked failures, the
contrast math, token names) is in
[`docs/reference/engineering_ui_practices.md`](docs/reference/engineering_ui_practices.md).
Read that before a UI rework, a First Light artifact, or a table layout.

- **Commit your verification.** Front-end (consumer JS) changes get a jsdom test
  under `tests/` (`npm test`; `tests/run.js` auto-discovers `tests/*.test.js`).
  Never a throwaway `/tmp` test — make it guard the *failure mode*. CI's
  `js-tests.yml` is **non-required** and never gates merge-on-green.
- **`git add`, then `bash scripts/check_generated.sh`, is the last thing before
  a push** — `npm test` covers none of CI's generator `--check` steps.
- **New CSS uses `var(--token)`, never a raw hex.** Missing role → add a token,
  in **both** HTMLs (Rule 4). Derived tints get their own tokens.
- **Prefer injecting tab CSS from the tab's JS** (the `ensureCerScopeCss()`
  pattern) over editing the HTML `<style>` blocks — JS is one static file, so it
  covers both HTMLs without a Rule-4 mirror. Only `:root` tokens need the mirror.
- **Tabs never remember a filter or a chosen college across visits (Sam, 2026-10-21).**
  *"It would be best if tabs didn't remember the previously filtered objects."* A pick lasts
  the visit; a hand-off between tabs is read once and cleared. Column widths, the theme and
  section folds are not filters. The public funding page forgets its institution too
  (Sheet 111 card 2, reversing his call 9).
- **Every view has an address (asked in session, 2026-11-04).** A view inside a tab opens from
  `#<tab>/<view>` (`CPL_SESSION.arrival`) and reports itself (`viewAddress`), so a sign-in link returns
  to it; nothing is stored. A new tab with views joins `tests/every_view_has_an_address.test.js`.
- **Prototype UI in a fast-feedback canvas, then port.** Iterate the look in a
  Claude artifact, lock it with Sam, then implement into the monolith.

## Deployed site

https://cpl-initiative.github.io/cpl-project-tracker/

## Obsidian vault wiring

**Moved to [`docs/reference/obsidian_vault_wiring.md`](docs/reference/obsidian_vault_wiring.md)**.
Read it before vault-sync, exclusion, or the sparse-checkout fix. A checkpoint
writes the vault, never the public KB. Three doc lanes — KB notes, lessons,
handoffs: [`docs/INDEX.md`](docs/INDEX.md).

**LLM wiki.** `CPLBrain` (`samueltlee/CPLBrain#671`), beside the COG vault.
Read root `index.md` first, or `/wiki-query`. Promote a settled decision or
fact with `/wiki-ingest`.

---

## Pipeline Reference

**Moved to [`docs/reference/pipeline_reference.md`](docs/reference/pipeline_reference.md)**.

Read it before: touching `excel_to_dashboard.py` or the daily workflow (§5–6);
adding/moving tabs or nav (§7b); working on CPL Assistant (§7c) or TMC Builder
(§7d); **any Supabase schema/RLS/write work (§8 — table inventory + gating)**;
EACR identity (§9); C-ID/CCN conventions (§10).

## Knowledge Base & Unified Courses Curation — Build Status

**Moved to [`docs/reference/kb_build_status.md`](docs/reference/kb_build_status.md)**.

Read it before KB/unified-courses curation work, the CCR worklists, or citing
build-phase history (the phase narrative, counts, artifact locations).

## 11. M-ID Lifecycle, Model Curriculum (MC), and the CID/CIDx Pathway

M-IDs are staging points in a pipeline toward ASCCC C-ID approval; the auditor at
`kb/_row_audit.py` depends on this framing.

**Lifecycle/MC/CIDx prose + the Session-25 strategic roadmap and archived
session narratives moved to
[`docs/reference/mid_lifecycle.md`](docs/reference/mid_lifecycle.md)**
(2026-07-10 pare-down). Read it before: re-mints, MC/TMC terminology calls,
Trust-Card auditor work, or CID/CIDx pathway decisions. The live Roadmap table
stays here.

### Roadmap

> **This table is a pointer index, not the state itself (2026-08-28, S206).**
> Each lane's detail lives in [`docs/reference/lanes/<lane>.md`](docs/reference/lanes/);
> the row carries only what a session **cannot know to ask for** — that the lane
> exists, what it is, whether it is live, whether anything waits.
>
> **At checkpoint, update the lane file, not the row.** Touch the row only when
> the lane's *state* changes. **Do not re-inflate a cell** — that is how §11
> became 90 KB of a 151 KB always-loaded file.
>
> **A lane file states current truth, not a log.** When a finding contradicts
> it, **delete the superseded text**; never prefix `*Prior:*`. The cost of
> stacking is not bloat but contradiction, and no reading order fixes one
> inside a single document. `stacked_roadmap_cell` guards both surfaces.
>
> **Retiring a lane: do not grep for it** — `lane_retirement_signal` already
> ran that test and names the candidates; hand-grepping has been wrong every
> time. [`lanes/README.md`](docs/reference/lanes/README.md).

> **Anything waiting on Sam is a card on the standing sheet**
> ([Sheet 200](https://claude.ai/artifact/5ShC7pGgNuz9bJUhkdsc8Y), 2026-11-15; one card waits on Sam). An answer
> changes its lane's marker in one PR (`CPLBrain/decision-sheets/decision_sheets.md`).

| Phase | What | Status |
|---|---|---|
| 1c | More audit rules in `kb/_row_audit.py` — **9 of 10 landed**; `cluster_title_drift` still queued. | in progress — [lane state](docs/reference/lanes/audit-rules.md) |
| **Excel→Supabase Phase 2-4** | Retire the master `.xlsx`; Supabase is the record. | 🔨 in progress · open work — [lane state](docs/reference/lanes/excel-to-supabase.md) |
| **NC / Learning Partners** | Noncredit + not-for-credit + adult-school + ROP + HS-Cx + apprenticeship CPL — the thinking doc, the six modes, and the COBI register tab. | ✅ live · open work — [lane state](docs/reference/lanes/nc-learning-partners.md) |
| **MAP Users / student contact** | Every college landing page routes a student's CPL request to a real person. MAP routes on `primary_contact_email`. | ✅ live · open work — [lane state](docs/reference/lanes/map-users-student-contact.md) |
| **Partner crosswalks** | "Which of the occupations we train for can our students already get college credit for, and where?" — plus the college-facing half: "and what can THIS college carry?" | ✅ live · open work — [lane state](docs/reference/lanes/partner-crosswalks.md) |
| **Governance & team enablement** | Decision rights (who decides what), acceptance standards per input, and which cadences actually run — plus onboarding as the team grows past Sam. | ✅ live · open work — [lane state](docs/reference/lanes/governance-team-enablement.md) |
| **Sierra retrieval + corpus** | Sierra answers credential questions off the CURATED layer, not the raw freehand titles colleges typed into MAP. | ✅ live · open work — [lane state](docs/reference/lanes/sierra-retrieval-corpus.md) |
| **Sierra's page redesign** | A cleaner public Sierra after america.gov: First Light's paintings, the audience chips, one conversation. | ✅ live · open work — [lane state](docs/reference/lanes/sierra-page-redesign.md) |
| **Sierra: false absences + the statewide flag** | Why Sierra says "none" when there is plenty, and why she disagreed with the Fact Sheet. | ✅ live · open work — [lane state](docs/reference/lanes/sierra-false-absences.md) |
| **Local course ↔ CR alignment** | "Which of MY courses should I articulate against this credit recommendation, and how did other colleges do it?" — so faculty don't guess. | ✅ live · open work — [lane state](docs/reference/lanes/local-course-cr-alignment.md) |
| **Common CR Reference** | A canonical vocabulary of credit recommendations — what the CER did for freehand credential titles, for the freehand recommendation text. | ✅ live · open work — [lane state](docs/reference/lanes/common-cr-reference.md) |
| **Military (ACE) CR Reference** | The same vocabulary question for the 98% of MAP's CR rows from ACE-reviewed military training. | ✅ live · open work — [lane state](docs/reference/lanes/military-ace-cr-reference.md) |
| **College CR evidence ("we approved it, but we have no CR")** | A college names courses it will award for a CPL type but holds no credit recommendation, and MAP needs one before an articulation exists. | ✅ live · open work — [lane state](docs/reference/lanes/college-cr-evidence.md) |
| **Disposition grain / student detail** | What a college has ACTED on, not just what credit exists. | ✅ live — [lane state](docs/reference/lanes/disposition-grain-student-detail.md) |
| **CPL clean-up worklist** | What to fix in the CPL data, in what order, and who fixes it. | ✅ live · open work — [lane state](docs/reference/lanes/cpl-cleanup-worklist.md) |
| **$50k / ESS 25-82 tab** | Turn the three outcome checkmarks into where-you-are, where-you-should-be and how-to-get-there, so colleges award real CPL in MAP. | 🔨 in progress · open work — [lane state](docs/reference/lanes/ess-25-82-tab.md) |
| **Implementation Funding tab / the $35M model** | The priorities, their shares and factors, what counts toward each, and the college-by-college allocation. | ✅ live · open work — [lane state](docs/reference/lanes/implementation-funding.md) |
| **CSM Workspace** | The team's queue per college: requests to review, follow-ups and acceptances, over the funding tab's state; to reach MAP onboarding and the activity cards. | ✅ live · open work — [lane state](docs/reference/lanes/csm-workspace.md) |
| **My College (college action page) / MAP-team queue** | One page where a college gets its stats, opportunities and to-dos, drawn inside CPL Pathways' college view since S448; the same engine runs the MAP team's backlog. | ✅ live · open work — [lane state](docs/reference/lanes/my-college-action-page.md) |
| **College & district identity** | Every college and district name variant resolving to MAP's `college_id` and the CCCCO MIS district code. | ✅ live · open work — [lane state](docs/reference/lanes/college-district-identity.md) |
| **Admin tab / the side menu as data** | One place to manage the COBI side menu (order, grouping, naming, who sees what) beside what protects each tab. | ✅ live · open work — [lane state](docs/reference/lanes/admin-tab-side-menu.md) |
| **Noncredit CIP categories** | Which of the CO's ten noncredit CIP categories a program belongs to — and what that means for CDCP eligibility and funding. | 🔨 in progress · open work — [lane state](docs/reference/lanes/noncredit-cip-categories.md) |
| **Reviewer session lifetime & scope** | What "signed in" means, how long it lasts, and which browser tab has it. | ✅ live · open work — [lane state](docs/reference/lanes/reviewer-session-lifetime.md) |
| **Org & phrase scope / auth model** | Which sites exist, which phrase opens which, and whether shared phrases survive at all. | 🔨 in progress · open work — [lane state](docs/reference/lanes/org-phrase-scope-auth.md) |
| **CER procedures / the simpler CER tab** | Sam adds a rule in plain words; the nightly run applies the rules, then the classifier; Sam sees only the exceptions. | ✅ live · open work — [lane state](docs/reference/lanes/cer-procedures.md) |
| **EACR — Exhibit & CR Adoption** | One place to see every exhibit, its credit recommendations, and the colleges that could adopt it. | ✅ live · open work — [lane state](docs/reference/lanes/eacr-exhibit-cr-adoption.md) |
| **GR register / CO policy & regulation review** | Every CO priority area's regulatory and Ed. Code revisions under consideration, with the artifacts informing them. | ✅ live · open work — [lane state](docs/reference/lanes/gr-register.md) |
| **Public/private repo split** | Separate the public views (Sierra, Fact Sheet, veteran map, landing pages) from COBI and the methodology. | 🔨 in progress · open work — [lane state](docs/reference/lanes/public-private-repo-split.md) |
| **MAP Custom Reports (3 new) / ITPI automation** | Wire the three new MAP Custom Reports, load them, keep them fresh. | ✅ live · open work — [lane state](docs/reference/lanes/map-custom-reports.md) |
| **Discipline cross-listing** | Nest, alias, or let a course carry two homes — the 1,210 rows whose colleges disagree about discipline. Sam's 12-item sheet. | 🔨 in progress · open work — [lane state](docs/reference/lanes/discipline-crosslist.md) |
| **SkyView / the CCR curation interface** | An interactive view of the Common Course Reference: common courses by discipline, their local courses, and moving a course where it belongs. | ✅ live · open work — [lane state](docs/reference/lanes/skyview-ccr-interface.md) |
| **ESL packaging (the first fold)** | Collapse the ESL discipline to comprehensives + carve-outs — the proof that packaging reaches the target. | ✅ live · open work — [lane state](docs/reference/lanes/esl-packaging.md) |
| **Title 5 §55050 → Ed. Code Article 9** | A regulation that does not implement the statute it operates under — and the amendment package that fixes it. | ✅ live · open work — [lane state](docs/reference/lanes/t5-55050-article-9.md) |
| **COBI dark mode / the one theme control** | One header control setting every tab's and window's theme, and the token layer under it; carries the a11y remediation pass. | ✅ live · open work — [lane state](docs/reference/lanes/cobi-dark-mode.md) |
| **Memory tab / Autogenerate + the Briefing** | Drafting a memory row from a typed topic, reading entries back, and curating them. | ✅ live · open work — [lane state](docs/reference/lanes/memory-tab.md) |
| **Annual Workplan Goals / add, move, count** | The one editor of the workplan's structure: add, move and target sub-activities, and say what each number counts, wired to the Activities tab and reports. | 🔨 in progress · open work — [lane state](docs/reference/lanes/workplan-annual-goals.md) |
| **Program requirements harvest** | Each program's required, list-choice and elective courses at 115 colleges, so CPL units saved can be shown. | 🔨 in progress · the catalog sweep — [lane state](docs/reference/lanes/program-requirements-harvest.md) |
| **The CPL Commons** | Every common reference under one tracking system; the first view a card per reference. | ✅ live · open work — [lane state](docs/reference/lanes/commons.md) |
| **Common Subjects Reference (CSR)** | One Common SUBJ per MQ discipline, the key every M-ID is minted under; the Commons' dash with a card per step, a procedure per card, a daily scan. | ✅ live · open work — [lane state](docs/reference/lanes/common-subjects-reference.md) |
| **CTDL and the partner exchange** | Credential Engine and WestEd plug into COBI through one exchange; COBI's records carry their CTDL identity. | 🔨 seed drafted, waits on Malone · open work — [lane state](docs/reference/lanes/ctdl-partner-exchange.md) |
| **Repo size** | Bulky generated data out of the tree into the private bucket, and a size limit on every PR. | 🔨 in progress · open work — [lane state](docs/reference/lanes/repo-size.md) |
| Parked | Seven parked phases with no lane file (1b, PR-D, 2, 4, 5, 6, 7). | parked — [the rows](docs/reference/mid_lifecycle.md#parked-roadmap-rows) |


## Troubleshooting

**Moved to [`docs/reference/troubleshooting.md`](docs/reference/troubleshooting.md)**.

Go there when the dashboard or Pages is stale (dispatch a fresh `pages.yml` run, never `rerun_failed_jobs`), the scrape errors, sections duplicate, a KPI delta is stale, CI dies at `npm install` with a 404 (pin exactly), or docx errors.

**The stop-hook nags** too (`python3 scripts/check_hooks_live.py --fix`); on the
"Unverified `noreply@github.com`" one, do nothing: amending rewrites `main` (Rule 5).
