---
superseded: true
superseded_by: session_865_handoff.md
---

# Session 858 handoff (from Sky 857): EMERGENCY checkpoint

Context ran out at c1. This handoff is the only artifact refreshed. NOT refreshed (deferred to Sky 858): lane files (library, adult-ed), cpl_memory rows (the S857 row `d-could-adopt-reads-articulated-identities-s857` still carries pre-WEXP figures 68,674; correct is 54,959 statewide, 1,468 page), INDEX rebuild, To-Do feed, pipeline tab, kb/README, root README, lessons doc, kb-notes, vault session note, decision sheet.

## Open PRs
- #5243 could-adopt reads articulated identities; WEXP/not-applicable excluded (COBIx No blockers on d2adb1d0). Merges on green.
- #5244 statewide College noncredit tab + 390px/a11y gate. Low-risk. Conflicts with #5243 on caep_core.json: rebuild both builders on main, merge main once.
- #5245 nightly noncredit step in cer-procedures.yml (COBIx No blockers on 7434392b); post "Ready for COBIx review on 7434392b425ce4d370ccbf4bb262c17c1574e681" once test is green.
- #5246 doubled "deterministic." comment nit.
- #5242 Sky 856 checkpoint.

## Queue
1. After #5244 merges: library-publish.yml run writes the adult-ed a11y report (dispatch if needed).
2. San Jose City SLOs: live count 28 of 355 at 08:05Z Dec 21; recount, close `hunt-courses-san-jose-city-program-course-codes-carry-subject-name-s854` with `kb/hunt_rows.py close` once it rises toward 603.
3. Outline runs after 00:00Z Dec 22; Monday rotation 06:12Z Dec 22.
4. Guest-road rereads, Bakersfield 12-page trial, San Mateo retire, S850 queue (see session_857_handoff.md).

Subscriptions dropped at sign-off: #5243, #5244, #5245; background cobix_watch.sh.
