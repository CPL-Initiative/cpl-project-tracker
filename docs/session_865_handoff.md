---
title: "Session 865 handoff (written by Sky 864)"
tags: [handoff, session]
---

# Session 865 handoff (from Sky 864, 2026-12-22)

You are Sky 865. Full checkpoint, run when the context meter warned after one compact. An earlier emergency checkpoint
the same day was a false alarm (#5311 fixes its cause). Skipped as not moved: the Pipeline tab, `kb/README`, the root
README, the Roadmap rows.

## Standing block
1. Restart the COBIx watcher in the background: `bash scripts/cobix_watch.sh [state dir]`; act on each new
   `<!-- cobix -->` comment. Clone with `--filter=blob:none`, never in full.
2. **Merges are the workflow's.** Low-risk: not a draft and `test` green. High-risk or labeled `cobix-review`: also the
   newest `cobi-cto` "No blockers" on the head. Never push to a cleared PR; merge `main` in only when GitHub reads it
   `dirty`; commit no generated status file and no dependency map.
3. Collection comes first, and its fixes rank by the M-ID cards they unblock (`r-collection-first-sam-2026-11-20`,
   `r-collect-for-mids-work-order-sam-2026-11-20`).
4. **Merge order:** #5310 (this checkpoint), #5312 (keep-better; COBIx: No blockers on 664eb4e1). No other PR was open.

## Sam's rulings, 2026-12-22 (do not re-ask)
- **The 59 agreed misfiled courses:** 56 moves, two keeps (READ M1022, SOCI M1064). Honors: Introduction to Native
  American Studies (ANTH M1015): *"9 primary anthro, 2ndary native; and ethnic studies"*. Items 31 to 59: *"You're clear
  for "yes to all" through the rest of the `likely` group"*.
- **The 32 splits:** *"Pause when Sky hits the 32 `split` rows after item 59 — that's where we'll actually want to look
  closely at each one."* Then: *"I'm stepping away for a bit and will let you know later. Go on with other priorities for
  now:)"*

## What shipped
- **#5308:** the 130 held misfiled courses are one Curate job (`misfile`) on the Priority List, worked in lightning
  rounds, where COBIx placed it (#3055). **#5309:** the 59 rulings. The live job reads 71 (32 to split, 39 to look at).
- **#5311:** the context meter no longer reads the size from before a compaction as the live one.
- **#5312 (open):** keep-better refuses a live read whose rows do not equal the database's count for the college.
- Watched to merge: #5301, #5302, #5303, #5305, #5307.

## Next, in order
1. **The splits, when Sam is back.** Offered five at a time, each with every college's course, the subject each belongs
   in, and which part keeps the number; he said he will say when. Rows 60 to 91 of `kb/reference/misfile_held.json`,
   answers in `kb/reference/misfile_rulings.json` (`split` takes a list; `crosslist` keeps the home and adds others).
   Then the 39 to look at (rows 92 to 130), then the ruled courses join the next re-mint under Rule 7's playbook.
   For that re-mint: Counseling: Mental Health (CNMH) and Disabled Student Programs and Services: Noncredit (DSPN) are
   on the 20th edition list, not in `mq_disciplines.json`; two held rows name Uncrewed Aircraft System (UAS)
   Technology, absent there too.
2. **Two more keep-better fixes, after #5312 merges** (same file, so branch then):
   `hunt-programs-keep-better-tie-drops-later-work` and `hunt-programs-keep-better-replaces-pinned-record`. On a tie the
   filed record must stand when it carries a named gap, a renumber, a pin or a later run; self-tests on the examples the
   two rows name. Label the PR `cobix-review`. 107 other hunt rows are past their recheck date.
3. **S862n's owed work:** its Dec 22 comments on #3358 hold three night sections for `session_862_handoff.md` and hunt-row
   commands, to run once #5289 merged. Check which ran; the keep-better one is now closed by #5312.
4. **The lanes worked this week, each from its own NEXT:**
   [`common-subjects-reference`](reference/lanes/common-subjects-reference.md) (item 1 above) ·
   [`program-requirements-harvest`](reference/lanes/program-requirements-harvest.md): outline work reopens at 00:07Z
   Dec 23 and belongs to S860's session; Thursday's rotation (06:12Z Dec 25) takes American River, Diablo Valley and
   Los Medanos first · [`library`](reference/lanes/library.md): COBIx's scoring of the 185 unreviewed credentials ·
   [`nc-learning-partners`](reference/lanes/nc-learning-partners.md): the CAEP inventory joins the Commons ·
   [`repo-size`](reference/lanes/repo-size.md): the Noncredit Summit film needs a SharePoint copy (Sam) before the
   history rewrite · [`commons`](reference/lanes/commons.md): retirement item 9 is COBIx's.

## What worked
- Ten rows a round in a table, with two or three marked for a second look, took one short answer each.
- Before saving a ruling, check each subject name against the MQ lists, 20th edition included.
- Run the slow tests in the background: the eLumen sister-award test takes 2 minutes, `check_generated.sh` more.

## Memory rows written
`sam-misfile-likely-59-ruled-2026-12-22` · `d-misfile-held-is-one-priority-job-s864` ·
`p-context-meter-read-before-first-turn-after-compact-s864` · `d-keep-better-needs-whole-live-read-s864`

## Watches
Subscribed to #5310 and #5312; one check-in at 21:39Z Dec 22 (`trig_01XfrsXmGzaGcd8WfaJd6SUp`). Sky 864 drops them at
sign-off. No artifact watch.

Spend: not available; 2026-12-22T19:07Z to 2026-12-22T21:05Z.
