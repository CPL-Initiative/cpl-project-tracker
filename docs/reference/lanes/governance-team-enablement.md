---
title: "Governance & team enablement — lane state"
created: 2026-08-28
updated: 2026-12-25
tags: [reference, roadmap-lane]
kb-status: internal
obsidian-folder: cpl-project-tracker/reference/lanes
related:
  - "[[CLAUDE]]"
---

# Governance & team enablement

**This is the one note for this workstream.** Add to it here: change a line that is no longer true, and do not open a new
lessons section elsewhere. **What the lane is:** who decides what, the standard each input has to meet, which routines
actually run, and getting the team started as it grows past Sam.

**Kept elsewhere:** the working rules are in `CLAUDE.md`; the merge gate is [`branch_policy`](../branch_policy.md); scheduled
runs are [`scheduled_sessions`](../scheduled_sessions.md); model spend is [`model_spend`](../model_spend.md); the banner is
[`docs/reference/live_session_banner.md`](../live_session_banner.md); the team's own guide is
[`working_with_claude_code`](../../working_with_claude_code.md); the retired conductor rules are in
[`conductor_mode`](../conductor_mode.md). **History, closed:**
[`governance_lessons`](../../governance_lessons.md), and this lane as it stood before the sweep in
[`roadmap_archive_11`](../../roadmap_archive_11.md).

## Status

- ✅ **The Governance tab is live behind the team phrase** (`governance.js`, `kb/governance_register.json`): 36 decision rights,
  8 acceptance standards, 8 cadences, 8 open questions.
- ✅ **The first 23 decision rights have owners.** Sam and the team set them on the tab in August, in the gated
  `governance_owners` table, with four of the cadences (live read, 2026-12-24). DR-24 to DR-29 name theirs in the register.
  **Without an owner:** DR-30 to DR-36 and the cadences CA-01, CA-02, CA-04 and CA-08. The register file shows empty owners for
  the first 23 on purpose: names stay in the gated table.
- ✅ **A new place that saves shared data goes through the register** (Rule 10 a3): map or dismiss it in
  `kb/governance_surface_map.json`, which the drift check reads.
- ✅ **Two Claude Team accounts, one seat a person** (S576): the MAP team's, which Malone runs as an Owner, and a pilot for the
  Chancellor's Office Division of Academic Affairs. The steps are in COBI's Our Process tab, *Getting set up*.
- ✅ **The merge gate and speed rules of 2026-12-10 are all on `main`** (#4549, #4557, #4558, #4563), and so is the Rule 9a
  practice (#4312, since reworded by Sam on 2026-12-24).
- ✅ **No person's name on a public page** (#4805): the check fails a PR, and cleans a rebuilt file without stopping the rebuild.
- ⚠️ **The Supabase service key has two copies.** The `live-counts` environment holds one for jobs that only run on `main`;
  jobs on the PENDING list in `tests/service_key_environment_test.py` still read the repository's. **Rotating the key means
  changing both.**
- ✅ **Every paid model caller stops at $40 a run** (Sam, 2026-11-14), through `kb/_spend_meter.py`.

## Rulings in force

- **Any number of compacts is fine while a session stays grounded and efficient (Sam, 2026-12-25).** `CLAUDE.md` Rule 9a holds
  the grounding test, the stop signals, what ends a session and how COBIx rides along; the measurements are in
  [`context_pressure_hook`](../context_pressure_hook.md#what-to-expect-by-effort-level).
- **COBI sends no email on its own (Sam, 2026-12-19).** It drafts; a person presses send. No automatic sender may be built.
- **No person's name in an internal note or attribution on a public page (Sam, 2026-12-14).** Role contacts and My CPL Story
  student names stay.
- **The ask test (Sam, 2026-11-16):** pick a side, carry it out, let him see it. The short list of what still waits for him is in
  `CLAUDE.md`, *Decide, carry out, record*.
- **A ruling COBIx relays counts as Sam's (Sam, 2026-11-11),** recorded with his words and "relayed by COBIx".
- **Fixes need no routine OK (Sam, 2026-12-11).**
- **One session works the queue; conductor mode is retired (Sam, 2026-11-15).**
- **CPLBrain is open to the MAP team and the CO pilot;** `cpl_memory` and `cpl-program-records` stay closed to the pilot. The
  CO's repo is CO-owned, with Sam and Malone as owners.
- **The live-session banner sets itself, with an opt-out in Admin (Sam, 2026-09-10).** The phrase lets a person see it; only the
  MAP team can point it. It can point at a private session, and the banner says so.
- **Subject to discipline is the primary link (DR-25, Sam, 2026-09-08);** `kb/reference/subject_discipline_map.json` is its
  authority.

## What we learned

- **Read the table before calling a list empty.** This lane said for months that the owner column was the next job. It had
  been filled on the tab in August; only the register file, which leaves names out, looked empty.
- **"Not signed in" and "only the team" cannot both hold.** With no credential the server cannot tell a teammate from anyone
  else. Name the trade.
- **A guard that stops an unattended job trades a wording slip for a stale page.** Fail where a person can fix it; clean and log
  where nobody is watching.
- **A test counts as run only when a pull request runs it in a step that can fail** (`tests/every_test_runs_test.py`).
- **A red `main` costs more than a slow review:** every PR waits behind it.
- **A file on another machine is not a file.** Ask for a pushed branch at the start.

## Next

1. **Owners for DR-30 to DR-36** (a college's short name, public requests to prioritize a credential, public credential
   submissions, a noncredit program's category, the credential model, handovers, Gather's saved filters). Who decides is Sam's
   call; he sets them on the tab.
2. **Yours to do (Sam), once Malone is ready:** transfer CPLBrain to `CPL-Initiative` so Malone can manage who opens it.
3. **Names left after #4805** (`q-public-names-leftovers-s809`): one project update (`item_updates` 53) still names staff, and
   `kb/discipline_canonical_subj4.json` keeps reviewer emails in a public repository. Sam has not confirmed the two role titles
   Our Process uses.
4. **The service key:** move `daily-dashboard.yml` to `live-counts` in its own PR, then the jobs that run on branches. When
   PENDING is empty, give Sam a card with numbered steps for removing the repository copy; he asked to be guided
   (2026-11-14).
5. **At the next deploy of `cer-classify` and `program-requirements-extract`:** set `maxRetries: 0` and return usage, so the
   spend meter stops reserving three attempts.
6. **The eight open questions on the tab,** first what CIP has to show before it moves past advisory (OQ-03) and what declares
   the M-ID layer faculty-published (OQ-04).
