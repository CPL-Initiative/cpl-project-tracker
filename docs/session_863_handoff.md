---
title: "Session 863 handoff (from Sky 862)"
created: 2026-12-22
tags: [handoff]
kb-status: internal
---
# Session 863 handoff

**EMERGENCY checkpoint,** updated about 8:55 AM PT. Not refreshed: the docs index, To-Do feed, pipeline tab, both READMEs, lessons, KB notes, roadmap, the sheet, the vault note and wiki.

## Sam's rulings, 2026-12-22, about 7:14 AM PT
1. **Misfiled subjects: approved.** *"Execute all 235 rows in the `ready` group"* of `kb/remint_dryrun/s861_misfile_recommendations.json` under Rule 7. Hold the other 130 (59 likely, 32 splits, 39 look).
2. **CAEP list: approved, all 5,332 rows public.** Include descriptions and general office emails; *"strip out employee names (and named individual staff contacts/phone numbers)"*. The 2,049 online listings stay hidden by default.
3. **Exhibits Another look: all 6 approved,** dropping `(Industry Certification)`: 14eb3ec6945b, 83a7471d0898, 740d5ae6b9c0, da7c1bbc297b, 5cb3c106a388, 282fc5ca51c3.
4. **Library Module 3.1:** *"Clear and drop the stuck Dec 13 revision request."*

## State: all four are carried out in PRs or live; the live steps after the merges remain
1. **The 235 moves: #5296, a DRAFT.** Applied in the committed files, all 235 checked card by card. High-risk (`*_apply.py`, a re-mint).
   - First: `bash scripts/check_generated.sh` in full (it runs over 5 minutes; run it in the background, one copy at a time), rebuild any STALE `kb/status` file it names, push, then mark it ready. Once `test` is green, comment "Ready for COBIx review on <head SHA>".
   - After the merge, in one cron window: `supabase-rekey.yml` with `kb/misfile_remint_out/2026-12-22/apply/alias_map.json`; one live SELECT onto the receipt; dispatch `daily-dashboard.yml` (it also rebuilds `kb/coci_inactive_cards.json`, which refuses until then).
   - Before the merge, compare the live rows again: 487 rows, md5 `e1657e27fd32e3d83d8ea42d38a75493` of `course_id|field|value` (`fresh_read_verified.txt`).
   - Later split: Evergreen Valley DESGN 31 and Victor Valley CT 119, named in the common-subjects lane.
2. **The CAEP list: #5294, ready,** merges on a green `test`. The export holds no office inbox (its three emails were named people's). Its private source is on CPLBrain `claude/beautiful-fermi-l0os9f`, no PR yet; that folder's two READMEs still need the ruling, then merge it.
3. **The six exhibit titles: #5295, ready.** After the merge: `cer-decision-apply.yml` on `kb/cer_decisions_out/2026-12-22`, `dry-run`, then `commit`. The nightly fold moves the titles; confirm the next day.
4. **Library Module 3.1: done live.** Receipt in #5295.

`cpl_memory` holds the four rulings, and #5295 adds them to `sam_rulings.md`. The older row `q-caep-full-list-public-s861` is answered: supersede it.

- **Merged:** #5289, #5291, #5292. So the 12:12Z, 13:12Z and 14:12Z night sections held on issue #3358 can now be filed (with their hunt-row commands).
- Outline reads: S860's wake at 00:07Z Dec 23 owns them.
- Unanswered: does the misfiled-courses mock look right (https://claude.ai/artifact/Qsj9FXuqUdaHCJctdwc4ma)?
- The context meter read 98% and then 55% minutes apart this session; run it twice before an emergency checkpoint.
- Worktrees in Sky 862's container only; every branch is pushed.
