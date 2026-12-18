# Content remint, batch 1: dry run of 2026-12-18

Written by `kb/_content_remint.py`. Nothing is applied: no M-ID, alias map, forwarding row, catalog record or table changed. A rehearsal id is reserved nowhere.

## The batch

The rule finds 835 Strong groups. 42 are left out as Dance or Fine Arts General and 147 wait on the subject rulings (KIN, ART, CHICANO). Batch 1 holds 646 M-IDs and 10389 eligible courses.
COBIx's list of Dec 15 names 443. 1 of them are not in this batch and 204 groups here are not on it.
Membership is the rule on the loader's posted reads, the reads the list was counted on. Each group is scored on the refreshed reads. On the refreshed reads the same rule gives 646: 0 more groups would join and 0 would leave. They are named in plan.json (batch_rule.on_refreshed_reads) and are not in this batch.

## The reads

Reads: stacked, 73 hosts, 138471 rows, 73126 courses with enough outline text.
Across the pool of 2622 M-IDs, 0 outlines the compare counts have no committed read (the readiness file on main says 0). In this batch 0 members still lack one.

## Determinations

| Action | Groups | What it means |
|---|---|---|
| A | 167 | Confirm and pin as mapped: ready, and the outcomes confirm |
| B | 63 | Ready by the bar, but the compare reads a split: evidence only, held for review |
| C | 76 | Split proposal at strong or partial: the split is rehearsed, nothing is applied |
| D | 303 | Limited split, outcomes alone: evidence only, review queue |
| E | 37 | Held, and the outcomes confirm: evidence only, re-read |

With the states in the readiness file on main (reads not refreshed) the same groups read A 167, B 63, C 76, D 303, E 37.

220 of the 646 are pinned as mapped and 230 read ready on the refreshed reads. A person's ruling on the grouping stands on 2.

## Confidence

Setting: partial credit 0.75 for an AI-checked source. Weights: slo 0.25, objective 0.20, description 0.20, title_code 0.10, top_cip 0.10, units_hours 0.05, program_outcomes 0.10.
Lowest 13.8, median 28.5, highest 100.0; 2 at 85 or more; 0 not scored. A sub-score is a mean cosine or a share, so an AI-checked group cannot pass 75.
The apply rule (a column, applied nowhere) passes 0 split proposals.

## The split rule (ruling of Dec 16 2026)

A split goes through without review only when every part has outline text from 2 or more districts, a second source (description or title/code) splits the same way, and the confidence is 85 or higher. Every other split, including any backed only by program outcomes, goes to the Commons review queue 6 at a time.

The compare reads 442 of the 646 groups as a split, with 1524 parts between them. By the rule **0 are automatic and 435 go to review**, in 73 batches of 6 (`split_review_queue.json`). Nothing is applied either way.
Of the splits sent to review, 423 lack outline text from 2 districts in some part, 343 have no second source that splits the same way, and 435 are under 85 in confidence (a split can miss more than one); 0 are backed only by program outcomes. 5 hold the first two conditions and miss only the confidence.

| Determination | Automatic | Review |
|---|---|---|
| B | 0 | 62 |
| C | 0 | 75 |
| D | 0 | 298 |

## The 20 largest

| M-ID | Title | Eligible | Colleges | With outline text | Action | State | Confidence | Pin |
|---|---|---|---|---|---|---|---|---|
| ENGL M1113 | Introduction to African American Literature | 90 | 71 | 60 | D | held: weak_agreement | 26.5 | no |
| HIST M1129 | History of California | 76 | 74 | 46 | D | held: weak_agreement | 30.3 | no |
| FREN M1035 | Elementary French 1 | 65 | 50 | 46 | D | held: weak_agreement | 30.7 | no |
| REAL M1040 | Real Estate Principles | 64 | 64 | 47 | A | ready | 38.7 | yes |
| ETHS M1065 | Introduction to African History | 63 | 46 | 42 | D | held: weak_agreement | 26.0 | no |
| ANTH M1101 | Magic, Witchcraft, and Religion | 62 | 62 | 44 | B | ready | 32.7 | yes |
| SLNA M1028 | American Sign Language I (Module A) | 61 | 56 | 39 | E | held: weak_agreement | 30.9 | no |
| HUMA M1110 | World Religions | 60 | 59 | 42 | D | held: weak_agreement | 27.4 | no |
| SLNA M1033 | American Sign Language 2 (Module A) | 58 | 53 | 38 | D | held: weak_agreement | 29.1 | no |
| REAL M1014 | Legal Aspects of Real Estate | 57 | 57 | 42 | A | ready | 36.1 | yes |
| BIOL M1214 | General Microbiology and Public Health | 55 | 51 | 43 | D | held: split | 28.2 | no |
| ETHS M1060 | African American Studies | 55 | 50 | 32 | A | ready | 32.9 | yes |
| REAL M1032 | Real Estate Finance | 55 | 55 | 42 | A | ready | 38.1 | yes |
| BIOL M1126 | Marine Biology (Non-Laboratory) | 54 | 52 | 39 | A | ready | 32.5 | yes |
| BUSI M1082 | Payroll Tax Accounting with Accounting Software | 54 | 53 | 38 | A | ready | 38.7 | yes |
| CDEV M1185 | Infant and Toddler Development | 54 | 54 | 28 | A | ready | 36.1 | yes |
| REAL M1012 | Appraisal 2: Residential Real Estate Appraisal | 52 | 45 | 40 | B | ready | 34.1 | no |
| BUSI M1420 | Principles of Marketing | 50 | 50 | 38 | A | ready | 27.6 | yes |
| ENGL M1298 | Creative Writing: Introduction to Poetry | 49 | 39 | 33 | D | held: weak_agreement | 24.7 | no |
| REAL M1038 | Real Estate Practice | 49 | 49 | 33 | B | ready | 35.8 | yes |

## Every split proposal (C)

### AGAS M1082, Advanced Livestock Selection and Carcass Evaluation
Compare: Split partial. Split confidence None. Apply rule: does not pass (2 of 3 parts hold outline text from fewer than 2 districts; the split's confidence is not scored, under 85).
- part 1, Livestock Selection and Evaluation: 8 courses, outline text from 5 districts, confidence 40.7, rehearsal id AGAS M1082 (keeps the id)
- part 2, Poultry Breeding & Selection: 1 courses, outline text from 1 districts, confidence None, rehearsal id AGAS M1022 (gap-filled)
- part 3, Introduction to Livestock Evaluation: 1 courses, outline text from 1 districts, confidence None, rehearsal id AGAS M1023 (gap-filled)

### AGEH M1074, Introduction to Environmental Horticulture Science
Compare: Split partial. Split confidence None. Apply rule: does not pass (1 of 2 parts hold outline text from fewer than 2 districts; the split's confidence is not scored, under 85).
- part 1, Introduction to Environmental Horticulture: 8 courses, outline text from 4 districts, confidence 35.4, rehearsal id AGEH M1074 (keeps the id)
- part 2, Environmental Horticulture Fall Skills: 3 courses, outline text from 1 districts, confidence None, rehearsal id AGEH M1005 (gap-filled)

### AGPR M1010, Wine Sensory Analysis and Evaluation
Compare: Split partial. Split confidence None. Apply rule: does not pass (1 of 2 parts hold outline text from fewer than 2 districts; the split's confidence is not scored, under 85).
- part 1, Sensory Evaluation of Wine: 7 courses, outline text from 5 districts, confidence 35.1, rehearsal id AGPR M1010 (keeps the id)
- part 2, Advanced Sensory Evaluation of Wine: 1 courses, outline text from 1 districts, confidence None, rehearsal id AGPR M1032 (gap-filled)

### ANTH M1081, Native American and Indigenous Peoples of the United States
Compare: Split partial. Split confidence 27.9. Apply rule: does not pass (the split's confidence is 27.9, under 85).
- part 1, Indigenous Peoples of North America: 19 courses, outline text from 6 districts, confidence 30.0, rehearsal id ANTH M1081 (keeps the id)
- part 2, History of Native American Peoples: 3 courses, outline text from 2 districts, confidence 27.9, rehearsal id ANTH M1137 (gap-filled)

### ANTH M1102, World Prehistory in an Archaeological Perspective
Compare: Split partial. Split confidence None. Apply rule: does not pass (1 of 2 parts hold outline text from fewer than 2 districts; the split's confidence is not scored, under 85).
- part 1, World Prehistory: 14 courses, outline text from 6 districts, confidence 30.2, rehearsal id ANTH M1102 (keeps the id)
- part 2, Global Archaeology: Uncovering the Ancient World: 1 courses, outline text from 1 districts, confidence None, rehearsal id ANTH M1138 (gap-filled)

### ARCH M1054, Architectural Rendering and Visual Communication
Compare: Split partial. Split confidence None. Apply rule: does not pass (1 of 2 parts hold outline text from fewer than 2 districts; the split's confidence is not scored, under 85).
- part 1, Architectural Rendering: 10 courses, outline text from 6 districts, confidence 28.2, rehearsal id ARCH M1054 (keeps the id)
- part 2, Architectural Rendering: 1 courses, outline text from 1 districts, confidence None, rehearsal id ARCH M1176 (gap-filled)

### AUTO M1049, Alternative Fuels (F1/H1)
Compare: Split partial. Split confidence None. Apply rule: does not pass (1 of 3 parts hold outline text from fewer than 2 districts; the split's confidence is not scored, under 85).
- part 1, Alternative Fuels: 9 courses, outline text from 2 districts, confidence 21.8, rehearsal id AUTO M1049 (keeps the id)
- part 2, Alternative Fuels Technician: 3 courses, outline text from 2 districts, confidence 31.4, rehearsal id AUTO M1322 (gap-filled)
- part 3, Heavy/Medium Duty Truck Alternative Fuels: 1 courses, outline text from 1 districts, confidence None, rehearsal id AUTO M1323 (gap-filled)

### AUTO M1107, Automotive Engines
Compare: Split partial. Split confidence None. Apply rule: does not pass (1 of 2 parts hold outline text from fewer than 2 districts; the split's confidence is not scored, under 85).
- part 1, Automotive Engines: 9 courses, outline text from 4 districts, confidence 30.6, rehearsal id AUTO M1107 (keeps the id)
- part 2, Automotive Engines: 1 courses, outline text from 1 districts, confidence None, rehearsal id AUTO M1324 (gap-filled)

### BIOL M1106, Introduction to Human Biology
Compare: Split partial. Split confidence None. Apply rule: does not pass (2 of 3 parts hold outline text from fewer than 2 districts; the split's confidence is not scored, under 85).
- part 1, Introduction to Human Biology: 8 courses, outline text from 5 districts, confidence 32.0, rehearsal id BIOL M1106 (keeps the id)
- part 2, Introduction To Human Biology: 1 courses, outline text from 1 districts, confidence None, rehearsal id BIOL M1324 (gap-filled)
- part 3, Introduction to Human Biology: 1 courses, outline text from 1 districts, confidence None, rehearsal id BIOL M1325 (gap-filled)

### BSOT M1209, Introduction to Electronic Health Records
Compare: Split partial. Split confidence None. Apply rule: does not pass (3 of 4 parts hold outline text from fewer than 2 districts; the split's confidence is not scored, under 85).
- part 1, Records Management: 30 courses, outline text from 13 districts, confidence 33.8, rehearsal id BSOT M1209 (keeps the id)
- part 2, Electronic Medical Records: 1 courses, outline text from 1 districts, confidence None, rehearsal id BSOT M1264 (gap-filled)
- part 3, Electronic Medical Records: 1 courses, outline text from 1 districts, confidence None, rehearsal id BSOT M1265 (gap-filled)
- part 4, Introduction to Electronic Health Records: 1 courses, outline text from 1 districts, confidence None, rehearsal id BSOT M1266 (gap-filled)

### BUSI M1330, Human Relations in Organizations
Compare: Split partial. Split confidence None. Apply rule: does not pass (6 of 6 parts hold outline text from fewer than 2 districts; the split's confidence is not scored, under 85).
- part 1, Human Relations in Organizations: 4 courses, outline text from 1 districts, confidence 40.3, rehearsal id BUSI M1330 (keeps the id)
- part 2, Human Relations in Organizations: 1 courses, outline text from 1 districts, confidence None, rehearsal id BUSI M1524 (gap-filled)
- part 3, Human Relations in Organizations: 1 courses, outline text from 1 districts, confidence None, rehearsal id BUSI M1525 (gap-filled)
- part 4, Human Relations in Organizations: 1 courses, outline text from 1 districts, confidence None, rehearsal id BUSI M1526 (gap-filled)
- part 5, Human Relations In Organizations: 1 courses, outline text from 1 districts, confidence None, rehearsal id BUSI M1527 (gap-filled)
- part 6, Human Behavior in Organizations: 1 courses, outline text from 1 districts, confidence None, rehearsal id BUSI M1528 (gap-filled)

### CDEV M1180, Care of Infants and Toddlers: Curriculum and Environments
Compare: Split partial. Split confidence None. Apply rule: does not pass (1 of 2 parts hold outline text from fewer than 2 districts; the split's confidence is not scored, under 85).
- part 1, Care of Infants and Toddlers: Curriculum and Environments: 10 courses, outline text from 5 districts, confidence 24.5, rehearsal id CDEV M1180 (keeps the id)
- part 2, Parenting Infants & Toddlers: 1 courses, outline text from 1 districts, confidence None, rehearsal id CDEV M1294 (gap-filled)

### CDEV M1240, Parenting-Guiding Young Children-Approaches to Discipline
Compare: Split partial. Split confidence None. Apply rule: does not pass (4 of 5 parts hold outline text from fewer than 2 districts; the split's confidence is not scored, under 85).
- part 1, Guiding Children And Adolescents: 4 courses, outline text from 2 districts, confidence 21.7, rehearsal id CDEV M1240 (keeps the id)
- part 2, Parenting-Guiding Young Children-Approaches to Discipline: 1 courses, outline text from 1 districts, confidence None, rehearsal id CDEV M1295 (gap-filled)
- part 3, Guiding Children's Social and Emotional Development: 1 courses, outline text from 1 districts, confidence None, rehearsal id CDEV M1296 (gap-filled)
- part 4, Children's Emotional Development: 1 courses, outline text from 1 districts, confidence None, rehearsal id CDEV M1297 (gap-filled)
- part 5, Children's Literature DS3: 1 courses, outline text from 1 districts, confidence None, rehearsal id CDEV M1298 (gap-filled)

### CNMA M1001, Fundamentals of Masonry Construction
Compare: Split partial. Split confidence None. Apply rule: does not pass (1 of 2 parts hold outline text from fewer than 2 districts; the split's confidence is not scored, under 85).
- part 1, Concrete Construction: 14 courses, outline text from 5 districts, confidence 22.8, rehearsal id CNMA M1001 (keeps the id)
- part 2, Concrete Technology and Testing: 1 courses, outline text from 1 districts, confidence None, rehearsal id CNMA M1003 (gap-filled)

### CNSM M1003, Analysis of Construction Drawings and Specifications
Compare: Split partial. Split confidence None. Apply rule: does not pass (3 of 4 parts hold outline text from fewer than 2 districts; the split's confidence is not scored, under 85).
- part 1, Analysis of Construction Drawings and Specifications: 6 courses, outline text from 3 districts, confidence 17.9, rehearsal id CNSM M1003 (keeps the id)
- part 2, Analysis of Construction Drawings and Specifications: 1 courses, outline text from 1 districts, confidence None, rehearsal id CNSM M1042 (gap-filled)
- part 3, Construction Drawings & Graphics: 1 courses, outline text from 1 districts, confidence None, rehearsal id CNSM M1043 (gap-filled)
- part 4, Reading Technical Drawings: 1 courses, outline text from 1 districts, confidence None, rehearsal id CNSM M1044 (gap-filled)

### CNST M1042, Introduction to Construction
Compare: Split partial. Split confidence None. Apply rule: does not pass (3 of 4 parts hold outline text from fewer than 2 districts; the split's confidence is not scored, under 85).
- part 1, Introduction to Construction: 3 courses, outline text from 2 districts, confidence 12.5, rehearsal id CNST M1042 (keeps the id)
- part 2, Introduction to Construction: 1 courses, outline text from 1 districts, confidence None, rehearsal id CNST M1190 (gap-filled)
- part 3, Introduction to Construction: 1 courses, outline text from 1 districts, confidence None, rehearsal id CNST M1191 (gap-filled)
- part 4, Introduction to Construction: 1 courses, outline text from 1 districts, confidence None, rehearsal id CNST M1192 (gap-filled)

### CNST M1072, Stair Building and Framing
Compare: Split strong. Split confidence 21.0. Apply rule: does not pass (the split's confidence is 21.0, under 85).
- part 1, Roof Framing: 12 courses, outline text from 5 districts, confidence 33.6, rehearsal id CNST M1072 (keeps the id)
- part 2, Stair Building: 3 courses, outline text from 3 districts, confidence 21.0, rehearsal id CNST M1193 (gap-filled)

### COMM M1072, Voice and Diction for Effective Communication
Compare: Split partial. Split confidence None. Apply rule: does not pass (1 of 2 parts hold outline text from fewer than 2 districts; the split's confidence is not scored, under 85).
- part 1, Voice and Diction: 17 courses, outline text from 5 districts, confidence 29.0, rehearsal id COMM M1072 (keeps the id)
- part 2, Voice and Diction for Effective Communication: 1 courses, outline text from 1 districts, confidence None, rehearsal id COMM M1116 (gap-filled)

### COMP M1085, History of Games and Play
Compare: Split partial. Split confidence None. Apply rule: does not pass (1 of 2 parts hold outline text from fewer than 2 districts; the split's confidence is not scored, under 85).
- part 1, History of Video Games: 11 courses, outline text from 5 districts, confidence 29.1, rehearsal id COMP M1085 (keeps the id)
- part 2, Business of Video Games: 1 courses, outline text from 1 districts, confidence None, rehearsal id COMP M1117 (gap-filled)

### COUN M1022, Alcohol and Drug Abuse Counseling: Professional and Personal Growth
Compare: Split strong. Split confidence None. Apply rule: does not pass (1 of 3 parts hold outline text from fewer than 2 districts; the split's confidence is not scored, under 85).
- part 1, Introduction To Alcohol And Other Drug Studies: 8 courses, outline text from 4 districts, confidence 29.1, rehearsal id COUN M1022 (keeps the id)
- part 2, Alcohol and Drug Abuse Counseling: Professional and Personal Growth: 2 courses, outline text from 2 districts, confidence 0.0, rehearsal id COUN M1210 (gap-filled)
- part 3, Alcohol and Drug Abuse Counseling: Case Management: 1 courses, outline text from 1 districts, confidence None, rehearsal id COUN M1211 (gap-filled)

### COUN M1187, Introduction to Treatment Planning and Case Management
Compare: Split partial. Split confidence None. Apply rule: does not pass (3 of 4 parts hold outline text from fewer than 2 districts; the split's confidence is not scored, under 85).
- part 1, Case Management for Supervisors: 4 courses, outline text from 1 districts, confidence 16.7, rehearsal id COUN M1187 (keeps the id)
- part 2, Case Management & Individual Counseling: 2 courses, outline text from 2 districts, confidence 0.0, rehearsal id COUN M1212 (gap-filled)
- part 3, Case Management in Public Service: 1 courses, outline text from 1 districts, confidence None, rehearsal id COUN M1213 (gap-filled)
- part 4, Case Management Skills: 1 courses, outline text from 1 districts, confidence None, rehearsal id COUN M1214 (gap-filled)

### CULN M1118, Small Business and Catering Management
Compare: Split partial. Split confidence None. Apply rule: does not pass (2 of 3 parts hold outline text from fewer than 2 districts; the split's confidence is not scored, under 85).
- part 1, Catering and Events Management: 10 courses, outline text from 7 districts, confidence 24.7, rehearsal id CULN M1118 (keeps the id)
- part 2, Catering and Production Cooking: 1 courses, outline text from 1 districts, confidence None, rehearsal id CULN M1213 (gap-filled)
- part 3, Winery Special Events: 1 courses, outline text from 1 districts, confidence None, rehearsal id CULN M1214 (gap-filled)

### DENT M1023, Introduction to Dental Assisting and Chairside Assisting
Compare: Split partial. Split confidence None. Apply rule: does not pass (2 of 4 parts hold outline text from fewer than 2 districts; the split's confidence is not scored, under 85).
- part 1, Chairside Assisting II: 6 courses, outline text from 2 districts, confidence 18.5, rehearsal id DENT M1023 (keeps the id)
- part 2, Dental Assisting Chairside Skills: 2 courses, outline text from 2 districts, confidence 0.0, rehearsal id DENT M1144 (gap-filled)
- part 3, Advance Chairside Assisting: 1 courses, outline text from 1 districts, confidence None, rehearsal id DENT M1145 (gap-filled)
- part 4, Intermediate Chairside Dental Assisting: 1 courses, outline text from 1 districts, confidence None, rehearsal id DENT M1146 (gap-filled)

### DENT M1036, Clinical Dental Hygiene #2
Compare: Split partial. Split confidence None. Apply rule: does not pass (1 of 2 parts hold outline text from fewer than 2 districts; the split's confidence is not scored, under 85).
- part 1, Clinical Dental Hygiene II: 8 courses, outline text from 5 districts, confidence 33.0, rehearsal id DENT M1036 (keeps the id)
- part 2, Clinical Dental Hygiene II: 1 courses, outline text from 1 districts, confidence None, rehearsal id DENT M1147 (gap-filled)

### DIES M1020, Medium/Heavy Duty Manual Drive Train Service
Compare: Split partial. Split confidence None. Apply rule: does not pass (2 of 4 parts hold outline text from fewer than 2 districts; the split's confidence is not scored, under 85).
- part 1, ASE Drive Train (T3): 7 courses, outline text from 4 districts, confidence 22.6, rehearsal id DIES M1020 (keeps the id)
- part 2, Automotive Final Drive Train: 2 courses, outline text from 2 districts, confidence 0.0, rehearsal id DIES M1049 (gap-filled)
- part 3, Heavy Duty Drive Train Fundamentals: 1 courses, outline text from 1 districts, confidence None, rehearsal id DIES M1050 (gap-filled)
- part 4, Engine & Power Train Repair: 1 courses, outline text from 1 districts, confidence None, rehearsal id DIES M1051 (gap-filled)

### DIES M1029, Construction Systems - Introduction to Low Voltage Building Systems 1
Compare: Split partial. Split confidence None. Apply rule: does not pass (5 of 5 parts hold outline text from fewer than 2 districts; the split's confidence is not scored, under 85).
- part 1, Automotive High Voltage Safety: 6 courses, outline text from 1 districts, confidence 23.8, rehearsal id DIES M1029 (keeps the id)
- part 2, High Voltage and Electrical Systems: 1 courses, outline text from 1 districts, confidence None, rehearsal id DIES M1052 (gap-filled)
- part 3, High Voltage Safety Awareness: 1 courses, outline text from 1 districts, confidence None, rehearsal id DIES M1053 (gap-filled)
- part 4, Low Voltage Electrical Practices: 1 courses, outline text from 1 districts, confidence None, rehearsal id DIES M1054 (gap-filled)
- part 5, Troubleshooting & Repair Of High-Voltage Systems: 1 courses, outline text from 1 districts, confidence None, rehearsal id DIES M1055 (gap-filled)

### DIES M1042, Automotive Heating, Ventilation, Air Conditioning, and Advanced Electronics
Compare: Split partial. Split confidence None. Apply rule: does not pass (2 of 3 parts hold outline text from fewer than 2 districts; the split's confidence is not scored, under 85).
- part 1, Transit Vehicle Heating, Ventilation, Air Conditioning: 7 courses, outline text from 3 districts, confidence 22.0, rehearsal id DIES M1042 (keeps the id)
- part 2, Automotive Heating, Ventilation, Air Conditioning, and Advanced Electronics: 2 courses, outline text from 1 districts, confidence None, rehearsal id DIES M1056 (gap-filled)
- part 3, Heating, Ventilation, and Air Conditioning: 1 courses, outline text from 1 districts, confidence None, rehearsal id DIES M1057 (gap-filled)

### DRAF M1055, Machine Design Applications Using Solid Modeling
Compare: Split partial. Split confidence None. Apply rule: does not pass (1 of 2 parts hold outline text from fewer than 2 districts; the split's confidence is not scored, under 85).
- part 1, Solid Modeling: 14 courses, outline text from 5 districts, confidence 25.1, rehearsal id DRAF M1055 (keeps the id)
- part 2, 3D Printing & Solid Modeling: 1 courses, outline text from 1 districts, confidence None, rehearsal id DRAF M1095 (gap-filled)

### EDUC M1028, Introduction to Special Education
Compare: Split partial. Split confidence None. Apply rule: does not pass (1 of 2 parts hold outline text from fewer than 2 districts; the split's confidence is not scored, under 85).
- part 1, Introduction to Special Education: 7 courses, outline text from 4 districts, confidence 28.5, rehearsal id EDUC M1028 (keeps the id)
- part 2, Introduction to Special Education: 1 courses, outline text from 1 districts, confidence None, rehearsal id EDUC M1069 (gap-filled)

### ELET M1071, Introduction to Microcontrollers and Embedded Design
Compare: Split partial. Split confidence None. Apply rule: does not pass (1 of 2 parts hold outline text from fewer than 2 districts; the split's confidence is not scored, under 85).
- part 1, Microcontroller Systems: 8 courses, outline text from 6 districts, confidence 27.5, rehearsal id ELET M1071 (keeps the id)
- part 2, Embedded Systems Development: 1 courses, outline text from 1 districts, confidence None, rehearsal id ELET M1094 (gap-filled)

### ENGL M1053, African American Literature - Honors
Compare: Split partial. Split confidence None. Apply rule: does not pass (1 of 2 parts hold outline text from fewer than 2 districts; the split's confidence is not scored, under 85).
- part 1, African American History - Honors: 9 courses, outline text from 4 districts, confidence 21.7, rehearsal id ENGL M1053 (keeps the id)
- part 2, The African-American in U.S. History from Civil Rights to Present-Honors: 1 courses, outline text from 1 districts, confidence None, rehearsal id ENGL M1446 (gap-filled)

### ENGL M1252, Introduction to Science Fiction
Compare: Split partial. Split confidence None. Apply rule: does not pass (1 of 2 parts hold outline text from fewer than 2 districts; the split's confidence is not scored, under 85).
- part 1, Science Fiction: 30 courses, outline text from 14 districts, confidence 28.9, rehearsal id ENGL M1252 (keeps the id)
- part 2, Science Fiction and Fantasy: 1 courses, outline text from 1 districts, confidence None, rehearsal id ENGL M1447 (gap-filled)

### ENGL M1280, Unmasking Comics: The Dawn of the Graphic Novel
Compare: Split partial. Split confidence None. Apply rule: does not pass (2 of 3 parts hold outline text from fewer than 2 districts; the split's confidence is not scored, under 85).
- part 1, The Graphic Novel: 8 courses, outline text from 3 districts, confidence 34.7, rehearsal id ENGL M1280 (keeps the id)
- part 2, Unmasking Comics: The Dawn Of The Graphic Novel: 1 courses, outline text from 1 districts, confidence None, rehearsal id ENGL M1448 (gap-filled)
- part 3, The Graphic Novel and Manga: 1 courses, outline text from 1 districts, confidence None, rehearsal id ENGL M1449 (gap-filled)

### ENVR M1007, Conservation of Natural Resources
Compare: Split partial. Split confidence None. Apply rule: does not pass (1 of 2 parts hold outline text from fewer than 2 districts; the split's confidence is not scored, under 85).
- part 1, Conservation of Natural Resources: 8 courses, outline text from 4 districts, confidence 28.2, rehearsal id ENVR M1007 (keeps the id)
- part 2, Natural Resources Conservation: 1 courses, outline text from 1 districts, confidence None, rehearsal id ENVR M1034 (gap-filled)

### ENVR M1008, Xeriscape: Water Conservation in the Landscape
Compare: Split partial. Split confidence None. Apply rule: does not pass (1 of 2 parts hold outline text from fewer than 2 districts; the split's confidence is not scored, under 85).
- part 1, Sustainable Water Management & Conservation: 5 courses, outline text from 4 districts, confidence 27.7, rehearsal id ENVR M1008 (keeps the id)
- part 2, Water Resources and Conservation: 1 courses, outline text from 1 districts, confidence None, rehearsal id ENVR M1035 (gap-filled)

### ENVS M1064, Environmental Science with Laboratory
Compare: Split partial. Split confidence None. Apply rule: does not pass (8 of 8 parts hold outline text from fewer than 2 districts; the split's confidence is not scored, under 85).
- part 1, Environmental Science Laboratory: 6 courses, outline text from 1 districts, confidence 36.6, rehearsal id ENVS M1064 (keeps the id)
- part 2, Environmental Science Laboratory: 1 courses, outline text from 1 districts, confidence None, rehearsal id ENVS M1118 (gap-filled)
- part 3, Environmental Science Laboratory: 1 courses, outline text from 1 districts, confidence None, rehearsal id ENVS M1119 (gap-filled)
- part 4, Environmental Science Laboratory: 1 courses, outline text from 1 districts, confidence None, rehearsal id ENVS M1120 (gap-filled)
- part 5, Environmental Science Laboratory: 1 courses, outline text from 1 districts, confidence None, rehearsal id ENVS M1121 (gap-filled)
- part 6, Environmental Science Laboratory: 1 courses, outline text from 1 districts, confidence None, rehearsal id ENVS M1122 (gap-filled)
- part 7, Environmental Science Laboratory: 1 courses, outline text from 1 districts, confidence None, rehearsal id ENVS M1123 (gap-filled)
- part 8, Environmental Science Laboratory: 1 courses, outline text from 1 districts, confidence None, rehearsal id ENVS M1124 (gap-filled)

### ETHS M1213, History of Race and Ethnicity in the United States
Compare: Split partial. Split confidence None. Apply rule: does not pass (1 of 2 parts hold outline text from fewer than 2 districts; the split's confidence is not scored, under 85).
- part 1, History of Race & Ethnicity in the United States: 10 courses, outline text from 4 districts, confidence 27.1, rehearsal id ETHS M1213 (keeps the id)
- part 2, Race, Ethnicity and Social Movements in the United States: 1 courses, outline text from 1 districts, confidence None, rehearsal id ETHS M1288 (gap-filled)

### FASH M1060, Clothing Design and Flat Pattern 2
Compare: Split partial. Split confidence 0.0. Apply rule: does not pass (the split's confidence is 0.0, under 85).
- part 1, Flat Pattern Drafting: 11 courses, outline text from 5 districts, confidence 24.3, rehearsal id FASH M1060 (keeps the id)
- part 2, Millinery Design: 2 courses, outline text from 2 districts, confidence 0.0, rehearsal id FASH M1138 (gap-filled)

### FIRE M1089, Basic Air Operations (S-270)
Compare: Split partial. Split confidence None. Apply rule: does not pass (1 of 2 parts hold outline text from fewer than 2 districts; the split's confidence is not scored, under 85).
- part 1, Basic Air Operations (S-270): 7 courses, outline text from 5 districts, confidence 38.1, rehearsal id FIRE M1089 (keeps the id)
- part 2, Basic Air Operations: 1 courses, outline text from 1 districts, confidence None, rehearsal id FIRE M1480 (gap-filled)

### FIRE M1135, Fire Marshal Certification: Company Officer 2E - Wildland Fire Operations
Compare: Split partial. Split confidence None. Apply rule: does not pass (1 of 2 parts hold outline text from fewer than 2 districts; the split's confidence is not scored, under 85).
- part 1, Fire Company Officer 2E: 12 courses, outline text from 6 districts, confidence 41.8, rehearsal id FIRE M1135 (keeps the id)
- part 2, Fire Marshal Certification: Fire Management 2E: 1 courses, outline text from 1 districts, confidence None, rehearsal id FIRE M1481 (gap-filled)

### FTVE M1013, Screenwriting: Advanced
Compare: Split partial. Split confidence None. Apply rule: does not pass (1 of 2 parts hold outline text from fewer than 2 districts; the split's confidence is not scored, under 85).
- part 1, Advanced Screenwriting: 17 courses, outline text from 7 districts, confidence 21.5, rehearsal id FTVE M1013 (keeps the id)
- part 2, Screenwriting: Advanced: 1 courses, outline text from 1 districts, confidence None, rehearsal id FTVE M1168 (gap-filled)

### FTVE M1095, Screenwriting: Intermediate
Compare: Split partial. Split confidence None. Apply rule: does not pass (1 of 2 parts hold outline text from fewer than 2 districts; the split's confidence is not scored, under 85).
- part 1, Intermediate Screenwriting: 8 courses, outline text from 5 districts, confidence 25.0, rehearsal id FTVE M1095 (keeps the id)
- part 2, Intermediate Screenwriting: 1 courses, outline text from 1 districts, confidence None, rehearsal id FTVE M1169 (gap-filled)

### HIST M1085, History of Mexico, Colonial to Contemporary Period
Compare: Split partial. Split confidence None. Apply rule: does not pass (1 of 2 parts hold outline text from fewer than 2 districts; the split's confidence is not scored, under 85).
- part 1, Colonial Latin American History: 9 courses, outline text from 6 districts, confidence 29.7, rehearsal id HIST M1085 (keeps the id)
- part 2, History Of Mexico, Colonial to Contemporary Period: 2 courses, outline text from 1 districts, confidence None, rehearsal id HIST M1248 (gap-filled)

### HIST M1096, Military History of the United States Since 1900
Compare: Split partial. Split confidence 30.1. Apply rule: does not pass (the split's confidence is 30.1, under 85).
- part 1, American Military History: 11 courses, outline text from 4 districts, confidence 30.1, rehearsal id HIST M1096 (keeps the id)
- part 2, Europe Since 1900: 3 courses, outline text from 2 districts, confidence 39.7, rehearsal id HIST M1249 (gap-filled)

### HIST M1112, History of Asia from Pre-History to Early Modern
Compare: Split partial. Split confidence None. Apply rule: does not pass (1 of 2 parts hold outline text from fewer than 2 districts; the split's confidence is not scored, under 85).
- part 1, History of East Asia: 17 courses, outline text from 8 districts, confidence 31.8, rehearsal id HIST M1112 (keeps the id)
- part 2, Politics in Modern Asia: 1 courses, outline text from 1 districts, confidence None, rehearsal id HIST M1250 (gap-filled)

### HORT M1043, Principles of Environmental Horticulture
Compare: Split partial. Split confidence None. Apply rule: does not pass (1 of 2 parts hold outline text from fewer than 2 districts; the split's confidence is not scored, under 85).
- part 1, Principles of Environmental Horticulture: 8 courses, outline text from 4 districts, confidence 25.7, rehearsal id HORT M1043 (keeps the id)
- part 2, Environmental Horticulture Winter Skills: 1 courses, outline text from 1 districts, confidence None, rehearsal id HORT M1116 (gap-filled)

### HTEC M1075, Phlebotomy Technician Practical Experience
Compare: Split partial. Split confidence None. Apply rule: does not pass (1 of 2 parts hold outline text from fewer than 2 districts; the split's confidence is not scored, under 85).
- part 1, Phlebotomy Technician: 8 courses, outline text from 4 districts, confidence 23.0, rehearsal id HTEC M1075 (keeps the id)
- part 2, Phlebotomy Externship: 1 courses, outline text from 1 districts, confidence None, rehearsal id HTEC M1109 (gap-filled)

### INDT M1073, Carpentry and Construction for Renewable Energy Installers
Compare: Split strong. Split confidence None. Apply rule: does not pass (2 of 3 parts hold outline text from fewer than 2 districts; the split's confidence is not scored, under 85).
- part 1, Introduction to Clean and Renewable Energy: 9 courses, outline text from 5 districts, confidence 29.1, rehearsal id INDT M1073 (keeps the id)
- part 2, Intro to Renewable Energy: 3 courses, outline text from 1 districts, confidence None, rehearsal id INDT M1159 (gap-filled)
- part 3, Carpentry and Construction for Renewable Energy Installers: 1 courses, outline text from 1 districts, confidence None, rehearsal id INDT M1160 (gap-filled)

### INTD M1020, Interior Design Studio 1
Compare: Split partial. Split confidence None. Apply rule: does not pass (2 of 3 parts hold outline text from fewer than 2 districts; the split's confidence is not scored, under 85).
- part 1, Interior Design Studio I: 6 courses, outline text from 5 districts, confidence 38.3, rehearsal id INTD M1020 (keeps the id)
- part 2, Interior Design Studio: 1 courses, outline text from 1 districts, confidence None, rehearsal id INTD M1051 (gap-filled)
- part 3, Interior Design Studio: 1 courses, outline text from 1 districts, confidence None, rehearsal id INTD M1052 (gap-filled)

### ITIS M1068, Advanced Programming in C++
Compare: Split partial. Split confidence None. Apply rule: does not pass (1 of 2 parts hold outline text from fewer than 2 districts; the split's confidence is not scored, under 85).
- part 1, Advanced C++ Programming: 12 courses, outline text from 4 districts, confidence 26.8, rehearsal id ITIS M1068 (keeps the id)
- part 2, Advanced C++ Programming: 1 courses, outline text from 1 districts, confidence None, rehearsal id ITIS M1634 (gap-filled)

### ITIS M1254, CCNA 1 Routing and Switching - Introduction to Networks
Compare: Split partial. Split confidence None. Apply rule: does not pass (2 of 3 parts hold outline text from fewer than 2 districts; the split's confidence is not scored, under 85).
- part 1, CCNA 1 Computer Networks: 3 courses, outline text from 3 districts, confidence 29.0, rehearsal id ITIS M1254 (keeps the id)
- part 2, Computer Networks: 1 courses, outline text from 1 districts, confidence None, rehearsal id ITIS M1635 (gap-filled)
- part 3, Routing and Switching Essentials Computer Networks: 1 courses, outline text from 1 districts, confidence None, rehearsal id ITIS M1636 (gap-filled)

### ITIS M1295, Data Analytics and Visualization (Tableau)
Compare: Split partial. Split confidence None. Apply rule: does not pass (2 of 3 parts hold outline text from fewer than 2 districts; the split's confidence is not scored, under 85).
- part 1, Data Visualization: 12 courses, outline text from 7 districts, confidence 28.2, rehearsal id ITIS M1295 (keeps the id)
- part 2, Data Visualization: 1 courses, outline text from 1 districts, confidence None, rehearsal id ITIS M1637 (gap-filled)
- part 3, Security Analytics and Visualization: 1 courses, outline text from 1 districts, confidence None, rehearsal id ITIS M1638 (gap-filled)

### ITIS M1406, The Internet of Things
Compare: Split partial. Split confidence None. Apply rule: does not pass (1 of 2 parts hold outline text from fewer than 2 districts; the split's confidence is not scored, under 85).
- part 1, Introduction to the Internet of Things: 13 courses, outline text from 6 districts, confidence 25.5, rehearsal id ITIS M1406 (keeps the id)
- part 2, Internet of Things: 1 courses, outline text from 1 districts, confidence None, rehearsal id ITIS M1639 (gap-filled)

### ITIS M1616, Microsoft Windows Server Network Infrastructure
Compare: Split partial. Split confidence 0.0. Apply rule: does not pass (the split's confidence is 0.0, under 85).
- part 1, MS Windows Network Infrastructure: 8 courses, outline text from 3 districts, confidence 17.7, rehearsal id ITIS M1616 (keeps the id)
- part 2, Windows Infrastructure Administration: 2 courses, outline text from 2 districts, confidence 0.0, rehearsal id ITIS M1640 (gap-filled)

### KINE M1172, Self-Defense, Martial Arts
Compare: Split partial. Split confidence None. Apply rule: does not pass (1 of 2 parts hold outline text from fewer than 2 districts; the split's confidence is not scored, under 85).
- part 1, Mixed Martial Arts II: 10 courses, outline text from 4 districts, confidence 26.9, rehearsal id KINE M1172 (keeps the id)
- part 2, Martial Arts/Self Defense: 1 courses, outline text from 1 districts, confidence None, rehearsal id KINE M2026 (gap-filled)

### MACH M1051, Machine Tool Technology Specialization
Compare: Split strong. Split confidence None. Apply rule: does not pass (1 of 2 parts hold outline text from fewer than 2 districts; the split's confidence is not scored, under 85).
- part 1, Machine Tool Processes: 9 courses, outline text from 5 districts, confidence 27.6, rehearsal id MACH M1051 (keeps the id)
- part 2, Industrial and Machine Tool Safety: 1 courses, outline text from 1 districts, confidence None, rehearsal id MACH M1082 (gap-filled)

### MGMT M1015, Customer Service
Compare: Split partial. Split confidence None. Apply rule: does not pass (1 of 2 parts hold outline text from fewer than 2 districts; the split's confidence is not scored, under 85).
- part 1, Customer Service: 20 courses, outline text from 8 districts, confidence 26.8, rehearsal id MGMT M1015 (keeps the id)
- part 2, Customer Service: 1 courses, outline text from 1 districts, confidence None, rehearsal id MGMT M1034 (gap-filled)

### MULT M1084, Interaction Design (UX/UI)
Compare: Split partial. Split confidence None. Apply rule: does not pass (4 of 5 parts hold outline text from fewer than 2 districts; the split's confidence is not scored, under 85).
- part 1, Interaction Design: 8 courses, outline text from 2 districts, confidence 14.0, rehearsal id MULT M1084 (keeps the id)
- part 2, 2D Game Art and Interaction: 2 courses, outline text from 1 districts, confidence None, rehearsal id MULT M1181 (gap-filled)
- part 3, Interaction Design (UX/UI): 1 courses, outline text from 1 districts, confidence None, rehearsal id MULT M1182 (gap-filled)
- part 4, Interaction Design for Mobile: 1 courses, outline text from 1 districts, confidence None, rehearsal id MULT M1183 (gap-filled)
- part 5, Interaction Design for Web Products: 1 courses, outline text from 1 districts, confidence None, rehearsal id MULT M1184 (gap-filled)

### MUSC M1027, Introduction to Live Sound Systems
Compare: Split partial. Split confidence None. Apply rule: does not pass (1 of 2 parts hold outline text from fewer than 2 districts; the split's confidence is not scored, under 85).
- part 1, Live Concert Sound: 11 courses, outline text from 6 districts, confidence 31.4, rehearsal id MUSC M1027 (keeps the id)
- part 2, Fundamentals of Live Sound: 1 courses, outline text from 1 districts, confidence None, rehearsal id MUSC M1042 (gap-filled)

### MUSI M1035, Voice - Advanced
Compare: Split partial. Split confidence None. Apply rule: does not pass (1 of 2 parts hold outline text from fewer than 2 districts; the split's confidence is not scored, under 85).
- part 1, Advanced Voice: 9 courses, outline text from 6 districts, confidence 23.5, rehearsal id MUSI M1035 (keeps the id)
- part 2, Advanced Voice: 1 courses, outline text from 1 districts, confidence None, rehearsal id MUSI M1652 (gap-filled)

### MUSI M1407, Jazz Improvisation 2
Compare: Split partial. Split confidence None. Apply rule: does not pass (1 of 2 parts hold outline text from fewer than 2 districts; the split's confidence is not scored, under 85).
- part 1, Jazz Improvisation II: 7 courses, outline text from 5 districts, confidence 26.1, rehearsal id MUSI M1407 (keeps the id)
- part 2, Jazz Improvisation Ii: 1 courses, outline text from 1 districts, confidence None, rehearsal id MUSI M1653 (gap-filled)

### NRSR M1079, Nursing Health and Illness Concepts 4
Compare: Split partial. Split confidence None. Apply rule: does not pass (2 of 3 parts hold outline text from fewer than 2 districts; the split's confidence is not scored, under 85).
- part 1, Nursing Health and Illness Concepts IV: 8 courses, outline text from 4 districts, confidence 46.4, rehearsal id NRSR M1079 (keeps the id)
- part 2, Health and Illness IV: Community, Mental Health, and Medical-Surgical Nursing: 1 courses, outline text from 1 districts, confidence None, rehearsal id NRSR M1299 (gap-filled)
- part 3, Nursing Synthesis: 1 courses, outline text from 1 districts, confidence None, rehearsal id NRSR M1300 (gap-filled)

### NRSR M1258, Maternal Newborn Nursing Lab/Clinical
Compare: Split partial. Split confidence None. Apply rule: does not pass (1 of 3 parts hold outline text from fewer than 2 districts; the split's confidence is not scored, under 85).
- part 1, Maternal Child Nursing A Clinical Lab: 5 courses, outline text from 2 districts, confidence 27.8, rehearsal id NRSR M1258 (keeps the id)
- part 2, Maternal Child Nursing Lab: 2 courses, outline text from 2 districts, confidence 0.0, rehearsal id NRSR M1301 (gap-filled)
- part 3, Maternal-Infant Nursing Lab: 1 courses, outline text from 1 districts, confidence None, rehearsal id NRSR M1302 (gap-filled)

### PHIL M1089, Introduction to Social and Political Philosophy
Compare: Split partial. Split confidence None. Apply rule: does not pass (4 of 5 parts hold outline text from fewer than 2 districts; the split's confidence is not scored, under 85).
- part 1, Introduction to Social and Political Philosophy: 9 courses, outline text from 5 districts, confidence 29.7, rehearsal id PHIL M1089 (keeps the id)
- part 2, Introduction to Social and Political Philosophy: 1 courses, outline text from 1 districts, confidence None, rehearsal id PHIL M1126 (gap-filled)
- part 3, Introduction to Social and Political Philosophy: 1 courses, outline text from 1 districts, confidence None, rehearsal id PHIL M1127 (gap-filled)
- part 4, Introduction to Social and Political Philosophy: 1 courses, outline text from 1 districts, confidence None, rehearsal id PHIL M1128 (gap-filled)
- part 5, Introduction to Social and Political Philosophy: 1 courses, outline text from 1 districts, confidence None, rehearsal id PHIL M1129 (gap-filled)

### PLMB M1030, Introduction to Supply Water Technology
Compare: Split partial. Split confidence None. Apply rule: does not pass (1 of 2 parts hold outline text from fewer than 2 districts; the split's confidence is not scored, under 85).
- part 1, Water Supply Systems: 7 courses, outline text from 4 districts, confidence 33.3, rehearsal id PLMB M1030 (keeps the id)
- part 2, Introduction To Supply Water Technology: 1 courses, outline text from 1 districts, confidence None, rehearsal id PLMB M1035 (gap-filled)

### PSYC M1058, Introduction to Counseling
Compare: Split partial. Split confidence None. Apply rule: does not pass (2 of 3 parts hold outline text from fewer than 2 districts; the split's confidence is not scored, under 85).
- part 1, Introduction to Counseling: 7 courses, outline text from 3 districts, confidence 25.5, rehearsal id PSYC M1058 (keeps the id)
- part 2, Introduction to Counseling: 1 courses, outline text from 1 districts, confidence None, rehearsal id PSYC M1143 (gap-filled)
- part 3, Introduction to Counseling: 1 courses, outline text from 1 districts, confidence None, rehearsal id PSYC M1144 (gap-filled)

### PSYC M1087, Psychology of Gender
Compare: Split partial. Split confidence None. Apply rule: does not pass (1 of 2 parts hold outline text from fewer than 2 districts; the split's confidence is not scored, under 85).
- part 1, Psychology of Gender: 14 courses, outline text from 6 districts, confidence 30.6, rehearsal id PSYC M1087 (keeps the id)
- part 2, Psychology of Gender: 1 courses, outline text from 1 districts, confidence None, rehearsal id PSYC M1145 (gap-filled)

### PTAS M1011, Clinical Experience 3
Compare: Split partial. Split confidence None. Apply rule: does not pass (4 of 5 parts hold outline text from fewer than 2 districts; the split's confidence is not scored, under 85).
- part 1, Clinical Experience III: 5 courses, outline text from 3 districts, confidence 19.6, rehearsal id PTAS M1011 (keeps the id)
- part 2, Clinical Experience III: 1 courses, outline text from 1 districts, confidence None, rehearsal id PTAS M1037 (gap-filled)
- part 3, Clinical Experience 3: 1 courses, outline text from 1 districts, confidence None, rehearsal id PTAS M1038 (gap-filled)
- part 4, Clinical Experience 3: 1 courses, outline text from 1 districts, confidence None, rehearsal id PTAS M1039 (gap-filled)
- part 5, Clinical Experience III (formerly DMS-136): 1 courses, outline text from 1 districts, confidence None, rehearsal id PTAS M1040 (gap-filled)

### PTAS M1032, Physical Agents/Modalities for the PTA
Compare: Split partial. Split confidence None. Apply rule: does not pass (1 of 2 parts hold outline text from fewer than 2 districts; the split's confidence is not scored, under 85).
- part 1, Biophysical Agents and Modalities: 6 courses, outline text from 4 districts, confidence 30.1, rehearsal id PTAS M1032 (keeps the id)
- part 2, Pharmacology of Therapeutic Agents: 1 courses, outline text from 1 districts, confidence None, rehearsal id PTAS M1041 (gap-filled)

### REAL M1013, Real Estate Residential License Appraisal Techniques and Applications
Compare: Split partial. Split confidence None. Apply rule: does not pass (1 of 2 parts hold outline text from fewer than 2 districts; the split's confidence is not scored, under 85).
- part 1, Principles of Real Estate Appraisal I: 9 courses, outline text from 5 districts, confidence 31.3, rehearsal id REAL M1013 (keeps the id)
- part 2, Real Estate Appraisal: Residential Cost Approach: 1 courses, outline text from 1 districts, confidence None, rehearsal id REAL M1054 (gap-filled)

### REAL M1044, Real Estate Appraisal 3 Market Analysis and Studies
Compare: Split partial. Split confidence None. Apply rule: does not pass (1 of 3 parts hold outline text from fewer than 2 districts; the split's confidence is not scored, under 85).
- part 1, Real Property Management: 26 courses, outline text from 14 districts, confidence 31.1, rehearsal id REAL M1044 (keeps the id)
- part 2, Advanced Real Estate Appraisal: 4 courses, outline text from 4 districts, confidence 24.2, rehearsal id REAL M1055 (gap-filled)
- part 3, Real Estate Appraisal: Income Approach: 1 courses, outline text from 1 districts, confidence None, rehearsal id REAL M1056 (gap-filled)

### RMGT M1001, Restaurant Operations: Cafeteria & Quick Service
Compare: Split strong. Split confidence None. Apply rule: does not pass (5 of 6 parts hold outline text from fewer than 2 districts; the split's confidence is not scored, under 85).
- part 1, Restaurant and Banquet Operations: 6 courses, outline text from 2 districts, confidence 38.3, rehearsal id RMGT M1001 (keeps the id)
- part 2, Advanced Restaurant and Culinary: 1 courses, outline text from 1 districts, confidence None, rehearsal id RMGT M1007 (gap-filled)
- part 3, Advanced Restaurant Operations: 1 courses, outline text from 1 districts, confidence None, rehearsal id RMGT M1008 (gap-filled)
- part 4, Restaurant Management Orientation: 1 courses, outline text from 1 districts, confidence None, rehearsal id RMGT M1009 (gap-filled)
- part 5, Advanced Restaurant Management: 1 courses, outline text from 1 districts, confidence None, rehearsal id RMGT M1010 (gap-filled)
- part 6, Restaurant Management and Production: 1 courses, outline text from 1 districts, confidence None, rehearsal id RMGT M1011 (gap-filled)

### SPAN M1026, Latin American Literature
Compare: Split partial. Split confidence None. Apply rule: does not pass (1 of 2 parts hold outline text from fewer than 2 districts; the split's confidence is not scored, under 85).
- part 1, Latin American Literature: 7 courses, outline text from 4 districts, confidence 20.1, rehearsal id SPAN M1026 (keeps the id)
- part 2, Latin American Literature: 1 courses, outline text from 1 districts, confidence None, rehearsal id SPAN M1136 (gap-filled)

### SPAN M1084, Spanish Conversation for the Health Professions 2
Compare: Split partial. Split confidence None. Apply rule: does not pass (1 of 3 parts hold outline text from fewer than 2 districts; the split's confidence is not scored, under 85).
- part 1, Practical Spanish for the Professions: 11 courses, outline text from 4 districts, confidence 28.0, rehearsal id SPAN M1084 (keeps the id)
- part 2, Spanish for the Professions: 3 courses, outline text from 3 districts, confidence 37.3, rehearsal id SPAN M1137 (gap-filled)
- part 3, Spanish for the Professions: 1 courses, outline text from 1 districts, confidence None, rehearsal id SPAN M1138 (gap-filled)

### WELD M1074, Blueprint Reading for Welders and Machinists
Compare: Split partial. Split confidence None. Apply rule: does not pass (2 of 3 parts hold outline text from fewer than 2 districts; the split's confidence is not scored, under 85).
- part 1, Blueprint Reading for Welders: 10 courses, outline text from 7 districts, confidence 31.5, rehearsal id WELD M1074 (keeps the id)
- part 2, Welding Symbol & Blueprint Applications: 1 courses, outline text from 1 districts, confidence None, rehearsal id WELD M1182 (gap-filled)
- part 3, Math & Layout for Welders: 1 courses, outline text from 1 districts, confidence None, rehearsal id WELD M1183 (gap-filled)

### WELD M1120, Heavy Plate, Structural Steel and Welding Certification
Compare: Split partial. Split confidence None. Apply rule: does not pass (1 of 2 parts hold outline text from fewer than 2 districts; the split's confidence is not scored, under 85).
- part 1, Structural Steel Welding Certification: 10 courses, outline text from 5 districts, confidence 25.1, rehearsal id WELD M1120 (keeps the id)
- part 2, Structural Steel Metal Fabrication: 1 courses, outline text from 1 districts, confidence None, rehearsal id WELD M1184 (gap-filled)


## Approved split of ARCH M1107 (Sam, 2026-12-17)

The compare above still holds its 7-part outline reading of 17 eligible courses. That reading is evidence. The approved membership is a three-way split of the 15 minted courses, with Architecture as the primary discipline on every id so Skyview keeps them on the Architecture island.

- `ARCH M1107` keeps the id. Materials of Construction. 9 Architecture courses. Cross-listed Construction Technology and Carpentry. `over_merged` and `top_code_mixed` are false. A strict count of member TOP codes would be true: Fresno City `ARCH 21` is TOP `0953.10` and the other eight are `0201.00`. No committed test recomputes the flag from memberships, so the flag follows the ruling.
- `CNST M1107`. Materials of Construction. 5 Construction Technology courses. Cross-listed Construction Technology. `top_code_mixed` is true (`0952.00` on three courses, `0957.00` on two). The machine cluster that held this id, Advanced Blueprint Reading for Mill Cabinet, and its seven merge_into pointers moved to `CNST M1189` on 2026-12-18.
- `CARP M1107` is new. Materials of Construction. American River College `CARPT 224` (Millwright Apprenticeship, CTCNC 860). Cross-listed Carpentry.

MiraCosta `DESN 105` (`CCC000346895`) and Los Angeles Trade Technical `CRPNTRY 117` (`CCC000027703`) are in the List and in the 17-course compare. They are not in the minted membership and they are not part of this split. The exhibit `MAPICA-CTCC10-1-001` names American River `CARPT 224`, so its course id is now `CARP M1107`.
