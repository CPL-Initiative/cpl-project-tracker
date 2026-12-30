# Harvest gap census

Written by `kb/_harvest_gap_census.py` (2026-12-30 04:34Z, live). Every active program without a passing record, each with one cause and one lever. Counts are a snapshot; rerun `harvest-gap-census.yml` for today's.

Universe 20282 · passing 16084 · without a passing record 353.

Of the passing, 55 counts as passing on the tab; the scorer's own test fails (listed in the JSON, not counted as gaps).

Out of the gap, 850 set aside, college to confirm (Sam, 2026-12-09: the not-in-catalog rounds' letters A and D and E; listed in the JSON).

Collected with a named gap, out of the gap: 2995 (catalog_figures_differ 22, degree_electives_not_printed 4, degree_summary_ge_none 16, degree_within_map_range 4, double_count_noted 2, entry_path_range 1, figure_within_variable_units 16, ge_figures_other_pattern 1, ge_units_not_read 137, heading_not_in_text 5, hours_total_differs 13, hours_total_not_read 32, hours_within_printed_range 7, lists_not_closed 46, lists_past_their_figure 19, nested_award_not_read 4, no_hours_read 54, no_own_page_total 1, no_units_read 23, noted_figures_differ 63, noted_no_total 18, noted_section_cut_off 26, noted_total_cut_off 2, noted_unit_floor 4, one_option_of_shared_page 6, option_lists_read_apart 11, pair_read_as_alternatives 17, pool_figure_not_read 24, prerequisites_counted 7, repeat_read_once 12, required_list_outside_total 5, section_cut_off 19, total_differs 28, total_not_printed 9, unit_line_not_read 14, units_within_printed_range 14, waived_course_counted 8).

Their public flags (ruling, 2026-11-28: no hard gates; one record may carry several): catalog_figures_differ 22, close_match_verify 63, coci_only_not_in_catalog 9, college_named 23, course_added 600, degree_electives_not_printed 4, degree_summary_ge_none 16, degree_within_map_range 4, double_count_noted 2, entry_path_range 1, figure_within_variable_units 16, found_page 407, ge_figures_other_pattern 1, ge_pattern_certificate 73, ge_units_not_read 137, heading_not_in_text 5, heading_not_title 7, hours_total_differs 13, hours_total_not_read 32, hours_within_printed_range 7, item1_candidate_uncertain 94, label_not_title_award 60, list_incomplete 163, listed_twice 10, lists_not_closed 46, lists_past_their_figure 19, lookup_below_floor 161, low_page_coverage 24, nested_award_not_read 4, no_hours_read 54, no_own_page_total 1, no_state_course_list 1086, no_state_course_list_page_found 2, no_units_read 23, noted_figures_differ 63, noted_no_total 18, noted_section_cut_off 26, noted_total_cut_off 2, noted_unit_floor 4, one_option_of_shared_page 6, option_lists_read_apart 11, pair_read_as_alternatives 17, places_none_of_list 80, pool_figure_not_read 24, prerequisites_counted 7, repeat_read_once 12, required_list_outside_total 5, retired_replaced_by_cal_getc 52, section_cut_off 19, small_sample 14, text_truncated 165, total_differs 28, total_not_printed 9, unit_line_not_read 14, units_dont_add_up 1041, units_within_printed_range 14, waived_course_counted 8.

Read by the harvest but outside the universe: Active - Teachout Only 630, Approved 1423.

Named gap, 121 programs: "General-education pattern certificate. It has no fixed course list by design."

Named gap, 10 programs: "The state lists this program twice. The other listing has the course list."

Named gap, 2 programs: "The state lists no course for this program. The catalog prints its own page, found by title and award; its courses are not read from that page yet."

Of those without a passing record, 23 are named as a gap in their college's own file, with no live row (found_not_extracted 6, places_none 17): no further read is owed.

## By cause

| Cause | Programs |
|---|---:|
| no closed list in the Program Course File | 152 |
| page not found | 187 |
| extracted, places none of its courses | 5 |
| extracted, not loaded | 8 |
| live, coverage fails | 1 |

## Top levers

| # | Lever | Where | Programs | Free or paid | Estimate |
|---:|---|---|---:|---|---:|
| 1 | a reader change finds the program's page (a free page read first) | North Orange Continuing Education | 19 | free |  |
| 2 | a fresh capture reads it by its title and award: the state lists no course for it, and the capture on file ran before the title lookup | Santa Monica College | 13 | free |  |
| 3 | a fresh capture reads it by its title and award: the state lists no course for it, and the capture on file ran before the title lookup | Copper Mountain College | 10 | free |  |
| 4 | a reader change finds the program's page (a free page read first) | Clovis Community College | 10 | free |  |
| 5 | a reader change finds the program's page (a free page read first) | College of the Sequoias | 10 | free |  |
| 6 | a fresh capture reads it by its title and award: the state lists no course for it, and the capture on file ran before the title lookup | Yuba College | 9 | free |  |
| 7 | a fresh capture reads it by its title and award: the state lists no course for it, and the capture on file ran before the title lookup | North Orange Continuing Education | 8 | free |  |
| 8 | a reader change finds the program's page (a free page read first) | Citrus College | 8 | free |  |
| 9 | a reader change finds the program's page (a free page read first) | Palomar College | 8 | free |  |
| 10 | a reader change finds the program's page (a free page read first) | San Diego City College | 8 | free |  |
| 11 | a fresh capture reads it by its title and award: the state lists no course for it, and the capture on file ran before the title lookup | Cosumnes River College | 7 | free |  |
| 12 | a reader change finds the program's page (a free page read first) | Chaffey College | 7 | free |  |
| 13 | a reader change finds the program's page (a free page read first) | College of Alameda | 7 | free |  |
| 14 | a reader change finds the program's page (a free page read first) | Mendocino College | 7 | free |  |
| 15 | a fresh capture reads it by its title and award: the state lists no course for it, and the capture on file ran before the title lookup | Mission College | 6 | free |  |
| 16 | a reader change finds the program's page (a free page read first) | Berkeley City College | 6 | free |  |
| 17 | a reader change finds the program's page (a free page read first) | Las Positas College | 6 | free |  |
| 18 | a reader change finds its page by title and award: the state lists no course for it, and the title lookup found no page | Feather River College | 6 | free |  |
| 19 | a fresh capture reads it by its title and award: the state lists no course for it, and the capture on file ran before the title lookup | Clovis Community College | 5 | free |  |
| 20 | a fresh capture reads it by its title and award: the state lists no course for it, and the capture on file ran before the title lookup | Solano Community College | 5 | free |  |
| 21 | a reader change finds the program's page (a free page read first) | Moorpark College | 5 | free |  |
| 22 | a reader change finds the program's page (a free page read first) | Porterville College | 5 | free |  |
| 23 | a reader change finds its page by title and award: the state lists no course for it, and the title lookup found no page | College of Alameda | 5 | free |  |
| 24 | a fresh capture reads it by its title and award: the state lists no course for it, and the capture on file ran before the title lookup | Coastline Community College | 4 | free |  |
| 25 | a fresh capture reads it by its title and award: the state lists no course for it, and the capture on file ran before the title lookup | Lassen College | 4 | free |  |

## Worst first: the collected programs by their confidence bar

| Bar | College | Program | Flags |
|---:|---|---|---|
| 0 | Allan Hancock College | 05852 | no_state_course_list, course_added |
| 0 | Allan Hancock College | 05856 | no_state_course_list, course_added |
| 0 | Allan Hancock College | 05862 | no_state_course_list, course_added, item1_candidate_uncertain |
| 0 | Allan Hancock College | 05863 | no_state_course_list, course_added |
| 0 | Allan Hancock College | 05892 | no_state_course_list, course_added |
| 0 | Allan Hancock College | 05894 | no_state_course_list, course_added |
| 0 | Allan Hancock College | 07185 | units_dont_add_up, no_state_course_list, course_added |
| 0 | Allan Hancock College | 13700 | units_dont_add_up, no_state_course_list, course_added, item1_candidate_uncertain |
| 0 | Allan Hancock College | 17480 | units_dont_add_up, no_state_course_list, course_added, item1_candidate_uncertain |
| 0 | Allan Hancock College | 17582 | no_state_course_list, course_added |
| 0 | Allan Hancock College | 19907 | units_dont_add_up, no_state_course_list, course_added, item1_candidate_uncertain |
| 0 | Allan Hancock College | 19913 | no_state_course_list, course_added, item1_candidate_uncertain |
| 0 | Allan Hancock College | 19914 | no_state_course_list, course_added, item1_candidate_uncertain |
| 0 | Allan Hancock College | 19935 | no_state_course_list, course_added, item1_candidate_uncertain |
| 0 | Cañada College | 05698 | no_state_course_list, course_added |
| 0 | Cañada College | 05699 | no_state_course_list, course_added |
| 0 | Cañada College | 05701 | no_state_course_list, course_added |
| 0 | Cañada College | 05703 | no_state_course_list, course_added |
| 0 | Cañada College | 05707 | no_state_course_list, course_added |
| 0 | Cañada College | 05708 | no_state_course_list, course_added |
| 0 | Cañada College | 05710 | no_state_course_list, course_added |
| 0 | Cañada College | 05715 | no_state_course_list, course_added |
| 0 | Cañada College | 05716 | no_state_course_list, course_added |
| 0 | Cañada College | 05718 | no_state_course_list, course_added |
| 0 | Cañada College | 05719 | no_state_course_list, course_added |

## Next wave: one college per catalog host

| College | Host | Programs a read would gain | Estimate | Read before |
|---|---|---:|---:|---|
| Monterey Peninsula College | catalog.mpc.edu | 2 | $0.13 | yes |
| Fullerton College | catalog.nocccd.edu | 1 | $0.07 | yes |
| Long Beach City College | lbcc-public.courseleaf.com | 1 | $0.05 | yes |
| Santa Ana College | sac.curriqunet.com | 1 | $0.06 | yes |
