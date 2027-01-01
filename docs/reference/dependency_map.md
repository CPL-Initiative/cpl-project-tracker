---
title: Dependency map — dataset to consuming tabs, scripts, workflows and surfaces
created: 2026-08-30
tags: [reference, dependency-map, cross-impact, supabase, cron, pipeline]
kb-status: internal
obsidian-folder: cpl-project-tracker/reference
---

# Dependency map — who consumes what

**GENERATED — do not hand-edit.** Rebuild: `python3 kb/_build_dependency_map.py`
(`dependency-map.yml` runs it on `main` once an hour; PRs do not commit it). Full edge list with
file:line evidence: [`kb/dependency_map.json`](../../kb/dependency_map.json).

This answers the cross-impact question CLAUDE.md orders every session to ask:
*for a given dataset — Supabase table, generated JS, JSON — which tabs, scripts,
workflows and public surfaces consume it?* Derived from the code, not the docs.
Consumer vocabulary: **tabs** are COBI tab ids (`data-tab`); **modules** are JS
files not attributed to a tab; **pages** are standalone HTML surfaces; scripts
and workflows by path. tests/ and docs/ are deliberately not consumers.

## The direct-to-main lane (bypasses PRs — Pages serves from main)

Workflows that commit to `main` without a PR. `js-tests` gating (ruling E)
closes the PR path only; THIS lane stays open by design.

| Workflow | Schedule | Push shape | Commits |
|---|---|---|---|
| `cer-decision-apply.yml` | dispatch-only | main | — |
| `chatbox-ghost-delete.yml` | dispatch-only | main | — |
| `commons-data-main.yml` | `37 13 * * *` | main | `kb/status/mid_readiness.json`, `kb/status/mapped_remint_readiness.json`, `kb/status/cr_pair_match.json`, `kb/coci_minted_courses.json`, `kb/reference/rulings_waiting.json`, `kb/status/local_subject_titles.json`, `kb/status/held_subject_codes.json`, `kb/exhibits_review.json`, `kb/exhibits_review_courses.json`, `kb/exhibits_review_subjects.json`, `kb/exhibits_adoption.json`, `kb/it_ai_credential_catalog.json`, `kb/reference/issuer_review_groups.json`, `kb/exhibit_cert_links.json`, `kb/exhibit_side_by_side.json`, `kb/side_by_side.json`, `kb/status/canonical_lists_registry.json`, `kb/status/agency_issuers_left_off.json`, `kb/reference/outline_reads_on_branches.json`, `kb/ccr_seed_recheck_dryrun/verdicts.json`, `kb/row_audit/latest.json`, `kb/status/commons_data.json`, `kb/status/commons_data_programs`, `kb/status/collect_hunts.json`, `kb/status/commons.json`, `kb/status/priority_items.json` |
| `cos-authority-sync.yml` | `17 8 3 * *` | main (cron checkout) | `kb/reference/cos_certifications.json`, `kb/cos_matches.json`, `kb/cos_match_out/` |
| `course-outline-census.yml` | `13 10 * * 0`; `43 10 * * 1,2` | main (cron checkout) | `kb/course_outline_census/`, `kb/status/collect_hunts.json` |
| `course-title-cleanup-apply.yml` | dispatch-only | main | — |
| `cpl-landing-pages.yml` | `37 14 * * 1` | main (cron checkout) | `chatbox/college_landing_pages.json` |
| `cpl-stories.yml` | `23 7 * * 1` | main (cron checkout) | `fact-sheet/cpl_stories.js` |
| `cred-pairs-apply.yml` | dispatch-only | main | `kb/credentials.json`, `kb/credentials_retired.json`, `kb/unclassified_fold/retires.json`, `kb/unified_titles.json`, `kb/coci_articulations.json`, `kb/cred_rename_out/`, `kb/remint_blast_worklist.json`, `prototype/ccr_remint_blast.json`, `prototype/ccr_cpl.json`, `kb/exhibit_left_map.json`, `kb/cpl_ai/exhibit_join.json`, `kb/side_by_side.json`, `kb/exhibit_side_by_side.json`, `kb/exhibit_title_spacing.json`, `kb/credential_title_moves.json`, `kb/credential_review_overlay.json` |
| `cred-rename-apply.yml` | dispatch-only | main | `kb/credentials.json`, `kb/unified_titles.json`, `kb/coci_articulations.json`, `kb/credential_review_overlay.json`, `kb/cred_rename_dryrun/`, `kb/cred_rename_out/`, `kb/credential_title_moves.json`, `kb/remint_blast_worklist.json`, `prototype/ccr_remint_blast.json`, `prototype/ccr_cpl.json`, `kb/exhibit_left_map.json`, `kb/cpl_ai/exhibit_join.json`, `kb/side_by_side.json`, `kb/exhibit_side_by_side.json` |
| `credential-family-apply.yml` | dispatch-only | main | — |
| `credential-link-check.yml` | `51 2 * * *` | main (cron checkout) | `kb/reference/credential_link_checks.json` |
| `daily-dashboard.yml` | `17 6 * * *`; `17 9 * * *`; `17 12 * * *` | main | `index.html`, `CPL_Dashboard.html`, `CPL_Data.js`, `live_metrics.json`, `kpi_history.json`, `statewide_data.js`, `fact-sheet/statewide_recs.js`, `fact-sheet/statewide_catalog.json`, `fact_sheet_metrics.json`, `statewide_prescriptive.js`, `college_activity.js`, `college_activity_template.html`, `kb/coci_curation.json`, `unified_courses_data.js`, `unified_courses_index.js`, `unified_courses_details.js`, `unified_courses_standalone.js`, `unified_courses_members.js`, `unified_courses_member_desc.js`, `unified_courses_suggestions.js`, `unified_courses_aligned.js`, `kb/reference/cid_pattern_folds.json`, `credential_reference_data.js`, `kb/row_audit/latest.json`, `kb/coci_retired_cards.json`, `kb/coci_inactive_cards.json`, `kb/coci_not_applicable.json`, `exports/unified_courses.xlsx`, `kb/ccr_seed_recheck_dryrun/verdicts.json`, `coci_lookup_data.js`, `cpl_coci_course_keys.js`, `coci_lookup_desc_A.js`, `coci_lookup_desc_B.js`, `coci_lookup_desc_C.js`, `coci_lookup_desc_D.js`, `coci_lookup_desc_E.js`, `coci_lookup_desc_F.js`, `coci_lookup_desc_G.js`, `coci_lookup_desc_H.js`, `coci_lookup_desc_I.js`, `coci_lookup_desc_J.js`, `coci_lookup_desc_K.js`, `coci_lookup_desc_L.js`, `coci_lookup_desc_M.js`, `coci_lookup_desc_N.js`, `coci_lookup_desc_O.js`, `coci_lookup_desc_P.js`, `coci_lookup_desc_Q.js`, `coci_lookup_desc_R.js`, `coci_lookup_desc_S.js`, `coci_lookup_desc_T.js`, `coci_lookup_desc_U.js`, `coci_lookup_desc_V.js`, `coci_lookup_desc_W.js`, `coci_lookup_desc_Y.js`, `coci_lookup_desc_Z.js`, `kb/status/college_courses_list.json`, `kb/coci_closest_mid.json`, `kb/status/local_subject_titles.json`, `kb/status/held_subject_codes.json`, `kb/status/subject_decisions.json`, `kb/status/cr_decisions_live.json`, `kb/status/local_subject_recommendations.json`, `kb/status/subject_courses`, `kb/status/program_ladders`, `kb/status/state_list_programs`, `kb/status/program_certs`, `kb/status/noncredit_subject_titles.json`, `kb/status/mid_readiness.json`, `kb/status/outline_hunt.json`, `kb/status/collect_hunts.json`, `kb/status/statewide_subject_codes.json`, `kb/status/statewide_code_courses`, `kb/subject_title_hunt/20261125_stray_code_rescore.csv`, `kb/subject_title_hunt/20261125_stray_codes_a_person_picks.md`, `kb/status/subject_sources.json`, `kb/status/mq_view.json`, `kb/status/csr_proposed_codes.json`, `cpl_pathways_membership_data.js`, `kb/discipline_canonical_subj4.json`, `kb/cid_claim_audit.json`, `kb/college_short_names.json`, `college_short_names.js`, `prototype/ccr_atlas_data.json`, `prototype/skyview.html`, `prototype/ccr_cpl.json`, `prototype/ccr_cpl_universe.json`, `prototype/ccr_cpl_universe_members.json`, `prototype/ccr_sky.json`, `kb/discipline_blanks_worklist.json`, `kb/orphan_parent_worklist.json`, `prototype/ccr_remint_blast.json`, `kb/remint_blast_worklist.json`, `kb/discipline_cpl_rollup.json`, `kb/credential_review_overlay.json`, `kb/governance_candidates.json`, `kb/cr_reference_worklist.json`, `kb/unclassified_assignments.json`, `kb/unified_titles.json`, `kb/credentials.json`, `kb/coci_articulations.json`, `kb/unclassified_fold/`, `kb/exhibit_audit/latest.json`, `kb/exhibit_audit/*.md`, `kb/receipts/left_map_apply_*.json`, `kb/exhibit_left_map.json`, `kb/left_map_decisions.json`, `kb/receipts/exhibit_ai_checked`, `kb/exhibit_ai_checked_hold.json`, `kb/unclassified_suggestions.json`, `kb/exhibit_title_spacing.json`, `kb/exhibits_review.json`, `kb/exhibits_review_courses.json`, `kb/exhibits_adoption.json`, `kb/exhibits_review_subjects.json`, `kb/exhibits_sweep.json`, `kb/exhibits_related.json`, `kb/credential_title_moves.json`, `kb/reference/map_cpl_opportunities_verified.json`, `kb/exhibits_ai_sort.json`, `kb/exhibit_cert_links.json`, `kb/exhibit_slo_neighbors.json`, `kb/exhibit_side_by_side.json`, `kb/side_by_side.json`, `library/cpl-innovation-showcase/index.html`, `library/my-cpl-story/index.html`, `library/adult-ed-cpl-starting-points/caep_core.json`, `library/adult-ed-cpl-starting-points/classes_by_credential.json`, `library/adopt/adopt_data.json`, `library/adopt/adopt_more.json`, `library/adopt/adopt_align.json`, `library/adopt/adopt_ai.json`, `library/adopt/review_matches.json`, `library/adopt/fields`, `kb/coci_title_corrections.json`, `kb/coci_duplicate_control_numbers.json`, `kb/coci_false_college_rows_dropped.json`, `kb/cred_rename_dryrun/report.md`, `kb/cred_rename_dryrun/alias_map.json`, `kb/cred_rename_dryrun/collisions.json`, `cpl_funding_performance.js`, `cpl_funding_ess.js`, `veteran_jst.json`, `dashboard_feed_snapshot.json`, `kb/workplan_goals_snapshot.json`, `kb/projects_snapshot.json`, `kb/status/commons.json`, `kb/status/commons_history.json`, `kb/ccr_doubt.json`, `kb/status/program-requirements-checked.json`, `kb/status/front_week.json`, `kb/status/front_week_days.json`, `kb/csr_out/latest.json`, `kb/project_lifecycle.json`, `kb/budget_snapshot.json`, `reports/CPL_Master_Report.docx`, `reports/projects/*.docx` |
| `dependency-map.yml` | `43 * * * *` | main | `kb/dependency_map.json`, `docs/reference/dependency_map.md`, `cobi_admin_surface.js` |
| `esl-sheet-apply.yml` | dispatch-only | main | — |
| `exhibit-common-subjects-load.yml` | dispatch-only | main | `kb/exhibit_subject_out/production`, `kb/receipts/index` |
| `funding-config-edit-apply.yml` | dispatch-only | main | — |
| `library-publish.yml` | `41 */3 * * *` | main | `library/*/index.html`, `kb/receipts/library_publish/`, `library/*/img/`, `kb/receipts/library_publish/removed/`, `library/**/index.html`, `kb/receipts/library_checks/`, `library/**/accessibility/` |
| `moc-crosswalk-sync.yml` | `17 8 5 * *` | main (cron checkout) | `kb/reference/moc_crosswalk.json` |
| `overmerge-apply.yml` | dispatch-only | main | `kb/coci_minted_courses.json`, `kb/coci_minted_singletons.json`, `kb/coci_minted_memberships.json`, `kb/coci_articulations.json`, `kb/coci_unified_courses.json`, `kb/coci_curation.json`, `kb/overmerge_out/`, `kb/overmerge_apply/`, `kb/row_audit/latest.json` |
| `phase-1e-apply.yml` | dispatch-only | main | `kb/coci_minted_courses.json`, `kb/coci_minted_singletons.json`, `kb/coci_minted_memberships.json`, `kb/coci_articulations.json`, `kb/coci_unified_courses.json`, `kb/coci_curation.json`, `kb/discipline_canonical_subj4.json`, `kb/subj4_dryrun/`, `kb/subj4_apply/`, `kb/row_audit/latest.json` |
| `phase-1e-sync.yml` | dispatch-only | main | `kb/discipline_canonical_subj4.json`, `kb/subj4_dryrun/` |
| `program-course-fetch.yml` | `23 8 * * 0` | main | `kb/reference/coci_program_course_file.csv`, `kb/reference/coci_program_file.csv`, `kb/program_course_graph.json` |
| `receipt-slim.yml` | dispatch-only | main | `kb/receipts`, `kb/row_audit`, `kb/unclassified_fold`, `kb/regional_cpl_out`, `.github/repo_size_exceptions.txt` |
| `stories-sync.yml` | `23 * * * *` | main | `scripts/innovation_showcase/stories.json`, `library/my-cpl-story/`, `library/cpl-innovation-showcase/`, `kb/receipts/stories_sync/` |
| `story-logos.yml` | dispatch-only | main | `kb/receipts/story_logos/` |
| `weekly-reflections-summary.yml` | `0 15 * * 1` | main (cron checkout) | `reflections/summary.json` |

`cobix-merge.yml` deploys after "JS tests" by workflow NAME — runner-token pushes fire no
push triggers, so this name edge is the only deploy path for cron commits.
`commons-data-main.yml` deploys after "Harvest gap census", "Daily CPL Dashboard", "MID outcomes compare (read-only)", "CER procedures", "MAP Custom Report load (staging)" by workflow NAME — runner-token pushes fire no
push triggers, so this name edge is the only deploy path for cron commits.
`harvest-gap-census.yml` deploys after "Course outcomes load" by workflow NAME — runner-token pushes fire no
push triggers, so this name edge is the only deploy path for cron commits.
`js-tests.yml` deploys after "Daily CPL Dashboard" by workflow NAME — runner-token pushes fire no
push triggers, so this name edge is the only deploy path for cron commits.
`mid-outcomes-compare.yml` deploys after "Course outcomes load" by workflow NAME — runner-token pushes fire no
push triggers, so this name edge is the only deploy path for cron commits.
`pages.yml` deploys after "Daily CPL Dashboard", "cos-authority-sync", "Commons data on main" by workflow NAME — runner-token pushes fire no
push triggers, so this name edge is the only deploy path for cron commits.

## Supabase tables

Rule 10's blast-radius question, computed. Directions come from the HTTP
method nearest each reference; a table both read and written lists in both
columns. Sam curates these LIVE — check who else reads before any bulk write.

| Dataset | Read by | Written by |
|---|---|---|
| `active_college_count` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `active_colleges` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `active_only_programs_with_cpl` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `activity` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `activity_desc` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `activity_id` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `activity_ids` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `adopted` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `adopting_colleges` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `adoption_leverage` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `adoption_leverage_count` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `adoptions` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `advancing` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `aliases` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `allowed_reviewers` | `edgefn:cer-classify`, `edgefn:cpl-news-harvest`, `edgefn:program-requirements-extract` | — |
| `applied` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `applied_credits` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `applied_units` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `appr_exhibits` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `appr_tx` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `apprentice` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `apprentices` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `apprenticeship_exhibits` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `approx` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `archived` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `areas` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `areas_all` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `articulation_colleges` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `articulations` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `articulations_by_course` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `as_of` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `assoc_backfilled` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `assoc_records` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `attachments_url` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `avg_yearly` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `award` | scripts: `kb/_build_pathways_index.py` | — |
| `bar` | scripts: `kb/_build_pathways_index.py` | — |
| `body` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `breakdowns` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `budget` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `budget_by_year` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `budget_funding` | tabs: `budget`, `college-briefing`, `cpl-pathways`, `csm-workspace`, `implementation-funding` · scripts: `excel_to_dashboard.py`, `kb/_load_budget.py`, `kb/_test_budget_cutover.py` | tabs: `budget` |
| `budget_source` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `bullets` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `by_activity` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `by_award` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `by_category` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `by_college` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `by_project` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `c_id` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `calc` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `canonical_title` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `category` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `category_count` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `ccc_collaborative` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `ccc_system_colleges` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `ccn` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `chat_interactions` | tabs: `sierra-training` | `edgefn:cpl-chat` |
| `chatbox_college_courses` | scripts: `kb/_course_title_cleanup_apply.py` · `edgefn:cpl-chat` | scripts: `kb/_sync_college_courses.py` |
| `chatbox_college_profiles` | scripts: `map/sync_map_users.py` · `edgefn:cpl-chat` | — |
| `chatbox_credential_recs` | none found | scripts: `kb/_sync_credential_recs.py` |
| `chatbox_credentials` | tabs: `college-briefing`, `cpl-pathways` · `edgefn:cpl-chat` | scripts: `kb/_sync_credential_catalog.py` |
| `chatbox_exhibits` | scripts: `kb/_program_requirements_dated_reads.py` · `edgefn:cpl-chat` | — |
| `chatbox_peer_articulations` | scripts: `chatbox/smoke_test.sh` · `edgefn:cpl-chat` | scripts: `kb/_sync_peer_articulations.py` |
| `chg` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `cid` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `cid_conflict` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `cip` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `claimed_cid` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `class` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_identity_daily_check.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `clep_exams` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `clep_tx` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `clusters` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `cobi_live_session` | tabs: `admin` · pages: `CPL_Dashboard.html` | — |
| `cobi_nav` | pages: `CPL_Dashboard.html` | tabs: `admin` |
| `coci_college_offerings` | `edgefn:cpl-chat` | — |
| `coci_college_programs` | tabs: `cpl-pathways`, `program-requirements` · modules: `kb/_commons_data_live.py` · scripts: `kb/_program_requirements_pilot.py` · `edgefn:cpl-chat` | — |
| `coci_program_courses` | tabs: `cpl-pathways` · modules: `kb/_commons_data_live.py` · scripts: `kb/_program_requirements_pilot.py` · `edgefn:cpl-chat` | — |
| `code` | scripts: `kb/_build_pathways_index.py` | — |
| `code4` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `cola_rate` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `collaborative_type` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `college` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_build_pathways_index.py`, `kb/_identities_rebuild.py`, `kb/_identity_daily_check.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `college_activity` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `college_contacts_harvest` | scripts: `kb/_college_contacts_harvest.py` | — |
| `college_discipline_detail` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `college_geo` | `edgefn:cpl-chat` | — |
| `college_id` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `college_last_activity` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `college_military_students` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `college_name` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `college_short_names` | tabs: `college-identity` · scripts: `kb/_apply_college_short_names.py` | tabs: `college-identity` |
| `colleges` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `colleges_offering` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `common_title` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `common_titles` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `commons_handover` | modules: `commons_handover.js` · scripts: `kb/_handover_pickup.py` | — |
| `confidence` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `confidence_issuer` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `confidence_override` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `confidence_title` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `config_overrides` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `consolidated_from` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `control_number` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `corroboration_members` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `cos_max` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `cos_min` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `count` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `count_note` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `counts` | scripts: `kb/_build_pathways_index.py` | — |
| `course` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `course_id` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `course_number` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `course_outcomes` | tabs: `coci-lookup`, `commons`, `cpl-pathways`, `program-requirements` · modules: `commons_canonical_lists.js`, `kb/_commons_data_live.py` · pages: `library/adopt/evidence/index.html` · scripts: `kb/_build_adopt_align.py`, `kb/_build_exhibit_slo_neighbors.py`, `kb/_mid_outcomes_compare.py` | — |
| `courses` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_build_pathways_index.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `cpl_adoption_interest` | pages: `CPL_Dashboard.html`, `library/cpl-opportunity/index.html` | pages: `CPL_Dashboard.html`, `library/cpl-opportunity/index.html` |
| `cpl_comms` | tabs: `letters` | — |
| `cpl_contract_deliverables` | tabs: `contracts` | — |
| `cpl_contract_documents` | tabs: `contracts` | tabs: `contracts` |
| `cpl_contract_reports` | tabs: `contracts` | tabs: `contracts` |
| `cpl_contracts` | tabs: `contracts` | — |
| `cpl_document_sections` | `edgefn:cpl-chat` | — |
| `cpl_documents` | `edgefn:cpl-chat` | — |
| `cpl_funding_config` | tabs: `college-briefing`, `cpl-pathways`, `csm-workspace`, `implementation-funding` · scripts: `kb/_funding_config_edit_apply.py` · `edgefn:cpl-chat` | tabs: `college-briefing`, `cpl-pathways`, `csm-workspace`, `implementation-funding` |
| `cpl_funding_nc_attestation` | tabs: `college-briefing`, `cpl-pathways`, `csm-workspace`, `implementation-funding` | tabs: `college-briefing`, `cpl-pathways`, `csm-workspace`, `implementation-funding` |
| `cpl_funding_nc_attestation_pub` | tabs: `college-briefing`, `cpl-pathways`, `csm-workspace`, `implementation-funding` · modules: `scripts/funding_sierra_note.js` | — |
| `cpl_funding_nc_transition` | tabs: `college-briefing`, `cpl-pathways`, `csm-workspace`, `implementation-funding` | tabs: `college-briefing`, `cpl-pathways`, `csm-workspace`, `implementation-funding` |
| `cpl_funding_nc_transition_pub` | tabs: `college-briefing`, `cpl-pathways`, `csm-workspace`, `implementation-funding` | tabs: `college-briefing`, `cpl-pathways`, `csm-workspace`, `implementation-funding` |
| `cpl_funding_notes` | tabs: `college-briefing`, `cpl-pathways`, `csm-workspace`, `implementation-funding` | tabs: `college-briefing`, `cpl-pathways`, `csm-workspace`, `implementation-funding` |
| `cpl_funding_participation` | tabs: `college-briefing`, `cpl-pathways`, `csm-workspace`, `implementation-funding` · modules: `scripts/funding_sierra_note.js` | tabs: `college-briefing`, `cpl-pathways`, `csm-workspace`, `implementation-funding` |
| `cpl_funding_reports` | tabs: `college-briefing`, `cpl-pathways`, `csm-workspace`, `implementation-funding` | tabs: `college-briefing`, `cpl-pathways`, `csm-workspace`, `implementation-funding` |
| `cpl_goal` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `cpl_library` | tabs: `letters`, `library` · scripts: `scripts/library_publish.py` | tabs: `library` |
| `cpl_library_checks` | tabs: `library` | — |
| `cpl_library_division_settings` | tabs: `library` | — |
| `cpl_library_drafts` | tabs: `library` | tabs: `library` |
| `cpl_library_pictures` | tabs: `library` | tabs: `library` |
| `cpl_memory` | tabs: `memory` · scripts: `kb/_memory_audit.py` | tabs: `memory` |
| `cpl_memory_log` | none found | tabs: `memory` |
| `cpl_news` | tabs: `cpl-news` · `edgefn:cpl-news-harvest` | tabs: `cpl-news` · `edgefn:cpl-news-harvest` |
| `cpl_news_requests` | `edgefn:cpl-news-harvest` | tabs: `cpl-news` · `edgefn:cpl-news-harvest` |
| `cpl_reflections` | pages: `CPL_Dashboard.html` · scripts: `reflections/build_reflections_digest.py`, `reflections/build_reflections_summary.py` | pages: `CPL_Dashboard.html` |
| `cpl_status_plan` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `cpl_stories` | tabs: `cpl-stories` · scripts: `scripts/stories_sync.py` | — |
| `cpl_story_audiences` | tabs: `cpl-stories` | tabs: `cpl-stories` |
| `cpl_type_breakdown` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `cpl_type_description` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `cr_reference_decisions` | scripts: `kb/_sync_map_custom_reports.py` | modules: `commons_canonical_lists.js` |
| `credential_priority_requests` | tabs: `exhibits` · modules: `a11y.config.js` | — |
| `credential_submissions` | tabs: `exhibits` | — |
| `credit` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `credit_mixed` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `credit_recommendations` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `credit_recs` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `credit_status` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `credit_status_mixed` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `cross_college` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `cross_listed_disciplines` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `csm_log` | none found | tabs: `college-briefing`, `cpl-pathways`, `csm-workspace`, `implementation-funding` |
| `csm_templates` | tabs: `college-briefing`, `cpl-pathways`, `csm-workspace`, `implementation-funding` | — |
| `cumulative_students` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `curations` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `current` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `current_as_of` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `current_fy` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `current_history` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `current_kpi_breakdown` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `current_kpi_key` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `current_latest` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `current_live_display` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `current_manual_explicit` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `current_source` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `current_years` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `d30` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `datasets_found` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `date` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `decision` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `default_credit_detail` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `default_credit_status` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `default_credit_units` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `default_spec_` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `depth` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `desc` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `description` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `description_flag` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `description_note` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `description_source` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `descriptor` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `descriptors` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `disc` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `discipline` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `discipline_confidence` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `discipline_ge_areas` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `discipline_other_rows` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `discipline_provisional` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `discipline_source` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `disciplines` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `disposition` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `distinct_credit_recs` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `earned_by_colleges` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `eligible` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `eligible_credits` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `eligible_units` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `end` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `end_date` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `entity_kind` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_identity_daily_check.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `evidence` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `exact` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `exam` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `exams` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `exhibit_id` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `exhibit_students` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `exhibit_title` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `exhibits` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `expenditures` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `expense_2025` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `expense_areas` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `expense_categories` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `extra` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `extra_rows_html` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `extra_xlsx` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `factors` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `factsheet_overrides` | pages: `fact-sheet/index.html` | pages: `fact-sheet/index.html` |
| `fallback` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `family` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `fams` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `feed_date` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `findings` | scripts: `kb/_identity_daily_check.py` | — |
| `first_light_apply_requests` | tabs: `first-light` · workflows: `first-light-apply.yml` | tabs: `first-light` |
| `first_light_marks` | tabs: `first-light` · workflows: `first-light-apply.yml` | tabs: `first-light` |
| `first_seen` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `flags` | scripts: `kb/_build_pathways_index.py` | — |
| `fmt` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `fold` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `footnote` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `fte` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `fte_2025_26` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `fte_2026_27` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `fte_2027_28` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `fte_2028_29` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `fte_2029_30` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `fte_by_year` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `funding_access` | `edgefn:funding-door` | `edgefn:funding-door` |
| `funding_access_requests` | none found | `edgefn:funding-door` |
| `funding_sources` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `ge_area_exam_recs` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `ge_credit` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `generated_at` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `goal` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `goal_2526` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `goal_2627` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `goal_2728` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `goal_2829` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `goal_2930` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `goal_pct` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `goal_total` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `goals` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `governance_owners` | tabs: `governance`, `map-queue` | tabs: `governance` |
| `gr_areas` | tabs: `gr-priorities` | tabs: `gr-priorities` |
| `gr_artifacts` | tabs: `gr-priorities` | tabs: `gr-priorities` |
| `gr_memo_sections` | tabs: `gr-priorities` | tabs: `gr-priorities` |
| `gr_memos` | tabs: `gr-priorities` | tabs: `gr-priorities` |
| `gr_revisions` | tabs: `gr-priorities` | tabs: `gr-priorities` |
| `grand_total` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `groups` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `has_ladder` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `head2` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `holds` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `home` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `honors_of` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `ic_exhibits` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `ic_tx` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `id_system` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `identities` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `identity_as_of` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `identity_system` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `in_progress` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `in_review` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `in_review_credits` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `inactive` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `indirect_rate` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `institutions` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `is_percentage` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `is_primary` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `issuing_agency` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `item_raci` | tabs: `raci` · pages: `CPL_Dashboard.html` | tabs: `raci` |
| `item_raci_names` | tabs: `raci` · modules: `master_report.js` · pages: `CPL_Dashboard.html` | — |
| `item_updates` | tabs: `annual-report`, `raci` · modules: `master_report.js` · pages: `CPL_Dashboard.html` · scripts: `excel_to_dashboard.py`, `kb/_load_projects.py` | tabs: `raci` · pages: `CPL_Dashboard.html` |
| `joins` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `jst` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `jsts_uploaded` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `kb_curation` | tabs: `coci-lookup`, `exhibits`, `map-export`, `vision-2030` · modules: `a11y.config.js`, `commons_canonical_lists.js`, `commons_front.js`, `commons_jobs.js`, `prototype/ccr_universe.js` · pages: `prototype/skyview.html` · scripts: `kb/_apply_canonical_subj4.py`, `kb/_apply_credential_review.py`, `kb/_apply_curation.py`, `kb/_apply_left_map.py`, `kb/_apply_unclassified_triage.py`, `kb/_build_exhibits_review.py`, `kb/_cer_decision_apply.py`, `kb/_cer_procedures.py`, `kb/_cred_rename_apply_supabase.py`, `kb/_cred_rename_undo.py`, `kb/_csr_confirm_authority.py`, `kb/_docket_rulings.py`, `kb/_eacr_flag_migrate.py`, `kb/_esl_sheet_apply.py`, `kb/_exhibit_cip_fill.py`, `kb/_exhibit_subject_fill.py`, `kb/_family_tag_apply.py`, `kb/_overmerge_apply_supabase.py`, `kb/_preseed_unclassified.py`, `kb/_rekey_kb_curation_supabase.py`, `kb/_subj4_apply_supabase.py`, `kb/_sync_subject_decisions.py` | tabs: `coci-lookup`, `exhibits`, `vision-2030` · modules: `commons_save.js`, `kb/_family_tag_apply.py`, `prototype/ccr_universe.js` · pages: `prototype/skyview.html` · scripts: `kb/_cred_fold_resolution_write.py`, `kb/_cred_rename_apply_supabase.py`, `kb/_cred_rename_undo.py`, `kb/_eacr_flag_migrate.py`, `kb/_overmerge_apply_supabase.py`, `kb/_preseed_unclassified.py`, `kb/_rekey_kb_curation_supabase.py`, `kb/_subj4_apply_supabase.py` |
| `kin` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `kind` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `kpi_goal_2526` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `kpi_goal_2627` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `kpi_goal_2728` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `kpi_goal_2829` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `kpi_goal_2930` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `kpi_metric` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `kpi_order` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `kpi_parameters` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `kpi_stretch_2526` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `kpi_stretch_2627` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `kpi_stretch_2728` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `kpi_stretch_2829` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `kpi_stretch_2930` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `kpi_trends` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `kpi_unit` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `kpis` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `label` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `last_modified` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `latest_update` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `lead` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `leading` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `left_map` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `license_creds` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `license_tx` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `liftoff_state` | pages: `CPL_Dashboard.html` | pages: `CPL_Dashboard.html` |
| `live` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `load_date` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `local` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `local_courses` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `locked` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `map` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `map_ace_exhibit_titles` | tabs: `college-briefing`, `cpl-pathways`, `csm-workspace`, `implementation-funding` · scripts: `kb/_program_requirements_dated_reads.py` | — |
| `map_cleanup_worklist` | tabs: `map-data-quality` | — |
| `map_college_contacts` | tabs: `college-briefing`, `college-identity`, `cpl-pathways`, `csm-workspace`, `implementation-funding`, `letters`, `map-queue`, `map-users` · modules: `cpl_funding_nudge.js` · scripts: `kb/_publish_college_briefing.py` · `edgefn:cpl-chat` | — |
| `map_college_contacts_pub` | tabs: `college-briefing`, `cpl-pathways`, `csm-workspace`, `implementation-funding` · modules: `scripts/funding_sierra_note.js` · pages: `library/adopt/evidence/index.html` · scripts: `kb/_publish_college_briefing.py` | — |
| `map_college_cr_unit` | tabs: `college-briefing`, `cpl-pathways`, `csm-workspace`, `implementation-funding` · scripts: `chatbox/smoke_test.sh`, `kb/_program_requirements_dated_reads.py`, `kb/_publish_college_briefing.py` | — |
| `map_college_cr_waiting_pub` | tabs: `college-briefing`, `cpl-pathways` | scripts: `kb/_publish_college_briefing.py` |
| `map_college_credit_bucket` | `edgefn:cpl-chat` | — |
| `map_college_credit_statewide` | `edgefn:cpl-chat` | — |
| `map_college_credit_summary` | tabs: `college-briefing`, `cpl-pathways` · scripts: `chatbox/smoke_test.sh`, `kb/_publish_college_briefing.py` · `edgefn:cpl-chat` | — |
| `map_college_credit_summary_pub` | tabs: `college-briefing`, `cpl-pathways` · scripts: `kb/_publish_college_briefing.py` | — |
| `map_college_exhibit_credit` | `edgefn:cpl-chat` | — |
| `map_college_goal2` | tabs: `college-briefing`, `cpl-pathways` · scripts: `chatbox/smoke_test.sh`, `kb/_publish_college_briefing.py` · `edgefn:cpl-chat` | — |
| `map_college_goal2_pub` | tabs: `college-briefing`, `cpl-pathways` · scripts: `kb/_publish_college_briefing.py` | — |
| `map_college_nudges` | tabs: `governance`, `map-queue`, `map-users` | tabs: `map-queue`, `map-users` |
| `map_college_users` | tabs: `map-queue`, `map-users` · modules: `cpl_funding_nudge.js` | — |
| `map_colleges` | tabs: `college-briefing`, `college-identity`, `cpl-pathways`, `csm-workspace`, `implementation-funding`, `letters`, `library`, `map-queue`, `map-users`, `program-requirements` · scripts: `chatbox/smoke_test.sh`, `kb/_identity_daily_check.py`, `kb/_program_requirements_dated_reads.py` · `edgefn:cpl-chat` | — |
| `map_contact_gaps` | tabs: `governance`, `map-queue`, `map-users` | — |
| `map_contact_proposals` | tabs: `map-queue`, `map-users` | tabs: `map-queue`, `map-users` |
| `map_credential_student_rollup` | tabs: `college-briefing`, `cpl-pathways` | — |
| `map_cx_exhibit_guidance` | tabs: `map-data-quality` | — |
| `map_dash_student_totals_daily` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `map_dashboard_feed_daily` | none found | scripts: `fetch_dashboard_feed.py` |
| `map_data_loads` | tabs: `map-queue` · scripts: `kb/_sync_map_custom_reports.py` · `edgefn:cpl-chat` | — |
| `map_data_quality` | tabs: `map-data-quality` | tabs: `map-data-quality` |
| `map_exhibits` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `map_student_credit` | scripts: `chatbox/smoke_test.sh`, `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `map_student_key_sketch` | scripts: `kb/_sync_map_custom_reports.py` | — |
| `match` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `member_count` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `members` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `memberships` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `merge_into` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `merge_note` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `metric` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `milestones` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `military` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `min_units` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `mirrors` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `name` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_identity_daily_check.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `names` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `nc_artifacts` | tabs: `nc-learning-partners` | — |
| `nc_cip_category_decisions` | tabs: `cip-crosswalk` · modules: `a11y.config.js` | tabs: `cip-crosswalk` |
| `nc_hs_exhibits` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `nc_hs_tx` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `nc_integration_backlog` | tabs: `nc-learning-partners` | — |
| `nc_partner_notes` | tabs: `nc-learning-partners` | — |
| `no_college_recs` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `no_default_credit` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `nof` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `noncredit_category_mixed` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `not_mapped_no_top` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `not_mapped_unlisted_top` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `note` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `notes` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `num` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `number` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `official_targets` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `origin` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `originating_colleges` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `our_award` | scripts: `kb/_build_pathways_index.py` | — |
| `our_title` | scripts: `kb/_build_pathways_index.py` | — |
| `outcome_statements` | modules: `commons_canonical_lists.js` | — |
| `over` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `override` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `overrides` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `parent_id` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `patterns` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `pct` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `percent_complete` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `personnel` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_load_budget.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `personnel_totals` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `platform_maint` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `potential` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `prefix` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `program_record_college_items` | tabs: `college-briefing`, `cpl-pathways`, `map-queue` | — |
| `program_record_verdicts` | tabs: `program-requirements` | — |
| `program_requirement_records` | tabs: `college-briefing`, `cpl-pathways`, `program-requirements` · modules: `kb/_commons_data_live.py` · scripts: `chatbox/smoke_test.sh`, `kb/_sync_program_checked.py`, `scripts/catalog_framing.py` · `edgefn:cpl-chat` | — |
| `program_source_addenda` | tabs: `program-requirements` | — |
| `program_source_registry` | tabs: `college-briefing`, `cpl-pathways`, `program-requirements` · modules: `commons_canonical_lists.js`, `kb/_commons_data_live.py` · scripts: `kb/_build_pathways_index.py`, `kb/_course_outline_census.py`, `kb/_program_requirements_pilot.py`, `kb/_program_source_census.py`, `scripts/catalog_framing.py` | — |
| `programs` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_build_pathways_index.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `programs_with_cpl` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `programs_with_cpl_without_flagged` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `project_config` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `project_id` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `project_lifecycle` | tabs: `raci`, `workplan-goals` · pages: `CPL_Dashboard.html` · scripts: `excel_to_dashboard.py`, `kb/_load_projects.py` | pages: `CPL_Dashboard.html` |
| `projects` | tabs: `workplan-goals` · pages: `CPL_Dashboard.html` · scripts: `excel_to_dashboard.py`, `kb/_load_projects.py`, `kb/_seed_projects.py`, `kb/_validate_projects.py` | tabs: `workplan-goals` · pages: `CPL_Dashboard.html` |
| `promotions` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `quality_flag` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `queue_todo_done` | tabs: `coci-lookup`, `commons`, `cpl-pathways`, `program-requirements` | — |
| `raw` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `raw_title` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `reason` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `rec_adoptions` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `reviewed_at` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `reviewed_by` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `rfold` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `row_type` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `rows` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `rules` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `sandbox` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `savings` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `scraped_at` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `section` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `sector` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `served_suppressed` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `sfold` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `shared_terms` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `sierra_feedback` | tabs: `governance`, `map-queue`, `sierra-training` · scripts: `chatbox/smoke_test.sh` | — |
| `sierra_guidance` | tabs: `sierra-training` · `edgefn:cpl-chat` | tabs: `sierra-training` |
| `sierra_rules` | tabs: `sierra-training` · `edgefn:cpl-chat` | tabs: `sierra-training` |
| `sierra_turn_review` | tabs: `sierra-training` | tabs: `sierra-training` |
| `singletons` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `slug` | scripts: `kb/_build_pathways_index.py` | — |
| `sort_order` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `source` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `source_code` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `source_college_count` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `source_file` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `sprint_components` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `sprint_tag` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `standalone` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `star` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `star_college_count` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `star_colleges` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `start` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `start_date` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `state` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `statewide` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `statewide_adoption` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `statewide_exhibits` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `status` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `stg_map_ace_exhibit_titles` | scripts: `kb/_sync_map_custom_reports.py` | — |
| `stg_map_college_cr_unit` | scripts: `kb/_sync_map_custom_reports.py` | — |
| `stg_map_student_credit` | scripts: `kb/_sync_map_custom_reports.py` | — |
| `stretch` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `stretch_2526` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `stretch_2627` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `stretch_2728` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `stretch_2829` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `stretch_2930` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `stretch_pct` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `stretch_total` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `student_key` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `students` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `students_served` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `sub` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `subj` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `subject` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `subject_spread` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `subjects` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `synonyms` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `synthesized_description` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `synthesized_title` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `sys` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `tags` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `target` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `team` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `team_access` | tabs: `sierra-training`, `team-phrases` | tabs: `team-phrases` |
| `team_members` | tabs: `raci` · scripts: `nudges/build_nudges.py` | tabs: `raci` |
| `text` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `tiers` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `title` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_build_pathways_index.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `title_cards` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `title_variants` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `titles` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `tmc_curator_notes` | tabs: `tmc-builder` | tabs: `tmc-builder` |
| `tmc_submissions` | tabs: `tmc-builder` | tabs: `tmc-builder` |
| `top` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `top_category_2digit` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `top_category_title` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `top_code` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `top_code_mixed` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `top_mixed` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `total` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `total_comp` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `total_credit_recs` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `total_exact` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `total_fte` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `total_xlsx` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `training_agency` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `training_sites` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `transcribed` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `transcribed_credits` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `transcribed_units` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `transcribed_units_apprentice` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `trend` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `twenty_year_impact` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `type` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `typical_units` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `umax` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `umin` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `unified_title` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `unified_title_override` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `unified_titles` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `unique_exhibits` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `unique_exhibits_raw_ids` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `units` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `units_apprentice` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `units_military` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `units_spread` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `unlisted_pairs` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `update` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `update_date` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `updated_at` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `v2030` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `validated_at` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `validated_by` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `value` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `variants` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `veteran_sprint` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `vets` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `vets_reported` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `vision_2030_action` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `wide` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `window_label` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `words` | scripts: `kb/_build_pathways_index.py` | — |
| `workforce` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `workplan_activity` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `workplan_activity_associations` | tabs: `workplan-goals` · pages: `CPL_Dashboard.html` · scripts: `excel_to_dashboard.py`, `kb/_load_workplan_goals.py`, `kb/_seed_workplan_goals.py`, `kb/_validate_workplan_goals.py` | tabs: `workplan-goals` · pages: `CPL_Dashboard.html` |
| `workplan_goals` | tabs: `workplan-goals` · pages: `CPL_Dashboard.html` · scripts: `excel_to_dashboard.py`, `kb/_load_workplan_goals.py`, `kb/_seed_workplan_goals.py`, `kb/_validate_workplan_goals.py` | tabs: `workplan-goals` |
| `workplan_notes` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `wp_notes` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `year` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `year_impact` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `year_labels` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `yr_2025_26_budget` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `yr_2025_26_expense` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `yr_2026_27` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `yr_2027_28` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `yr_2028_29` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |
| `yr_2029_30` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_aligned_exhibits.py`, `kb/_build_coci_lookup.py`, `kb/_build_cpl_by_discipline.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_identities_rebuild.py`, `kb/_test_activity_card_current.py`, `kb/_test_budget_cutover.py`, `kb/_test_light_theme.py`, `kb/_test_progress_bars.py`, `kb/_test_projects_parity.py`, `kb/_test_workplan_current_hybrid.py`, `kb/_validate_projects.py`, `kb/_verify_exhibit_cr_eligible.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py` | — |

## Supabase RPCs

| Dataset | Read by | Written by |
|---|---|---|
| `chat_quota_take` | `edgefn:cpl-chat` | — |
| `chatbox_exhibits_promote` | scripts: `chatbox/sync_chatbox_exhibits.py` | — |
| `cobi_rls_gates` | tabs: `admin` | — |
| `college_adoption_opportunities` | `edgefn:cpl-chat` | — |
| `college_contacts_harvest_apply` | scripts: `kb/_college_contacts_harvest.py` | — |
| `college_geo_replace` | scripts: `chatbox/sync_coci_offerings.py` | — |
| `college_program_courses` | scripts: `chatbox/smoke_test.sh` · `edgefn:cpl-chat` | — |
| `commons_handover_add` | modules: `commons_handover.js` | — |
| `commons_handover_mark` | scripts: `kb/_handover_pickup.py` | — |
| `commons_handover_summary` | modules: `commons_handover.js` | — |
| `course_outcomes_load` | scripts: `kb/_course_outcomes_load.py` | — |
| `cpl_funding_email_domains` | tabs: `college-briefing`, `cpl-pathways`, `csm-workspace`, `implementation-funding` | — |
| `cpl_funding_my_reports` | tabs: `college-briefing`, `cpl-pathways` | — |
| `cpl_funding_nc_attestation_review` | tabs: `college-briefing`, `cpl-pathways`, `csm-workspace`, `implementation-funding` | — |
| `cpl_funding_nc_transition_review` | tabs: `college-briefing`, `cpl-pathways`, `csm-workspace`, `implementation-funding` | — |
| `cpl_funding_optin_review` | tabs: `college-briefing`, `cpl-pathways`, `csm-workspace`, `implementation-funding` | — |
| `cpl_funding_requester_context` | tabs: `college-briefing`, `cpl-pathways`, `csm-workspace`, `implementation-funding` | — |
| `cpl_funding_sender_titles` | tabs: `college-briefing`, `cpl-pathways`, `csm-workspace`, `implementation-funding` | — |
| `cpl_library_public` | tabs: `admin` · pages: `library/index.html` · `edgefn:cpl-chat` | — |
| `cpl_library_replace_version` | tabs: `library` | — |
| `cpl_library_restore_version` | tabs: `library` | — |
| `cpl_library_set_public` | tabs: `admin`, `library` | — |
| `credential_alignment_for_college` | `edgefn:cpl-chat` | — |
| `credential_priority_counts` | pages: `library/adopt/index.html` | — |
| `credential_priority_request` | pages: `library/adopt/index.html` | — |
| `credential_recs_for_titles` | `edgefn:cpl-chat` | — |
| `credential_submission_add` | pages: `library/adopt/index.html` | — |
| `credential_submission_decide` | tabs: `exhibits` | — |
| `credential_submissions_verified` | pages: `library/adopt/index.html` | — |
| `database_check` | scripts: `scripts/database_check.py` | — |
| `funding_access_decide` | tabs: `csm-workspace` | — |
| `funding_access_pending` | tabs: `csm-workspace` | — |
| `funding_access_request` | pages: `CPL_Dashboard.html`, `prototype/ccr_atlas_v1.html`, `prototype/skyview.html` | — |
| `funding_access_status` | pages: `CPL_Dashboard.html`, `prototype/ccr_atlas_v1.html`, `prototype/skyview.html` | — |
| `funding_approvers_list` | tabs: `admin` | — |
| `funding_approvers_set` | tabs: `admin` | — |
| `is_allowed_reviewer` | tabs: `college-briefing`, `cpl-pathways`, `csm-workspace`, `first-light`, `implementation-funding` · `edgefn:cpl-chat`, `edgefn:handover-try-link` | — |
| `is_funding_approver` | tabs: `csm-workspace` | — |
| `is_funding_reviewer` | tabs: `college-briefing`, `cpl-pathways`, `csm-workspace`, `implementation-funding` | — |
| `map_ace_catalog_cr_load` | scripts: `kb/_sync_map_custom_reports.py` | — |
| `map_clear_custom_report_staging` | scripts: `kb/_sync_map_custom_reports.py` | — |
| `map_clear_student_aggregated_staging` | scripts: `kb/_sync_map_dash_reports.py` | — |
| `map_contacts_replace` | scripts: `map/sync_map_users.py` | — |
| `map_coordinator_summary` | tabs: `college-briefing`, `cpl-pathways`, `csm-workspace`, `implementation-funding`, `map-queue`, `map-users` · modules: `scripts/funding_sierra_note.js` | — |
| `map_cpl_coordinator_compare` | tabs: `map-queue`, `map-users` | — |
| `map_landing_contacts_replace` | scripts: `map/sync_landing_contacts.py` | — |
| `map_landing_contacts_roster` | tabs: `csm-workspace`, `map-queue`, `map-users` | — |
| `map_promote_custom_reports` | scripts: `kb/_sync_map_custom_reports.py` | — |
| `map_promote_student_aggregated_values` | scripts: `kb/_sync_map_dash_reports.py` | — |
| `map_users_replace` | scripts: `map/sync_map_users.py` | — |
| `map_users_summary` | tabs: `map-queue`, `map-users` | — |
| `match_document_sections` | `edgefn:cpl-chat` | — |
| `nc_artifact_revise` | tabs: `nc-learning-partners` | — |
| `nc_partner_note_revise` | tabs: `nc-learning-partners` | — |
| `program_requirement_records_college_load` | scripts: `kb/_program_requirements_college.py` | — |
| `program_requirement_records_college_reread` | scripts: `kb/_program_requirements_college.py` | — |
| `program_source_addenda_apply` | scripts: `kb/_program_source_census.py` | — |
| `program_source_census_apply` | scripts: `kb/_program_source_census.py` | — |
| `program_typical_courses` | scripts: `chatbox/smoke_test.sh` · `edgefn:cpl-chat` | — |
| `save_map_credential_students_daily` | scripts: `kb/_sync_map_custom_reports.py` | — |
| `search_college_credentials` | `edgefn:cpl-chat` | — |
| `search_college_offerings` | scripts: `chatbox/smoke_test.sh` · `edgefn:cpl-chat` | — |
| `search_college_programs` | scripts: `chatbox/smoke_test.sh` · `edgefn:cpl-chat` | — |
| `search_credential_volume` | `edgefn:cpl-chat` | — |
| `search_credentials_any` | `edgefn:cpl-chat` | — |
| `search_exhibits_by_topic` | `edgefn:cpl-chat` | — |
| `search_exhibits_by_topic_v2` | `edgefn:cpl-chat` | — |
| `search_statewide_recommendations` | `edgefn:cpl-chat` | — |
| `sierra_feedback_set_status` | tabs: `sierra-training` | — |
| `sierra_feedback_upsert` | tabs: `college-briefing` · pages: `sierra/index.html` · scripts: `chatbox/smoke_test.sh` | — |
| `team_pass_ok` | tabs: `cpl-pathways` · `edgefn:cpl-chat` | — |
| `team_pass_verify` | tabs: `gr-priorities`, `raci` · pages: `CPL_Dashboard.html`, `kb-portal/index.html`, `prototype/ccr_atlas_v1.html`, `prototype/skyview.html` | — |
| `tmc_review_submission` | tabs: `tmc-builder` | — |
| `workplan_move_sub_activity` | tabs: `workplan-goals` | — |

## Edge functions

| Dataset | Read by | Written by |
|---|---|---|
| `FN` | none found | produced by: `cpl-chat-deploy.yml` |
| `alt-text-draft` | tabs: `library` | produced by: `chatbox/supabase/functions/alt-text-draft/index.ts` |
| `cer-classify` | none found | produced by: `chatbox/supabase/functions/cer-classify/index.ts` |
| `cpl-chat` | tabs: `college-briefing`, `gr-priorities`, `memory`, `sierra-training` · modules: `prototype/ccr_universe.js`, `prototype/check_skyview_sweep.js` · pages: `prototype/skyview.html`, `sierra/index.html` | produced by: `chatbox/supabase/functions/cpl-chat/index.ts` |
| `cpl-chat-preview` | none found | produced by: `cpl-chat-preview-ab.yml` |
| `cpl-news-harvest` | none found | produced by: `chatbox/supabase/functions/cpl-news-harvest/index.ts` |
| `funding-door` | pages: `CPL_Dashboard.html`, `prototype/ccr_atlas_v1.html`, `prototype/skyview.html` | produced by: `chatbox/supabase/functions/funding-door/index.ts` |
| `generate-letter` | pages: `budget-support/web/curator.html`, `budget-support/web/new-letter.html` | — |
| `handover-try-link` | modules: `commons_handover.js` | produced by: `chatbox/supabase/functions/handover-try-link/index.ts` |
| `letter-curator` | pages: `budget-support/web/curator.html`, `budget-support/web/new-letter.html` | — |
| `library-publish-now` | tabs: `library` | produced by: `chatbox/supabase/functions/library-publish-now/index.ts` |
| `library-revise-draft` | tabs: `library` | produced by: `chatbox/supabase/functions/library-revise-draft/index.ts` |
| `program-requirements-extract` | none found | produced by: `chatbox/supabase/functions/program-requirements-extract/index.ts` |
| `slide-script-draft` | tabs: `library` | produced by: `chatbox/supabase/functions/slide-script-draft/index.ts` |
| `stories-sync-now` | tabs: `cpl-stories` | produced by: `chatbox/supabase/functions/stories-sync-now/index.ts` |
| `workplan-rebuild` | tabs: `workplan-goals` | produced by: `chatbox/supabase/functions/workplan-rebuild/index.ts` |

## Storage buckets

| Dataset | Read by | Written by |
|---|---|---|
| `ccr-desc` | pages: `prototype/skyview.html` | — |
| `commons-handover` | scripts: `kb/_handover_pickup.py` | — |
| `cpl-library` | scripts: `scripts/stories_sync.py`, `scripts/story_logos_file.py` | — |
| `cpl-receipts` | scripts: `kb/_receipt_store.py` | — |
| `factsheet-images` | pages: `fact-sheet/index.html` | pages: `fact-sheet/index.html` |

## Generated JS data artifacts

| File | Global | Producer | Consumed by |
|---|---|---|---|
| `CPL_Data.js` | `CPL_DATA` | `excel_to_dashboard.py` | tabs: `annual-report`, `college-briefing`, `cpl-pathways`, `csm-workspace`, `implementation-funding`, `raci` · modules: `generate_reports.js`, `master_report.js` · pages: `CPL_Dashboard.html` · scripts: `excel_to_dashboard.py` |
| `assist_cb05_transfer_status.js` | `CPL_CB05_TRANSFER_STATUS` | `kb/assist/_build_cb05_transfer_status.py` | tabs: `cpl-pathways` · scripts: `kb/_build_deck_example.py`, `kb/assist/_build_cb05_transfer_status.py` |
| `assist_institutions.js` | `CPL_ASSIST_INSTITUTIONS` | not stated in header | tabs: `cpl-pathways` |
| `cip_crosswalk_data.js` | `CIP_CROSSWALK` | `kb/_build_cip_crosswalk.py` | tabs: `cip-crosswalk` · modules: `kb/build_cip_status_counts.js` · pages: `CPL_Dashboard.html` · scripts: `excel_to_dashboard.py`, `kb/_build_cip_crosswalk.py`, `kb/_build_noncredit_cip_categories.py`, `kb/_classify_noncredit_programs.py`, `kb/_content_remint.py`, `kb/_emit_regional_opps_data.py` |
| `cobi_admin_surface.js` | `COBI_ADMIN_SURFACE` | `kb/_build_cobi_admin_surface.py` | tabs: `admin` · modules: `a11y.config.js` · pages: `CPL_Dashboard.html` |
| `coci_lookup_data.js` | `CPL_COCI_LOOKUP` | `kb/_build_coci_lookup.py` | tabs: `coci-lookup`, `college-briefing`, `cpl-pathways` · pages: `CPL_Dashboard.html` · scripts: `kb/_acct_repoint_dryrun.py`, `kb/_apply_cid_claim_holds.py`, `kb/_assign_from_panel_dryrun.py`, `kb/_audit_group_followers.py`, `kb/_build_cid_pattern_folds.py`, `kb/_build_coci_lookup.py`, `kb/_build_local_subject_recommendations.py`, `kb/_build_local_subject_titles.py`, `kb/_build_not_applicable.py`, `kb/_build_oc_medical_assistant_crosswalk.py`, `kb/_build_openclassrooms_crosswalk.py`, `kb/_build_retired_cards.py`, `kb/_build_subject_courses.py`, `kb/_closest_mid.py`, `kb/_content_remint_apply.py`, `kb/_course_subject_moves.py`, `kb/_csr_trail.py`, `kb/_file_credit_catalogs.py`, `kb/_file_noncredit_catalogs.py`, `kb/_mapped_remint.py`, `kb/_mid_mapped_readiness.py`, `kb/_misfile_split_apply.py`, `kb/_pile_mint_dryrun.py`, `kb/_prefix_alias_census.py`, `kb/_stray_code_remint.py`, `kb/_two_course_moves.py` |
| `coci_lookup_desc_A.js` | `CPL_COCI_DESC` | not stated in header | none found |
| `coci_lookup_desc_B.js` | `CPL_COCI_DESC` | not stated in header | none found |
| `coci_lookup_desc_C.js` | `CPL_COCI_DESC` | not stated in header | none found |
| `coci_lookup_desc_D.js` | `CPL_COCI_DESC` | not stated in header | none found |
| `coci_lookup_desc_E.js` | `CPL_COCI_DESC` | not stated in header | none found |
| `coci_lookup_desc_F.js` | `CPL_COCI_DESC` | not stated in header | none found |
| `coci_lookup_desc_G.js` | `CPL_COCI_DESC` | not stated in header | none found |
| `coci_lookup_desc_H.js` | `CPL_COCI_DESC` | not stated in header | none found |
| `coci_lookup_desc_I.js` | `CPL_COCI_DESC` | not stated in header | none found |
| `coci_lookup_desc_J.js` | `CPL_COCI_DESC` | not stated in header | none found |
| `coci_lookup_desc_K.js` | `CPL_COCI_DESC` | not stated in header | none found |
| `coci_lookup_desc_L.js` | `CPL_COCI_DESC` | not stated in header | none found |
| `coci_lookup_desc_M.js` | `CPL_COCI_DESC` | not stated in header | none found |
| `coci_lookup_desc_N.js` | `CPL_COCI_DESC` | not stated in header | none found |
| `coci_lookup_desc_O.js` | `CPL_COCI_DESC` | not stated in header | none found |
| `coci_lookup_desc_P.js` | `CPL_COCI_DESC` | not stated in header | none found |
| `coci_lookup_desc_Q.js` | `CPL_COCI_DESC` | not stated in header | none found |
| `coci_lookup_desc_R.js` | `CPL_COCI_DESC` | not stated in header | none found |
| `coci_lookup_desc_S.js` | `CPL_COCI_DESC` | not stated in header | none found |
| `coci_lookup_desc_T.js` | `CPL_COCI_DESC` | not stated in header | none found |
| `coci_lookup_desc_U.js` | `CPL_COCI_DESC` | not stated in header | none found |
| `coci_lookup_desc_V.js` | `CPL_COCI_DESC` | not stated in header | none found |
| `coci_lookup_desc_W.js` | `CPL_COCI_DESC` | not stated in header | none found |
| `coci_lookup_desc_Y.js` | `CPL_COCI_DESC` | not stated in header | none found |
| `coci_lookup_desc_Z.js` | `CPL_COCI_DESC` | not stated in header | tabs: `coci-lookup`, `cpl-pathways` |
| `coci_programs_data.js` | `CPL_COCI_PROGRAMS` | `kb/_build_coci_programs.py` | tabs: `cip-crosswalk`, `coci-lookup`, `college-briefing`, `cpl-pathways`, `program-requirements` · modules: `a11y.config.js`, `kb/_college_apprenticeship_cpl_roster.js` · scripts: `kb/_build_coci_programs.py`, `kb/_build_college_offering_crosswalk.py`, `kb/_build_commons_status.py`, `kb/_build_domain_cpl_crosswalk.py`, `kb/_build_oc_medical_assistant_crosswalk.py`, `kb/_build_openclassrooms_crosswalk.py`, `kb/_build_regional_cpl_opportunity.py` |
| `college_identity_data.js` | `CPL_COLLEGE_IDENTITY` | `kb/_build_college_identity_crosswalk.py` | tabs: `college-identity` · pages: `CPL_Dashboard.html` · scripts: `kb/_build_college_identity_crosswalk.py`, `kb/_identity_daily_check.py` |
| `college_lookup.js` | `CCC_COLLEGE_LOOKUP` | not stated in header | tabs: `vision-2030` · pages: `CPL_Dashboard.html` · scripts: `excel_to_dashboard.py`, `kb/_apply_asccc_areas.py`, `kb/_build_adopt_page.py` |
| `cpl_baccalaureates_data.js` | `CPL_BACCALAUREATES` | `kb/_build_baccalaureate_pathways.py` | tabs: `cpl-pathways` · modules: `a11y.config.js` · pages: `CPL_Dashboard.html` · scripts: `kb/_build_baccalaureate_pathways.py`, `kb/_build_cpl_pathway_ccr.py`, `kb/_build_cpl_pathway_membership.py`, `kb/_build_cpl_pathways_candidates.py`, `kb/_build_program_ladders.py` |
| `cpl_coci_course_keys.js` | `CPL_COCI_COURSE_KEYS` | `kb/_build_coci_lookup.py` | tabs: `cpl-pathways` · scripts: `kb/_build_coci_lookup.py` |
| `cpl_funding_data.js` | `CPL_FUNDING` | not stated in header | tabs: `college-briefing`, `cpl-pathways`, `csm-workspace`, `implementation-funding` · modules: `kb/_build_funding_college_map.js`, `prototype/build_funding_model_explainer.js` · pages: `funding-model/index.html`, `funding-model/memo/index.html` · scripts: `excel_to_dashboard.py`, `funding/_build_funding_ess.py`, `funding/_build_funding_performance.py` |
| `cpl_funding_ess.js` | `CPL_FUNDING_ESS` | not stated in header | tabs: `college-briefing`, `cpl-pathways`, `csm-workspace`, `implementation-funding` · scripts: `funding/_build_funding_ess.py` |
| `cpl_funding_performance.js` | `CPL_FUNDING_PERF` | not stated in header | tabs: `college-briefing`, `cpl-pathways`, `csm-workspace`, `implementation-funding` · modules: `a11y.config.js`, `scripts/funding_sierra_note.js` · scripts: `funding/_build_funding_performance.py` |
| `cpl_pathways_ccr_data.js` | `CPL_PATHWAY_CCR` | `kb/_build_cpl_pathway_ccr.py` | tabs: `cpl-pathways` · pages: `CPL_Dashboard.html` · scripts: `kb/_build_cpl_pathway_ccr.py`, `kb/_mapped_remint.py`, `kb/_subjects_list_recode.py` |
| `cpl_pathways_data.js` | `CPL_PATHWAYS` | not stated in header | tabs: `cpl-pathways` · pages: `CPL_Dashboard.html` · scripts: `kb/_build_cpl_pathways_candidates.py`, `kb/_build_deck_example.py` |
| `cpl_pathways_membership_data.js` | `CPL_PATHWAY_MEMBERSHIP` | `kb/_build_cpl_pathway_membership.py` | tabs: `cpl-pathways` · pages: `CPL_Dashboard.html` · scripts: `kb/_build_cpl_pathway_membership.py`, `kb/_mapped_remint.py`, `kb/_subjects_list_recode.py` |
| `cpl_pathways_partner_facts.js` | `CPL_PARTNER_PATHS` | not stated in header | tabs: `cpl-pathways` |
| `cpl_pathways_roep_data.js` | `CPL_PATHWAYS_ROEP` | `kb/_build_roep_display.py` | tabs: `cpl-pathways` · modules: `a11y.config.js` · scripts: `kb/_build_deck_example.py`, `kb/_build_program_ladders.py`, `kb/_build_roep_display.py`, `kb/_program_requirements_display_apply.py` |
| `credential_reference_data.js` | `CPL_CREDENTIAL_REFERENCE` | `excel_to_dashboard.py:export_credential_reference()` | tabs: `cpl-pathways`, `map-export`, `nc-learning-partners` · modules: `a11y.config.js`, `commons_jobs.js`, `kb/_carp_apprentice_plan_s109.js`, `kb/_college_apprenticeship_cpl_roster.js` · pages: `CPL_Dashboard.html`, `fact-sheet/index.html`, `library/cpl-opportunity/index.html` · scripts: `excel_to_dashboard.py`, `funding/_build_funding_ess.py`, `kb/_acct_repoint_dryrun.py`, `kb/_build_adopt_page.py`, `kb/_build_baccalaureate_pathways.py`, `kb/_build_ccr_cpl.py`, `kb/_build_ccr_cpl_universe.py`, `kb/_build_commons_status.py`, `kb/_build_exhibit_cert_links.py`, `kb/_build_exhibits_ai_sort.py`, `kb/_build_exhibits_related.py`, `kb/_build_inactive_cards.py`, `kb/_build_it_ai_credential_catalog.py`, `kb/_build_occupation_cpl_crosswalk.py`, `kb/_build_partner_crosswalk.py`, `kb/_build_peer_articulations.py`, `kb/_build_roep_display.py`, `kb/_exhibit_cip_fill.py`, `kb/_exhibit_common_subjects_load.py`, `kb/_exhibit_reanalysis_checks.py`, `kb/_exhibit_subject_fill.py`, `kb/_mapped_remint.py`, `kb/_preseed_null_issuers.py`, `kb/_reclustering_s648_dryrun.py`, `kb/_seed_college_short_names.py`, `kb/_subjects_list_recode.py`, `kb/_sync_credential_catalog.py`, `kb/_trail_crew.py`, `kb/_trail_crew_assemble.py`, `kb/_verify_issuer_preseed.py`, `pathways_with_cpl.py` |
| `fact-sheet/cpl_stories.js` | `CPL_STORIES` | `tools/source_cpl_stories.mjs` | tabs: `college-briefing`, `cpl-pathways`, `cpl-stories`, `csm-workspace`, `first-light`, `implementation-funding` · pages: `fact-sheet/index.html` · scripts: `tools/source_cpl_stories.mjs` |
| `fact-sheet/statewide_recs.js` | `CPL_STATEWIDE_RECS` | `fact-sheet/_build_statewide_recs.py` | tabs: `cpl-pathways` · pages: `fact-sheet/index.html` · scripts: `fact-sheet/_build_statewide_recs.py`, `kb/_build_adopt_page.py`, `kb/_build_domain_cpl_crosswalk.py`, `kb/_build_exhibits_review.py`, `kb/_build_occupation_cpl_crosswalk.py` |
| `funding/nc_outcome_feasibility/2026-10-22/nc_shares_dump.js` | `CPL_FUNDING_NO_REMOTE` | not stated in header | none found |
| `library/piece_header.js` | `CPL_PIECE_HEADER` | not stated in header | tabs: `cpl-pathways`, `library`, `sierra-training` |
| `regional_cpl_opportunity_bay.js` | `CPL_REGIONAL_OPPS_BAY` | `kb/_emit_regional_opps_data.py` | none found |
| `regional_cpl_opportunity_cvml.js` | `CPL_REGIONAL_OPPS_CVML` | `kb/_emit_regional_opps_data.py` | none found |
| `regional_cpl_opportunity_fn.js` | `CPL_REGIONAL_OPPS_FN` | `kb/_emit_regional_opps_data.py` | none found |
| `regional_cpl_opportunity_gs.js` | `CPL_REGIONAL_OPPS_GS` | `kb/_emit_regional_opps_data.py` | none found |
| `regional_cpl_opportunity_ied.js` | `CPL_REGIONAL_OPPS_IED` | `kb/_emit_regional_opps_data.py` | none found |
| `regional_cpl_opportunity_la.js` | `CPL_REGIONAL_OPPS_LA` | `kb/_emit_regional_opps_data.py` | none found |
| `regional_cpl_opportunity_oc.js` | `CPL_REGIONAL_OPPS_OC` | `kb/_emit_regional_opps_data.py` | none found |
| `regional_cpl_opportunity_scc.js` | `CPL_REGIONAL_OPPS_SCC` | `kb/_emit_regional_opps_data.py` | none found |
| `regional_cpl_opportunity_sdi.js` | `CPL_REGIONAL_OPPS_SDI` | `kb/_emit_regional_opps_data.py` | none found |
| `scripts/funding_effective.js` | `CPL_FUNDING_NO_REMOTE` | not stated in header | none found |
| `scripts/funding_video_figures.js` | `CPL_FUNDING_NO_REMOTE` | not stated in header | tabs: `college-briefing`, `cpl-pathways`, `csm-workspace`, `implementation-funding` · modules: `scripts/funding_map_row_landing.js`, `scripts/funding_sierra_note.js` |
| `sierra_rule_defaults.js` | `SIERRA_RULE_DEFAULTS` | `kb/_build_sierra_rule_defaults.py` | tabs: `sierra-training` · pages: `CPL_Dashboard.html` · scripts: `kb/_build_sierra_rule_defaults.py` |
| `statewide_data.js` | `CPL_STATEWIDE` | not stated in header | tabs: `college-briefing`, `cpl-pathways`, `vision-2030` · scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `fact-sheet/_build_statewide_recs.py`, `kb/_build_ccr_cpl.py`, `kb/_build_college_offering_crosswalk.py`, `kb/_build_credential_recs.py`, `kb/_build_domain_cpl_crosswalk.py`, `kb/_build_exhibits_review.py`, `kb/_build_oc_medical_assistant_crosswalk.py`, `kb/_build_occupation_cpl_crosswalk.py`, `kb/_build_openclassrooms_crosswalk.py`, `kb/_build_partner_crosswalk.py`, `kb/_build_regional_cpl_opportunity.py`, `kb/_build_roep_display.py`, `kb/_preseed_unclassified.py`, `kb/_seed_college_short_names.py`, `kb/_seed_statewide_categories.py`, `kb/_suggest_unclassified.py`, `kb/_sweep_exhibit_titles.py`, `kb/_sync_credential_catalog.py`, `kb/_verify_map_exhibit_links.py`, `kb/exhibit_name_check.py` |
| `statewide_prescriptive.js` | `CPL_STATEWIDE_PRESCRIPTIVE` | not stated in header | tabs: `vision-2030` · scripts: `excel_to_dashboard.py`, `kb/_build_exhibits_review.py` |
| `swp_region_data.js` | `CPL_SWP_REGIONS` | `kb/_emit_swp_region_data.py` | tabs: `college-briefing`, `cpl-pathways` · pages: `CPL_Dashboard.html` · scripts: `kb/_emit_swp_region_data.py` |
| `tmc_college_adts.js` | `CPL_TMC_COLLEGE_ADTS` | `tmc/_build_college_adts.py` | tabs: `tmc-builder` · scripts: `kb/_build_cpl_pathways_candidates.py`, `tmc/_build_college_adts.py` |
| `tmc_college_courses.js` | `CPL_TMC_COLLEGE_COURSES` | `tmc/_build_college_courses.py` | tabs: `tmc-builder` · scripts: `kb/_build_occupation_cpl_crosswalk.py`, `kb/_build_regional_cpl_opportunity.py`, `tmc/_build_college_adts.py`, `tmc/_build_college_courses.py` |
| `tmc_ge_patterns.js` | `CPL_TMC_GE_PATTERNS` | not stated in header | tabs: `tmc-builder` |
| `tmc_templates.js` | `CPL_TMC_TEMPLATES` | `tmc/_parse_tmc_pdfs.py` | tabs: `tmc-builder` · scripts: `tmc/_build_college_adts.py`, `tmc/_parse_tmc_pdfs.py` |
| `unified_courses_aligned.js` | `CPL_UC_ALIGNED` | not stated in header | tabs: `college-briefing`, `cpl-pathways` · scripts: `excel_to_dashboard.py`, `kb/_audit_cid_claims.py`, `kb/_build_aligned_exhibits.py`, `kb/_honors_two_row_delete_s652.py`, `kb/_mid_outcomes_compare.py`, `kb/_subjects_list_recode.py` |
| `unified_courses_data.js` | `CPL_UNIFIED_COURSES` | not stated in header | tabs: `coci-lookup` · modules: `commons_jobs.js` · scripts: `excel_to_dashboard.py`, `kb/_acct_repoint_dryrun.py`, `kb/_alignment_remint_apply.py`, `kb/_analyze_witness_kinship.py`, `kb/_assign_from_panel_dryrun.py`, `kb/_build_ccr_atlas_extract.py`, `kb/_build_ccr_sky.py`, `kb/_build_ccr_universe.py`, `kb/_build_cid_pattern_folds.py`, `kb/_build_crosslist_decision_sheet.py`, `kb/_build_deck_example.py`, `kb/_build_deck_numbers.py`, `kb/_build_discipline_blanks_worklist.py`, `kb/_build_exhibits_review.py`, `kb/_build_orphan_parent_worklist.py`, `kb/_closest_mid.py`, `kb/_esl_ladder_relevel_dryrun.py`, `kb/_esl_new_identities_dryrun.py`, `kb/_honors_followups_s652.py`, `kb/_honors_of_s653_dryrun.py`, `kb/_honors_two_row_delete_s652.py`, `kb/_identities_rebuild.py`, `kb/_mapped_remint.py`, `kb/_merge_candidate_queue.py`, `kb/_mid_titles.py`, `kb/_morphological_variant_dryrun.py`, `kb/_seed_college_short_names.py`, `kb/_subjects_list_recode.py`, `kb/_two_course_moves.py`, `kb/draft_descriptions.py` |
| `unified_courses_index.js` | `CPL_UC_INDEX` | not stated in header | scripts: `excel_to_dashboard.py`, `kb/_build_cid_pattern_folds.py`, `kb/_build_deck_bridge.py`, `kb/_build_esl_fold_preview.py`, `kb/_build_roep_display.py`, `kb/_esl_package_actionable.py`, `kb/_esl_package_apply.py`, `kb/_honors_followups_s652.py`, `kb/_honors_of_s653_dryrun.py`, `kb/_honors_two_row_delete_s652.py`, `kb/_mid_outcomes_compare.py`, `kb/_reclustering_s649.py`, `kb/_subjects_list_recode.py` |
| `unified_courses_member_desc.js` | `CPL_UC_MEMBER_DESC` | not stated in header | scripts: `excel_to_dashboard.py`, `kb/_build_ccr_universe.py`, `kb/_build_deck_bridge.py`, `kb/_content_remint.py`, `kb/_honors_of_s653_dryrun.py`, `kb/_honors_two_row_delete_s652.py`, `kb/_jev_adjudicate.py`, `kb/_mid_outcomes_compare.py`, `kb/_row_audit.py`, `kb/_subjects_list_recode.py` |
| `unified_courses_members.js` | `CPL_UC_MEMBERS` | not stated in header | tabs: `coci-lookup`, `college-briefing`, `cpl-pathways` · modules: `commons_canonical_lists.js`, `scripts/build_pathways_classes.js` · scripts: `excel_to_dashboard.py`, `kb/_assign_from_panel_dryrun.py`, `kb/_audit_cid_claims.py`, `kb/_audit_group_followers.py`, `kb/_auto_merge_worklist.py`, `kb/_build_ccr_atlas_extract.py`, `kb/_build_ccr_universe.py`, `kb/_build_cid_pattern_folds.py`, `kb/_build_coci_lookup.py`, `kb/_build_deck_bridge.py`, `kb/_build_deck_example.py`, `kb/_build_deck_numbers.py`, `kb/_build_esl_fold_preview.py`, `kb/_build_exhibits_review.py`, `kb/_build_inactive_cards.py`, `kb/_build_misfile_held.py`, `kb/_build_not_applicable.py`, `kb/_build_pathways_index.py`, `kb/_build_roep_display.py`, `kb/_build_side_by_side.py`, `kb/_card_descriptions.py`, `kb/_ccr_desc_signal.py`, `kb/_cert_fields.py`, `kb/_closest_mid.py`, `kb/_content_remint.py`, `kb/_content_remint_apply.py`, `kb/_disciplines_to_confirm.py`, `kb/_esl_ladder_relevel_dryrun.py`, `kb/_esl_new_identities_dryrun.py`, `kb/_esl_package_apply.py`, `kb/_file_nc_subject_saves.py`, `kb/_honors_of_s653_dryrun.py`, `kb/_honors_two_row_delete_s652.py`, `kb/_mapped_remint.py`, `kb/_mid_outcomes_compare.py`, `kb/_mid_titles.py`, `kb/_misfile_split_apply.py`, `kb/_misfile_split_list.py`, `kb/_pile_mint_dryrun.py`, `kb/_program_requirements_units_rules.py`, `kb/_reclustering_s649.py`, `kb/_row_audit.py`, `kb/_statewide_subject_codes.py`, `kb/_stray_code_remint.py`, `kb/_subjects_list_recode.py`, `kb/_suggest_unclassified.py` |
| `unified_courses_standalone.js` | `CPL_UC_STANDALONE` | not stated in header | scripts: `excel_to_dashboard.py`, `kb/_acct_repoint_dryrun.py`, `kb/_assign_from_panel_dryrun.py`, `kb/_build_ccr_universe.py`, `kb/_build_commons_status.py`, `kb/_build_esl_fold_preview.py`, `kb/_closest_mid.py`, `kb/_esl_package_actionable.py`, `kb/_esl_package_apply.py`, `kb/_honors_followups_s652.py`, `kb/_honors_of_s653_dryrun.py`, `kb/_honors_two_row_delete_s652.py`, `kb/_merge_candidate_queue.py`, `kb/_morphological_variant_dryrun.py`, `kb/_subjects_list_recode.py`, `kb/_two_course_moves.py` |
| `unified_courses_suggestions.js` | `CPL_UC_SUGGESTIONS` | not stated in header | scripts: `excel_to_dashboard.py`, `kb/_auto_merge_worklist.py`, `kb/_build_ccr_atlas_extract.py`, `kb/_doctrine_calibration_sample.py`, `kb/_honors_followups_s652.py`, `kb/_honors_two_row_delete_s652.py`, `kb/_subjects_list_recode.py` |

## JSON / CSV / XLSX and other file datasets

Only files with at least one code consumer or producer. Dated receipt dirs
collapse to one `<date>` family so writer and reader edges join.

| File | Read by | Written by |
|---|---|---|
| `  - kb/csr_authority_codes_rulings_<date>.json` | scripts: `kb/_authority_recode_dryrun.py`, `kb/_zband_retire_dryrun.py` | — |
| `*.full.json` | scripts: `kb/_ccr_trail.py` | — |
| `*.test.js` | scripts: `kb/_build_how_numbers.py` | — |
| `*_code_address_probe.json` | scripts: `kb/_subject_code_address_probe.py` | — |
| `*_recall.json` | scripts: `scripts/next_slo_colleges.py` | — |
| `*common_chips*.csv` | scripts: `kb/subject_decisions.py` | — |
| `*common_picks*.csv` | scripts: `kb/_apply_csr_subjects_audit_s776.py`, `kb/subject_decisions.py` | — |
| `*retired_or_fix*.csv` | scripts: `kb/coci_subject_folds.py` | — |
| `.claude/commands/checkpoint.md` | scripts: `kb/_consolidation_loss_audit.py`, `kb/_doctrine_scenarios.py` | — |
| `.claude/settings.json` | scripts: `scripts/check_hooks_live.py`, `scripts/install_prompt_guards.py` | scripts: `scripts/install_prompt_guards.py` |
| `.github/history_rewrite_paths.txt` | scripts: `scripts/history_backup.py` | — |
| `.github/pages_allowlist.txt` | scripts: `kb/_build_cdc_sharing.py` | — |
| `.github/repo_size_exceptions.txt` | scripts: `scripts/repo_size_guard.py` | committed by: `receipt-slim.yml` |
| `/<slug>.json` | scripts: `kb/_mid_readiness.py` | — |
| `/course_outcomes_*.json` | scripts: `kb/_outline_read_state.py` | — |
| `/tmp/metrics_status` | workflows: `daily-dashboard.yml` | — |
| `/tmp/scrape_detail` | workflows: `daily-dashboard.yml` | — |
| `111-mus-cor-<date>.docx` | scripts: `kb/_course_outcomes_word.py` | — |
| `<date>-skyview-globe-prototype.html` | scripts: `prototype/globe/build_globe.py` | scripts: `prototype/globe/build_globe.py` |
| `<date>.json` | scripts: `kb/_agri_family_remint.py` | — |
| `<date>_exhibit_common_titles.json` | scripts: `kb/_build_exhibit_common_titles_plan.py` | scripts: `kb/_build_exhibit_common_titles_plan.py` |
| `<date>_exhibit_common_titles_delta.json` | scripts: `kb/_build_exhibit_common_titles_delta_plan.py` | scripts: `kb/_build_exhibit_common_titles_delta_plan.py` |
| `<date>_sheet181.json` | scripts: `kb/_build_sheet181_rename_plan.py` | — |
| `<date>_slash_to_and.json` | scripts: `kb/slash_titles.py` | scripts: `kb/slash_titles.py` |
| `<date>_standards.json` | scripts: `kb/_build_standards_rename_plan.py` | — |
| `<date>_standards_2.json` | scripts: `kb/_build_standards_rename_plan.py` | — |
| `CLAUDE.md` | scripts: `kb/_build_docs_index.py`, `kb/_consolidation_loss_audit.py`, `kb/_docs_audit.py`, `kb/_doctrine_scenarios.py`, `kb/doctrine.py`, `scripts/repo_size_guard.py` | — |
| `CPL_Dashboard.html` | scripts: `excel_to_dashboard.py`, `kb/_build_front_week.py`, `kb/_glyph_sweep.py`, `prototype/check_contrast.py`, `prototype/cobi_front/pack_ridges.py` | scripts: `excel_to_dashboard.py` · committed by: `daily-dashboard.yml` |
| `CPL_Initiative_Project_List_v3.xlsx` | scripts: `excel_to_dashboard.py`, `kb/_validate_projects.py`, `kb/_validate_workplan_goals.py` | — |
| `CustomReport_*.json` | scripts: `funding/_build_cr_backlog.py`, `funding/_build_funding_performance.py`, `kb/_sync_map_custom_reports.py` | — |
| `README.md` | scripts: `excel_to_dashboard.py`, `kb/_build_docs_index.py`, `kb/_docs_audit.py`, `kb/_normalize_kb_note_frontmatter.py`, `kb/doctrine.py` | — |
| `TOP_Code_Lookup.xlsx` | scripts: `chatbox/sync_chatbox_exhibits.py`, `excel_to_dashboard.py`, `kb/_correct_top_lookup_code4.py` | scripts: `kb/_correct_top_lookup_code4.py` |
| `a display_applied entry names <receipt stem>.applied_<run>.json` | scripts: `kb/_receipt_store.py` | — |
| `a row_audit entry names row_audit_<date>.md` | scripts: `kb/_receipt_store.py` | — |
| `a11y.config.js` | scripts: `scripts/ui_pass.py` | — |
| `ace-cr-side-by-side-<date>.xlsx` | scripts: `kb/_extract_cr_review_d9.py` | — |
| `activity_summaries.js` | pages: `CPL_Dashboard.html` | — |
| `admin.js` | pages: `CPL_Dashboard.html` | — |
| `adopt_panel.js` | pages: `CPL_Dashboard.html`, `library/cpl-opportunity/index.html` | — |
| `annual_report.js` | pages: `CPL_Dashboard.html` | — |
| `applied_*.json` | scripts: `kb/_cer_decision_apply.py`, `kb/_esl_monthly_pass.py`, `kb/_esl_sheet_apply.py`, `kb/_family_tag_apply.py`, `kb/_funding_config_edit_apply.py` | — |
| `assoc_editor.js` | pages: `CPL_Dashboard.html` | — |
| `blocked_catalog_120_<date>.json` | scripts: `kb/_catalog_check_round.py`, `kb/_program_confidence_bar.py` | scripts: `kb/_catalog_check_round.py` |
| `budget-support/web/config.js` | pages: `budget-support/web/curator.html`, `budget-support/web/new-letter.html` | — |
| `budget_editor.js` | pages: `CPL_Dashboard.html` | — |
| `budget_ledger.js` | pages: `CPL_Dashboard.html` | — |
| `caep_core.json` | pages: `library/adult-ed-cpl-starting-points/index.html` | — |
| `caep_details.json` | pages: `library/adult-ed-cpl-starting-points/index.html` | — |
| `calbright_catalog_round_<date>.json` | scripts: `kb/_calbright_catalog_s793.py`, `kb/_program_confidence_bar.py` | — |
| `card_actions.js` | pages: `CPL_Dashboard.html` | — |
| `card_raci.js` | pages: `CPL_Dashboard.html` | — |
| `card_updates.js` | pages: `CPL_Dashboard.html` | — |
| `catalog_check_round_*.json` | scripts: `kb/_program_confidence_bar.py` | — |
| `ccr_universe_cid.json` | modules: `prototype/ccr_universe.js` · pages: `prototype/skyview.html` | — |
| `census_*.json` | scripts: `kb/_collect_hunts.py`, `scripts/next_slo_colleges.py` | — |
| `chatbox/build_coci_offerings.py` | workflows: `coci-offerings-sync.yml` | — |
| `chatbox/build_program_courses.py` | workflows: `coci-offerings-sync.yml` | — |
| `chatbox/college_geo.json` | scripts: `chatbox/_seed_college_geo.py`, `chatbox/build_coci_offerings.py` | scripts: `chatbox/_seed_college_geo.py` |
| `chatbox/college_landing_pages.json` | scripts: `chatbox/scrape_landing_pages.py`, `kb/_build_adult_ed_could_adopt.py`, `map/sync_landing_contacts.py` | scripts: `chatbox/scrape_landing_pages.py` · committed by: `cpl-landing-pages.yml` |
| `chatbox/health_check.sh` | workflows: `cpl-chat-health.yml` | — |
| `chatbox/preflight_bgca.sh` | workflows: `sierra-preflight.yml` | — |
| `chatbox/scrape_landing_pages.py` | workflows: `cpl-landing-pages.yml` | — |
| `chatbox/smoke_test.sh` | workflows: `cpl-chat-preview-ab.yml`, `cpl-chat-smoke.yml` | — |
| `chatbox/sync_chatbox_exhibits.py` | workflows: `daily-dashboard.yml` | — |
| `chatbox/sync_coci_offerings.py` | workflows: `coci-offerings-sync.yml` | — |
| `chatbox/sync_program_courses.py` | workflows: `coci-offerings-sync.yml` | — |
| `cip_crosswalk.js` | pages: `CPL_Dashboard.html` | — |
| `cip_fitcheck/*.json` | tabs: `cip-crosswalk` | — |
| `cip_fitcheck_colleges.json` | tabs: `cip-crosswalk` · scripts: `kb/_build_cip_fitcheck.py` | scripts: `kb/_build_cip_fitcheck.py` |
| `cip_status_counts.json` | tabs: `cip-crosswalk` | — |
| `cloudflare-worker-proxy.js` | scripts: `scripts/cobix_merge.py` | — |
| `cobi_a11y.js` | pages: `CPL_Dashboard.html` | — |
| `cobi_brand.js` | pages: `CPL_Dashboard.html` | — |
| `cobi_framed.js` | pages: `CPL_Dashboard.html` | — |
| `cobi_front.js` | pages: `CPL_Dashboard.html` | — |
| `cobi_front/ridges.json` | scripts: `prototype/cobi_front/pack_ridges.py` | scripts: `prototype/cobi_front/pack_ridges.py` |
| `cobi_identity.js` | pages: `CPL_Dashboard.html` | — |
| `cobi_orgs.js` | pages: `CPL_Dashboard.html` | — |
| `cobi_refresh.js` | pages: `CPL_Dashboard.html` | — |
| `coci_lookup.js` | modules: `commons_gather_view.js` · pages: `CPL_Dashboard.html` | — |
| `coci_lookup_desc_*.js` | tabs: `coci-lookup` · scripts: `kb/course_list.py` | — |
| `coci_program_export_*.csv` | scripts: `chatbox/build_coci_offerings.py`, `kb/_harvest_no_closed_list_diagnosis.py` | — |
| `coci_program_export_<date>.csv` | scripts: `kb/_build_adult_ed_noncredit_exam.py`, `kb/_build_baccalaureate_pathways.py`, `kb/_build_coci_programs.py`, `kb/_build_futuro_hth_crosswalk.py`, `kb/_build_program_course_graph.py`, `kb/_build_program_ladders.py`, `kb/_classify_noncredit_programs.py`, `tmc/_build_college_adts.py` | — |
| `code_rekey_plan_*.json` | scripts: `kb/_course_outcomes_load.py`, `kb/_course_outcomes_read.py` | — |
| `college_activity.js` | pages: `CPL_Dashboard.html` · scripts: `excel_to_dashboard.py` | committed by: `daily-dashboard.yml` |
| `college_activity_template.html` | scripts: `excel_to_dashboard.py`, `kb/_test_light_theme.py` | committed by: `daily-dashboard.yml` |
| `college_briefing.js` | tabs: `cpl-pathways` · pages: `CPL_Dashboard.html` · scripts: `scripts/stamp_asset_versions.py` | — |
| `college_cpl_workbook.js` | tabs: `college-briefing`, `cpl-pathways` · pages: `library/cpl-opportunity/index.html` | — |
| `college_identity.js` | pages: `CPL_Dashboard.html` | — |
| `college_report_generator.js` | pages: `CPL_Dashboard.html` · scripts: `excel_to_dashboard.py` | — |
| `college_short_names.js` | pages: `CPL_Dashboard.html`, `funding-model/index.html`, `funding-model/memo/index.html`, `library/adult-ed-cpl-starting-points/index.html`, `library/cpl-opportunity/index.html` · scripts: `kb/_apply_college_short_names.py`, `kb/_seed_college_short_names.py` | scripts: `kb/_seed_college_short_names.py` · committed by: `daily-dashboard.yml` |
| `commons.js` | tabs: `coci-lookup`, `cpl-pathways`, `program-requirements` · pages: `CPL_Dashboard.html` | — |
| `commons_addresses.js` | pages: `CPL_Dashboard.html` | — |
| `commons_ase.js` | modules: `commons_canonical_lists.js` | — |
| `commons_assist.js` | modules: `commons_canonical_lists.js` | — |
| `commons_back.js` | pages: `CPL_Dashboard.html` | — |
| `commons_canonical_lists.js` | scripts: `scripts/build_cr_list_preview.py` | — |
| `commons_data.js` | tabs: `coci-lookup`, `commons`, `cpl-pathways`, `program-requirements` | — |
| `commons_handover.js` | tabs: `coci-lookup`, `commons`, `cpl-pathways`, `program-requirements` · modules: `commons_canonical_lists.js` | — |
| `commons_list.js` | tabs: `coci-lookup`, `cpl-pathways`, `library`, `program-requirements` | — |
| `commons_look.js` | pages: `CPL_Dashboard.html` | — |
| `commons_page.js` | tabs: `coci-lookup`, `program-requirements` | — |
| `commons_progress.js` | pages: `CPL_Dashboard.html` | — |
| `commons_save.js` | modules: `commons_canonical_lists.js` · scripts: `scripts/build_cr_list_preview.py` | — |
| `comms.js` | pages: `CPL_Dashboard.html` | — |
| `contracts.js` | pages: `CPL_Dashboard.html` | — |
| `course_outcomes_*.json` | scripts: `kb/_course_outcomes_load.py`, `kb/_outline_read_state.py`, `scripts/next_slo_colleges.py` | — |
| `course_top_consensus.json` | tabs: `cip-crosswalk` · scripts: `kb/_build_course_top_consensus.py` | scripts: `kb/_build_course_top_consensus.py` |
| `cpl_analytics_tables.js` | pages: `CPL_Dashboard.html` · scripts: `excel_to_dashboard.py` | — |
| `cpl_api.js` | pages: `CPL_Dashboard.html`, `fact-sheet/index.html`, `funding-model/index.html`, `funding-model/memo/index.html`, `kb-portal/index.html`, `library/adopt/evidence/index.html`, `library/adopt/index.html`, `library/cpl-opportunity/index.html`, `library/index.html`, `prototype/ccr_atlas_v1.html`, `prototype/skyview.html`, `sierra/index.html` · scripts: `kb/public_key.py` | — |
| `cpl_chat.js` | pages: `CPL_Dashboard.html` | — |
| `cpl_funding*.js` | scripts: `scripts/cobix_merge.py` | — |
| `cpl_funding.js` | tabs: `college-briefing`, `cpl-pathways`, `csm-workspace` · modules: `a11y.config.js` · pages: `CPL_Dashboard.html`, `funding-model/index.html`, `funding-model/memo/index.html` · scripts: `scripts/database_check.py` | — |
| `cpl_funding_public.html` | scripts: `scripts/cobix_merge.py` | — |
| `cpl_letter.js` | tabs: `cpl-pathways` · pages: `library/adopt/evidence/index.html` | — |
| `cpl_memory.js` | pages: `CPL_Dashboard.html` | — |
| `cpl_news.js` | pages: `CPL_Dashboard.html` | — |
| `cpl_pathways.js` | pages: `CPL_Dashboard.html` | committed by: `first-light-apply.yml` |
| `cpl_pathways_certs.js` | tabs: `cpl-pathways` | — |
| `cpl_pathways_college.js` | tabs: `cpl-pathways` | — |
| `cpl_pathways_course.js` | tabs: `cpl-pathways` | — |
| `cpl_pathways_credential.js` | tabs: `cpl-pathways` | — |
| `cpl_pathways_frame.js` | tabs: `cpl-pathways` | — |
| `cpl_pathways_front.js` | tabs: `cpl-pathways` | — |
| `cpl_pathways_guide.js` | tabs: `cpl-pathways` | — |
| `cpl_pathways_list.js` | tabs: `cpl-pathways` | — |
| `cpl_pathways_partner.js` | tabs: `cpl-pathways` | — |
| `cpl_pathways_requests.js` | tabs: `cpl-pathways` | — |
| `cpl_pathways_say.js` | tabs: `cpl-pathways` · pages: `library/adopt/index.html`, `library/adult-ed-cpl-starting-points/index.html` | — |
| `cpl_pathways_school.js` | tabs: `cpl-pathways` | — |
| `cpl_pathways_schools.js` | tabs: `cpl-pathways` | — |
| `cpl_pathways_search.js` | tabs: `cpl-pathways` | — |
| `cpl_pathways_sent.js` | tabs: `cpl-pathways` | — |
| `cpl_pathways_taught.js` | tabs: `cpl-pathways` | — |
| `cpl_pathways_way.js` | tabs: `cpl-pathways` | — |
| `cpl_session.js` | pages: `CPL_Dashboard.html`, `fact-sheet/index.html`, `funding-model/index.html`, `prototype/ccr_atlas_v1.html`, `prototype/skyview.html` · scripts: `scripts/cobix_merge.py` | — |
| `cpl_stories.js` | pages: `CPL_Dashboard.html` | — |
| `cpl_theme.js` | pages: `CPL_Dashboard.html` | — |
| `cpl_writer.js` | pages: `CPL_Dashboard.html`, `kb-portal/index.html` | — |
| `cr_reference_decisions_<date>_s280.json` | scripts: `kb/_jev_adjudicate.py`, `kb/_jev_battery.py`, `kb/_jev_score.py` | — |
| `credential_key.js` | pages: `library/adopt/index.html` | — |
| `csm_workspace.js` | pages: `CPL_Dashboard.html` | — |
| `csr_authority_codes_rulings_<date>.json` | scripts: `kb/_authority_recode_dryrun.py`, `kb/_seed_authority_codes.py` | — |
| `dashboard_feed_snapshot.json` | scripts: `excel_to_dashboard.py`, `fetch_dashboard_feed.py`, `kb/_sync_map_dash_reports.py` | committed by: `daily-dashboard.yml` |
| `dashboard_filters.js` | pages: `CPL_Dashboard.html` · scripts: `excel_to_dashboard.py` | — |
| `docs/*.md` | scripts: `kb/_build_docs_index.py` | — |
| `docs/*_lessons.md` | scripts: `kb/_build_docs_index.py` | — |
| `docs/INDEX.md` | scripts: `kb/_build_docs_index.py`, `kb/_docs_audit.py`, `kb/doctrine.py` | — |
| `docs/catalog/index.json` | tabs: `governance` | — |
| `docs/common_cr_reference_scope.md` | scripts: `kb/_build_cr_reference.py` | — |
| `docs/memory/cpl_memory.md` | scripts: `kb/_build_cpl_memory_doc.py` | — |
| `docs/notes/subjects-job6-<date>.md` | scripts: `kb/_file_subjects_job6_saves.py` | — |
| `docs/notes/subjects-rulings-<date>.md` | scripts: `kb/_file_subjects_dec16_rulings.py` | — |
| `docs/plans/move_551_courses_plan.md` | scripts: `kb/_course_subject_moves.py` | — |
| `docs/reference/cdc_data_dictionary.md` | scripts: `kb/_build_cdc_sharing.py` | — |
| `docs/reference/conductor_mode.md` | scripts: `kb/_docs_audit.py` | — |
| `docs/reference/data_dictionary.md` | scripts: `kb/_build_commons_data_status.py` | — |
| `docs/reference/data_sources.md` | scripts: `kb/_build_commons_data_status.py` | — |
| `docs/reference/dependency_map.md` | none found | committed by: `dependency-map.yml` |
| `docs/reference/library_filer.md` | scripts: `scripts/library_file.py` | — |
| `docs/reference/mid_lifecycle.md` | scripts: `kb/_doctrine_scenarios.py` | — |
| `docs/reference/roadmap.md` | scripts: `kb/_docs_audit.py` | — |
| `docs/reference/statute/README.md` | scripts: `kb/_doctrine_scenarios.py` | — |
| `docs/reference/statute/t5_55050_55051_final_reg_text_<date>.txt` | scripts: `kb/_derive_55050_clean.py` | — |
| `docs/reference/statute/t5_55050_clean_after_<date>.txt` | scripts: `kb/_verify_55050_redline.py` | scripts: `kb/_derive_55050_clean.py` |
| `docs/research_workexp_crossdisc_remint_scope.md` | scripts: `kb/_crossdisc_dryrun.py` | — |
| `docs/session_<N>_handoff.md` | scripts: `kb/_build_docs_index.py` | — |
| `docs/visuals/<date>-ccr-title-rung.html` | scripts: `kb/_build_ccr_title_rung_sheet.py` | scripts: `kb/_build_ccr_title_rung_sheet.py` |
| `docs/visuals/<date>-claude-md-audit.html` | scripts: `kb/_build_claude_md_audit_decision_sheet.py` | scripts: `kb/_build_claude_md_audit_decision_sheet.py` |
| `docs/visuals/<date>-crosslist-options.html` | scripts: `kb/_build_crosslist_decision_sheet.py` | scripts: `kb/_build_crosslist_decision_sheet.py` |
| `docs/visuals/<date>-decision-sheet-template.html` | none found | scripts: `kb/_build_decision_sheet_demo.py` |
| `docs/visuals/<date>-esl-followup.html` | scripts: `kb/_build_esl_followup_decision_sheet.py` | scripts: `kb/_build_esl_followup_decision_sheet.py` |
| `docs/visuals/<date>-esl-merging-procedure.html` | scripts: `kb/_build_esl_merging_decision_sheet.py` | scripts: `kb/_build_esl_merging_decision_sheet.py` |
| `docs/visuals/<date>-evening-asks.html` | scripts: `kb/_build_evening_asks_sheet.py` | scripts: `kb/_build_evening_asks_sheet.py` |
| `docs/visuals/<date>-funding-review.html` | scripts: `kb/_build_funding_review_decision_sheet.py` | scripts: `kb/_build_funding_review_decision_sheet.py` |
| `docs/visuals/<date>-funding-scenario-3.html` | scripts: `kb/_build_funding_scenario3_decision_sheet.py` | scripts: `kb/_build_funding_scenario3_decision_sheet.py` |
| `docs/visuals/<date>-grants-and-max-award.html` | scripts: `kb/_build_grants_decision_sheet.py` | scripts: `kb/_build_grants_decision_sheet.py` |
| `docs/visuals/<date>-jev-ladder.html` | scripts: `kb/_build_jev_ladder_sheet.py` | scripts: `kb/_build_jev_ladder_sheet.py` |
| `docs/visuals/<date>-memory-audit-verdicts.html` | scripts: `kb/memory_audit/2026-09-05-sheet_builder.py` | scripts: `kb/memory_audit/2026-09-05-sheet_builder.py` |
| `docs/visuals/<date>-pilot-records-review.html` | scripts: `kb/_build_pilot_records_review_sheet.py` | scripts: `kb/_build_pilot_records_review_sheet.py` |
| `docs/visuals/<date>-sierra-credit-source.html` | scripts: `kb/_build_sierra_credit_source_decision_sheet.py` | scripts: `kb/_build_sierra_credit_source_decision_sheet.py` |
| `docx.min.js` | tabs: `annual-report`, `college-briefing`, `cpl-pathways`, `letters`, `library` · modules: `master_report.js` · pages: `CPL_Dashboard.html` · scripts: `excel_to_dashboard.py` | — |
| `electives_fill_section_census_<date>.json` | scripts: `kb/_electives_fill_section_census.py` | scripts: `kb/_electives_fill_section_census.py` |
| `excel_to_dashboard.py` | workflows: `daily-dashboard.yml` | — |
| `exhibits.js` | pages: `CPL_Dashboard.html` | — |
| `exhibits_cpl_ai.js` | tabs: `exhibits` | — |
| `exports/20260826_T5_55050_Article9_Conformity_TrackedChanges_v5.docx` | none found | scripts: `kb/_build_55050_redline_docx.py`, `kb/_verify_55050_redline.py` |
| `exports/unified_courses.xlsx` | scripts: `excel_to_dashboard.py`, `kb/_identities_rebuild.py` | committed by: `daily-dashboard.yml` |
| `extract_account_*.json` | scripts: `kb/_program_requirements_college.py`, `kb/_program_requirements_wave.py` | — |
| `extract_halt_*.json` | scripts: `kb/_program_requirements_college.py`, `kb/_program_requirements_wave.py` | — |
| `fact-sheet/_build_statewide_catalog.py` | workflows: `daily-dashboard.yml` | — |
| `fact-sheet/_build_statewide_recs.py` | workflows: `daily-dashboard.yml` | — |
| `fact-sheet/cpl_stories_render.js` | pages: `fact-sheet/index.html` | — |
| `fact-sheet/factsheet.js` | pages: `fact-sheet/index.html` · scripts: `fact-sheet/_build_students_units.py` | — |
| `fact-sheet/factsheet_dash.js` | pages: `fact-sheet/index.html` · scripts: `fact-sheet/_build_students_units.py` | — |
| `fact-sheet/factsheet_edit.js` | pages: `fact-sheet/index.html` | — |
| `fact-sheet/factsheet_word.js` | pages: `fact-sheet/index.html` | — |
| `fact-sheet/index.html` | scripts: `scripts/ui_pass.py` | — |
| `fact-sheet/statewide_catalog.json` | pages: `fact-sheet/index.html` · scripts: `fact-sheet/_build_statewide_catalog.py` · `edgefn:cpl-chat` | scripts: `fact-sheet/_build_statewide_catalog.py` · committed by: `daily-dashboard.yml` |
| `fact-sheet/statewide_recs_render.js` | pages: `fact-sheet/index.html` | — |
| `fact-sheet/students_units.json` | scripts: `fact-sheet/_build_students_units.py` | — |
| `fact_sheet_metrics.json` | pages: `fact-sheet/index.html` · scripts: `excel_to_dashboard.py`, `fact-sheet/_build_statewide_catalog.py`, `scripts/innovation_showcase/build.py` | committed by: `daily-dashboard.yml` |
| `fetch_custom_report.py` | workflows: `daily-dashboard.yml`, `map-custom-report-load.yml` | — |
| `fetch_dashboard_feed.py` | workflows: `daily-dashboard.yml` | — |
| `fetch_veteran_jst.py` | workflows: `daily-dashboard.yml` | — |
| `first_light.js` | pages: `CPL_Dashboard.html` | committed by: `first-light-apply.yml` |
| `first_light_tab.js` | pages: `CPL_Dashboard.html` | — |
| `found_pages_wrong_verdicts_<date>.json` | scripts: `kb/_program_requirements_college.py` | — |
| `funding-model/edit_page.js` | scripts: `scripts/cobix_merge.py` | — |
| `funding-model/index.html` | scripts: `scripts/ui_pass.py` | — |
| `funding/_build_funding_ess.py` | workflows: `daily-dashboard.yml` | — |
| `funding/_build_funding_performance.py` | workflows: `daily-dashboard.yml` | — |
| `funding/nc_credential_crosswalk.json` | scripts: `funding/_build_funding_performance.py` | — |
| `funding/nc_outcome_feasibility/2026-10-22/nc_courses.json` | scripts: `funding/nc_outcome_feasibility/2026-10-22/nc_outcome_feasibility.py` | — |
| `funding/nc_outcome_feasibility/2026-10-22/nc_shares.json` | scripts: `funding/nc_outcome_feasibility/2026-10-22/nc_outcome_feasibility.py` | — |
| `funding/nc_outcome_feasibility/2026-10-22/summary.json` | none found | scripts: `funding/nc_outcome_feasibility/2026-10-22/nc_outcome_feasibility.py` |
| `funding_model_payload.js` | pages: `funding-model/index.html` | — |
| `generate_reports.js` | scripts: `excel_to_dashboard.py` · workflows: `daily-dashboard.yml` | — |
| `governance.js` | pages: `CPL_Dashboard.html` | — |
| `gr_priorities.js` | pages: `CPL_Dashboard.html` | — |
| `hand_filed_*.json` | scripts: `kb/_program_requirements_hand_filed.py` | — |
| `index.html` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_students_units.py`, `kb/_glyph_sweep.py`, `nudges/build_nudges.py`, `prototype/check_contrast.py`, `raci/_seed_team_members.py`, `scripts/build_cr_list_preview.py`, `scripts/innovation_showcase/build.py`, `scripts/library_a11y_line.py`, `scripts/library_publish.py`, `scripts/ui_pass.py` | scripts: `fact-sheet/_build_students_units.py`, `scripts/innovation_showcase/build.py`, `scripts/library_a11y_line.py`, `scripts/library_page.py` · committed by: `daily-dashboard.yml` |
| `index.json` | pages: `tools/first_light_gallery/gallery.html` | — |
| `index_*.json` | scripts: `kb/public_outline_reports.py`, `scripts/next_slo_colleges.py` | — |
| `inventory_only_round_<date>.json` | scripts: `kb/_program_confidence_bar.py` | — |
| `issuer_resolution.js` | pages: `CPL_Dashboard.html` | — |
| `item1_hunt_rows_<date>.json` | scripts: `kb/_collect_hunts.py`, `kb/_item1_round.py` | — |
| `item1_round_a_<date>.json` | scripts: `kb/_item1_round.py`, `kb/_program_confidence_bar.py` | — |
| `item1_round_b_<date>.json` | scripts: `kb/_item1_round.py`, `kb/_program_confidence_bar.py` | — |
| `jev_ccr_title_rung_calibration_<date>_s282.json` | scripts: `kb/_jev_next_steps.py` | — |
| `jsqr.min.js` | tabs: `library` | — |
| `jszip.min.js` | tabs: `library` | — |
| `kb-portal/app.js` | pages: `kb-portal/index.html` | — |
| `kb-portal/composer_util.js` | pages: `kb-portal/index.html` | — |
| `kb/README.md` | scripts: `kb/_build_docs_index.py` | — |
| `kb/_apply_canonical_subj4.py` | workflows: `daily-dashboard.yml`, `phase-1e-apply.yml`, `phase-1e-sync.yml` | — |
| `kb/_apply_college_short_names.py` | workflows: `daily-dashboard.yml` | — |
| `kb/_apply_credential_review.py` | workflows: `cred-pairs-apply.yml`, `cred-rename-apply.yml`, `daily-dashboard.yml` | — |
| `kb/_apply_curation.py` | workflows: `daily-dashboard.yml` | — |
| `kb/_apply_left_map.py` | workflows: `daily-dashboard.yml` | — |
| `kb/_apply_unclassified_triage.py` | workflows: `daily-dashboard.yml` | — |
| `kb/_audit_cid_claims.py` | workflows: `daily-dashboard.yml` | — |
| `kb/_audit_exhibits.py` | workflows: `daily-dashboard.yml` | — |
| `kb/_build_adopt_align.py` | workflows: `daily-dashboard.yml` | — |
| `kb/_build_adopt_page.py` | workflows: `daily-dashboard.yml` | — |
| `kb/_build_adult_ed_could_adopt.py` | workflows: `cer-procedures.yml` | — |
| `kb/_build_adult_ed_noncredit_exam.py` | workflows: `cer-procedures.yml`, `daily-dashboard.yml` | — |
| `kb/_build_agency_issuers.py` | workflows: `commons-data-main.yml` | — |
| `kb/_build_ccr_atlas_extract.py` | workflows: `daily-dashboard.yml` | — |
| `kb/_build_ccr_cpl.py` | workflows: `cred-pairs-apply.yml`, `cred-rename-apply.yml`, `daily-dashboard.yml` | — |
| `kb/_build_ccr_cpl_universe.py` | workflows: `daily-dashboard.yml` | — |
| `kb/_build_ccr_cpl_universe_members.py` | workflows: `daily-dashboard.yml` | — |
| `kb/_build_ccr_sky.py` | workflows: `daily-dashboard.yml` | — |
| `kb/_build_ccr_universe.py` | workflows: `daily-dashboard.yml`, `skyview-desc-shards.yml` | — |
| `kb/_build_cid_pattern_folds.py` | workflows: `daily-dashboard.yml` | — |
| `kb/_build_cobi_admin_surface.py` | workflows: `dependency-map.yml` | — |
| `kb/_build_coci_lookup.py` | workflows: `daily-dashboard.yml` | — |
| `kb/_build_college_courses.py` | workflows: `credential-catalog-sync.yml` | — |
| `kb/_build_commons_data_status.py` | workflows: `commons-data-main.yml`, `harvest-gap-census.yml`, `js-tests.yml`, `live-data-checks.yml`, `receipt-slim.yml`, `test-durations-refresh.yml` | — |
| `kb/_build_commons_filters.py` | workflows: `pages.yml` | — |
| `kb/_build_commons_status.py` | workflows: `cer-procedures.yml`, `commons-data-main.yml`, `daily-dashboard.yml`, `js-tests.yml` | — |
| `kb/_build_cpl_ai_join.py` | workflows: `cred-pairs-apply.yml`, `cred-rename-apply.yml` | — |
| `kb/_build_cpl_pathway_ccr.py` | workflows: `daily-dashboard.yml` | — |
| `kb/_build_cpl_pathway_membership.py` | workflows: `daily-dashboard.yml` | — |
| `kb/_build_cr_reference.py` | workflows: `daily-dashboard.yml` | — |
| `kb/_build_credential_recs.py` | workflows: `credential-catalog-sync.yml`, `daily-dashboard.yml` | — |
| `kb/_build_deck_bridge.py` | workflows: `pages.yml` | — |
| `kb/_build_deck_example.py` | workflows: `pages.yml` | — |
| `kb/_build_deck_numbers.py` | workflows: `pages.yml` | — |
| `kb/_build_dependency_map.py` | workflows: `dependency-map.yml`, `js-tests.yml` | — |
| `kb/_build_discipline_blanks_worklist.py` | workflows: `daily-dashboard.yml` | — |
| `kb/_build_docs_index.py` | workflows: `js-tests.yml` | — |
| `kb/_build_exhibit_cert_links.py` | workflows: `commons-data-main.yml`, `daily-dashboard.yml` | — |
| `kb/_build_exhibit_slo_neighbors.py` | workflows: `daily-dashboard.yml` | — |
| `kb/_build_exhibits_ai_sort.py` | workflows: `daily-dashboard.yml` | — |
| `kb/_build_exhibits_related.py` | workflows: `cer-procedures.yml`, `daily-dashboard.yml` | — |
| `kb/_build_exhibits_review.py` | workflows: `cer-procedures.yml`, `commons-data-main.yml`, `daily-dashboard.yml` | — |
| `kb/_build_front_week.py` | workflows: `daily-dashboard.yml` | — |
| `kb/_build_governance_candidates.py` | workflows: `daily-dashboard.yml` | — |
| `kb/_build_how_numbers.py` | workflows: `pages.yml` | — |
| `kb/_build_inactive_cards.py` | workflows: `daily-dashboard.yml` | — |
| `kb/_build_it_ai_credential_catalog.py` | workflows: `commons-data-main.yml` | — |
| `kb/_build_left_map.py` | workflows: `cred-pairs-apply.yml`, `cred-rename-apply.yml`, `daily-dashboard.yml` | — |
| `kb/_build_local_subject_recommendations.py` | workflows: `daily-dashboard.yml` | — |
| `kb/_build_local_subject_titles.py` | workflows: `commons-data-main.yml`, `daily-dashboard.yml` | — |
| `kb/_build_noncredit_subject_titles.py` | workflows: `daily-dashboard.yml` | — |
| `kb/_build_not_applicable.py` | workflows: `daily-dashboard.yml` | — |
| `kb/_build_orphan_parent_worklist.py` | workflows: `daily-dashboard.yml` | — |
| `kb/_build_pathways_index.py` | workflows: `pages.yml` | — |
| `kb/_build_peer_articulations.py` | workflows: `credential-catalog-sync.yml`, `daily-dashboard.yml` | — |
| `kb/_build_program_certs.py` | workflows: `daily-dashboard.yml` | — |
| `kb/_build_program_course_graph.py` | workflows: `daily-dashboard.yml`, `program-course-fetch.yml` | — |
| `kb/_build_program_ladders.py` | workflows: `daily-dashboard.yml` | — |
| `kb/_build_remint_blast_radius.py` | workflows: `cred-pairs-apply.yml`, `cred-rename-apply.yml`, `daily-dashboard.yml`, `js-tests.yml` | — |
| `kb/_build_retired_cards.py` | workflows: `daily-dashboard.yml` | — |
| `kb/_build_review_matches.py` | workflows: `daily-dashboard.yml` | — |
| `kb/_build_roep_display.py` | workflows: `program-requirements-college.yml` | — |
| `kb/_build_session_spend.py` | workflows: `pages.yml` | — |
| `kb/_build_side_by_side.py` | workflows: `cer-procedures.yml`, `commons-data-main.yml`, `cred-pairs-apply.yml`, `cred-rename-apply.yml`, `daily-dashboard.yml` | — |
| `kb/_build_spend_daily.py` | workflows: `harvest-gap-census.yml` | — |
| `kb/_build_state_list_programs.py` | workflows: `daily-dashboard.yml` | — |
| `kb/_build_subject_courses.py` | workflows: `daily-dashboard.yml` | — |
| `kb/_card_descriptions.py` | workflows: `commons-data-main.yml` | — |
| `kb/_ccr_seed_recheck_dryrun.py` | workflows: `commons-data-main.yml`, `daily-dashboard.yml` | — |
| `kb/_cer_decision_apply.py` | workflows: `cer-decision-apply.yml` | — |
| `kb/_cer_procedures.py` | workflows: `cer-procedures.yml` | — |
| `kb/_chatbox_ghost_delete.py` | workflows: `chatbox-ghost-delete.yml` | — |
| `kb/_check_credential_links.py` | workflows: `credential-link-check.yml` | — |
| `kb/_closest_mid.py` | workflows: `daily-dashboard.yml` | — |
| `kb/_collect_hunts.py` | workflows: `commons-data-main.yml`, `course-outline-census.yml`, `daily-dashboard.yml`, `js-tests.yml`, `live-data-checks.yml`, `test-durations-refresh.yml` | — |
| `kb/_collected_first_listed.py` | workflows: `harvest-gap-census.yml` | — |
| `kb/_college_contacts_harvest.py` | workflows: `college-contacts-harvest.yml` | — |
| `kb/_college_page_read.py` | workflows: `college-page-read.yml` | — |
| `kb/_commons_data_live.py` | workflows: `harvest-gap-census.yml` | — |
| `kb/_course_outcomes_load.py` | workflows: `cor-wave-intake.yml`, `course-outcomes-load.yml` | — |
| `kb/_course_outcomes_read.py` | workflows: `course-outcomes-read.yml` | — |
| `kb/_course_outline_census.py` | workflows: `course-outline-census.yml` | — |
| `kb/_course_outline_index.py` | workflows: `course-outline-index.yml` | — |
| `kb/_course_title_cleanup_apply.py` | workflows: `course-title-cleanup-apply.yml` | — |
| `kb/_cred_fold_resolution_write.py` | workflows: `cred-rename-apply.yml` | — |
| `kb/_cred_rename_apply.py` | workflows: `cred-pairs-apply.yml`, `cred-rename-apply.yml` | — |
| `kb/_cred_rename_apply_supabase.py` | workflows: `cred-rename-apply.yml` | — |
| `kb/_cred_rename_dryrun.py` | workflows: `cred-rename-apply.yml`, `daily-dashboard.yml` | — |
| `kb/_csr_confirm_authority.py` | workflows: `csr-confirm.yml` | — |
| `kb/_csr_propose_codes.py` | workflows: `daily-dashboard.yml` | — |
| `kb/_csr_quarterly_probe.py` | workflows: `csr-quarterly.yml` | — |
| `kb/_csr_trail.py` | workflows: `daily-dashboard.yml` | — |
| `kb/_dated_output_prune.py` | workflows: `daily-dashboard.yml`, `receipt-slim.yml` | — |
| `kb/_description_units.py` | workflows: `college-page-read.yml` | — |
| `kb/_esl_sheet_apply.py` | workflows: `esl-sheet-apply.yml` | — |
| `kb/_exhibit_cip_fill.py` | workflows: `cer-procedures.yml` | — |
| `kb/_exhibit_common_subjects_load.py` | workflows: `exhibit-common-subjects-load.yml` | — |
| `kb/_exhibit_reanalysis_jev.py` | workflows: `typesafe-smoke.yml` | — |
| `kb/_exhibit_subject_fill.py` | workflows: `cer-procedures.yml` | — |
| `kb/_exhibit_title_spacing.py` | workflows: `cred-pairs-apply.yml`, `daily-dashboard.yml` | — |
| `kb/_family_tag_apply.py` | workflows: `credential-family-apply.yml` | — |
| `kb/_fetch_program_course_files.py` | workflows: `program-course-fetch.yml` | — |
| `kb/_fold_unclassified.py` | workflows: `daily-dashboard.yml` | — |
| `kb/_funding_config_edit_apply.py` | workflows: `funding-config-edit-apply.yml` | — |
| `kb/_handover_pickup.py` | workflows: `commons-handover-pickup.yml` | — |
| `kb/_harvest_gap_census.py` | workflows: `harvest-gap-census.yml` | — |
| `kb/_held_subject_codes.py` | workflows: `commons-data-main.yml`, `daily-dashboard.yml` | — |
| `kb/_identity_daily_check.py` | workflows: `map-users-sync.yml` | — |
| `kb/_jev_adjudicate.py` | workflows: `typesafe-smoke.yml` | — |
| `kb/_jev_agri_families.py` | workflows: `typesafe-smoke.yml` | — |
| `kb/_jev_battery.py` | workflows: `typesafe-smoke.yml` | — |
| `kb/_jev_harvest.py` | workflows: `typesafe-smoke.yml` | — |
| `kb/_laccd_elumen_read.py` | workflows: `course-outcomes-read.yml` | — |
| `kb/_match_cos_authority.py` | workflows: `cos-authority-sync.yml` | — |
| `kb/_mid_mapped_readiness.py` | workflows: `commons-data-main.yml`, `mid-outcomes-compare.yml` | — |
| `kb/_mid_outcomes_compare.py` | workflows: `mid-outcomes-compare.yml` | — |
| `kb/_mid_readiness.py` | workflows: `commons-data-main.yml`, `daily-dashboard.yml`, `mid-outcomes-compare.yml` | — |
| `kb/_model_run_gate.py` | workflows: `cpl-chat-health.yml`, `cpl-chat-preview-ab.yml`, `cpl-chat-smoke.yml`, `cpl-news.yml`, `sierra-ask.yml`, `sierra-preflight.yml` | — |
| `kb/_mq_view.py` | workflows: `daily-dashboard.yml` | — |
| `kb/_not_applicable_rule.py` | workflows: `js-tests.yml` | — |
| `kb/_outline_hunt.py` | workflows: `daily-dashboard.yml`, `mid-outcomes-compare.yml` | — |
| `kb/_outline_read_state.py` | workflows: `commons-data-main.yml` | — |
| `kb/_overmerge_apply.py` | workflows: `overmerge-apply.yml` | — |
| `kb/_overmerge_apply_supabase.py` | workflows: `overmerge-apply.yml` | — |
| `kb/_probe_lifecycle_checks.py` | workflows: `discover-map-datasets.yml` | — |
| `kb/_program_course_file_sample_compare.py` | workflows: `program-course-fetch.yml` | — |
| `kb/_program_requirements_college.py` | workflows: `program-requirements-college.yml`, `program-requirements-wave.yml`, `second-reader.yml`, `typesafe-smoke.yml` | — |
| `kb/_program_requirements_dated_reads.py` | workflows: `program-requirements-dated-reads.yml` | — |
| `kb/_program_requirements_display_apply.py` | workflows: `program-requirements-college.yml` | — |
| `kb/_program_requirements_extract.py` | workflows: `program-requirements-extract.yml` | — |
| `kb/_program_requirements_heading_agreement.py` | workflows: `harvest-gap-census.yml` | — |
| `kb/_program_requirements_pilot.py` | workflows: `program-requirements-pilot.yml` | — |
| `kb/_program_requirements_wave.py` | workflows: `program-requirements-college.yml`, `program-requirements-wave.yml` | — |
| `kb/_program_sequence_ppm.py` | workflows: `program-sequence-ppm.yml` | — |
| `kb/_program_source_census.py` | workflows: `program-source-census.yml` | — |
| `kb/_publish_college_briefing.py` | workflows: `college-briefing-publish.yml` | — |
| `kb/_receipt_store.py` | workflows: `program-requirements-college.yml`, `receipt-slim.yml` | — |
| `kb/_rekey_kb_curation_supabase.py` | workflows: `supabase-rekey.yml` | — |
| `kb/_request_evidence_scores.py` | workflows: `typesafe-smoke.yml` | — |
| `kb/_row_audit.py` | workflows: `commons-data-main.yml`, `daily-dashboard.yml`, `overmerge-apply.yml`, `phase-1e-apply.yml` | — |
| `kb/_row_audit_prune.py` | workflows: `daily-dashboard.yml`, `receipt-slim.yml` | — |
| `kb/_second_reader.py` | workflows: `second-reader.yml` | — |
| `kb/_simple_syllabus_read.py` | workflows: `simple-syllabus-read.yml` | — |
| `kb/_sister_outcomes.py` | workflows: `cer-procedures.yml` | — |
| `kb/_statewide_subject_codes.py` | workflows: `daily-dashboard.yml` | — |
| `kb/_stray_code_rescore.py` | workflows: `daily-dashboard.yml` | — |
| `kb/_subj4_apply.py` | workflows: `phase-1e-apply.yml` | — |
| `kb/_subj4_apply_supabase.py` | workflows: `phase-1e-apply.yml` | — |
| `kb/_subj4_dryrun.py` | workflows: `phase-1e-apply.yml`, `phase-1e-sync.yml` | — |
| `kb/_subject_sources.py` | workflows: `daily-dashboard.yml` | — |
| `kb/_suggest_unclassified.py` | workflows: `daily-dashboard.yml` | — |
| `kb/_sweep_exhibit_titles.py` | workflows: `cer-procedures.yml`, `daily-dashboard.yml` | — |
| `kb/_sync_college_courses.py` | workflows: `credential-catalog-sync.yml` | — |
| `kb/_sync_cos_certifications.py` | workflows: `cos-authority-sync.yml` | — |
| `kb/_sync_credential_catalog.py` | workflows: `credential-catalog-sync.yml` | — |
| `kb/_sync_credential_recs.py` | workflows: `credential-catalog-sync.yml` | — |
| `kb/_sync_map_custom_reports.py` | workflows: `map-custom-report-load.yml` | — |
| `kb/_sync_moc_crosswalk.py` | workflows: `moc-crosswalk-sync.yml` | — |
| `kb/_sync_peer_articulations.py` | workflows: `credential-catalog-sync.yml` | — |
| `kb/_sync_program_checked.py` | workflows: `daily-dashboard.yml` | — |
| `kb/_sync_subject_decisions.py` | workflows: `daily-dashboard.yml` | — |
| `kb/_test_workplan_current_hybrid.py` | workflows: `js-tests.yml` | — |
| `kb/_typesafe_cr_trial.py` | workflows: `typesafe-smoke.yml` | — |
| `kb/_typesafe_smoke.py` | workflows: `typesafe-smoke.yml` | — |
| `kb/_vcccd_course_search_read.py` | workflows: `vcccd-course-search-read.yml` | — |
| `kb/_verify_map_exhibit_links.py` | workflows: `daily-dashboard.yml` | — |
| `kb/_xai_smoke.py` | workflows: `xai-smoke.yml` | — |
| `kb/agab_remint_out/<date>/alias_map.json` | scripts: `kb/alias_chain.py` | — |
| `kb/agri_family_remint_out/<date>/alias_map.json` | scripts: `kb/alias_chain.py` | — |
| `kb/alignment_remint_out/2026-11-28/kb_curation_rows.json` | scripts: `kb/_alignment_remint_apply.py` | — |
| `kb/alignment_remint_out/<date>/alias_map.json` | scripts: `kb/_build_cid_pattern_folds.py`, `kb/_subject_unfold.py`, `kb/alias_chain.py` | — |
| `kb/anchor_rekey_dryrun/plan.json` | scripts: `kb/_anchor_rekey_apply.py` | — |
| `kb/anchor_rekey_out/<date>/alias_map.json` | scripts: `kb/_honors_matcher_recall.py`, `kb/alias_chain.py`, `kb/honors_of.py` | — |
| `kb/athl_remint_out/<date>/alias_map.json` | scripts: `kb/alias_chain.py` | — |
| `kb/authority_recode_out/2026-09-03/ag_classification.json` | scripts: `kb/_authority_recode_dryrun.py` | — |
| `kb/authority_recode_out/2026-09-03/fl_classification.json` | scripts: `kb/_authority_recode_dryrun.py` | — |
| `kb/authority_recode_out/2026-09-03/seed_edits.json` | scripts: `kb/_authority_recode_dryrun.py`, `kb/_zband_retire_dryrun.py` | — |
| `kb/authority_recode_out/<date>/alias_map.json` | scripts: `kb/alias_chain.py` | — |
| `kb/blank_stray_remint_out/<date>/alias_map.json` | scripts: `kb/alias_chain.py` | — |
| `kb/blueprint_rekey_out/<date>/alias_map.json` | scripts: `kb/alias_chain.py` | — |
| `kb/budget_snapshot.json` | scripts: `kb/_load_budget.py` | scripts: `kb/_load_budget.py` · committed by: `daily-dashboard.yml` |
| `kb/caep_descriptions.json` | scripts: `kb/_build_adult_ed_could_adopt.py`, `kb/_build_caep_offerings.py` | — |
| `kb/caep_offerings.json` | scripts: `kb/_build_adult_ed_could_adopt.py`, `kb/_build_caep_offerings.py`, `kb/_build_deck_numbers.py` | — |
| `kb/catalog_framing.json` | tabs: `program-requirements` | — |
| `kb/ccr_cpl_funnel.json` | scripts: `kb/_build_ccr_cpl.py` | — |
| `kb/ccr_curator_precedent.json` | scripts: `kb/_ccr_confidence_score.py` | — |
| `kb/ccr_doubt.json` | scripts: `kb/_build_commons_status.py`, `kb/_ccr_seed_recheck_dryrun.py` | scripts: `kb/_ccr_seed_recheck_dryrun.py` · committed by: `daily-dashboard.yml` |
| `kb/ccr_procedures.json` | scripts: `kb/_ccr_seed_recheck_dryrun.py`, `kb/_content_remint.py`, `kb/_row_audit.py` | — |
| `kb/ccr_seed_recheck_dryrun/verdicts.json` | scripts: `kb/_ccr_seed_recheck_dryrun.py`, `kb/_program_records_read_again.py`, `kb/_row_audit.py` | committed by: `commons-data-main.yml`, `daily-dashboard.yml` |
| `kb/cdc_data_dictionary.json` | scripts: `kb/_build_cdc_sharing.py` | — |
| `kb/cdc_integrations.json` | scripts: `kb/_build_cdc_sharing.py` | — |
| `kb/cer_classified.json` | scripts: `kb/_cer_procedures.py` | scripts: `kb/_cer_procedures.py` · committed by: `cer-procedures.yml` |
| `kb/cer_procedures.json` | tabs: `exhibits` · scripts: `kb/_build_commons_status.py`, `kb/_cer_procedures.py` | — |
| `kb/cer_procedures_out/latest.json` | tabs: `exhibits` · scripts: `kb/_build_commons_status.py`, `kb/_build_exhibits_review.py` | committed by: `cer-procedures.yml` |
| `kb/cer_procedures_out/saved` | none found | committed by: `cer-procedures.yml` |
| `kb/cer_procedures_out/saved/saved_*.json` | scripts: `kb/_build_commons_status.py` | — |
| `kb/cert_graduate_first.json` | scripts: `kb/_cert_fields.py` | — |
| `kb/cid_articulation_joins.json` | scripts: `excel_to_dashboard.py`, `kb/_acct_repoint_dryrun.py`, `kb/_apply_cid_claim_holds.py`, `kb/_audit_cid_claims.py`, `kb/_audit_group_followers.py`, `kb/_desc_consolidation_dryrun.py`, `kb/_join_cid_articulations.py`, `kb/_mapped_remint.py`, `kb/_reclustering_s648_dryrun.py`, `kb/_title_consolidation_dryrun.py`, `kb/_two_course_moves.py` | scripts: `kb/_join_cid_articulations.py` |
| `kb/cid_claim_audit.json` | none found | scripts: `kb/_audit_cid_claims.py` · committed by: `daily-dashboard.yml` |
| `kb/coci_articulations.json` | scripts: `excel_to_dashboard.py`, `kb/_acct_repoint_dryrun.py`, `kb/_apply_cid_claim_holds.py`, `kb/_apply_convergence_singletons.py`, `kb/_apply_crossdisc_remint.py`, `kb/_apply_drama_theater_convergence.py`, `kb/_apply_fl_subj4_remint.py`, `kb/_apply_kin_pe_convergence.py`, `kb/_apply_kine_flsp_twin_merge.py`, `kb/_apply_twin_merge_statewide.py`, `kb/_authority_recode_dryrun.py`, `kb/_build_ccr_cpl.py`, `kb/_build_ccr_universe.py`, `kb/_build_cpl_pathway_ccr.py`, `kb/_build_cpl_pathway_membership.py`, `kb/_build_exhibit_repoint_list.py`, `kb/_build_inactive_cards.py`, `kb/_build_left_map.py`, `kb/_build_peer_articulations.py`, `kb/_build_remint_blast_radius.py`, `kb/_build_roep_display.py`, `kb/_build_side_by_side.py`, `kb/_ccr_trail.py`, `kb/_closest_mid.py`, `kb/_cred_rename_apply.py`, `kb/_cred_rename_dryrun.py`, `kb/_cred_rename_undo.py`, `kb/_crossdisc_dryrun.py`, `kb/_detect_cpl_type_dupes.py`, `kb/_eths_remint.py`, `kb/_exhibit_title_spacing.py`, `kb/_fold_unclassified.py`, `kb/_honors_two_row_delete_s652.py`, `kb/_ib_fold_apply.py`, `kb/_identities_rebuild.py`, `kb/_identities_rekey_dryrun.py`, `kb/_kin_pe_pass2.py`, `kb/_mapped_remint.py`, `kb/_merge_candidate_queue.py`, `kb/_merge_credentials.py`, `kb/_overmerge_apply.py`, `kb/_overmerge_dryrun.py`, `kb/_pols_remint.py`, `kb/_reclustering_s648_dryrun.py`, `kb/_remint_apply_articulations.py`, `kb/_retire_stale_titles_4519.py`, `kb/_seed_coci_articulations.py`, `kb/_subj4_apply.py`, `kb/_subj4_dryrun.py`, `kb/_subject_unfold.py`, `kb/_sweep_exhibit_titles.py`, `kb/_two_course_moves.py`, `kb/_uc_cur_zscheme_dryrun.py`, `kb/_verify_prescriptive_join.py`, `kb/_verify_students_served.py`, `kb/_zband_retire_dryrun.py`, `kb/exhibit_blocker_rules.py`, `kb/exhibit_name_check.py` | scripts: `kb/_apply_cid_claim_holds.py`, `kb/_apply_fl_subj4_remint.py`, `kb/_fold_unclassified.py`, `kb/_identities_rebuild.py`, `kb/_pols_remint.py`, `kb/_remint_apply_articulations.py`, `kb/_seed_coci_articulations.py` · committed by: `cred-pairs-apply.yml`, `cred-rename-apply.yml`, `daily-dashboard.yml`, `overmerge-apply.yml`, `phase-1e-apply.yml` |
| `kb/coci_closest_mid.json` | tabs: `coci-lookup` · scripts: `kb/_assign_from_panel_dryrun.py`, `kb/_closest_mid.py`, `kb/_pile_mint_dryrun.py` | committed by: `daily-dashboard.yml` |
| `kb/coci_curation.json` | scripts: `excel_to_dashboard.py`, `kb/_analyze_official_fold_evidence.py`, `kb/_apply_convergence_singletons.py`, `kb/_apply_curation.py`, `kb/_apply_drama_theater_convergence.py`, `kb/_apply_fl_subj4_remint.py`, `kb/_apply_kin_pe_convergence.py`, `kb/_apply_kine_flsp_twin_merge.py`, `kb/_apply_twin_merge_statewide.py`, `kb/_assign_from_panel_dryrun.py`, `kb/_athl_fitness_merge_curation.py`, `kb/_authority_recode_dryrun.py`, `kb/_auto_merge_worklist.py`, `kb/_build_coci_lookup.py`, `kb/_build_commons_status.py`, `kb/_build_esl_fold_preview.py`, `kb/_build_esl_fold_spotcheck.py`, `kb/_build_inactive_cards.py`, `kb/_build_not_applicable.py`, `kb/_build_remint_blast_radius.py`, `kb/_build_retired_cards.py`, `kb/_build_side_by_side.py`, `kb/_ccr_confidence_score.py`, `kb/_ccr_seed_confirm_apply.py`, `kb/_ccr_seed_recheck_dryrun.py`, `kb/_closest_mid.py`, `kb/_content_remint.py`, `kb/_desc_consolidation_dryrun.py`, `kb/_esl_package_actionable.py`, `kb/_esl_package_apply.py`, `kb/_eths_remint.py`, `kb/_flags.py`, `kb/_honors_followups_s652.py`, `kb/_honors_matcher_recall.py`, `kb/_honors_of_s653_dryrun.py`, `kb/_honors_two_row_delete_s652.py`, `kb/_hs_title_fold.py`, `kb/_identities_rebuild.py`, `kb/_infer_disciplines.py`, `kb/_infer_disciplines_from_desc.py`, `kb/_infer_disciplines_from_top.py`, `kb/_infer_disciplines_from_top_division.py`, `kb/_kin_pe_pass2.py`, `kb/_mapped_remint.py`, `kb/_merge_candidate_queue.py`, `kb/_mid_titles.py`, `kb/_mq_title5_rename.py`, `kb/_overmerge_apply.py`, `kb/_pols_remint.py`, `kb/_reclustering_s648_apply.py`, `kb/_reclustering_s648_dryrun.py`, `kb/_reclustering_s649.py`, `kb/_remint_dryrun.py`, `kb/_row_audit.py`, `kb/_seed_authority_codes.py`, `kb/_subj4_apply.py`, `kb/_subj4_dryrun.py`, `kb/_subject_unfold.py`, `kb/_title_consolidation_dryrun.py`, `kb/_two_course_moves.py`, `kb/_uc_cur_zscheme_apply.py`, `kb/_uc_cur_zscheme_dryrun.py`, `kb/_zband_retire_dryrun.py`, `kb/curator_label.py` | scripts: `kb/_apply_curation.py`, `kb/_apply_fl_subj4_remint.py`, `kb/_assign_from_panel_dryrun.py`, `kb/_athl_fitness_merge_curation.py`, `kb/_honors_followups_s652.py`, `kb/_honors_two_row_delete_s652.py`, `kb/_hs_title_fold.py`, `kb/_pols_remint.py`, `kb/_uc_cur_zscheme_apply.py` · committed by: `daily-dashboard.yml`, `overmerge-apply.yml`, `phase-1e-apply.yml` |
| `kb/coci_duplicate_control_numbers.json` | scripts: `excel_to_dashboard.py`, `kb/_two_course_moves.py` | committed by: `daily-dashboard.yml` |
| `kb/coci_false_college_rows_dropped.json` | scripts: `excel_to_dashboard.py`, `kb/_collect_hunts.py`, `kb/_two_course_moves.py` | committed by: `daily-dashboard.yml` |
| `kb/coci_inactive_cards.json` | scripts: `kb/_acct_repoint_dryrun.py`, `kb/_build_inactive_cards.py`, `kb/_flags.py`, `kb/_mapped_remint.py` | committed by: `daily-dashboard.yml` |
| `kb/coci_minted_courses.json` | scripts: `excel_to_dashboard.py`, `kb/_alignment_remint_apply.py`, `kb/_analyze_official_fold_evidence.py`, `kb/_analyze_witness_kinship.py`, `kb/_anchor_rekey_apply.py`, `kb/_anchor_rekey_dryrun.py`, `kb/_apply_crossdisc_remint.py`, `kb/_apply_csr_subjects_audit_s776.py`, `kb/_apply_drama_theater_convergence.py`, `kb/_apply_fl_subj4_remint.py`, `kb/_apply_kin_pe_convergence.py`, `kb/_apply_kine_flsp_twin_merge.py`, `kb/_apply_minted_codes_s749.py`, `kb/_apply_twin_merge_statewide.py`, `kb/_athl_fitness_merge_curation.py`, `kb/_audit_subject_map.py`, `kb/_authority_recode_dryrun.py`, `kb/_build_commons_status.py`, `kb/_build_cpl_pathway_ccr.py`, `kb/_build_cpl_pathway_membership.py`, `kb/_build_discipline_local_courses.py`, `kb/_build_inactive_cards.py`, `kb/_build_not_applicable.py`, `kb/_build_roep_display.py`, `kb/_build_side_by_side.py`, `kb/_card_descriptions.py`, `kb/_ccr_confidence_apply.py`, `kb/_ccr_confidence_score.py`, `kb/_ccr_seed_confirm_apply.py`, `kb/_ccr_seed_recheck_dryrun.py`, `kb/_ccr_trail.py`, `kb/_crossdisc_dryrun.py`, `kb/_csr_propose_codes.py`, `kb/_csr_stray_triage.py`, `kb/_csr_trail.py`, `kb/_desc_consolidation_dryrun.py`, `kb/_disciplines_to_confirm.py`, `kb/_esl_package_dryrun.py`, `kb/_eths_remint.py`, `kb/_fl_subj4_dryrun.py`, `kb/_honors_of_s653_dryrun.py`, `kb/_honors_two_row_delete_s652.py`, `kb/_hs_title_fold.py`, `kb/_identities_rebuild.py`, `kb/_identities_rekey_dryrun.py`, `kb/_infer_disciplines_from_desc.py`, `kb/_infer_disciplines_from_top.py`, `kb/_infer_disciplines_from_top_division.py`, `kb/_jev_adjudicate.py`, `kb/_jev_agri_families.py`, `kb/_join_credit_status.py`, `kb/_join_cte_from_top.py`, `kb/_kin_pe_pass2.py`, `kb/_mapped_remint.py`, `kb/_mid_titles.py`, `kb/_mq_title5_rename.py`, `kb/_mq_view.py`, `kb/_normalize_common_titles.py`, `kb/_outline_hunt.py`, `kb/_overmerge_apply.py`, `kb/_overmerge_dryrun.py`, `kb/_pile_mint_dryrun.py`, `kb/_pols_remint.py`, `kb/_reclustering_s648_dryrun.py`, `kb/_rekey_promotions.py`, `kb/_remint_apply.py`, `kb/_remint_apply_articulations.py`, `kb/_remint_dryrun.py`, `kb/_row_audit.py`, `kb/_seed_authority_codes.py`, `kb/_seed_canonical_subj4.py`, `kb/_seed_coci_articulations.py`, `kb/_seed_coci_minted_mids.py`, `kb/_seed_coci_unified_courses.py`, `kb/_similar_family_dryrun.py`, `kb/_statewide_subject_codes.py`, `kb/_subj4_apply.py`, `kb/_subj4_dryrun.py`, `kb/_subject_unfold.py`, `kb/_sug_segment_dryrun.py`, `kb/_suggest_unclassified.py`, `kb/_synonym_candidate_dryrun.py`, `kb/_title_consolidation_dryrun.py`, `kb/_top_fold_gate_dryrun.py`, `kb/_two_course_moves.py`, `kb/_uc_cur_zscheme_dryrun.py`, `kb/_zband_retire_dryrun.py`, `kb/honors_of.py` | scripts: `kb/_apply_crossdisc_remint.py`, `kb/_apply_fl_subj4_remint.py`, `kb/_infer_disciplines.py`, `kb/_pols_remint.py` · committed by: `commons-data-main.yml`, `overmerge-apply.yml`, `phase-1e-apply.yml` |
| `kb/coci_minted_memberships.json` | scripts: `excel_to_dashboard.py`, `kb/_analyze_official_fold_evidence.py`, `kb/_apply_crossdisc_remint.py`, `kb/_apply_drama_theater_convergence.py`, `kb/_apply_fl_subj4_remint.py`, `kb/_apply_kin_pe_convergence.py`, `kb/_apply_kine_flsp_twin_merge.py`, `kb/_apply_twin_merge_statewide.py`, `kb/_audit_subject_map.py`, `kb/_authority_recode_dryrun.py`, `kb/_build_commons_status.py`, `kb/_build_cpl_pathway_ccr.py`, `kb/_build_cpl_pathway_membership.py`, `kb/_build_discipline_local_courses.py`, `kb/_build_esl_fold_spotcheck.py`, `kb/_build_inactive_cards.py`, `kb/_build_noncredit_mirror_pairs.py`, `kb/_build_remint_blast_radius.py`, `kb/_build_retired_cards.py`, `kb/_build_side_by_side.py`, `kb/_card_descriptions.py`, `kb/_ccr_confidence_score.py`, `kb/_ccr_seed_confirm_apply.py`, `kb/_ccr_seed_recheck_dryrun.py`, `kb/_ccr_trail.py`, `kb/_csr_stray_triage.py`, `kb/_desc_consolidation_dryrun.py`, `kb/_detect_crnc_mirrors.py`, `kb/_disciplines_to_confirm.py`, `kb/_esl_ladder_relevel_dryrun.py`, `kb/_esl_new_identities_dryrun.py`, `kb/_eths_remint.py`, `kb/_fl_subj4_dryrun.py`, `kb/_identities_rebuild.py`, `kb/_infer_disciplines.py`, `kb/_jev_adjudicate.py`, `kb/_join_cid_articulations.py`, `kb/_join_credit_status.py`, `kb/_kin_pe_pass2.py`, `kb/_mapped_remint.py`, `kb/_overmerge_apply.py`, `kb/_overmerge_dryrun.py`, `kb/_pile_mint_dryrun.py`, `kb/_pols_remint.py`, `kb/_reclustering_s648_dryrun.py`, `kb/_rekey_crnc_mirrors.py`, `kb/_rekey_promotions.py`, `kb/_remint_apply.py`, `kb/_remint_apply_articulations.py`, `kb/_row_audit.py`, `kb/_scope_remint_dryrun.py`, `kb/_seed_canonical_subj4.py`, `kb/_seed_coci_articulations.py`, `kb/_seed_coci_minted_mids.py`, `kb/_subj4_apply.py`, `kb/_subj4_dryrun.py`, `kb/_subject_unfold.py`, `kb/_title_consolidation_dryrun.py`, `kb/_two_course_moves.py`, `kb/_uc_cur_promote.py`, `kb/_verify_prescriptive_join.py`, `kb/_zband_retire_apply.py`, `kb/course_list.py` | scripts: `kb/_apply_crossdisc_remint.py`, `kb/_apply_fl_subj4_remint.py`, `kb/_pols_remint.py` · committed by: `overmerge-apply.yml`, `phase-1e-apply.yml` |
| `kb/coci_minted_singletons.json` | scripts: `excel_to_dashboard.py`, `kb/_alignment_remint_apply.py`, `kb/_analyze_official_fold_evidence.py`, `kb/_analyze_witness_kinship.py`, `kb/_anchor_rekey_apply.py`, `kb/_anchor_rekey_dryrun.py`, `kb/_apply_convergence_singletons.py`, `kb/_apply_crossdisc_remint.py`, `kb/_apply_csr_subjects_audit_s776.py`, `kb/_apply_fl_subj4_remint.py`, `kb/_apply_minted_codes_s749.py`, `kb/_audit_subject_map.py`, `kb/_authority_recode_dryrun.py`, `kb/_build_discipline_local_courses.py`, `kb/_build_esl_fold_spotcheck.py`, `kb/_build_inactive_cards.py`, `kb/_build_not_applicable.py`, `kb/_build_side_by_side.py`, `kb/_card_descriptions.py`, `kb/_ccr_confidence_score.py`, `kb/_ccr_seed_confirm_apply.py`, `kb/_ccr_seed_recheck_dryrun.py`, `kb/_ccr_trail.py`, `kb/_crossdisc_dryrun.py`, `kb/_csr_propose_codes.py`, `kb/_csr_stray_triage.py`, `kb/_csr_trail.py`, `kb/_esl_ladder_relevel_dryrun.py`, `kb/_esl_package_dryrun.py`, `kb/_eths_remint.py`, `kb/_fl_subj4_dryrun.py`, `kb/_honors_of_s653_dryrun.py`, `kb/_honors_two_row_delete_s652.py`, `kb/_hs_title_fold.py`, `kb/_identities_rebuild.py`, `kb/_identities_rekey_dryrun.py`, `kb/_infer_disciplines_from_desc.py`, `kb/_infer_disciplines_from_top.py`, `kb/_infer_disciplines_from_top_division.py`, `kb/_jev_agri_families.py`, `kb/_join_cid_articulations.py`, `kb/_join_credit_status.py`, `kb/_join_cte_from_top.py`, `kb/_kin_pe_pass2.py`, `kb/_mapped_remint.py`, `kb/_mq_title5_rename.py`, `kb/_normalize_common_titles.py`, `kb/_overmerge_apply.py`, `kb/_overmerge_dryrun.py`, `kb/_pile_mint_dryrun.py`, `kb/_pols_remint.py`, `kb/_reclustering_s648_dryrun.py`, `kb/_rekey_promotions.py`, `kb/_remint_apply.py`, `kb/_remint_apply_articulations.py`, `kb/_remint_dryrun.py`, `kb/_row_audit.py`, `kb/_seed_authority_codes.py`, `kb/_seed_canonical_subj4.py`, `kb/_seed_coci_articulations.py`, `kb/_seed_coci_minted_mids.py`, `kb/_seed_coci_unified_courses.py`, `kb/_similar_family_dryrun.py`, `kb/_subj4_apply.py`, `kb/_subj4_dryrun.py`, `kb/_subject_unfold.py`, `kb/_sug_segment_dryrun.py`, `kb/_synonym_candidate_dryrun.py`, `kb/_title_consolidation_dryrun.py`, `kb/_top_fold_gate_dryrun.py`, `kb/_two_course_moves.py`, `kb/_uc_cur_zscheme_dryrun.py`, `kb/_zband_retire_dryrun.py`, `kb/course_list.py`, `kb/honors_of.py` | scripts: `kb/_apply_crossdisc_remint.py`, `kb/_apply_fl_subj4_remint.py`, `kb/_infer_disciplines.py`, `kb/_pols_remint.py` · committed by: `overmerge-apply.yml`, `phase-1e-apply.yml` |
| `kb/coci_not_applicable.json` | tabs: `coci-lookup` · scripts: `kb/_build_exhibits_review.py`, `kb/_build_not_applicable.py`, `kb/_closest_mid.py`, `kb/_flags.py`, `kb/_mapped_remint.py`, `kb/_pile_mint_dryrun.py`, `kb/_stray_code_remint.py` | committed by: `daily-dashboard.yml` |
| `kb/coci_retired_cards.json` | scripts: `kb/_build_retired_cards.py`, `kb/_flags.py`, `kb/_mapped_remint.py` | committed by: `daily-dashboard.yml` |
| `kb/coci_title_corrections.json` | scripts: `excel_to_dashboard.py`, `kb/_two_course_moves.py` | scripts: `excel_to_dashboard.py` · committed by: `daily-dashboard.yml` |
| `kb/coci_unified_courses.json` | scripts: `excel_to_dashboard.py`, `kb/_course_subject_moves.py`, `kb/_infer_disciplines_from_desc.py`, `kb/_infer_disciplines_from_top.py`, `kb/_infer_disciplines_from_top_division.py`, `kb/_overmerge_apply.py`, `kb/_overmerge_dryrun.py`, `kb/_remint_apply_clusters.py`, `kb/_seed_coci_unified_courses.py`, `kb/_subj4_dryrun.py` | scripts: `kb/_infer_disciplines.py`, `kb/_remint_apply_clusters.py`, `kb/_seed_coci_unified_courses.py` · committed by: `overmerge-apply.yml`, `phase-1e-apply.yml` |
| `kb/college_reads/<plan>.json` | scripts: `kb/_program_piles_s741.py`, `kb/_program_piles_s742.py` | — |
| `kb/college_reads/laccd_schedule_subjects.json` | scripts: `kb/_laccd_schedule_subjects.py` | — |
| `kb/college_reads/s730_elumen_own_page.json` | scripts: `kb/_elumen_own_page_s730.py` | — |
| `kb/college_reads/s740_piles_sbcc_figures.json` | scripts: `kb/_program_piles_s748_sbcc.py` | — |
| `kb/college_reads/s740_piles_shasta_sections.json` | scripts: `kb/_program_piles_s741_shasta.py` | — |
| `kb/college_reads/s741_piles_orange_coast_figures.json` | scripts: `kb/_program_piles_s741_orangecoast.py`, `kb/_program_piles_s748_orangecoast.py` | — |
| `kb/college_reads/s742_piles_gavilan_liberal_arts.json` | scripts: `kb/_program_piles_s742_gavilan.py` | — |
| `kb/college_reads/s748_piles_east_los_angeles_environmental.json` | scripts: `kb/_program_piles_s748_ela.py` | — |
| `kb/college_short_names.json` | scripts: `chatbox/build_coci_offerings.py`, `funding/_build_funding_ess.py`, `funding/_build_funding_performance.py`, `kb/_apply_college_short_names.py`, `kb/_build_adopt_page.py`, `kb/_build_college_identity_crosswalk.py`, `kb/_build_domain_cpl_crosswalk.py`, `kb/_build_program_ladders.py`, `kb/_build_regional_cpl_opportunity.py`, `kb/_seed_college_short_names.py`, `tmc/_build_college_adts.py` | scripts: `kb/_seed_college_short_names.py` · committed by: `daily-dashboard.yml` |
| `kb/common_courses.json` | scripts: `excel_to_dashboard.py`, `kb/_add_descriptions.py`, `kb/_anchor_rekey_apply.py`, `kb/_anchor_rekey_dryrun.py`, `kb/_csr_trail.py`, `kb/_curation_01.py`, `kb/_row_audit.py`, `kb/_seed_coci_minted_mids.py`, `kb/_zband_retire_dryrun.py` | scripts: `kb/_add_descriptions.py`, `kb/_anchor_rekey_apply.py`, `kb/_seed_cx_common_courses.py` |
| `kb/common_courses_era.json` | scripts: `kb/_anchor_rekey_apply.py`, `kb/_anchor_rekey_dryrun.py` | — |
| `kb/contacts_harvest` | none found | committed by: `college-contacts-harvest.yml` |
| `kb/contacts_harvest_seeds.json` | scripts: `kb/_college_contacts_harvest.py` | — |
| `kb/content_remint_out/*/live_disciplines_read.txt` | scripts: `kb/_content_remint.py` | — |
| `kb/content_remint_out/*/plan.json` | scripts: `kb/_disciplines_to_confirm.py` | — |
| `kb/content_remint_out/2026-12-18/live_disciplines_read.txt` | scripts: `kb/_content_remint_apply.py` | — |
| `kb/content_remint_out/<date>/apply/alias_map.json` | scripts: `kb/alias_chain.py` | — |
| `kb/content_remint_out/approved_splits.json` | scripts: `kb/_content_remint.py` | — |
| `kb/content_remint_out/handoff_batch1_ids.json` | scripts: `kb/_content_remint.py`, `kb/_content_remint_apply.py` | — |
| `kb/convergence_singletons_out/<date>/alias_map.json` | scripts: `kb/alias_chain.py` | — |
| `kb/cor_routes.json` | scripts: `kb/_cor_still_needed.py`, `kb/cor_route_templates.py`, `scripts/next_slo_colleges.py` | — |
| `kb/cos_match_out` | none found | committed by: `cos-authority-sync.yml` |
| `kb/cos_matches.json` | scripts: `kb/_match_cos_authority.py` | committed by: `cos-authority-sync.yml` |
| `kb/course_crosswalk.json` | scripts: `kb/_anchor_rekey_apply.py`, `kb/_curation_01.py`, `kb/_esl_package_dryrun.py`, `kb/_zband_retire_dryrun.py` | scripts: `kb/_anchor_rekey_apply.py`, `kb/_seed_cx_common_courses.py` |
| `kb/course_outcomes` | none found | committed by: `course-outcomes-read.yml`, `simple-syllabus-read.yml`, `vcccd-course-search-read.yml` |
| `kb/course_outcomes/*/read*.json` | scripts: `kb/_outline_read_state.py` | — |
| `kb/course_outcomes/*/read_*.json` | scripts: `kb/_build_commons_status.py` | — |
| `kb/course_outcomes/ccsf_recall.json` | scripts: `kb/_course_outcomes_read.py` | — |
| `kb/course_outcomes/citrus_recall.json` | scripts: `kb/_course_outcomes_read.py` | — |
| `kb/course_outcomes/elumen_deanza/code_rekey_plan_s781n.json` | scripts: `kb/_mid_outcomes_compare.py` | — |
| `kb/course_outcomes/gavilan_recall.json` | scripts: `kb/_course_outcomes_read.py` | — |
| `kb/course_outcomes/grok_*` | none found | committed by: `cor-wave-intake.yml` |
| `kb/course_outcomes/hartnell_handover/hartnell_cor.csv` | scripts: `kb/course_outcomes/hartnell_handover/parse_hartnell_cor.py` | scripts: `kb/course_outcomes/hartnell_handover/parse_hartnell_cor.py` |
| `kb/course_outcomes/irvine_valley_recall.json` | scripts: `kb/_course_outcomes_read.py` | — |
| `kb/course_outcomes/madera_recall.json` | scripts: `kb/_course_outcomes_read.py` | — |
| `kb/course_outcomes/monterey_peninsula_handover/mpc_cor.csv` | none found | scripts: `kb/course_outcomes/monterey_peninsula_handover/parse_mpc_cor.py` |
| `kb/course_outcomes/mtsac/read_44710704435_p*of5.json` | scripts: `kb/_mtsac_webcms_convert.py` | — |
| `kb/course_outcomes/mtsac_recall.json` | scripts: `kb/_course_outcomes_read.py` | — |
| `kb/course_outcomes/peralta_recall.json` | scripts: `kb/_course_outcomes_read.py` | — |
| `kb/course_outcomes/queue.json` | scripts: `kb/_build_commons_data_status.py`, `kb/_collect_hunts.py` | — |
| `kb/course_outcomes/rio_hondo_recall.json` | scripts: `kb/_course_outcomes_read.py` | — |
| `kb/course_outcomes/saddleback_recall.json` | scripts: `kb/_course_outcomes_read.py` | — |
| `kb/course_outcomes/trial_52541301317/reports.json` | scripts: `kb/_course_outcomes_cerritos.py` | — |
| `kb/course_outline_census` | none found | committed by: `course-outline-census.yml` |
| `kb/course_outline_index` | none found | committed by: `course-outline-index.yml` |
| `kb/course_outline_index/index_<run>.json` | scripts: `kb/_course_outcomes_read.py` | — |
| `kb/courses_list_night.py` | workflows: `daily-dashboard.yml` | — |
| `kb/cpl_ai/exhibit_join.json` | tabs: `exhibits` · scripts: `kb/_build_adopt_page.py`, `kb/_build_cpl_ai_join.py` | scripts: `kb/_build_cpl_ai_join.py` · committed by: `cred-pairs-apply.yml`, `cred-rename-apply.yml` |
| `kb/cpl_ai/hosted/index.json` | tabs: `exhibits` · scripts: `kb/_build_adopt_page.py` | — |
| `kb/cpl_ai/pairs.json` | tabs: `program-requirements` · scripts: `kb/_build_cpl_ai.py` | — |
| `kb/cr_reference_worklist.json` | scripts: `kb/_build_commons_status.py`, `kb/_build_cr_reference.py`, `kb/_build_deck_numbers.py`, `kb/_build_left_map.py`, `kb/_jev_adjudicate.py`, `kb/_retire_stale_titles_4519.py`, `kb/_typesafe_cr_trial.py`, `scripts/build_cr_list_preview.py` | scripts: `kb/_build_cr_reference.py` · committed by: `daily-dashboard.yml` |
| `kb/cred_rename_dryrun` | none found | committed by: `cred-rename-apply.yml` |
| `kb/cred_rename_dryrun/alias_map.json` | workflows: `cred-rename-apply.yml` | committed by: `daily-dashboard.yml` |
| `kb/cred_rename_dryrun/collisions.json` | scripts: `kb/_exhibit_reanalysis_checks.py` | committed by: `daily-dashboard.yml` |
| `kb/cred_rename_dryrun/report.md` | none found | committed by: `daily-dashboard.yml` |
| `kb/cred_rename_out` | none found | committed by: `cred-pairs-apply.yml`, `cred-rename-apply.yml` |
| `kb/cred_rename_out/2026-12-15-pairs/pair_report.json` | scripts: `kb/_cred_rename_apply.py` | — |
| `kb/cred_rename_out/2026-12-15-pairs/pair_undo.json` | scripts: `kb/_cred_rename_apply.py`, `kb/exhibit_name_check.py` | — |
| `kb/credential_aliases.py` | workflows: `cred-pairs-apply.yml`, `cred-rename-apply.yml`, `daily-dashboard.yml`, `js-tests.yml` | — |
| `kb/credential_merges.json` | scripts: `kb/_clep_fold_apply.py`, `kb/_ib_fold_apply.py`, `kb/_merge_credentials.py`, `kb/curator_label.py` | — |
| `kb/credential_merges_out/2026-11-01/clep_kb_curation_update_receipt.json` | none found | scripts: `kb/_clep_fold_apply.py` |
| `kb/credential_merges_out/2026-11-01/ib_fold_receipt.json` | none found | scripts: `kb/_ib_fold_apply.py` |
| `kb/credential_merges_out/2026-11-01/ib_kb_curation_update_receipt.json` | scripts: `kb/_ib_fold_apply.py` | — |
| `kb/credential_review_overlay.json` | scripts: `excel_to_dashboard.py`, `kb/_apply_credential_review.py`, `kb/_build_exhibit_repoint_list.py`, `kb/_build_exhibits_related.py`, `kb/_build_exhibits_review.py`, `kb/_build_sheet181_rename_plan.py`, `kb/_build_standards_rename_plan.py`, `kb/_cred_rename_apply.py`, `kb/_cred_rename_dryrun.py`, `kb/_fold_unclassified.py`, `kb/curator_label.py`, `kb/exhibit_blocker_rules.py` | committed by: `cred-pairs-apply.yml`, `cred-rename-apply.yml`, `daily-dashboard.yml` |
| `kb/credential_title_moves.json` | scripts: `kb/_build_commons_status.py`, `kb/credential_aliases.py` | committed by: `cred-pairs-apply.yml`, `cred-rename-apply.yml`, `daily-dashboard.yml` |
| `kb/credentials.json` | scripts: `excel_to_dashboard.py`, `kb/_apply_credential_review.py`, `kb/_audit_exhibits.py`, `kb/_build_agency_issuers.py`, `kb/_build_commons_status.py`, `kb/_build_cpl_ai_join.py`, `kb/_build_exhibit_common_titles_delta_plan.py`, `kb/_build_exhibit_common_titles_plan.py`, `kb/_build_exhibit_repoint_list.py`, `kb/_build_exhibits_related.py`, `kb/_build_exhibits_review.py`, `kb/_build_it_ai_credential_catalog.py`, `kb/_build_program_certs.py`, `kb/_build_sheet181_rename_plan.py`, `kb/_build_standards_rename_plan.py`, `kb/_cer_procedures.py`, `kb/_clep_fold_apply.py`, `kb/_cred_rename_apply.py`, `kb/_cred_rename_dryrun.py`, `kb/_cred_rename_undo.py`, `kb/_curation_credentials_01.py`, `kb/_detect_cpl_type_dupes.py`, `kb/_eacr_dryrun.py`, `kb/_exhibit_common_subjects_load.py`, `kb/_family_tag_apply.py`, `kb/_flag_hinky_exhibits.py`, `kb/_fold_unclassified.py`, `kb/_ib_fold_apply.py`, `kb/_match_cos_authority.py`, `kb/_merge_credentials.py`, `kb/_preseed_unclassified.py`, `kb/_seed_coci_articulations.py`, `kb/_sweep_exhibit_titles.py`, `kb/_verify_issuer_preseed.py`, `kb/classify_exhibits.py`, `kb/credential_aliases.py`, `kb/curator_label.py`, `kb/exhibit_blocker_rules.py`, `kb/exhibit_name_check.py`, `kb/slash_titles.py` | scripts: `kb/_curation_credentials_01.py`, `kb/_fold_unclassified.py`, `kb/_match_cos_authority.py`, `kb/_seed_top50.py` · committed by: `cred-pairs-apply.yml`, `cred-rename-apply.yml`, `daily-dashboard.yml` |
| `kb/credentials_retired.json` | scripts: `kb/_cred_rename_apply.py` | committed by: `cred-pairs-apply.yml` |
| `kb/crnc_mirrors.json` | scripts: `excel_to_dashboard.py`, `kb/_acct_repoint_dryrun.py`, `kb/_alignment_remint_dryrun.py`, `kb/_build_noncredit_mirror_pairs.py`, `kb/_course_subject_moves.py`, `kb/_detect_crnc_mirrors.py`, `kb/_reclustering_s648_dryrun.py`, `kb/_rekey_crnc_mirrors.py` | — |
| `kb/crossdisc_out/alias_map.json` | scripts: `kb/alias_chain.py` | — |
| `kb/csr_out/confirm` | none found | committed by: `csr-confirm.yml` |
| `kb/csr_out/confirm/confirmed_*.json` | scripts: `kb/_build_commons_status.py` | — |
| `kb/csr_out/latest.json` | scripts: `kb/_build_commons_status.py`, `kb/_stray_code_remint.py` | committed by: `daily-dashboard.yml` |
| `kb/csr_out/stray_triage.json` | none found | scripts: `kb/_csr_stray_triage.py` |
| `kb/csr_out/stray_triage.md` | none found | scripts: `kb/_csr_stray_triage.py` |
| `kb/csr_procedures.json` | scripts: `kb/_build_commons_status.py` | — |
| `kb/curator_label.py` | workflows: `daily-dashboard.yml` | — |
| `kb/dashboard_config.json` | scripts: `excel_to_dashboard.py` | — |
| `kb/delta_offering_map.json` | scripts: `kb/_score_occupation_matcher.py` | — |
| `kb/dependency_map.json` | tabs: `admin` · scripts: `kb/_reclustering_s648_dryrun.py`, `scripts/ui_pass.py` | committed by: `dependency-map.yml` |
| `kb/desc_consolidation_out/candidates.json` | scripts: `kb/_course_subject_moves.py` | — |
| `kb/discipline_aliases.json` | scripts: `excel_to_dashboard.py`, `kb/_alias_canon.py`, `kb/_alignment_remint_apply.py`, `kb/_alignment_remint_dryrun.py`, `kb/_apply_drama_theater_convergence.py`, `kb/_apply_kin_pe_convergence.py`, `kb/_apply_minted_codes_s749.py`, `kb/_mq_title5_rename.py`, `kb/_mq_view.py`, `kb/_uc_cur_promote.py`, `kb/_zband_retire_apply.py`, `kb/_zband_retire_dryrun.py`, `kb/subject_decisions.py` | scripts: `kb/_apply_minted_codes_s749.py`, `kb/_mq_title5_rename.py` |
| `kb/discipline_blanks_worklist.json` | scripts: `kb/_build_discipline_blanks_worklist.py` | scripts: `kb/_build_discipline_blanks_worklist.py` · committed by: `daily-dashboard.yml` |
| `kb/discipline_canonical_subj4.json` | tabs: `coci-lookup` · scripts: `excel_to_dashboard.py`, `kb/_acct_repoint_dryrun.py`, `kb/_alignment_remint_apply.py`, `kb/_alignment_remint_dryrun.py`, `kb/_anchor_rekey_apply.py`, `kb/_anchor_rekey_dryrun.py`, `kb/_apply_canonical_subj4.py`, `kb/_apply_csr_subjects_audit_s776.py`, `kb/_apply_fl_subj4_remint.py`, `kb/_apply_minted_codes_s749.py`, `kb/_authority_recode_dryrun.py`, `kb/_build_commons_filters.py`, `kb/_build_commons_status.py`, `kb/_build_cr_reference.py`, `kb/_build_deck_numbers.py`, `kb/_build_local_subject_recommendations.py`, `kb/_build_local_subject_titles.py`, `kb/_ccr_confidence_apply.py`, `kb/_content_remint_apply.py`, `kb/_course_subject_moves.py`, `kb/_csr_assign_codes.py`, `kb/_csr_confirm_authority.py`, `kb/_csr_propose_codes.py`, `kb/_csr_trail.py`, `kb/_disciplines_to_confirm.py`, `kb/_exhibit_common_subjects_load.py`, `kb/_exhibit_subject_fill.py`, `kb/_file_courses_dec26.py`, `kb/_file_nc_subject_saves.py`, `kb/_file_subject_decisions.py`, `kb/_file_subjects_college_saves.py`, `kb/_file_subjects_dec16_rulings.py`, `kb/_file_subjects_job6_saves.py`, `kb/_fl_stray_remint.py`, `kb/_jev_next_steps.py`, `kb/_kin_pe_pass2.py`, `kb/_mapped_remint.py`, `kb/_misfile_remint_dryrun.py`, `kb/_misfile_split_list.py`, `kb/_mq_title5_rename.py`, `kb/_mq_view.py`, `kb/_overmerge_dryrun.py`, `kb/_pols_remint.py`, `kb/_reclustering_s648_dryrun.py`, `kb/_scope_remint_dryrun.py`, `kb/_seed_authority_codes.py`, `kb/_seed_canonical_subj4.py`, `kb/_seed_coci_minted_mids.py`, `kb/_subj4_apply.py`, `kb/_subj4_dryrun.py`, `kb/_subject_unfold.py`, `kb/_subjects_list_recode.py`, `kb/_uc_cur_zscheme_dryrun.py`, `kb/_zband_retire_dryrun.py`, `kb/curator_label.py`, `kb/subject_decisions.py` | scripts: `kb/_apply_canonical_subj4.py`, `kb/_apply_csr_subjects_audit_s776.py`, `kb/_apply_fl_subj4_remint.py`, `kb/_apply_minted_codes_s749.py`, `kb/_fl_stray_remint.py`, `kb/_pols_remint.py`, `kb/_seed_authority_codes.py`, `kb/_seed_canonical_subj4.py` · committed by: `daily-dashboard.yml`, `phase-1e-apply.yml`, `phase-1e-sync.yml` |
| `kb/discipline_cpl_rollup.json` | scripts: `excel_to_dashboard.py`, `kb/_build_cpl_by_discipline.py` | committed by: `daily-dashboard.yml` |
| `kb/discipline_inference.json` | scripts: `kb/_audit_subject_map.py`, `kb/_infer_disciplines.py`, `kb/_mq_title5_rename.py`, `kb/_overmerge_dryrun.py`, `kb/_row_audit.py` | — |
| `kb/docket/cases.json` | scripts: `kb/_build_commons_status.py`, `kb/_docket_rulings.py` | — |
| `kb/drafted_descriptions.json` | scripts: `kb/draft_descriptions.py`, `kb/official_descriptions.py` | scripts: `kb/draft_descriptions.py` |
| `kb/drama_theater_out/<date>/alias_map.json` | scripts: `kb/alias_chain.py` | — |
| `kb/eacr_dryrun/unclassified.json` | scripts: `kb/_eacr_dryrun.py` | scripts: `kb/_eacr_dryrun.py` |
| `kb/esl_fold_spotcheck/<date>/worklist.json` | scripts: `kb/_esl_relevel_dryrun.py`, `kb/_esl_sheet_apply_build.py` | — |
| `kb/esl_package_out/2026-07-15/esl_package_plan.json` | none found | scripts: `kb/_esl_package_dryrun.py` |
| `kb/esl_package_out/2026-07-15/esl_package_report.md` | none found | scripts: `kb/_esl_package_dryrun.py` |
| `kb/esl_package_out/2026-08-24/esl_actionable.json` | scripts: `kb/_esl_package_actionable.py` | scripts: `kb/_esl_package_actionable.py` |
| `kb/esl_package_out/2026-08-24/esl_apply_plan.json` | scripts: `kb/_esl_package_apply.py` | scripts: `kb/_esl_package_apply.py` |
| `kb/esl_package_out/<date>/esl_actionable.json` | scripts: `kb/_build_esl_fold_preview.py` | — |
| `kb/esl_package_out/<date>/esl_apply_plan.json` | scripts: `kb/_build_esl_fold_spotcheck.py`, `kb/_esl_new_identities_dryrun.py`, `kb/_esl_relevel_dryrun.py`, `kb/_esl_sheet_apply_build.py` | — |
| `kb/esl_package_out/<date>/esl_package_plan.json` | scripts: `kb/_build_esl_fold_preview.py`, `kb/_build_esl_fold_spotcheck.py`, `kb/_esl_new_identities_dryrun.py`, `kb/_esl_package_actionable.py`, `kb/_esl_package_apply.py`, `kb/_esl_sheet_apply_build.py` | — |
| `kb/esl_relevel_out/<date>/plan.json` | scripts: `kb/_esl_ladder_relevel_dryrun.py` | — |
| `kb/eths_remint_out/<date>/<scope>/alias_map.json` | scripts: `kb/_eths_remint.py` | — |
| `kb/eths_remint_out/<date>/ruled/alias_map.json` | scripts: `kb/alias_chain.py` | — |
| `kb/exhibit_ai_checked.py` | workflows: `daily-dashboard.yml` | — |
| `kb/exhibit_ai_checked_hold.json` | none found | committed by: `daily-dashboard.yml` |
| `kb/exhibit_audit/*.md` | none found | committed by: `daily-dashboard.yml` |
| `kb/exhibit_audit/latest.json` | scripts: `kb/_ap_official_titles.py`, `kb/_build_commons_status.py`, `kb/_build_exhibits_review.py`, `kb/_build_left_map.py`, `kb/_clep_official_titles.py`, `kb/_ib_official_titles.py`, `kb/_retire_stale_titles_4519.py` | committed by: `daily-dashboard.yml` |
| `kb/exhibit_blocker_rules.py` | workflows: `cred-pairs-apply.yml` | — |
| `kb/exhibit_blocker_rules_list.json` | scripts: `kb/exhibit_blocker_rules.py` | scripts: `kb/exhibit_blocker_rules.py` |
| `kb/exhibit_blocker_scope.json` | scripts: `kb/exhibit_blocker_rules.py` | — |
| `kb/exhibit_cert_links.json` | scripts: `kb/_build_exhibit_cert_links.py`, `kb/_build_side_by_side.py`, `kb/_exhibit_subject_fill.py` | scripts: `kb/_build_exhibit_cert_links.py` · committed by: `commons-data-main.yml`, `daily-dashboard.yml` |
| `kb/exhibit_cip_out` | none found | committed by: `cer-procedures.yml` |
| `kb/exhibit_left_map.json` | scripts: `kb/_apply_left_map.py`, `kb/_build_commons_status.py`, `kb/_build_left_map.py`, `kb/_left_map_keep_s814.py`, `kb/_retire_stale_titles_4519.py`, `kb/exhibit_ai_checked.py`, `kb/exhibit_blocker_rules.py` | committed by: `cred-pairs-apply.yml`, `cred-rename-apply.yml`, `daily-dashboard.yml` |
| `kb/exhibit_repoint_list.json` | scripts: `kb/exhibit_blocker_rules.py`, `kb/exhibit_repoint.py` | — |
| `kb/exhibit_side_by_side.json` | scripts: `kb/_build_side_by_side.py`, `kb/_mapped_remint.py` | committed by: `cer-procedures.yml`, `commons-data-main.yml`, `cred-pairs-apply.yml`, `cred-rename-apply.yml`, `daily-dashboard.yml` |
| `kb/exhibit_slo_neighbors.json` | scripts: `kb/_build_exhibit_slo_neighbors.py` | scripts: `kb/_build_exhibit_slo_neighbors.py` · committed by: `daily-dashboard.yml` |
| `kb/exhibit_subject_out` | none found | committed by: `cer-procedures.yml` |
| `kb/exhibit_subject_out/production` | none found | committed by: `exhibit-common-subjects-load.yml` |
| `kb/exhibit_subject_out/worklist.json` | scripts: `kb/_build_commons_status.py` | — |
| `kb/exhibit_title_spacing.json` | scripts: `kb/_exhibit_title_spacing.py` | committed by: `cred-pairs-apply.yml`, `daily-dashboard.yml` |
| `kb/exhibits_adoption.json` | scripts: `kb/_build_adopt_align.py`, `kb/_build_adopt_page.py`, `kb/_build_adult_ed_could_adopt.py`, `kb/_build_deck_bridge.py`, `kb/_build_deck_example.py`, `kb/_build_exhibit_slo_neighbors.py`, `kb/_build_exhibits_review.py`, `kb/_build_program_certs.py`, `kb/_build_roep_display.py`, `kb/_build_side_by_side.py`, `kb/_build_standards_rename_plan.py`, `kb/_exhibit_cip_fill.py`, `kb/_exhibit_subject_fill.py`, `kb/exhibit_name_check.py`, `kb/who_gives_credit.py`, `scripts/next_slo_colleges.py` | committed by: `cer-procedures.yml`, `commons-data-main.yml`, `daily-dashboard.yml` |
| `kb/exhibits_ai_sort.json` | scripts: `kb/_build_exhibit_slo_neighbors.py`, `kb/_build_exhibits_ai_sort.py` | scripts: `kb/_build_exhibits_ai_sort.py` · committed by: `daily-dashboard.yml` |
| `kb/exhibits_reanalysis` | none found | committed by: `typesafe-smoke.yml` |
| `kb/exhibits_related.json` | scripts: `kb/_build_deck_numbers.py`, `kb/_build_exhibits_related.py`, `kb/_cred_rename_apply.py`, `kb/_cred_rename_dryrun.py` | committed by: `cer-procedures.yml`, `daily-dashboard.yml` |
| `kb/exhibits_review.json` | tabs: `exhibits` · scripts: `kb/_build_exhibit_repoint_list.py`, `kb/_build_exhibits_related.py`, `kb/_build_exhibits_review.py`, `kb/_build_side_by_side.py`, `kb/_mid_outcomes_compare.py`, `kb/_sweep_exhibit_titles.py` | committed by: `cer-procedures.yml`, `commons-data-main.yml`, `daily-dashboard.yml` |
| `kb/exhibits_review_courses.json` | scripts: `kb/_build_exhibits_review.py` | committed by: `cer-procedures.yml`, `commons-data-main.yml`, `daily-dashboard.yml` |
| `kb/exhibits_review_subjects.json` | scripts: `kb/_build_exhibits_review.py`, `kb/_mapped_remint.py` | committed by: `cer-procedures.yml`, `commons-data-main.yml`, `daily-dashboard.yml` |
| `kb/exhibits_sweep.json` | tabs: `exhibits` · scripts: `kb/_build_commons_status.py`, `kb/_build_exhibits_related.py`, `kb/_sweep_exhibit_titles.py` | committed by: `cer-procedures.yml`, `daily-dashboard.yml` |
| `kb/fire_electrical_domain_map.json` | scripts: `kb/_build_occupation_cpl_crosswalk.py`, `kb/_build_regional_cpl_opportunity.py` | — |
| `kb/fl_stray_remint_out/<date>/alias_map.json` | scripts: `kb/alias_chain.py` | — |
| `kb/fl_subj4_out/<date>/alias_map.json` | scripts: `kb/alias_chain.py` | — |
| `kb/foreign_language_subj4.json` | scripts: `kb/_authority_recode_dryrun.py`, `kb/_fl_subj4_dryrun.py`, `kb/_subj4_dryrun.py`, `kb/_zband_retire_dryrun.py` | — |
| `kb/forestry_wine_remint_out/<date>-stragglers/alias_map.json` | scripts: `kb/alias_chain.py` | — |
| `kb/forestry_wine_remint_out/<date>/alias_map.json` | scripts: `kb/alias_chain.py` | — |
| `kb/funding_config_edits_out/2026-12-10/cpl_funding_config_436700c4.json` | scripts: `kb/funding_config_edits_out/2026-12-10/build_plan.py`, `kb/funding_config_edits_out/2026-12-12/build_plan.py` | — |
| `kb/funding_config_edits_out/2026-12-10/plan.json` | scripts: `kb/funding_config_edits_out/2026-12-10/build_plan.py` | scripts: `kb/funding_config_edits_out/2026-12-10/build_plan.py` |
| `kb/funding_config_edits_out/2026-12-12/plan.json` | scripts: `kb/funding_config_edits_out/2026-12-12/build_plan.py` | scripts: `kb/funding_config_edits_out/2026-12-12/build_plan.py` |
| `kb/funding_config_edits_out/<date>/cpl_funding_config_436700c4.json` | modules: `kb/funding_config_edits_out/2026-12-10/shots.js` | — |
| `kb/funding_config_edits_out/<date>/facts.json` | none found | modules: `kb/funding_config_edits_out/2026-12-10/shots.js` |
| `kb/funding_config_edits_out/<date>/plan.json` | modules: `kb/funding_config_edits_out/2026-12-10/shots.js` | — |
| `kb/futuro_hth_map_reference.json` | scripts: `kb/_build_futuro_hth_crosswalk.py` | — |
| `kb/governance_candidates.json` | tabs: `governance` | committed by: `daily-dashboard.yml` |
| `kb/governance_register.json` | tabs: `governance` | — |
| `kb/hand_filed_catalogs` | none found | committed by: `program-requirements-college.yml`, `program-requirements-wave.yml` |
| `kb/hand_filed_catalogs/handed_over/courses.json` | scripts: `kb/draft_descriptions.py` | scripts: `kb/draft_descriptions.py` |
| `kb/harvest_scouting/scout-*.json` | scripts: `kb/_build_commons_data_status.py` | — |
| `kb/honors_delete_s652_out/2026-11-14/followups_plan.json` | none found | scripts: `kb/_honors_followups_s652.py` |
| `kb/honors_delete_s652_out/2026-11-14/followups_plan.md` | scripts: `kb/_honors_followups_s652.py` | — |
| `kb/honors_of_s653_out/2026-11-15/check_receipt.json` | scripts: `kb/_honors_of_s653_dryrun.py` | — |
| `kb/identities_rekey_out/2026-09-05/dead_worklist.json` | scripts: `kb/_identities_rekey_dryrun.py` | — |
| `kb/identities_rekey_out/2026-09-05/dead_worklist.md` | none found | scripts: `kb/_identities_rekey_dryrun.py` |
| `kb/insert.sql` | none found | modules: `kb/_carp_apprentice_plan_s109.js` |
| `kb/issuer_preseed.json` | scripts: `kb/_preseed_null_issuers.py`, `kb/_verify_issuer_preseed.py` | scripts: `kb/_preseed_null_issuers.py` |
| `kb/it_ai_credential_catalog.json` | scripts: `kb/_build_adopt_page.py`, `kb/_build_agency_issuers.py`, `kb/_build_commons_status.py`, `kb/_build_deck_numbers.py`, `kb/_build_exhibit_cert_links.py`, `kb/_build_exhibits_review.py`, `kb/_build_it_ai_credential_catalog.py`, `kb/_cert_fields.py`, `kb/_check_credential_links.py`, `kb/exhibit_name_check.py` | committed by: `commons-data-main.yml` |
| `kb/kb/reference/coci_program_course_file.csv.gz` | modules: `kb/_college_apprenticeship_cpl_roster.js` | — |
| `kb/kb/reference/map_college_names.json` | modules: `kb/_build_funding_college_map.js` | — |
| `kb/kin_pe_out/<date>/alias_map.json` | scripts: `kb/alias_chain.py` | — |
| `kb/kin_pe_pass2_out/2026-06-12/athl_family_analysis.md` | scripts: `kb/_athl_fitness_merge_curation.py` | scripts: `kb/_athl_fitness_merge_curation.py` |
| `kb/kin_pe_pass2_out/2026-06-12/hs_title_fold.json` | none found | scripts: `kb/_hs_title_fold.py` |
| `kb/kin_pe_pass2_out/2026-06-12/hs_title_fold.md` | scripts: `kb/_hs_title_fold.py` | scripts: `kb/_hs_title_fold.py` |
| `kb/kin_pe_pass2_out/2026-06-12/supabase_hs_ops.json` | none found | scripts: `kb/_hs_title_fold.py` |
| `kb/kin_pe_pass2_out/2026-06-12/supabase_merge_ops.json` | scripts: `kb/_athl_fitness_merge_curation.py` | scripts: `kb/_athl_fitness_merge_curation.py` |
| `kb/kin_pe_pass2_out/<date>/alias_map.json` | scripts: `kb/alias_chain.py` | — |
| `kb/left_map_decisions.json` | scripts: `kb/_apply_left_map.py`, `kb/_build_commons_status.py`, `kb/_retire_stale_titles_4519.py` | committed by: `daily-dashboard.yml` |
| `kb/liftoff_plan.json` | pages: `CPL_Dashboard.html` | — |
| `kb/live_pages/latest` | none found | committed by: `live-pages.yml` |
| `kb/mapped_remint_out/<date>/alias_map.json` | scripts: `kb/alias_chain.py` | — |
| `kb/memory_audit/latest.json` | scripts: `kb/memory_audit/2026-09-05-sheet_builder.py` | — |
| `kb/mid_forwarding.csv` | scripts: `kb/_alignment_remint_apply.py`, `kb/_alignment_remint_dryrun.py`, `kb/_misfile_split_apply.py` | scripts: `kb/_alignment_remint_dryrun.py`, `kb/_content_remint_apply.py`, `kb/_misfile_remint_apply.py` |
| `kb/migrations/<date>_s701_subject_decisions_receipt.json` | scripts: `kb/_file_subject_decisions.py` | — |
| `kb/migrations/<date>_s761_subjects_college_saves_receipt.json` | scripts: `kb/_file_subjects_college_saves.py` | — |
| `kb/migrations/<date>_s771_subjects_job6_held_receipt.json` | scripts: `kb/_file_subjects_job6_held.py` | — |
| `kb/migrations/<date>_s771_subjects_job6_saves_receipt.json` | scripts: `kb/_file_subjects_job6_saves.py` | — |
| `kb/migrations/<date>_s879_courses_rulings_receipt.json` | scripts: `kb/_file_courses_moves_dec27.py` | — |
| `kb/migrations/<date>_s880_courses_rulings_receipt.json` | scripts: `kb/_file_courses_moves_dec27.py` | — |
| `kb/migrations/<date>_subjects_dec16_rulings_receipt.json` | scripts: `kb/_file_subjects_dec16_rulings.py` | — |
| `kb/misfile_remint_out/2026-12-21/apply/undo_rekey_map.json` | none found | scripts: `kb/_misfile_split_apply.py` |
| `kb/misfile_remint_out/<date>/apply/alias_map.json` | scripts: `kb/_course_subject_moves.py`, `kb/_misfile_weak_review.py`, `kb/alias_chain.py` | — |
| `kb/morph_variant_out/2026-06-24/dryrun.json` | none found | scripts: `kb/_morphological_variant_dryrun.py` |
| `kb/nc_learning_partners.json` | tabs: `nc-learning-partners` | — |
| `kb/non_ccc_institutions.json` | scripts: `excel_to_dashboard.py`, `funding/_build_funding_performance.py`, `kb/_build_college_identity_crosswalk.py`, `kb/who_gives_credit.py` | — |
| `kb/noncredit_cip_categories.json` | tabs: `cip-crosswalk` · scripts: `kb/_build_noncredit_cip_categories.py`, `kb/_classify_noncredit_programs.py` | scripts: `kb/_build_noncredit_cip_categories.py` |
| `kb/noncredit_mirror_pairs.json` | scripts: `kb/_build_noncredit_mirror_pairs.py`, `kb/_build_program_ladders.py`, `kb/_build_roep_display.py` | — |
| `kb/occupation_credential_map.json` | scripts: `kb/_build_college_offering_crosswalk.py`, `kb/_build_partner_crosswalk.py` | — |
| `kb/openclassrooms_ma_ace_recs.json` | scripts: `kb/_build_oc_medical_assistant_crosswalk.py` | — |
| `kb/openclassrooms_map_ace_recs.json` | scripts: `kb/_build_openclassrooms_crosswalk.py` | — |
| `kb/openclassrooms_out/openclassrooms_digital_marketer_crosswalk.html` | scripts: `kb/_write_openclassrooms_html.py` | scripts: `kb/_write_openclassrooms_html.py` |
| `kb/orphan_parent_worklist.json` | scripts: `kb/_build_orphan_parent_worklist.py` | scripts: `kb/_build_orphan_parent_worklist.py` · committed by: `daily-dashboard.yml` |
| `kb/overmerge_apply` | none found | committed by: `overmerge-apply.yml` |
| `kb/overmerge_out` | none found | committed by: `overmerge-apply.yml` |
| `kb/overmerge_out/2026-05-29/coherence.json` | none found | scripts: `kb/_overmerge_dryrun.py` |
| `kb/overmerge_out/2026-05-29/review_hold.json` | none found | scripts: `kb/_overmerge_dryrun.py` |
| `kb/overmerge_title_discipline.json` | scripts: `kb/_overmerge_dryrun.py` | — |
| `kb/partner_crosswalk_regions.json` | scripts: `kb/_build_partner_crosswalk.py` | — |
| `kb/pathway_feeder_fields.json` | scripts: `kb/_build_cpl_pathway_ccr.py`, `kb/_build_cpl_pathway_membership.py` | — |
| `kb/pile_mint_out/2026-11-21_v3/closest_measure.json` | none found | scripts: `kb/_pile_mint_dryrun.py` |
| `kb/plan.json` | none found | modules: `kb/_carp_apprentice_plan_s109.js` |
| `kb/pols_remint_out/<date>/alias_map.json` | scripts: `kb/_esl_new_identities_dryrun.py`, `kb/alias_chain.py` | — |
| `kb/prefix_fold_out/<date>/alias_map.json` | scripts: `kb/_esl_monthly_pass.py`, `kb/alias_chain.py` | — |
| `kb/program_course_graph.json` | none found | committed by: `program-course-fetch.yml` |
| `kb/program_outcomes_leads.json` | scripts: `kb/_program_outcomes_add.py` | scripts: `kb/_program_outcomes_add.py` |
| `kb/program_outcomes_partial.json` | scripts: `kb/_program_outcomes_add.py` | — |
| `kb/program_requirements_calgetc_34_plan.json` | scripts: `kb/_program_requirements_readings_measure.py` | scripts: `kb/_program_requirements_readings_measure.py` |
| `kb/program_requirements_cheap_piles_s683.json` | scripts: `kb/_program_requirements_cheap_piles_s683.py` | scripts: `kb/_program_requirements_cheap_piles_s683.py` |
| `kb/program_requirements_college` | none found | committed by: `program-requirements-college.yml`, `program-requirements-wave.yml` |
| `kb/program_requirements_college/*/capture.json` | scripts: `kb/_build_commons_status.py` | — |
| `kb/program_requirements_college/*/records/*.json` | scripts: `kb/_block_total_reading_measure.py`, `kb/_build_commons_status.py` | — |
| `kb/program_requirements_college/antelope_valley/records/43150.json` | scripts: `kb/_elumen_own_page_s730.py` | — |
| `kb/program_requirements_college/fullerton/campus_letter_read_s714.json` | scripts: `kb/_program_piles_s714_fullerton.py` | — |
| `kb/program_requirements_college/glendale_community/capture_reread.json` | scripts: `kb/_program_requirements_college.py` | — |
| `kb/program_requirements_college/glendale_community/tab_owners.json` | scripts: `kb/_program_requirements_college.py` | — |
| `kb/program_requirements_college/sierra_lab_subject_s819.json` | scripts: `kb/_program_requirements_lab_subject.py` | scripts: `kb/_program_requirements_lab_subject.py` |
| `kb/program_requirements_handover/calbright_credit_2026-27/coci_not_in_catalog.json` | scripts: `kb/_calbright_catalog_s793.py` | — |
| `kb/program_requirements_handover/calbright_credit_2026-27/course_rows.csv` | scripts: `kb/_calbright_catalog_s793.py` | — |
| `kb/program_requirements_handover/calbright_credit_2026-27/program_pages_20-51.txt` | scripts: `kb/_calbright_catalog_s793.py` | — |
| `kb/program_requirements_handover/taft_2026-27/catalog_lines.json` | scripts: `kb/_taft_plo_handover_s819.py` | scripts: `kb/_taft_plo_handover_s819.py` |
| `kb/program_requirements_handover/taft_2026-27/section_certs_manifest.json` | scripts: `kb/_taft_plo_handover_s819.py` | — |
| `kb/program_requirements_maps_sample.json` | scripts: `kb/_program_requirements_pilot.py` | — |
| `kb/program_requirements_pilot/map_cr_by_course.json` | scripts: `kb/_build_roep_display.py`, `kb/_program_requirements_dated_reads.py` | committed by: `program-requirements-dated-reads.yml` |
| `kb/program_requirements_pilot/map_cr_by_course.sql` | none found | committed by: `program-requirements-dated-reads.yml` |
| `kb/program_requirements_pilot/records/*.json` | scripts: `kb/_build_commons_status.py` | — |
| `kb/program_requirements_pilot/registry_read.json` | scripts: `kb/_build_oc_medical_assistant_crosswalk.py`, `kb/_build_roep_display.py`, `kb/_program_requirements_dated_reads.py` | committed by: `program-requirements-dated-reads.yml` |
| `kb/program_requirements_pilot/reviewed_readings.json` | scripts: `kb/_program_requirements_file.py`, `kb/_program_requirements_load.py` | — |
| `kb/program_requirements_pilot/sequences/*.json` | scripts: `kb/_build_commons_data_status.py` | — |
| `kb/program_requirements_pilot/sequences/sources/ivc_all_program_maps_p1.json` | scripts: `kb/_program_map_parse.py` | — |
| `kb/program_requirements_pilot/sequences/sources/mtsac_gps_n0486.json` | scripts: `kb/_program_map_parse.py` | — |
| `kb/program_requirements_pilot/sequences/sources/mtsac_gps_s0401.json` | scripts: `kb/_program_map_parse.py` | — |
| `kb/program_requirements_pilot/sequences/sources/smc_program_219.json` | scripts: `kb/_program_map_parse.py` | — |
| `kb/program_requirements_pilot_sample.json` | scripts: `kb/_program_requirements_pilot.py` | — |
| `kb/program_requirements_reconcile.json` | scripts: `kb/_build_commons_data_status.py`, `kb/_course_id_rescore_estimate.py`, `kb/_course_id_route_census.py`, `kb/_item1_round.py`, `kb/_prefix_alias_census.py`, `kb/_program_requirements_reconcile.py` | — |
| `kb/program_requirements_reconcile_out/course_id_rescore_2026-11-15/estimate.json` | scripts: `kb/_course_id_rescore_estimate.py` | scripts: `kb/_course_id_rescore_estimate.py` |
| `kb/program_requirements_reread_plan_s680.json` | scripts: `kb/_program_named_gaps.py`, `kb/_program_requirements_cheap_piles_s683.py` | — |
| `kb/program_requirements_wave` | none found | committed by: `program-requirements-wave.yml` |
| `kb/program_total_differs.json` | scripts: `kb/_program_named_gaps.py` | — |
| `kb/program_total_not_printed.json` | scripts: `kb/_program_named_gaps.py` | — |
| `kb/project_lifecycle.json` | scripts: `kb/_load_projects.py` | scripts: `kb/_load_projects.py` · committed by: `daily-dashboard.yml` |
| `kb/projects_seed_plan.md` | none found | scripts: `kb/_seed_projects.py` |
| `kb/projects_snapshot.json` | scripts: `kb/_draft_workplan_descriptions.py`, `kb/_load_projects.py`, `nudges/build_nudges.py` | scripts: `kb/_load_projects.py` · committed by: `daily-dashboard.yml` |
| `kb/projects_validation.md` | none found | scripts: `kb/_validate_projects.py` |
| `kb/promotions.json` | scripts: `excel_to_dashboard.py`, `kb/_acct_repoint_dryrun.py`, `kb/_alignment_remint_dryrun.py`, `kb/_analyze_official_fold_evidence.py`, `kb/_analyze_witness_kinship.py`, `kb/_audit_cid_claims.py`, `kb/_build_remint_blast_radius.py`, `kb/_course_subject_moves.py`, `kb/_desc_consolidation_dryrun.py`, `kb/_esl_package_dryrun.py`, `kb/_honors_of_s653_dryrun.py`, `kb/_mapped_remint.py`, `kb/_mid_titles.py`, `kb/_reclustering_s648_dryrun.py`, `kb/_rekey_promotions.py`, `kb/_remint_apply.py`, `kb/_seed_authority_codes.py`, `kb/_stray_code_remint.py`, `kb/_subject_unfold.py`, `kb/_title_consolidation_dryrun.py`, `kb/_uc_cur_zscheme_dryrun.py` | scripts: `kb/_rekey_promotions.py` |
| `kb/receipts` | none found | committed by: `college-contacts-harvest.yml`, `course-outcomes-load.yml`, `program-requirements-college.yml`, `receipt-slim.yml`, `supabase-migrate.yml` |
| `kb/receipts/course_outcomes_*.json` | scripts: `kb/_collection_paths_from_receipts.py` | — |
| `kb/receipts/cr_reference_decisions_*.json` | scripts: `kb/_build_commons_status.py` | — |
| `kb/receipts/cr_reference_decisions_<date>_s280.json` | scripts: `kb/_build_decision_sheet_demo.py` | — |
| `kb/receipts/csr_assigned_codes_s717.json` | scripts: `kb/_csr_assign_codes.py` | — |
| `kb/receipts/csr_subjects_audit_s776.json` | scripts: `kb/_apply_csr_subjects_audit_s776.py`, `kb/subject_decisions.py` | scripts: `kb/_apply_csr_subjects_audit_s776.py` |
| `kb/receipts/exhibit_ai_checked` | none found | committed by: `daily-dashboard.yml` |
| `kb/receipts/index` | none found | committed by: `exhibit-common-subjects-load.yml` |
| `kb/receipts/jev_ccr_title_rung_<date>_s282.json` | scripts: `kb/_build_ccr_title_rung_sheet.py` | — |
| `kb/receipts/left_map_apply_*.json` | none found | committed by: `daily-dashboard.yml` |
| `kb/receipts/library_checks` | none found | committed by: `library-publish.yml` |
| `kb/receipts/library_publish` | none found | committed by: `library-publish.yml` |
| `kb/receipts/library_publish/removed` | none found | committed by: `library-publish.yml` |
| `kb/receipts/migration_s652_honors_two_row_delete_43607926526.json` | scripts: `kb/_honors_followups_s652.py` | — |
| `kb/receipts/migration_s653_honors_of_rows_43889173474.json` | scripts: `kb/_honors_of_s653_dryrun.py` | — |
| `kb/receipts/migration_s771_subjects_job6_saves_*.json` | scripts: `kb/_file_subjects_job6_saves.py` | — |
| `kb/receipts/migration_subjects_dec16_rulings_49974080258.json` | scripts: `kb/_file_subjects_dec16_rulings.py` | — |
| `kb/receipts/minted_codes_s749.json` | scripts: `kb/_alignment_remint_apply.py`, `kb/_alignment_remint_dryrun.py`, `kb/_apply_minted_codes_s749.py`, `kb/subject_decisions.py` | — |
| `kb/receipts/minted_codes_s749_aern.json` | scripts: `kb/_alignment_remint_apply.py` | — |
| `kb/receipts/program_requirement_records_calbright_catalog_s793.json` | scripts: `kb/_calbright_catalog_s793.py` | — |
| `kb/receipts/program_requirement_records_college_reread_norco_45969610504.json` | scripts: `kb/_program_piles_s741_norco.py` | — |
| `kb/receipts/program_requirement_records_college_reread_san_jose_city_45847599186.json` | scripts: `kb/_program_piles_s740_sjcc2.py` | — |
| `kb/receipts/program_requirement_records_college_reread_solano_community_45851759328.json` | scripts: `kb/_program_piles_s740_solano2.py` | — |
| `kb/receipts/program_requirement_records_cut_window_fill_s720.json` | scripts: `kb/_program_fill_cut_window_s720.py` | scripts: `kb/_program_fill_cut_window_s720.py` |
| `kb/receipts/program_requirement_records_cut_window_gaps_s720r.json` | scripts: `kb/_program_cut_window_gaps_s720.py` | scripts: `kb/_program_cut_window_gaps_s720.py` |
| `kb/receipts/program_requirement_records_floor_rescore_<date>_s529.json` | scripts: `kb/_program_piles_s731_lbcc.py` | — |
| `kb/receipts/program_requirement_records_piles_ccsf_<date>_s720c.json` | scripts: `kb/_program_piles_s748c.py` | — |
| `kb/receipts/program_requirement_records_piles_fullerton_<date>_s720f.json` | scripts: `kb/_program_piles_s748c.py` | — |
| `kb/receipts/program_requirement_records_piles_s720_cabrillo_<date>_s720b.json` | scripts: `kb/_program_piles_s740_cabrillo.py` | — |
| `kb/receipts/program_requirement_records_piles_s720_contracosta_<date>_s720k.json` | scripts: `kb/_program_piles_s740_contracosta.py` | — |
| `kb/receipts/program_requirement_records_piles_s720_ela_<date>_s720e.json` | scripts: `kb/_program_piles_s741_ela.py` | — |
| `kb/receipts/program_requirement_records_piles_s720_elcamino_<date>_s720m.json` | scripts: `kb/_program_piles_s740_elcamino.py` | — |
| `kb/receipts/program_requirement_records_piles_s720_ventura_<date>_s720t.json` | scripts: `kb/_program_piles_s739_ventura.py` | — |
| `kb/receipts/program_requirement_records_piles_s721_butte_<date>_s721e.json` | scripts: `kb/_program_piles_s740_butte.py` | — |
| `kb/receipts/program_requirement_records_piles_s721_gavilan_<date>_s721d.json` | scripts: `kb/_program_piles_s739_gavilan.py` | — |
| `kb/receipts/program_requirement_records_piles_s721_orangecoast_<date>_s721b.json` | scripts: `kb/_program_piles_s739_orangecoast.py` | — |
| `kb/receipts/program_requirement_records_piles_s721_paloverde_<date>_s721a.json` | scripts: `kb/_program_piles_s739_paloverde.py` | — |
| `kb/receipts/program_requirement_records_piles_s727_arc_<date>_s727b.json` | scripts: `kb/_program_piles_s739_arc.py` | — |
| `kb/receipts/program_requirement_records_piles_s727_canyons_<date>_s727a.json` | scripts: `kb/_program_piles_s739_canyons.py` | — |
| `kb/receipts/program_requirement_records_piles_s727_persons_<date>_s727f.json` | scripts: `kb/_program_piles_s739_persons.py` | — |
| `kb/receipts/program_requirement_records_piles_s727_sbcc_<date>_s727d.json` | scripts: `kb/_program_piles_s739_sbcc.py` | — |
| `kb/receipts/program_requirement_records_piles_s727_shasta_<date>_s727c.json` | scripts: `kb/_program_piles_s739_shasta.py` | — |
| `kb/receipts/program_requirement_records_piles_s730_lattc_<date>_s730a.json` | scripts: `kb/_program_piles_s739_lattc.py` | — |
| `kb/receipts/program_requirement_records_piles_s730_saddleback_<date>_s730b.json` | scripts: `kb/_program_piles_s739_saddleback.py` | — |
| `kb/receipts/program_requirement_records_piles_s731_lbcc_<date>_s731c.json` | scripts: `kb/_program_piles_s739_lbcc.py` | — |
| `kb/receipts/program_requirement_records_piles_s731_pooled_<date>_s731p.json` | scripts: `kb/_program_piles_s742_modesto.py` | — |
| `kb/receipts/program_requirement_records_piles_s739_college_of_the_canyons_<date>_s739c.json` | scripts: `kb/_program_piles_s740_canyons.py` | — |
| `kb/receipts/program_requirement_records_piles_s739_copper_mountain_<date>_s740r4.json` | scripts: `kb/_program_piles_s741_copper_mountain.py` | — |
| `kb/receipts/program_requirement_records_piles_s739_gavilan_<date>_s739m.json` | scripts: `kb/_program_piles_s740_gavilan.py` | — |
| `kb/receipts/program_requirement_records_piles_s739_los_angeles_trade_technical_<date>_s739e.json` | scripts: `kb/_program_piles_s740_lattc.py` | — |
| `kb/receipts/program_requirement_records_piles_s739_norco_<date>_s740c1.json` | scripts: `kb/_program_piles_s741_norco.py` | — |
| `kb/receipts/program_requirement_records_piles_s739_orange_coast_<date>_s739j.json` | scripts: `kb/_program_piles_s741_orangecoast.py` | — |
| `kb/receipts/program_requirement_records_piles_s739_san_bernardino_valley_<date>_s740c3.json` | scripts: `kb/_program_piles_s741_sbvc.py` | — |
| `kb/receipts/program_requirement_records_piles_s739_san_jose_city_<date>_s740c4.json` | scripts: `kb/_program_piles_s740_sjcc2.py` | — |
| `kb/receipts/program_requirement_records_piles_s739_santa_ana_<date>_s740r2.json` | scripts: `kb/_program_piles_s741_santa_ana.py` | — |
| `kb/receipts/program_requirement_records_piles_s739_santa_barbara_city_<date>_s739d.json` | scripts: `kb/_program_piles_s748_sbcc.py` | — |
| `kb/receipts/program_requirement_records_piles_s739_shasta_<date>_s739b.json` | scripts: `kb/_program_piles_s740_shasta.py` | — |
| `kb/receipts/program_requirement_records_piles_s739_solano_community_<date>_s740c2.json` | scripts: `kb/_program_piles_s740_solano2.py`, `kb/_program_piles_s741_solano.py` | — |
| `kb/receipts/program_requirement_records_piles_s740_butte_<date>_s740h.json` | scripts: `kb/_program_piles_s742_butte.py` | — |
| `kb/receipts/program_requirement_records_piles_s740_cabrillo_<date>_s740d.json` | scripts: `kb/_program_piles_s742_cabrillo.py` | — |
| `kb/receipts/program_requirement_records_piles_s740_contra_costa_<date>_s740g.json` | scripts: `kb/_program_piles_s741_contracosta.py` | — |
| `kb/receipts/program_requirement_records_piles_s740_el_camino_<date>_s740e.json` | scripts: `kb/_program_piles_s741_elcamino.py` | — |
| `kb/receipts/program_requirement_records_piles_s740_gavilan_<date>_s740a.json` | scripts: `kb/_program_piles_s742_gavilan.py` | — |
| `kb/receipts/program_requirement_records_piles_s740_san_bernardino_valley_<date>_s741k3.json` | scripts: `kb/_program_piles_s742_sbvc.py` | — |
| `kb/receipts/program_requirement_records_piles_s740_santa_monica_<date>_s740f.json` | scripts: `kb/_program_piles_s742_smc.py` | — |
| `kb/receipts/program_requirement_records_piles_s740_shasta_<date>_s740i.json` | scripts: `kb/_program_piles_s741_shasta.py` | — |
| `kb/receipts/program_requirement_records_piles_s741_east_los_angeles_<date>_s741d.json` | scripts: `kb/_program_piles_s742_ela.py` | — |
| `kb/receipts/program_requirement_records_piles_s741_el_camino_<date>_s741c.json` | scripts: `kb/_program_piles_s742_elcamino.py` | — |
| `kb/receipts/program_requirement_records_piles_s741_el_camino_<date>_s742r2.json` | scripts: `kb/_program_piles_s748_elcamino.py` | — |
| `kb/receipts/program_requirement_records_piles_s741_orange_coast_<date>_s741b.json` | scripts: `kb/_program_piles_s741_orangecoast2.py`, `kb/_program_piles_s748_orangecoast.py` | — |
| `kb/receipts/program_requirement_records_piles_s742_butte_<date>_s742a.json` | scripts: `kb/_program_piles_s748_butte.py` | — |
| `kb/receipts/program_requirement_records_piles_s742_east_los_angeles_<date>_s742b.json` | scripts: `kb/_program_piles_s748_ela.py` | — |
| `kb/receipts/program_requirement_records_piles_s748_orange_coast_<date>_s748b.json` | scripts: `kb/_program_piles_s748c.py` | — |
| `kb/receipts/program_requirement_records_piles_smc_<date>_s720s.json` | scripts: `kb/_program_piles_s740_smc.py` | — |
| `kb/receipts/program_requirement_records_taft_plo_handover_s819.json` | scripts: `kb/_taft_plo_handover_s819.py` | — |
| `kb/receipts/stories_sync` | none found | committed by: `stories-sync.yml` |
| `kb/receipts/story_logos` | none found | committed by: `story-logos.yml` |
| `kb/reclustering_s648_out/2026-11-13/honors_worklist.json` | scripts: `kb/_reclustering_s649.py` | scripts: `kb/_reclustering_s648_dryrun.py` |
| `kb/reclustering_s648_out/<date>/post_read.json` | scripts: `kb/_reclustering_s648_dryrun.py` | — |
| `kb/reference/CIPCode2020.csv` | scripts: `excel_to_dashboard.py`, `kb/_build_cip_crosswalk.py`, `kb/_build_it_ai_credential_catalog.py` | — |
| `kb/reference/apprenticeship_sprint_goals.json` | scripts: `excel_to_dashboard.py` | — |
| `kb/reference/area_hunt_seeds.json` | scripts: `kb/_collect_hunts.py`, `kb/_item1_round.py`, `kb/hunt_rows.py`, `scripts/ci_fast_select.py`, `scripts/close_job_rulings.py`, `scripts/cobix_merge.py` | scripts: `kb/_item1_round.py` |
| `kb/reference/asccc_area_map.json` | scripts: `kb/_apply_asccc_areas.py` | — |
| `kb/reference/authority_subject_codes.json` | scripts: `kb/_build_cr_reference.py`, `kb/_seed_authority_codes.py` | scripts: `kb/_seed_authority_codes.py` |
| `kb/reference/blocked_catalog_hunt.json` | scripts: `kb/_blocked_catalogs.py` | — |
| `kb/reference/blocked_hosts.json` | scripts: `kb/_blocked_hosts.py` | — |
| `kb/reference/blocked_program_colleges.json` | scripts: `kb/_collect_hunts.py` | — |
| `kb/reference/california_occupational_licenses.json` | scripts: `kb/_build_it_ai_credential_catalog.py` | — |
| `kb/reference/cb_course_basic_fall2025.csv` | scripts: `chatbox/build_program_courses.py`, `kb/_build_futuro_hth_crosswalk.py`, `kb/_build_noncredit_mirror_pairs.py`, `kb/_build_oc_medical_assistant_crosswalk.py`, `kb/_build_openclassrooms_crosswalk.py`, `kb/_build_program_course_graph.py`, `kb/_build_program_ladders.py`, `kb/_build_retired_cards.py`, `kb/_card_descriptions.py`, `kb/_course_list_additions.py`, `kb/_course_outcomes_canada.py`, `kb/_mtsac_webcms_convert.py`, `kb/_prefix_alias_census.py`, `kb/assist/_build_cb05_transfer_status.py`, `pathways_with_cpl.py` | — |
| `kb/reference/ccc_coll_dist_2025.json` | scripts: `kb/_build_college_identity_crosswalk.py`, `kb/_sister_outcomes.py` | — |
| `kb/reference/ccc_colleges_ceo_2026.json` | scripts: `kb/_build_college_identity_crosswalk.py`, `kb/_program_source_census.py` | — |
| `kb/reference/ccc_ge_exam_credit.json` | scripts: `excel_to_dashboard.py` | — |
| `kb/reference/ccn_courses.json` | scripts: `excel_to_dashboard.py`, `kb/_analyze_witness_kinship.py`, `kb/_build_cr_reference.py`, `kb/_build_deck_example.py`, `kb/_build_side_by_side.py`, `kb/_course_list_additions.py`, `kb/_course_outcomes_load.py`, `kb/_mid_titles.py`, `kb/_overmerge_dryrun.py`, `kb/_preseed_null_issuers.py`, `kb/_read_ccn_templates.py`, `kb/_row_audit.py`, `kb/_seed_authority_codes.py`, `kb/_seed_coci_courses.py`, `kb/_seed_cx_common_courses.py`, `kb/_statewide_objectives.py`, `kb/_subj4_dryrun.py`, `kb/_suggest_unclassified.py`, `kb/exhibit_name_check.py`, `kb/official_descriptions.py` | scripts: `kb/_read_ccn_templates.py` |
| `kb/reference/cid_articulations.json` | scripts: `kb/_build_ccr_universe.py`, `kb/_build_deck_bridge.py`, `kb/_ingest_cid_articulations.py`, `kb/_join_cid_articulations.py`, `kb/_mid_mapped_readiness.py`, `kb/_two_course_moves.py`, `tmc/_build_college_courses.py` | scripts: `kb/_ingest_cid_articulations.py` |
| `kb/reference/cid_articulations_raw.csv` | scripts: `kb/_ingest_cid_articulations.py` | — |
| `kb/reference/cid_claim_holds.json` | scripts: `excel_to_dashboard.py`, `kb/_apply_cid_claim_holds.py`, `kb/_audit_cid_claims.py`, `kb/_build_college_courses.py`, `kb/_reclustering_s648_dryrun.py` | — |
| `kb/reference/cid_descriptors.json` | scripts: `excel_to_dashboard.py`, `kb/_add_descriptions.py`, `kb/_analyze_witness_kinship.py`, `kb/_audit_group_followers.py`, `kb/_build_cr_reference.py`, `kb/_build_deck_bridge.py`, `kb/_build_exhibit_repoint_list.py`, `kb/_build_side_by_side.py`, `kb/_csr_propose_codes.py`, `kb/_jev_agri_families.py`, `kb/_mid_titles.py`, `kb/_overmerge_dryrun.py`, `kb/_preseed_null_issuers.py`, `kb/_reclustering_s648_dryrun.py`, `kb/_row_audit.py`, `kb/_seed_authority_codes.py`, `kb/_seed_coci_courses.py`, `kb/_seed_cx_common_courses.py`, `kb/_subj4_dryrun.py`, `kb/_suggest_unclassified.py`, `kb/_two_course_moves.py`, `kb/exhibit_name_check.py`, `kb/official_descriptions.py`, `kb/slash_titles.py`, `tmc/_parse_tmc_pdfs.py` | — |
| `kb/reference/cid_group_followers_read.json` | scripts: `kb/_audit_group_followers.py` | — |
| `kb/reference/cid_pattern_folds.json` | modules: `prototype/ccr_universe.js` · pages: `prototype/skyview.html` · scripts: `kb/_file_courses_dec26.py`, `kb/_mapped_remint.py`, `kb/_subject_unfold.py`, `kb/cid_pattern_folds.py` | committed by: `daily-dashboard.yml` |
| `kb/reference/cip_cte_certified_260715.json` | scripts: `kb/_build_cip_crosswalk.py` | — |
| `kb/reference/cip_searchable_260715.xlsx` | scripts: `kb/_build_cip_crosswalk.py` | — |
| `kb/reference/cip_taxonomy_202609.json` | scripts: `kb/_build_cip_crosswalk.py`, `kb/_parse_cip_taxonomy.py` | scripts: `kb/_parse_cip_taxonomy.py` |
| `kb/reference/coci_course_list.xlsx` | scripts: `chatbox/build_coci_offerings.py`, `excel_to_dashboard.py`, `kb/_analyze_witness_kinship.py`, `kb/_apply_crossdisc_remint.py`, `kb/_audit_control_number_claims.py`, `kb/_audit_subject_map.py`, `kb/_build_cip_crosswalk.py`, `kb/_build_cip_fitcheck.py`, `kb/_build_coci_lookup.py`, `kb/_build_college_courses.py`, `kb/_build_commons_data_status.py`, `kb/_build_course_top_consensus.py`, `kb/_build_cpl_pathway_ccr.py`, `kb/_build_esl_fold_spotcheck.py`, `kb/_build_noncredit_categories.py`, `kb/_build_noncredit_mirror_pairs.py`, `kb/_build_program_course_graph.py`, `kb/_build_subject_courses.py`, `kb/_card_descriptions.py`, `kb/_crossdisc_dryrun.py`, `kb/_file_found_subject_titles.py`, `kb/_join_cid_articulations.py`, `kb/_laccd_elumen_read.py`, `kb/_mid_titles.py`, `kb/_overmerge_dryrun.py`, `kb/_reclustering_s648_dryrun.py`, `kb/_remint_apply.py`, `kb/_remint_dryrun.py`, `kb/_sister_outcomes.py`, `kb/_suggest_unclassified.py`, `kb/course_list.py`, `tmc/_build_college_courses.py` | — |
| `kb/reference/coci_courses.json` | scripts: `excel_to_dashboard.py`, `kb/_identities_rebuild.py`, `kb/_identities_rekey_dryrun.py`, `kb/_seed_coci_articulations.py`, `kb/_seed_coci_courses.py` | scripts: `kb/_seed_coci_courses.py` |
| `kb/reference/coci_false_college_rows.json` | scripts: `excel_to_dashboard.py`, `prototype/build_ccr_atlas.py` | — |
| `kb/reference/coci_program_course_file.csv` | none found | committed by: `program-course-fetch.yml` |
| `kb/reference/coci_program_file.csv` | none found | committed by: `program-course-fetch.yml` |
| `kb/reference/coe_occupation_demand_2024_2029.json` | scripts: `kb/_build_cpl_pathways_candidates.py` | — |
| `kb/reference/college_collection_paths.json` | scripts: `kb/_collect_hunts.py`, `kb/_collection_paths_from_receipts.py`, `kb/_cor_source_found.py` | — |
| `kb/reference/college_identity_rulings.json` | scripts: `kb/_build_college_identity_crosswalk.py` | — |
| `kb/reference/cor_source_found.json` | scripts: `kb/_cor_source_found.py` | — |
| `kb/reference/cos_certifications.json` | scripts: `kb/_build_it_ai_credential_catalog.py`, `kb/_match_cos_authority.py`, `kb/_suggest_unclassified.py`, `kb/_sync_cos_certifications.py` | scripts: `kb/_sync_cos_certifications.py` · committed by: `cos-authority-sync.yml` |
| `kb/reference/count_labels.json` | scripts: `kb/_catalog_coverage.py` | — |
| `kb/reference/course_list_additions.csv` | scripts: `kb/_build_coci_lookup.py`, `kb/_build_subject_courses.py`, `kb/course_list.py`, `kb/state_courses.py` | — |
| `kb/reference/courses_rulings_<date>_cross_listed.csv` | scripts: `kb/_file_courses_dec27.py` | — |
| `kb/reference/courses_rulings_<date>_folds.csv` | scripts: `kb/_file_courses_dec26.py` | — |
| `kb/reference/courses_rulings_<date>_subjects.csv` | scripts: `kb/_file_courses_dec26.py`, `kb/_file_courses_dec27.py` | — |
| `kb/reference/courses_rulings_saved_live_<date>.csv` | scripts: `kb/_course_subject_moves.py`, `kb/_file_courses_dec26.py` | — |
| `kb/reference/cpl_pathways_candidate_sources.json` | scripts: `kb/_build_cpl_pathways_candidates.py` | — |
| `kb/reference/cpl_pathways_candidates.json` | scripts: `kb/_build_cpl_pathways_candidates.py` | — |
| `kb/reference/cpl_pathways_families.json` | tabs: `cpl-pathways` · scripts: `kb/_build_cpl_pathways_candidates.py` | — |
| `kb/reference/cr_review_accepted_d9.json` | scripts: `kb/_extract_cr_review_d9.py`, `kb/cr_review_d9.py` | scripts: `kb/_extract_cr_review_d9.py` |
| `kb/reference/credential_engine_top50.json` | scripts: `kb/_build_adopt_page.py`, `kb/_build_it_ai_credential_catalog.py`, `kb/_check_credential_links.py`, `kb/_fetch_ce_top50.py` | scripts: `kb/_fetch_ce_top50.py` |
| `kb/reference/credential_engine_top50_ctids.json` | scripts: `kb/_fetch_ce_top50.py` | — |
| `kb/reference/credential_engine_top50_map_check.json` | scripts: `kb/_build_adopt_page.py`, `kb/_build_it_ai_credential_catalog.py` | — |
| `kb/reference/credential_families.json` | scripts: `kb/_apply_credential_review.py`, `kb/_build_exhibits_related.py`, `kb/_cred_rename_apply.py`, `kb/_cred_rename_apply_supabase.py`, `kb/_cred_rename_dryrun.py`, `kb/_family_tag_plan.py`, `kb/credential_aliases.py` | — |
| `kb/reference/credential_issuers.json` | scripts: `kb/credential_issuers.py` | — |
| `kb/reference/credential_link_checks.json` | scripts: `kb/_build_adopt_page.py`, `kb/_check_credential_links.py` | committed by: `credential-link-check.yml` |
| `kb/reference/credential_registry_national_sample.json` | scripts: `kb/_build_it_ai_credential_catalog.py` | — |
| `kb/reference/credential_skills_aliases.json` | scripts: `kb/credential_key.py` | — |
| `kb/reference/credential_skills_base.json` | scripts: `kb/_build_credential_skills_panel.py` | — |
| `kb/reference/credential_skills_round_*.json` | scripts: `kb/_build_credential_skills_panel.py` | — |
| `kb/reference/csr_quarterly_baseline.json` | scripts: `kb/_csr_quarterly_probe.py` | — |
| `kb/reference/cvc_college_ids.json` | tabs: `cpl-pathways` | — |
| `kb/reference/dash_aug8_baseline.json` | scripts: `excel_to_dashboard.py` | — |
| `kb/reference/deck_bridge_example.json` | scripts: `kb/_build_deck_bridge.py` | — |
| `kb/reference/deck_pathway_example.json` | scripts: `kb/_build_deck_example.py` | — |
| `kb/reference/deck_targets.json` | scripts: `kb/_build_deck_numbers.py` | — |
| `kb/reference/eacr_cip_title_rules.json` | scripts: `excel_to_dashboard.py` | — |
| `kb/reference/elumen_renamed_course_pages.json` | scripts: `kb/_course_outcomes_read.py`, `kb/_elumen_renamed_course_pages.py`, `kb/course_key.py` | scripts: `kb/_elumen_renamed_course_pages.py` |
| `kb/reference/esl_level_sets.json` | scripts: `kb/_esl_ladder_relevel_dryrun.py` | — |
| `kb/reference/exhibits_corrections_2026-12-07_emergency_smpl/emergency_prep.csv` | scripts: `kb/_exhibit_common_subjects_load.py` | — |
| `kb/reference/exhibits_corrections_2026-12-07_emergency_smpl/smpl.csv` | scripts: `kb/_exhibit_common_subjects_load.py` | — |
| `kb/reference/exhibits_production_2026-12-04/cip_top.csv` | scripts: `kb/_exhibit_cip_fill.py` | — |
| `kb/reference/exhibits_production_2026-12-07/cross_references.csv` | scripts: `kb/_exhibit_common_subjects_load.py` | — |
| `kb/reference/exhibits_production_2026-12-07/nosubj_assignments.csv` | scripts: `kb/_exhibit_common_subjects_load.py` | — |
| `kb/reference/handout_logos.json` | scripts: `kb/_build_regional_cpl_opportunity.py` | — |
| `kb/reference/industry_cer_join_check.json` | scripts: `kb/_build_it_ai_credential_catalog.py` | — |
| `kb/reference/industry_credential_skills.json` | scripts: `kb/_build_adopt_align.py`, `kb/_build_it_ai_credential_catalog.py` | — |
| `kb/reference/industry_credential_watch.json` | scripts: `kb/_build_it_ai_credential_catalog.py`, `kb/_diff_credential_watch.py` | — |
| `kb/reference/issuer_family_subject.json` | scripts: `kb/_exhibit_subject_fill.py` | — |
| `kb/reference/issuer_key_merges.json` | scripts: `kb/_build_it_ai_credential_catalog.py` | scripts: `kb/_build_it_ai_credential_catalog.py` |
| `kb/reference/issuer_review_groups.json` | scripts: `kb/_build_it_ai_credential_catalog.py` | committed by: `commons-data-main.yml` |
| `kb/reference/issuer_tags.json` | scripts: `kb/_build_agency_issuers.py`, `kb/_build_exhibits_review.py`, `kb/credential_issuers.py` | — |
| `kb/reference/library_replace_config.json` | tabs: `library` | — |
| `kb/reference/local_course_descriptions.json` | scripts: `excel_to_dashboard.py`, `kb/_card_descriptions.py` | — |
| `kb/reference/map_college_roster_rules.json` | scripts: `excel_to_dashboard.py`, `kb/_audit_control_number_claims.py` | — |
| `kb/reference/map_cpl_opportunities_verified.json` | tabs: `vision-2030` · scripts: `fact-sheet/_build_statewide_recs.py`, `kb/_build_adopt_page.py`, `kb/_build_cpl_pathways_candidates.py`, `kb/_build_exhibits_review.py`, `kb/_verify_map_exhibit_links.py` | scripts: `kb/_verify_map_exhibit_links.py` · committed by: `daily-dashboard.yml` |
| `kb/reference/mapped_mids.json` | scripts: `kb/_content_remint.py`, `kb/_mid_mapped_readiness.py`, `kb/_subject_unfold.py` | scripts: `kb/_mapped_remint.py` |
| `kb/reference/mis_district_college_codes.json` | scripts: `kb/_build_college_identity_crosswalk.py` | — |
| `kb/reference/misfile_held.json` | scripts: `kb/_build_misfile_held.py`, `kb/misfile_rulings.py` | scripts: `kb/_build_misfile_held.py` |
| `kb/reference/misfile_rulings.json` | scripts: `kb/_course_subject_moves.py`, `kb/_disciplines_to_confirm.py`, `kb/misfile_rulings.py` | scripts: `kb/misfile_rulings.py` |
| `kb/reference/moc_crosswalk.json` | scripts: `kb/_sync_moc_crosswalk.py` | scripts: `kb/_sync_moc_crosswalk.py` · committed by: `moc-crosswalk-sync.yml` |
| `kb/reference/model_spend_daily.json` | scripts: `kb/_build_commons_data_status.py`, `kb/_build_spend_daily.py` | — |
| `kb/reference/mq_disciplines.json` | scripts: `excel_to_dashboard.py`, `kb/_apply_kin_pe_convergence.py`, `kb/_build_ccr_title_rung_sheet.py`, `kb/_build_crosslist_decision_sheet.py`, `kb/_ccr_confidence_score.py`, `kb/_file_courses_dec27.py`, `kb/_file_courses_moves_dec27.py`, `kb/_infer_disciplines.py`, `kb/_infer_disciplines_from_desc.py`, `kb/_infer_disciplines_from_top.py`, `kb/_infer_disciplines_from_top_division.py`, `kb/_mq_title5_rename.py`, `kb/_preseed_null_issuers.py`, `kb/_seed_coci_courses.py`, `kb/_seed_coci_minted_mids.py`, `kb/_seed_subject_discipline_map.py`, `kb/_verify_top_division_inference.py`, `kb/discipline_list.py` | — |
| `kb/reference/mq_handbook_20th.json` | scripts: `kb/_apply_csr_subjects_audit_s776.py`, `kb/_build_deck_numbers.py`, `kb/_mq_handbook_parse.py`, `kb/_mq_view.py` | — |
| `kb/reference/mq_sections.json` | scripts: `kb/_ccr_trail.py`, `kb/_csr_quarterly_probe.py`, `kb/_mq_title5_rename.py`, `kb/_mq_view.py` | — |
| `kb/reference/ncl_lookup_per_college_s757.json` | scripts: `kb/_ncl_lookup_per_college.py` | scripts: `kb/_ncl_lookup_per_college.py` |
| `kb/reference/outline_partial.json` | scripts: `kb/_outline_read_state.py` | — |
| `kb/reference/outline_reads_on_branches.json` | scripts: `kb/_outline_read_state.py` | committed by: `commons-data-main.yml` |
| `kb/reference/programs/item1_sort_20261202.csv` | scripts: `kb/_item1_round.py` | — |
| `kb/reference/programs/set_aside_catalog_prints_s811.json` | scripts: `kb/_program_confidence_bar.py` | — |
| `kb/reference/project_note_history.json` | scripts: `excel_to_dashboard.py` | — |
| `kb/reference/remint_batch1_mids.json` | scripts: `kb/_disciplines_to_confirm.py` | — |
| `kb/reference/renamed_course_codes_coastline.json` | scripts: `kb/_course_outcomes_load.py` | — |
| `kb/reference/renamed_course_codes_rccd_reedley.json` | scripts: `kb/_course_outcomes_load.py` | — |
| `kb/reference/restricted_table_access.json` | scripts: `kb/_build_cdc_sharing.py` | — |
| `kb/reference/rulings_waiting.json` | scripts: `scripts/close_job_rulings.py` | committed by: `commons-data-main.yml` |
| `kb/reference/subject_code_decisions_cerritos_<date>.json` | scripts: `kb/_file_subject_decisions.py` | — |
| `kb/reference/subject_discipline_map.json` | scripts: `excel_to_dashboard.py`, `kb/_acct_repoint_dryrun.py`, `kb/_apply_crossdisc_remint.py`, `kb/_build_ccr_title_rung_sheet.py`, `kb/_build_commons_filters.py`, `kb/_build_cr_reference.py`, `kb/_build_crosslist_decision_sheet.py`, `kb/_build_local_subject_titles.py`, `kb/_build_oc_medical_assistant_crosswalk.py`, `kb/_build_openclassrooms_crosswalk.py`, `kb/_build_orphan_parent_worklist.py`, `kb/_build_side_by_side.py`, `kb/_ccr_confidence_score.py`, `kb/_esl_new_identities_dryrun.py`, `kb/_exhibit_subject_fill.py`, `kb/_held_subject_codes.py`, `kb/_jev_next_steps.py`, `kb/_mid_outcomes_compare.py`, `kb/_mid_readiness.py`, `kb/_mq_title5_rename.py`, `kb/_preseed_null_issuers.py`, `kb/_seed_coci_minted_mids.py`, `kb/_seed_subject_discipline_map.py`, `kb/subject_decisions.py` | scripts: `kb/_seed_subject_discipline_map.py` |
| `kb/reference/subject_filings_owed.json` | scripts: `kb/_disciplines_to_confirm.py` | — |
| `kb/reference/subject_rule_families.json` | scripts: `kb/subject_rule_families.py` | — |
| `kb/reference/subject_source_attempts.json` | scripts: `kb/_subject_sources.py` | — |
| `kb/reference/subject_web_searches.json` | scripts: `kb/_build_local_subject_recommendations.py`, `kb/_subject_code_address_probe.py` | — |
| `kb/reference/subjects_d1_peer_votes_<date>.csv` | scripts: `kb/_file_subjects_dec16_rulings.py` | — |
| `kb/reference/subjects_held_saves_<date>.csv` | scripts: `kb/_file_subjects_college_saves.py` | — |
| `kb/reference/subjects_job6_<date>.csv` | scripts: `kb/_file_subjects_job6_saves.py` | — |
| `kb/reference/subjects_nc_near_clear_cut_<date>.csv` | scripts: `kb/_file_subjects_college_saves.py` | — |
| `kb/reference/subjects_nc_saves_<date>.csv` | scripts: `kb/_file_nc_subject_saves.py` | — |
| `kb/reference/subjects_nc_saves_<date>_mid_flags.csv` | scripts: `kb/_file_nc_subject_saves.py` | — |
| `kb/reference/subjects_nc_splits_<date>.csv` | scripts: `kb/_file_subjects_college_saves.py` | — |
| `kb/reference/subjects_rulings_<date>.csv` | scripts: `kb/_file_subjects_dec16_rulings.py` | — |
| `kb/reference/subjects_statewide_acct_vnrs_musc_<date>.csv` | scripts: `kb/_subject_unfold.py` | — |
| `kb/reference/swp_region_roster.json` | scripts: `kb/_build_oc_medical_assistant_crosswalk.py`, `kb/_build_openclassrooms_crosswalk.py`, `kb/_build_regional_cpl_opportunity.py`, `kb/_emit_regional_opps_data.py`, `kb/_emit_swp_region_data.py` | — |
| `kb/reference/top500_union_567_full_<date>.json` | scripts: `kb/_subject_unfold.py` | — |
| `kb/reference/top_categories.json` | scripts: `kb/_authority_recode_dryrun.py`, `kb/_build_ccr_sky.py`, `kb/_build_ccr_universe.py`, `kb/_build_side_by_side.py`, `kb/_content_remint.py`, `kb/_correct_top_lookup_code4.py`, `kb/_join_cte_from_top.py`, `kb/_seed_canonical_subj4.py` | — |
| `kb/reference/topcip_2021_crosswalk.xlsx` | scripts: `excel_to_dashboard.py`, `kb/_build_cip_crosswalk.py`, `kb/_correct_top_lookup_code4.py` | — |
| `kb/regional_cpl_out` | none found | committed by: `receipt-slim.yml` |
| `kb/remint_blast_worklist.json` | scripts: `kb/_build_remint_blast_radius.py` | committed by: `cred-pairs-apply.yml`, `cred-rename-apply.yml`, `daily-dashboard.yml` |
| `kb/remint_dryrun/s749_plan.json` | scripts: `kb/_alignment_remint_apply.py`, `kb/_alignment_remint_dryrun.py` | — |
| `kb/remint_dryrun/s749_report.md` | scripts: `kb/_alignment_remint_dryrun.py` | scripts: `kb/_alignment_remint_dryrun.py` |
| `kb/remint_dryrun/s842_misfile_plan.json` | scripts: `kb/_misfile_remint_dryrun.py`, `kb/_misfile_split_list.py` | — |
| `kb/remint_dryrun/s842_misfile_report.md` | scripts: `kb/_misfile_remint_dryrun.py` | scripts: `kb/_misfile_remint_dryrun.py` |
| `kb/remint_dryrun/s842_misfile_sweep.json` | scripts: `kb/_misfile_remint_dryrun.py`, `kb/_misfile_weak_review.py`, `kb/_pile_mint_dryrun.py`, `kb/split_codes.py` | — |
| `kb/remint_dryrun/s843_member_check.json` | scripts: `kb/_misfile_remint_dryrun.py` | — |
| `kb/remint_dryrun/s849_split_list.json` | scripts: `kb/_misfile_split_apply.py` | — |
| `kb/remint_dryrun/s850_weak_flags_review.json` | scripts: `kb/_misfile_joint_read.py`, `kb/_misfile_weak_review.py` | scripts: `kb/_misfile_weak_review.py` |
| `kb/remint_dryrun/s850_weak_flags_review.md` | scripts: `kb/_misfile_weak_review.py` | scripts: `kb/_misfile_weak_review.py` |
| `kb/remint_dryrun/s861_cobix_misfile_read.json` | scripts: `kb/_misfile_joint_read.py` | — |
| `kb/remint_dryrun/s861_misfile_recommendations.json` | scripts: `kb/_build_misfile_held.py`, `kb/_misfile_ready_dryrun.py` | — |
| `kb/remint_dryrun/s861_session_misfile_read.json` | scripts: `kb/_misfile_joint_read.py` | — |
| `kb/remint_dryrun/s862_member_check.json` | scripts: `kb/_misfile_ready_apply.py`, `kb/_misfile_ready_dryrun.py` | — |
| `kb/remint_dryrun/s862_ready_plan.json` | scripts: `kb/_misfile_ready_dryrun.py` | — |
| `kb/remint_dryrun/s862_ready_report.md` | scripts: `kb/_misfile_ready_dryrun.py` | scripts: `kb/_misfile_ready_dryrun.py` |
| `kb/returned_titles_acknowledged.json` | scripts: `kb/_build_commons_status.py`, `kb/credential_aliases.py` | — |
| `kb/row_audit` | none found | committed by: `receipt-slim.yml` |
| `kb/row_audit/latest.json` | tabs: `pipeline` · scripts: `kb/_build_commons_filters.py`, `kb/_build_commons_status.py`, `kb/_disciplines_to_confirm.py`, `kb/_mapped_remint.py` · workflows: `overmerge-apply.yml`, `phase-1e-apply.yml` | committed by: `commons-data-main.yml`, `daily-dashboard.yml`, `overmerge-apply.yml`, `phase-1e-apply.yml` |
| `kb/side_by_side.json` | tabs: `coci-lookup` · scripts: `kb/_build_side_by_side.py`, `kb/_mapped_remint.py` | committed by: `cer-procedures.yml`, `commons-data-main.yml`, `cred-pairs-apply.yml`, `cred-rename-apply.yml`, `daily-dashboard.yml` |
| `kb/sister_outcomes.json` | tabs: `program-requirements` · scripts: `kb/_sister_outcomes.py` | committed by: `cer-procedures.yml` |
| `kb/sjcoe_occupation_scope_map.json` | scripts: `kb/_build_occupation_cpl_crosswalk.py` | — |
| `kb/spot_checks/*.check.json` | scripts: `kb/_build_commons_data_status.py` | — |
| `kb/spot_checks/README.md` | scripts: `kb/_build_commons_data_status.py` | — |
| `kb/stale_title_retires/receipt_<date>.json` | scripts: `kb/_retire_stale_titles_4519.py` | — |
| `kb/statewide_exhibit_categories.json` | scripts: `excel_to_dashboard.py`, `kb/_build_occupation_cpl_crosswalk.py`, `kb/_seed_statewide_categories.py` | scripts: `kb/_seed_statewide_categories.py` |
| `kb/status/agency_issuers_left_off.json` | scripts: `kb/_build_agency_issuers.py` | committed by: `commons-data-main.yml` |
| `kb/status/canonical_lists_registry.json` | scripts: `kb/_build_agency_issuers.py`, `kb/_build_deck_numbers.py` | committed by: `commons-data-main.yml` |
| `kb/status/cdc_integrations.json` | modules: `commons_data_integrations.js` · scripts: `kb/_build_cdc_sharing.py`, `kb/_build_deck_numbers.py` | — |
| `kb/status/cdc_sharing.json` | modules: `commons_data_sharing.js` · scripts: `kb/_build_cdc_sharing.py` | — |
| `kb/status/collect_hunts.json` | scripts: `kb/_collect_hunts.py`, `scripts/ci_fast_select.py`, `scripts/close_job_rulings.py`, `scripts/pr_change_same.py` | committed by: `commons-data-main.yml`, `course-outline-census.yml`, `daily-dashboard.yml` |
| `kb/status/collected_first_listed.json` | scripts: `kb/_collected_first_listed.py` | — |
| `kb/status/college_courses_list.json` | scripts: `kb/courses_list_night.py` | committed by: `daily-dashboard.yml` |
| `kb/status/commons.json` | tabs: `coci-lookup`, `cpl-pathways`, `library`, `program-requirements` · scripts: `kb/_build_commons_status.py`, `kb/_mapped_remint.py` | committed by: `cer-procedures.yml`, `commons-data-main.yml`, `daily-dashboard.yml` |
| `kb/status/commons_data.json` | tabs: `coci-lookup`, `commons`, `cpl-pathways`, `program-requirements` · scripts: `kb/_build_commons_data_status.py`, `kb/_build_commons_status.py`, `kb/_build_deck_numbers.py`, `kb/_build_how_numbers.py`, `kb/_collection_paths_from_receipts.py`, `kb/_cor_still_needed.py`, `kb/_outline_read_state.py`, `kb/_subject_sources.py`, `scripts/close_job_rulings.py`, `scripts/innovation_showcase/build.py`, `scripts/next_slo_colleges.py`, `scripts/pr_change_same.py` | committed by: `commons-data-main.yml` |
| `kb/status/commons_data_programs` | none found | committed by: `commons-data-main.yml` |
| `kb/status/commons_history.json` | scripts: `kb/_build_commons_status.py`, `kb/_collected_first_listed.py` | committed by: `cer-procedures.yml`, `daily-dashboard.yml` |
| `kb/status/confidence_settings.json` | scripts: `kb/_row_audit.py` | — |
| `kb/status/course.json` | scripts: `kb/_build_commons_status.py` | — |
| `kb/status/cr.json` | scripts: `kb/_build_commons_status.py` | — |
| `kb/status/cr_decisions_live.json` | scripts: `kb/_build_commons_status.py`, `kb/_build_cr_reference.py` | committed by: `daily-dashboard.yml` |
| `kb/status/cr_pair_match.json` | none found | committed by: `commons-data-main.yml` |
| `kb/status/csr_proposed_codes.json` | scripts: `kb/_csr_propose_codes.py` | committed by: `daily-dashboard.yml` |
| `kb/status/exhibit.json` | scripts: `kb/_build_commons_status.py` | — |
| `kb/status/front_week.json` | scripts: `kb/_build_front_week.py` | committed by: `daily-dashboard.yml` |
| `kb/status/front_week_days.json` | scripts: `kb/_build_front_week.py` | committed by: `daily-dashboard.yml` |
| `kb/status/harvest_gap_census.json` | scripts: `kb/_build_commons_data_status.py`, `kb/_collected_first_listed.py`, `kb/_harvest_gap_census.py`, `kb/_harvest_no_closed_list_diagnosis.py`, `kb/_program_named_gaps.py`, `kb/_program_piles_s714_sequoias.py`, `scripts/programs_ready_to_read.py`, `scripts/queue_status.py` | committed by: `harvest-gap-census.yml` |
| `kb/status/harvest_gap_census.md` | scripts: `kb/_harvest_gap_census.py` | committed by: `harvest-gap-census.yml` |
| `kb/status/harvest_heading_agreement.json` | scripts: `kb/_program_requirements_heading_agreement.py` | — |
| `kb/status/harvest_heading_agreement.md` | scripts: `kb/_program_requirements_heading_agreement.py` | — |
| `kb/status/harvest_ncl_lookup_census.json` | scripts: `kb/_harvest_ncl_lookup_census.py`, `kb/_ncl_lookup_per_college.py` | scripts: `kb/_harvest_ncl_lookup_census.py` |
| `kb/status/harvest_no_closed_list.json` | scripts: `kb/_harvest_no_closed_list_diagnosis.py` | — |
| `kb/status/held_subject_codes.json` | scripts: `kb/_build_commons_status.py`, `kb/_held_subject_codes.py`, `kb/_subject_unfold.py` | committed by: `commons-data-main.yml`, `daily-dashboard.yml` |
| `kb/status/local_subject_recommendations.json` | scripts: `kb/_build_local_subject_recommendations.py`, `kb/_build_local_subject_titles.py` | committed by: `daily-dashboard.yml` |
| `kb/status/local_subject_titles.json` | scripts: `kb/_build_commons_filters.py`, `kb/_build_local_subject_recommendations.py`, `kb/_build_local_subject_titles.py`, `kb/_build_misfile_held.py`, `kb/_build_subject_courses.py`, `kb/_collect_hunts.py`, `kb/_file_nc_subject_saves.py`, `kb/_file_subject_decisions.py`, `kb/_file_subjects_job6_held.py`, `kb/_held_subject_codes.py`, `kb/_laccd_schedule_subjects.py`, `kb/_mq_view.py`, `kb/_statewide_subject_codes.py`, `kb/_subject_code_address_probe.py`, `kb/_subject_sources.py`, `kb/_subject_unfold.py`, `kb/subject_decisions.py` | committed by: `commons-data-main.yml`, `daily-dashboard.yml` |
| `kb/status/mapped_remint_readiness.json` | scripts: `kb/_content_remint.py`, `kb/_mid_mapped_readiness.py` | committed by: `commons-data-main.yml`, `mid-outcomes-compare.yml` |
| `kb/status/mid_outcomes_compare_<date>.json` | scripts: `kb/_reclustering_s648_dryrun.py` | — |
| `kb/status/mid_readiness.json` | scripts: `kb/_mapped_remint.py`, `kb/_mid_readiness.py`, `kb/_scope_remint_dryrun.py` | committed by: `commons-data-main.yml`, `daily-dashboard.yml`, `mid-outcomes-compare.yml` |
| `kb/status/mq_view.json` | tabs: `coci-lookup` · scripts: `kb/_csr_propose_codes.py`, `kb/_mq_view.py` | committed by: `daily-dashboard.yml` |
| `kb/status/noncredit_categories.json` | scripts: `kb/_build_local_subject_titles.py`, `kb/_build_noncredit_categories.py`, `kb/_build_noncredit_subject_titles.py`, `kb/subject_decisions.py` | — |
| `kb/status/noncredit_subject_titles.json` | scripts: `kb/_build_commons_filters.py`, `kb/_build_local_subject_recommendations.py`, `kb/_build_noncredit_subject_titles.py` | committed by: `daily-dashboard.yml` |
| `kb/status/outline_hunt.json` | tabs: `coci-lookup`, `commons`, `cpl-pathways`, `program-requirements` · scripts: `kb/_collect_hunts.py`, `kb/_mapped_remint.py`, `kb/_outline_hunt.py` | committed by: `daily-dashboard.yml`, `mid-outcomes-compare.yml` |
| `kb/status/pathways_index.json` | tabs: `cpl-pathways` | — |
| `kb/status/priority_items.json` | modules: `scripts/cc_link_map.js` · scripts: `kb/_mapped_remint.py`, `scripts/pr_change_same.py` | committed by: `commons-data-main.yml` |
| `kb/status/program-requirements-checked.json` | scripts: `kb/_build_commons_status.py`, `kb/_sync_program_checked.py` | scripts: `kb/_sync_program_checked.py` · committed by: `daily-dashboard.yml` |
| `kb/status/program-requirements.json` | tabs: `program-requirements` · scripts: `kb/_build_commons_status.py`, `scripts/queue_status.py` | — |
| `kb/status/program_certs` | none found | committed by: `daily-dashboard.yml` |
| `kb/status/program_discontinued.json` | scripts: `kb/_program_discontinued.py` | — |
| `kb/status/program_ladders` | none found | committed by: `daily-dashboard.yml` |
| `kb/status/program_ladders/search.json` | none found | scripts: `kb/_build_program_ladders.py` |
| `kb/status/program_named_gaps.json` | scripts: `kb/_program_named_gaps.py` | scripts: `kb/_program_named_gaps.py` |
| `kb/status/remint_evidence.json` | tabs: `coci-lookup` · scripts: `kb/_content_remint.py`, `kb/_disciplines_to_confirm.py` | — |
| `kb/status/state_list_programs` | none found | committed by: `daily-dashboard.yml` |
| `kb/status/statewide_code_courses` | none found | committed by: `daily-dashboard.yml` |
| `kb/status/statewide_code_courses/*.json` | scripts: `kb/_mapped_remint.py` | — |
| `kb/status/statewide_subject_codes.json` | scripts: `kb/_build_deck_numbers.py`, `kb/_csr_propose_codes.py`, `kb/_file_subjects_dec16_rulings.py`, `kb/_mid_readiness.py`, `kb/_mq_view.py`, `kb/_statewide_subject_codes.py`, `kb/_stray_code_rescore.py`, `kb/_subject_sources.py` | committed by: `daily-dashboard.yml` |
| `kb/status/subject_courses` | none found | committed by: `daily-dashboard.yml` |
| `kb/status/subject_courses/*.json` | scripts: `kb/_mapped_remint.py`, `kb/_subject_unfold.py` | — |
| `kb/status/subject_decisions.json` | scripts: `kb/_acct_repoint_dryrun.py`, `kb/_alignment_remint_apply.py`, `kb/_alignment_remint_dryrun.py`, `kb/_build_commons_status.py`, `kb/_course_subject_moves.py`, `kb/_disciplines_to_confirm.py`, `kb/_file_subjects_dec16_rulings.py`, `kb/_file_subjects_job6_saves.py`, `kb/_held_subject_codes.py`, `kb/_mapped_remint.py`, `kb/_row_audit.py`, `kb/_statewide_subject_codes.py`, `kb/_stray_code_remint.py`, `kb/_subject_unfold.py`, `kb/subject_decisions.py` | committed by: `daily-dashboard.yml` |
| `kb/status/subject_sources.json` | scripts: `kb/_subject_sources.py` | committed by: `daily-dashboard.yml` |
| `kb/status/subjects.json` | scripts: `kb/_build_commons_status.py` | — |
| `kb/stories/logo_sources.json` | scripts: `scripts/story_logos_file.py` | — |
| `kb/stray_code_remint_out/2026-11-25/applied/kb_curation_delete.json` | none found | scripts: `kb/_stray_code_remint.py` |
| `kb/stray_code_remint_out/2026-11-25/applied/retire_applied.json` | scripts: `kb/_stray_code_remint.py` | — |
| `kb/stray_code_remint_out/2026-11-25/retire.json` | none found | scripts: `kb/_stray_code_remint.py` |
| `kb/stray_code_remint_out/<date>/applied/alias_map.json` | scripts: `kb/alias_chain.py` | — |
| `kb/subj4_apply` | none found | committed by: `phase-1e-apply.yml` |
| `kb/subj4_apply/alias_map.json` | scripts: `kb/_rekey_promotions.py`, `kb/alias_chain.py` | — |
| `kb/subj4_dryrun` | none found | committed by: `phase-1e-apply.yml`, `phase-1e-sync.yml` |
| `kb/subj4_dryrun/alias_map.json` | workflows: `phase-1e-apply.yml` | — |
| `kb/subj4_dryrun/blocked.json` | none found | scripts: `kb/_subj4_dryrun.py` |
| `kb/subj4_dryrun/report.md` | workflows: `phase-1e-apply.yml` | — |
| `kb/subj4_fold_out/<date>/alias_map.json` | scripts: `kb/_rekey_promotions.py`, `kb/alias_chain.py` | — |
| `kb/subject_map_audit.json` | scripts: `kb/_audit_subject_map.py` | scripts: `kb/_audit_subject_map.py` |
| `kb/subject_title_hunt/20261125_stray_code_rescore.csv` | scripts: `kb/_stray_code_remint.py`, `kb/_stray_code_rescore.py` | scripts: `kb/_stray_code_rescore.py` · committed by: `daily-dashboard.yml` |
| `kb/subject_title_hunt/20261125_stray_codes_a_person_picks.md` | scripts: `kb/_stray_code_rescore.py` | scripts: `kb/_stray_code_rescore.py` · committed by: `daily-dashboard.yml` |
| `kb/subject_title_hunt/20261128_common_picks_slate2.csv` | scripts: `kb/_alignment_remint_apply.py` | — |
| `kb/subject_title_hunt/minted_codes.csv` | scripts: `kb/_alignment_remint_apply.py`, `kb/_alignment_remint_dryrun.py`, `kb/_apply_minted_codes_s749.py` | — |
| `kb/subject_unfold_out/<date>/musc/alias_map.json` | scripts: `kb/alias_chain.py` | — |
| `kb/subjects_list_recode_out/2026-11-05/picks.json` | none found | scripts: `kb/_subjects_list_recode.py` |
| `kb/subjects_list_recode_out/<date>/alias_map.json` | scripts: `kb/alias_chain.py` | — |
| `kb/supabase_workplan_move.sql` | modules: `scripts/verify_workplan_move.js` | — |
| `kb/synonym_map.json` | scripts: `excel_to_dashboard.py`, `kb/_morphological_variant_dryrun.py`, `kb/_sug_segment_dryrun.py`, `kb/_synonym_candidate_dryrun.py` | — |
| `kb/title_abbreviations.json` | scripts: `kb/_build_cr_reference.py` | — |
| `kb/title_consolidation_out/candidates.json` | scripts: `kb/_course_subject_moves.py` | — |
| `kb/top_cip_map.json` | scripts: `excel_to_dashboard.py`, `kb/_build_top_cip_map.py`, `kb/_jev_adjudicate.py` | scripts: `kb/_build_top_cip_map.py` |
| `kb/top_discipline_map.json` | scripts: `kb/_apply_crossdisc_remint.py`, `kb/_build_side_by_side.py`, `kb/_ccr_confidence_score.py`, `kb/_ccr_seed_confirm_apply.py`, `kb/_ccr_seed_recheck_dryrun.py`, `kb/_infer_disciplines_from_top.py`, `kb/_overmerge_dryrun.py`, `kb/_row_audit.py` | — |
| `kb/top_division_discipline_map.json` | scripts: `kb/_audit_subject_map.py`, `kb/_infer_disciplines_from_top_division.py`, `kb/_verify_top_division_inference.py` | — |
| `kb/top_gate_out/2026-07-16/impact.json` | scripts: `kb/_top_fold_gate_dryrun.py` | scripts: `kb/_top_fold_gate_dryrun.py` |
| `kb/trail_crew_out/2026-07-10/staged_fixes.json` | none found | scripts: `kb/_trail_crew_assemble.py` |
| `kb/trail_crew_out/2026-07-10/trail_report.md` | none found | scripts: `kb/_trail_crew_assemble.py` |
| `kb/twin_merge_out/<date>-postfold/alias_map.json` | scripts: `kb/alias_chain.py` | — |
| `kb/twin_merge_out/<date>/alias_map.json` | scripts: `kb/alias_chain.py` | — |
| `kb/uc_cur_zscheme_out/2026-06-15/zseq_seed.json` | none found | scripts: `kb/_uc_cur_zscheme_dryrun.py` |
| `kb/uc_cur_zseq.json` | scripts: `kb/_authority_recode_apply.py`, `kb/_pols_remint.py`, `kb/_uc_cur_zscheme_apply.py`, `kb/_zband_retire_apply.py` | scripts: `kb/_pols_remint.py`, `kb/_uc_cur_zscheme_apply.py` |
| `kb/ui_pass_ledger.json` | scripts: `scripts/ui_pass.py` | — |
| `kb/unclassified_assignments.json` | scripts: `kb/_apply_unclassified_triage.py`, `kb/_build_exhibits_related.py`, `kb/_build_exhibits_review.py`, `kb/_fold_unclassified.py`, `kb/_preseed_unclassified.py`, `kb/_sweep_exhibit_titles.py`, `kb/curator_label.py`, `kb/exhibit_ai_checked.py` | scripts: `kb/_apply_unclassified_triage.py` · committed by: `daily-dashboard.yml` |
| `kb/unclassified_fold` | none found | committed by: `daily-dashboard.yml`, `receipt-slim.yml` |
| `kb/unclassified_fold/*/report.json` | scripts: `kb/_build_commons_status.py` | — |
| `kb/unclassified_fold/retires.json` | scripts: `kb/credential_aliases.py` | committed by: `cred-pairs-apply.yml` |
| `kb/unclassified_preseed.json` | scripts: `kb/_preseed_unclassified.py` | scripts: `kb/_preseed_unclassified.py` · committed by: `cer-procedures.yml` |
| `kb/unclassified_suggestions.json` | scripts: `kb/_build_exhibits_review.py`, `kb/_cer_procedures.py`, `kb/_fold_unclassified.py`, `kb/_suggest_unclassified.py` | scripts: `kb/_suggest_unclassified.py` · committed by: `daily-dashboard.yml` |
| `kb/unified_titles.json` | scripts: `excel_to_dashboard.py`, `kb/_ap_official_titles.py`, `kb/_apply_left_map.py`, `kb/_audit_exhibits.py`, `kb/_build_adopt_page.py`, `kb/_build_agency_issuers.py`, `kb/_build_commons_status.py`, `kb/_build_deck_numbers.py`, `kb/_build_exhibit_repoint_list.py`, `kb/_build_exhibits_related.py`, `kb/_build_exhibits_review.py`, `kb/_build_left_map.py`, `kb/_build_roep_display.py`, `kb/_build_sheet181_rename_plan.py`, `kb/_build_side_by_side.py`, `kb/_build_standards_rename_plan.py`, `kb/_cer_decision_apply.py`, `kb/_cer_procedures.py`, `kb/_clep_fold_apply.py`, `kb/_clep_official_titles.py`, `kb/_cred_rename_apply.py`, `kb/_cred_rename_dryrun.py`, `kb/_cred_rename_undo.py`, `kb/_curation_credentials_01.py`, `kb/_detect_cpl_type_dupes.py`, `kb/_eacr_dryrun.py`, `kb/_exhibit_common_subjects_load.py`, `kb/_exhibit_title_spacing.py`, `kb/_flag_hinky_exhibits.py`, `kb/_fold_unclassified.py`, `kb/_ib_fold_apply.py`, `kb/_ib_official_titles.py`, `kb/_match_cos_authority.py`, `kb/_merge_credentials.py`, `kb/_preseed_unclassified.py`, `kb/_retire_stale_titles_4519.py`, `kb/_seed_coci_articulations.py`, `kb/_sweep_exhibit_titles.py`, `kb/classify_exhibits.py`, `kb/curator_label.py`, `kb/exhibit_ai_checked.py`, `kb/exhibit_blocker_rules.py`, `kb/exhibit_name_check.py` | scripts: `kb/_flag_hinky_exhibits.py`, `kb/_fold_unclassified.py`, `kb/_seed_top50.py` · committed by: `cred-pairs-apply.yml`, `cred-rename-apply.yml`, `daily-dashboard.yml` |
| `kb/wexp_remint_out/<date>/alias_map.json` | scripts: `kb/alias_chain.py` | — |
| `kb/workplan_description_drafts.json` | scripts: `kb/_draft_workplan_descriptions.py` | — |
| `kb/workplan_goals_seed_plan.md` | none found | scripts: `kb/_seed_workplan_goals.py` |
| `kb/workplan_goals_snapshot.json` | scripts: `kb/_draft_workplan_descriptions.py`, `kb/_load_workplan_goals.py` | scripts: `kb/_load_workplan_goals.py` · committed by: `daily-dashboard.yml` |
| `kb/workplan_goals_validation.md` | none found | scripts: `kb/_validate_workplan_goals.py` |
| `kb/zband_retire_out/2026-09-03/capacity.json` | scripts: `kb/_zband_retire_dryrun.py` | — |
| `kb/zband_retire_out/2026-09-03/duplicates.json` | scripts: `kb/_zband_retire_dryrun.py` | — |
| `kb/zband_retire_out/2026-09-03/materialized.json` | scripts: `kb/_uc_cur_promote.py`, `kb/_zband_retire_apply.py` | — |
| `kb/zband_retire_out/<date>/alias_map.json` | scripts: `kb/alias_chain.py` | — |
| `kept_passing_*.json` | scripts: `kb/_program_requirements_college.py`, `kb/_program_requirements_wave.py` | — |
| `kept_unbound_*.json` | scripts: `kb/_program_requirements_college.py` | — |
| `kpi_cards.js` | pages: `CPL_Dashboard.html` | — |
| `kpi_history.json` | scripts: `excel_to_dashboard.py`, `fact-sheet/_build_students_units.py`, `scripts/innovation_showcase/build.py` | committed by: `daily-dashboard.yml` |
| `kpi_reorder.js` | pages: `CPL_Dashboard.html` | — |
| `library.js` | pages: `CPL_Dashboard.html` | — |
| `library/**/accessibility` | none found | committed by: `library-publish.yml` |
| `library/**/index.html` | none found | committed by: `library-publish.yml` |
| `library/*/img` | none found | committed by: `library-publish.yml` |
| `library/*/index.html` | none found | committed by: `library-publish.yml` |
| `library/adopt/adopt.js` | pages: `library/adopt/index.html` | — |
| `library/adopt/adopt_ai.json` | scripts: `kb/_build_adopt_page.py` | committed by: `daily-dashboard.yml` |
| `library/adopt/adopt_align.json` | scripts: `kb/_build_adopt_align.py`, `kb/_build_deck_bridge.py` | committed by: `daily-dashboard.yml` |
| `library/adopt/adopt_data.json` | tabs: `cpl-pathways`, `exhibits` · pages: `CPL_Dashboard.html`, `library/adopt/index.html` · scripts: `kb/_build_adopt_align.py`, `kb/_build_adopt_page.py`, `kb/_build_adult_ed_could_adopt.py`, `kb/_build_cpl_ai_join.py`, `kb/_build_program_certs.py`, `kb/_build_review_matches.py`, `kb/_build_roep_display.py` | committed by: `daily-dashboard.yml` |
| `library/adopt/adopt_more.json` | scripts: `kb/_build_adopt_align.py`, `kb/_build_adopt_page.py` | committed by: `daily-dashboard.yml` |
| `library/adopt/credential_skills.json` | tabs: `cpl-pathways` · pages: `library/adopt/index.html` · scripts: `kb/_build_commons_status.py`, `kb/_build_credential_skills_panel.py`, `kb/_build_deck_numbers.py`, `kb/_build_review_matches.py` | — |
| `library/adopt/evidence.js` | pages: `library/adopt/evidence/index.html`, `library/adopt/index.html` | — |
| `library/adopt/evidence/ratings` | none found | committed by: `typesafe-smoke.yml` |
| `library/adopt/evidence/ratings.json` | scripts: `kb/_request_evidence_scores.py` | — |
| `library/adopt/exhibit_draft.js` | pages: `library/adopt/evidence/index.html`, `library/adopt/index.html` | — |
| `library/adopt/fields` | none found | committed by: `daily-dashboard.yml` |
| `library/adopt/index.html` | none found | committed by: `first-light-apply.yml` |
| `library/adopt/review.js` | pages: `library/adopt/index.html` | — |
| `library/adopt/review_matches.json` | scripts: `kb/_build_review_matches.py` | committed by: `daily-dashboard.yml` |
| `library/adult-ed-cpl-starting-points/caep_core.json` | scripts: `kb/_build_adult_ed_could_adopt.py`, `kb/_build_adult_ed_noncredit_exam.py` | scripts: `kb/_build_adult_ed_could_adopt.py`, `kb/_build_adult_ed_noncredit_exam.py` · committed by: `cer-procedures.yml`, `daily-dashboard.yml` |
| `library/adult-ed-cpl-starting-points/caep_details.json` | scripts: `kb/_build_adult_ed_could_adopt.py` | committed by: `cer-procedures.yml` |
| `library/adult-ed-cpl-starting-points/classes_by_credential.json` | tabs: `cpl-pathways` · scripts: `kb/_build_cpl_pathways_candidates.py` | committed by: `cer-procedures.yml`, `daily-dashboard.yml` |
| `library/cpl-innovation-showcase` | none found | committed by: `stories-sync.yml` |
| `library/cpl-innovation-showcase/index.html` | none found | committed by: `daily-dashboard.yml` |
| `library/cpl-opportunity/index.html` | scripts: `scripts/ui_pass.py` | — |
| `library/index.html` | none found | committed by: `first-light-apply.yml` |
| `library/my-cpl-story` | none found | committed by: `stories-sync.yml` |
| `library/my-cpl-story/index.html` | none found | committed by: `daily-dashboard.yml` |
| `library/photos` | none found | committed by: `first-light-apply.yml` |
| `library/photos/hero_photos.json` | tabs: `first-light` | — |
| `library/public_library.js` | pages: `library/index.html` | — |
| `library/story_hero.js` | tabs: `cpl-pathways`, `library` · pages: `funding-model/index.html`, `library/adopt/index.html`, `library/index.html` | — |
| `library_export.js` | tabs: `library` | — |
| `library_remediate.js` | tabs: `library` | — |
| `list.json` | workflows: `library-publish.yml` | — |
| `live_metrics.json` | tabs: `college-briefing`, `cpl-pathways` · pages: `fact-sheet/index.html`, `library/cpl-initiative-overview/index.html` · scripts: `excel_to_dashboard.py`, `fact-sheet/_build_students_units.py`, `kb/_build_deck_numbers.py`, `scripts/innovation_showcase/build.py`, `veteran-sprint-map/extract_military.py` · `edgefn:cpl-chat` | committed by: `daily-dashboard.yml` |
| `live_metrics_new.json` | workflows: `daily-dashboard.yml` | — |
| `map/probe_users_schema.py` | workflows: `map-users-schema-probe.yml` | — |
| `map/sync_landing_contacts.py` | workflows: `map-users-sync.yml` | — |
| `map/sync_map_users.py` | workflows: `map-users-sync.yml` | — |
| `map_cleanup_views.js` | pages: `CPL_Dashboard.html` | — |
| `map_data_quality.js` | pages: `CPL_Dashboard.html` | — |
| `map_export.js` | pages: `CPL_Dashboard.html` | — |
| `map_links.js` | pages: `CPL_Dashboard.html`, `fact-sheet/index.html`, `library/cpl-opportunity/index.html` | — |
| `map_team_queue.js` | pages: `CPL_Dashboard.html` | — |
| `map_users.js` | tabs: `map-queue` · pages: `CPL_Dashboard.html` | — |
| `master_report.js` | pages: `CPL_Dashboard.html` | — |
| `mid_outcomes_compare_*.json` | scripts: `kb/_mid_mapped_readiness.py`, `kb/_mid_readiness.py` | — |
| `migration_s761_subjects_college_saves_*.json` | scripts: `kb/_file_subjects_college_saves.py` | — |
| `mission_control.js` | pages: `CPL_Dashboard.html` | — |
| `named_gaps_*.json` | scripts: `kb/_harvest_gap_census.py`, `kb/_program_requirements_college.py` | — |
| `nav_groups.js` | pages: `CPL_Dashboard.html` | — |
| `nav_overlay.js` | pages: `CPL_Dashboard.html` | — |
| `nc_cip_picker.js` | tabs: `cip-crosswalk` | — |
| `nc_learning_partners.js` | pages: `CPL_Dashboard.html` | — |
| `not_in_catalog_round_<date>.json` | scripts: `kb/_program_confidence_bar.py` | — |
| `not_named_*.json` | scripts: `kb/_program_requirements_college.py` | — |
| `not_sent_*.json` | scripts: `kb/_program_requirements_college.py`, `kb/_program_requirements_wave.py` | — |
| `nudges/team_directory.json` | scripts: `nudges/build_nudges.py` | — |
| `our_process.js` | pages: `CPL_Dashboard.html` | — |
| `outcome_read_order.js` | pages: `CPL_Dashboard.html`, `library/adopt/evidence/index.html`, `library/adopt/index.html` | — |
| `outcome_source_words.js` | pages: `CPL_Dashboard.html` | — |
| `outline_links.js` | pages: `CPL_Dashboard.html`, `library/adopt/evidence/index.html`, `library/adopt/index.html` · scripts: `kb/_build_outline_links.py` | scripts: `kb/_build_outline_links.py` |
| `overmerge_out/*/alias_map.json` | scripts: `kb/_pile_mint_dryrun.py` | — |
| `package.json` | scripts: `kb/doctrine.py`, `scripts/ci_fast_select.py` | — |
| `partners/ctdl-exchange/seed/contract/file_kinds.json` | scripts: `partners/ctdl-exchange/seed/tools/check_drop.py` | — |
| `path_chart.js` | pages: `CPL_Dashboard.html` · scripts: `excel_to_dashboard.py` | — |
| `picks kb/<slug-with-underscores>_domain_map.json` | scripts: `kb/_build_domain_cpl_crosswalk.py` | — |
| `pipeline.js` | pages: `CPL_Dashboard.html` | — |
| `prior_*.json` | scripts: `kb/_program_discontinued.py` | — |
| `privacy.html` | scripts: `scripts/ui_pass.py` | — |
| `program_requirement_records_*.json` | scripts: `kb/_program_piles_s720_cabrillo.py`, `kb/_program_piles_s720_contracosta.py`, `kb/_program_piles_s720_ela.py`, `kb/_program_piles_s720_elcamino.py`, `kb/_program_piles_s720_ventura.py`, `kb/_program_piles_s721_butte.py`, `kb/_program_piles_s721_gavilan.py`, `kb/_program_piles_s721_orangecoast.py`, `kb/_program_piles_s721_paloverde.py`, `kb/_program_piles_s721_porterville.py`, `kb/_program_piles_s727_arc.py`, `kb/_program_piles_s727_canyons.py`, `kb/_program_piles_s727_persons.py`, `kb/_program_piles_s727_sbcc.py`, `kb/_program_piles_s727_shasta.py`, `kb/_program_piles_s730_lattc.py`, `kb/_program_piles_s730_saddleback.py`, `kb/_program_piles_s731_lbcc.py`, `kb/_program_piles_s739.py`, `kb/_program_pooled_s721.py` | — |
| `program_requirement_records_named_gaps_<date>_s680.json` | scripts: `kb/_program_named_gaps.py` | — |
| `program_requirements.js` | pages: `CPL_Dashboard.html` · scripts: `scripts/queue_status.py` | — |
| `program_requirements_reread_*_checked.json` | scripts: `kb/_program_piles_s727_canyons.py`, `kb/_program_piles_s727_persons.py`, `kb/_program_piles_s730_lattc.py` | — |
| `program_requirements_reread_s741_*_checked.json` | scripts: `kb/_program_piles_s741.py`, `kb/_program_piles_s742.py` | — |
| `program_requirements_reread_s742_*_checked.json` | scripts: `kb/_program_piles_s742.py` | — |
| `program_requirements_reread_s748_*_checked.json` | scripts: `kb/_program_piles_s748.py`, `kb/_program_piles_s748_sierra.py` | — |
| `program_requirements_reread_s750_*_checked.json` | scripts: `kb/_program_piles_s750.py` | — |
| `project_lifecycle.js` | pages: `CPL_Dashboard.html` | — |
| `projects_editor.js` | pages: `CPL_Dashboard.html` | — |
| `prototype/build_ccr_atlas.py` | workflows: `daily-dashboard.yml` | — |
| `prototype/ccr_atlas_data.json` | scripts: `kb/_build_ccr_atlas_extract.py`, `kb/_subjects_list_recode.py`, `prototype/build_ccr_atlas.py` | committed by: `daily-dashboard.yml` |
| `prototype/ccr_atlas_esl.js` | scripts: `prototype/build_ccr_atlas.py` | — |
| `prototype/ccr_atlas_esl.json` | scripts: `kb/_build_esl_fold_preview.py`, `prototype/build_ccr_atlas.py` | — |
| `prototype/ccr_atlas_graph.js` | scripts: `prototype/build_ccr_atlas.py` | — |
| `prototype/ccr_atlas_v1.html` | scripts: `prototype/build_ccr_atlas.py` | — |
| `prototype/ccr_cpl.json` | tabs: `cpl-pathways` · scripts: `kb/_build_ccr_cpl.py`, `prototype/globe/extract_globe_data.py` | committed by: `cred-pairs-apply.yml`, `cred-rename-apply.yml`, `daily-dashboard.yml` |
| `prototype/ccr_cpl_universe.json` | scripts: `kb/_build_ccr_cpl_universe.py` | committed by: `daily-dashboard.yml` |
| `prototype/ccr_cpl_universe_members.json` | scripts: `kb/_build_ccr_cpl_universe_members.py` | committed by: `daily-dashboard.yml` |
| `prototype/ccr_desc/*.json` | pages: `prototype/skyview.html` | — |
| `prototype/ccr_remint_blast.json` | scripts: `kb/_acct_repoint_dryrun.py`, `kb/_build_remint_blast_radius.py`, `kb/_subject_unfold.py` | committed by: `cred-pairs-apply.yml`, `cred-rename-apply.yml`, `daily-dashboard.yml` |
| `prototype/ccr_sky.json` | scripts: `kb/_build_ccr_sky.py` | committed by: `daily-dashboard.yml` |
| `prototype/ccr_universe.js` | scripts: `kb/_glyph_sweep.py`, `prototype/build_ccr_atlas.py` | — |
| `prototype/ccr_universe.json` | scripts: `kb/_acct_repoint_dryrun.py`, `kb/_build_ccr_cpl.py`, `kb/_build_ccr_sky.py`, `kb/_build_ccr_universe.py`, `kb/_build_commons_status.py`, `kb/_eths_remint.py`, `kb/_skyview_place_new_ids.py`, `prototype/build_ccr_atlas.py`, `prototype/globe/extract_globe_data.py` | — |
| `prototype/ccr_universe_cid.json` | scripts: `kb/_build_ccr_universe.py` | — |
| `prototype/ccr_universe_members.json` | scripts: `kb/_acct_repoint_dryrun.py`, `kb/_audit_control_number_claims.py`, `kb/_build_ccr_universe.py`, `kb/_eths_remint.py`, `kb/_skyview_place_new_ids.py`, `prototype/build_ccr_atlas.py` | — |
| `prototype/check_contrast.py` | workflows: `js-tests.yml` | — |
| `prototype/cobi_front/college_summits.json` | scripts: `prototype/cobi_front/pack_ridges.py` | scripts: `prototype/cobi_front/pack_ridges.py` |
| `prototype/cobi_front/skylines.json` | scripts: `prototype/cobi_front/pack_ridges.py` | — |
| `prototype/funding_video/.dur` | none found | scripts: `prototype/funding_video/render.mjs` |
| `prototype/funding_video/.music.wav` | none found | scripts: `prototype/funding_video/render.mjs` |
| `prototype/funding_video/figures.json` | scripts: `prototype/funding_video/build.py` | — |
| `prototype/funding_video/funding_in_motion.src.html` | scripts: `prototype/funding_video/build.py`, `prototype/funding_video/cues.py`, `prototype/funding_video/narrate.py` | — |
| `prototype/funding_video/funding_in_motion_n2.html` | scripts: `scripts/ui_pass.py` | — |
| `prototype/funding_video/funding_in_motion_s2.html` | scripts: `scripts/ui_pass.py` | — |
| `prototype/funding_video/narration_s1_layout.json` | scripts: `prototype/funding_video/build.py` | — |
| `prototype/funding_video/narration_s2_layout.json` | scripts: `prototype/funding_video/build.py` | — |
| `prototype/ironworker_video/ironworker_in_motion.html` | scripts: `prototype/ironworker_video/build.py` | scripts: `prototype/ironworker_video/build.py` |
| `prototype/ironworker_video/ironworker_in_motion.src.html` | scripts: `prototype/ironworker_video/build.py` | — |
| `prototype/mockup_harness/CPL_Dashboard.html` | scripts: `prototype/mockup_harness/capture.mjs`, `prototype/mockup_harness/capture_model_words.mjs`, `prototype/mockup_harness/capture_mycpl.mjs` | — |
| `prototype/mockup_harness/capture.json` | none found | scripts: `prototype/mockup_harness/capture_fact_sheet.mjs` |
| `prototype/mockup_harness/live_metrics.json` | scripts: `prototype/mockup_harness/capture_fact_sheet.mjs` | — |
| `prototype/noncredit_video/narration.json` | scripts: `prototype/noncredit_video/cues.py`, `prototype/noncredit_video/narrate.py` | — |
| `prototype/noncredit_video/narration_layout.json` | scripts: `prototype/noncredit_video/build.py`, `prototype/noncredit_video/cues.py` | scripts: `prototype/noncredit_video/cues.py`, `prototype/noncredit_video/narrate.py` |
| `prototype/noncredit_video/narration_words.json` | scripts: `prototype/noncredit_video/cues.py` | scripts: `prototype/noncredit_video/cues.py` |
| `prototype/noncredit_video/noncredit_in_motion.html` | scripts: `prototype/noncredit_video/build.py` | — |
| `prototype/noncredit_video/noncredit_in_motion.src.html` | scripts: `prototype/noncredit_video/build.py`, `prototype/noncredit_video/cues.py`, `prototype/noncredit_video/narrate.py` | — |
| `prototype/noncredit_video/noncredit_in_motion_narrated.html` | scripts: `prototype/noncredit_video/build.py` | — |
| `prototype/showcase_video/facts.json` | scripts: `prototype/showcase_video/build.py`, `prototype/showcase_video/script_doc.py` | — |
| `prototype/showcase_video/film.src.html` | none found | scripts: `prototype/showcase_video/build.py` |
| `prototype/showcase_video/narration.json` | scripts: `prototype/showcase_video/narrate.py`, `prototype/showcase_video/script_doc.py` | — |
| `prototype/showcase_video/narration_layout.json` | scripts: `prototype/showcase_video/build.py`, `prototype/showcase_video/script_doc.py` | scripts: `prototype/showcase_video/narrate.py` |
| `prototype/showcase_video/shots/meta.json` | scripts: `prototype/showcase_video/build.py` | — |
| `prototype/skyview.html` | scripts: `kb/_subjects_list_recode.py`, `prototype/build_ccr_atlas.py`, `scripts/ui_pass.py` | scripts: `prototype/build_ccr_atlas.py` · committed by: `daily-dashboard.yml` |
| `publish.json` | workflows: `library-publish.yml` | — |
| `quickstart.js` | pages: `CPL_Dashboard.html` | — |
| `raci.js` | pages: `CPL_Dashboard.html` | — |
| `read*.json` | scripts: `scripts/next_slo_colleges.py` | — |
| `read_*.json` | scripts: `kb/_build_commons_data_status.py`, `kb/_build_commons_status.py`, `kb/_elumen_renamed_course_pages.py`, `kb/_prefix_alias_census.py`, `scripts/next_slo_colleges.py` | — |
| `read_*_p*of*.json` | scripts: `kb/_course_outcomes_cerritos.py`, `kb/_course_outcomes_elcamino.py`, `kb/_course_outcomes_load.py`, `kb/_course_outcomes_read.py`, `kb/_course_outcomes_srweb.py`, `kb/_laccd_elumen_read.py`, `kb/_mid_outcomes_compare.py`, `scripts/cor_drop_intake.py` | — |
| `read_<run>_p1of1.json` | scripts: `kb/_course_outcomes_elcamino.py` | — |
| `receipt_*.json` | scripts: `kb/retired_titles.py` | — |
| `reflections/build_reflections_summary.py` | workflows: `weekly-reflections-summary.yml` | — |
| `reflections/summary.json` | scripts: `reflections/build_reflections_summary.py` | committed by: `weekly-reflections-summary.yml` |
| `remint_series_readings_rulings_<date>.json` | scripts: `kb/_authority_recode_apply.py` | — |
| `removed_*.json` | scripts: `kb/_course_title_cleanup_apply.py` | — |
| `renumbered_courses_s880_<date>.json` | scripts: `kb/_program_confidence_bar.py` | — |
| `report_generator.js` | pages: `CPL_Dashboard.html` | — |
| `reports/CPL_Master_Report.docx` | none found | committed by: `daily-dashboard.yml` |
| `reports/projects/*.docx` | none found | committed by: `daily-dashboard.yml` |
| `reports_*.json` | scripts: `kb/_course_outcomes_cerritos.py` | — |
| `resource_links.js` | tabs: `cpl-pathways` · pages: `CPL_Dashboard.html`, `fact-sheet/index.html`, `funding-model/index.html`, `library/adopt/evidence/index.html`, `library/adopt/index.html`, `library/adult-ed-cpl-starting-points/index.html`, `library/index.html` | — |
| `review_<date>.json` | scripts: `kb/_program_requirements_load.py` | — |
| `reviewer_signin.js` | pages: `CPL_Dashboard.html`, `prototype/ccr_atlas_v1.html`, `prototype/skyview.html` · scripts: `scripts/cobix_merge.py` | — |
| `roadmap_archive*.md` | scripts: `kb/_consolidation_loss_audit.py` | — |
| `rolled_back_*.json` | scripts: `kb/_cer_decision_apply.py` | — |
| `saved_<date>T14-47-52Z.json` | scripts: `kb/_exhibit_common_subjects_load.py` | — |
| `scripts/a11y.js` | scripts: `scripts/library_check.py` | — |
| `scripts/build_pathways_classes.js` | workflows: `cer-procedures.yml`, `daily-dashboard.yml` | — |
| `scripts/build_priority_items.js` | workflows: `commons-data-main.yml` | — |
| `scripts/catalog_framing.py` | workflows: `catalog-framing.yml` | — |
| `scripts/census_rebuild_on_tip.sh` | workflows: `harvest-gap-census.yml` | — |
| `scripts/check_counts_in_logs.js` | workflows: `js-tests.yml` | — |
| `scripts/check_generated.sh` | workflows: `js-tests.yml` | — |
| `scripts/ci_fast_py.py` | workflows: `js-tests.yml` | — |
| `scripts/ci_fast_py_serial.txt` | scripts: `scripts/ci_fast_py.py` | — |
| `scripts/ci_fast_select.py` | workflows: `js-tests.yml` | — |
| `scripts/close_job_rulings.py` | workflows: `commons-data-main.yml` | — |
| `scripts/cobi_snapshot_views.json` | modules: `scripts/cobi_snapshot.js` | — |
| `scripts/cobix_merge.py` | workflows: `cobix-merge.yml` | — |
| `scripts/commons_clickthrough.js` | workflows: `commons-clickthrough.yml` | — |
| `scripts/commons_clickthrough.json` | modules: `scripts/commons_clickthrough.js` | — |
| `scripts/cor_drop_intake.py` | workflows: `cor-wave-intake.yml` | — |
| `scripts/cpl_funding.js` | modules: `scripts/build_funding_faq.js` | — |
| `scripts/daily_build.sh` | workflows: `daily-dashboard.yml` | — |
| `scripts/daily_gate.sh` | workflows: `daily-dashboard.yml` | — |
| `scripts/database_check.py` | workflows: `database-check.yml` | — |
| `scripts/fetch_gallery_thumbs.py` | workflows: `first-light-gallery-thumbs.yml` | — |
| `scripts/fetch_sierra_art.py` | workflows: `sierra-art-fetch.yml` | — |
| `scripts/innovation_showcase/build.py` | workflows: `daily-dashboard.yml` | — |
| `scripts/innovation_showcase/showcase_inputs.json` | scripts: `scripts/innovation_showcase/build.py` | — |
| `scripts/innovation_showcase/showcase_template.html` | scripts: `scripts/innovation_showcase/build.py` | — |
| `scripts/innovation_showcase/stories.json` | scripts: `scripts/innovation_showcase/build.py`, `scripts/stories_sync.py` | scripts: `scripts/stories_sync.py` · committed by: `stories-sync.yml` |
| `scripts/innovation_showcase/stories_template.html` | scripts: `scripts/innovation_showcase/build.py` | — |
| `scripts/install_browser.sh` | workflows: `catalog-framing.yml`, `college-page-read.yml`, `commons-clickthrough.yml`, `commons-handover-pickup.yml`, `course-outcomes-read.yml`, `course-outline-census.yml`, `course-outline-index.yml`, `cpl-stories.yml`, `first-light-apply.yml`, `library-publish.yml`, `live-pages.yml`, `program-course-fetch.yml`, `program-requirements-college.yml`, `program-requirements-pilot.yml`, `program-requirements-wave.yml`, `program-sequence-ppm.yml`, `program-source-census.yml`, `second-reader.yml`, `typesafe-smoke.yml` | — |
| `scripts/k10_disclosure_check.py` | workflows: `k10-disclosure-check.yml` | — |
| `scripts/kb/non_ccc_institutions.json` | modules: `scripts/funding_map_row_landing.js` | — |
| `scripts/kb/reference/cobi_area_bots.json` | modules: `scripts/build_priority_items.js` | — |
| `scripts/kb/status/commons_data.json` | modules: `scripts/build_priority_items.js` | — |
| `scripts/kb/status/priority_items.json` | modules: `scripts/commons_clickthrough.js` | — |
| `scripts/library_check.config.js` | scripts: `scripts/library_check.py` | — |
| `scripts/library_check.py` | workflows: `library-publish.yml` | — |
| `scripts/library_drafts/how-to-confirm-and-qualify-for-cpl-funding-mwdvs6l1/draft.html` | scripts: `scripts/library_drafts/how-to-confirm-and-qualify-for-cpl-funding-mwdvs6l1/write_receipt.py` | scripts: `scripts/library_drafts/how-to-confirm-and-qualify-for-cpl-funding-mwdvs6l1/build.mjs` |
| `scripts/library_drafts/how-to-confirm-and-qualify-for-cpl-funding-mwdvs6l1/library` | scripts: `scripts/library_drafts/how-to-confirm-and-qualify-for-cpl-funding-mwdvs6l1/build.mjs` | — |
| `scripts/library_drafts/how-to-confirm-and-qualify-for-cpl-funding-mwdvs6l1/main.html` | scripts: `scripts/library_drafts/how-to-confirm-and-qualify-for-cpl-funding-mwdvs6l1/build.mjs` | — |
| `scripts/library_drafts/how-to-confirm-and-qualify-for-cpl-funding-mwdvs6l1/panel.html` | scripts: `scripts/library_drafts/how-to-confirm-and-qualify-for-cpl-funding-mwdvs6l1/build.mjs` | — |
| `scripts/library_publish.py` | workflows: `library-publish.yml` | — |
| `scripts/live_pages.js` | workflows: `live-pages.yml` | — |
| `scripts/mid_outcomes_compare_publish.py` | workflows: `mid-outcomes-compare.yml` | — |
| `scripts/pages_size_check.sh` | workflows: `js-tests.yml` | — |
| `scripts/pin_status_data.sh` | workflows: `js-tests.yml` | — |
| `scripts/pr_change_same.py` | workflows: `js-tests.yml` | — |
| `scripts/publish_skyview_desc_shards.sh` | workflows: `daily-dashboard.yml`, `skyview-desc-shards.yml` | — |
| `scripts/push_run_files.sh` | workflows: `cer-procedures.yml`, `harvest-gap-census.yml`, `mid-outcomes-compare.yml` | — |
| `scripts/queue_status.py` | workflows: `harvest-gap-census.yml` | — |
| `scripts/repo_size_guard.py` | workflows: `cor-wave-intake.yml`, `js-tests.yml`, `repo-size-guard.yml` | — |
| `scripts/report.json` | none found | modules: `scripts/live_pages.js` |
| `scripts/report.txt` | none found | modules: `scripts/cobi_snapshot.js` |
| `scripts/stamp_asset_versions.py` | workflows: `pages.yml` | — |
| `scripts/stories_sync.py` | workflows: `stories-sync.yml` | — |
| `scripts/story_logos_file.py` | workflows: `story-logos.yml` | — |
| `scripts/supabase_migrate.py` | workflows: `supabase-migrate.yml` | — |
| `scripts/tab_review_sheet/fs/capture.json` | none found | modules: `scripts/tab_review_sheet/capture.js` |
| `scripts/tab_review_sheet/fs/snapshot.json` | modules: `scripts/tab_review_sheet/capture.js`, `scripts/tab_review_sheet/tab.js` | — |
| `session_*_handoff.md` | scripts: `kb/_build_how_numbers.py`, `kb/_build_session_spend.py` | — |
| `sierra/art/*.webp` | none found | committed by: `sierra-art-fetch.yml` |
| `sierra/art/fetched.json` | none found | scripts: `scripts/fetch_sierra_art.py` · committed by: `sierra-art-fetch.yml` |
| `sierra/art/manifest.json` | tabs: `first-light` | — |
| `sierra/index.html` | scripts: `scripts/ui_pass.py` | — |
| `sierra/sidebar.js` | tabs: `cpl-pathways`, `library`, `sierra-training` · pages: `fact-sheet/index.html`, `funding-model/index.html`, `library/adding-cpl-coordinator-noncredit-lead-to-map-mwauxci5/index.html`, `library/adopt/index.html`, `library/adult-ed-cpl-starting-points/index.html`, `library/cable-splicer-cpl-opportunities-mwmo31a1/index.html`, `library/chancellor-summit-address/index.html`, `library/college-collections-plan/index.html`, `library/cpl-initiative-overview/index.html`, `library/cpl-opportunity/index.html`, `library/cpl-pathways-partners-ppm-cvc-assist/index.html`, `library/dsp-credit-starting-points/index.html`, `library/ell-healthcare-pathways-cpl-starting-points-v2-draft/index.html`, `library/ell-healthcare-pathways-cpl-starting-points-v3-draft/index.html`, `library/ell-healthcare-pathways-cpl-starting-points/index.html`, `library/ell-iet-cpl-starting-points/index.html`, `library/index.html`, `library/jst-how-to-obtain-and-upload-to-map-mwdq6m67/index.html`, `library/module-3-3-counseling-faculty-mxnwzwic/index.html`, `library/module-4-1-supporting-cpl-for-veterans-mxmfm9nw/index.html`, `library/noncredit-to-credit-how-noncredit-learning-can-result-in-cre-mw53clp5/index.html`, `library/the-new-exhibit-module-training-guide-mxhsklz6/index.html` | — |
| `sierra/sierra.js` | pages: `sierra/index.html` | — |
| `sierra_training.js` | pages: `CPL_Dashboard.html` | — |
| `sierra_wording_check.js` | tabs: `sierra-training` | — |
| `statewide/_probe_exhibit_authority.py` | workflows: `statewide-probe-authority.yml` | — |
| `statewide_interactive.js` | pages: `CPL_Dashboard.html` · scripts: `excel_to_dashboard.py` | — |
| `subject_code_decisions_cerritos_<date>.json` | scripts: `kb/_build_local_subject_recommendations.py` | — |
| `tabs.js` | pages: `CPL_Dashboard.html` | — |
| `team_phrase*.js` | scripts: `scripts/cobix_merge.py` | — |
| `team_phrase.js` | pages: `CPL_Dashboard.html`, `prototype/ccr_atlas_v1.html`, `prototype/skyview.html` | — |
| `team_phrase_header.js` | pages: `CPL_Dashboard.html` | — |
| `team_phrases.js` | pages: `CPL_Dashboard.html` | — |
| `tests/acct_repoint_dryrun_test.py` | workflows: `js-tests.yml` | — |
| `tests/active_colleges_ccc_test.py` | workflows: `js-tests.yml` | — |
| `tests/admin_live_banner_control.test.js` | workflows: `js-tests.yml` | — |
| `tests/adopt_align_build_test.py` | workflows: `js-tests.yml` | — |
| `tests/adopt_page_build_test.py` | workflows: `js-tests.yml` | — |
| `tests/adult_ed_could_adopt_nightly_test.py` | workflows: `js-tests.yml` | — |
| `tests/adult_ed_could_adopt_test.py` | workflows: `js-tests.yml` | — |
| `tests/adult_ed_noncredit_exam_test.py` | workflows: `js-tests.yml` | — |
| `tests/adult_ed_rebuild_test.py` | workflows: `js-tests.yml` | — |
| `tests/agency_issuers_build_test.py` | workflows: `js-tests.yml` | — |
| `tests/alias_chain_single_source_test.py` | workflows: `js-tests.yml` | — |
| `tests/alignment_remint_apply_test.py` | workflows: `js-tests.yml` | — |
| `tests/alignment_remint_dryrun_test.py` | workflows: `js-tests.yml` | — |
| `tests/american_spelling_test.py` | workflows: `js-tests.yml` | — |
| `tests/anchor_rekey_dryrun_test.py` | workflows: `js-tests.yml` | — |
| `tests/annual_goals_activity_grouping_test.py` | workflows: `js-tests.yml` | — |
| `tests/annual_goals_contrast_test.py` | workflows: `js-tests.yml` | — |
| `tests/annual_goals_reflect_all_projects_test.py` | workflows: `js-tests.yml` | — |
| `tests/ap_official_titles_test.py` | workflows: `js-tests.yml` | — |
| `tests/apply_concurrency_test.py` | workflows: `js-tests.yml` | — |
| `tests/apply_curation_rulings_test.py` | workflows: `js-tests.yml` | — |
| `tests/area_hunt_seeds_totals_test.py` | workflows: `js-tests.yml` | — |
| `tests/assign_from_panel_build_test.py` | workflows: `js-tests.yml` | — |
| `tests/athl_four_remint_test.py` | workflows: `js-tests.yml` | — |
| `tests/audit_exhibits_spacing_test.py` | workflows: `js-tests.yml` | — |
| `tests/authority_codes_seed_test.py` | workflows: `js-tests.yml` | — |
| `tests/authority_recode_apply_test.py` | workflows: `js-tests.yml` | — |
| `tests/authority_recode_dryrun_test.py` | workflows: `js-tests.yml` | — |
| `tests/bash_read_guard_test.py` | workflows: `js-tests.yml` | — |
| `tests/blocked_catalogs_test.py` | workflows: `js-tests.yml` | — |
| `tests/blocked_hosts_test.py` | workflows: `js-tests.yml` | — |
| `tests/blueprint_rekey_m1073_test.py` | workflows: `js-tests.yml` | — |
| `tests/browser_install_single_source_test.py` | workflows: `js-tests.yml` | — |
| `tests/budget_ledger_structure_test.py` | workflows: `js-tests.yml` | — |
| `tests/budget_section_first_light_test.py` | workflows: `js-tests.yml` | — |
| `tests/calbright_catalog_s793_test.py` | workflows: `js-tests.yml` | — |
| `tests/card_descriptions_carry_test.py` | workflows: `js-tests.yml` | — |
| `tests/catalog_check_round_test.py` | workflows: `js-tests.yml` | — |
| `tests/catalog_coverage_test.py` | workflows: `js-tests.yml` | — |
| `tests/ccc_metric_test.py` | workflows: `js-tests.yml` | — |
| `tests/ccn_objectives_test.py` | workflows: `js-tests.yml` | — |
| `tests/ccr_confidence_rules_test.py` | workflows: `js-tests.yml` | — |
| `tests/ccr_cpl_payload_test.py` | workflows: `js-tests.yml` | — |
| `tests/ccr_cpl_universe_members_test.py` | workflows: `js-tests.yml` | — |
| `tests/ccr_cpl_universe_test.py` | workflows: `js-tests.yml` | — |
| `tests/ccr_doubt_test.py` | workflows: `js-tests.yml` | — |
| `tests/ccr_level_layout_test.py` | workflows: `js-tests.yml` | — |
| `tests/ccr_rules_g_m_test.py` | workflows: `js-tests.yml` | — |
| `tests/ccr_seed_confirm_test.py` | workflows: `js-tests.yml` | — |
| `tests/ccr_seed_recheck_dryrun_test.py` | workflows: `js-tests.yml` | — |
| `tests/ccr_sky_payload_test.py` | workflows: `js-tests.yml` | — |
| `tests/ccr_universe_cid_test.py` | workflows: `js-tests.yml` | — |
| `tests/ccr_universe_members_test.py` | workflows: `js-tests.yml` | — |
| `tests/ccr_universe_orbits_test.py` | workflows: `js-tests.yml` | — |
| `tests/ccsf_code_rekey_s866n_test.py` | workflows: `js-tests.yml` | — |
| `tests/ccsf_curricunet_route_test.py` | workflows: `js-tests.yml` | — |
| `tests/ccsf_outcomes_only_test.py` | workflows: `js-tests.yml` | — |
| `tests/cdc_sharing_build_test.py` | workflows: `js-tests.yml` | — |
| `tests/cer_classifier_rules_size_test.py` | workflows: `js-tests.yml` | — |
| `tests/cer_decision_apply_retry_test.py` | workflows: `js-tests.yml` | — |
| `tests/cer_decision_apply_test.py` | workflows: `js-tests.yml` | — |
| `tests/cer_procedures_test.py` | workflows: `js-tests.yml` | — |
| `tests/cerritos_slo_reports_test.py` | workflows: `js-tests.yml` | — |
| `tests/cert_naming_test.py` | workflows: `js-tests.yml` | — |
| `tests/chabot_code_rekey_s866n_test.py` | workflows: `js-tests.yml` | — |
| `tests/chatbox_exhibits_sync_test.py` | workflows: `js-tests.yml` | — |
| `tests/chatbox_ghost_delete_test.py` | workflows: `js-tests.yml` | — |
| `tests/check_generated_covers_status_test.py` | workflows: `js-tests.yml` | — |
| `tests/check_generated_vault_absent_test.py` | workflows: `js-tests.yml` | — |
| `tests/ci_fast_py_test.py` | workflows: `js-tests.yml` | — |
| `tests/ci_fast_select_test.py` | workflows: `js-tests.yml` | — |
| `tests/cid_claim_audit_test.py` | workflows: `js-tests.yml` | — |
| `tests/cid_pattern_folds_groups_current_test.py` | workflows: `js-tests.yml` | — |
| `tests/cid_pattern_folds_test.py` | workflows: `js-tests.yml` | — |
| `tests/citrus_courseleaf_objectives_test.py` | workflows: `js-tests.yml` | — |
| `tests/citrus_subjects_sam_2026_12_07_test.py` | workflows: `js-tests.yml` | — |
| `tests/clep_official_titles_test.py` | workflows: `js-tests.yml` | — |
| `tests/clock_time_guard_test.py` | workflows: `js-tests.yml` | — |
| `tests/close_job_rulings_test.py` | workflows: `js-tests.yml` | — |
| `tests/closest_mid_links_test.py` | workflows: `js-tests.yml` | — |
| `tests/cobi_live_banner.test.js` | workflows: `js-tests.yml` | — |
| `tests/cobix_merge_test.py` | workflows: `js-tests.yml` | — |
| `tests/cobix_watch_test.py` | workflows: `js-tests.yml` | — |
| `tests/coci_campus_letter_test.py` | workflows: `js-tests.yml` | — |
| `tests/coci_desc_clean_test.py` | workflows: `js-tests.yml` | — |
| `tests/coci_false_college_rows_test.py` | workflows: `js-tests.yml` | — |
| `tests/coci_flags_test.py` | workflows: `js-tests.yml` | — |
| `tests/coci_lookup_build_test.py` | workflows: `js-tests.yml` | — |
| `tests/coci_offerings_sync_chunk_test.py` | workflows: `js-tests.yml` | — |
| `tests/coci_program_cip_test.py` | workflows: `js-tests.yml` | — |
| `tests/coci_topics_not_applicable_test.py` | workflows: `js-tests.yml` | — |
| `tests/collect_hunts_test.py` | workflows: `js-tests.yml` | — |
| `tests/collection_totals_sql_proof.py` | workflows: `js-tests.yml` | — |
| `tests/college_activity_applied_rate_test.py` | workflows: `js-tests.yml` | — |
| `tests/college_briefing_publish_suppression_test.py` | workflows: `college-briefing-publish.yml`, `js-tests.yml` | — |
| `tests/college_contacts_harvest_runner_test.py` | workflows: `js-tests.yml` | — |
| `tests/college_contacts_harvest_sql_test.py` | workflows: `js-tests.yml` | — |
| `tests/college_page_read_frame_test.py` | workflows: `js-tests.yml` | — |
| `tests/college_page_read_test.py` | workflows: `js-tests.yml` | — |
| `tests/college_short_names_apply_test.py` | workflows: `js-tests.yml` | — |
| `tests/column_grants_sql_proof.py` | workflows: `js-tests.yml` | — |
| `tests/commons_cost_read_test.py` | workflows: `js-tests.yml` | — |
| `tests/commons_data_live_test.py` | workflows: `js-tests.yml` | — |
| `tests/commons_data_main_built_test.py` | workflows: `js-tests.yml` | — |
| `tests/commons_data_status_build_test.py` | workflows: `js-tests.yml` | — |
| `tests/commons_handover_note_sql_proof.py` | workflows: `js-tests.yml` | — |
| `tests/commons_handover_sql_proof.py` | workflows: `js-tests.yml` | — |
| `tests/commons_status_build_test.py` | workflows: `js-tests.yml` | — |
| `tests/context_budget_test.py` | workflows: `js-tests.yml` | — |
| `tests/cor_drop_intake_test.py` | workflows: `cor-wave-intake.yml`, `js-tests.yml` | — |
| `tests/cor_export_requests_dec9_test.py` | workflows: `js-tests.yml` | — |
| `tests/cor_route_templates_test.py` | workflows: `js-tests.yml` | — |
| `tests/cor_source_found_test.py` | workflows: `js-tests.yml` | — |
| `tests/cor_still_needed_test.py` | workflows: `js-tests.yml` | — |
| `tests/cor_wave_intake_workflow_test.py` | workflows: `js-tests.yml` | — |
| `tests/cor_wave_merge_rule_test.py` | workflows: `js-tests.yml` | — |
| `tests/course_id_route_test.py` | workflows: `js-tests.yml` | — |
| `tests/course_list_additions_test.py` | workflows: `js-tests.yml` | — |
| `tests/course_list_test.py` | workflows: `js-tests.yml` | — |
| `tests/course_outcomes_delete_by_flag_sql_test.py` | workflows: `js-tests.yml` | — |
| `tests/course_outcomes_header_fix_test.py` | workflows: `js-tests.yml` | — |
| `tests/course_outcomes_load_test.py` | workflows: `js-tests.yml` | — |
| `tests/course_outcomes_objectives_standing_test.py` | workflows: `cor-wave-intake.yml`, `course-outcomes-load.yml`, `js-tests.yml` | — |
| `tests/course_outcomes_read_test.py` | workflows: `js-tests.yml` | — |
| `tests/course_outline_census_test.py` | workflows: `js-tests.yml` | — |
| `tests/course_outline_index_test.py` | workflows: `js-tests.yml` | — |
| `tests/course_outline_registry_fill_test.py` | workflows: `js-tests.yml` | — |
| `tests/course_rescore_test.py` | workflows: `js-tests.yml` | — |
| `tests/course_subject_moves_test.py` | workflows: `js-tests.yml` | — |
| `tests/course_title_cleanup_apply_test.py` | workflows: `js-tests.yml` | — |
| `tests/course_title_mojibake_test.py` | workflows: `js-tests.yml` | — |
| `tests/courses_dec26_filer_test.py` | workflows: `js-tests.yml` | — |
| `tests/courses_dec27_filer_test.py` | workflows: `js-tests.yml` | — |
| `tests/courses_list_refused_row_test.py` | workflows: `js-tests.yml` | — |
| `tests/cpl_analytics_t7_test.py` | workflows: `js-tests.yml` | — |
| `tests/cpl_funding_nc_transition_sql_proof.py` | workflows: `js-tests.yml` | — |
| `tests/cpl_memory_doc_build_test.py` | workflows: `js-tests.yml` | — |
| `tests/cpl_memory_insert_caps_test.py` | workflows: `js-tests.yml` | — |
| `tests/cpl_pathway_membership_test.py` | workflows: `js-tests.yml` | — |
| `tests/cpl_stories_schema_test.py` | workflows: `js-tests.yml` | — |
| `tests/cr_recommended_test.py` | workflows: `js-tests.yml` | — |
| `tests/cr_reference_rules_test.py` | workflows: `js-tests.yml` | — |
| `tests/cr_review_d9_test.py` | workflows: `js-tests.yml` | — |
| `tests/cr_units_subjects_test.py` | workflows: `js-tests.yml` | — |
| `tests/cred_rename_fold_issuer_test.py` | workflows: `js-tests.yml` | — |
| `tests/cred_rename_row_move_receipt_test.py` | workflows: `js-tests.yml` | — |
| `tests/credential_catalog_issuer_key_test.py` | workflows: `js-tests.yml` | — |
| `tests/credential_catalog_sync_test.py` | workflows: `js-tests.yml` | — |
| `tests/credential_catalog_widening_test.py` | workflows: `js-tests.yml` | — |
| `tests/credential_family_apply_test.py` | workflows: `js-tests.yml` | — |
| `tests/credential_family_fold_contact_test.py` | workflows: `js-tests.yml` | — |
| `tests/credential_family_test.py` | workflows: `js-tests.yml` | — |
| `tests/credential_issuers_test.py` | workflows: `js-tests.yml` | — |
| `tests/credential_link_check_test.py` | workflows: `js-tests.yml` | — |
| `tests/credential_reference_statewide_basis_test.py` | workflows: `js-tests.yml` | — |
| `tests/credential_review_sites_test.py` | workflows: `js-tests.yml` | — |
| `tests/credential_review_stale_issuer_test.py` | workflows: `js-tests.yml` | — |
| `tests/credential_title_resolver_single_source_test.py` | workflows: `js-tests.yml` | — |
| `tests/credential_title_resolver_test.py` | workflows: `js-tests.yml` | — |
| `tests/credential_volume_refresh_sql_proof.py` | workflows: `js-tests.yml` | — |
| `tests/credit_catalogs_filing_test.py` | workflows: `js-tests.yml` | — |
| `tests/csr_code_history_test.py` | workflows: `js-tests.yml` | — |
| `tests/csr_confirm_authority_test.py` | workflows: `js-tests.yml` | — |
| `tests/csr_procedures_test.py` | workflows: `js-tests.yml` | — |
| `tests/csr_quarterly_probe_test.py` | workflows: `js-tests.yml` | — |
| `tests/csr_seed_keeps_codes_test.py` | workflows: `js-tests.yml` | — |
| `tests/csr_subjects_audit_s776_test.py` | workflows: `js-tests.yml` | — |
| `tests/csr_trail_rules_test.py` | workflows: `js-tests.yml` | — |
| `tests/ctdl_exchange_seed_test.py` | workflows: `js-tests.yml` | — |
| `tests/curator_label_test.py` | workflows: `js-tests.yml` | — |
| `tests/custom_report_duplicate_view_test.py` | workflows: `js-tests.yml` | — |
| `tests/custom_report_payload_test.py` | workflows: `js-tests.yml`, `map-custom-report-load.yml` | — |
| `tests/custom_report_response_test.py` | workflows: `js-tests.yml` | — |
| `tests/daily_scrape_fails_loudly_test.py` | workflows: `js-tests.yml` | — |
| `tests/dash_headline_units_test.py` | workflows: `js-tests.yml` | — |
| `tests/dash_path_to_2030_test.py` | workflows: `js-tests.yml` | — |
| `tests/dash_reports_funding_unchanged_test.py` | workflows: `js-tests.yml` | — |
| `tests/dashboard_feed_test.py` | workflows: `js-tests.yml` | — |
| `tests/database_check_test.py` | workflows: `js-tests.yml` | — |
| `tests/dated_output_prune_test.py` | workflows: `js-tests.yml` | — |
| `tests/deanza_code_rekey_s781n_test.py` | workflows: `js-tests.yml` | — |
| `tests/deck_bridge_test.py` | workflows: `js-tests.yml` | — |
| `tests/deck_example_test.py` | workflows: `js-tests.yml` | — |
| `tests/deck_numbers_test.py` | workflows: `js-tests.yml` | — |
| `tests/delta_handover_convert_test.py` | workflows: `js-tests.yml` | — |
| `tests/dependency_map_on_main_test.py` | workflows: `js-tests.yml` | — |
| `tests/dependency_map_test.py` | workflows: `js-tests.yml` | — |
| `tests/discipline_blanks_worklist_test.py` | workflows: `js-tests.yml` | — |
| `tests/discipline_edge_fill_test.py` | workflows: `js-tests.yml` | — |
| `tests/display_receipt_store_test.py` | workflows: `js-tests.yml` | — |
| `tests/docket_rulings_test.py` | workflows: `js-tests.yml` | — |
| `tests/docs_audit_test.py` | workflows: `js-tests.yml` | — |
| `tests/docs_index_build_test.py` | workflows: `js-tests.yml` | — |
| `tests/doctrine_lookup_test.py` | workflows: `js-tests.yml` | — |
| `tests/durations.json` | none found | committed by: `test-durations-refresh.yml` |
| `tests/eacr_matrix_payload_test.py` | workflows: `js-tests.yml` | — |
| `tests/el_camino_outlines_test.py` | workflows: `js-tests.yml` | — |
| `tests/elumen_campus_prefix_test.py` | workflows: `js-tests.yml` | — |
| `tests/emptied_title_guard_test.py` | workflows: `js-tests.yml` | — |
| `tests/esl_fold_spotcheck_test.py` | workflows: `js-tests.yml` | — |
| `tests/esl_monthly_pass_test.py` | workflows: `js-tests.yml` | — |
| `tests/esl_reader_and_ladder_test.py` | workflows: `js-tests.yml` | — |
| `tests/esl_relevel_bands_test.py` | workflows: `js-tests.yml` | — |
| `tests/esl_sheet_apply_test.py` | workflows: `js-tests.yml` | — |
| `tests/eths_remint_test.py` | workflows: `js-tests.yml` | — |
| `tests/every_pr_merge_rule_test.py` | workflows: `js-tests.yml` | — |
| `tests/every_test_runs_test.py` | workflows: `js-tests.yml` | — |
| `tests/exhibit_ai_checked_test.py` | workflows: `js-tests.yml` | — |
| `tests/exhibit_blocker_rules_test.py` | workflows: `js-tests.yml` | — |
| `tests/exhibit_cip_fill_test.py` | workflows: `js-tests.yml` | — |
| `tests/exhibit_common_subjects_load_test.py` | workflows: `js-tests.yml` | — |
| `tests/exhibit_common_titles_delta_plan_test.py` | workflows: `js-tests.yml` | — |
| `tests/exhibit_common_titles_plan_test.py` | workflows: `js-tests.yml` | — |
| `tests/exhibit_fold_sets_test.py` | workflows: `js-tests.yml` | — |
| `tests/exhibit_name_check_test.py` | workflows: `js-tests.yml` | — |
| `tests/exhibit_names_survive_spacing_test.py` | workflows: `js-tests.yml` | — |
| `tests/exhibit_reanalysis_checks_test.py` | workflows: `js-tests.yml` | — |
| `tests/exhibit_reanalysis_jev_test.py` | workflows: `js-tests.yml` | — |
| `tests/exhibit_repoint_test.py` | workflows: `js-tests.yml` | — |
| `tests/exhibit_slo_neighbors_build_test.py` | workflows: `js-tests.yml` | — |
| `tests/exhibit_subject_dec7_load_test.py` | workflows: `js-tests.yml` | — |
| `tests/exhibit_subject_emsmpl_load_test.py` | workflows: `js-tests.yml` | — |
| `tests/exhibit_subject_fill_test.py` | workflows: `js-tests.yml` | — |
| `tests/exhibit_subject_nosubj13_load_test.py` | workflows: `js-tests.yml` | — |
| `tests/exhibit_title_spacing_test.py` | workflows: `js-tests.yml` | — |
| `tests/exhibits_review_build_test.py` | workflows: `js-tests.yml` | — |
| `tests/exhibits_sweep_build_test.py` | workflows: `js-tests.yml` | — |
| `tests/file_found_subject_titles_test.py` | workflows: `js-tests.yml` | — |
| `tests/fixtures` | none found | committed by: `simple-syllabus-read.yml` |
| `tests/fixtures/ela_s714_sections.json` | scripts: `kb/_program_piles_s714_ela.py` | — |
| `tests/fixtures/option_lists_statewide_s727.json` | scripts: `kb/_program_piles_s727_arc.py` | — |
| `tests/fixtures/saddleback_shapes_statewide_s730.json` | scripts: `kb/_program_piles_s730_saddleback.py` | — |
| `tests/fixtures/vcccd/robots.txt` | scripts: `kb/_college_page_read.py`, `kb/_handover_pickup.py`, `kb/_laccd_elumen_read.py`, `kb/_program_source_census.py` | — |
| `tests/fold_issuer_resolution_test.py` | workflows: `js-tests.yml` | — |
| `tests/fold_issuer_single_source_test.py` | workflows: `js-tests.yml` | — |
| `tests/fold_unclassified_test.py` | workflows: `js-tests.yml` | — |
| `tests/form_day_limits_sql_proof.py` | workflows: `js-tests.yml` | — |
| `tests/funding_career_import_test.py` | workflows: `js-tests.yml` | — |
| `tests/funding_config_edit_apply_test.py` | workflows: `js-tests.yml` | — |
| `tests/funding_consolidated_measures_test.py` | workflows: `js-tests.yml` | — |
| `tests/funding_cpl_types_test.py` | workflows: `js-tests.yml` | — |
| `tests/funding_cr_backlog_test.py` | workflows: `js-tests.yml` | — |
| `tests/funding_name_resolver_test.py` | workflows: `js-tests.yml` | — |
| `tests/funding_nc_counts_test.py` | workflows: `js-tests.yml` | — |
| `tests/funding_nc_transition_test.py` | workflows: `js-tests.yml` | — |
| `tests/funding_one_text_update_rollback_test.py` | workflows: `js-tests.yml` | — |
| `tests/funding_origination_test.py` | workflows: `js-tests.yml` | — |
| `tests/funding_portal_applied_test.py` | workflows: `js-tests.yml` | — |
| `tests/gavilan_pdf_outline_test.py` | workflows: `js-tests.yml` | — |
| `tests/glendale_stv_alias_s703_test.py` | workflows: `js-tests.yml` | — |
| `tests/glyph_sweep_test.py` | workflows: `js-tests.yml` | — |
| `tests/governance_docs_panel.test.js` | workflows: `js-tests.yml` | — |
| `tests/grossmont_word_outlines_test.py` | workflows: `js-tests.yml` | — |
| `tests/handover_mark_filed_sql_proof.py` | workflows: `js-tests.yml` | — |
| `tests/handover_pickup_test.py` | workflows: `js-tests.yml` | — |
| `tests/hartnell_handover_convert_test.py` | workflows: `js-tests.yml` | — |
| `tests/harvest_gap_census_college_named_test.py` | workflows: `js-tests.yml` | — |
| `tests/harvest_gap_census_test.py` | workflows: `js-tests.yml` | — |
| `tests/harvest_ncl_lookup_census_test.py` | workflows: `js-tests.yml` | — |
| `tests/harvest_no_closed_list_diagnosis_test.py` | workflows: `js-tests.yml` | — |
| `tests/held_subject_codes_test.py` | workflows: `js-tests.yml` | — |
| `tests/held_titles_4791_test.py` | workflows: `js-tests.yml` | — |
| `tests/history_rewrite_workflow_test.py` | workflows: `js-tests.yml` | — |
| `tests/honors_mints_redraw_test.py` | workflows: `js-tests.yml` | — |
| `tests/honors_of_rows_check_test.py` | workflows: `js-tests.yml` | — |
| `tests/honors_of_test.py` | workflows: `js-tests.yml` | — |
| `tests/honors_subject_reading_test.py` | workflows: `js-tests.yml` | — |
| `tests/how_numbers_test.py` | workflows: `js-tests.yml` | — |
| `tests/hunt_owner_recheck_test.py` | workflows: `js-tests.yml` | — |
| `tests/hunt_rows_no_rewrite_test.py` | workflows: `js-tests.yml` | — |
| `tests/ib_official_titles_test.py` | workflows: `js-tests.yml` | — |
| `tests/identities_rebuild_test.py` | workflows: `js-tests.yml` | — |
| `tests/identities_rekey_test.py` | workflows: `js-tests.yml` | — |
| `tests/install_prompt_guards_test.py` | workflows: `js-tests.yml` | — |
| `tests/internal_merge_rule_test.py` | workflows: `js-tests.yml` | — |
| `tests/item1_round_test.py` | workflows: `js-tests.yml` | — |
| `tests/jev_adjudicate_test.py` | workflows: `js-tests.yml` | — |
| `tests/jev_agri_families_test.py` | workflows: `js-tests.yml` | — |
| `tests/jev_battery_test.py` | workflows: `js-tests.yml` | — |
| `tests/jev_harvest_test.py` | workflows: `js-tests.yml` | — |
| `tests/js_suite_gate_test.py` | workflows: `js-tests.yml` | — |
| `tests/k10_disclosure_check_test.py` | workflows: `js-tests.yml`, `k10-disclosure-check.yml` | — |
| `tests/kine_m1152_keep_backfill_test.py` | workflows: `js-tests.yml` | — |
| `tests/kpi_history_no_gaps_test.py` | workflows: `js-tests.yml` | — |
| `tests/kpi_history_write_test.py` | workflows: `js-tests.yml` | — |
| `tests/laccd_elumen_read_test.py` | workflows: `js-tests.yml` | — |
| `tests/laccd_schedule_subjects_test.py` | workflows: `js-tests.yml` | — |
| `tests/left_map_build_test.py` | workflows: `js-tests.yml` | — |
| `tests/left_map_keep_test.py` | workflows: `js-tests.yml` | — |
| `tests/legacy_anchor_duplicates_test.py` | workflows: `js-tests.yml` | — |
| `tests/library_check_test.py` | workflows: `js-tests.yml` | — |
| `tests/library_file_test.py` | workflows: `js-tests.yml` | — |
| `tests/library_publish_test.py` | workflows: `js-tests.yml` | — |
| `tests/library_publishing_sql_proof.py` | workflows: `js-tests.yml` | — |
| `tests/library_replace_sql_proof.py` | workflows: `js-tests.yml` | — |
| `tests/library_team_only_lock_sql_proof.py` | workflows: `js-tests.yml` | — |
| `tests/lints_docs_only_skip_test.py` | workflows: `js-tests.yml` | — |
| `tests/lints_shards_test.py` | workflows: `js-tests.yml` | — |
| `tests/live_read_expand_test.py` | workflows: `js-tests.yml` | — |
| `tests/loaded_outranks_notes_test.py` | workflows: `js-tests.yml` | — |
| `tests/local_subject_recommendations_test.py` | workflows: `js-tests.yml` | — |
| `tests/local_subject_titles_generated_test.py` | workflows: `js-tests.yml` | — |
| `tests/local_subject_titles_test.py` | workflows: `js-tests.yml` | — |
| `tests/map_ace_catalog_cr_test.py` | workflows: `js-tests.yml`, `map-custom-report-load.yml` | — |
| `tests/map_custom_report_sync_test.py` | workflows: `js-tests.yml`, `map-custom-report-load.yml` | — |
| `tests/map_dash_reports_sql_proof.py` | workflows: `js-tests.yml` | — |
| `tests/map_dash_reports_test.py` | workflows: `js-tests.yml` | — |
| `tests/map_dash_student_count_test.py` | workflows: `js-tests.yml` | — |
| `tests/map_key_sketch_one_pull_test.py` | workflows: `js-tests.yml`, `map-custom-report-load.yml` | — |
| `tests/mapped_remint_test.py` | workflows: `js-tests.yml` | — |
| `tests/matrix_names_sql_proof.py` | workflows: `js-tests.yml` | — |
| `tests/memory_audit_test.py` | workflows: `js-tests.yml` | — |
| `tests/merge_candidate_queue_test.py` | workflows: `js-tests.yml` | — |
| `tests/merge_chain_flatten_test.py` | workflows: `js-tests.yml` | — |
| `tests/merge_read_guard_test.py` | workflows: `js-tests.yml` | — |
| `tests/mid_mapped_readiness_test.py` | workflows: `js-tests.yml` | — |
| `tests/mid_outcomes_compare_publish_test.py` | workflows: `js-tests.yml` | — |
| `tests/mid_outcomes_compare_test.py` | workflows: `js-tests.yml` | — |
| `tests/mid_readiness_test.py` | workflows: `js-tests.yml` | — |
| `tests/mid_short_code_gate_test.py` | workflows: `js-tests.yml` | — |
| `tests/mid_titles_test.py` | workflows: `js-tests.yml` | — |
| `tests/migration_declared_rows_test.py` | workflows: `js-tests.yml` | — |
| `tests/migration_no_transaction_control_test.py` | workflows: `js-tests.yml` | — |
| `tests/misfile_rulings_test.py` | workflows: `js-tests.yml` | — |
| `tests/misfile_split_apply_test.py` | workflows: `js-tests.yml` | — |
| `tests/missed_subject_pages_test.py` | workflows: `js-tests.yml` | — |
| `tests/model_run_gates_test.py` | workflows: `js-tests.yml` | — |
| `tests/mojibake_repair_test.py` | workflows: `js-tests.yml` | — |
| `tests/mpc_handover_convert_test.py` | workflows: `js-tests.yml` | — |
| `tests/mq_title5_rename_test.py` | workflows: `js-tests.yml` | — |
| `tests/mq_view_test.py` | workflows: `js-tests.yml` | — |
| `tests/mtsac_slo_read_test.py` | workflows: `js-tests.yml` | — |
| `tests/mtsac_webcms_convert_test.py` | workflows: `js-tests.yml` | — |
| `tests/napa_pdf_outline_test.py` | workflows: `js-tests.yml` | — |
| `tests/nc_cip_category_sql_proof.py` | workflows: `js-tests.yml` | — |
| `tests/nc_subject_saves_test.py` | workflows: `js-tests.yml` | — |
| `tests/next_slo_colleges_test.py` | workflows: `js-tests.yml` | — |
| `tests/no_hard_gates_guard_test.py` | workflows: `js-tests.yml` | — |
| `tests/noncredit_catalogs_filing_test.py` | workflows: `js-tests.yml` | — |
| `tests/noncredit_categories_test.py` | workflows: `js-tests.yml` | — |
| `tests/noncredit_mirror_chip_test.py` | workflows: `js-tests.yml` | — |
| `tests/noncredit_mirror_pairs_test.py` | workflows: `js-tests.yml` | — |
| `tests/noncredit_subject_titles_test.py` | workflows: `js-tests.yml` | — |
| `tests/occupation_matcher_stemming_test.py` | workflows: `js-tests.yml` | — |
| `tests/open_questions_label_sql_proof.py` | workflows: `js-tests.yml` | — |
| `tests/orphan_parent_worklist_test.py` | workflows: `js-tests.yml` | — |
| `tests/outcome_read_order_test.py` | workflows: `js-tests.yml` | — |
| `tests/outcome_statements_sql_proof.py` | workflows: `js-tests.yml` | — |
| `tests/outline_hunt_test.py` | workflows: `js-tests.yml` | — |
| `tests/outline_read_state_test.py` | workflows: `js-tests.yml` | — |
| `tests/outline_readers_s791_test.py` | workflows: `js-tests.yml` | — |
| `tests/outline_reread_opened_pages_test.py` | workflows: `js-tests.yml` | — |
| `tests/outline_template_hosts_test.py` | workflows: `js-tests.yml` | — |
| `tests/over_merged_gate_removed_test.py` | workflows: `js-tests.yml` | — |
| `tests/pages_allowlist.test.js` | scripts: `scripts/ci_fast_select.py` · workflows: `js-tests.yml` | — |
| `tests/partner_crosswalk_test.py` | workflows: `js-tests.yml` | — |
| `tests/pathways_index_test.py` | workflows: `js-tests.yml` | — |
| `tests/peer_articulations_probe_test.py` | workflows: `js-tests.yml` | — |
| `tests/pile_mint_apply_test.py` | workflows: `js-tests.yml` | — |
| `tests/pile_mint_dryrun_test.py` | workflows: `js-tests.yml` | — |
| `tests/pin_status_data_test.py` | workflows: `js-tests.yml` | — |
| `tests/plain_words_for_sam_test.py` | workflows: `js-tests.yml` | — |
| `tests/powershell_ascii_test.py` | workflows: `js-tests.yml` | — |
| `tests/prefix_fold_apply_test.py` | workflows: `js-tests.yml` | — |
| `tests/prefix_fold_dryrun_test.py` | workflows: `js-tests.yml` | — |
| `tests/probe_lifecycle_checks_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_certs_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_confidence_bar_s752_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_confidence_confirm_s758_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_course_file_sample_compare_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_course_graph_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_courses_build_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_discontinued_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_display_facts_sql_proof.py` | workflows: `js-tests.yml` | — |
| `tests/program_ge_other_pattern_s727v_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_ge_steps_s713_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_ge_units_not_read_s703_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_hours_gaps_s703_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_keep_better_later_work_s865_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_keep_better_plural_s741_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_ladders_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_lists_past_figure_s703_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_map_parse_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_named_gaps_no_list_s752_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_named_gaps_s739b_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_named_gaps_s742_sdcity_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_named_gaps_s742k3_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_named_gaps_s748k1_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_named_gaps_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_option_roman_s741_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_piles_s713_clovis_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_piles_s713_glendale_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_piles_s713_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_piles_s714_ccsf_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_piles_s714_ela_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_piles_s714_fullerton_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_piles_s714_optparts_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_piles_s714_sequoias_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_piles_s720_cabrillo_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_piles_s720_ccsf_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_piles_s720_clovis_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_piles_s720_contracosta_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_piles_s720_ela_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_piles_s720_elcamino_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_piles_s720_fullerton_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_piles_s720_glendale_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_piles_s720_sequoias_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_piles_s720_smc_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_piles_s720_ventura_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_piles_s721_butte_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_piles_s721_gavilan_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_piles_s721_orangecoast_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_piles_s721_paloverde_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_piles_s721_porterville_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_piles_s727_arc_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_piles_s727_canyons_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_piles_s727_persons_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_piles_s727_pooled_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_piles_s727_sbcc_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_piles_s727_shasta_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_piles_s730_lattc_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_piles_s730_saddleback_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_piles_s731_lbcc_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_piles_s731_pooled_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_piles_s739_arc_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_piles_s739_canyons_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_piles_s739_cosumnes_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_piles_s739_gavilan_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_piles_s739_guard_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_piles_s739_lattc_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_piles_s739_lbcc_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_piles_s739_lever_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_piles_s739_orangecoast_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_piles_s739_paloverde_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_piles_s739_persons_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_piles_s739_saddleback_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_piles_s739_sbcc_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_piles_s739_shasta_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_piles_s739_ventura_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_piles_s740_butte_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_piles_s740_cabrillo_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_piles_s740_canyons_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_piles_s740_contracosta_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_piles_s740_copper_mountain_read_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_piles_s740_copper_mountain_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_piles_s740_elcamino_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_piles_s740_gavilan_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_piles_s740_lattc_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_piles_s740_norco_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_piles_s740_orangecoast_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_piles_s740_santa_ana_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_piles_s740_sbvc_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_piles_s740_shasta_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_piles_s740_sjcc2_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_piles_s740_sjcc_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_piles_s740_smc_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_piles_s740_solano2_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_piles_s740_solano_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_piles_s741_contracosta_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_piles_s741_copper_mountain_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_piles_s741_ela_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_piles_s741_elcamino_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_piles_s741_norco_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_piles_s741_orangecoast2_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_piles_s741_orangecoast_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_piles_s741_santa_ana_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_piles_s741_sbvc_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_piles_s741_shasta_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_piles_s741_solano_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_piles_s742_cuesta_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_piles_s742_ela_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_piles_s742_elcamino_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_piles_s742_modesto_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_piles_s742_sbvc_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_piles_s742a_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_piles_s748_elcamino_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_piles_s748_sierra_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_piles_s748a_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_piles_s748b_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_piles_s748c_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_piles_s748g1_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_piles_s750a_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_pooled_figure_s721_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_reconcile_s727_butte_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_reconcile_s731_saddleback_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_reconcile_s739_pooled_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_reconcile_s740_copper_mountain_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_reconcile_s740_santa_ana_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_reconcile_s740_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_reconcile_s741_copper_mountain_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_reconcile_s741_cuyamaca_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_reconcile_s742_cabrillo_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_reconcile_s748_alameda_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_reconcile_s748_cosumnes_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_reconcile_s748_lassen_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_reconcile_s748_sbvc_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_record_verdicts_sql_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_renumbers_s740_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_renumbers_s742_sjcc_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_renumbers_s758_elcamino_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_requirements_acalog_pins_s742_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_requirements_cheap_piles_s683_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_requirements_college_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_requirements_dated_reads_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_requirements_display_apply_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_requirements_elumen_own_page_s730_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_requirements_elumen_pins_s862n_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_requirements_elumen_sister_award_s727_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_requirements_extract_halt_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_requirements_extract_schema_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_requirements_extraction_gate_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_requirements_follow_up_s697_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_requirements_follow_up_s703_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_requirements_formerly_heading_s830_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_requirements_found_pages_s748_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_requirements_found_pages_s750_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_requirements_fragment_path_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_requirements_hand_filed_s811_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_requirements_heading_agreement_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_requirements_lab_subject_s819_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_requirements_lever_pins_s720_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_requirements_lever_pins_s721_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_requirements_lever_pins_s727_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_requirements_lever_pins_s730_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_requirements_lever_pins_s739_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_requirements_lever_pins_s739b_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_requirements_load_only_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_requirements_named_gaps_s703_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_requirements_ohlone_pins_s703_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_requirements_oracle_suspect_s758_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_requirements_pdf_numbers_after_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_requirements_pilot_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_requirements_pin_check_s758_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_requirements_pin_plural_s742_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_requirements_pins_passed_over_s773n_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_requirements_pins_s703_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_requirements_pins_s741_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_requirements_prior_read_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_requirements_reader_fixes_s697_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_requirements_reconcile_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_requirements_rios_pins_s714_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_requirements_rulings_2026_11_17_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_requirements_same_page_recall_s697_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_requirements_seven_falses_s758_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_requirements_site_pins_s720_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_requirements_sjdelta_aliases_s703_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_requirements_staged_rounds_s819_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_requirements_unanswered_pages_s831_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_requirements_units_rules_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_requirements_wave_a_s739_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_requirements_wave_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_requirements_year_renumbers_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_reread_keep_better_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_source_addenda_read_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_source_census_test.py` | workflows: `js-tests.yml` | — |
| `tests/program_units_within_s740_test.py` | workflows: `js-tests.yml` | — |
| `tests/programs_ready_to_read_test.py` | workflows: `js-tests.yml` | — |
| `tests/project_note_history_test.py` | workflows: `js-tests.yml` | — |
| `tests/public_outline_reports_test.py` | workflows: `js-tests.yml` | — |
| `tests/public_pages_no_names_test.py` | workflows: `commons-data-main.yml`, `js-tests.yml` | — |
| `tests/push_run_files_test.py` | workflows: `js-tests.yml` | — |
| `tests/queue_lock_test.py` | workflows: `js-tests.yml` | — |
| `tests/queue_status_test.py` | workflows: `js-tests.yml` | — |
| `tests/reader_notes_test.py` | workflows: `js-tests.yml` | — |
| `tests/reader_page_checks_recall_test.py` | workflows: `js-tests.yml` | — |
| `tests/reader_page_checks_test.py` | workflows: `js-tests.yml` | — |
| `tests/receipt_move_gate_test.py` | workflows: `js-tests.yml`, `receipt-slim.yml` | — |
| `tests/reconcile_keeps_named_gaps_test.py` | workflows: `js-tests.yml` | — |
| `tests/reconcile_reader_gaps_test.py` | workflows: `js-tests.yml` | — |
| `tests/reconcile_window_fill_test.py` | workflows: `js-tests.yml` | — |
| `tests/refresh_button_no_secret_test.py` | workflows: `js-tests.yml` | — |
| `tests/rekey_crnc_mirrors_test.py` | workflows: `js-tests.yml` | — |
| `tests/rekey_kb_curation_chain_test.py` | workflows: `js-tests.yml` | — |
| `tests/remint_blast_radius_test.py` | workflows: `js-tests.yml` | — |
| `tests/renamed_course_codes_rccd_reedley_test.py` | workflows: `js-tests.yml` | — |
| `tests/renamed_outline_test.py` | workflows: `js-tests.yml` | — |
| `tests/repo_size_guard_test.py` | workflows: `js-tests.yml` | — |
| `tests/request_evidence_scores_test.py` | workflows: `js-tests.yml` | — |
| `tests/retire_stale_titles_test.py` | workflows: `js-tests.yml` | — |
| `tests/roep_display_test.py` | workflows: `js-tests.yml` | — |
| `tests/round_pin_low_bind_s755_test.py` | workflows: `js-tests.yml` | — |
| `tests/round_pin_sendable_s755_test.py` | workflows: `js-tests.yml` | — |
| `tests/row_audit_prune_test.py` | workflows: `js-tests.yml` | — |
| `tests/row_audit_subject_outlier_test.py` | workflows: `js-tests.yml` | — |
| `tests/row_audit_top_source_score_test.py` | workflows: `js-tests.yml` | — |
| `tests/row_audit_zero_members_test.py` | workflows: `js-tests.yml` | — |
| `tests/ruled_renames_overrules_test.py` | workflows: `js-tests.yml` | — |
| `tests/run.js` | scripts: `scripts/ci_fast_select.py` · workflows: `js-tests.yml`, `live-data-checks.yml`, `test-durations-refresh.yml` | — |
| `tests/sam_rulings_parity_test.py` | workflows: `js-tests.yml` | — |
| `tests/same_title_outline_test.py` | workflows: `js-tests.yml` | — |
| `tests/santa_rosa_srweb_test.py` | workflows: `js-tests.yml` | — |
| `tests/scope_remint_dryrun_test.py` | workflows: `js-tests.yml` | — |
| `tests/second_reader_test.py` | workflows: `js-tests.yml` | — |
| `tests/seed_recheck_verdicts_kept_test.py` | workflows: `js-tests.yml` | — |
| `tests/sequoias_pdf_outline_test.py` | workflows: `js-tests.yml` | — |
| `tests/service_key_environment_test.py` | workflows: `js-tests.yml` | — |
| `tests/session_spend_build_test.py` | workflows: `js-tests.yml` | — |
| `tests/sheet181_ruled_renames_test.py` | workflows: `js-tests.yml` | — |
| `tests/side_by_side_test.py` | workflows: `js-tests.yml` | — |
| `tests/sierra_chat_quota_sql_proof.py` | workflows: `js-tests.yml` | — |
| `tests/sierra_redaction_backfill_sql_proof.py` | workflows: `js-tests.yml` | — |
| `tests/simple_syllabus_read_test.py` | workflows: `js-tests.yml` | — |
| `tests/sjcc_outline_slo_end_test.py` | workflows: `js-tests.yml` | — |
| `tests/skyview_built_from_source_test.py` | workflows: `js-tests.yml` | — |
| `tests/skyview_place_new_ids_test.py` | workflows: `js-tests.yml` | — |
| `tests/slash_titles_test.py` | workflows: `js-tests.yml` | — |
| `tests/spend_daily_build_test.py` | workflows: `js-tests.yml` | — |
| `tests/standards_2_ruled_renames_test.py` | workflows: `js-tests.yml` | — |
| `tests/standards_ruled_renames_test.py` | workflows: `js-tests.yml` | — |
| `tests/state_list_programs_test.py` | workflows: `js-tests.yml` | — |
| `tests/statewide_cid_hold_test.py` | workflows: `js-tests.yml` | — |
| `tests/statewide_kpi_test.py` | workflows: `js-tests.yml` | — |
| `tests/statewide_objectives_sql_proof.py` | workflows: `js-tests.yml` | — |
| `tests/statewide_recs_test.py` | workflows: `js-tests.yml` | — |
| `tests/statewide_subject_codes_test.py` | workflows: `js-tests.yml` | — |
| `tests/stop_hook_git_check_test.py` | workflows: `js-tests.yml` | — |
| `tests/stories_sync_test.py` | workflows: `js-tests.yml` | — |
| `tests/stray_code_remint_test.py` | workflows: `js-tests.yml` | — |
| `tests/subject_code_address_probe_test.py` | workflows: `js-tests.yml` | — |
| `tests/subject_code_history_test.py` | workflows: `js-tests.yml` | — |
| `tests/subject_common_picks_test.py` | workflows: `js-tests.yml` | — |
| `tests/subject_course_moves_test.py` | workflows: `js-tests.yml` | — |
| `tests/subject_courses_test.py` | workflows: `js-tests.yml` | — |
| `tests/subject_decisions_filing_test.py` | workflows: `js-tests.yml` | — |
| `tests/subject_decisions_honored_test.py` | workflows: `js-tests.yml` | — |
| `tests/subject_decisions_noncredit_test.py` | workflows: `js-tests.yml` | — |
| `tests/subject_headings_filer_test.py` | workflows: `js-tests.yml` | — |
| `tests/subject_rule_families_test.py` | workflows: `js-tests.yml` | — |
| `tests/subject_sources_test.py` | workflows: `js-tests.yml` | — |
| `tests/subject_state_label_title_test.py` | workflows: `js-tests.yml` | — |
| `tests/subject_unfold_apply_s793_test.py` | workflows: `js-tests.yml` | — |
| `tests/subject_unfold_s793_test.py` | workflows: `js-tests.yml` | — |
| `tests/subjects_college_saves_s761_test.py` | workflows: `js-tests.yml` | — |
| `tests/subjects_daily_build_test.py` | workflows: `js-tests.yml` | — |
| `tests/subjects_dec16_rulings_test.py` | workflows: `js-tests.yml` | — |
| `tests/subjects_job6_held_test.py` | workflows: `js-tests.yml` | — |
| `tests/subjects_job6_saves_test.py` | workflows: `js-tests.yml` | — |
| `tests/subjects_list_recode_test.py` | workflows: `js-tests.yml` | — |
| `tests/supabase_function_grants_test.py` | workflows: `js-tests.yml` | — |
| `tests/supabase_migrate_test.py` | workflows: `js-tests.yml` | — |
| `tests/supabase_sql_guard_test.py` | workflows: `js-tests.yml` | — |
| `tests/supabase_table_grants_test.py` | workflows: `js-tests.yml` | — |
| `tests/taft_plo_handover_s819_test.py` | workflows: `js-tests.yml` | — |
| `tests/text_only_log_test.py` | workflows: `js-tests.yml` | — |
| `tests/title_in_use_test.py` | workflows: `js-tests.yml` | — |
| `tests/top_code_lookup_code4_test.py` | workflows: `js-tests.yml` | — |
| `tests/top_gate_test.py` | workflows: `js-tests.yml` | — |
| `tests/two_course_moves_sql_proof.py` | workflows: `js-tests.yml` | — |
| `tests/two_course_moves_test.py` | workflows: `js-tests.yml` | — |
| `tests/uc_cur_promote_test.py` | workflows: `js-tests.yml` | — |
| `tests/uc_cur_zscheme_dryrun_test.py` | workflows: `js-tests.yml` | — |
| `tests/ui_pass_test.py` | workflows: `js-tests.yml` | — |
| `tests/umbrella_codes_are_declared_test.py` | workflows: `js-tests.yml` | — |
| `tests/unified_units_range_test.py` | workflows: `js-tests.yml` | — |
| `tests/vcccd_course_search_read_test.py` | workflows: `js-tests.yml` | — |
| `tests/veteran_jst_test.py` | workflows: `js-tests.yml` | — |
| `tests/veteran_sprint_jst_test.py` | workflows: `js-tests.yml` | — |
| `tests/video_context_test.py` | workflows: `js-tests.yml` | — |
| `tests/vision_2030_first_light_test.py` | workflows: `js-tests.yml` | — |
| `tests/wexp_remint_a2_test.py` | workflows: `js-tests.yml` | — |
| `tests/wexp_remint_flag_builders_test.py` | workflows: `js-tests.yml` | — |
| `tests/wexp_remint_s777_test.py` | workflows: `js-tests.yml` | — |
| `tests/wexp_subjects_sam_2026_12_07_test.py` | workflows: `js-tests.yml` | — |
| `tests/workflow_failure_watch_test.py` | workflows: `js-tests.yml` | — |
| `tests/workplan_charts_zero_ladder_test.py` | workflows: `js-tests.yml` | — |
| `tests/workplan_description_drafts_test.py` | workflows: `js-tests.yml` | — |
| `tests/workplan_goals_current_column_guard_test.py` | workflows: `js-tests.yml` | — |
| `tests/workplan_reports_year_pair_test.py` | workflows: `js-tests.yml` | — |
| `tests/zband_retire_apply_test.py` | workflows: `js-tests.yml` | — |
| `tests/zband_retire_dryrun_test.py` | workflows: `js-tests.yml` | — |
| `thumbs-more.json` | pages: `tools/first_light_gallery/gallery.html` | — |
| `tmc/source_data/coci_program_export_*.csv` | scripts: `kb/_build_commons_data_status.py` | — |
| `tmc/source_data/coci_program_export_<date>.csv` | scripts: `pathways_with_cpl.py` | — |
| `tmc/tmc_or_groups.json` | scripts: `tmc/_parse_tmc_pdfs.py` | — |
| `tmc_builder.js` | pages: `CPL_Dashboard.html` | — |
| `tools/first_light_applies` | none found | committed by: `first-light-apply.yml` |
| `tools/first_light_candidates.json` | scripts: `scripts/fetch_gallery_thumbs.py` | committed by: `first-light-art.yml` |
| `tools/first_light_gallery/california.json` | scripts: `scripts/fetch_gallery_thumbs.py` | — |
| `tools/first_light_gallery/index.json` | none found | committed by: `first-light-gallery-thumbs.yml` |
| `tools/first_light_gallery/thumbs` | none found | committed by: `first-light-gallery-thumbs.yml` |
| `tools/first_light_selection.json` | scripts: `scripts/fetch_gallery_thumbs.py` | committed by: `first-light-apply.yml` |
| `tools/first_light_verify.json` | none found | committed by: `first-light-art.yml` |
| `tools/source_cpl_stories.mjs` | workflows: `cpl-stories.yml` | — |
| `tools/source_first_light_art.mjs` | workflows: `first-light-art.yml` | — |
| `top_code_lookup_code4_<date>_s288.json` | scripts: `kb/_correct_top_lookup_code4.py` | scripts: `kb/_correct_top_lookup_code4.py` |
| `unified_courses_details.js` | tabs: `coci-lookup` · modules: `commons_canonical_lists.js` · scripts: `excel_to_dashboard.py`, `kb/_honors_two_row_delete_s652.py`, `kb/_infer_disciplines_from_desc.py`, `kb/_subjects_list_recode.py`, `kb/description_text.py` | scripts: `excel_to_dashboard.py` · committed by: `daily-dashboard.yml` |
| `veteran-sprint-map/build_selfcontained.py` | workflows: `js-tests.yml` | — |
| `veteran-sprint-map/ca_cpl_map_selfcontained.html` | scripts: `scripts/ui_pass.py`, `veteran-sprint-map/build_selfcontained.py` | scripts: `veteran-sprint-map/build_selfcontained.py` |
| `veteran-sprint-map/california.geojson` | scripts: `kb/_build_deck_bridge.py`, `veteran-sprint-map/build_selfcontained.py`, `veteran-sprint-map/build_static.py`, `veteran-sprint-map/build_static_ref.py` | — |
| `veteran-sprint-map/colleges_cpl.csv` | scripts: `veteran-sprint-map/build_selfcontained.py`, `veteran-sprint-map/build_web.py` | — |
| `veteran-sprint-map/military_by_college.json` | scripts: `veteran-sprint-map/build_selfcontained.py`, `veteran-sprint-map/build_static.py`, `veteran-sprint-map/build_static_ref.py`, `veteran-sprint-map/extract_military.py` | scripts: `veteran-sprint-map/extract_military.py` |
| `veteran_jst.json` | tabs: `letters` · scripts: `excel_to_dashboard.py`, `fetch_veteran_jst.py`, `funding/_build_funding_performance.py`, `scripts/innovation_showcase/build.py` | scripts: `fetch_veteran_jst.py` · committed by: `daily-dashboard.yml` |
| `wave*_manifest.json` | scripts: `kb/_ccr_trail.py` | — |
| `workplan_goals.js` | pages: `CPL_Dashboard.html` | — |
| `wrong_page_round_s880_<date>.json` | scripts: `kb/_program_confidence_bar.py` | — |
| `wrong_page_round_s880b_<date>.json` | scripts: `kb/_program_confidence_bar.py` | — |
| `wrong_page_round_s881_<date>.json` | scripts: `kb/_program_confidence_bar.py` | — |
| `wrong_page_round_s881b_<date>.json` | scripts: `kb/_program_confidence_bar.py` | — |

## External services

| Service | Called by |
|---|---|
| `%s` | scripts: `kb/_college_contacts_harvest.py`, `kb/_fetch_program_course_files.py`, `kb/_laccd_elumen_read.py`, `kb/_program_sequence_ppm.py` |
| `%s.elumenapp.com` | scripts: `kb/_elumen_guest_programs.py` |
| `%s.simplesyllabus.com` | scripts: `kb/_simple_syllabus_read.py` |
| `*.github.io` | scripts: `scripts/catalog_framing.py` |
| `127.0.0.1` | `worker:cloudflare-worker-proxy.js`, `worker:worker-to-paste.js` |
| `127.0.0.1:` | modules: `kb/funding_config_edits_out/2026-12-10/shots.js`, `prototype/check_ccr_atlas.js`, `prototype/check_skyview_sweep.js`, `scripts/a11y.js`, `scripts/check_memory_briefing_layout.js`, `scripts/commons_clickthrough.js`, `scripts/commons_data_values_check.js`, `scripts/tab_review_sheet/capture.js`, `scripts/tab_review_sheet/tab.js` · scripts: `prototype/mockup_harness/capture.mjs`, `prototype/mockup_harness/capture_model_words.mjs`, `prototype/mockup_harness/capture_mycpl.mjs` |
| `127.0.0.1:9333` | scripts: `prototype/funding_video/render.mjs` |
| `<host>` | scripts: `kb/_program_requirements_college.py` |
| `<tenant>.elumenapp.com` | scripts: `kb/_elumen_guest_programs.py` |
| `[^` | scripts: `kb/public_key.py`, `scripts/library_check.py` |
| `[a-z0-9]+` | workflows: `sierra-ask.yml` |
| `alameda.edu` | tabs: `map-queue`, `map-users` |
| `api-prod.elumenapp.com` | scripts: `kb/_course_outcomes_read.py`, `kb/_elumen_renamed_course_pages.py`, `kb/_program_outcomes_printed.py`, `kb/_program_requirements_college.py` |
| `api.anthropic.com` | `edgefn:alt-text-draft`, `edgefn:cpl-chat`, `edgefn:cpl-news-harvest`, `edgefn:library-revise-draft`, `edgefn:slide-script-draft`, `worker:cloudflare-worker-proxy.js`, `worker:worker-to-paste.js` |
| `api.careeronestop.org` | scripts: `kb/_sync_cos_certifications.py`, `kb/_sync_moc_crosswalk.py` |
| `api.elevenlabs.io` | scripts: `prototype/showcase_video/narrate.py` |
| `api.gdeltproject.org` | `edgefn:cpl-news-harvest` |
| `api.github.com/repos/` | modules: `kb-portal/config.js` · `edgefn:handover-try-link`, `edgefn:library-publish-now`, `edgefn:stories-sync-now`, `edgefn:workplan-rebuild` |
| `api.github.com/repos/CPL-Initiative` | tabs: `cpl-stories` |
| `api.github.com/repos/cpl-initiative` | `worker:cloudflare-worker-proxy.js`, `worker:worker-to-paste.js` |
| `api.typesafe.ai` | scripts: `kb/_typesafe_smoke.py` |
| `api.x.ai` | scripts: `kb/_xai_smoke.py` · `edgefn:program-requirements-extract` |
| `arc.losrios.edu` | tabs: `map-queue`, `map-users` |
| `assist.org` | tabs: `cpl-pathways` · scripts: `kb/_build_cpl_pathways_candidates.py` |
| `avc.elumenapp.com` | scripts: `kb/_elumen_own_page_s730.py` |
| `bakersfield.elumenapp.com` | scripts: `kb/_program_requirements_college.py` |
| `bsky.app` | `edgefn:cpl-news-harvest` |
| `c-id.net` | scripts: `kb/_ingest_cid_articulations.py` |
| `c-idsystem.org` | scripts: `kb/_csr_quarterly_probe.py`, `tmc/_parse_tmc_pdfs.py` |
| `caladulted.org` | scripts: `kb/_build_cpl_pathways_candidates.py` |
| `california.public.law` | tabs: `college-briefing`, `cpl-pathways`, `csm-workspace`, `implementation-funding` |
| `calmatters.org` | `edgefn:cpl-news-harvest` |
| `calnevjatc.org` | scripts: `kb/fire_electrical_external_credentials.py` |
| `canadacollege` | scripts: `kb/_program_outcomes_printed.py` |
| `canadacollege.edu` | tabs: `map-queue`, `map-users` · scripts: `kb/_course_outcomes_canada.py`, `kb/_program_outcomes_printed.py` |
| `catalog` | scripts: `kb/_program_outcomes_printed.py` |
| `catalog.cccd.edu` | scripts: `kb/_course_outcomes_read.py`, `kb/_program_piles_s741_orangecoast.py` |
| `catalog.elcamino.edu` | scripts: `kb/_catalog_check_round.py`, `kb/_program_outcomes_printed.py` |
| `catalog.example` | modules: `a11y.config.js` |
| `catalog.foothill.edu` | scripts: `kb/_outcome_rows_fix.py` |
| `catalog.msjc.edu` | scripts: `kb/_program_outcomes_printed.py` |
| `catalog.mtsac.edu` | scripts: `kb/_file_credit_catalogs.py`, `kb/_file_noncredit_catalogs.py` |
| `catalog.sierracollege.edu` | scripts: `kb/_program_outcomes_printed.py` |
| `catalog.vcccd.edu` | scripts: `kb/_outcome_rows_fix.py`, `kb/_vcccd_course_search_read.py` |
| `catalog.vvc.edu` | scripts: `kb/_program_outcomes_printed.py` |
| `ccsf.curricunet.com` | scripts: `kb/_course_outline_census.py` |
| `cdn.jsdelivr.net` | tabs: `pipeline` |
| `cdnjs.cloudflare.com` | scripts: `prototype/globe/build_globe.py` |
| `cerritos-public.courseleaf.com` | scripts: `kb/_subject_code_address_probe.py` |
| `chaffey.curriqunet.com` | scripts: `kb/_course_outline_census.py` |
| `claude.ai` | tabs: `admin`, `coci-lookup`, `cpl-pathways` · modules: `a11y.config.js` · scripts: `kb/_build_claude_md_audit_decision_sheet.py`, `kb/_build_esl_followup_decision_sheet.py`, `kb/_build_esl_merging_decision_sheet.py`, `kb/_esl_monthly_pass.py`, `kb/_esl_new_identities_dryrun.py`, `kb/_esl_sheet_apply_build.py`, `scripts/announce_session_hint.py` · workflows: `cpl-chat-health.yml`, `map-users-sync.yml` |
| `cloudflare-dns.com` | scripts: `kb/_check_credential_links.py` |
| `coci2.ccctechcenter.net` | scripts: `kb/_write_oc_medical_assistant_html.py`, `kb/_write_oc_medical_assistant_workbook.py` |
| `code.claude.com` | scripts: `scripts/install_prompt_guards.py` |
| `commons.wikimedia.org` | tabs: `first-light` · pages: `CPL_Dashboard.html` · scripts: `scripts/fetch_gallery_thumbs.py`, `scripts/fetch_sierra_art.py`, `tools/source_first_light_art.mjs` |
| `counseling.santarosa.edu` | tabs: `map-queue`, `map-users` |
| `cpl-initiative.github.io` | tabs: `admin`, `college-briefing`, `cpl-pathways`, `csm-workspace`, `implementation-funding`, `letters`, `library`, `map-queue`, `map-users` · modules: `a11y.config.js`, `commons_canonical_lists.js`, `commons_front.js`, `commons_jobs.js`, `cpl_funding_nudge.js`, `library/cpl-innovation-showcase/cerritos-iron-steel/app.js`, `scripts/build_funding_faq.js`, `scripts/cc_link_map.js`, `scripts/cobi_snapshot.js`, `scripts/funding_sierra_note.js`, `scripts/live_pages.js` · scripts: `chatbox/health_check.sh`, `chatbox/supabase/functions/library-revise-draft/cobi_data.mjs`, `chatbox/supabase/functions/library-revise-draft/page_url.mjs`, `chatbox/supabase/functions/library-revise-draft/reference_data.mjs`, `fact-sheet/_build_statewide_catalog.py`, `kb/_build_commons_status.py`, `kb/_build_cpl_pathways_candidates.py`, `kb/_build_partner_crosswalk.py`, `kb/_college_contacts_harvest.py`, `kb/_program_source_census.py`, `prototype/funding_video/build.py`, `prototype/ironworker_video/build.py`, `prototype/mockup_harness/assemble_model_words.py`, `prototype/noncredit_video/build.py`, `scripts/catalog_framing.py`, `scripts/fetch_gallery_thumbs.py`, `scripts/fetch_sierra_art.py`, `scripts/library_page.py`, `scripts/library_publish.py`, `veteran-sprint-map/build_selfcontained.py` · workflows: `daily-dashboard.yml`, `pages.yml` · `edgefn:cpl-chat`, `edgefn:cpl-news-harvest`, `edgefn:funding-door`, `edgefn:handover-try-link`, `edgefn:library-publish-now`, `edgefn:stories-sync-now`, `edgefn:workplan-rebuild`, `worker:cloudflare-worker-proxy.js`, `worker:worker-to-paste.js` |
| `cpl-proxy.slee-548.workers.dev` | tabs: `annual-report`, `letters`, `raci` · modules: `commons_refresh.js`, `kb-portal/config.js` · pages: `CPL_Dashboard.html`, `kb-portal/index.html` · scripts: `scripts/daily_build.sh` · workflows: `daily-dashboard.yml` |
| `cpldashboardcccco.azurewebsites.net` | tabs: `college-briefing`, `cpl-pathways`, `csm-workspace`, `implementation-funding`, `map-queue` · pages: `CPL_Dashboard.html`, `fact-sheet/index.html`, `funding-model/index.html`, `library/adopt/evidence/index.html`, `library/adopt/index.html`, `library/adult-ed-cpl-starting-points/index.html`, `library/cpl-opportunity/index.html`, `library/index.html` · scripts: `chatbox/scrape_landing_pages.py`, `fetch_dashboard_feed.py`, `fetch_veteran_jst.py`, `kb/_build_adult_ed_could_adopt.py`, `kb/_build_futuro_hth_crosswalk.py`, `kb/_verify_map_exhibit_links.py`, `map/sync_landing_contacts.py`, `veteran-sprint-map/build_selfcontained.py` · `edgefn:cpl-chat`, `worker:cloudflare-worker-proxy.js`, `worker:worker-to-paste.js` |
| `crc.losrios.edu` | tabs: `map-queue`, `map-users` |
| `credentialengineregistry.org` | pages: `library/adopt/index.html` · scripts: `kb/_build_adopt_page.py`, `kb/_fetch_ce_top50.py` |
| `creditforbeingyou.org` | tabs: `cpl-pathways`, `sierra-training` · modules: `commons_deck.js` · pages: `fact-sheet/index.html`, `funding-model/index.html`, `library/adopt/evidence/index.html`, `library/adopt/index.html`, `library/adult-ed-cpl-starting-points/index.html`, `library/index.html` · scripts: `veteran-sprint-map/build_selfcontained.py` · `edgefn:cpl-chat` |
| `cuesta.curriqunet.com` | scripts: `kb/_course_outline_census.py` |
| `customreportingmodule.azurewebsites.net` | scripts: `kb/_probe_new_custom_reports.py` |
| `cvc.edu` | tabs: `cpl-pathways` |
| `data-c-idsystem.org` | scripts: `kb/_csr_quarterly_probe.py` |
| `datamart.cccco.edu` | scripts: `kb/_fetch_program_course_files.py` |
| `datastudio.google.com` | tabs: `cip-crosswalk` |
| `docs.google.com` | tabs: `nc-learning-partners` · scripts: `chatbox/supabase/functions/library-revise-draft/new_page.mjs` |
| `drive.google.com` | scripts: `scripts/library_file.py` |
| `esm.sh` | pages: `kb-portal/index.html` |
| `evc.curriqunet.com` | scripts: `scripts/next_slo_colleges.py` |
| `example.edu` | modules: `a11y.config.js` |
| `example.org` | modules: `a11y.config.js`, `scripts/build_priority_items.js`, `scripts/cc_link_map.js`, `scripts/funding_map_row_landing.js` |
| `fhweb.foothill.edu` | tabs: `map-queue`, `map-users` |
| `flc.losrios.edu` | tabs: `map-queue`, `map-users` |
| `fonts.googleapis.com` | tabs: `coci-lookup`, `college-briefing`, `commons`, `cpl-pathways`, `cpl-stories`, `csm-workspace`, `implementation-funding`, `program-requirements` · scripts: `kb/_build_college_offering_crosswalk.py`, `kb/_build_domain_cpl_crosswalk.py`, `kb/_write_oc_medical_assistant_html.py`, `kb/_write_openclassrooms_html.py`, `kb/memory_audit/2026-09-05-sheet_builder.py`, `prototype/globe/build_globe.py`, `prototype/mockup_harness/assemble.py`, `prototype/mockup_harness/assemble_model_words.py`, `prototype/mockup_harness/assemble_mycpl.py`, `scripts/build_cr_list_preview.py` |
| `fonts.gstatic.com` | scripts: `kb/_build_college_offering_crosswalk.py`, `kb/_write_oc_medical_assistant_html.py`, `kb/_write_openclassrooms_html.py`, `prototype/mockup_harness/assemble.py`, `prototype/mockup_harness/assemble_model_words.py`, `prototype/mockup_harness/assemble_mycpl.py` |
| `foothill.edu` | tabs: `map-queue`, `map-users` |
| `futurohealth.org` | tabs: `map-queue`, `map-users` |
| `github.com` | pages: `kb-portal/index.html` · scripts: `scripts/library_check.py` · workflows: `history-rewrite.yml` |
| `github.com/CPL-Initiative/cpl-knowledge-base` | pages: `kb-portal/index.html` |
| `github.com/CPL-Initiative/cpl-project-tracker` | tabs: `coci-lookup`, `commons`, `exhibits`, `governance`, `program-requirements` · modules: `commons_eta_clock.js` · scripts: `kb/_delta_handover_convert.py`, `kb/_hartnell_handover_convert.py`, `kb/_mpc_handover_convert.py`, `prototype/ironworker_video/build.py`, `prototype/noncredit_video/build.py` |
| `github.com/CPL-Initiative/cpl-project-tracker)` | scripts: `kb/_csr_quarterly_probe.py` |
| `github.com/CPL-Initiative/cpl-project-tracker;` | scripts: `tools/source_first_light_art.mjs` |
| `github.com/cpl-initiative/cpl-project-tracker` | tabs: `coci-lookup`, `commons`, `cpl-pathways`, `program-requirements` |
| `github.com/nodeca/pako` | tabs: `library` |
| `github.com/noirblancrouge/YoungSerif),` | scripts: `prototype/cobi_front/logo.py` |
| `hartnell.catalog.prod.coursedog.com` | scripts: `kb/_course_outline_census.py` |
| `huggingface.co` | scripts: `prototype/funding_video/cues.py`, `prototype/funding_video/narrate.py`, `prototype/noncredit_video/cues.py` |
| `icangotocollege.com` | tabs: `cpl-pathways` |
| `jst.doded.mil` | tabs: `college-briefing`, `cpl-pathways`, `csm-workspace`, `implementation-funding` |
| `laney.edu` | tabs: `map-queue`, `map-users` |
| `launchapprenticeship.org` | tabs: `map-queue`, `map-users` |
| `lmc.elumenapp.com` | scripts: `kb/_course_outline_census.py` |
| `localhost` | `worker:cloudflare-worker-proxy.js`, `worker:worker-to-paste.js` |
| `localhost:` | modules: `prototype/cobi_front/wall_pictures.js` · scripts: `prototype/mockup_harness/capture_fact_sheet.mjs` |
| `localhost:8000` | modules: `prototype/ccr_universe.js` |
| `madera.curriqunet.com` | scripts: `kb/_outcome_form_words_fix.py`, `kb/_outcome_rows_fix.py` |
| `mail.google.com` | tabs: `csm-workspace` |
| `map-collegelanding-pages-bkh3ffghf4cqd7fu.westus-01` | scripts: `chatbox/scrape_landing_pages.py` |
| `map-collegelanding-pages-bkh3ffghf4cqd7fu.westus-01.azurewebsites.net` | scripts: `chatbox/scrape_landing_pages.py` |
| `map.example` | modules: `a11y.config.js` |
| `map.rccd.edu` | tabs: `college-briefing`, `cpl-pathways`, `cpl-stories`, `csm-workspace`, `exhibits`, `first-light`, `implementation-funding` · modules: `a11y.config.js`, `commons_canonical_lists.js`, `funding-model/maximize_bar.js` · pages: `fact-sheet/index.html`, `funding-model/index.html`, `library/adopt/evidence/index.html`, `library/adopt/index.html`, `library/adult-ed-cpl-starting-points/index.html`, `library/index.html` · scripts: `kb/_build_cpl_ai.py`, `kb/_harvest_cpl_ai_reports.py`, `kb/_seed_statewide_categories.py`, `kb/_write_oc_medical_assistant_html.py`, `kb/_write_oc_medical_assistant_workbook.py`, `tools/source_cpl_stories.mjs`, `veteran-sprint-map/build_selfcontained.py`, `veteran-sprint-map/build_web.py` · `edgefn:cpl-chat` |
| `mappingarticulatedpathways.azurewebsites.net` | modules: `funding-model/college_bar.js` |
| `mapwebapinew.azurewebsites.net` | scripts: `fetch_custom_report.py`, `kb/_discover_map_datasets.py`, `kb/_probe_confirmed_custom_reports.py`, `kb/_probe_exhibit_evidence_fields.py`, `kb/_probe_lifecycle_checks.py`, `kb/_probe_new_custom_reports.py`, `kb/_probe_new_custom_reports_followup.py`, `kb/_probe_student_detail_view.py`, `map/probe_users_schema.py`, `map/sync_map_users.py`, `statewide/_probe_exhibit_authority.py` |
| `merritt.edu` | tabs: `map-queue`, `map-users` |
| `miracosta.edu` | tabs: `map-queue`, `map-users` |
| `miramar.programmapper.ws` | scripts: `kb/_program_requirements_pilot.py` |
| `missioncollege.edu` | tabs: `map-queue`, `map-users` |
| `modernstates.org` | modules: `library/cpl-innovation-showcase/cerritos-iron-steel/app.js` |
| `mycollege-guest.laccd.edu` | scripts: `kb/_laccd_schedule_subjects.py` |
| `nces.ed.gov` | tabs: `cip-crosswalk` |
| `news.google.com` | `edgefn:cpl-news-harvest` |
| `noce.edu` | tabs: `map-queue`, `map-users` |
| `oauth2.googleapis.com` | scripts: `scripts/library_file.py` |
| `orangecoastcollege.edu` | tabs: `map-queue`, `map-users` |
| `pasadena.edu` | tabs: `map-queue`, `map-users` |
| `portalapi-laccd.elumenapp.com` | scripts: `kb/_laccd_elumen_read.py` |
| `programmap.sdmiramar.edu` | scripts: `kb/_program_requirements_pilot.py` |
| `programmapper.sdmiramar.edu` | scripts: `kb/_program_requirements_pilot.py` |
| `public.api.bsky.app` | `edgefn:cpl-news-harvest` |
| `purl.org` | tabs: `library` |
| `raw.github.com` | tabs: `library` |
| `raw.githubusercontent.com` | modules: `kb-portal/config.js` |
| `raw.githubusercontent.com/CPL-Initiative/cpl-project-tracker` | tabs: `first-light` · `edgefn:cpl-chat` |
| `raw.githubusercontent.com/{CPL_KB_REPO}/{CPL_KB_BRANCH}` | scripts: `excel_to_dashboard.py` |
| `rccd.curriqunet.com` | scripts: `kb/_course_outline_census.py`, `kb/_course_outline_index.py`, `kb/_program_requirements_college.py` · workflows: `program-requirements-college.yml` |
| `reactjs.org` | modules: `library/cpl-innovation-showcase/cerritos-iron-steel/app.js` |
| `riohondo.curriqunet.com` | scripts: `kb/_program_outcomes_printed.py` |
| `s3.amazonaws.com` | scripts: `prototype/cobi_front/skylines.py` |
| `scc.losrios.edu` | tabs: `map-queue`, `map-users` |
| `schemas.microsoft.com` | tabs: `library` |
| `schemas.openxmlformats.org` | tabs: `college-briefing`, `cpl-pathways`, `cpl-stories`, `library` · scripts: `kb/_build_55050_redline_docx.py` |
| `sdccd.curriqunet.com` | scripts: `kb/_course_outline_census.py` |
| `sdcce.edu` | tabs: `map-queue`, `map-users` |
| `sdmiramar.edu` | scripts: `kb/_program_sequence_ppm.py` |
| `sdmiramar.programmapper.ws` | scripts: `kb/_program_requirements_pilot.py` |
| `search.cvc.edu` | tabs: `cpl-pathways` · modules: `commons_deck.js`, `library/cpl-innovation-showcase/cerritos-iron-steel/app.js` |
| `sjcc.edu` | scripts: `kb/_course_outline_census.py` |
| `skylinecollege.edu` | tabs: `map-queue`, `map-users` |
| `slo.sdcce.edu` | scripts: `kb/_program_outcomes_printed.py` |
| `solano.edu` | tabs: `map-queue`, `map-users` |
| `solano.elumenapp.com` | scripts: `kb/_course_outline_census.py` |
| `ss.marin.edu` | tabs: `map-queue`, `map-users` |
| `stuartk.com` | tabs: `library` |
| `studentrcc.sharepoint.com` | tabs: `library` · modules: `a11y.config.js` · pages: `CPL_Dashboard.html` |
| `stuk.github.io` | tabs: `library` |
| `taftcollege.smartcatalogiq.com` | scripts: `kb/_catalog_check_round.py` |
| `webcms10.mtsac.edu` | scripts: `kb/_mtsac_webcms_convert.py` |
| `westhillscollege.com` | tabs: `map-queue`, `map-users` |
| `westvalley.elumenapp.com` | scripts: `kb/_course_outline_census.py` |
| `www` | scripts: `kb/course_outcomes/monterey_peninsula_handover/parse_mpc_cor.py` |
| `www.apprenticeship4you.com` | tabs: `coci-lookup` |
| `www.asccc.org` | tabs: `college-briefing`, `cpl-pathways`, `map-queue`, `map-users` |
| `www.avc.edu` | tabs: `map-queue`, `map-users` |
| `www.aws.org` | modules: `a11y.config.js` |
| `www.barstow.edu` | tabs: `map-queue`, `map-users` |
| `www.berkeleycitycollege.edu` | tabs: `map-queue`, `map-users` |
| `www.butte.edu` | tabs: `map-queue`, `map-users` |
| `www.calbright.edu` | tabs: `map-queue`, `map-users` · scripts: `kb/_calbright_catalog_s793.py` |
| `www.canyons.edu` | tabs: `map-queue`, `map-users` |
| `www.careeronestop.org` | scripts: `kb/_sync_cos_certifications.py` |
| `www.cccco.edu` | tabs: `cip-crosswalk`, `college-briefing`, `cpl-pathways` · scripts: `kb/_build_cpl_pathways_candidates.py`, `kb/_csr_quarterly_probe.py`, `kb/_mq_handbook_parse.py`, `kb/_read_ccn_templates.py`, `veteran-sprint-map/build_selfcontained.py` · `edgefn:cpl-news-harvest` |
| `www.cerritos.edu` | scripts: `kb/_course_outcomes_cerritos.py` |
| `www.chaffey.edu` | tabs: `map-queue`, `map-users` |
| `www.citruscollege.edu` | tabs: `map-queue`, `map-users` |
| `www.cmccd.edu` | tabs: `map-queue`, `map-users` |
| `www.collegeofsanmateo.edu` | tabs: `map-queue`, `map-users` |
| `www.compton.edu` | tabs: `map-queue`, `map-users` |
| `www.contracosta.edu` | tabs: `map-queue`, `map-users` |
| `www.cos.edu` | tabs: `map-queue`, `map-users` |
| `www.craftonhills.edu` | tabs: `map-queue`, `map-users` |
| `www.cuyamaca.edu` | tabs: `map-queue`, `map-users` · scripts: `kb/_course_outline_index.py` |
| `www.cypresscollege.edu` | tabs: `map-queue`, `map-users` |
| `www.dir.ca.gov` | scripts: `kb/_preseed_null_issuers.py`, `kb/fire_electrical_external_credentials.py` |
| `www.dvc.edu` | tabs: `map-queue`, `map-users` |
| `www.elcamino.edu` | scripts: `kb/_program_outcomes_printed.py` |
| `www.electricaltrainingalliance.org` | scripts: `kb/fire_electrical_external_credentials.py` |
| `www.frc.edu` | tabs: `map-queue`, `map-users` |
| `www.fresnocitycollege.edu` | tabs: `map-queue`, `map-users` |
| `www.gavilan.edu` | tabs: `map-queue`, `map-users` · scripts: `kb/_course_outline_index.py` |
| `www.goldenwestcollege.edu` | tabs: `map-queue`, `map-users` |
| `www.google.com` | tabs: `college-briefing`, `cpl-pathways`, `csm-workspace`, `implementation-funding` |
| `www.googleapis.com` | scripts: `scripts/library_file.py` |
| `www.grossmont.edu` | tabs: `map-queue`, `map-users` |
| `www.hancockcollege.edu` | tabs: `map-queue`, `map-users` |
| `www.hartnell.edu` | tabs: `map-queue`, `map-users` |
| `www.imperial.edu` | tabs: `map-queue`, `map-users` |
| `www.ivc.edu` | tabs: `map-queue`, `map-users` |
| `www.labormarketinfo.edd.ca.gov` | scripts: `kb/_build_cpl_pathways_candidates.py` |
| `www.lacc.edu` | tabs: `map-queue`, `map-users` |
| `www.lahc.edu` | tabs: `map-queue`, `map-users` |
| `www.lasc.edu` | tabs: `map-queue`, `map-users` |
| `www.lassencollege.edu` | tabs: `map-queue`, `map-users` |
| `www.lavc.edu` | tabs: `map-queue`, `map-users` |
| `www.ltcc.edu` | tabs: `map-queue`, `map-users` |
| `www.maderacollege.edu` | tabs: `map-queue`, `map-users` |
| `www.marin.edu` | scripts: `kb/_program_source_census.py` |
| `www.mccd.edu` | tabs: `map-queue`, `map-users` |
| `www.mendocino.edu` | tabs: `map-queue`, `map-users` |
| `www.miracosta.edu` | tabs: `map-queue`, `map-users` |
| `www.mtsac.edu` | tabs: `map-queue`, `map-users` · scripts: `kb/_course_outcomes_read.py`, `kb/_mtsac_webcms_convert.py` |
| `www.nafri.gov` | scripts: `kb/fire_electrical_external_credentials.py` |
| `www.napavalley.edu` | tabs: `map-queue`, `map-users` |
| `www.nccer.org` | modules: `a11y.config.js` · scripts: `kb/fire_electrical_external_credentials.py` |
| `www.nwcg.gov` | scripts: `kb/fire_electrical_external_credentials.py` |
| `www.onetcenter.org` | scripts: `kb/_sync_moc_crosswalk.py` · workflows: `moc-crosswalk-sync.yml` |
| `www.oxnardcollege.edu` | tabs: `map-queue`, `map-users` |
| `www.palomar.edu` | tabs: `map-queue`, `map-users` |
| `www.paloverde.edu` | tabs: `map-queue`, `map-users` |
| `www.peralta.edu` | tabs: `map-queue`, `map-users` |
| `www.portervillecollege.edu` | tabs: `map-queue`, `map-users` |
| `www.reedleycollege.edu` | tabs: `map-queue`, `map-users` |
| `www.sac.edu` | scripts: `kb/_file_credit_catalogs.py`, `kb/_file_noncredit_catalogs.py` |
| `www.saddleback.edu` | tabs: `map-queue`, `map-users` |
| `www.santarosa.edu` | scripts: `kb/_program_source_census.py` |
| `www.sbcc.edu` | tabs: `map-queue`, `map-users` |
| `www.sccollege.edu` | tabs: `map-queue`, `map-users` |
| `www.sdccd.edu` | tabs: `map-queue`, `map-users` · scripts: `kb/_file_noncredit_catalogs.py`, `kb/_program_outcomes_printed.py` |
| `www.sierracollege.edu` | tabs: `map-queue`, `map-users` |
| `www.siskiyous.edu` | tabs: `map-queue`, `map-users` |
| `www.solano.edu` | scripts: `kb/_program_source_census.py` |
| `www.swccd.edu` | tabs: `map-queue`, `map-users` |
| `www.taftcollege.edu` | tabs: `map-queue`, `map-users` |
| `www.universityofiron.org` | modules: `library/cpl-innovation-showcase/cerritos-iron-steel/app.js` |
| `www.venturacollege.edu` | tabs: `map-queue`, `map-users` |
| `www.w3.org` | tabs: `cip-crosswalk`, `cpl-pathways`, `cpl-stories`, `gr-priorities` · modules: `a11y.config.js`, `commons_canonical_lists.js`, `commons_deck.js`, `commons_eta_clock.js`, `commons_how.js`, `library/cpl-innovation-showcase/cerritos-iron-steel/app.js` · pages: `fact-sheet/index.html` · scripts: `prototype/cobi_front/logo.py`, `veteran-sprint-map/build_selfcontained.py` |
| `www.westhillscollege.com` | scripts: `kb/_program_source_census.py` |
| `www.westvalley.edu` | tabs: `map-queue`, `map-users` |
| `www.wiche.edu` | tabs: `college-briefing`, `cpl-pathways` |
| `www.wlac.edu` | tabs: `map-queue`, `map-users` |
| `x` | scripts: `kb/_verify_cos_sync_lanes.py` |
| `x.example.org` | modules: `a11y.config.js` |
| `yc.yccd.edu` | tabs: `map-queue`, `map-users` |
| `|mailto:|#[A-Za-z][A-Za-z0-9_-]*` | scripts: `scripts/library_publish.py` |
| `…` | tabs: `cpl-news`, `gr-priorities` · modules: `funding-model/edit_page.js` |

## Stale-copy risk

Tracked artifacts a main-committing workflow REBUILDS but never commits —
the committed copy silently drifts from what the cron computed:

- cpl_pathways_ccr_data.js rebuilt by kb/_build_cpl_pathway_ccr.py under daily-dashboard.yml but not in its commit list
- kb/ccr_doubt.json rebuilt by kb/_ccr_seed_recheck_dryrun.py under commons-data-main.yml but not in its commit list
- kb/credentials.json rebuilt by kb/_match_cos_authority.py under cos-authority-sync.yml but not in its commit list
- kb/exhibit_blocker_rules_list.json rebuilt by kb/exhibit_blocker_rules.py under cred-pairs-apply.yml but not in its commit list
- kb/reference/issuer_key_merges.json rebuilt by kb/_build_it_ai_credential_catalog.py under commons-data-main.yml but not in its commit list

## Not measured

An absent measurement is not a clean bill. Excluded on purpose: tests/
(guards), docs/ (prose naming datasets it does not read), archive/ (dead),
and the meta-scanners whose rest/v1 regexes are data, not dependencies:
`kb/_build_cobi_admin_surface.py`, `kb/_build_dependency_map.py`, `kb/_build_governance_candidates.py`.

Files with network/read markers where nothing could be attributed —
check these BY HAND before trusting an absence:

- `chatbox/sync_program_courses.py`
- `commons_ase.js`
- `commons_assist.js`
- `commons_gather.js`
- `cpl_pathways_taught.js`
- `cpl_session.js`
- `kb/_chatbox_ghost_delete.py`
- `kb/_commons_data_live.py`
- `kb/_program_requirements_extract.py`
- `kb/_row_audit_prune.py`
- `kb/college_files.py`
- `library/adopt/review.js`
- `library/story_hero.js`
- `library_export.js`
- `scripts/k10_disclosure_check.py`
- `scripts/supabase_migrate.py`

Coverage: 556 Supabase tables · 74 RPCs · 16 edge functions · 2012 file
datasets · 237 external services · 954 consumers · 89 workflows · 38 tabs.
