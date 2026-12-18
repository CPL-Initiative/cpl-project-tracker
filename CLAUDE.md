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

**Doctrine never moves into `cpl_memory`** (its briefing holds about a fifth of the rows), and **a pulled store
needs its pointer**: when you move something out of this file, leave the line that says where it went
([`doctrine_provenance`](docs/reference/doctrine_provenance.md#moved-from-claudemd-s760-2026-12-01)).

Deep reference offloaded: `docs/reference/` — pipeline_reference ·
kb_build_status · mid_lifecycle · troubleshooting · obsidian_vault_wiring ·
finished_workstreams · [blocked_sources](docs/reference/blocked_sources.md) · skyview_invariants · live_session_banner ·
[approval_prompt_hooks](docs/reference/approval_prompt_hooks.md) (the
Allow-Once storm) ·
[doctrine_provenance](docs/reference/doctrine_provenance.md) (the incidents
behind these rules) · cobix_pr_loop ·
[credential_watch_agent](docs/reference/credential_watch_agent.md) (the
industry-credential watch) · [roep_display_structured_fields_design](docs/reference/roep_display_structured_fields_design.md)
· [collection_rules](docs/reference/collection_rules.md) (the checklists behind the Collection rules) · `lanes/`.

**Skills** (`.claude/skills/`) are pull-side too, fired by their own
`description`, not by a pointer: **consult-doctrine** (what this repo
already decided about files you read), **exhibit-canonicalization**
(freehand MAP exhibit titles into unified credential names), **video-context**
(a screen recording read locally), **conductor-brief** (agent briefs) and
**obsidian-markdown**. `unreferenced_offload` flags any that stop being named here.

---

## Critical Rules

1. **The daily GitHub Actions workflow regenerates the dashboard.**
   `.github/workflows/daily-dashboard.yml` runs daily on a 3-cron ladder
   ([times](docs/reference/pipeline_reference.md)). It executes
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
   re-inserting so repeat runs don't accumulate duplicates
   ([why](docs/reference/doctrine_provenance.md#moved-from-claudemd-s778-2026-12-07)).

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
   the GitHub Actions workflow is active.** Two schedulers race to push `main`
   ([2026-04-19](docs/reference/doctrine_provenance.md#moved-from-claudemd-s778-2026-12-07)).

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

   **TOP (2026-07-16).** Faculty enter TOP codes with no gatekeeper. **Never use TOP for gatekeeping** or a primary
   determination (discipline, SUBJ4, identity, membership, merge, split); it is a **last-in-line corroborator**,
   only when a second independent signal agrees, or a fuzzy search aid. A program CIP labels the program, never its courses. **Units never split an identity
   (Sam, 2026-09-27):** a merge or mint keeps one identity and shows the range it joins. Detail:
   [`mid_lifecycle`](docs/reference/mid_lifecycle.md#moved-from-claudemd-s760-2026-12-01) and
   [`methodology-top-is-a-last-in-line-signal`](docs/kb-notes/methodology-top-is-a-last-in-line-signal.md).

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
       git log --format=%an $(git log -1 --format=%H -- "$H")..HEAD | grep -vc 'github-actions'

   Only human commits count (Sam, 2026-12-10): `github-actions` commits never trip it.

   **Run `/checkpoint`; do not improvise one from memory** — an improvised
   checkpoint names a few of its artifacts and still reads as complete. **The
   artifact list is the checkpoint command, not this file** — all 12:
   [`.claude/commands/checkpoint.md`](.claude/commands/checkpoint.md) is the
   authority. **A light checkpoint is enough** when no lane's state changed and
   the run wrote no re-mint or data receipt; the command names its set, and the
   handoff says it was light and names what it skipped (Sam, Sheet 109, 2026-10-21).

   **The usual checkpoint edit is the lane file, not the §11 row** (a row-only
   checkpoint leaves the lanes stale); deep memory lives in `docs/reference/`,
   and this file is never re-inflated. **Session-narrative budget:** a session's §11
   subsection is ≤ ~10 lines, **at most 2** kept inline; move older ones verbatim
   to `docs/roadmap_archive.md`.

   **The authoritative handoff is the highest-numbered
   `docs/session_<N>_handoff.md`.** A greeting citing a lower number is stale
   — `ls docs/session_*_handoff.md`, read the
   highest, and confirm the number with Sam if they diverge. Sam's greeting
   sometimes names the session's moniker — claim it and carry it in the §11
   narrative + handoff.

9a. **Context pressure is measurable — warn Sam before the compact instead of
   discovering it after.**
   `kb/_context_budget.py` reads the live context size in ~50 ms. Run it at session start, after
   every 10 PR wake-ups or merge sweeps, and before any "done". The hook that fires it:
   [`context_pressure_hook`](docs/reference/context_pressure_hook.md#moved-from-claudemd-s778-2026-12-07).
   - **Ride through ONE compact; hand off before the second (Sam, 2026-12-18, S839).** Before
     the first compact (**c0**) keep working: no checkpoint, only commit and push what is in
     flight at the emergency line. After it (**c1**) the lines below apply. Open every reply
     with a tag such as `S839 · c0` or `S839 · c1`; the meter prints the pass.
   - **WARN (c1) — ≤110,000 tokens left.** Finish the thought you are on, then run a
     FULL `/checkpoint`, never a light one. After it, finish only the merges and Ready
     lines the handoff names, start no new work, and **say the number to Sam**; he may
     want to spend the runway differently.
   - **EMERGENCY (c1) — ≤50,000 tokens left.** Room for one checkpoint and nothing
     else. **Do not ask permission** — a compaction mid-question loses the
     answer. Write only: **`docs/session_<N+1>_handoff.md`** (stating it was an
     emergency checkpoint and naming which of Rule 9's 12 artifacts were not
     refreshed) · the **lane files this run actually moved** · the **`cpl_memory`
     rows** · **commit + push**. Everything else defers to the next session —
     which is exactly why the handoff has to name it.
   - **Never write "session done"** until `docs/session_<N+1>_handoff.md` is in an open,
     ready PR. Say its path and PR number in your last line. An unmerged handoff is fine.
   - **Night runs:** if the newest handoff is over 50,000 bytes, write
     `docs/session_<N>n_<YYYY-MM-DD>.md` and put one pointer line in the handoff. Never
     append past 60,000 bytes.
   - **At start,** read the handoff's first 150 lines and the newest night section, not
     the whole file.

   **Both thresholds are measured** (derivation, the 2026-09-11 post-mortem):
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
   `supabase-migrate.yml` (`kb/migrations/.apply`; Sam, Sheet 74), which applies only from `main`, after the PR
   merges, never on a push to a `claude/**` branch (Sam, 2026-12-01), with no approval step. Worked examples:
   `docs/kb-notes/playbook-trail-crew-method-magic-audit.md`.

### Collection rules, every dataset (Sam, 2026-12-01)

Apply to catalogs, programs, courses, SLOs, objectives, credentials, skills, CRs and subjects, for every session and queue worker.

- **Show me first.** Before a blocker, hold or question reaches Sam, open 2 or 3 real records or pages and confirm it is real. Put those examples in the ask, with your recommendation and one or two options. A false one is fixed, never queued.
- **Load, don't hold.** Collected data loads now with a bare snake_case flag and a 0-100 confidence, so one filter on the flag removes the batch. Only hard stops skip a row. A stale queue row, verdict or note never hides it.
- **Live counts beat notes.** "Done", "nothing needed" and "none loaded" come from live Active-program coverage, never a hand-kept list, a committed snapshot, or "a receipt names this college". A dated note with no recorded outcome reads "outcome not recorded".
- **Nothing drops silently.** A loader counts and prints every skip with its reason; a row it cannot place is kept and flagged.
- **Done means live.** A data PR is not done when it merges. Its apply step runs, and one live SELECT, recorded on the receipt, shows the rows.
- **No typed-in figures.** A number on a page is computed from data, or says "as of" with its source.
- **Fix a wrong rule at its source,** not its mistakes one by one. A hold built for one case is re-tested where it fires.
- **Sweep before a big kickoff.** One pass rechecks another's findings; report only, before any PR.
Detail: [`docs/reference/collection_rules.md`](docs/reference/collection_rules.md).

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
- **SkyView, not "Atlas" (Sam, 2026-08-24; tightened 2026-09-05).** When Sam says SkyView he means the map alone,
  filling the window; the map with panes below is the comprehensive view, never the default. Files keep
  `ccr_atlas_*` paths. The views and the workspace: [`skyview_invariants`](docs/reference/skyview_invariants.md).
- **Funding vocabulary — CCC norms (Sam, 2026-08-31 to 09-28).** Say **funding** (never "money" or "pool"), the
  **max award**, *allocated* by the CO and *expended* by a college; a measure **counts toward** funding, a college
  **qualifies for** its award, and an unmeasured metric shows **TBA**. Prose only, never identifiers. The full word
  list: [`funding_vocabulary`](docs/reference/funding_vocabulary.md); `cpl_funding_calm` enforces.
- **House voice (Sam, 2026-09-01 to 09-16).** Letters, memos, board and legislative materials, college-facing
  communications, public explainer prose, report narrative and deck narration take the CO's voice; lane files,
  handoffs, commits and code comments stay dense. In that prose **and in replies to Sam in session**: state it
  positively (never *"it's this, not that"*), use active voice and name the actor (*the model measures*), and cut
  adjective phrases, metaphors and asides. Outward prose also concedes before it argues, keeps the student as the
  subject, uses no business register (*leverage · utilize · robust*) and no bold, bullets or glyphs, and puts a small
  ask last. His words, the moves and exemplars: [`house_voice`](docs/reference/house_voice.md); `house_voice` in
  `kb/_docs_audit.py` lints the floor.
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
  (No repo attached, no CLAUDE.md: `scripts/install-three-repo-check.ps1`; for people,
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
  standing holds: a public KB merge (for a tracker PR, only funding figures for colleges wait for Sam; the rest merges
  on COBIx's check, below), funding figures published to colleges, the program's name or identity, who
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
  - **The Execute SQL prompt is the app's, not ours (Sam and COBIx, 2026-11-16, #3395).** Batch reads into one
    call and take other work while a prompt waits; `apply_migration` stays off the allow-list. Detail:
    [`approval_prompt_hooks`](docs/reference/approval_prompt_hooks.md#moved-from-claudemd-s778-2026-12-07).
  - **Ask COBIx directly, never Sam first (Sam, 2026-12-10):** *"you always have my permission and expectation that
    you will ask directly without delay."* Need something from COBIx? Comment on the issue or PR at once.
  - **A real ask is plain:** one question in full sentences, no coined labels or bare ids, one real example (a
    program, an M-ID course, an exhibit), the default already chosen, what changes otherwise, and two chips:
    *Fine* or *Change it*.
  **An unanswered card holds only itself (Sam, 2026-11-02):** *"Let's keep building even when there is a
  decision sheet unanswered. Just build all that you can apart from the issue raised by the sheet. I don't
  want to hold up the bus for outliers."*
  ⚠️ **Read the replies BEFORE executing** — they are
  the artifact's own store, not chat. Mechanics are PULL, in the vault:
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
- **Capture unplanned substance on the fly (Sam, 2026-08-30):** *"just comes out of our interactions and I don't
  think to say specifically braindump."* When Sam or a teammate says something substantive unasked (a rationale, a
  vision, a lesson), capture the words verbatim with who and when, and say so in one line (veto stays with them):
  the vault's `braindump` skill when `CPLBrain` is attached, else a `cpl_memory` row and the lane. The test: worth
  re-reading in six months? Routine task talk never qualifies.
- **Call the effort level.** At the top of substantive work, say in one line whether it warrants fan-out and why.
  The test is whether a hit is cheap to verify: fan out where a bug reproduces or an audit can be scored (MISS-risk);
  stay single-threaded on a definition or a naming call (WRONG-risk), since a majority of agents is not evidence.
  First check whether this repo already answered it. Sam's words:
  [`doctrine_provenance`](docs/reference/doctrine_provenance.md#moved-from-claudemd-s760-2026-12-01); for people,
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
  **Say what each PR does (Sam, 2026-12-16):** *"add just a bit on what the prs do so i know what's landing beyond
  the pr numbers"*: in a status, every PR number carries a few plain words on what it changes.
  Fewer screenshots, tail long logs: tool output fills the context too.
- **Say what you can't do, early.** No Teams/email sending (drafts only, a human
  presses send), no MAP writes (read-only system of record), no unattached
  repos. Say whether you could see other sessions (`list_sessions`, or the
  fallback above). Agree one writer per file.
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
- **Watch PRs by need (Sam, 2026-12-10).** Subscribe only to a PR waiting on a COBIx verdict, and unsubscribe at
  merge. Check every other PR once per turn with the search `commenter:cobi-cto updated:>=<today>`; fix small, clear
  issues and ask when ambiguous, until merged or closed.
- **The COBIx merge workflow merges; sessions do not (Sam, 2026-12-03, 11:30 AM PT, with `MERGE_BOT_TOKEN`).**
  `cobix-merge.yml` sweeps on each cobi-cto comment, each session Ready comment and each JS tests run, with a backstop
  cron; never race it with a session merge. On a high-risk PR a session posts "Ready for COBIx review on <head SHA>" once `test` passes on
  its head; a low-risk PR needs no Ready line (Sam, 2026-12-10, 5:02 PM PT). It names to Sam any cleared PR the workflow holds (funding figures for colleges, `hold`); a migration PR merges on COBIx's No blockers (Sam, 12:59 PM PT).
- **COBIx reviews only high-risk PRs (Sam, 2026-12-10).** High-risk: migrations and any `*.sql`, the funding figures
  and text colleges see, a data-write apply path, anything a database-secret workflow triggers on or runs (derived;
  add-only loads excepted), security (auth, RLS, sign-in, reviewer lists, Sierra's Edge Functions), the workflows and
  the gate, or the `cobix-review` label (the one list: `HIGH_RISK_PATHS` in
  `scripts/cobix_merge.py`). Every other PR merges once it is not a draft and `test` is green on its head, with no
  Ready line (a draft means not done yet; COBIx's Blockers on the head still holds it);
  COBIx reviews it after the merge, and a finding becomes a follow-up PR or a `git revert`, never a hold. COBIx hands
  work over as a pushed `cobix/<topic>` branch or a patch comment with its sha256, never a path on its machine. Speed:
  open a PR as a draft until it is done, then mark it ready; up to five workers on low-risk PRs with disjoint files; a
  follow-up never waits on a review; generated-file and doc-index refreshes are main's job
  ([tiers](docs/reference/branch_policy.md#the-tiered-merge-gate-sam-2026-12-10)).
- **Every PR merges on its gates, as it stands; Sam's review is not a gate (2026-05-30; Sam, 2026-12-03).** A
  tracker PR merges, in arrival order, once `test` succeeded on its current head and, for a high-risk PR, the newest `cobi-cto` `<!-- cobix -->`
  comment says "No blockers" and names the current head SHA (a low-risk PR: not a draft, no Blockers), or a head whose later commits only merged `main` or rebuilt
  generated status files; never on silence, an older head's own change, or another login. It supersedes the signed-in
  Commons rule in scope for the merge. Merge on `clean`, `unstable` or `behind`; never merge `main` in first (only on a
  real conflict, pushed once; the workflow freshens a cleared PR whose `test` failed behind main, Sam, 2026-12-11), never push to a cleared PR (a follow-up is a new small PR), and no PR commits a generated
  status file (`commons_data.json`, `priority_items.json`, `collect_hunts.json`: main builds them). A load runs after the
  merge. Squash; branches auto-delete (never `git push origin --delete`); never force-push `main`. Wording, the COR-wave
  rule, the fast set, the COBIx merge workflow: [`branch_policy`](docs/reference/branch_policy.md#every-tracker-pr-sam-2026-11-30), [Dec 3](docs/reference/branch_policy.md#ending-the-reviewmerge-loop-sam-2026-12-03).
- **Only funding figures published to colleges wait for Sam (Sam, 2026-12-01, 5:17 AM PT).** A migration apply and a
  delete of college- or person-entered data merge on the check like everything else, behind the safety nets: every
  delete or overwrite first copies the affected rows into a backup table, the receipt's undo line restores them, a
  dropped or truncated table or more rows than the PR declares is a hard stop, and the morning brief lists any change
  to people's saves ([`branch_policy`](docs/reference/branch_policy.md#data-writes-the-safety-nets-sam-2026-12-01)).
  Tracker PRs only; the public KB repo is outside it.
- **A red `main` is a stop:** fix `main` first (label the fix `fixes-main`), before any new load PR.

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
- **A click that opens a new view opens it in a side or bottom bar on the page, never another page (Sam, 2026-12-03,
  6:58 AM PT, for every Commons card).** He did not ask to move Collect into a bottom bar; the Collect cards stand and
  open their tables this way. Each other card converts at its UI pass (`r-sbbar-views-sam-2026-12-03`).
- **Confidence is one 0–100 bar (Sam, 2026-11-24):** *"a simple bar from 0-100 is the most recognizable and quickly
  understood indicator--better that high, medium, low or others."* One component, `CPL_COMMONS.confBar` (`commons.js`),
  its number beside it; each view converts at its UI pass. First built on Subject codes with no title.
- **Controls are underlined words (Sam, 2026-10-09).** No border and no fill,
  underlined at rest, 24px tall, a `<button>` where it acts; each view converts
  at its UI pass. Spec: [`reference-ui-design-system`](docs/kb-notes/reference-ui-design-system.md).
  **Except the next step (Sam, 2026-12-13):** *"I want to use typical buttons for the action items that need the
  real focus to take the next step"*: that one action is a filled button (the Library's Start a New Document).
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
- **Run `bash scripts/check_generated.sh` before a push only when it changes `kb/*.py`, a generator script or
  `kb/status/` (Sam, 2026-12-10).** A docs-only push runs `python3 kb/_build_docs_index.py --check`. Otherwise push
  and let CI's lints job catch it; `npm test` covers neither.
- **New CSS uses `var(--token)`, never a raw hex.** Missing role → add a token,
  in **both** HTMLs (Rule 4). Derived tints get their own tokens.
- **Prefer injecting tab CSS from the tab's JS** (the `ensureCerScopeCss()`
  pattern) over editing the HTML `<style>` blocks — JS is one static file, so it
  covers both HTMLs without a Rule-4 mirror. Only `:root` tokens need the mirror.
- **Tabs never remember a filter or a chosen college across visits (Sam, 2026-10-21).**
  *"It would be best if tabs didn't remember the previously filtered objects."* A pick lasts
  the visit; a hand-off between tabs is read once and cleared. Column widths, the theme and
  section folds are not filters; the public funding page forgets its institution too.
- **Every view has an address (asked in session, 2026-11-04).** A view inside a tab opens from
  `#<tab>/<view>` (`CPL_SESSION.arrival`) and reports itself (`viewAddress`), so a sign-in link returns
  to it; nothing is stored. A new tab with views joins `tests/every_view_has_an_address.test.js`.
- **Prototype UI in a fast-feedback canvas, then port.** Iterate the look in a
  Claude artifact, lock it with Sam, then implement into the monolith.

## Deployed site

https://cpl-initiative.github.io/cpl-project-tracker/

## Obsidian vault wiring

[`obsidian_vault_wiring`](docs/reference/obsidian_vault_wiring.md): vault sync, exclusion, the sparse-checkout fix.
A checkpoint writes the vault, never the public KB. Doc lanes: [`docs/INDEX.md`](docs/INDEX.md). **LLM wiki:**
`CPLBrain` root `index.md` first, or `/wiki-query`; promote a settled fact with `/wiki-ingest`.

## Pipeline Reference

[`pipeline_reference`](docs/reference/pipeline_reference.md), before touching `excel_to_dashboard.py` or the daily
workflow (§5–6), tabs or nav (§7b), CPL Assistant (§7c), TMC Builder (§7d), **any Supabase schema, RLS or write
work (§8)**, EACR identity (§9), or C-ID/CCN conventions (§10).

## Knowledge Base & Unified Courses Curation — Build Status

[`kb_build_status`](docs/reference/kb_build_status.md), before KB or unified-courses curation, the CCR worklists, or
citing build-phase history.

## 11. M-ID Lifecycle, Model Curriculum (MC), and the CID/CIDx Pathway

M-IDs are staging points toward ASCCC C-ID approval (`kb/_row_audit.py` depends on it). Lifecycle, MC/TMC terms,
the Trust-Card auditor and the CID/CIDx pathway: [`mid_lifecycle`](docs/reference/mid_lifecycle.md).

### Roadmap

> **A pointer index, not the state (S206):** each lane's state lives in [`lanes/`](docs/reference/lanes/); update the
> lane file at checkpoint and touch a row only when its state changes, never re-inflating a cell; the rules and
> `stacked_roadmap_cell`: [`lanes/README.md`](docs/reference/lanes/README.md).

> **Anything waiting on Sam is a card on the standing sheet**
> ([Sheet 201](https://claude.ai/artifact/FXuX9xzXfgqKh6uytygjwz), 2026-12-12; no card waits on Sam). An answer
> changes its lane's marker in one PR (`CPLBrain/decision-sheets/decision_sheets.md`).

| Phase | What | Status |
|---|---|---|
| 1c | More audit rules in `kb/_row_audit.py` — **9 of 10 landed**; `cluster_title_drift` still queued. | in progress — [lane state](docs/reference/lanes/audit-rules.md) |
| **Excel→Supabase Phase 2-4** | Retire the master `.xlsx`; Supabase is the record. | 🔨 in progress · open work — [lane state](docs/reference/lanes/excel-to-supabase.md) |
| **NC / Learning Partners** | Noncredit, not-for-credit, adult-school, ROP, HS-Cx and apprenticeship CPL: the six modes and the COBI register tab. | ✅ live · open work — [lane state](docs/reference/lanes/nc-learning-partners.md) |
| **MAP Users / student contact** | Every college landing page routes a student's CPL request to a real person. MAP routes on `primary_contact_email`. | ✅ live · open work — [lane state](docs/reference/lanes/map-users-student-contact.md) |
| **Partner crosswalks** | Which occupations we train for already earn college credit, and where; and what one college can carry. | ✅ live · open work — [lane state](docs/reference/lanes/partner-crosswalks.md) |
| **Governance & team enablement** | Decision rights, acceptance standards per input, the cadences that run, and onboarding as the team grows. | ✅ live · open work — [lane state](docs/reference/lanes/governance-team-enablement.md) |
| **Sierra retrieval + corpus** | Sierra answers credential questions off the CURATED layer, not the raw freehand titles colleges typed into MAP. | ✅ live · open work — [lane state](docs/reference/lanes/sierra-retrieval-corpus.md) |
| **Sierra's page redesign** | A cleaner public Sierra after america.gov: First Light's paintings, the audience chips, one conversation. | ✅ live · open work — [lane state](docs/reference/lanes/sierra-page-redesign.md) |
| **Sierra: false absences + the statewide flag** | Why Sierra says "none" when there is plenty, and why she disagreed with the Fact Sheet. | ✅ live · open work — [lane state](docs/reference/lanes/sierra-false-absences.md) |
| **Local course ↔ CR alignment** | Which of a college's courses to articulate against a credit recommendation, and how other colleges did it. | ✅ live · open work — [lane state](docs/reference/lanes/local-course-cr-alignment.md) |
| **Common CR Reference** | A canonical vocabulary for freehand credit-recommendation text, as the CER is for credential titles. | ✅ live · open work — [lane state](docs/reference/lanes/common-cr-reference.md) |
| **Military (ACE) CR Reference** | The same vocabulary question for the 98% of MAP's CR rows from ACE-reviewed military training. | ✅ live · open work — [lane state](docs/reference/lanes/military-ace-cr-reference.md) |
| **College CR evidence ("we approved it, but we have no CR")** | A college names courses for a CPL type but holds no credit recommendation; MAP needs one first. | ✅ live · open work — [lane state](docs/reference/lanes/college-cr-evidence.md) |
| **Disposition grain / student detail** | What a college has ACTED on, not just what credit exists. | ✅ live — [lane state](docs/reference/lanes/disposition-grain-student-detail.md) |
| **CPL clean-up worklist** | What to fix in the CPL data, in what order, and who fixes it. | ✅ live · open work — [lane state](docs/reference/lanes/cpl-cleanup-worklist.md) |
| **$50k / ESS 25-82 tab** | Turn the three outcome checkmarks into where-you-are, where-you-should-be and how-to-get-there, so colleges award real CPL in MAP. | 🔨 in progress · open work — [lane state](docs/reference/lanes/ess-25-82-tab.md) |
| **Implementation Funding tab / the $35M model** | The priorities, their shares and factors, what counts toward each, and the college-by-college allocation. | ✅ live · open work — [lane state](docs/reference/lanes/implementation-funding.md) |
| **CSM Workspace** | The team's per-college queue: requests to review, follow-ups and acceptances, over the funding tab's state. | ✅ live · open work — [lane state](docs/reference/lanes/csm-workspace.md) |
| **My College (college action page) / MAP-team queue** | A college's stats, opportunities and to-dos inside CPL Pathways' college view; the same engine runs the MAP team's backlog. | ✅ live · open work — [lane state](docs/reference/lanes/my-college-action-page.md) |
| **College & district identity** | Every college and district name variant resolving to MAP's `college_id` and the CCCCO MIS district code. | ✅ live · open work — [lane state](docs/reference/lanes/college-district-identity.md) |
| **Admin tab / the side menu as data** | One place to manage the COBI side menu (order, grouping, naming, who sees what) beside what protects each tab. | ✅ live · open work — [lane state](docs/reference/lanes/admin-tab-side-menu.md) |
| **Noncredit CIP categories** | Which of the CO's ten noncredit CIP categories a program belongs to, and what that means for CDCP and funding. | 🔨 in progress · open work — [lane state](docs/reference/lanes/noncredit-cip-categories.md) |
| **Reviewer session lifetime & scope** | What "signed in" means, how long it lasts, and which browser tab has it. | ✅ live · open work — [lane state](docs/reference/lanes/reviewer-session-lifetime.md) |
| **Org & phrase scope / auth model** | Which sites exist, which phrase opens which, and whether shared phrases survive at all. | 🔨 in progress · open work — [lane state](docs/reference/lanes/org-phrase-scope-auth.md) |
| **CER procedures / the simpler CER tab** | Sam adds a rule in plain words; the nightly run applies the rules, then the classifier; Sam sees only the exceptions. | ✅ live · open work — [lane state](docs/reference/lanes/cer-procedures.md) |
| **EACR — Exhibit & CR Adoption** | One place to see every exhibit, its credit recommendations, and the colleges that could adopt it. | ✅ live · open work — [lane state](docs/reference/lanes/eacr-exhibit-cr-adoption.md) |
| **GR register / CO policy & regulation review** | Every CO priority area's regulatory and Ed. Code revisions under consideration, with the artifacts informing them. | ✅ live · open work — [lane state](docs/reference/lanes/gr-register.md) |
| **Public/private repo split** | Separate the public views (Sierra, Fact Sheet, veteran map, landing pages) from COBI and the methodology. | 🔨 in progress · open work — [lane state](docs/reference/lanes/public-private-repo-split.md) |
| **MAP Custom Reports (3 new) / ITPI automation** | Wire the three new MAP Custom Reports, load them, keep them fresh. | ✅ live · open work — [lane state](docs/reference/lanes/map-custom-reports.md) |
| **Discipline cross-listing** | Nest, alias, or give a course two homes: the 1,210 rows whose colleges disagree about discipline. | 🔨 in progress · open work — [lane state](docs/reference/lanes/discipline-crosslist.md) |
| **SkyView / the CCR curation interface** | Common courses by discipline, their local courses, and moving a course where it belongs. | ✅ live · open work — [lane state](docs/reference/lanes/skyview-ccr-interface.md) |
| **ESL packaging (the first fold)** | Collapse the ESL discipline to comprehensives + carve-outs — the proof that packaging reaches the target. | ✅ live · open work — [lane state](docs/reference/lanes/esl-packaging.md) |
| **Title 5 §55050 → Ed. Code Article 9** | A regulation that does not implement the statute it operates under — and the amendment package that fixes it. | ✅ live · open work — [lane state](docs/reference/lanes/t5-55050-article-9.md) |
| **COBI dark mode / the one theme control** | One header control setting every tab's and window's theme, and the token layer under it; carries the a11y remediation pass. | ✅ live · open work — [lane state](docs/reference/lanes/cobi-dark-mode.md) |
| **Memory tab / Autogenerate + the Briefing** | Drafting a memory row from a typed topic, reading entries back, and curating them. | ✅ live · open work — [lane state](docs/reference/lanes/memory-tab.md) |
| **Annual Workplan Goals / add, move, count** | The one editor of the workplan's structure: add, move and target sub-activities, and say what each number counts. | 🔨 in progress · open work — [lane state](docs/reference/lanes/workplan-annual-goals.md) |
| **Program requirements harvest** | Each program's required, list-choice and elective courses at 115 colleges, so CPL units saved can be shown. | 🔨 in progress · the catalog sweep — [lane state](docs/reference/lanes/program-requirements-harvest.md) |
| **The CPL Commons** | Every common reference under one tracking system; the first view a card per reference. | ✅ live · open work — [lane state](docs/reference/lanes/commons.md) |
| **Common Subjects Reference (CSR)** | One Common SUBJ per MQ discipline, the key every M-ID is minted under; the Commons' dash and a daily scan. | ✅ live · open work — [lane state](docs/reference/lanes/common-subjects-reference.md) |
| **CTDL and the partner exchange** | Credential Engine and WestEd plug into COBI through one exchange; COBI's records carry their CTDL identity. | 🔨 seed drafted, waits on Malone · open work — [lane state](docs/reference/lanes/ctdl-partner-exchange.md) |
| **My CPL Stories** | The student stories in one table, managed from a COBI tab behind the team phrase; PII fields held. | 🔨 in progress · open work — [lane state](docs/reference/lanes/my-cpl-stories.md) |
| **Repo size** | Bulky generated data out of the tree into the private bucket, and a size limit on every PR. | 🔨 in progress · open work — [lane state](docs/reference/lanes/repo-size.md) |
| Parked | Seven parked phases with no lane file (1b, PR-D, 2, 4, 5, 6, 7). | parked — [the rows](docs/reference/mid_lifecycle.md#parked-roadmap-rows) |


## Troubleshooting

**Moved to [`docs/reference/troubleshooting.md`](docs/reference/troubleshooting.md)**.

Go there when the dashboard or Pages is stale (dispatch a fresh `pages.yml` run, never `rerun_failed_jobs`), the scrape errors, sections duplicate, a KPI delta is stale, CI dies at `npm install` with a 404 (pin exactly), or docx errors.

**The stop-hook nags** too (`python3 scripts/check_hooks_live.py --fix`); on the
"Unverified `noreply@github.com`" one, do nothing: amending rewrites `main` (Rule 5).
