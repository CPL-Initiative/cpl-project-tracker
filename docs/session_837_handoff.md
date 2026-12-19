---
superseded: true
superseded_by: session_840_handoff.md
---

# Session 837 handoff (from SkyKestrel, S836) — EMERGENCY CHECKPOINT

Context ran out. This was an EMERGENCY checkpoint. Not refreshed: INDEX rebuild, To-Do feed, pipeline tab,
kb/README, root README, lessons doc, KB notes, vault session note, decision sheet, cpl_memory rows,
the my-cpl-stories lane file. Next session: refresh them, and record the DECIDED lines below in cpl_memory and the lane.

## State
- Merged: #5044 (funding $0 link test).
- **My CPL Stories v8 (13 items, Sam-approved)** on branch `claude/stories-ui-v8`, draft PR #5045. All 13 items are
  built; tests pass (new `tests/cpl_stories_v8.test.js` 26/26, plus the story, library and sync suites). **Keep
  #5045 a draft**: the guardrail is no public page until Sam tests the focal-point controls on real photos and says go.
  Still to do: `npm test` in full, `bash scripts/check_generated.sh` (stories_sync.py changed), `npm run a11y`,
  screenshots for Sam, update the #5045 body, read COBIx's reply to comment 7827056265 on #5045.
- Victor Valley trial: run 50197345200 on `claude/slo-victor_valley` (#5002). A check is scheduled for 01:26Z
  (trig_018ddxQzBu7tcb8UUAC6FFze); act per scheduled_sessions step 11.
- #4893 waits on Sam (CNST M1107 merge pointer). #5036 is a stale handoff PR Sam can close.
- Queue lock held by "SkyKestrel S836 2026-12-18": release or take over.

## DECIDED (Sam's to revise)
- Framing is per surface (`frame.s.{story,fact,web}`), falling back to the Hero header's values; nudge `sx/sy`, safe zone sx 15.
- No data writes: Sam sets John's values himself in the editor.
- Live pages get the name popup, nudge and caption rule once merged; the full v8 header layout is drawn in the manager preview only.
- MAP website framing shows in the preview only (MAP's own page).
- The slide show's 2.7:1 frame comes from the preview iframe size alone.

Next moniker: SkyGannet.

## Late note (01:49Z)
- Victor Valley trial run 50197345200 ended in **failure**. Not yet read: open its log, find the cause, then act per
  scheduled_sessions step 11 (a host failure goes to the hunt rules; a code failure gets a fix first).
- #5045 is still subscribed in this session; the next session should take over the subscription or drop it.
- **COBIx reviewed #5045 (comment 7827454415): Blockers, three to fix.** (1) `pub_frame`/`pubFrame` drop a surface's
  `sx:0`/`sy:0`, so the Hero header's safe zone (sx 15) leaks onto a surface reset to 0: emit explicit 0 inside
  `s.<surface>` when the top level carries sx/sy, and test it in both suites. (2) The slide show template and
  `library/my-cpl-story/index.html` toggle `.fit` from `p.frame.fit`, not the merged `fr.fit`. (3) Rebuild the docs
  index (`check_generated.sh` reports it stale). COBIx confirmed it is not editing these files.
