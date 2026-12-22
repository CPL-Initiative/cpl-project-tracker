---
title: "Session 863 handoff (from Sky 862)"
created: 2026-12-22
tags: [handoff]
kb-status: internal
superseded: true
superseded_by: session_865_handoff.md
---
# Session 863 handoff

**Checkpoint of about 9:10 AM PT, Dec 22.** Not refreshed: the To-Do feed, pipeline tab, both READMEs, lessons, KB notes, roadmap, the
standing sheet and the wiki. The vault note is in (CPLBrain #1088).

## Sam's rulings, 2026-12-22, about 7:14 AM PT
1. **Misfiled subjects: approved.** *"Execute all 235 rows in the `ready` group"* of `kb/remint_dryrun/s861_misfile_recommendations.json` under Rule 7. Hold the other 130 (59 likely, 32 splits, 39 look).
2. **CAEP list: approved, all 5,332 rows public.** Include descriptions and general office emails; *"strip out employee names (and named individual staff contacts/phone numbers)"*. The 2,049 online listings stay hidden by default.
3. **Exhibits Another look: all 6 approved,** dropping `(Industry Certification)`: 14eb3ec6945b, 83a7471d0898, 740d5ae6b9c0, da7c1bbc297b, 5cb3c106a388, 282fc5ca51c3.
4. **Library Module 3.1:** *"Clear and drop the stuck Dec 13 revision request."*

## State
1. **The 235 moves: #5296 merged, and live.** `supabase-rekey.yml` run 51117777464; the live read of 17:07Z equals the expected 487 rows
   (`kb/misfile_remint_out/2026-12-22/apply/live_select.json`). `daily-dashboard.yml` was dispatched after it: confirm it ended green
   and that Introduction to Beer and Brewing reads BREW M1027 on the site.
   - Later split: Evergreen Valley DESGN 31 and Victor Valley CT 119, named in the common-subjects lane.
2. **The CAEP list: #5294, merged and live.** The published files hold no email address and no phone number (scanned 17:00Z).
3. **The six exhibit titles: #5295 merged, and saved live** (12 rows, run 51117292379). The run's own receipt was lost when its push was
   refused; `kb/cer_decisions_out/2026-12-22/live_select.json` stands in. The nightly fold moves the titles: confirm on Dec 23.
4. **Library Module 3.1:** *"Clear and drop the stuck Dec 13 revision request."*

## State
1. **The 235 moves: #5296 merged, and live.** `supabase-rekey.yml` run 51117777464; the live read of 17:07Z equals the expected 487 rows
   (`kb/misfile_remint_out/2026-12-22/apply/live_select.json`). `daily-dashboard.yml` was dispatched after it: confirm it ended green
   and that Introduction to Beer and Brewing reads BREW M1027 on the site.
   - Later split: Evergreen Valley DESGN 31 and Victor Valley CT 119, named in the common-subjects lane.
2. **The CAEP list: #5294, merged and live.** The published files hold no email address and no phone number (scanned 17:00Z).
3. **The six exhibit titles: #5295 merged.** `cer-decision-apply.yml`: the dry run read 12 to write, 0 held (run 51116051534); the
   commit is run 51117292379. The nightly fold moves the titles; confirm on Dec 23.
4. **Library Module 3.1: done live.**

`cpl_memory` holds the four rulings; supersede `q-caep-full-list-public-s861`, which they answer.

- **Fixed on the way:** #5298 (main was red: a test refused Chaffey's seven-letter FIRETEC). In #5296, `alias_chain.catch_up`: readers of the
  daily build's files (`unified_courses_members.js`, `credential_reference_data.js`) follow a re-mint before the next daily.
- **Night sections of 12:12Z to 14:12Z:** filed in #5299 with their five hunt-row commands.
- **For Sam, not urgent (S862n, 13:12Z):** Diablo Valley 12143's pinned page is headed "Animation" and already files 15839. The default
  keeps his pin; the other choice files 12143 as listed twice.
- **Unanswered:** does the misfiled-courses mock look right (https://claude.ai/artifact/Qsj9FXuqUdaHCJctdwc4ma)?
- **COBIx, non-blocking on #5296:** Rio Hondo RDIO prints "WEXP Communication Studies" in the stray-code picks; the code and its label
  come from different fields in `kb/_stray_code_rescore.py`.
- **Outline reads:** S860's wake at 00:07Z Dec 23 owns them.

## Next
- **The repo is over its 2,000 MB limit, so every PR fails `size`** (2,000.6 MB on #5300; the merge workflow gates on `test`, not on `size`).
  Likely cause: dated reports from Nov 24 to Dec 15 still sit in `kb/row_audit/`, about 7 MB each, and
  `kb/_row_audit_prune.py` in the daily build is meant to store and remove each. Read its line in the dispatched daily (run 51118726919): if
  it removed them, the limit is clear; if not, find why. Lane: `docs/reference/lanes/repo-size.md`. Take this first.
- **`cer-decision-apply.yml` loses its receipt when `main` moves during the run:** its commit step pushes once. Give it a fetch, rebase and
  retry, as the other apply workflows have.
