---
title: "Subjects job 6: Subject titles to check, Sam-approved Dec 3, 2026, 12:36 PM PT"
created: 2026-12-03
tags: [subjects, common-subjects-reference, job6]
kb-status: internal
source: "COBIx note, pasted by Sam into S771 (it first reached S770 as an upload); saved verbatim below the line"
---

For Sky (nothing needed from Sam)

Subjects job 6 (Subject titles to check, all 130 codes on #commons/subjects/disagree). Sam approved the full batch Dec 3, 2026, 12:36 PM PT. Save it in one PR; follow section C for the four requests. Don't commit generated status files.

# Job 6 batch (Subject titles to check): Sam-approved Dec 3, 2026, 12:36 PM PT
All 130 codes on #commons/subjects/disagree are ruled. Sources: /workspace/subjects/round_log.txt and /workspace/subjects/job6_remaining.md (113 rows, all kept as recommended).
New title chip: titles marked [generated] need a "Generated" chip on the page (there's no chip for this yet).

## A. First 17 codes (one by one with Sam)
- allan_hancock|COM SCI: Computer Science [generated]; common blank (retired, single N course)
- allan_hancock|NESL: Noncredit ESL [generated]; ESLN
- city_of_san_francisco ESLB, ESLF, ESLV: English as a Second Language (Noncredit) [generated]; ESLN
- city_of_san_francisco|ESLC: ESL Citizenship [generated]; CTZN
- city_of_san_francisco|LIS: Library Information Science [generated]; common blank
- college_of_marin|ESLV: English as a Second Language Noncredit (printed, 2026-27 elumen catalog); ESOL
- college_of_marin|ESBS: Basic Skills (Noncredit) [generated]; BSKL
- college_of_marin|PEN: Physical Education (Noncredit) [generated]; DSPN; probable COCI error (PE noncredit)
- college_of_marin|VOCH: Vocational Hospitality [generated]; VOCE; probable COCI error
- college_of_the_canyons NC.BUS Business, NC.HLTH Health, NC.TUTR Tutoring [generated, Sam-assigned]; VOCE, VOCE (its older-adult and health-and-safety courses follow their own bands), BSKL
- college_of_the_canyons|NC.WATR: Water Technology [generated]; VOCE (retired)
- crafton_hills READ/N "Reading (Noncredit)", WRIT/N "Writing (Noncredit)" [generated]; BSKL
Already out of the view because their derived titles are rated 80 or more, so only the common code needs saving:
- allan_hancock|GEOGR: GEOG
- allan_hancock|HUMAN: common HUMA -> COUN (21 Human Services courses, live code HUSV)
- bakersfield|ART: Art (printed in the catalog index as "Art - ART"); ARTS
- college_of_marin|H ED: ATTR; probable COCI error (H ED = HED)

## B. Remaining 113: see job6_remaining.md (title [generated] + common rec per row)
Changes from the current code: North Orange ACRT AUTO -> VOCE. Rows marked "set" assign a common code for the first time.
Probable COCI errors: Glendale NCSOT (Macintosh course filed as health and safety), Santiago Canyon MUSCE (Chorale filed as basic skills), LATTC DEISLTK, DIESEL and HLTHHOC (probable typos of DIESLTK and HLTHOCC). LATTC DIESLTK -> AUTO also looks wrong.
MiraCosta NCART -> OLAD closes Sam's open hold.

## C. Requests to Sky
1. Add a "Generated" title chip.
2. Builder change (kb/_build_local_subject_titles.py): give any code without a printed heading a generated title on the fly, chipped generated, so those codes never reach the to-check queue (Sam's standing rule).
3. Reader misses (quiet blockers): Bakersfield's catalog index "Art - ART" was not read; the Marin reader used the 2024-25 PDF instead of the 2026-27 elumen catalog.
4. From Courses: save HUMA M10AA..M10BK, M1001 and M10BH as a discipline ruling (Counseling/Human Services), not a validated_at PATCH, because the reseed reverts those (issue #3447). Check whether any other college's members of those M-IDs are truly Humanities; those need an identity split, not a move.

----- job6_remaining.md (113 rows) -----
# Job 6: remaining Subject titles to check (view #commons/subjects/disagree)
Built 2026-12-03 from origin/main 0b42ee651e (kb/status/local_subject_titles.json). View total 130 (127 not in catalog, 3 not read); 113 left after the ruled codes.
Every title is [generated] (no heading printed for the code), following the college's own naming pattern; none need approval. Reply keep or follow up per line. ⚠ = needs your real judgment (common code change, Low, or probable COCI/catalog error).
Format: N. college CODE: title rec [generated], common rec (confidence), reason

1. Glendale AD ST: Addiction Studies [generated], keep COUN (High), 5 credit courses, all counseling M-IDs; curator already set COUN
2. ⚠ Glendale AMN: Amnesty [generated], set CTZN (Low), one old course "Amnesty Level 1-3" (1980s program), not in MIS; likely retired; no category to go on
3. Glendale BASIC: Basic Home Economics [generated], keep HMEN (High), 3 sewing courses; your 11/30 save is HMEN; code name reads odd for sewing
4. Glendale BLS: Basic Life Skills [generated], set BSKL (Medium), one course "Basic Life Skills"; adult basic skills fit; no category in COCI
5. Glendale DSL: High School Subjects [generated], keep BSKL (High), 17 adult high school courses (English, math, geography); your save is BSKL; some Inactive
6. Glendale ESLT: ESL Testing [generated], keep ESLN (High), ESL placement testing; ESL category, your save
7. Glendale HOM: Home Economics [generated], keep HMEN (High), 4 sewing/quilting courses; Home Economics category, your save
8. Glendale LAW: Law [generated], keep BSKL (Medium), one noncredit course "Elementary Law"; noncredit band already BSKL (credit-level LEGL doesn't apply)
9. Glendale MATHL: Mathematics (Noncredit) [generated], keep BSKL (High), 19 high school arithmetic/algebra courses; your BSKL save
10. Glendale NCCS: Computer Science (Noncredit) [generated], keep VOCE (High), computer concepts/programming/graphics; Short-term Vocational, your save
11. Glendale NCECT: Electronics Technology (Noncredit) [generated], keep VOCE (High), 8 electronics/soldering courses; Short-term Vocational, your save
12. ⚠ Glendale NCSOT: Office Technology (Noncredit) [generated], keep HLSN (Low), probable COCI error: its one course is "BUSOT Macintosh Basics", filed Health & Safety; title is a guess too
13. Glendale OBT: Office Business Technology [generated], set VOCE (Medium), 44 keyboarding/office courses; mixed Workforce Prep / Short-term Vocational (VOCE as for Canyons)
14. Glendale OSC: Office Skills (Noncredit) [generated], set VOCE (Medium), 59 office courses (WordPerfect, shorthand); looks old/stale; no category or COCI status
15. Glendale PEP: Parent Education [generated], set PARN (High), 8 parent-education courses (infant, 2-yr-olds, multi-age)
16. Glendale RUSSIAN: Russian [generated], keep RUSS (High), one credit course "Russian for Russian Speakers II"; RUSS is the usual code for it
17. Glendale SCI: Science (Noncredit) [generated], keep BSKL (High), 2 high school science courses; your BSKL save
18. Glendale SCIL: Life Science (Noncredit) [generated], keep BSKL (High), 6 high school life science courses; your BSKL save
19. Glendale SPECD: Special Education [generated], keep DSPN (High), one course; Substantial Disabilities category, your save
20. Glendale TLADV: Advanced Tailoring [generated], keep HMEN (High), 2 advanced dressmaking courses; your HMEN save
21. Los Angeles Southwest BASIC SKILLS: Basic Skills [generated], keep BSKL (High), stale duplicate of BSICKL/BSICSKL (those print "Basic Skills"); 2 HSE-prep courses, both Inactive; in MIS as basic skills
22. MiraCosta HSAGT: Adult High School Government [generated], keep BSKL (High), one course; MIS basic skills (C); your save
23. MiraCosta HSECN: Adult High School Economics [generated], set BSKL (High), one course; MIS basic skills (C); HS prefix matches siblings
24. MiraCosta HSENG: Adult High School English [generated], keep BSKL (High), 7 courses, all MIS basic skills (C), Active; your save
25. MiraCosta HSETHN: Adult High School Ethnic Studies [generated], keep BSKL (High), one course; MIS basic skills (C); your save
26. MiraCosta HSIFA: Adult High School Fine Arts [generated], keep BSKL (High), 4 intro-fine-arts courses; MIS basic skills (C); your save
27. MiraCosta HSMTH: Adult High School Math [generated], keep BSKL (High), 5 courses; MIS basic skills (C); family rule
28. MiraCosta HSSCI: Adult High School Science [generated], keep BSKL (High), 7 courses, all MIS basic skills (C), Active; your save
29. MiraCosta HSUSH: Adult High School U.S. History [generated], keep BSKL (High), 2 courses; MIS basic skills (C); family rule
30. ⚠ MiraCosta HSWFP: Adult High School Workforce Preparation [generated], set VOCE (Low), one course "Applied Computer Skills"; not in MIS; "WFP" says workforce prep but it sits with the HS codes (could be BSKL)
31. MiraCosta HSWHG: Adult High School World History and Geography [generated], set BSKL (High), 2 courses; MIS basic skills (C)
32. MiraCosta NCABE: Noncredit Adult Basic Education [generated], set BSKL (High), HSE prep and student-success course; MIS basic skills (C)
33. ⚠ MiraCosta NCART: Noncredit Art [generated], keep OLAD (High), 10 painting/drawing courses, all MIS Older Adults (H); this is the open hold you asked to see
34. MiraCosta NCENG: Noncredit English [generated], set BSKL (Medium), same grammar/writing courses as HSENG; 6 of 8 basic skills, 2 Workforce Prep
35. MiraCosta NCHAS: Noncredit Health and Wellness [generated], keep OLAD (High), 5 fitness/nutrition courses for older adults; MIS Older Adults (H); family rule
36. MiraCosta NCHORT: Noncredit Horticulture [generated], set VOCE (Medium), one gardening course, Workforce Prep (VOCE as for Canyons)
37. MiraCosta NCMTH: Noncredit Math [generated], keep BSKL (High), 5 basic math courses; MIS basic skills (C); family rule
38. MiraCosta NCNUR: Noncredit Nursing [generated], set VOCE (Medium), 4 nursing skills lab courses, Workforce Prep
39. MiraCosta NCPSY: Noncredit Psychology [generated], set OLAD (High), 2 courses, both MIS Older Adults (H)
40. MiraCosta NCWRT: Noncredit Writing [generated], set OLAD (High), creative/life-story writing; MIS Older Adults (H)
41. Napa Valley ABEN: Adult Basic Education-Noncredit [generated], keep ESLN (High), 3 ESL courses though code reads ABE; ESL category, your save
42. Napa Valley AGN: Agriculture-Noncredit [generated], keep VOCE (High), one gardening course; Short-term Vocational, your save
43. Napa Valley FAMN: Family Studies-Noncredit [generated], set VOCE (Medium), 2 elder-care job courses, Workforce Prep, in MIS
44. Napa Valley LRNSNC: Learning Skills-Noncredit [generated], keep BSKL (High), 2 learning-diagnosis courses; MIS basic skills (C); your save
45. North Orange ACAR: Air Conditioning and Refrigeration [generated], keep VOCE (High), 5 HVAC courses; your VOCE save
46. ⚠ North Orange ACRT: Automotive Technology [generated], change AUTO->VOCE (Medium), 50 noncredit auto courses; AUTO is the credit map; noncredit band should be VOCE
47. North Orange CCTR: Computer Center [generated], keep VOCE (Medium), 2 computer lab courses; family rule VOCE
48. North Orange CONS: Construction [generated], keep VOCE (High), 25 construction courses; your VOCE save
49. North Orange CRPL: Career Planning [generated], keep VOCE (Medium), 21 career assessment/exploration courses; family rule VOCE
50. North Orange ECE: Early Childhood Education [generated], keep VOCE (High), one course; your VOCE save
51. North Orange ECNO: Economics [generated], keep OLAD (Medium), one Principles of Economics course; your OLAD save
52. North Orange ELEC: Electronics [generated], keep VOCE (High), A+ certification prep; noncredit band already VOCE
53. North Orange ENED: Environmental Education [generated], keep VOCE (Medium), 3 field-trip/orientation courses; your VOCE save
54. North Orange FLOR: Floral Design [generated], keep VOCE (High), 15 floral design courses; your VOCE save
55. ⚠ North Orange GPHY: Geography [generated], keep BSKL (Low), 3 geography courses at BSKL look odd; could be OLAD; no COCI category
56. North Orange GUNS: Gunsmithing [generated], keep VOCE (High), one course; your VOCE save
57. North Orange LABS: Learning Labs [generated], set BSKL (Medium), one "Supervised Tutoring" course; same as Canyons NC.TUTR (BSKL)
58. North Orange MOER: Marine Engine Repair [generated], keep VOCE (High), 8 outboard/sterndrive engine courses; your VOCE save
59. ⚠ North Orange PHSY: Philosophy [generated], keep BSKL (Low), Intro to Philosophy/Ethics at BSKL looks odd; could be OLAD; no COCI category
60. North Orange PSYC: Psychology [generated], keep OLAD (Medium), one gerontology course; your OLAD save (credit-level PSYC doesn't apply)
61. North Orange RSST: Residential Services [generated], set VOCE (Medium), 5 care-worker training courses; no category in COCI
62. North Orange SAFE: Safety [generated], set HLSN (High), Mature Driver Improvement; MIS Health & Safety (D)
63. North Orange SHOP: Shop [generated], keep VOCE (High), cabinet/millwork course; your VOCE save; title is a guess
64. San Diego CE BIOL: Biology [generated], keep BSKL (High), one high school life science course; your BSKL save
65. San Diego CE DIES: Diesel Technology [generated], keep VOCE (High), 2 diesel courses; MIS short-term vocational (I)
66. San Diego CE ENGE: Engineering [generated], keep VOCE (High), one emerging-topics course; MIS short-term vocational (I)
67. San Diego CE MARK: Marketing [generated], keep VOCE (High), retail selling course; MIS short-term vocational (I)
68. San Diego CE OFBA: Office Bilingual [generated], keep VOCE (High), Vocational Spanish course; MIS short-term vocational (I); title is a guess
69. San Diego CE PHYN: Physical Science [generated], keep BSKL (High), one high school physical science course; your BSKL save
70. Santa Barbara ENTW: Entrepreneurship Workforce [generated], set VOCE (Medium), 2 courses, Workforce Prep; SBCC names these codes "... Workforce"
71. Santa Barbara ESLN: English as a Second Language (Noncredit) [generated], keep ESLN (High), 46 ESL courses; MIS ESL (A); your save
72. Santa Barbara ESLNC: ESL Noncredit [generated], keep ESLN (High), one ESL computer course; looks like a stale duplicate of ESLN
73. Santa Barbara ESLV: Vocational ESL [generated], keep ESLN (High), 6 vocational ESL modules; MIS ESL (A); your save
74. Santa Barbara GED: GED [generated], keep BSKL (High), 5 GED prep courses; MIS basic skills (C); family rule
75. Santa Barbara HEAL: Health [generated], set HLSN (High), 20 courses; mostly Health & Safety (MIS D); same as CCSF HLTH
76. Santa Barbara HSCA: Adult High School Computer Applications [generated], keep BSKL (High), 6 learning-skills computer courses; basic skills; your save
77. Santa Barbara HSEC: Adult High School Economics [generated], keep BSKL (High), 2 courses; basic skills; your save
78. Santa Barbara HSEN: Adult High School English [generated], keep BSKL (High), 10 courses; MIS basic skills (C); your save
79. Santa Barbara HSHE: Adult High School Health [generated], keep BSKL (High), one course; MIS basic skills (C); your save
80. Santa Barbara HSHI: Adult High School History [generated], keep BSKL (High), 3 courses; MIS basic skills (C); your save
81. Santa Barbara HSMA: Adult High School Math [generated], keep BSKL (High), 5 courses; MIS basic skills (C); your save
82. Santa Barbara HSPD: Adult High School Personal Development [generated], keep BSKL (High), 10 learning-skills courses; MIS basic skills (C); your save
83. Santa Barbara HSPS: Adult High School Political Science [generated], keep BSKL (High), 2 U.S. government courses; MIS basic skills (C); your save
84. Santa Barbara HSSC: Adult High School Science [generated], keep BSKL (High), 4 courses; MIS basic skills (C); your save
85. Santa Barbara HSVA: Adult High School Visual Arts [generated], keep BSKL (High), 4 courses; basic skills; your save
86. Santa Barbara HSWH: Adult High School World History [generated], keep BSKL (High), 2 courses; MIS basic skills (C); your save
87. Santa Barbara MATNC: Multimedia Arts and Technologies (Noncredit) [generated], keep VOCE (High), retired: both courses Inactive in COCI; stale duplicate of MATW
88. Santa Barbara TUTW: Tutoring Workforce [generated], keep VOCE (Medium), 2 tutoring courses; family rule VOCE
89. Santa Monica BILING: Bilingual - Noncredit [generated], keep OLAD (High), 3 literature courses; MIS Older Adults (H); your save
90. Santa Monica CNA: Certified Nursing Assistant - Noncredit [generated], set VOCE (High), CNA Core; MIS short-term vocational (I)
91. Santa Monica CT: Construction Technology - Noncredit [generated], keep OLAD (High), "Fix-It Class"; MIS Older Adults (H); your save
92. Santa Monica HHA: Home Health Aide - Noncredit [generated], set VOCE (High), HHA Core; MIS short-term vocational (I)
93. Santa Monica HME EC: Home Economics - Noncredit [generated], keep OLAD (High), 4 sewing/cooking courses; MIS Older Adults (H); your save
94. Santa Monica HUMREL: Human Relations - Noncredit [generated], keep OLAD (High), one course; MIS Older Adults (H); your save
95. Santa Monica KNIT: Knitting - Noncredit [generated], set VOCE (Medium), 4 knitting courses; MIS short-term vocational (I), odd for knitting
96. Santa Monica OCC: Occupational Skills - Noncredit [generated], keep OLAD (Medium), 8 career/computer courses; 7 MIS Older Adults (H), 1 vocational; title is a guess
97. Santa Monica SECRTR: Secretarial - Noncredit [generated], keep VOCE (High), typing review; MIS short-term vocational (I); likely old
98. Santa Monica SPEECH: Speech - Noncredit [generated], keep OLAD (High), public speaking; MIS Older Adults (H); your save
99. Santiago Canyon CTZN: Citizenship [generated], keep CTZN (High), one course; MIS Citizenship (B); your save
100. Santiago Canyon HSART: High School Subjects - Arts [generated], keep BSKL (High), 6 courses; MIS basic skills (C); your save
101. Santiago Canyon HSENG: High School Subjects - English [generated], keep BSKL (High), 23 courses, all MIS basic skills (C); your save
102. Santiago Canyon HSGED: High School Subjects - GED [generated], set BSKL (High), GED test prep; Active; HSE prep is basic skills
103. Santiago Canyon HSMTH: High School Subjects - Math [generated], keep BSKL (High), 27 courses, MIS basic skills (C); your save
104. Santiago Canyon HSOTH: High School Subjects - Other [generated], keep BSKL (High), 12 courses, all MIS basic skills (C); your save
105. Santiago Canyon HSS: High School Subjects [generated], keep BSKL (High), 12 courses, all MIS basic skills (C); your save
106. Santiago Canyon HSSCI: High School Subjects - Science [generated], keep BSKL (High), 11 courses, MIS basic skills (C); family rule
107. Santiago Canyon HSSOC: High School Subjects - Social Sciences [generated], keep BSKL (High), 8 courses, all MIS basic skills (C); your save
108. Santiago Canyon MATHCE: Mathematics (Noncredit) [generated], keep BSKL (High), 3 college-prep math courses; MIS basic skills (C); family rule
109. ⚠ Santiago Canyon MUSCE: Music (Noncredit) [generated], keep BSKL (Low), probable COCI error: Chorale Music filed as basic skills (C); could be OLAD
110. West Los Angeles BASIC SKILLS: Basic Skills [generated], set BSKL (Medium), 11 courses, 8 of 10 in MIS filed Workforce Prep (J), 3 basic skills (C); West LA prints "Basic Skills" for BSICSKL, so likely a stale duplicate
111. ⚠ Los Angeles Trade-Tech DEISLTK: Diesel and Related Technology [generated], set DIES (Low), probable typo of DIESLTK: its one course is GIS for Transportation; not read, no COCI match
112. ⚠ Los Angeles Trade-Tech DIESEL: Diesel and Related Technology [generated], set DIES (Low), probable typo: Co-op Education Diesel course printed under DIESEL instead of DIESLTK; sibling DIESLTK is AUTO, which also looks off
113. ⚠ Los Angeles Trade-Tech HLTHHOC: Health Occupations [generated], set HTEC (Medium), probable typo of HLTHOCC (Health Occupations, HTEC); 2 skill-set courses, not in COCI
