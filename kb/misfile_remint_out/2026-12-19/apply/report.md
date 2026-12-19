# The misfiled-subject re-mint: the plan and its apply (2026-12-19)

Sam, typed in session S843, 2026-12-19: 'Build with the check' (after S842's 'Build the fix and the renumbering plan'); every member course read first, kb/remint_dryrun/s843_member_check.json. Written by `kb/_misfile_remint_apply.py`; the dry run is `kb/_misfile_remint_dryrun.py`, its full table `kb/remint_dryrun/s842_misfile_report.md`.

## Gates

- **V1_each_id_one_new_id_unique_and_free**: pass
- **V2_only_strong_flags**: pass
- **V3_person_rows_held**: pass
- **V4_target_is_a_known_discipline**: pass
- **V5_member_check_agrees**: pass
- **P1_matches_the_committed_plan**: pass
- **V6_no_person_discipline_row_moves**: pass
- **P1b_matches_the_receipt**: pass
- **P3_fresh_read**: pass
- **V1_conservation**: pass
- **V3_discipline_follows_route**: pass
- **V4_articulations**: pass
- **V5_nothing_left_on_an_old_id**: pass
- **V7_overlay_discipline_follows**: pass

## Totals

- moves: 123 (65 keep their number, 58 gap-filled)
- overlay discipline rows set to the target: 1 (AUTO M1296)
- held, held_mixed: 19
- held, held_no_code: 26
- held, held_person: 2
- held, held_wrong_target: 2

## Applied

- at 2026-12-19: {"courses": 123, "articulations": 3, "identities": 3, "pointers": 151, "curation_keys": 60, "overlay_discipline": 1}

## Moves

| M-ID | Title | From | To | New id | How |
|---|---|---|---|---|---|
| ARTD M1652 | Introduction to Stone Setting-Jewelry | Commercial Art | Jewelry | JEWL M1652 | kept number |
| ARTS M1275 | Interior Design Concepts | Art | Interior Design | INTD M1275 | kept number |
| ARTS M1318 | Interior Design | Art | Interior Design | INTD M1318 | kept number |
| ARTS M1319 | Professional Practice for Interior Design | Art | Interior Design | INTD M1319 | kept number |
| AUTB M1041 | Diesel Engines 1 | Auto Body Technology | Diesel Mechanics | DIES M1049 | gap-filled |
| AUTB M1042 | Diesel Engines 2 | Auto Body Technology | Diesel Mechanics | DIES M1050 | gap-filled |
| AUTB M1047 | Apprentice Inside Wireman 1 | Auto Body Technology | Electricity | ELEC M1118 | gap-filled |
| AUTB M1049 | Apprentice Inside Wireman 10 | Auto Body Technology | Electricity | ELEC M1119 | gap-filled |
| AUTB M1050 | Apprentice Inside Wireman 2 | Auto Body Technology | Electricity | ELEC M1120 | gap-filled |
| AUTB M1051 | Apprentice Inside Wireman 3 | Auto Body Technology | Electricity | ELEC M1121 | gap-filled |
| AUTB M1052 | Apprentice Inside Wireman 4 | Auto Body Technology | Electricity | ELEC M1122 | gap-filled |
| AUTB M1053 | Apprentice Inside Wireman 5 | Auto Body Technology | Electricity | ELEC M1123 | gap-filled |
| AUTB M1054 | Apprentice Inside Wireman 6 | Auto Body Technology | Electricity | ELEC M1124 | gap-filled |
| AUTB M1055 | Apprentice Inside Wireman 7 | Auto Body Technology | Electricity | ELEC M1125 | gap-filled |
| AUTB M1056 | Sheet Metal Work 7 | Auto Body Technology | Sheet Metal | SMTL M1056 | kept number |
| AUTB M1057 | Apprentice Inside Wireman 8 | Auto Body Technology | Electricity | ELEC M1126 | gap-filled |
| AUTB M1058 | Apprentice Inside Wireman 9 | Auto Body Technology | Electricity | ELEC M1127 | gap-filled |
| AUTB M1076 | Smq-10 Basics of Architectural Sheet Metal | Auto Body Technology | Sheet Metal | SMTL M1076 | kept number |
| AUTB M9001 | Refrigeration/Air Conditioning | Auto Body Technology | Air Conditioning, Refrigeration, Heating | HVAC M9011 | gap-filled |
| AUTO M1052 | Professional Aspects of Anesthesia Technology | Automotive Technology | Health Care Ancillaries | HTEC M1109 | gap-filled |
| AUTO M1267 | Basic Sheet Metal Operations for Automotive Collision Repair Troubleshooting | Automotive Technology | Auto Body Technology | AUTB M1267 | kept number |
| AUTO M1296 | Advanced Structural Analysis and Damage Repair Troubleshooting | Automotive Technology | Auto Body Technology | AUTB M1296 | kept number |
| AUTO M1299 | Facility Design & Supply Chain | Automotive Technology | Supply Chain Technology | SCLT M1299 | kept number |
| AUTO M1316 | Frame Straightening and Repair Fundamentals | Automotive Technology | Auto Body Technology | AUTB M1316 | kept number |
| AUTO M1320 | Welded Panel Repair and Replacement | Automotive Technology | Auto Body Technology | AUTB M1320 | kept number |
| AUTO M9014 | Computerized Auto Damage Appra | Automotive Technology | Auto Body Technology | AUTB M9014 | kept number |
| AUTO M9024 | Auto Body and Paint Technician | Automotive Technology | Auto Body Technology | AUTB M9024 | kept number |
| AUTO M9025 | Auto Body Refinishing Tech | Automotive Technology | Auto Body Technology | AUTB M9025 | kept number |
| AUTO M9027 | Auto Damage Repair | Automotive Technology | Auto Body Technology | AUTB M9027 | kept number |
| AVIA M1024 | Automotive Computerized Controls | Aviation | Automotive Technology | AUTO M1052 | gap-filled |
| AVIA M1025 | Experimental Offering in Automotive Mechanics Technology | Aviation | Automotive Technology | AUTO M1267 | gap-filled |
| AVIA M1085 | Ford ASSET Automotive Electrical/Electronic Systems | Aviation | Automotive Technology | AUTO M1296 | gap-filled |
| BIOL M1274 | Radiographic Anatomy and Positioning, A | Biological Sciences | Radiological Technology | RADT M1274 | kept number |
| BIOL M9004 | Fundamentals of Drawing for Commercial Artists | Biological Sciences | Commercial Art | ARTD M9004 | kept number |
| BSOT M1103 | Wildflowers of California | Office Technologies | Biological Sciences | BIOL M1274 | gap-filled |
| BSOT M1150 | Fire Ecology | Office Technologies | Forestry/Natural Resources | ENVR M1150 | kept number |
| BSOT M1252 | Caterpillar Engine Fundamentals | Office Technologies | Diesel Mechanics | DIES M1252 | kept number |
| BUSI M1105 | Computer Aided Transcription - Dictionary Building | Business | Court Reporting | CTRP M1105 | kept number |
| BUSI M1447 | Theory of Machine Shorthand 2 | Business | Court Reporting | CTRP M1447 | kept number |
| BUSI M1465 | INTERMEDIATE ArcGIS: GIS ANALYSIS | Business | Geography | GEOG M1465 | kept number |
| BUSI M1496 | CSR/RPR Written Exam Preparation | Business | Court Reporting | CTRP M1496 | kept number |
| BUSI M9059 | School Bus Driver Ed Training | Business | Transportation | TRNS M9059 | kept number |
| BUSI M9161 | 120-140 WPM: Multi-Voice Focus | Business | Court Reporting | CTRP M9161 | kept number |
| BUSI M9162 | 160 WPM Speed Goal | Business | Court Reporting | CTRP M9162 | kept number |
| CBIT M9001 | Introduction to Microsoft Outlook | Building Codes and Regulations | Office Technologies | BSOT M9130 | gap-filled |
| CNSM M1007 | Drivers License Preparation (Class "B") | Construction Management | Transportation | TRNS M1015 | gap-filled |
| CNST M1123 | Steel String Guitar Making & Design | Construction Technology | Musical Instrument Repair | MIRE M1123 | kept number |
| CNST M9035 | Assistive Computer Technology: Access to Computers | Construction Technology | Adapted Computer Technology: Disabled Students Programs and Services | ADCT M9035 | kept number |
| COMP M1041 | Introduction to Chicana/O and Latina/O Studies | Computer Science | Chicano Studies | ETHN M1069 | gap-filled |
| COMP M1042 | United States History from a Chicano Perspective 1 | Computer Science | Chicano Studies | ETHN M1070 | gap-filled |
| COMP M1043 | United States History from a Chicano Perspective 2 | Computer Science | Chicano Studies | ETHN M1071 | gap-filled |
| COMP M1045 | Health of Underserved Communities | Computer Science | Health | HLTH M1228 | gap-filled |
| DENT M1009 | Advanced Tap Dance | Dental Technology | Dance | DANC M1514 | gap-filled |
| DENT M1027 | Latin Ballroom Dance | Dental Technology | Dance | DANC M1515 | gap-filled |
| DRAF M1044 | Pattern Drafting 1 | Drafting/CADD | Fashion and Related Technologies | FASH M1138 | gap-filled |
| ECOL M9001 | Choral Ensemble (Ei) | None | Music | MUSI M9061 | gap-filled |
| EDUC M1060 | Theory and Technical Analysis of Defensive Football | Education | Coaching | COAC M1060 | kept number |
| EDUC M9003 | Fashion Illustration for Adult | Education | Fashion and Related Technologies | FASH M9030 | gap-filled |
| EDUC M9013 | Drawing: Beyond the Basics | Education | Art | ARTS M9038 | gap-filled |
| EDUC M9014 | Drawing with Right Side Brain | Education | Art | ARTS M9039 | gap-filled |
| EDUC M9037 | Acting for Commercials 16adult | Education | Drama/Theater Arts | THTR M9037 | kept number |
| ELEC M9001 | High School English 1 | Electricity | English | ENGL M9049 | gap-filled |
| ELEC M9002 | High School Integrated Math 1 | Electricity | Mathematics-Basic Skills: Noncredit | MBSK M9002 | kept number |
| ELEC M9004 | High School Algebra 2 | Electricity | Mathematics-Basic Skills: Noncredit | MBSK M9004 | kept number |
| ELEC M9005 | High School English 2 | Electricity | English | ENGL M9051 | gap-filled |
| ELEC M9006 | High School Integrated Math 2 | Electricity | Mathematics-Basic Skills: Noncredit | MBSK M9006 | kept number |
| ELEC M9009 | High School Art and Creative Expression 6A | Electricity | Art | ARTS M9040 | gap-filled |
| ELEC M9015 | Low Beginning English as a Second Language | Electricity | English as a Second Language (ESL): Noncredit | ESLN M9039 | gap-filled |
| ELEC M9017 | High School Biology | Electricity | Biological Sciences | BIOL M9017 | kept number |
| ELEC M9030 | Creative Writing for Seniors | Electricity | English | ENGL M9052 | gap-filled |
| ELEC M9045 | Vocational ESL | Electricity | English as a Second Language (ESL): Noncredit | ESLN M9045 | kept number |
| ELEC M9050 | High School U.S. History | Electricity | History | HIST M9050 | kept number |
| ELEC M9061 | Spanish Supplemental General Education Development (GED) Math | Electricity | Mathematics-Basic Skills: Noncredit | MBSK M9061 | kept number |
| ELEC M9062 | Intermediate English as a Second Language (ESL) - High | Electricity | English as a Second Language (ESL): Noncredit | ESLN M9062 | kept number |
| EMST M1077 | Fire Fighter 1 & 2 Academy Without EMT 1 | Emergency Medical Technologies | Fire Technology | FIRE M1343 | gap-filled |
| EMST M1079 | Medical Assisting 2 Specialty Procedures | Emergency Medical Technologies | Health Care Ancillaries | HTEC M1110 | gap-filled |
| EMST M1080 | Fire Apparatus Engineer 200 | Emergency Medical Technologies | Fire Technology | FIRE M1453 | gap-filled |
| EMST M1081 | Fire Engineer Academy | Emergency Medical Technologies | Fire Technology | FIRE M1480 | gap-filled |
| ENGL M9049 | ESL Basic Skills | English | English as a Second Language (ESL): Noncredit | ESLN M9049 | kept number |
| ENGL M9051 | Intermediate ESL Skills | English | English as a Second Language (ESL): Noncredit | ESLN M9051 | kept number |
| ETHS M1125 | Introduction to Script Analysis for the Theater | Ethnic Studies | Drama/Theater Arts | THTR M1378 | gap-filled |
| ETHS M1277 | Environmental Resource Management and Pollution Prevention: Energy, Chemicals and Waste | Ethnic Studies | Environmental Technologies | ENVS M1277 | kept number |
| FCSH M9018 | Oil Painting - Adv | Family and Consumer Studies/ Home Economics | Art | ARTS M9041 | gap-filled |
| FCSH M9036 | Beginning Beermaking | Family and Consumer Studies/ Home Economics | Brewing,Fermentation and Distillery Sciences | BREW M9036 | kept number |
| FCSH M9054 | Fig Drawing/Portrait Painting | Family and Consumer Studies/ Home Economics | Art | ARTS M9054 | kept number |
| FCSH M9055 | Painting and Drawing | Family and Consumer Studies/ Home Economics | Art | ARTS M9055 | kept number |
| FCSH M9056 | Pastel Drawing | Family and Consumer Studies/ Home Economics | Art | ARTS M9056 | kept number |
| FCSH M9071 | Sketching on Location | Family and Consumer Studies/ Home Economics | Art | ARTS M9071 | kept number |
| FCSH M9074 | Pastel Portrait Painting | Family and Consumer Studies/ Home Economics | Art | ARTS M9074 | kept number |
| FCSH M9079 | Watercolor/Watermedia | Family and Consumer Studies/ Home Economics | Art | ARTS M9079 | kept number |
| FDNT M1018 | Plant Nutrition | Nutritional Science/Dietetics | Ornamental Horticulture | HORT M1116 | gap-filled |
| FIRE M1343 | Film Festival Analysis | None | Film and Media Studies | FTVE M1343 | kept number |
| FIRE M1453 | Spanish and Latin American Film | Foreign Languages | Film and Media Studies | FTVE M1453 | kept number |
| FIRE M9006 | Cake Decorating for Special Occasions | Fire Technology | Culinary Arts/Food Technology | CULN M9053 | gap-filled |
| HLTH M9045 | Theater - History of Comedy | Health | Drama/Theater Arts | THTR M9045 | kept number |
| HUMA M1081 | Presentation Graphics - MS PowerPoint | Humanities | Office Technologies | BSOT M1103 | gap-filled |
| HVAC M1018 | Basic Auto Upholstery | Air Conditioning, Refrigeration, Heating | Upholstering | THAR M1018 | kept number |
| HVAC M1025 | Basic Vehicle Restoration | Air Conditioning, Refrigeration, Heating | Auto Body Technology | AUTB M1041 | gap-filled |
| HVAC M1026 | Beginning Street Rod Construction | Air Conditioning, Refrigeration, Heating | Auto Body Technology | AUTB M1042 | gap-filled |
| HVAC M1027 | Non-Structural Body Repair | Air Conditioning, Refrigeration, Heating | Auto Body Technology | AUTB M1047 | gap-filled |
| HVAC M1095 | Computerized Automotive Damage Appraisal | Air Conditioning, Refrigeration, Heating | Auto Body Technology | AUTB M1095 | kept number |
| HVAC M1108 | Introduction to Personal Computer Hardware and Software | Air Conditioning, Refrigeration, Heating | Computer Service Technology | CSRV M1108 | kept number |
| IDST M9256 | Physical Geograhy Lecture | Interdisciplinary Studies | Geography | GEOG M9256 | kept number |
| INDT M9001 | Gunsmithing - Beg | Industrial Technology | Gunsmithing | GSMI M9001 | kept number |
| ITIS M1024 | Fundamentals of DC and AC Circuits Analysis Laboratory | Computer Information Systems | Electronics | ELET M1094 | gap-filled |
| ITIS M1609 | Sanitation for Food Service | Computer Information Systems | Culinary Arts/Food Technology | CULN M1609 | kept number |
| MACH M1006 | General Gunsmithing - Advanced | Machine Tool Technology | Gunsmithing | GSMI M1021 | gap-filled |
| MATH M1219 | Object-Oriented Programming and Design | Mathematics | Computer Science | COMP M1219 | kept number |
| MATH M1277 | Online and Mobile Marketing | Mathematics | Marketing | MRKT M1277 | kept number |
| MUSI M1592 | Street Jazz (Beginning Hip Hop) Teaching Assistant | Music | Dance | DANC M1592 | kept number |
| NRSR M1235 | Medical Nursing and Animal Care | Nursing | Registered Veterinary Technician | VETT M1235 | kept number |
| NRSR M1236 | Large Animal Nursing Laboratory | Nursing | Registered Veterinary Technician | VETT M1236 | kept number |
| POLS M1077 | Tort Law for Paralegals | Political Science | Legal Assisting | PARA M1085 | gap-filled |
| POLS M9001 | Orientation for P.O.S.T. Regular and Modular Academy | Political Science | Administration of Justice | CRIM M9006 | gap-filled |
| REAL M9005 | Fundamentals of Insurance - Property/Casualty and Health | Real Estate | Insurance | INSR M9005 | kept number |
| RMGT M1006 | Word Processing-Microsoft Word | Restaurant Management | Office Technologies | BSOT M1150 | gap-filled |
| SOCS M9002 | Preparation for the Basic Proficiency Evaluation for Remote Pilots (BPERP) Certification | Social Science | Uncrewed Aircraft System (UAS) Technology | UASY M9002 | kept number |
| SURG M1005 | Advanced Project-Based Medical Surgical Reasoning | Surgical Technology | Licensed Vocational Nursing | VNRS M1031 | gap-filled |
| SURG M1006 | VN Intermediate Medical Surgical Clinical | Surgical Technology | Licensed Vocational Nursing | VNRS M1032 | gap-filled |
| VOCE M1001 | Fundamentals of Vocational Nursing Practice | Vocational | Licensed Vocational Nursing | VNRS M1033 | gap-filled |
| WELD M1169 | Fundamentals of Wilderness Education and Outdoor Leadership | Welding | Recreation Administration | RECR M1169 | kept number |
| WMST M1001 | Water Systems Instrumentation and Controls | Women’s Studies | Environmental Technologies | ENVS M1118 | gap-filled |
| WMST M1002 | Water and Wastewater Hydraulics | Women’s Studies | Environmental Technologies | ENVS M1119 | gap-filled |

## Held by the member check (a split, for Sam)

| M-ID | Title | Why |
|---|---|---|
| ARTH M1035 | Dances of the African Diaspora 1 | African Art and the Diaspora (art history) beside Dances of the African Diaspora (dance) |
| ARTH M1620 | Introduction to Chicanx/Latinx Music in the U.S. | three Chicanx art history courses beside one Chicanx/Latinx music course |
| ARTS M1011 | Interpretation of 20TH Century Piano Music | 20th-century courses in art history, dance, music, photography and theater |
| ARTS M1075 | Race and Ethnicity in American Music | Race and Ethnicity in American Art, in American Music, and in Performance |
| ARTS M1520 | History of Theatre: 18TH Century to Present | 18th-Century French Art beside History of Theatre |
| ARTS M1604 | Dance History-Twentieth Century | Late Twentieth Century Art beside Dance History |
| CHEM M1088 | Introduction to Physics for Scientists and Engineers | three Essential Math Skills for Engineers and Scientists courses beside four physics courses |
| EDUC M1053 | Adapted Weight Training and Recreational Activities | Recreational Activities Skills beside Adapted Weight Training |
| ELEC M1097 | Apprentice Plumbers, HVAC/Refrigeration, Fourth Semester | Apprentice Electricians beside Apprentice Plumbers |
| ELEC M1098 | Apprentice Plumbers, HVAC/Refrigeration, Seventh Semester | three Apprentice Electricians courses beside six Apprentice Plumbers courses |
| ELEC M1099 | Apprentice Plumbers, HVAC/Refrigeration, Third Semester | Apprentice Electricians beside Apprentice Plumbers |
| ELEC M9054 | English as a Second Language, Level 2A | two ESL courses beside two high school English and two Spanish courses |
| ELEC M9058 | CAHSEE English Preparation | two CAHSEE Math preparation courses beside one CAHSEE English preparation course |
| FASH M1136 | The Food System and Career Opportunities | Career Opportunities in Fashion beside The Food System and Career Opportunities |
| HIST M1128 | Field Geography - Northern California | two History and Geography of California courses beside Field Geography |
| HVAC M1002 | Automotive Paint Three Stage and Custom Painting Troubleshooting | custom auto interiors (upholstery) courses beside custom painting courses |
| MANU M1016 | Air Conditioning | Air Conditioning under an automotive TOP beside two building air conditioning courses |
| MATH M1350 | Visual Effects for Film, Television and Gaming | Gaming and Visual Culture (film studies) beside Visual Effects (multimedia) |
| MUSI M1586 | Spring Applied Dance Choreography Masterclass | two dance masterclasses beside three music masterclasses |
| SLPA M1042 | Clinical Experience 1 | SLP 241 Clinical Experience I is a speech-language pathology assistant course (TOP 1220), not dental |
| SLPA M1043 | Clinical Experience 2 | SLP 246 Clinical Experience II is a speech-language pathology assistant course (TOP 1220), not dental |

## After the merge

1. `supabase-rekey.yml` with `alias_map_path` = `kb/misfile_remint_out/2026-12-19/apply/alias_map.json`, before the next cron's curation sync.
2. `kb/migrations/2026-12-19_s843_misfile_remint_discipline.sql` runs through `supabase-migrate.yml`.
3. One live SELECT on the receipt: no kb_curation row left on an old id, and the discipline row(s) read back.
