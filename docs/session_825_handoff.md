---
superseded: true
superseded_by: session_826_handoff.md
---

# Session 825 handoff (SkyPlover, S824): EMERGENCY checkpoint

Emergency checkpoint at the context limit. Not refreshed: INDEX, To-Do feed, pipeline tab, kb/README, root README, lessons, kb-notes, vault note, lane files, cpl_memory rows, decision sheet.

Read S824 handoff (#4960) first. Open: #4961 (pin sets plus Applied Rate CI step; COBIx no blockers on 7d09d12a; post Ready line once test passes). #4964 (plain key-refused error; low-risk). #4965 (map_college_star_doors migration; high-risk, needs COBIx and Ready line).
After #4961 merges: re-run failed jobs once on #4950 and #4956. Close #4936 when #4960 merges.
Report key: Sam must replace ANTHROPIC_API_KEY on the cpl-proxy Worker.
This branch: excel_to_dashboard.py attaches star_doors per college (WIP). Still to do: stars table in college_activity.js (star 4 = 4 of 5 doors at clep>=20, license>=3, nc_hs>=5, ic>=25, appr>=10; star 5 = star 4 plus 2+ transcribed doors and 100+ units), a test, the PR. Record cpl_memory row proc-college-star-doors-s824 and a DECIDED line in lanes/map-custom-reports.md.
Drop check-in trig_01JuhR2UVoqgR3pTaYMiq7Kz and subscriptions #4961, #4964 at sign-off; remove /home/user/pin-wt. Next: SkyAvocet.

S824 late: #4961 merged; re-ran failed jobs on #4950 and #4956. #4965 COBIx no blockers on b6b5dec; its follow-ups go into the stars table: license door shows "not measured yet", the three colleges without MAP student rows show that instead of 0, and check for a college with two ids.
