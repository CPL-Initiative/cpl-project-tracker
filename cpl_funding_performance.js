// CPL funding priority-metric actuals (P2/P3 + the PE eligible-students
// context column) — generated daily by
// funding/_build_funding_performance.py from the transient CustomReport
// pull. Aggregate, small-cell-suppressed counts ONLY (see
// docs/kb-notes/adr-funding-priority-metrics-privacy.md). Do not hand-edit.
window.CPL_FUNDING_PERF = {
 "as_of": "2026-12-23",
 "basis": "MAP View_StudentAggregatedValues_APIDataset — distinct students per college; Test students and test colleges excluded; P2 = transcribed CPL units >= 6, P3 = any transcribed CPL, PE = any eligible CPL units identified, PA = any APPLIED CPL units (the middle funnel rung: eligible -> applied -> transcribed; unlike eligible it does not carry the ACE/JST skill-level duplication, and unlike eligible it is an action the college took), PP = portal-origin (Potential Student = Yes) with any transcribed CPL (the CPL Student Portal / Landing Page metric; small & mostly test until launch), PPA = APPLIED units among those same portal-origin students — the measure the Access metric asks for, and NOT a subset of PA: pe/pa/p2/p3 all EXCLUDE Potential Student = Yes, so PA and PPA describe disjoint cohorts (per MAP). PAC/PTC = APPLIED/TRANSCRIBED units for students whose Counselor step is checked (Counselor_Verified), both cohorts; present only when the pull carries that column. NC_PE/NC_PA/NC_PT = the same three rungs among students whose LocID2 resolves to a known noncredit origin (present only when the pull carries LocID2; see the `origination` block for the per-origin scoped cuts). *_u keys are UNIT sums over exactly the same students as their count (first row per college+student, matching the count dedupe); statewide unit sums are the plain sum of the per-college sums, NOT sid-deduped, because units are awarded per college",
 "suppress_below": 10,
 "statewide": {
  "pe": 58119,
  "pa": 52580,
  "ppa": 127,
  "p2": 6892,
  "p3": 23590,
  "pp": 7,
  "ppe": 138,
  "pac": 11013,
  "ptc": 10268,
  "pe_u": 1796871.2,
  "pa_u": 315420.4,
  "ppa_u": 819.0,
  "ppe_u": 7626.0,
  "pac_u": 94394.2,
  "ptc_u": 87951.95,
  "p3_u": 153844.15,
  "pp_u": 78.5,
  "nc_exh": 546,
  "nc_course": 0,
  "nc_cdcp": 7134,
  "nc_transition": 36,
  "nc_transition_coci": 0
 },
 "colleges": {
  "Alameda": {
   "pe": 29,
   "pe_u": 1128.0,
   "pa": 29,
   "pa_u": 174.0,
   "ppa": null,
   "ppa_suppressed": true,
   "ppa_u": 6.0,
   "p2": 0,
   "p3": 0,
   "p3_u": 0.0,
   "pp": 0,
   "pp_u": 0.0,
   "ppe": null,
   "ppe_suppressed": true,
   "ppe_u": 30.0,
   "pac": 0,
   "pac_u": 0.0,
   "ptc": 0,
   "ptc_u": 0.0,
   "nc_exh": 0,
   "nc_course": 0,
   "nc_cdcp": 37,
   "nc_transition": 0,
   "nc_transition_coci": 0
  },
  "Allan Hancock": {
   "pe": 145,
   "pe_u": 6394.0,
   "pa": 145,
   "pa_u": 580.0,
   "ppa": 0,
   "ppa_u": 0.0,
   "p2": 0,
   "p3": 0,
   "p3_u": 0.0,
   "pp": 0,
   "pp_u": 0.0,
   "ppe": 0,
   "ppe_u": 0.0,
   "pac": 0,
   "pac_u": 0.0,
   "ptc": 0,
   "ptc_u": 0.0,
   "nc_exh": 0,
   "nc_course": 0,
   "nc_cdcp": 62,
   "nc_transition": 0,
   "nc_transition_coci": 0
  },
  "American River": {
   "pe": 235,
   "pe_u": 13567.0,
   "pa": 235,
   "pa_u": 705.0,
   "ppa": 0,
   "ppa_u": 0.0,
   "p2": 0,
   "p3": 0,
   "p3_u": 0.0,
   "pp": 0,
   "pp_u": 0.0,
   "ppe": 0,
   "ppe_u": 0.0,
   "pac": 0,
   "pac_u": 0.0,
   "ptc": 0,
   "ptc_u": 0.0,
   "nc_exh": 0,
   "nc_course": 0,
   "nc_cdcp": 0,
   "nc_transition": 0,
   "nc_transition_coci": 0
  },
  "Antelope Valley": {
   "pe": 284,
   "pe_u": 9809.0,
   "pa": 284,
   "pa_u": 1151.0,
   "ppa": 0,
   "ppa_u": 0.0,
   "p2": 0,
   "p3": 0,
   "p3_u": 0.0,
   "pp": 0,
   "pp_u": 0.0,
   "ppe": 0,
   "ppe_u": 0.0,
   "pac": 0,
   "pac_u": 0.0,
   "ptc": 0,
   "ptc_u": 0.0,
   "nc_exh": 0,
   "nc_course": 0,
   "nc_cdcp": 71,
   "nc_transition": 1,
   "nc_transition_coci": 0
  },
  "Bakersfield": {
   "pe": 670,
   "pe_u": 28707.5,
   "pa": 660,
   "pa_u": 9276.5,
   "ppa": null,
   "ppa_suppressed": true,
   "ppa_u": 100.0,
   "p2": 77,
   "p3": 79,
   "p3_u": 1358.5,
   "pp": 0,
   "pp_u": 0.0,
   "ppe": null,
   "ppe_suppressed": true,
   "ppe_u": 344.0,
   "pac": 245,
   "pac_u": 3278.5,
   "ptc": 79,
   "ptc_u": 1358.5,
   "nc_exh": 13,
   "nc_course": 0,
   "nc_cdcp": 134,
   "nc_transition": 0,
   "nc_transition_coci": 0
  },
  "Barstow": {
   "pe": 184,
   "pe_u": 6696.0,
   "pa": 184,
   "pa_u": 2410.0,
   "ppa": 0,
   "ppa_u": 0.0,
   "p2": 0,
   "p3": 0,
   "p3_u": 0.0,
   "pp": 0,
   "pp_u": 0.0,
   "ppe": 0,
   "ppe_u": 0.0,
   "pac": 0,
   "pac_u": 0.0,
   "ptc": 0,
   "ptc_u": 0.0,
   "nc_exh": 0,
   "nc_course": 0,
   "nc_cdcp": 15,
   "nc_transition": 1,
   "nc_transition_coci": 0
  },
  "Berkeley City": {
   "pe": 51,
   "pe_u": 2497.0,
   "pa": 51,
   "pa_u": 306.0,
   "ppa": null,
   "ppa_suppressed": true,
   "ppa_u": 6.0,
   "p2": 0,
   "p3": 0,
   "p3_u": 0.0,
   "pp": 0,
   "pp_u": 0.0,
   "ppe": null,
   "ppe_suppressed": true,
   "ppe_u": 30.0,
   "pac": 0,
   "pac_u": 0.0,
   "ptc": 0,
   "ptc_u": 0.0,
   "nc_exh": 0,
   "nc_course": 0,
   "nc_cdcp": 27,
   "nc_transition": 0,
   "nc_transition_coci": 0
  },
  "Butte": {
   "pe": 152,
   "pe_u": 5566.0,
   "pa": 0,
   "pa_u": 0.0,
   "ppa": 0,
   "ppa_u": 0.0,
   "p2": 0,
   "p3": 0,
   "p3_u": 0.0,
   "pp": 0,
   "pp_u": 0.0,
   "ppe": null,
   "ppe_suppressed": true,
   "ppe_u": 12.0,
   "pac": 0,
   "pac_u": 0.0,
   "ptc": 0,
   "ptc_u": 0.0,
   "nc_exh": 0,
   "nc_course": 0,
   "nc_cdcp": 17,
   "nc_transition": 0,
   "nc_transition_coci": 0
  },
  "Cabrillo": {
   "pe": 2195,
   "pe_u": 18283.5,
   "pa": 2190,
   "pa_u": 10344.75,
   "ppa": 0,
   "ppa_u": 0.0,
   "p2": 311,
   "p3": 1811,
   "p3_u": 7578.0,
   "pp": 0,
   "pp_u": 0.0,
   "ppe": 0,
   "ppe_u": 0.0,
   "pac": 2032,
   "pac_u": 9308.25,
   "ptc": 1811,
   "ptc_u": 7578.0,
   "nc_exh": 100,
   "nc_course": 0,
   "nc_cdcp": 166,
   "nc_transition": 1,
   "nc_transition_coci": 0
  },
  "Canada": {
   "pe": 29,
   "pe_u": 1066.0,
   "pa": 29,
   "pa_u": 87.0,
   "ppa": null,
   "ppa_suppressed": true,
   "ppa_u": 3.0,
   "p2": 0,
   "p3": 0,
   "p3_u": 0.0,
   "pp": 0,
   "pp_u": 0.0,
   "ppe": null,
   "ppe_suppressed": true,
   "ppe_u": 27.0,
   "pac": 0,
   "pac_u": 0.0,
   "ptc": 0,
   "ptc_u": 0.0,
   "nc_exh": 0,
   "nc_course": 0,
   "nc_cdcp": 0,
   "nc_transition": 0,
   "nc_transition_coci": 0
  },
  "Canyons": {
   "pe": 541,
   "pe_u": 22587.0,
   "pa": 541,
   "pa_u": 1623.0,
   "ppa": null,
   "ppa_suppressed": true,
   "ppa_u": 23.0,
   "p2": 0,
   "p3": 0,
   "p3_u": 0.0,
   "pp": 0,
   "pp_u": 0.0,
   "ppe": null,
   "ppe_suppressed": true,
   "ppe_u": 23.0,
   "pac": 0,
   "pac_u": 0.0,
   "ptc": 0,
   "ptc_u": 0.0,
   "nc_exh": 11,
   "nc_course": 0,
   "nc_cdcp": 272,
   "nc_transition": 1,
   "nc_transition_coci": 0
  },
  "Cerritos": {
   "pe": 175,
   "pe_u": 7074.0,
   "pa": 175,
   "pa_u": 650.0,
   "ppa": 0,
   "ppa_u": 0.0,
   "p2": 0,
   "p3": 0,
   "p3_u": 0.0,
   "pp": 0,
   "pp_u": 0.0,
   "ppe": 0,
   "ppe_u": 0.0,
   "pac": 0,
   "pac_u": 0.0,
   "ptc": 0,
   "ptc_u": 0.0,
   "nc_exh": 4,
   "nc_course": 0,
   "nc_cdcp": 58,
   "nc_transition": 0,
   "nc_transition_coci": 0
  },
  "Cerro Coso": {
   "pe": 189,
   "pe_u": 9323.0,
   "pa": 185,
   "pa_u": 1090.0,
   "ppa": 0,
   "ppa_u": 0.0,
   "p2": null,
   "p2_suppressed": true,
   "p3": null,
   "p3_suppressed": true,
   "p3_u": 106.0,
   "pp": 0,
   "pp_u": 0.0,
   "ppe": 0,
   "ppe_u": 0.0,
   "pac": 0,
   "pac_u": 0.0,
   "ptc": 0,
   "ptc_u": 0.0,
   "nc_exh": 0,
   "nc_course": 0,
   "nc_cdcp": 15,
   "nc_transition": 0,
   "nc_transition_coci": 0
  },
  "Chabot": {
   "pe": 145,
   "pe_u": 5806.0,
   "pa": null,
   "pa_suppressed": true,
   "pa_u": 15.0,
   "ppa": 0,
   "ppa_u": 0.0,
   "p2": 0,
   "p3": 0,
   "p3_u": 0.0,
   "pp": 0,
   "pp_u": 0.0,
   "ppe": 0,
   "ppe_u": 0.0,
   "pac": 0,
   "pac_u": 0.0,
   "ptc": 0,
   "ptc_u": 0.0,
   "nc_exh": 1,
   "nc_course": 0,
   "nc_cdcp": 76,
   "nc_transition": 0,
   "nc_transition_coci": 0
  },
  "Chaffey": {
   "pe": 4112,
   "pe_u": 53125.0,
   "pa": 4108,
   "pa_u": 34393.5,
   "ppa": null,
   "ppa_suppressed": true,
   "ppa_u": 15.0,
   "p2": 1684,
   "p3": 3677,
   "p3_u": 30731.0,
   "pp": 0,
   "pp_u": 0.0,
   "ppe": null,
   "ppe_suppressed": true,
   "ppe_u": 91.0,
   "pac": 3665,
   "pac_u": 30609.5,
   "ptc": 3660,
   "ptc_u": 30587.5,
   "nc_exh": 5,
   "nc_course": 0,
   "nc_cdcp": 34,
   "nc_transition": 1,
   "nc_transition_coci": 0
  },
  "Citrus": {
   "pe": 214,
   "pe_u": 8282.0,
   "pa": 214,
   "pa_u": 856.0,
   "ppa": 0,
   "ppa_u": 0.0,
   "p2": 0,
   "p3": 0,
   "p3_u": 0.0,
   "pp": 0,
   "pp_u": 0.0,
   "ppe": 0,
   "ppe_u": 0.0,
   "pac": 0,
   "pac_u": 0.0,
   "ptc": 0,
   "ptc_u": 0.0,
   "nc_exh": 0,
   "nc_course": 0,
   "nc_cdcp": 52,
   "nc_transition": 1,
   "nc_transition_coci": 0
  },
  "Clovis": {
   "pe": 198,
   "pe_u": 8682.0,
   "pa": 198,
   "pa_u": 1195.0,
   "ppa": null,
   "ppa_suppressed": true,
   "ppa_u": 12.0,
   "p2": 0,
   "p3": 0,
   "p3_u": 0.0,
   "pp": 0,
   "pp_u": 0.0,
   "ppe": null,
   "ppe_suppressed": true,
   "ppe_u": 159.0,
   "pac": 0,
   "pac_u": 0.0,
   "ptc": 0,
   "ptc_u": 0.0,
   "nc_exh": 0,
   "nc_course": 0,
   "nc_cdcp": 26,
   "nc_transition": 0,
   "nc_transition_coci": 0
  },
  "Coastline": {
   "pe": 1078,
   "pe_u": 75191.0,
   "pa": 602,
   "pa_u": 3675.0,
   "ppa": null,
   "ppa_suppressed": true,
   "ppa_u": 10.0,
   "p2": 0,
   "p3": 0,
   "p3_u": 0.0,
   "pp": 0,
   "pp_u": 0.0,
   "ppe": null,
   "ppe_suppressed": true,
   "ppe_u": 24.0,
   "pac": 0,
   "pac_u": 0.0,
   "ptc": 0,
   "ptc_u": 0.0,
   "nc_exh": 0,
   "nc_course": 0,
   "nc_cdcp": 90,
   "nc_transition": 0,
   "nc_transition_coci": 0
  },
  "Columbia": {
   "pe": 39,
   "pe_u": 2156.0,
   "pa": 38,
   "pa_u": 293.0,
   "ppa": 0,
   "ppa_u": 0.0,
   "p2": 0,
   "p3": 0,
   "p3_u": 0.0,
   "pp": 0,
   "pp_u": 0.0,
   "ppe": 0,
   "ppe_u": 0.0,
   "pac": 0,
   "pac_u": 0.0,
   "ptc": 0,
   "ptc_u": 0.0,
   "nc_exh": 8,
   "nc_course": 0,
   "nc_cdcp": 5,
   "nc_transition": 0,
   "nc_transition_coci": 0
  },
  "Compton": {
   "pe": 35,
   "pe_u": 670.0,
   "pa": 35,
   "pa_u": 173.0,
   "ppa": 0,
   "ppa_u": 0.0,
   "p2": 0,
   "p3": 0,
   "p3_u": 0.0,
   "pp": 0,
   "pp_u": 0.0,
   "ppe": 0,
   "ppe_u": 0.0,
   "pac": 21,
   "pac_u": 131.0,
   "ptc": 0,
   "ptc_u": 0.0,
   "nc_exh": 0,
   "nc_course": 0,
   "nc_cdcp": 16,
   "nc_transition": 0,
   "nc_transition_coci": 0
  },
  "Contra Costa": {
   "pe": 32,
   "pe_u": 1219.0,
   "pa": null,
   "pa_suppressed": true,
   "pa_u": 5.0,
   "ppa": 0,
   "ppa_u": 0.0,
   "p2": 0,
   "p3": 0,
   "p3_u": 0.0,
   "pp": 0,
   "pp_u": 0.0,
   "ppe": 0,
   "ppe_u": 0.0,
   "pac": 0,
   "pac_u": 0.0,
   "ptc": 0,
   "ptc_u": 0.0,
   "nc_exh": 0,
   "nc_course": 0,
   "nc_cdcp": 35,
   "nc_transition": 0,
   "nc_transition_coci": 0
  },
  "Copper Mountain": {
   "pe": 86,
   "pe_u": 3996.0,
   "pa": 85,
   "pa_u": 306.0,
   "ppa": null,
   "ppa_suppressed": true,
   "ppa_u": 6.0,
   "p2": 0,
   "p3": 0,
   "p3_u": 0.0,
   "pp": 0,
   "pp_u": 0.0,
   "ppe": null,
   "ppe_suppressed": true,
   "ppe_u": 244.0,
   "pac": 0,
   "pac_u": 0.0,
   "ptc": 0,
   "ptc_u": 0.0,
   "nc_exh": 0,
   "nc_course": 0,
   "nc_cdcp": 46,
   "nc_transition": 1,
   "nc_transition_coci": 0
  },
  "Crafton Hills": {
   "pe": 196,
   "pe_u": 7893.0,
   "pa": 196,
   "pa_u": 1373.0,
   "ppa": 0,
   "ppa_u": 0.0,
   "p2": 0,
   "p3": 0,
   "p3_u": 0.0,
   "pp": 0,
   "pp_u": 0.0,
   "ppe": 0,
   "ppe_u": 0.0,
   "pac": 0,
   "pac_u": 0.0,
   "ptc": 0,
   "ptc_u": 0.0,
   "nc_exh": 0,
   "nc_course": 0,
   "nc_cdcp": 36,
   "nc_transition": 0,
   "nc_transition_coci": 0
  },
  "Cuesta": {
   "pe": 117,
   "pe_u": 4994.5,
   "pa": 13,
   "pa_u": 133.0,
   "ppa": 0,
   "ppa_u": 0.0,
   "p2": null,
   "p2_suppressed": true,
   "p3": null,
   "p3_suppressed": true,
   "p3_u": 58.5,
   "pp": 0,
   "pp_u": 0.0,
   "ppe": 0,
   "ppe_u": 0.0,
   "pac": null,
   "pac_suppressed": true,
   "pac_u": 105.0,
   "ptc": null,
   "ptc_suppressed": true,
   "ptc_u": 58.5,
   "nc_exh": 4,
   "nc_course": 0,
   "nc_cdcp": 121,
   "nc_transition": 0,
   "nc_transition_coci": 0
  },
  "Cuyamaca": {
   "pe": 157,
   "pe_u": 10564.0,
   "pa": 0,
   "pa_u": 0.0,
   "ppa": 0,
   "ppa_u": 0.0,
   "p2": 0,
   "p3": 0,
   "p3_u": 0.0,
   "pp": 0,
   "pp_u": 0.0,
   "ppe": null,
   "ppe_suppressed": true,
   "ppe_u": 29.0,
   "pac": 0,
   "pac_u": 0.0,
   "ptc": 0,
   "ptc_u": 0.0,
   "nc_exh": 0,
   "nc_course": 0,
   "nc_cdcp": 4,
   "nc_transition": 0,
   "nc_transition_coci": 0
  },
  "Cypress": {
   "pe": 640,
   "pe_u": 17353.5,
   "pa": 640,
   "pa_u": 2323.5,
   "ppa": 0,
   "ppa_u": 0.0,
   "p2": 10,
   "p3": 19,
   "p3_u": 131.0,
   "pp": 0,
   "pp_u": 0.0,
   "ppe": 0,
   "ppe_u": 0.0,
   "pac": null,
   "pac_suppressed": true,
   "pac_u": 1.0,
   "ptc": null,
   "ptc_suppressed": true,
   "ptc_u": 1.0,
   "nc_exh": 0,
   "nc_course": 0,
   "nc_cdcp": 9,
   "nc_transition": 0,
   "nc_transition_coci": 0
  },
  "De Anza": {
   "pe": 1007,
   "pe_u": 26047.5,
   "pa": 1007,
   "pa_u": 5223.0,
   "ppa": 0,
   "ppa_u": 0.0,
   "p2": null,
   "p2_suppressed": true,
   "p3": null,
   "p3_suppressed": true,
   "p3_u": 177.0,
   "pp": 0,
   "pp_u": 0.0,
   "ppe": 0,
   "ppe_u": 0.0,
   "pac": 0,
   "pac_u": 0.0,
   "ptc": 0,
   "ptc_u": 0.0,
   "nc_exh": 30,
   "nc_course": 0,
   "nc_cdcp": 86,
   "nc_transition": 0,
   "nc_transition_coci": 0
  },
  "Desert": {
   "pe": 482,
   "pe_u": 19169.5,
   "pa": 482,
   "pa_u": 2846.5,
   "ppa": null,
   "ppa_suppressed": true,
   "ppa_u": 4.0,
   "p2": 40,
   "p3": 43,
   "p3_u": 910.5,
   "pp": 0,
   "pp_u": 0.0,
   "ppe": null,
   "ppe_suppressed": true,
   "ppe_u": 202.0,
   "pac": null,
   "pac_suppressed": true,
   "pac_u": 104.5,
   "ptc": null,
   "ptc_suppressed": true,
   "ptc_u": 104.5,
   "nc_exh": 3,
   "nc_course": 0,
   "nc_cdcp": 188,
   "nc_transition": 1,
   "nc_transition_coci": 0
  },
  "Diablo Valley": {
   "pe": 185,
   "pe_u": 8062.0,
   "pa": 185,
   "pa_u": 564.0,
   "ppa": null,
   "ppa_suppressed": true,
   "ppa_u": 3.0,
   "p2": 0,
   "p3": 0,
   "p3_u": 0.0,
   "pp": 0,
   "pp_u": 0.0,
   "ppe": null,
   "ppe_suppressed": true,
   "ppe_u": 201.0,
   "pac": 0,
   "pac_u": 0.0,
   "ptc": 0,
   "ptc_u": 0.0,
   "nc_exh": 0,
   "nc_course": 0,
   "nc_cdcp": 42,
   "nc_transition": 0,
   "nc_transition_coci": 0
  },
  "East LA": {
   "pe": 533,
   "pe_u": 21273.0,
   "pa": 532,
   "pa_u": 1596.0,
   "ppa": null,
   "ppa_suppressed": true,
   "ppa_u": 3.0,
   "p2": 0,
   "p3": 28,
   "p3_u": 84.0,
   "pp": 0,
   "pp_u": 0.0,
   "ppe": null,
   "ppe_suppressed": true,
   "ppe_u": 32.0,
   "pac": 40,
   "pac_u": 120.0,
   "ptc": 28,
   "ptc_u": 84.0,
   "nc_exh": 0,
   "nc_course": 0,
   "nc_cdcp": 99,
   "nc_transition": 0,
   "nc_transition_coci": 0
  },
  "El Camino": {
   "pe": 460,
   "pe_u": 21892.0,
   "pa": 460,
   "pa_u": 4140.0,
   "ppa": null,
   "ppa_suppressed": true,
   "ppa_u": 9.0,
   "p2": null,
   "p2_suppressed": true,
   "p3": null,
   "p3_suppressed": true,
   "p3_u": 9.0,
   "pp": 0,
   "pp_u": 0.0,
   "ppe": null,
   "ppe_suppressed": true,
   "ppe_u": 26.0,
   "pac": 0,
   "pac_u": 0.0,
   "ptc": 0,
   "ptc_u": 0.0,
   "nc_exh": 0,
   "nc_course": 0,
   "nc_cdcp": 138,
   "nc_transition": 0,
   "nc_transition_coci": 0
  },
  "Evergreen Valley": {
   "pe": 134,
   "pe_u": 6293.5,
   "pa": 105,
   "pa_u": 399.5,
   "ppa": null,
   "ppa_suppressed": true,
   "ppa_u": 6.0,
   "p2": 0,
   "p3": 0,
   "p3_u": 0.0,
   "pp": 0,
   "pp_u": 0.0,
   "ppe": null,
   "ppe_suppressed": true,
   "ppe_u": 30.0,
   "pac": 0,
   "pac_u": 0.0,
   "ptc": 0,
   "ptc_u": 0.0,
   "nc_exh": 0,
   "nc_course": 0,
   "nc_cdcp": 0,
   "nc_transition": 0,
   "nc_transition_coci": 0
  },
  "Feather River": {
   "pe": 12,
   "pe_u": 586.0,
   "pa": 0,
   "pa_u": 0.0,
   "ppa": 0,
   "ppa_u": 0.0,
   "p2": 0,
   "p3": 0,
   "p3_u": 0.0,
   "pp": 0,
   "pp_u": 0.0,
   "ppe": 0,
   "ppe_u": 0.0,
   "pac": 0,
   "pac_u": 0.0,
   "ptc": 0,
   "ptc_u": 0.0,
   "nc_exh": 0,
   "nc_course": 0,
   "nc_cdcp": 0,
   "nc_transition": 1,
   "nc_transition_coci": 0
  },
  "Foothill": {
   "pe": 74,
   "pe_u": 3304.0,
   "pa": 74,
   "pa_u": 296.0,
   "ppa": null,
   "ppa_suppressed": true,
   "ppa_u": 12.0,
   "p2": 0,
   "p3": 0,
   "p3_u": 0.0,
   "pp": 0,
   "pp_u": 0.0,
   "ppe": null,
   "ppe_suppressed": true,
   "ppe_u": 213.0,
   "pac": 0,
   "pac_u": 0.0,
   "ptc": 0,
   "ptc_u": 0.0,
   "nc_exh": 0,
   "nc_course": 0,
   "nc_cdcp": 0,
   "nc_transition": 1,
   "nc_transition_coci": 0
  },
  "Fresno City": {
   "pe": 793,
   "pe_u": 30473.0,
   "pa": 793,
   "pa_u": 3054.0,
   "ppa": 0,
   "ppa_u": 0.0,
   "p2": 0,
   "p3": 0,
   "p3_u": 0.0,
   "pp": 0,
   "pp_u": 0.0,
   "ppe": 0,
   "ppe_u": 0.0,
   "pac": 0,
   "pac_u": 0.0,
   "ptc": 0,
   "ptc_u": 0.0,
   "nc_transition": 0,
   "nc_transition_coci": 0
  },
  "Fullerton": {
   "pe": 555,
   "pe_u": 21595.0,
   "pa": 236,
   "pa_u": 1083.0,
   "ppa": null,
   "ppa_suppressed": true,
   "ppa_u": 32.0,
   "p2": null,
   "p2_suppressed": true,
   "p3": null,
   "p3_suppressed": true,
   "p3_u": 7.0,
   "pp": 0,
   "pp_u": 0.0,
   "ppe": null,
   "ppe_suppressed": true,
   "ppe_u": 552.0,
   "pac": 0,
   "pac_u": 0.0,
   "ptc": 0,
   "ptc_u": 0.0,
   "nc_exh": 0,
   "nc_course": 0,
   "nc_cdcp": 0,
   "nc_transition": 0,
   "nc_transition_coci": 0
  },
  "Gavilan": {
   "pe": 204,
   "pe_u": 7612.5,
   "pa": 0,
   "pa_u": 0.0,
   "ppa": 0,
   "ppa_u": 0.0,
   "p2": 0,
   "p3": 0,
   "p3_u": 0.0,
   "pp": 0,
   "pp_u": 0.0,
   "ppe": 0,
   "ppe_u": 0.0,
   "pac": 0,
   "pac_u": 0.0,
   "ptc": 0,
   "ptc_u": 0.0,
   "nc_exh": 0,
   "nc_course": 0,
   "nc_cdcp": 42,
   "nc_transition": 0,
   "nc_transition_coci": 0
  },
  "Glendale": {
   "pe": 232,
   "pe_u": 10233.5,
   "pa": 232,
   "pa_u": 1661.5,
   "ppa": 0,
   "ppa_u": 0.0,
   "p2": 0,
   "p3": 0,
   "p3_u": 0.0,
   "pp": 0,
   "pp_u": 0.0,
   "ppe": 0,
   "ppe_u": 0.0,
   "pac": 0,
   "pac_u": 0.0,
   "ptc": 0,
   "ptc_u": 0.0,
   "nc_exh": 1,
   "nc_course": 0,
   "nc_cdcp": 128,
   "nc_transition": 0,
   "nc_transition_coci": 0
  },
  "Golden West": {
   "pe": 179,
   "pe_u": 8867.0,
   "pa": 179,
   "pa_u": 978.0,
   "ppa": null,
   "ppa_suppressed": true,
   "ppa_u": 6.0,
   "p2": 83,
   "p3": 179,
   "p3_u": 978.0,
   "pp": null,
   "pp_suppressed": true,
   "pp_u": 6.0,
   "ppe": null,
   "ppe_suppressed": true,
   "ppe_u": 30.0,
   "pac": 174,
   "pac_u": 952.0,
   "ptc": 174,
   "ptc_u": 952.0,
   "nc_exh": 5,
   "nc_course": 0,
   "nc_cdcp": 66,
   "nc_transition": 1,
   "nc_transition_coci": 0
  },
  "Grossmont": {
   "pe": 801,
   "pe_u": 45385.0,
   "pa": 0,
   "pa_u": 0.0,
   "ppa": 0,
   "ppa_u": 0.0,
   "p2": 0,
   "p3": 0,
   "p3_u": 0.0,
   "pp": 0,
   "pp_u": 0.0,
   "ppe": null,
   "ppe_suppressed": true,
   "ppe_u": 17.0,
   "pac": 0,
   "pac_u": 0.0,
   "ptc": 0,
   "ptc_u": 0.0,
   "nc_exh": 0,
   "nc_course": 0,
   "nc_cdcp": 3,
   "nc_transition": 0,
   "nc_transition_coci": 0
  },
  "Hartnell": {
   "pe": 111,
   "pe_u": 4466.0,
   "pa": 110,
   "pa_u": 335.0,
   "ppa": 0,
   "ppa_u": 0.0,
   "p2": 0,
   "p3": 0,
   "p3_u": 0.0,
   "pp": 0,
   "pp_u": 0.0,
   "ppe": 0,
   "ppe_u": 0.0,
   "pac": 0,
   "pac_u": 0.0,
   "ptc": 0,
   "ptc_u": 0.0,
   "nc_exh": 1,
   "nc_course": 0,
   "nc_cdcp": 45,
   "nc_transition": 0,
   "nc_transition_coci": 0
  },
  "Irvine": {
   "pe": 330,
   "pe_u": 12355.5,
   "pa": 329,
   "pa_u": 2127.5,
   "ppa": 0,
   "ppa_u": 0.0,
   "p2": 68,
   "p3": 83,
   "p3_u": 1389.5,
   "pp": 0,
   "pp_u": 0.0,
   "ppe": 0,
   "ppe_u": 0.0,
   "pac": 83,
   "pac_u": 1389.5,
   "ptc": 83,
   "ptc_u": 1389.5,
   "nc_exh": 0,
   "nc_course": 0,
   "nc_cdcp": 40,
   "nc_transition": 1,
   "nc_transition_coci": 0
  },
  "LA City": {
   "pe": 247,
   "pe_u": 9601.0,
   "pa": 0,
   "pa_u": 0.0,
   "ppa": 0,
   "ppa_u": 0.0,
   "p2": 0,
   "p3": 0,
   "p3_u": 0.0,
   "pp": 0,
   "pp_u": 0.0,
   "ppe": 0,
   "ppe_u": 0.0,
   "pac": 0,
   "pac_u": 0.0,
   "ptc": 0,
   "ptc_u": 0.0,
   "nc_exh": 0,
   "nc_course": 0,
   "nc_cdcp": 161,
   "nc_transition": 0,
   "nc_transition_coci": 0
  },
  "LA Harbor": {
   "pe": 205,
   "pe_u": 7296.0,
   "pa": 205,
   "pa_u": 615.0,
   "ppa": 0,
   "ppa_u": 0.0,
   "p2": 0,
   "p3": 0,
   "p3_u": 0.0,
   "pp": 0,
   "pp_u": 0.0,
   "ppe": 0,
   "ppe_u": 0.0,
   "pac": 0,
   "pac_u": 0.0,
   "ptc": 0,
   "ptc_u": 0.0,
   "nc_exh": 0,
   "nc_course": 0,
   "nc_cdcp": 92,
   "nc_transition": 1,
   "nc_transition_coci": 0
  },
  "LA Mission": {
   "pe": 180,
   "pe_u": 6833.0,
   "pa": 179,
   "pa_u": 955.0,
   "ppa": null,
   "ppa_suppressed": true,
   "ppa_u": 6.0,
   "p2": 0,
   "p3": 0,
   "p3_u": 0.0,
   "pp": 0,
   "pp_u": 0.0,
   "ppe": null,
   "ppe_suppressed": true,
   "ppe_u": 26.0,
   "pac": 37,
   "pac_u": 94.0,
   "ptc": 0,
   "ptc_u": 0.0,
   "nc_exh": 0,
   "nc_course": 0,
   "nc_cdcp": 12,
   "nc_transition": 1,
   "nc_transition_coci": 0
  },
  "LA Pierce": {
   "pe": 2721,
   "pe_u": 45772.0,
   "pa": 2678,
   "pa_u": 37555.0,
   "ppa": null,
   "ppa_suppressed": true,
   "ppa_u": 9.0,
   "p2": 2050,
   "p3": 2548,
   "p3_u": 37028.0,
   "pp": 0,
   "pp_u": 0.0,
   "ppe": null,
   "ppe_suppressed": true,
   "ppe_u": 36.0,
   "pac": 1370,
   "pac_u": 21406.0,
   "ptc": 1369,
   "ptc_u": 21394.0,
   "nc_exh": 0,
   "nc_course": 0,
   "nc_cdcp": 62,
   "nc_transition": 1,
   "nc_transition_coci": 0
  },
  "LA Swest": {
   "pe": null,
   "pe_suppressed": true,
   "pe_u": 49.0,
   "pa": null,
   "pa_suppressed": true,
   "pa_u": 9.0,
   "ppa": 0,
   "ppa_u": 0.0,
   "p2": 0,
   "p3": 0,
   "p3_u": 0.0,
   "pp": 0,
   "pp_u": 0.0,
   "ppe": 0,
   "ppe_u": 0.0,
   "pac": 0,
   "pac_u": 0.0,
   "ptc": 0,
   "ptc_u": 0.0,
   "nc_exh": 0,
   "nc_course": 0,
   "nc_cdcp": 37,
   "nc_transition": 1,
   "nc_transition_coci": 0
  },
  "LA Trade": {
   "pe": 468,
   "pe_u": 17657.0,
   "pa": 467,
   "pa_u": 1401.0,
   "ppa": null,
   "ppa_suppressed": true,
   "ppa_u": 3.0,
   "p2": 0,
   "p3": 0,
   "p3_u": 0.0,
   "pp": 0,
   "pp_u": 0.0,
   "ppe": null,
   "ppe_suppressed": true,
   "ppe_u": 65.0,
   "pac": 0,
   "pac_u": 0.0,
   "ptc": 0,
   "ptc_u": 0.0,
   "nc_exh": 8,
   "nc_course": 0,
   "nc_cdcp": 75,
   "nc_transition": 0,
   "nc_transition_coci": 0
  },
  "LA Valley": {
   "pe": 364,
   "pe_u": 15980.0,
   "pa": 363,
   "pa_u": 1815.0,
   "ppa": null,
   "ppa_suppressed": true,
   "ppa_u": 5.0,
   "p2": 0,
   "p3": 189,
   "p3_u": 945.0,
   "pp": 0,
   "pp_u": 0.0,
   "ppe": null,
   "ppe_suppressed": true,
   "ppe_u": 38.0,
   "pac": 193,
   "pac_u": 965.0,
   "ptc": 189,
   "ptc_u": 945.0,
   "nc_exh": 0,
   "nc_course": 0,
   "nc_cdcp": 111,
   "nc_transition": 0,
   "nc_transition_coci": 0
  },
  "Lake Tahoe": {
   "pe": 13,
   "pe_u": 619.0,
   "pa": 0,
   "pa_u": 0.0,
   "ppa": 0,
   "ppa_u": 0.0,
   "p2": 0,
   "p3": 0,
   "p3_u": 0.0,
   "pp": 0,
   "pp_u": 0.0,
   "ppe": 0,
   "ppe_u": 0.0,
   "pac": 0,
   "pac_u": 0.0,
   "ptc": 0,
   "ptc_u": 0.0,
   "nc_exh": 0,
   "nc_course": 0,
   "nc_cdcp": 30,
   "nc_transition": 0,
   "nc_transition_coci": 0
  },
  "Laney": {
   "pe": 83,
   "pe_u": 3733.0,
   "pa": 83,
   "pa_u": 786.0,
   "ppa": 0,
   "ppa_u": 0.0,
   "p2": 0,
   "p3": 0,
   "p3_u": 0.0,
   "pp": 0,
   "pp_u": 0.0,
   "ppe": 0,
   "ppe_u": 0.0,
   "pac": 0,
   "pac_u": 0.0,
   "ptc": 0,
   "ptc_u": 0.0,
   "nc_exh": 0,
   "nc_course": 0,
   "nc_cdcp": 39,
   "nc_transition": 0,
   "nc_transition_coci": 0
  },
  "Las Positas": {
   "pe": 171,
   "pe_u": 8872.0,
   "pa": 171,
   "pa_u": 1044.0,
   "ppa": null,
   "ppa_suppressed": true,
   "ppa_u": 18.0,
   "p2": 0,
   "p3": 0,
   "p3_u": 0.0,
   "pp": 0,
   "pp_u": 0.0,
   "ppe": null,
   "ppe_suppressed": true,
   "ppe_u": 42.0,
   "pac": 0,
   "pac_u": 0.0,
   "ptc": 0,
   "ptc_u": 0.0,
   "nc_exh": 60,
   "nc_course": 0,
   "nc_cdcp": 58,
   "nc_transition": 1,
   "nc_transition_coci": 0
  },
  "Lassen": {
   "pe": 140,
   "pe_u": 5743.0,
   "pa": 140,
   "pa_u": 420.0,
   "ppa": 0,
   "ppa_u": 0.0,
   "p2": 0,
   "p3": 0,
   "p3_u": 0.0,
   "pp": 0,
   "pp_u": 0.0,
   "ppe": 0,
   "ppe_u": 0.0,
   "pac": 0,
   "pac_u": 0.0,
   "ptc": 0,
   "ptc_u": 0.0,
   "nc_exh": 0,
   "nc_course": 0,
   "nc_cdcp": 22,
   "nc_transition": 0,
   "nc_transition_coci": 0
  },
  "Long Beach": {
   "pe": 878,
   "pe_u": 39977.5,
   "pa": 878,
   "pa_u": 6147.5,
   "ppa": null,
   "ppa_suppressed": true,
   "ppa_u": 56.0,
   "p2": 0,
   "p3": 0,
   "p3_u": 0.0,
   "pp": 0,
   "pp_u": 0.0,
   "ppe": null,
   "ppe_suppressed": true,
   "ppe_u": 431.0,
   "pac": 0,
   "pac_u": 0.0,
   "ptc": 0,
   "ptc_u": 0.0,
   "nc_exh": 11,
   "nc_course": 0,
   "nc_cdcp": 199,
   "nc_transition": 0,
   "nc_transition_coci": 0
  },
  "Los Medanos": {
   "pe": 254,
   "pe_u": 10279.0,
   "pa": 24,
   "pa_u": 86.0,
   "ppa": 0,
   "ppa_u": 0.0,
   "p2": null,
   "p2_suppressed": true,
   "p3": null,
   "p3_suppressed": true,
   "p3_u": 9.0,
   "pp": 0,
   "pp_u": 0.0,
   "ppe": 0,
   "ppe_u": 0.0,
   "pac": null,
   "pac_suppressed": true,
   "pac_u": 9.0,
   "ptc": null,
   "ptc_suppressed": true,
   "ptc_u": 9.0,
   "nc_exh": 0,
   "nc_course": 0,
   "nc_cdcp": 32,
   "nc_transition": 1,
   "nc_transition_coci": 0
  },
  "Madera": {
   "pe": 51,
   "pe_u": 2039.25,
   "pa": 51,
   "pa_u": 210.0,
   "ppa": null,
   "ppa_suppressed": true,
   "ppa_u": 6.0,
   "p2": 0,
   "p3": null,
   "p3_suppressed": true,
   "p3_u": 4.0,
   "pp": 0,
   "pp_u": 0.0,
   "ppe": null,
   "ppe_suppressed": true,
   "ppe_u": 136.0,
   "pac": null,
   "pac_suppressed": true,
   "pac_u": 4.0,
   "ptc": null,
   "ptc_suppressed": true,
   "ptc_u": 4.0,
   "nc_exh": 0,
   "nc_course": 0,
   "nc_cdcp": 25,
   "nc_transition": 0,
   "nc_transition_coci": 0
  },
  "Mendocino": {
   "pe": null,
   "pe_suppressed": true,
   "pe_u": 62.0,
   "pa": null,
   "pa_suppressed": true,
   "pa_u": 35.0,
   "ppa": 0,
   "ppa_u": 0.0,
   "p2": 0,
   "p3": 0,
   "p3_u": 0.0,
   "pp": 0,
   "pp_u": 0.0,
   "ppe": 0,
   "ppe_u": 0.0,
   "pac": 0,
   "pac_u": 0.0,
   "ptc": 0,
   "ptc_u": 0.0,
   "nc_exh": 6,
   "nc_course": 0,
   "nc_cdcp": 33,
   "nc_transition": 0,
   "nc_transition_coci": 0
  },
  "Merced": {
   "pe": 3345,
   "pe_u": 25857.5,
   "pa": 1966,
   "pa_u": 7071.0,
   "ppa": null,
   "ppa_suppressed": true,
   "ppa_u": 5.0,
   "p2": 163,
   "p3": 1935,
   "p3_u": 6916.0,
   "pp": 0,
   "pp_u": 0.0,
   "ppe": null,
   "ppe_suppressed": true,
   "ppe_u": 26.0,
   "pac": null,
   "pac_suppressed": true,
   "pac_u": 27.0,
   "ptc": null,
   "ptc_suppressed": true,
   "ptc_u": 27.0,
   "nc_exh": 0,
   "nc_course": 0,
   "nc_cdcp": 45,
   "nc_transition": 1,
   "nc_transition_coci": 0
  },
  "Merritt": {
   "pe": 67,
   "pe_u": 3145.0,
   "pa": 67,
   "pa_u": 667.0,
   "ppa": 0,
   "ppa_u": 0.0,
   "p2": 0,
   "p3": null,
   "p3_suppressed": true,
   "p3_u": 6.0,
   "pp": 0,
   "pp_u": 0.0,
   "ppe": 0,
   "ppe_u": 0.0,
   "pac": 0,
   "pac_u": 0.0,
   "ptc": 0,
   "ptc_u": 0.0,
   "nc_exh": 0,
   "nc_course": 0,
   "nc_cdcp": 28,
   "nc_transition": 0,
   "nc_transition_coci": 0
  },
  "MiraCosta": {
   "pe": null,
   "pe_suppressed": true,
   "pe_u": 30.0,
   "pa": 0,
   "pa_u": 0.0,
   "ppa": null,
   "ppa_suppressed": true,
   "ppa_u": 18.0,
   "p2": 0,
   "p3": 0,
   "p3_u": 0.0,
   "pp": 0,
   "pp_u": 0.0,
   "ppe": null,
   "ppe_suppressed": true,
   "ppe_u": 301.0,
   "pac": 0,
   "pac_u": 0.0,
   "ptc": 0,
   "ptc_u": 0.0,
   "nc_exh": 0,
   "nc_course": 0,
   "nc_cdcp": 39,
   "nc_transition": 0,
   "nc_transition_coci": 0
  },
  "Mission": {
   "pe": 176,
   "pe_u": 8212.0,
   "pa": 175,
   "pa_u": 1569.0,
   "ppa": null,
   "ppa_suppressed": true,
   "ppa_u": 6.0,
   "p2": null,
   "p2_suppressed": true,
   "p3": null,
   "p3_suppressed": true,
   "p3_u": 6.0,
   "pp": 0,
   "pp_u": 0.0,
   "ppe": null,
   "ppe_suppressed": true,
   "ppe_u": 6.0,
   "pac": null,
   "pac_suppressed": true,
   "pac_u": 6.0,
   "ptc": null,
   "ptc_suppressed": true,
   "ptc_u": 6.0,
   "nc_exh": 0,
   "nc_course": 0,
   "nc_cdcp": 86,
   "nc_transition": 0,
   "nc_transition_coci": 0
  },
  "Modesto": {
   "pe": 424,
   "pe_u": 9817.0,
   "pa": 412,
   "pa_u": 2738.0,
   "ppa": null,
   "ppa_suppressed": true,
   "ppa_u": 19.5,
   "p2": 88,
   "p3": 232,
   "p3_u": 1713.5,
   "pp": null,
   "pp_suppressed": true,
   "pp_u": 8.5,
   "ppe": null,
   "ppe_suppressed": true,
   "ppe_u": 19.5,
   "pac": 239,
   "pac_u": 1790.5,
   "ptc": 233,
   "ptc_u": 1722.0,
   "nc_exh": 0,
   "nc_course": 0,
   "nc_cdcp": 37,
   "nc_transition": 1,
   "nc_transition_coci": 0
  },
  "Monterey": {
   "pe": 224,
   "pe_u": 9443.0,
   "pa": null,
   "pa_suppressed": true,
   "pa_u": 4.0,
   "ppa": 0,
   "ppa_u": 0.0,
   "p2": 0,
   "p3": 0,
   "p3_u": 0.0,
   "pp": 0,
   "pp_u": 0.0,
   "ppe": null,
   "ppe_suppressed": true,
   "ppe_u": 132.0,
   "pac": 0,
   "pac_u": 0.0,
   "ptc": 0,
   "ptc_u": 0.0,
   "nc_exh": 4,
   "nc_course": 0,
   "nc_cdcp": 82,
   "nc_transition": 0,
   "nc_transition_coci": 0
  },
  "Moorpark": {
   "pe": 237,
   "pe_u": 10106.0,
   "pa": null,
   "pa_suppressed": true,
   "pa_u": 14.0,
   "ppa": 0,
   "ppa_u": 0.0,
   "p2": 0,
   "p3": null,
   "p3_suppressed": true,
   "p3_u": 4.0,
   "pp": 0,
   "pp_u": 0.0,
   "ppe": 0,
   "ppe_u": 0.0,
   "pac": 0,
   "pac_u": 0.0,
   "ptc": 0,
   "ptc_u": 0.0,
   "nc_exh": 0,
   "nc_course": 0,
   "nc_cdcp": 27,
   "nc_transition": 0,
   "nc_transition_coci": 0
  },
  "Moreno Valley": {
   "pe": 2413,
   "pe_u": 56757.0,
   "pa": 2287,
   "pa_u": 14045.0,
   "ppa": null,
   "ppa_suppressed": true,
   "ppa_u": 58.5,
   "p2": 540,
   "p3": 2197,
   "p3_u": 13264.0,
   "pp": null,
   "pp_suppressed": true,
   "pp_u": 38.5,
   "ppe": null,
   "ppe_suppressed": true,
   "ppe_u": 270.5,
   "pac": 719,
   "pac_u": 2361.5,
   "ptc": 701,
   "ptc_u": 2247.5,
   "nc_exh": 4,
   "nc_course": 0,
   "nc_cdcp": 61,
   "nc_transition": 1,
   "nc_transition_coci": 0
  },
  "Mt San Antonio": {
   "pe": 732,
   "pe_u": 31389.5,
   "pa": 731,
   "pa_u": 2924.0,
   "ppa": null,
   "ppa_suppressed": true,
   "ppa_u": 8.0,
   "p2": 0,
   "p3": 0,
   "p3_u": 0.0,
   "pp": 0,
   "pp_u": 0.0,
   "ppe": null,
   "ppe_suppressed": true,
   "ppe_u": 96.0,
   "pac": 0,
   "pac_u": 0.0,
   "ptc": 0,
   "ptc_u": 0.0,
   "nc_exh": 30,
   "nc_course": 0,
   "nc_cdcp": 196,
   "nc_transition": 1,
   "nc_transition_coci": 0
  },
  "Mt. San Jacinto": {
   "pe": 532,
   "pe_u": 30943.0,
   "pa": 531,
   "pa_u": 2085.0,
   "ppa": 0,
   "ppa_u": 0.0,
   "p2": 0,
   "p3": 0,
   "p3_u": 0.0,
   "pp": 0,
   "pp_u": 0.0,
   "ppe": 0,
   "ppe_u": 0.0,
   "pac": 0,
   "pac_u": 0.0,
   "ptc": 0,
   "ptc_u": 0.0,
   "nc_exh": 0,
   "nc_course": 0,
   "nc_cdcp": 16,
   "nc_transition": 1,
   "nc_transition_coci": 0
  },
  "Napa": {
   "pe": 300,
   "pe_u": 3493.5,
   "pa": 265,
   "pa_u": 1229.5,
   "ppa": 0,
   "ppa_u": 0.0,
   "p2": 63,
   "p3": 246,
   "p3_u": 1170.5,
   "pp": 0,
   "pp_u": 0.0,
   "ppe": 0,
   "ppe_u": 0.0,
   "pac": 248,
   "pac_u": 1178.5,
   "ptc": 246,
   "ptc_u": 1170.5,
   "nc_exh": 0,
   "nc_course": 0,
   "nc_cdcp": 33,
   "nc_transition": 0,
   "nc_transition_coci": 0
  },
  "Norco College": {
   "pe": 898,
   "pe_u": 29638.5,
   "pa": 897,
   "pa_u": 7875.0,
   "ppa": 12,
   "ppa_u": 73.0,
   "p2": 153,
   "p3": 437,
   "p3_u": 3992.0,
   "pp": 0,
   "pp_u": 0.0,
   "ppe": 12,
   "ppe_u": 585.0,
   "pac": 409,
   "pac_u": 4506.0,
   "ptc": 302,
   "ptc_u": 3249.0,
   "nc_exh": 6,
   "nc_course": 0,
   "nc_cdcp": 48,
   "nc_transition": 1,
   "nc_transition_coci": 0
  },
  "Ohlone": {
   "pe": 140,
   "pe_u": 5481.0,
   "pa": 0,
   "pa_u": 0.0,
   "ppa": 0,
   "ppa_u": 0.0,
   "p2": 0,
   "p3": 0,
   "p3_u": 0.0,
   "pp": 0,
   "pp_u": 0.0,
   "ppe": 0,
   "ppe_u": 0.0,
   "pac": 0,
   "pac_u": 0.0,
   "ptc": 0,
   "ptc_u": 0.0,
   "nc_exh": 0,
   "nc_course": 0,
   "nc_cdcp": 114,
   "nc_transition": 1,
   "nc_transition_coci": 0
  },
  "Orange Coast": {
   "pe": 13,
   "pe_u": 998.0,
   "pa": 0,
   "pa_u": 0.0,
   "ppa": 0,
   "ppa_u": 0.0,
   "p2": 0,
   "p3": 0,
   "p3_u": 0.0,
   "pp": 0,
   "pp_u": 0.0,
   "ppe": null,
   "ppe_suppressed": true,
   "ppe_u": 94.0,
   "pac": 0,
   "pac_u": 0.0,
   "ptc": 0,
   "ptc_u": 0.0,
   "nc_exh": 0,
   "nc_course": 0,
   "nc_cdcp": 110,
   "nc_transition": 0,
   "nc_transition_coci": 0
  },
  "Oxnard": {
   "pe": 169,
   "pe_u": 9019.0,
   "pa": 168,
   "pa_u": 672.0,
   "ppa": null,
   "ppa_suppressed": true,
   "ppa_u": 4.0,
   "p2": 0,
   "p3": 0,
   "p3_u": 0.0,
   "pp": 0,
   "pp_u": 0.0,
   "ppe": null,
   "ppe_suppressed": true,
   "ppe_u": 30.0,
   "pac": 0,
   "pac_u": 0.0,
   "ptc": 0,
   "ptc_u": 0.0,
   "nc_exh": 0,
   "nc_course": 0,
   "nc_cdcp": 25,
   "nc_transition": 0,
   "nc_transition_coci": 0
  },
  "Palo Verde": {
   "pe": 35,
   "pe_u": 1160.25,
   "pa": 35,
   "pa_u": 552.25,
   "ppa": 0,
   "ppa_u": 0.0,
   "p2": 22,
   "p3": 23,
   "p3_u": 516.25,
   "pp": 0,
   "pp_u": 0.0,
   "ppe": 0,
   "ppe_u": 0.0,
   "pac": 23,
   "pac_u": 516.25,
   "ptc": 23,
   "ptc_u": 516.25,
   "nc_exh": 0,
   "nc_course": 0,
   "nc_cdcp": 17,
   "nc_transition": 1,
   "nc_transition_coci": 0
  },
  "Pasadena": {
   "pe": 373,
   "pe_u": 15259.0,
   "pa": 373,
   "pa_u": 752.0,
   "ppa": null,
   "ppa_suppressed": true,
   "ppa_u": 4.0,
   "p2": 0,
   "p3": 0,
   "p3_u": 0.0,
   "pp": 0,
   "pp_u": 0.0,
   "ppe": null,
   "ppe_suppressed": true,
   "ppe_u": 222.0,
   "pac": 0,
   "pac_u": 0.0,
   "ptc": 0,
   "ptc_u": 0.0,
   "nc_exh": 0,
   "nc_course": 0,
   "nc_cdcp": 156,
   "nc_transition": 0,
   "nc_transition_coci": 0
  },
  "Porterville": {
   "pe": 86,
   "pe_u": 3409.0,
   "pa": 86,
   "pa_u": 430.0,
   "ppa": null,
   "ppa_suppressed": true,
   "ppa_u": 5.0,
   "p2": 0,
   "p3": null,
   "p3_suppressed": true,
   "p3_u": 10.0,
   "pp": 0,
   "pp_u": 0.0,
   "ppe": null,
   "ppe_suppressed": true,
   "ppe_u": 28.0,
   "pac": null,
   "pac_suppressed": true,
   "pac_u": 10.0,
   "ptc": null,
   "ptc_suppressed": true,
   "ptc_u": 10.0,
   "nc_exh": 0,
   "nc_course": 0,
   "nc_cdcp": 31,
   "nc_transition": 0,
   "nc_transition_coci": 0
  },
  "Redwoods": {
   "pe": 89,
   "pe_u": 3267.0,
   "pa": 89,
   "pa_u": 267.0,
   "ppa": 0,
   "ppa_u": 0.0,
   "p2": 0,
   "p3": 0,
   "p3_u": 0.0,
   "pp": 0,
   "pp_u": 0.0,
   "ppe": 0,
   "ppe_u": 0.0,
   "pac": 0,
   "pac_u": 0.0,
   "ptc": 0,
   "ptc_u": 0.0,
   "nc_exh": 0,
   "nc_course": 0,
   "nc_cdcp": 24,
   "nc_transition": 0,
   "nc_transition_coci": 0
  },
  "Reedley College": {
   "pe": 139,
   "pe_u": 5288.5,
   "pa": 119,
   "pa_u": 568.5,
   "ppa": 0,
   "ppa_u": 0.0,
   "p2": 0,
   "p3": 0,
   "p3_u": 0.0,
   "pp": 0,
   "pp_u": 0.0,
   "ppe": 0,
   "ppe_u": 0.0,
   "pac": null,
   "pac_suppressed": true,
   "pac_u": 24.0,
   "ptc": 0,
   "ptc_u": 0.0,
   "nc_exh": 3,
   "nc_course": 0,
   "nc_cdcp": 73,
   "nc_transition": 0,
   "nc_transition_coci": 0
  },
  "Rio Hondo": {
   "pe": 131,
   "pe_u": 5383.0,
   "pa": 131,
   "pa_u": 786.0,
   "ppa": 0,
   "ppa_u": 0.0,
   "p2": 0,
   "p3": 0,
   "p3_u": 0.0,
   "pp": 0,
   "pp_u": 0.0,
   "ppe": 0,
   "ppe_u": 0.0,
   "pac": 0,
   "pac_u": 0.0,
   "ptc": 0,
   "ptc_u": 0.0,
   "nc_exh": 0,
   "nc_course": 0,
   "nc_cdcp": 85,
   "nc_transition": 0,
   "nc_transition_coci": 0
  },
  "Riverside": {
   "pe": 1165,
   "pe_u": 50860.0,
   "pa": 1133,
   "pa_u": 5792.0,
   "ppa": 0,
   "ppa_u": 0.0,
   "p2": 15,
   "p3": 996,
   "p3_u": 4854.0,
   "pp": 0,
   "pp_u": 0.0,
   "ppe": null,
   "ppe_suppressed": true,
   "ppe_u": 83.0,
   "pac": 0,
   "pac_u": 0.0,
   "ptc": 0,
   "ptc_u": 0.0,
   "nc_exh": 3,
   "nc_course": 0,
   "nc_cdcp": 66,
   "nc_transition": 1,
   "nc_transition_coci": 0
  },
  "Sacramento City": {
   "pe": 86,
   "pe_u": 3530.0,
   "pa": 0,
   "pa_u": 0.0,
   "ppa": 0,
   "ppa_u": 0.0,
   "p2": 0,
   "p3": 0,
   "p3_u": 0.0,
   "pp": 0,
   "pp_u": 0.0,
   "ppe": null,
   "ppe_suppressed": true,
   "ppe_u": 166.0,
   "pac": 0,
   "pac_u": 0.0,
   "ptc": 0,
   "ptc_u": 0.0,
   "nc_exh": 0,
   "nc_course": 0,
   "nc_cdcp": 0,
   "nc_transition": 0,
   "nc_transition_coci": 0
  },
  "Saddleback": {
   "pe": 599,
   "pe_u": 29103.0,
   "pa": 599,
   "pa_u": 3594.0,
   "ppa": null,
   "ppa_suppressed": true,
   "ppa_u": 12.0,
   "p2": 0,
   "p3": 0,
   "p3_u": 0.0,
   "pp": 0,
   "pp_u": 0.0,
   "ppe": null,
   "ppe_suppressed": true,
   "ppe_u": 175.0,
   "pac": 0,
   "pac_u": 0.0,
   "ptc": 0,
   "ptc_u": 0.0,
   "nc_exh": 4,
   "nc_course": 0,
   "nc_cdcp": 139,
   "nc_transition": 1,
   "nc_transition_coci": 0
  },
  "San Bernardino": {
   "pe": 325,
   "pe_u": 9765.0,
   "pa": 319,
   "pa_u": 2720.0,
   "ppa": 0,
   "ppa_u": 0.0,
   "p2": 59,
   "p3": 87,
   "p3_u": 748.0,
   "pp": 0,
   "pp_u": 0.0,
   "ppe": 0,
   "ppe_u": 0.0,
   "pac": 110,
   "pac_u": 905.0,
   "ptc": 87,
   "ptc_u": 748.0,
   "nc_exh": 0,
   "nc_course": 0,
   "nc_cdcp": 46,
   "nc_transition": 0,
   "nc_transition_coci": 0
  },
  "San Diego City": {
   "pe": 4434,
   "pe_u": 103360.5,
   "pa": 4433,
   "pa_u": 15662.0,
   "ppa": null,
   "ppa_suppressed": true,
   "ppa_u": 12.0,
   "p2": 191,
   "p3": 2838,
   "p3_u": 9253.0,
   "pp": 0,
   "pp_u": 0.0,
   "ppe": null,
   "ppe_suppressed": true,
   "ppe_u": 415.0,
   "pac": 0,
   "pac_u": 0.0,
   "ptc": 0,
   "ptc_u": 0.0,
   "nc_exh": 21,
   "nc_course": 0,
   "nc_cdcp": 0,
   "nc_transition": 0,
   "nc_transition_coci": 0
  },
  "San Diego Mesa": {
   "pe": 4774,
   "pe_u": 110932.5,
   "pa": 4774,
   "pa_u": 16261.5,
   "ppa": null,
   "ppa_suppressed": true,
   "ppa_u": 4.0,
   "p2": 151,
   "p3": 3095,
   "p3_u": 9547.5,
   "pp": 0,
   "pp_u": 0.0,
   "ppe": null,
   "ppe_suppressed": true,
   "ppe_u": 33.0,
   "pac": 0,
   "pac_u": 0.0,
   "ptc": 0,
   "ptc_u": 0.0,
   "nc_exh": 26,
   "nc_course": 0,
   "nc_cdcp": 0,
   "nc_transition": 0,
   "nc_transition_coci": 0
  },
  "San Diego Miramar": {
   "pe": 3248,
   "pe_u": 101040.2,
   "pa": 3248,
   "pa_u": 13312.7,
   "ppa": null,
   "ppa_suppressed": true,
   "ppa_u": 8.0,
   "p2": 180,
   "p3": 1502,
   "p3_u": 6302.7,
   "pp": 0,
   "pp_u": 0.0,
   "ppe": null,
   "ppe_suppressed": true,
   "ppe_u": 226.0,
   "pac": 0,
   "pac_u": 0.0,
   "ptc": 0,
   "ptc_u": 0.0,
   "nc_exh": 18,
   "nc_course": 0,
   "nc_cdcp": 0,
   "nc_transition": 0,
   "nc_transition_coci": 0
  },
  "San Francisco": {
   "pe": 1945,
   "pe_u": 86271.5,
   "pa": 1943,
   "pa_u": 13069.0,
   "ppa": null,
   "ppa_suppressed": true,
   "ppa_u": 10.5,
   "p2": 17,
   "p3": 34,
   "p3_u": 236.0,
   "pp": null,
   "pp_suppressed": true,
   "pp_u": 10.5,
   "ppe": null,
   "ppe_suppressed": true,
   "ppe_u": 29.5,
   "pac": 69,
   "pac_u": 572.5,
   "ptc": 34,
   "ptc_u": 236.0,
   "nc_exh": 4,
   "nc_course": 0,
   "nc_cdcp": 141,
   "nc_transition": 0,
   "nc_transition_coci": 0
  },
  "San Joaquin Delta": {
   "pe": 485,
   "pe_u": 20615.0,
   "pa": 484,
   "pa_u": 1452.0,
   "ppa": 0,
   "ppa_u": 0.0,
   "p2": 0,
   "p3": 0,
   "p3_u": 0.0,
   "pp": 0,
   "pp_u": 0.0,
   "ppe": null,
   "ppe_suppressed": true,
   "ppe_u": 30.0,
   "pac": 0,
   "pac_u": 0.0,
   "ptc": 0,
   "ptc_u": 0.0,
   "nc_exh": 0,
   "nc_course": 0,
   "nc_cdcp": 28,
   "nc_transition": 0,
   "nc_transition_coci": 0
  },
  "San Jose City": {
   "pe": 258,
   "pe_u": 6749.0,
   "pa": 258,
   "pa_u": 1277.0,
   "ppa": null,
   "ppa_suppressed": true,
   "ppa_u": 12.0,
   "p2": 22,
   "p3": 142,
   "p3_u": 581.0,
   "pp": 0,
   "pp_u": 0.0,
   "ppe": null,
   "ppe_suppressed": true,
   "ppe_u": 191.0,
   "pac": 142,
   "pac_u": 581.0,
   "ptc": 142,
   "ptc_u": 581.0,
   "nc_exh": 0,
   "nc_course": 0,
   "nc_cdcp": 12,
   "nc_transition": 0,
   "nc_transition_coci": 0
  },
  "San Mateo": {
   "pe": 180,
   "pe_u": 9420.0,
   "pa": 180,
   "pa_u": 540.0,
   "ppa": null,
   "ppa_suppressed": true,
   "ppa_u": 6.0,
   "p2": 0,
   "p3": 0,
   "p3_u": 0.0,
   "pp": 0,
   "pp_u": 0.0,
   "ppe": null,
   "ppe_suppressed": true,
   "ppe_u": 175.0,
   "pac": 0,
   "pac_u": 0.0,
   "ptc": 0,
   "ptc_u": 0.0,
   "nc_exh": 0,
   "nc_course": 0,
   "nc_cdcp": 0,
   "nc_transition": 0,
   "nc_transition_coci": 0
  },
  "Santa Ana": {
   "pe": 573,
   "pe_u": 17771.0,
   "pa": 567,
   "pa_u": 2480.7,
   "ppa": 12,
   "ppa_u": 47.0,
   "p2": 11,
   "p3": 65,
   "p3_u": 514.2,
   "pp": 0,
   "pp_u": 0.0,
   "ppe": 12,
   "ppe_u": 94.0,
   "pac": 102,
   "pac_u": 644.2,
   "ptc": 65,
   "ptc_u": 514.2,
   "nc_exh": 29,
   "nc_course": 0,
   "nc_cdcp": 216,
   "nc_transition": 1,
   "nc_transition_coci": 0
  },
  "Santa Barbara": {
   "pe": 86,
   "pe_u": 4016.0,
   "pa": 0,
   "pa_u": 0.0,
   "ppa": 0,
   "ppa_u": 0.0,
   "p2": 0,
   "p3": 0,
   "p3_u": 0.0,
   "pp": 0,
   "pp_u": 0.0,
   "ppe": 0,
   "ppe_u": 0.0,
   "pac": 0,
   "pac_u": 0.0,
   "ptc": 0,
   "ptc_u": 0.0,
   "nc_exh": 0,
   "nc_course": 0,
   "nc_cdcp": 234,
   "nc_transition": 1,
   "nc_transition_coci": 0
  },
  "Santa Monica": {
   "pe": 511,
   "pe_u": 22654.0,
   "pa": 511,
   "pa_u": 4096.0,
   "ppa": null,
   "ppa_suppressed": true,
   "ppa_u": 32.0,
   "p2": null,
   "p2_suppressed": true,
   "p3": null,
   "p3_suppressed": true,
   "p3_u": 45.0,
   "pp": 0,
   "pp_u": 0.0,
   "ppe": null,
   "ppe_suppressed": true,
   "ppe_u": 250.0,
   "pac": 0,
   "pac_u": 0.0,
   "ptc": 0,
   "ptc_u": 0.0,
   "nc_exh": 0,
   "nc_course": 0,
   "nc_cdcp": 56,
   "nc_transition": 0,
   "nc_transition_coci": 0
  },
  "Santa Rosa": {
   "pe": 452,
   "pe_u": 19534.0,
   "pa": 452,
   "pa_u": 1808.0,
   "ppa": null,
   "ppa_suppressed": true,
   "ppa_u": 4.0,
   "p2": 0,
   "p3": 0,
   "p3_u": 0.0,
   "pp": 0,
   "pp_u": 0.0,
   "ppe": null,
   "ppe_suppressed": true,
   "ppe_u": 147.0,
   "pac": 0,
   "pac_u": 0.0,
   "ptc": 0,
   "ptc_u": 0.0,
   "nc_exh": 0,
   "nc_course": 0,
   "nc_cdcp": 107,
   "nc_transition": 1,
   "nc_transition_coci": 0
  },
  "Santiago Canyon": {
   "pe": 962,
   "pe_u": 40884.0,
   "pa": 959,
   "pa_u": 18058.0,
   "ppa": null,
   "ppa_suppressed": true,
   "ppa_u": 7.0,
   "p2": 226,
   "p3": 282,
   "p3_u": 3644.5,
   "pp": 0,
   "pp_u": 0.0,
   "ppe": null,
   "ppe_suppressed": true,
   "ppe_u": 31.0,
   "pac": 286,
   "pac_u": 3706.5,
   "ptc": 282,
   "ptc_u": 3644.5,
   "nc_exh": 1,
   "nc_course": 0,
   "nc_cdcp": 208,
   "nc_transition": 1,
   "nc_transition_coci": 0
  },
  "Sequoias": {
   "pe": 174,
   "pe_u": 8132.0,
   "pa": 174,
   "pa_u": 870.0,
   "ppa": 0,
   "ppa_u": 0.0,
   "p2": 0,
   "p3": 0,
   "p3_u": 0.0,
   "pp": 0,
   "pp_u": 0.0,
   "ppe": 0,
   "ppe_u": 0.0,
   "pac": 0,
   "pac_u": 0.0,
   "ptc": 0,
   "ptc_u": 0.0,
   "nc_exh": 0,
   "nc_course": 0,
   "nc_cdcp": 21,
   "nc_transition": 0,
   "nc_transition_coci": 0
  },
  "Shasta": {
   "pe": 195,
   "pe_u": 8298.0,
   "pa": 195,
   "pa_u": 1185.0,
   "ppa": null,
   "ppa_suppressed": true,
   "ppa_u": 6.0,
   "p2": 0,
   "p3": 0,
   "p3_u": 0.0,
   "pp": 0,
   "pp_u": 0.0,
   "ppe": null,
   "ppe_suppressed": true,
   "ppe_u": 24.0,
   "pac": 0,
   "pac_u": 0.0,
   "ptc": 0,
   "ptc_u": 0.0,
   "nc_exh": 0,
   "nc_course": 0,
   "nc_cdcp": 7,
   "nc_transition": 0,
   "nc_transition_coci": 0
  },
  "Sierra": {
   "pe": 329,
   "pe_u": 11379.0,
   "pa": 329,
   "pa_u": 1645.0,
   "ppa": null,
   "ppa_suppressed": true,
   "ppa_u": 5.0,
   "p2": 0,
   "p3": 0,
   "p3_u": 0.0,
   "pp": 0,
   "pp_u": 0.0,
   "ppe": null,
   "ppe_suppressed": true,
   "ppe_u": 23.0,
   "pac": 0,
   "pac_u": 0.0,
   "ptc": 0,
   "ptc_u": 0.0,
   "nc_exh": 0,
   "nc_course": 0,
   "nc_cdcp": 21,
   "nc_transition": 0,
   "nc_transition_coci": 0
  },
  "Siskiyous": {
   "pe": 30,
   "pe_u": 1042.0,
   "pa": 0,
   "pa_u": 0.0,
   "ppa": 0,
   "ppa_u": 0.0,
   "p2": 0,
   "p3": 0,
   "p3_u": 0.0,
   "pp": 0,
   "pp_u": 0.0,
   "ppe": 0,
   "ppe_u": 0.0,
   "pac": 0,
   "pac_u": 0.0,
   "ptc": 0,
   "ptc_u": 0.0,
   "nc_exh": 0,
   "nc_course": 0,
   "nc_cdcp": 30,
   "nc_transition": 0,
   "nc_transition_coci": 0
  },
  "Skyline": {
   "pe": 105,
   "pe_u": 3966.0,
   "pa": 105,
   "pa_u": 315.0,
   "ppa": 0,
   "ppa_u": 0.0,
   "p2": 0,
   "p3": 0,
   "p3_u": 0.0,
   "pp": 0,
   "pp_u": 0.0,
   "ppe": 0,
   "ppe_u": 0.0,
   "pac": 0,
   "pac_u": 0.0,
   "ptc": 0,
   "ptc_u": 0.0,
   "nc_exh": 0,
   "nc_course": 0,
   "nc_cdcp": 0,
   "nc_transition": 0,
   "nc_transition_coci": 0
  },
  "Solano": {
   "pe": 268,
   "pe_u": 8085.0,
   "pa": 268,
   "pa_u": 1885.0,
   "ppa": null,
   "ppa_suppressed": true,
   "ppa_u": 12.0,
   "p2": 91,
   "p3": 91,
   "p3_u": 546.0,
   "pp": null,
   "pp_suppressed": true,
   "pp_u": 12.0,
   "ppe": null,
   "ppe_suppressed": true,
   "ppe_u": 24.0,
   "pac": 126,
   "pac_u": 756.0,
   "ptc": 91,
   "ptc_u": 546.0,
   "nc_exh": 0,
   "nc_course": 0,
   "nc_cdcp": 27,
   "nc_transition": 1,
   "nc_transition_coci": 0
  },
  "Southwestern": {
   "pe": 683,
   "pe_u": 43294.0,
   "pa": 664,
   "pa_u": 3330.0,
   "ppa": null,
   "ppa_suppressed": true,
   "ppa_u": 10.0,
   "p2": 0,
   "p3": 0,
   "p3_u": 0.0,
   "pp": 0,
   "pp_u": 0.0,
   "ppe": null,
   "ppe_suppressed": true,
   "ppe_u": 131.0,
   "pac": 0,
   "pac_u": 0.0,
   "ptc": 0,
   "ptc_u": 0.0,
   "nc_exh": 0,
   "nc_course": 0,
   "nc_cdcp": 174,
   "nc_transition": 0,
   "nc_transition_coci": 0
  },
  "Taft": {
   "pe": 12,
   "pe_u": 403.0,
   "pa": 0,
   "pa_u": 0.0,
   "ppa": 0,
   "ppa_u": 0.0,
   "p2": 0,
   "p3": 0,
   "p3_u": 0.0,
   "pp": 0,
   "pp_u": 0.0,
   "ppe": 0,
   "ppe_u": 0.0,
   "pac": 0,
   "pac_u": 0.0,
   "ptc": 0,
   "ptc_u": 0.0,
   "nc_exh": 0,
   "nc_course": 0,
   "nc_cdcp": 3,
   "nc_transition": 0,
   "nc_transition_coci": 0
  },
  "Ventura": {
   "pe": 207,
   "pe_u": 12092.0,
   "pa": 207,
   "pa_u": 1056.0,
   "ppa": 0,
   "ppa_u": 0.0,
   "p2": 0,
   "p3": 0,
   "p3_u": 0.0,
   "pp": 0,
   "pp_u": 0.0,
   "ppe": 0,
   "ppe_u": 0.0,
   "pac": 0,
   "pac_u": 0.0,
   "ptc": 0,
   "ptc_u": 0.0,
   "nc_exh": 0,
   "nc_course": 0,
   "nc_cdcp": 34,
   "nc_transition": 0,
   "nc_transition_coci": 0
  },
  "Victor Valley": {
   "pe": 335,
   "pe_u": 13146.0,
   "pa": 335,
   "pa_u": 1005.0,
   "ppa": null,
   "ppa_suppressed": true,
   "ppa_u": 6.0,
   "p2": 0,
   "p3": 0,
   "p3_u": 0.0,
   "pp": 0,
   "pp_u": 0.0,
   "ppe": null,
   "ppe_suppressed": true,
   "ppe_u": 22.0,
   "pac": 0,
   "pac_u": 0.0,
   "ptc": 0,
   "ptc_u": 0.0,
   "nc_exh": 0,
   "nc_course": 0,
   "nc_cdcp": 50,
   "nc_transition": 1,
   "nc_transition_coci": 0
  },
  "West Hills Coalinga": {
   "pe": 79,
   "pe_u": 1649.0,
   "pa": 79,
   "pa_u": 438.0,
   "ppa": 0,
   "ppa_u": 0.0,
   "p2": 23,
   "p3": 46,
   "p3_u": 320.0,
   "pp": 0,
   "pp_u": 0.0,
   "ppe": 0,
   "ppe_u": 0.0,
   "pac": 46,
   "pac_u": 320.0,
   "ptc": 46,
   "ptc_u": 320.0,
   "nc_exh": 0,
   "nc_course": 0,
   "nc_cdcp": 21,
   "nc_transition": 0,
   "nc_transition_coci": 0
  },
  "West Hills Lemoore": {
   "pe": 322,
   "pe_u": 3242.0,
   "pa": 320,
   "pa_u": 1092.0,
   "ppa": null,
   "ppa_suppressed": true,
   "ppa_u": 21.0,
   "p2": 16,
   "p3": 48,
   "p3_u": 192.0,
   "pp": 0,
   "pp_u": 0.0,
   "ppe": null,
   "ppe_suppressed": true,
   "ppe_u": 30.0,
   "pac": 0,
   "pac_u": 0.0,
   "ptc": 0,
   "ptc_u": 0.0,
   "nc_exh": 0,
   "nc_course": 0,
   "nc_cdcp": 25,
   "nc_transition": 0,
   "nc_transition_coci": 0
  },
  "West LA": {
   "pe": 785,
   "pe_u": 15488.0,
   "pa": 785,
   "pa_u": 9166.5,
   "ppa": null,
   "ppa_suppressed": true,
   "ppa_u": 38.5,
   "p2": 521,
   "p3": 606,
   "p3_u": 7958.0,
   "pp": null,
   "pp_suppressed": true,
   "pp_u": 3.0,
   "ppe": null,
   "ppe_suppressed": true,
   "ppe_u": 222.5,
   "pac": 611,
   "pac_u": 8012.0,
   "ptc": 605,
   "ptc_u": 7948.5,
   "nc_exh": 2,
   "nc_course": 0,
   "nc_cdcp": 138,
   "nc_transition": 0,
   "nc_transition_coci": 0
  },
  "West Valley": {
   "pe": 73,
   "pe_u": 3083.0,
   "pa": 73,
   "pa_u": 438.0,
   "ppa": null,
   "ppa_suppressed": true,
   "ppa_u": 6.0,
   "p2": 0,
   "p3": 0,
   "p3_u": 0.0,
   "pp": 0,
   "pp_u": 0.0,
   "ppe": null,
   "ppe_suppressed": true,
   "ppe_u": 204.0,
   "pac": 0,
   "pac_u": 0.0,
   "ptc": 0,
   "ptc_u": 0.0,
   "nc_exh": 0,
   "nc_course": 0,
   "nc_cdcp": 99,
   "nc_transition": 0,
   "nc_transition_coci": 0
  },
  "Woodland": {
   "pe": 37,
   "pe_u": 1093.0,
   "pa": 37,
   "pa_u": 99.0,
   "ppa": 0,
   "ppa_u": 0.0,
   "p2": 0,
   "p3": 0,
   "p3_u": 0.0,
   "pp": 0,
   "pp_u": 0.0,
   "ppe": 0,
   "ppe_u": 0.0,
   "pac": 0,
   "pac_u": 0.0,
   "ptc": 0,
   "ptc_u": 0.0,
   "nc_exh": 0,
   "nc_course": 0,
   "nc_cdcp": 4,
   "nc_transition": 0,
   "nc_transition_coci": 0
  },
  "Yuba": {
   "pe": 75,
   "pe_u": 3119.0,
   "pa": null,
   "pa_suppressed": true,
   "pa_u": 3.0,
   "ppa": 0,
   "ppa_u": 0.0,
   "p2": 0,
   "p3": 0,
   "p3_u": 0.0,
   "pp": 0,
   "pp_u": 0.0,
   "ppe": 0,
   "ppe_u": 0.0,
   "pac": 0,
   "pac_u": 0.0,
   "ptc": 0,
   "ptc_u": 0.0,
   "nc_exh": 0,
   "nc_course": 0,
   "nc_cdcp": 6,
   "nc_transition": 0,
   "nc_transition_coci": 0
  },
  "Cosumnes River": {
   "nc_exh": 0,
   "nc_course": 0,
   "nc_cdcp": 0,
   "nc_transition": 0,
   "nc_transition_coci": 0
  },
  "Folsom Lake": {
   "nc_exh": 0,
   "nc_course": 0,
   "nc_cdcp": 0,
   "nc_transition": 0,
   "nc_transition_coci": 0
  },
  "Imperial": {
   "nc_exh": 0,
   "nc_course": 0,
   "nc_cdcp": 28,
   "nc_transition": 0,
   "nc_transition_coci": 0
  },
  "Marin": {
   "nc_exh": 0,
   "nc_course": 0,
   "nc_cdcp": 12,
   "nc_transition": 0,
   "nc_transition_coci": 0
  },
  "Palomar": {
   "nc_exh": 0,
   "nc_course": 0,
   "nc_cdcp": 50,
   "nc_transition": 0,
   "nc_transition_coci": 0
  }
 },
 "unmatched": {},
 "feeders": {
  "Calbright": {
   "pe": 117
  },
  "NOCE": {
   "pe": null,
   "pe_suppressed": true
  },
  "SD Cont. Ed": {
   "pe": null,
   "pe_suppressed": true
  }
 },
 "cpl_types": {
  "Alameda": {
   "Military": {
    "pe": 29,
    "pa": 29,
    "p3": 0
   }
  },
  "Allan Hancock": {
   "Military": {
    "pe": 145,
    "pa": 145,
    "p3": 0
   }
  },
  "American River": {
   "Military": {
    "pe": 235,
    "pa": 235,
    "p3": 0
   }
  },
  "Antelope Valley": {
   "Military": {
    "pe": 284,
    "pa": 284,
    "p3": 0
   }
  },
  "Bakersfield": {
   "Industry Certification": {
    "pe": 39,
    "pa": 36,
    "p3": null,
    "p3_suppressed": true
   },
   "Industry Certification | Military": {
    "pe": 13,
    "pa": 13,
    "p3": null,
    "p3_suppressed": true
   },
   "Military": {
    "pe": 617,
    "pa": 611,
    "p3": 52
   }
  },
  "Barstow": {
   "Military": {
    "pe": 184,
    "pa": 184,
    "p3": 0
   }
  },
  "Berkeley City": {
   "Military": {
    "pe": 51,
    "pa": 51,
    "p3": 0
   }
  },
  "Butte": {
   "Military": {
    "pe": 152,
    "pa": 0,
    "p3": 0
   }
  },
  "Cabrillo": {
   "Credit By Exam": {
    "pe": 1810,
    "pa": 1810,
    "p3": 1797
   },
   "Credit By Exam | Industry Certification": {
    "pe": null,
    "pe_suppressed": true,
    "pa": null,
    "pa_suppressed": true,
    "p3": 0
   },
   "Credit By Exam | Industry Certification | Portfolio Review": {
    "pe": null,
    "pe_suppressed": true,
    "pa": null,
    "pa_suppressed": true,
    "p3": 0
   },
   "Credit By Exam | Military": {
    "pe": null,
    "pe_suppressed": true,
    "pa": null,
    "pa_suppressed": true,
    "p3": 0
   },
   "Credit By Exam | Standardized Assessment": {
    "pe": 16,
    "pa": 16,
    "p3": null,
    "p3_suppressed": true
   },
   "Industry Certification": {
    "pe": 16,
    "pa": 16,
    "p3": null,
    "p3_suppressed": true
   },
   "Industry Certification | Military": {
    "pe": null,
    "pe_suppressed": true,
    "pa": null,
    "pa_suppressed": true,
    "p3": 0
   },
   "Industry Certification | Portfolio Review": {
    "pe": null,
    "pe_suppressed": true,
    "pa": null,
    "pa_suppressed": true,
    "p3": null,
    "p3_suppressed": true
   },
   "Military": {
    "pe": 185,
    "pa": 180,
    "p3": null,
    "p3_suppressed": true
   },
   "Portfolio Review": {
    "pe": null,
    "pe_suppressed": true,
    "pa": null,
    "pa_suppressed": true,
    "p3": null,
    "p3_suppressed": true
   },
   "Standardized Assessment": {
    "pe": 156,
    "pa": 156,
    "p3": 0
   }
  },
  "Canada": {
   "Military": {
    "pe": 29,
    "pa": 29,
    "p3": 0
   }
  },
  "Canyons": {
   "Military": {
    "pe": 541,
    "pa": 541,
    "p3": 0
   }
  },
  "Cerritos": {
   "Military": {
    "pe": 175,
    "pa": 175,
    "p3": 0
   }
  },
  "Cerro Coso": {
   "Industry Certification": {
    "pe": null,
    "pe_suppressed": true,
    "pa": null,
    "pa_suppressed": true,
    "p3": null,
    "p3_suppressed": true
   },
   "Military": {
    "pe": null,
    "pa": null,
    "p3": null,
    "p3_suppressed": true,
    "pe_suppressed": true,
    "pa_suppressed": true
   }
  },
  "Chabot": {
   "Military": {
    "pe": 145,
    "pa": null,
    "pa_suppressed": true,
    "p3": 0
   }
  },
  "Chaffey": {
   "Credit By Exam": {
    "pe": 2487,
    "pa": 2487,
    "p3": 2487
   },
   "Credit By Exam | Industry Certification": {
    "pe": null,
    "pe_suppressed": true,
    "pa": null,
    "pa_suppressed": true,
    "p3": null,
    "p3_suppressed": true
   },
   "Credit By Exam | Industry Certification | Military": {
    "pe": null,
    "pe_suppressed": true,
    "pa": null,
    "pa_suppressed": true,
    "p3": null,
    "p3_suppressed": true
   },
   "Credit By Exam | Military": {
    "pe": null,
    "pe_suppressed": true,
    "pa": null,
    "pa_suppressed": true,
    "p3": null,
    "p3_suppressed": true
   },
   "Credit By Exam | Other": {
    "pe": null,
    "pe_suppressed": true,
    "pa": null,
    "pa_suppressed": true,
    "p3": null,
    "p3_suppressed": true
   },
   "Credit By Exam | Standardized Assessment": {
    "pe": 1135,
    "pa": 1135,
    "p3": 1135
   },
   "Industry Certification": {
    "pe": 30,
    "pa": 28,
    "p3": 25
   },
   "Industry Certification | Military": {
    "pe": null,
    "pe_suppressed": true,
    "pa": null,
    "pa_suppressed": true,
    "p3": null,
    "p3_suppressed": true
   },
   "Industry Certification | Portfolio Review": {
    "pe": null,
    "pe_suppressed": true,
    "pa": null,
    "pa_suppressed": true,
    "p3": 0
   },
   "Military": {
    "pe": 435,
    "pa": 433,
    "p3": 18
   },
   "Other": {
    "pe": null,
    "pe_suppressed": true,
    "pa": null,
    "pa_suppressed": true,
    "p3": null,
    "p3_suppressed": true
   },
   "Portfolio Review": {
    "pe": null,
    "pe_suppressed": true,
    "pa": null,
    "pa_suppressed": true,
    "p3": null,
    "p3_suppressed": true
   },
   "Standardized Assessment": {
    "pe": 13,
    "pa": 13,
    "p3": null,
    "p3_suppressed": true
   }
  },
  "Citrus": {
   "Military": {
    "pe": 214,
    "pa": 214,
    "p3": 0
   }
  },
  "Clovis": {
   "Military": {
    "pe": 198,
    "pa": 198,
    "p3": 0
   }
  },
  "Coastline": {
   "Military": {
    "pe": 1078,
    "pa": 602,
    "p3": 0
   }
  },
  "Columbia": {
   "Military": {
    "pe": 39,
    "pa": 38,
    "p3": 0
   }
  },
  "Compton": {
   "Military": {
    "pe": 35,
    "pa": 35,
    "p3": 0
   }
  },
  "Contra Costa": {
   "Military": {
    "pe": 31,
    "pa": 0,
    "p3": 0
   }
  },
  "Copper Mountain": {
   "Industry Certification": {
    "pe": null,
    "pe_suppressed": true,
    "pa": 0,
    "p3": 0
   },
   "Military": {
    "pe": null,
    "pa": 85,
    "p3": 0,
    "pe_suppressed": true
   }
  },
  "Crafton Hills": {
   "Industry Certification": {
    "pe": null,
    "pe_suppressed": true,
    "pa": null,
    "pa_suppressed": true,
    "p3": 0
   },
   "Military": {
    "pe": null,
    "pa": null,
    "p3": 0,
    "pe_suppressed": true,
    "pa_suppressed": true
   }
  },
  "Cuesta": {
   "Industry Certification": {
    "pe": null,
    "pe_suppressed": true,
    "pa": null,
    "pa_suppressed": true,
    "p3": null,
    "p3_suppressed": true
   },
   "Military": {
    "pe": 103,
    "pa": null,
    "pa_suppressed": true,
    "p3": 0
   },
   "Military | Other": {
    "pe": null,
    "pe_suppressed": true,
    "pa": 0,
    "p3": 0
   },
   "Other": {
    "pe": null,
    "pe_suppressed": true,
    "pa": null,
    "pa_suppressed": true,
    "p3": null,
    "p3_suppressed": true
   }
  },
  "Cuyamaca": {
   "Military": {
    "pe": 157,
    "pa": 0,
    "p3": 0
   }
  },
  "Cypress": {
   "Credit By Exam": {
    "pe": 115,
    "pa": 115,
    "p3": 13
   },
   "Credit By Exam | Portfolio Review": {
    "pe": null,
    "pe_suppressed": true,
    "pa": null,
    "pa_suppressed": true,
    "p3": 0
   },
   "Industry Certification": {
    "pe": null,
    "pe_suppressed": true,
    "pa": null,
    "pa_suppressed": true,
    "p3": null,
    "p3_suppressed": true
   },
   "Military": {
    "pe": 387,
    "pa": 387,
    "p3": null,
    "p3_suppressed": true
   },
   "Portfolio Review": {
    "pe": 133,
    "pa": 133,
    "p3": 0
   }
  },
  "De Anza": {
   "Industry Certification": {
    "pe": null,
    "pe_suppressed": true,
    "pa": null,
    "pa_suppressed": true,
    "p3": null,
    "p3_suppressed": true
   },
   "Military": {
    "pe": null,
    "pa": null,
    "p3": 0,
    "pe_suppressed": true,
    "pa_suppressed": true
   }
  },
  "Desert": {
   "Industry Certification": {
    "pe": 45,
    "pa": 45,
    "p3": 35
   },
   "Industry Certification | Military": {
    "pe": null,
    "pe_suppressed": true,
    "pa": null,
    "pa_suppressed": true,
    "p3": null,
    "p3_suppressed": true
   },
   "Industry Certification | Portfolio Review": {
    "pe": null,
    "pe_suppressed": true,
    "pa": null,
    "pa_suppressed": true,
    "p3": null,
    "p3_suppressed": true
   },
   "Military": {
    "pe": 429,
    "pa": 429,
    "p3": 0
   },
   "Portfolio Review": {
    "pe": null,
    "pe_suppressed": true,
    "pa": null,
    "pa_suppressed": true,
    "p3": null,
    "p3_suppressed": true
   }
  },
  "Diablo Valley": {
   "Military": {
    "pe": 185,
    "pa": 185,
    "p3": 0
   }
  },
  "East LA": {
   "Military": {
    "pe": 533,
    "pa": 532,
    "p3": 28
   }
  },
  "El Camino": {
   "Military": {
    "pe": 460,
    "pa": 460,
    "p3": null,
    "p3_suppressed": true
   }
  },
  "Evergreen Valley": {
   "Military": {
    "pe": 134,
    "pa": 105,
    "p3": 0
   }
  },
  "Feather River": {
   "Military": {
    "pe": 12,
    "pa": 0,
    "p3": 0
   }
  },
  "Foothill": {
   "Military": {
    "pe": 74,
    "pa": 74,
    "p3": 0
   }
  },
  "Fresno City": {
   "Military": {
    "pe": 793,
    "pa": 793,
    "p3": 0
   }
  },
  "Fullerton": {
   "Military": {
    "pe": 555,
    "pa": 236,
    "p3": null,
    "p3_suppressed": true
   }
  },
  "Gavilan": {
   "Military": {
    "pe": 204,
    "pa": 0,
    "p3": 0
   }
  },
  "Glendale": {
   "Military": {
    "pe": 232,
    "pa": 232,
    "p3": 0
   }
  },
  "Golden West": {
   "Military": {
    "pe": 179,
    "pa": 179,
    "p3": 179
   }
  },
  "Grossmont": {
   "Military": {
    "pe": 801,
    "pa": 0,
    "p3": 0
   }
  },
  "Hartnell": {
   "Military": {
    "pe": 110,
    "pa": 110,
    "p3": 0
   }
  },
  "Irvine": {
   "Credit By Exam": {
    "pe": null,
    "pe_suppressed": true,
    "pa": null,
    "pa_suppressed": true,
    "p3": null,
    "p3_suppressed": true
   },
   "Industry Certification": {
    "pe": null,
    "pe_suppressed": true,
    "pa": 0,
    "p3": 0
   },
   "Military": {
    "pe": 246,
    "pa": 246,
    "p3": 0
   },
   "Standardized Assessment": {
    "pe": 82,
    "pa": null,
    "p3": null,
    "pa_suppressed": true,
    "p3_suppressed": true
   }
  },
  "LA City": {
   "Industry Certification | Military": {
    "pe": null,
    "pe_suppressed": true,
    "pa": 0,
    "p3": 0
   },
   "Military": {
    "pe": null,
    "pa": 0,
    "p3": 0,
    "pe_suppressed": true
   }
  },
  "LA Harbor": {
   "Military": {
    "pe": 205,
    "pa": 205,
    "p3": 0
   }
  },
  "LA Mission": {
   "Industry Certification": {
    "pe": 27,
    "pa": 27,
    "p3": 0
   },
   "Military": {
    "pe": 152,
    "pa": 152,
    "p3": 0
   }
  },
  "LA Pierce": {
   "Credit By Exam": {
    "pe": 248,
    "pa": 248,
    "p3": 248
   },
   "Credit By Exam | Standardized Assessment": {
    "pe": null,
    "pe_suppressed": true,
    "pa": null,
    "pa_suppressed": true,
    "p3": null,
    "p3_suppressed": true
   },
   "Industry Certification": {
    "pe": null,
    "pa": null,
    "p3": null,
    "pe_suppressed": true,
    "pa_suppressed": true,
    "p3_suppressed": true
   },
   "Military": {
    "pe": 218,
    "pa": 178,
    "p3": 48
   },
   "Standardized Assessment": {
    "pe": 2238,
    "pa": 2235,
    "p3": 2235
   }
  },
  "LA Swest": {
   "Military": {
    "pe": null,
    "pe_suppressed": true,
    "pa": null,
    "pa_suppressed": true,
    "p3": 0
   }
  },
  "LA Trade": {
   "Military": {
    "pe": 467,
    "pa": 467,
    "p3": 0
   }
  },
  "LA Valley": {
   "Industry Certification": {
    "pe": null,
    "pe_suppressed": true,
    "pa": 0,
    "p3": 0
   },
   "Military": {
    "pe": null,
    "pa": 363,
    "p3": 189,
    "pe_suppressed": true
   }
  },
  "Lake Tahoe": {
   "Military": {
    "pe": 13,
    "pa": 0,
    "p3": 0
   }
  },
  "Laney": {
   "Military": {
    "pe": 83,
    "pa": 83,
    "p3": 0
   }
  },
  "Las Positas": {
   "Military": {
    "pe": 171,
    "pa": 171,
    "p3": 0
   }
  },
  "Lassen": {
   "Military": {
    "pe": 140,
    "pa": 140,
    "p3": 0
   }
  },
  "Long Beach": {
   "Military": {
    "pe": 878,
    "pa": 878,
    "p3": 0
   }
  },
  "Los Medanos": {
   "Industry Certification": {
    "pe": null,
    "pe_suppressed": true,
    "pa": null,
    "pa_suppressed": true,
    "p3": null,
    "p3_suppressed": true
   },
   "Military": {
    "pe": null,
    "pa": null,
    "p3": 0,
    "pe_suppressed": true,
    "pa_suppressed": true
   }
  },
  "Madera": {
   "Military": {
    "pe": 51,
    "pa": 51,
    "p3": null,
    "p3_suppressed": true
   }
  },
  "Mendocino": {
   "Military": {
    "pe": null,
    "pe_suppressed": true,
    "pa": null,
    "pa_suppressed": true,
    "p3": 0
   }
  },
  "Merced": {
   "Credit By Exam": {
    "pe": 54,
    "pa": 32,
    "p3": 32
   },
   "Credit By Exam | Industry Certification": {
    "pe": null,
    "pe_suppressed": true,
    "pa": 0,
    "p3": 0
   },
   "Credit By Exam | Standardized Assessment": {
    "pe": null,
    "pe_suppressed": true,
    "pa": null,
    "pa_suppressed": true,
    "p3": null,
    "p3_suppressed": true
   },
   "Industry Certification": {
    "pe": null,
    "pe_suppressed": true,
    "pa": null,
    "pa_suppressed": true,
    "p3": null,
    "p3_suppressed": true
   },
   "Industry Certification | Standardized Assessment": {
    "pe": null,
    "pe_suppressed": true,
    "pa": 0,
    "p3": 0
   },
   "Military": {
    "pe": 273,
    "pa": 273,
    "p3": 242
   },
   "Military | Standardized Assessment": {
    "pe": null,
    "pe_suppressed": true,
    "pa": null,
    "pa_suppressed": true,
    "p3": null,
    "p3_suppressed": true
   },
   "Portfolio Review": {
    "pe": 17,
    "pa": 17,
    "p3": 17
   },
   "Portfolio Review | Standardized Assessment": {
    "pe": null,
    "pe_suppressed": true,
    "pa": null,
    "pa_suppressed": true,
    "p3": null,
    "p3_suppressed": true
   },
   "Standardized Assessment": {
    "pe": 2985,
    "pa": 1631,
    "p3": 1631
   }
  },
  "Merritt": {
   "Industry Certification": {
    "pe": null,
    "pe_suppressed": true,
    "pa": null,
    "pa_suppressed": true,
    "p3": null,
    "p3_suppressed": true
   },
   "Military": {
    "pe": null,
    "pa": null,
    "p3": 0,
    "pe_suppressed": true,
    "pa_suppressed": true
   }
  },
  "MiraCosta": {
   "Industry Certification": {
    "pe": null,
    "pe_suppressed": true,
    "pa": 0,
    "p3": 0
   }
  },
  "Mission": {
   "Military": {
    "pe": 176,
    "pa": 175,
    "p3": null,
    "p3_suppressed": true
   }
  },
  "Modesto": {
   "Credit By Exam": {
    "pe": 88,
    "pa": 83,
    "p3": 78
   },
   "Credit By Exam | Industry Certification": {
    "pe": null,
    "pe_suppressed": true,
    "pa": null,
    "pa_suppressed": true,
    "p3": null,
    "p3_suppressed": true
   },
   "Credit By Exam | Industry Certification | Military | Portfolio Review": {
    "pe": null,
    "pe_suppressed": true,
    "pa": null,
    "pa_suppressed": true,
    "p3": 0
   },
   "Credit By Exam | Industry Certification | Other": {
    "pe": null,
    "pe_suppressed": true,
    "pa": null,
    "pa_suppressed": true,
    "p3": null,
    "p3_suppressed": true
   },
   "Credit By Exam | Industry Certification | Portfolio Review": {
    "pe": null,
    "pe_suppressed": true,
    "pa": null,
    "pa_suppressed": true,
    "p3": null,
    "p3_suppressed": true
   },
   "Credit By Exam | Industry Certification | Standardized Assessment": {
    "pe": null,
    "pe_suppressed": true,
    "pa": null,
    "pa_suppressed": true,
    "p3": null,
    "p3_suppressed": true
   },
   "Credit By Exam | Military": {
    "pe": null,
    "pe_suppressed": true,
    "pa": null,
    "pa_suppressed": true,
    "p3": null,
    "p3_suppressed": true
   },
   "Credit By Exam | Other": {
    "pe": null,
    "pe_suppressed": true,
    "pa": null,
    "pa_suppressed": true,
    "p3": null,
    "p3_suppressed": true
   },
   "Credit By Exam | Portfolio Review": {
    "pe": null,
    "pe_suppressed": true,
    "pa": null,
    "pa_suppressed": true,
    "p3": null,
    "p3_suppressed": true
   },
   "Credit By Exam | Portfolio Review | Standardized Assessment": {
    "pe": null,
    "pe_suppressed": true,
    "pa": null,
    "pa_suppressed": true,
    "p3": null,
    "p3_suppressed": true
   },
   "Credit By Exam | Standardized Assessment": {
    "pe": 21,
    "pa": 20,
    "p3": 19
   },
   "Industry Certification": {
    "pe": 52,
    "pa": 50,
    "p3": 44
   },
   "Industry Certification | Military": {
    "pe": null,
    "pe_suppressed": true,
    "pa": null,
    "pa_suppressed": true,
    "p3": null,
    "p3_suppressed": true
   },
   "Industry Certification | Portfolio Review": {
    "pe": 10,
    "pa": 10,
    "p3": 10
   },
   "Industry Certification | Standardized Assessment": {
    "pe": null,
    "pe_suppressed": true,
    "pa": null,
    "pa_suppressed": true,
    "p3": null,
    "p3_suppressed": true
   },
   "Military": {
    "pe": 166,
    "pa": 166,
    "p3": null,
    "p3_suppressed": true
   },
   "Portfolio Review": {
    "pe": 22,
    "pa": 19,
    "p3": 18
   },
   "Standardized Assessment": {
    "pe": 36,
    "pa": 36,
    "p3": 35
   }
  },
  "Monterey": {
   "Military": {
    "pe": 224,
    "pa": null,
    "pa_suppressed": true,
    "p3": 0
   }
  },
  "Moorpark": {
   "Credit By Exam": {
    "pe": null,
    "pe_suppressed": true,
    "pa": null,
    "pa_suppressed": true,
    "p3": 0
   },
   "Industry Certification": {
    "pe": null,
    "pe_suppressed": true,
    "pa": null,
    "pa_suppressed": true,
    "p3": null,
    "p3_suppressed": true
   },
   "Military": {
    "pe": 234,
    "pa": null,
    "pa_suppressed": true,
    "p3": 0
   }
  },
  "Moreno Valley": {
   "Credit By Exam": {
    "pe": 864,
    "pa": 739,
    "p3": 738
   },
   "Credit By Exam | Industry Certification": {
    "pe": null,
    "pe_suppressed": true,
    "pa": null,
    "pa_suppressed": true,
    "p3": null,
    "p3_suppressed": true
   },
   "Credit By Exam | Industry Certification | Portfolio Review": {
    "pe": null,
    "pe_suppressed": true,
    "pa": null,
    "pa_suppressed": true,
    "p3": null,
    "p3_suppressed": true
   },
   "Credit By Exam | Portfolio Review": {
    "pe": null,
    "pe_suppressed": true,
    "pa": null,
    "pa_suppressed": true,
    "p3": null,
    "p3_suppressed": true
   },
   "Credit By Exam | Standardized Assessment": {
    "pe": null,
    "pe_suppressed": true,
    "pa": null,
    "pa_suppressed": true,
    "p3": null,
    "p3_suppressed": true
   },
   "Industry Certification": {
    "pe": 170,
    "pa": 169,
    "p3": 140
   },
   "Industry Certification | Military": {
    "pe": 20,
    "pa": 20,
    "p3": 19
   },
   "Industry Certification | Military | Portfolio Review": {
    "pe": null,
    "pe_suppressed": true,
    "pa": null,
    "pa_suppressed": true,
    "p3": null,
    "p3_suppressed": true
   },
   "Industry Certification | Other": {
    "pe": null,
    "pe_suppressed": true,
    "pa": null,
    "pa_suppressed": true,
    "p3": null,
    "p3_suppressed": true
   },
   "Industry Certification | Other | Portfolio Review": {
    "pe": null,
    "pe_suppressed": true,
    "pa": null,
    "pa_suppressed": true,
    "p3": null,
    "p3_suppressed": true
   },
   "Industry Certification | Portfolio Review": {
    "pe": null,
    "pe_suppressed": true,
    "pa": null,
    "pa_suppressed": true,
    "p3": null,
    "p3_suppressed": true
   },
   "Industry Certification | Standardized Assessment": {
    "pe": null,
    "pe_suppressed": true,
    "pa": null,
    "pa_suppressed": true,
    "p3": null,
    "p3_suppressed": true
   },
   "Military": {
    "pe": 1075,
    "pa": 1075,
    "p3": 1019
   },
   "Standardized Assessment": {
    "pe": 266,
    "pa": 266,
    "p3": 266
   }
  },
  "Mt San Antonio": {
   "Industry Certification": {
    "pe": null,
    "pe_suppressed": true,
    "pa": 0,
    "p3": 0
   },
   "Military": {
    "pe": null,
    "pa": 731,
    "p3": 0,
    "pe_suppressed": true
   }
  },
  "Mt. San Jacinto": {
   "Industry Certification": {
    "pe": null,
    "pe_suppressed": true,
    "pa": 0,
    "p3": 0
   },
   "Industry Certification | Military": {
    "pe": null,
    "pe_suppressed": true,
    "pa": null,
    "pa_suppressed": true,
    "p3": 0
   },
   "Military": {
    "pe": 529,
    "pa": null,
    "p3": 0,
    "pa_suppressed": true
   }
  },
  "Napa": {
   "Credit By Exam": {
    "pe": 151,
    "pa": 151,
    "p3": 150
   },
   "Credit By Exam | Standardized Assessment": {
    "pe": 21,
    "pa": 21,
    "p3": 21
   },
   "Military": {
    "pe": 52,
    "pa": 19,
    "p3": null,
    "p3_suppressed": true
   },
   "Other": {
    "pe": null,
    "pe_suppressed": true,
    "pa": null,
    "pa_suppressed": true,
    "p3": 0
   },
   "Portfolio Review": {
    "pe": null,
    "pe_suppressed": true,
    "pa": null,
    "pa_suppressed": true,
    "p3": null,
    "p3_suppressed": true
   },
   "Standardized Assessment": {
    "pe": 72,
    "pa": 72,
    "p3": 72
   }
  },
  "Norco College": {
   "Credit By Exam": {
    "pe": 133,
    "pa": 133,
    "p3": 113
   },
   "Industry Certification": {
    "pe": 93,
    "pa": 92,
    "p3": 0
   },
   "Industry Certification | Military": {
    "pe": null,
    "pe_suppressed": true,
    "pa": null,
    "pa_suppressed": true,
    "p3": null,
    "p3_suppressed": true
   },
   "Industry Certification | Portfolio Review": {
    "pe": null,
    "pe_suppressed": true,
    "pa": null,
    "pa_suppressed": true,
    "p3": null,
    "p3_suppressed": true
   },
   "Military": {
    "pe": 573,
    "pa": 573,
    "p3": 248
   },
   "Portfolio Review": {
    "pe": 89,
    "pa": 89,
    "p3": 72
   }
  },
  "Ohlone": {
   "Military": {
    "pe": 140,
    "pa": 0,
    "p3": 0
   }
  },
  "Orange Coast": {
   "Military": {
    "pe": 13,
    "pa": 0,
    "p3": 0
   }
  },
  "Oxnard": {
   "Military": {
    "pe": 168,
    "pa": 168,
    "p3": 0
   }
  },
  "Palo Verde": {
   "Industry Certification": {
    "pe": 23,
    "pa": 23,
    "p3": 23
   },
   "Military": {
    "pe": 12,
    "pa": 12,
    "p3": 0
   }
  },
  "Pasadena": {
   "Military": {
    "pe": 373,
    "pa": 373,
    "p3": 0
   }
  },
  "Porterville": {
   "Military": {
    "pe": 86,
    "pa": 86,
    "p3": null,
    "p3_suppressed": true
   }
  },
  "Redwoods": {
   "Military": {
    "pe": 89,
    "pa": 89,
    "p3": 0
   }
  },
  "Reedley College": {
   "Industry Certification": {
    "pe": null,
    "pe_suppressed": true,
    "pa": null,
    "pa_suppressed": true,
    "p3": 0
   },
   "Industry Certification | Portfolio Review": {
    "pe": null,
    "pe_suppressed": true,
    "pa": null,
    "pa_suppressed": true,
    "p3": 0
   },
   "Military": {
    "pe": 134,
    "pa": 115,
    "p3": 0
   },
   "Portfolio Review": {
    "pe": null,
    "pe_suppressed": true,
    "pa": null,
    "pa_suppressed": true,
    "p3": 0
   }
  },
  "Rio Hondo": {
   "Military": {
    "pe": 131,
    "pa": 131,
    "p3": 0
   }
  },
  "Riverside": {
   "Industry Certification": {
    "pe": null,
    "pa": null,
    "p3": null,
    "pe_suppressed": true,
    "pa_suppressed": true,
    "p3_suppressed": true
   },
   "Industry Certification | Military": {
    "pe": null,
    "pe_suppressed": true,
    "pa": null,
    "pa_suppressed": true,
    "p3": null,
    "p3_suppressed": true
   },
   "Military": {
    "pe": 1141,
    "pa": 1109,
    "p3": 972
   }
  },
  "Sacramento City": {
   "Military": {
    "pe": 86,
    "pa": 0,
    "p3": 0
   }
  },
  "Saddleback": {
   "Military": {
    "pe": 599,
    "pa": 599,
    "p3": 0
   }
  },
  "San Bernardino": {
   "Credit By Exam": {
    "pe": 66,
    "pa": 66,
    "p3": 62
   },
   "Credit By Exam | Military": {
    "pe": null,
    "pe_suppressed": true,
    "pa": null,
    "pa_suppressed": true,
    "p3": null,
    "p3_suppressed": true
   },
   "Industry Certification": {
    "pe": 31,
    "pa": 28,
    "p3": 12
   },
   "Industry Certification | Military": {
    "pe": null,
    "pe_suppressed": true,
    "pa": null,
    "pa_suppressed": true,
    "p3": 0
   },
   "Industry Certification | Portfolio Review": {
    "pe": null,
    "pe_suppressed": true,
    "pa": null,
    "pa_suppressed": true,
    "p3": null,
    "p3_suppressed": true
   },
   "Military": {
    "pe": 208,
    "pa": 206,
    "p3": null,
    "p3_suppressed": true
   },
   "Military | Portfolio Review": {
    "pe": null,
    "pe_suppressed": true,
    "pa": null,
    "pa_suppressed": true,
    "p3": 0
   },
   "Portfolio Review": {
    "pe": null,
    "pe_suppressed": true,
    "pa": null,
    "pa_suppressed": true,
    "p3": null,
    "p3_suppressed": true
   }
  },
  "San Diego City": {
   "Credit By Exam": {
    "pe": 2829,
    "pa": 2829,
    "p3": 2822
   },
   "Credit By Exam | Military": {
    "pe": 10,
    "pa": 10,
    "p3": null,
    "p3_suppressed": true
   },
   "Industry Certification": {
    "pe": null,
    "pe_suppressed": true,
    "pa": null,
    "pa_suppressed": true,
    "p3": null,
    "p3_suppressed": true
   },
   "Industry Certification | Military": {
    "pe": null,
    "pe_suppressed": true,
    "pa": null,
    "pa_suppressed": true,
    "p3": null,
    "p3_suppressed": true
   },
   "Military": {
    "pe": 1586,
    "pa": 1586,
    "p3": 0
   },
   "Standardized Assessment": {
    "pe": null,
    "pe_suppressed": true,
    "pa": 0,
    "p3": 0
   }
  },
  "San Diego Mesa": {
   "Credit By Exam": {
    "pe": 3094,
    "pa": 3094,
    "p3": 3088
   },
   "Credit By Exam | Military": {
    "pe": null,
    "pe_suppressed": true,
    "pa": null,
    "pa_suppressed": true,
    "p3": null,
    "p3_suppressed": true
   },
   "Military": {
    "pe": null,
    "pa": null,
    "p3": null,
    "p3_suppressed": true,
    "pe_suppressed": true,
    "pa_suppressed": true
   }
  },
  "San Diego Miramar": {
   "Credit By Exam": {
    "pe": 1473,
    "pa": 1473,
    "p3": 1465
   },
   "Credit By Exam | Industry Certification": {
    "pe": null,
    "pe_suppressed": true,
    "pa": null,
    "pa_suppressed": true,
    "p3": null,
    "p3_suppressed": true
   },
   "Credit By Exam | Military": {
    "pe": null,
    "pe_suppressed": true,
    "pa": null,
    "pa_suppressed": true,
    "p3": null,
    "p3_suppressed": true
   },
   "Industry Certification": {
    "pe": 35,
    "pa": 35,
    "p3": 29
   },
   "Military": {
    "pe": 1731,
    "pa": 1731,
    "p3": 0
   }
  },
  "San Francisco": {
   "Credit By Exam": {
    "pe": null,
    "pe_suppressed": true,
    "pa": null,
    "pa_suppressed": true,
    "p3": null,
    "p3_suppressed": true
   },
   "Industry Certification": {
    "pe": 18,
    "pa": 17,
    "p3": 12
   },
   "Industry Certification | Military": {
    "pe": null,
    "pe_suppressed": true,
    "pa": null,
    "pa_suppressed": true,
    "p3": null,
    "p3_suppressed": true
   },
   "Industry Certification | Military | Standardized Assessment": {
    "pe": null,
    "pe_suppressed": true,
    "pa": null,
    "pa_suppressed": true,
    "p3": null,
    "p3_suppressed": true
   },
   "Military": {
    "pe": 1913,
    "pa": 1912,
    "p3": 15
   },
   "Military | Standardized Assessment": {
    "pe": null,
    "pe_suppressed": true,
    "pa": null,
    "pa_suppressed": true,
    "p3": 0
   },
   "Portfolio Review": {
    "pe": null,
    "pe_suppressed": true,
    "pa": null,
    "pa_suppressed": true,
    "p3": 0
   },
   "Standardized Assessment": {
    "pe": null,
    "pe_suppressed": true,
    "pa": null,
    "pa_suppressed": true,
    "p3": null,
    "p3_suppressed": true
   }
  },
  "San Joaquin Delta": {
   "Military": {
    "pe": 484,
    "pa": 484,
    "p3": 0
   }
  },
  "San Jose City": {
   "Credit By Exam": {
    "pe": 42,
    "pa": 42,
    "p3": 42
   },
   "Credit By Exam | Industry Certification": {
    "pe": null,
    "pe_suppressed": true,
    "pa": null,
    "pa_suppressed": true,
    "p3": null,
    "p3_suppressed": true
   },
   "Credit By Exam | Military": {
    "pe": null,
    "pe_suppressed": true,
    "pa": null,
    "pa_suppressed": true,
    "p3": null,
    "p3_suppressed": true
   },
   "Industry Certification": {
    "pe": 74,
    "pa": 74,
    "p3": 74
   },
   "Military": {
    "pe": 116,
    "pa": 116,
    "p3": 0
   },
   "Portfolio Review": {
    "pe": null,
    "pe_suppressed": true,
    "pa": null,
    "pa_suppressed": true,
    "p3": null,
    "p3_suppressed": true
   },
   "Standardized Assessment": {
    "pe": 20,
    "pa": 20,
    "p3": 20
   }
  },
  "San Mateo": {
   "Military": {
    "pe": 180,
    "pa": 180,
    "p3": 0
   }
  },
  "Santa Ana": {
   "Credit By Exam": {
    "pe": 147,
    "pa": 147,
    "p3": 48
   },
   "Credit By Exam | Industry Certification": {
    "pe": null,
    "pe_suppressed": true,
    "pa": null,
    "pa_suppressed": true,
    "p3": null,
    "p3_suppressed": true
   },
   "Credit By Exam | Military": {
    "pe": null,
    "pe_suppressed": true,
    "pa": null,
    "pa_suppressed": true,
    "p3": 0
   },
   "Industry Certification": {
    "pe": 17,
    "pa": 15,
    "p3": 12
   },
   "Industry Certification | Military": {
    "pe": null,
    "pe_suppressed": true,
    "pa": null,
    "pa_suppressed": true,
    "p3": 0
   },
   "Industry Certification | Other": {
    "pe": null,
    "pe_suppressed": true,
    "pa": null,
    "pa_suppressed": true,
    "p3": null,
    "p3_suppressed": true
   },
   "Industry Certification | Portfolio Review": {
    "pe": null,
    "pe_suppressed": true,
    "pa": 0,
    "p3": 0
   },
   "Military": {
    "pe": 396,
    "pa": 396,
    "p3": 0
   },
   "Portfolio Review": {
    "pe": null,
    "pe_suppressed": true,
    "pa": null,
    "pa_suppressed": true,
    "p3": null,
    "p3_suppressed": true
   }
  },
  "Santa Barbara": {
   "Military": {
    "pe": 86,
    "pa": 0,
    "p3": 0
   }
  },
  "Santa Monica": {
   "Credit By Exam": {
    "pe": null,
    "pe_suppressed": true,
    "pa": null,
    "pa_suppressed": true,
    "p3": 0
   },
   "Industry Certification": {
    "pe": null,
    "pe_suppressed": true,
    "pa": null,
    "pa_suppressed": true,
    "p3": null,
    "p3_suppressed": true
   },
   "Military": {
    "pe": 506,
    "pa": 506,
    "p3": 0
   }
  },
  "Santa Rosa": {
   "Military": {
    "pe": 452,
    "pa": 452,
    "p3": 0
   }
  },
  "Santiago Canyon": {
   "Industry Certification": {
    "pe": 286,
    "pa": 284,
    "p3": null,
    "p3_suppressed": true
   },
   "Industry Certification | Portfolio Review": {
    "pe": null,
    "pe_suppressed": true,
    "pa": null,
    "pa_suppressed": true,
    "p3": null,
    "p3_suppressed": true
   },
   "Military": {
    "pe": 367,
    "pa": 367,
    "p3": 0
   },
   "Military | Portfolio Review": {
    "pe": null,
    "pe_suppressed": true,
    "pa": null,
    "pa_suppressed": true,
    "p3": 0
   },
   "Portfolio Review": {
    "pe": 306,
    "pa": 305,
    "p3": 0
   }
  },
  "Sequoias": {
   "Military": {
    "pe": 174,
    "pa": 174,
    "p3": 0
   }
  },
  "Shasta": {
   "Military": {
    "pe": 195,
    "pa": 195,
    "p3": 0
   }
  },
  "Sierra": {
   "Military": {
    "pe": 329,
    "pa": 329,
    "p3": 0
   }
  },
  "Siskiyous": {
   "Military": {
    "pe": 30,
    "pa": 0,
    "p3": 0
   }
  },
  "Skyline": {
   "Military": {
    "pe": 105,
    "pa": 105,
    "p3": 0
   }
  },
  "Solano": {
   "Military": {
    "pe": 268,
    "pa": 268,
    "p3": 91
   }
  },
  "Southwestern": {
   "Military": {
    "pe": 664,
    "pa": 664,
    "p3": 0
   }
  },
  "Taft": {
   "Military": {
    "pe": 12,
    "pa": 0,
    "p3": 0
   }
  },
  "Ventura": {
   "Military": {
    "pe": 207,
    "pa": 207,
    "p3": 0
   }
  },
  "Victor Valley": {
   "Military": {
    "pe": 335,
    "pa": 335,
    "p3": 0
   }
  },
  "West Hills Coalinga": {
   "Military": {
    "pe": 30,
    "pa": 30,
    "p3": 0
   },
   "Standardized Assessment": {
    "pe": 49,
    "pa": 49,
    "p3": 46
   }
  },
  "West Hills Lemoore": {
   "Credit By Exam": {
    "pe": 263,
    "pa": 262,
    "p3": null,
    "p3_suppressed": true
   },
   "Credit By Exam | Industry Certification": {
    "pe": 14,
    "pa": 14,
    "p3": 0
   },
   "Military": {
    "pe": 45,
    "pa": 44,
    "p3": null,
    "p3_suppressed": true
   }
  },
  "West LA": {
   "Credit By Exam": {
    "pe": 14,
    "pa": 14,
    "p3": 10
   },
   "Credit By Exam | Industry Certification": {
    "pe": 20,
    "pa": 20,
    "p3": 17
   },
   "Credit By Exam | Standardized Assessment": {
    "pe": null,
    "pe_suppressed": true,
    "pa": null,
    "pa_suppressed": true,
    "p3": null,
    "p3_suppressed": true
   },
   "Industry Certification": {
    "pe": 595,
    "pa": 595,
    "p3": 575
   },
   "Industry Certification | Military": {
    "pe": null,
    "pe_suppressed": true,
    "pa": null,
    "pa_suppressed": true,
    "p3": null,
    "p3_suppressed": true
   },
   "Military": {
    "pe": 152,
    "pa": 152,
    "p3": null,
    "p3_suppressed": true
   }
  },
  "West Valley": {
   "Military": {
    "pe": 73,
    "pa": 73,
    "p3": 0
   }
  },
  "Woodland": {
   "Industry Certification": {
    "pe": null,
    "pe_suppressed": true,
    "pa": null,
    "pa_suppressed": true,
    "p3": 0
   },
   "Military": {
    "pe": null,
    "pa": null,
    "p3": 0,
    "pe_suppressed": true,
    "pa_suppressed": true
   }
  },
  "Yuba": {
   "Military": {
    "pe": 75,
    "pa": null,
    "pa_suppressed": true,
    "p3": 0
   }
  }
 },
 "cpl_types_statewide": {
  "Credit By Exam": {
   "pe": 13882,
   "pa": 13729,
   "p3": 13242
  },
  "Credit By Exam | Industry Certification": {
   "pe": 56,
   "pa": 54,
   "p3": 35
  },
  "Credit By Exam | Industry Certification | Military": {
   "pe": null,
   "pe_suppressed": true,
   "pa": null,
   "pa_suppressed": true,
   "p3": null,
   "p3_suppressed": true
  },
  "Credit By Exam | Industry Certification | Military | Portfolio Review": {
   "pe": null,
   "pe_suppressed": true,
   "pa": null,
   "pa_suppressed": true,
   "p3": 0
  },
  "Credit By Exam | Industry Certification | Other": {
   "pe": null,
   "pe_suppressed": true,
   "pa": null,
   "pa_suppressed": true,
   "p3": null,
   "p3_suppressed": true
  },
  "Credit By Exam | Industry Certification | Portfolio Review": {
   "pe": null,
   "pe_suppressed": true,
   "pa": null,
   "pa_suppressed": true,
   "p3": null,
   "p3_suppressed": true
  },
  "Credit By Exam | Industry Certification | Standardized Assessment": {
   "pe": null,
   "pe_suppressed": true,
   "pa": null,
   "pa_suppressed": true,
   "p3": null,
   "p3_suppressed": true
  },
  "Credit By Exam | Military": {
   "pe": 34,
   "pa": 34,
   "p3": 27
  },
  "Credit By Exam | Other": {
   "pe": null,
   "pe_suppressed": true,
   "pa": null,
   "pa_suppressed": true,
   "p3": null,
   "p3_suppressed": true
  },
  "Credit By Exam | Portfolio Review": {
   "pe": null,
   "pe_suppressed": true,
   "pa": null,
   "pa_suppressed": true,
   "p3": null,
   "p3_suppressed": true
  },
  "Credit By Exam | Portfolio Review | Standardized Assessment": {
   "pe": null,
   "pe_suppressed": true,
   "pa": null,
   "pa_suppressed": true,
   "p3": null,
   "p3_suppressed": true
  },
  "Credit By Exam | Standardized Assessment": {
   "pe": 1205,
   "pa": 1204,
   "p3": 1191
  },
  "Industry Certification": {
   "pe": 1636,
   "pa": 1610,
   "p3": 1357
  },
  "Industry Certification | Military": {
   "pe": 71,
   "pa": 70,
   "p3": 39
  },
  "Industry Certification | Military | Portfolio Review": {
   "pe": null,
   "pe_suppressed": true,
   "pa": null,
   "pa_suppressed": true,
   "p3": null,
   "p3_suppressed": true
  },
  "Industry Certification | Military | Standardized Assessment": {
   "pe": null,
   "pe_suppressed": true,
   "pa": null,
   "pa_suppressed": true,
   "p3": null,
   "p3_suppressed": true
  },
  "Industry Certification | Other": {
   "pe": null,
   "pe_suppressed": true,
   "pa": null,
   "pa_suppressed": true,
   "p3": null,
   "p3_suppressed": true
  },
  "Industry Certification | Other | Portfolio Review": {
   "pe": null,
   "pe_suppressed": true,
   "pa": null,
   "pa_suppressed": true,
   "p3": null,
   "p3_suppressed": true
  },
  "Industry Certification | Portfolio Review": {
   "pe": 33,
   "pa": 31,
   "p3": 21
  },
  "Industry Certification | Standardized Assessment": {
   "pe": null,
   "pe_suppressed": true,
   "pa": null,
   "pa_suppressed": true,
   "p3": null,
   "p3_suppressed": true
  },
  "Military": {
   "pe": 34608,
   "pa": 30651,
   "p3": 3129
  },
  "Military | Other": {
   "pe": null,
   "pe_suppressed": true,
   "pa": 0,
   "p3": 0
  },
  "Military | Portfolio Review": {
   "pe": null,
   "pe_suppressed": true,
   "pa": null,
   "pa_suppressed": true,
   "p3": 0
  },
  "Military | Standardized Assessment": {
   "pe": null,
   "pe_suppressed": true,
   "pa": null,
   "pa_suppressed": true,
   "p3": null,
   "p3_suppressed": true
  },
  "Other": {
   "pe": null,
   "pe_suppressed": true,
   "pa": null,
   "pa_suppressed": true,
   "p3": null,
   "p3_suppressed": true
  },
  "Portfolio Review": {
   "pe": 587,
   "pa": 581,
   "p3": 123
  },
  "Portfolio Review | Standardized Assessment": {
   "pe": null,
   "pe_suppressed": true,
   "pa": null,
   "pa_suppressed": true,
   "p3": null,
   "p3_suppressed": true
  },
  "Standardized Assessment": {
   "pe": 5923,
   "pa": 4565,
   "p3": 4392
  }
 },
 "cpl_types_note": "Distinct-student counts per college per `CPL Type Description`, for the funnel rungs pe/pa/p3. COUNTS ONLY — no unit sums, because each source row carries the student's TOTAL credits rather than that type's portion, so a per-type unit sum would attribute the whole total to every type a student carries. A student holding two types counts once under each, so the types do NOT sum to the college's undifferentiated count. Batch Cx/AP/IB uploads arrive already-transcribed by construction (students already in the college SIS, surfaced in MAP), so read p3 by type before treating a transcribed figure as lifecycle work.",
 "unit_crosscheck": {
  "source": "View_CreditDistributionByCollege_APIDataset",
  "note": "MAP's own per-college totals, which include Test/Potential rows we exclude — so a small positive gap is expected. A ratio near 2.0 would mean our per-student rows are partitions, not repeats, and the first-seen reducer is dropping units.",
  "ours": {
   "pe_u": 1796871.2,
   "pa_u": 315420.4,
   "p3_u": 153844.15
  },
  "map": {
   "pe_u": 1804497.2,
   "pa_u": 316239.4,
   "p3_u": 153922.65
  },
  "ratio": {
   "pe_u": 1.0042,
   "pa_u": 1.0026,
   "p3_u": 1.0005
  }
 },
 "vet_star": {
  "Santiago Canyon": true,
  "Chaffey": true,
  "LA Pierce": true,
  "Moreno Valley": true,
  "San Diego Mesa": true,
  "San Francisco": true,
  "San Diego City": true,
  "Merced": true,
  "San Diego Miramar": true,
  "Bakersfield": true,
  "Norco College": true,
  "Cabrillo": true,
  "West LA": true,
  "Riverside": true,
  "Long Beach": true,
  "De Anza": true,
  "El Camino": true,
  "Santa Monica": true,
  "Coastline": true,
  "Saddleback": true,
  "Southwestern": true,
  "Fresno City": true,
  "Mt San Antonio": true,
  "San Bernardino": false,
  "Desert": true,
  "Modesto": true,
  "Barstow": true,
  "Santa Ana": true,
  "Mt. San Jacinto": true,
  "Cypress": true,
  "Solano": true,
  "LA Valley": true,
  "Santa Rosa": true,
  "Irvine": true,
  "Glendale": true,
  "Sierra": true,
  "Canyons": true,
  "East LA": true,
  "Mission": true,
  "San Joaquin Delta": true,
  "LA Trade": true,
  "Crafton Hills": false,
  "Clovis": true,
  "Shasta": true,
  "Antelope Valley": true,
  "San Jose City": true,
  "Cerro Coso": true,
  "Fullerton": true,
  "Ventura": true,
  "Las Positas": true,
  "Victor Valley": true,
  "Golden West": true,
  "LA Mission": true,
  "Napa": true,
  "Sequoias": false,
  "Citrus": true,
  "West Hills Lemoore": false,
  "Rio Hondo": false,
  "Laney": true,
  "Pasadena": true,
  "American River": true,
  "Oxnard": true,
  "Merritt": true,
  "Cerritos": true,
  "LA Harbor": true,
  "Allan Hancock": false,
  "Diablo Valley": true,
  "San Mateo": true,
  "Reedley College": true,
  "West Valley": true,
  "Porterville": true,
  "Lassen": true,
  "Palo Verde": true,
  "Evergreen Valley": true,
  "West Hills Coalinga": true,
  "Hartnell": true,
  "Skyline": true,
  "Copper Mountain": true,
  "Berkeley City": true,
  "Foothill": false,
  "Columbia": true,
  "Redwoods": true,
  "Madera": true,
  "Alameda": true,
  "Compton": true,
  "Cuesta": true,
  "Woodland": true,
  "Canada": false,
  "Los Medanos": true,
  "Mendocino": false,
  "Chabot": false,
  "Moorpark": true,
  "LA Swest": false,
  "Monterey": true,
  "Contra Costa": true,
  "Yuba": true,
  "MiraCosta": false,
  "Grossmont": true,
  "LA City": true,
  "Gavilan": true,
  "Butte": false,
  "Cuyamaca": true,
  "Ohlone": true,
  "Sacramento City": false,
  "Santa Barbara": true,
  "Siskiyous": false,
  "Lake Tahoe": false,
  "Orange Coast": false,
  "Feather River": true,
  "Taft": false,
  "Imperial": false,
  "Marin": false,
  "Folsom Lake": false,
  "Palomar": false,
  "Cosumnes River": false
 },
 "vet_star_as_of": "2026-12-23",
 "vet_star_threshold": 0.75,
 "vet_star_n": 92,
 "vet_jst": {
  "Santiago Canyon": {
   "vets": 232,
   "jst": 374,
   "pct": 1.6121
  },
  "Chaffey": {
   "vets": 207,
   "jst": 443,
   "pct": 2.1401
  },
  "LA Pierce": {
   "vets": 286,
   "jst": 221,
   "pct": 0.7727
  },
  "Moreno Valley": {
   "vets": 938,
   "jst": 1101,
   "pct": 1.1738
  },
  "San Diego Mesa": {
   "vets": 1151,
   "jst": 1686,
   "pct": 1.4648
  },
  "San Francisco": {
   "vets": 1326,
   "jst": 1921,
   "pct": 1.4487
  },
  "San Diego City": {
   "vets": 810,
   "jst": 1605,
   "pct": 1.9815
  },
  "Merced": {
   "vets": 231,
   "jst": 277,
   "pct": 1.1991
  },
  "San Diego Miramar": {
   "vets": 1172,
   "jst": 1744,
   "pct": 1.4881
  },
  "Bakersfield": {
   "vets": 431,
   "jst": 636,
   "pct": 1.4756
  },
  "Norco College": {
   "vets": 686,
   "jst": 595,
   "pct": 0.8673
  },
  "Cabrillo": {
   "vets": 93,
   "jst": 190,
   "pct": 2.043
  },
  "West LA": {
   "vets": 147,
   "jst": 160,
   "pct": 1.0884
  },
  "Riverside": {
   "vets": 1508,
   "jst": 1144,
   "pct": 0.7586
  },
  "Long Beach": {
   "vets": 880,
   "jst": 890,
   "pct": 1.0114
  },
  "De Anza": {
   "vets": 273,
   "jst": 1009,
   "pct": 3.696
  },
  "El Camino": {
   "vets": 327,
   "jst": 461,
   "pct": 1.4098
  },
  "Santa Monica": {
   "vets": 631,
   "jst": 522,
   "pct": 0.8273
  },
  "Coastline": {
   "vets": 188,
   "jst": 1083,
   "pct": 5.7606
  },
  "Saddleback": {
   "vets": 807,
   "jst": 614,
   "pct": 0.7608
  },
  "Southwestern": {
   "vets": 675,
   "jst": 957,
   "pct": 1.4178
  },
  "Fresno City": {
   "vets": 709,
   "jst": 799,
   "pct": 1.1269
  },
  "Mt San Antonio": {
   "vets": 729,
   "jst": 733,
   "pct": 1.0055
  },
  "San Bernardino": {
   "vets": 1078,
   "jst": 214,
   "pct": 0.1985
  },
  "Desert": {
   "vets": 264,
   "jst": 437,
   "pct": 1.6553
  },
  "Modesto": {
   "vets": 223,
   "jst": 173,
   "pct": 0.7758
  },
  "Barstow": {
   "vets": 103,
   "jst": 186,
   "pct": 1.8058
  },
  "Santa Ana": {
   "vets": 392,
   "jst": 399,
   "pct": 1.0179
  },
  "Mt. San Jacinto": {
   "vets": 639,
   "jst": 531,
   "pct": 0.831
  },
  "Cypress": {
   "vets": 249,
   "jst": 387,
   "pct": 1.5542
  },
  "Solano": {
   "vets": 293,
   "jst": 270,
   "pct": 0.9215
  },
  "LA Valley": {
   "vets": 213,
   "jst": 364,
   "pct": 1.7089
  },
  "Santa Rosa": {
   "vets": 591,
   "jst": 453,
   "pct": 0.7665
  },
  "Irvine": {
   "vets": 247,
   "jst": 246,
   "pct": 0.996
  },
  "Glendale": {
   "vets": 192,
   "jst": 232,
   "pct": 1.2083
  },
  "Sierra": {
   "vets": 344,
   "jst": 330,
   "pct": 0.9593
  },
  "Canyons": {
   "vets": 413,
   "jst": 541,
   "pct": 1.3099
  },
  "East LA": {
   "vets": 642,
   "jst": 541,
   "pct": 0.8427
  },
  "Mission": {
   "vets": 167,
   "jst": 177,
   "pct": 1.0599
  },
  "San Joaquin Delta": {
   "vets": 258,
   "jst": 486,
   "pct": 1.8837
  },
  "LA Trade": {
   "vets": 310,
   "jst": 478,
   "pct": 1.5419
  },
  "Crafton Hills": {
   "vets": 637,
   "jst": 197,
   "pct": 0.3093
  },
  "Clovis": {
   "vets": 135,
   "jst": 202,
   "pct": 1.4963
  },
  "Shasta": {
   "vets": 250,
   "jst": 196,
   "pct": 0.784
  },
  "Antelope Valley": {
   "vets": 286,
   "jst": 285,
   "pct": 0.9965
  },
  "San Jose City": {
   "vets": 153,
   "jst": 119,
   "pct": 0.7778
  },
  "Cerro Coso": {
   "vets": 158,
   "jst": 187,
   "pct": 1.1835
  },
  "Fullerton": {
   "vets": 306,
   "jst": 565,
   "pct": 1.8464
  },
  "Ventura": {
   "vets": 238,
   "jst": 207,
   "pct": 0.8697
  },
  "Las Positas": {
   "vets": 234,
   "jst": 179,
   "pct": 0.765
  },
  "Victor Valley": {
   "vets": 74,
   "jst": 339,
   "pct": 4.5811
  },
  "Golden West": {
   "vets": 227,
   "jst": 180,
   "pct": 0.793
  },
  "LA Mission": {
   "vets": 103,
   "jst": 153,
   "pct": 1.4854
  },
  "Napa": {
   "vets": 60,
   "jst": 55,
   "pct": 0.9167
  },
  "Sequoias": {
   "vets": 266,
   "jst": 174,
   "pct": 0.6541
  },
  "Citrus": {
   "vets": 166,
   "jst": 220,
   "pct": 1.3253
  },
  "West Hills Lemoore": {
   "vets": 76,
   "jst": 45,
   "pct": 0.5921
  },
  "Rio Hondo": {
   "vets": 203,
   "jst": 134,
   "pct": 0.6601
  },
  "Laney": {
   "vets": 68,
   "jst": 83,
   "pct": 1.2206
  },
  "Pasadena": {
   "vets": 428,
   "jst": 377,
   "pct": 0.8808
  },
  "American River": {
   "vets": 311,
   "jst": 236,
   "pct": 0.7588
  },
  "Oxnard": {
   "vets": 149,
   "jst": 170,
   "pct": 1.1409
  },
  "Merritt": {
   "vets": 39,
   "jst": 64,
   "pct": 1.641
  },
  "Cerritos": {
   "vets": 204,
   "jst": 176,
   "pct": 0.8627
  },
  "LA Harbor": {
   "vets": 114,
   "jst": 206,
   "pct": 1.807
  },
  "Allan Hancock": {
   "vets": 403,
   "jst": 145,
   "pct": 0.3598
  },
  "Diablo Valley": {
   "vets": 192,
   "jst": 186,
   "pct": 0.9688
  },
  "San Mateo": {
   "vets": 181,
   "jst": 182,
   "pct": 1.0055
  },
  "Reedley College": {
   "vets": 100,
   "jst": 136,
   "pct": 1.36
  },
  "West Valley": {
   "vets": 58,
   "jst": 75,
   "pct": 1.2931
  },
  "Porterville": {
   "vets": 51,
   "jst": 110,
   "pct": 2.1569
  },
  "Lassen": {
   "vets": 100,
   "jst": 140,
   "pct": 1.4
  },
  "Palo Verde": {
   "vets": 15,
   "jst": 12,
   "pct": 0.8
  },
  "Evergreen Valley": {
   "vets": 92,
   "jst": 141,
   "pct": 1.5326
  },
  "West Hills Coalinga": {
   "vets": 26,
   "jst": 30,
   "pct": 1.1538
  },
  "Hartnell": {
   "vets": 122,
   "jst": 112,
   "pct": 0.918
  },
  "Skyline": {
   "vets": 138,
   "jst": 105,
   "pct": 0.7609
  },
  "Copper Mountain": {
   "vets": 83,
   "jst": 87,
   "pct": 1.0482
  },
  "Berkeley City": {
   "vets": 29,
   "jst": 52,
   "pct": 1.7931
  },
  "Foothill": {
   "vets": 301,
   "jst": 77,
   "pct": 0.2558
  },
  "Columbia": {
   "vets": 43,
   "jst": 39,
   "pct": 0.907
  },
  "Redwoods": {
   "vets": 108,
   "jst": 90,
   "pct": 0.8333
  },
  "Madera": {
   "vets": 59,
   "jst": 52,
   "pct": 0.8814
  },
  "Alameda": {
   "vets": 21,
   "jst": 30,
   "pct": 1.4286
  },
  "Compton": {
   "vets": 45,
   "jst": 35,
   "pct": 0.7778
  },
  "Cuesta": {
   "vets": 208,
   "jst": 181,
   "pct": 0.8702
  },
  "Woodland": {
   "vets": 24,
   "jst": 36,
   "pct": 1.5
  },
  "Canada": {
   "vets": 52,
   "jst": 30,
   "pct": 0.5769
  },
  "Los Medanos": {
   "vets": 154,
   "jst": 265,
   "pct": 1.7208
  },
  "Mendocino": {
   "vets": 61,
   "jst": null,
   "jst_suppressed": true
  },
  "Chabot": {
   "vets": 293,
   "jst": 151,
   "pct": 0.5154
  },
  "Moorpark": {
   "vets": 204,
   "jst": 237,
   "pct": 1.1618
  },
  "LA Swest": {
   "vets": 67,
   "jst": null,
   "jst_suppressed": true
  },
  "Monterey": {
   "vets": 269,
   "jst": 241,
   "pct": 0.8959
  },
  "Contra Costa": {
   "vets": 36,
   "jst": 33,
   "pct": 0.9167
  },
  "Yuba": {
   "vets": 78,
   "jst": 79,
   "pct": 1.0128
  },
  "MiraCosta": {
   "vets": 725,
   "jst": null,
   "jst_suppressed": true
  },
  "Grossmont": {
   "vets": 428,
   "jst": 855,
   "pct": 1.9977
  },
  "LA City": {
   "vets": 330,
   "jst": 258,
   "pct": 0.7818
  },
  "Gavilan": {
   "vets": 269,
   "jst": 206,
   "pct": 0.7658
  },
  "Butte": {
   "vets": 315,
   "jst": 162,
   "pct": 0.5143
  },
  "Cuyamaca": {
   "vets": 144,
   "jst": 159,
   "pct": 1.1042
  },
  "Ohlone": {
   "vets": 56,
   "jst": 142,
   "pct": 2.5357
  },
  "Sacramento City": {
   "vets": 233,
   "jst": 129,
   "pct": 0.5536
  },
  "Santa Barbara": {
   "vets": 0,
   "jst": 86
  },
  "Siskiyous": {
   "vets": 65,
   "jst": 36,
   "pct": 0.5538
  },
  "Lake Tahoe": {
   "vets": 57,
   "jst": 15,
   "pct": 0.2632
  },
  "Orange Coast": {
   "vets": 404,
   "jst": 14,
   "pct": 0.0347
  },
  "Feather River": {
   "vets": 12,
   "jst": 12,
   "pct": 1.0
  },
  "Taft": {
   "vets": 29,
   "jst": 12,
   "pct": 0.4138
  },
  "Imperial": {
   "vets": 561,
   "jst": null,
   "jst_suppressed": true
  },
  "Marin": {
   "vets": 75,
   "jst": null,
   "jst_suppressed": true
  },
  "Folsom Lake": {
   "vets": 80,
   "jst": 0,
   "pct": 0.0
  },
  "Palomar": {
   "vets": 1091,
   "jst": 0,
   "pct": 0.0
  },
  "Cosumnes River": {
   "vets": 138,
   "jst": 0,
   "pct": 0.0
  }
 },
 "origination": {
  "in_scope": {
   "Calbright": {
    "nc_exh": 42,
    "nc_course": 0,
    "nc_exh_listed": 241,
    "nc_exh_on_students": 42,
    "nc_transition": 1,
    "nc_transition_coci": 0
   },
   "NOCE": {
    "nc_exh": 33,
    "nc_course": 0,
    "nc_cdcp": 199,
    "nc_exh_listed": 0,
    "nc_exh_on_students": 33,
    "nc_transition": 1,
    "nc_transition_coci": 0
   },
   "SD Cont. Ed": {
    "nc_exh": 45,
    "nc_course": 0,
    "nc_cdcp": 310,
    "nc_exh_listed": 45,
    "nc_exh_on_students": 11,
    "nc_transition": 0,
    "nc_transition_coci": 0
   },
   "Mt. SAC NC": {
    "nc_transition": 0,
    "nc_transition_coci": 0
   }
  }
 }
};
