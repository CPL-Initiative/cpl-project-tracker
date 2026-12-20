---
superseded: true
superseded_by: session_847_handoff.md
---

# Session 845 handoff (from Sky 844), EMERGENCY checkpoint (rewritten at the second emergency line)

Not refreshed: the memory-tab lane, INDEX rebuild beyond the docs index, To-Do feed, pipeline tab re-mint card, kb/README, root README, lessons doc, kb-notes, vault session note, decision sheet. Do those first.

## Done in S844
- #5136: sessions are named Sky and their number. #5137: funding hero and story popup. #5134: misfile re-mint; its live SELECT passed and #5139 records it.
- #5140: Commons views retirement plan, **locked by Sam** (docs/reference/commons_views_retirement_plan.md; memory row d-commons-retirement-plan-locked-sam-2026-12-19). Out of draft at 00e880a1, `cobix-review` label: merges on COBIx's No blockers on that head plus green `test`. Post "Ready for COBIx review on <head>" once `test` passes.
- #5141 (memory Phase 1): Roadmap table moved to docs/reference/roadmap.md, night firings write no vault note, the docs audit follows roadmap.md's lane links. Low-risk; merges on green. Vault side samueltlee/CPLBrain#1070 merged.
- cpl_memory rows (all logged in cpl_memory_log): r-sessions-named-sky-and-number-sam-2026-12-19, d-memory-phase1-zero-risk-wins-s844, d-commons-retirement-plan-locked-sam-2026-12-19.

## Next, in order
1. See #5140 and #5141 merge.
2. Retirement P0.1 (plan section 5): #commons/lists loads unified_courses_details.js itself through the era-pinned loader; commons_page.js stays (program_requirements.js loads it). Then P0.2 (commons_save.js), P0.2a (cr_reference_decisions DDL + RLS migration), P0.3, P0.4.
3. Memory Phase 1: the docs/memory/cpl_memory.md generator, the INDEX "Start here" block, rulings parity (299 of 372 rulings lack a row).
4. Refresh the Pipeline tab's re-mint card for #5134.
5. The two minting holes and the split list (lanes/common-subjects-reference.md). Program-requirements harvest waits.
- Relay to Sam: a GitHub token may sit in a remote URL on his machine (/workspace/kb-repo); revoke it, reset the remote, sign in with gh. (Told in S844.)
- Let go: PR subscriptions on #5140 and #5141 end with this session.
